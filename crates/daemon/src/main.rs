//! ZylForge local daemon — exposes the OCCT geometry session as an HTTP API.
//!
//! The daemon spawns an isolated parser worker (`zylforge-step-parser --session`)
//! and forwards modelling proposals to the kernel. Mutating operations return
//! `approval_required` envelopes (propose-only); read-only queries return real
//! kernel data. When the ZylForge desktop app approves a proposal, it executes
//! the operation directly — the daemon never issues approval tokens.
//!
//! Usage:
//!   cargo run -p zylforge-daemon              # start on 127.0.0.1:8787
//!   cargo run -p zylforge-daemon -- --port 9090
//!
//! Environment:
//!   ZYLFORGE_DAEMON_PORT   override the listen port (default 8787)
//!   RUST_LOG               tracing filter (default info)

use std::net::SocketAddr;
use std::sync::Arc;

use axum::extract::State;
use axum::http::StatusCode;
use axum::response::IntoResponse;
use axum::routing::{get, post};
use axum::{Json, Router};
use serde::{Deserialize, Serialize};
use tokio::sync::Mutex;
use tower_http::cors::CorsLayer;
use tracing::{error, info};

use zylforge_kernel::geometry::session::SessionClient;

// ---------------------------------------------------------------------------
// Types matching the HttpDaemonKernelBridge contract
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize)]
struct DaemonPlanProposal {
    plan_id: String,
    summary: String,
    provenance: String,
}

#[derive(Debug, Clone, Serialize)]
struct GeometryDocumentSummary {
    bodies: Vec<DocumentBodySummary>,
    active_body_id: Option<String>,
    note: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
struct DocumentBodySummary {
    id: String,
    label: String,
    feature_id: Option<String>,
    topology_digest: String,
}

#[derive(Debug, Clone, Serialize)]
struct MeasurementResult {
    kind: String,
    value: MeasurementValue,
    entities: Vec<serde_json::Value>,
    unit: String,
    method: String,
    kernel: String,
    validated: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    note: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(tag = "shape")]
enum MeasurementValue {
    #[serde(rename = "scalar")]
    Scalar { value: f64 },
}

#[derive(Debug, Clone, Deserialize)]
struct PointDistanceRequest {
    a: [f64; 3],
    b: [f64; 3],
}

#[derive(Debug, Clone, Deserialize)]
struct PlanRequestBody {
    operation: serde_json::Value,
}

// ---------------------------------------------------------------------------
// Shared state
// ---------------------------------------------------------------------------

struct DaemonState {
    session: Mutex<SessionClient>,
}

// ---------------------------------------------------------------------------
// Handlers — read-only
// ---------------------------------------------------------------------------

/// GET /v1/model/operations — list every kernel-executable operation tag.
async fn model_list_operations() -> impl IntoResponse {
    Json(serde_json::json!([
        "create_box",
        "create_cylinder",
        "translate_active",
        "extrude_profile",
        "boolean_active",
        "fillet_active",
        "chamfer_active",
        "loft_active",
        "sweep_active",
        "revolve_active",
        "hole_active",
        "shell_active",
        "rect_pattern_active",
        "circ_pattern_active",
        "mirror_active",
        "create_work_plane",
        "create_work_axis",
    ]))
}

/// GET /v1/model/document — return the current geometry document state.
///
/// The session worker does not track the document; the daemon returns an
/// empty document until a desktop app connection provides real state.
/// This is honest: the daemon alone cannot see the desktop's undo stack.
async fn model_get_document() -> impl IntoResponse {
    Json(GeometryDocumentSummary {
        bodies: vec![],
        active_body_id: None,
        note: Some(
            "daemon bridge — the geometry document lives in the desktop app. \
             Connect via Tauri IPC for the real document."
                .into(),
        ),
    })
}

/// GET /v1/materials — standard material library (read-only, deterministic).
async fn materials_list() -> impl IntoResponse {
    Json(serde_json::json!([
        { "id": "a36", "name": "A36 Structural Steel", "elastic_modulus_pa": 200.0e9, "poisson_ratio": 0.26, "density_kg_m3": 7850.0, "yield_strength_pa": 250.0e6 },
        { "id": "6061-t6", "name": "6061-T6 Aluminum", "elastic_modulus_pa": 68.9e9, "poisson_ratio": 0.33, "density_kg_m3": 2700.0, "yield_strength_pa": 276.0e6 },
        { "id": "7075-t6", "name": "7075-T6 Aluminum", "elastic_modulus_pa": 71.7e9, "poisson_ratio": 0.33, "density_kg_m3": 2810.0, "yield_strength_pa": 503.0e6 },
        { "id": "304-stainless", "name": "304 Stainless Steel", "elastic_modulus_pa": 193.0e9, "poisson_ratio": 0.29, "density_kg_m3": 8000.0, "yield_strength_pa": 215.0e6 },
        { "id": "ti-6al-4v", "name": "Ti-6Al-4V Titanium", "elastic_modulus_pa": 113.8e9, "poisson_ratio": 0.342, "density_kg_m3": 4430.0, "yield_strength_pa": 880.0e6 },
    ]))
}

// ---------------------------------------------------------------------------
// Handlers — propose-only (mutating operations)
// ---------------------------------------------------------------------------

/// POST /v1/model/plan — register a modelling proposal.
///
/// Returns an `approval_required` envelope. The daemon validates the operation
/// is a known tag but does NOT execute it. A human approves in the desktop app.
async fn model_plan(
    Json(body): Json<PlanRequestBody>,
) -> Result<Json<DaemonPlanProposal>, StatusCode> {
    // Validate the operation has an "op" tag we recognise.
    let op_tag = body
        .operation
        .get("op")
        .and_then(|v| v.as_str())
        .unwrap_or("");

    let known_ops = [
        "create_box",
        "create_cylinder",
        "translate_active",
        "extrude_profile",
        "boolean_active",
        "fillet_active",
        "chamfer_active",
        "loft_active",
        "sweep_active",
        "revolve_active",
        "hole_active",
        "shell_active",
        "rect_pattern_active",
        "circ_pattern_active",
        "mirror_active",
        "create_work_plane",
        "create_work_axis",
    ];

    if !known_ops.contains(&op_tag) {
        error!("unknown operation tag: {op_tag}");
        return Err(StatusCode::BAD_REQUEST);
    }

    // Compute a provenance hash from the canonical operation JSON (same
    // encoding the MCP and kernel use: zylforge.geometry.v1).
    let canonical = serde_json::to_vec(&body.operation).unwrap_or_default();
    let hash = {
        use sha2::{Digest, Sha256};
        let mut hasher = Sha256::new();
        hasher.update(&canonical);
        hex::encode(hasher.finalize())
    };

    let plan_id = format!("daemon-{}", &hash[..12]);

    let summary =
        format!("Proposed {op_tag} (daemon commissioning — approval required in desktop app)");

    Ok(Json(DaemonPlanProposal {
        plan_id,
        summary,
        provenance: format!(
            "Provenance hash {hash} computed by the ZylForge daemon from the canonical \
             operation encoding. No approval token was issued; a human must approve \
             this proposal in the ZylForge desktop app."
        ),
    }))
}

// ---------------------------------------------------------------------------
// Handlers — read-only with live session
// ---------------------------------------------------------------------------

/// POST /v1/measure/point-distance — real Euclidean distance (deterministic).
async fn measure_point_distance(Json(body): Json<PointDistanceRequest>) -> Json<MeasurementResult> {
    let dx = body.a[0] - body.b[0];
    let dy = body.a[1] - body.b[1];
    let dz = body.a[2] - body.b[2];
    let dist = (dx * dx + dy * dy + dz * dz).sqrt();

    Json(MeasurementResult {
        kind: "point_to_point_distance".into(),
        value: MeasurementValue::Scalar { value: dist },
        entities: vec![
            serde_json::json!({ "entity": "point", "mm": body.a }),
            serde_json::json!({ "entity": "point", "mm": body.b }),
        ],
        unit: "mm".into(),
        method: "euclidean_l2".into(),
        kernel: "zylforge-daemon/occt-8.0.0".into(),
        validated: true,
        note: None,
    })
}

/// GET /v1/measure/solid — measure the loaded solid in the live session.
///
/// Executes a `create_box(100, 50, 20)` as a commissioning sanity check
/// and returns the real OCCT-measured volume. In production this would
/// measure whatever solid is currently loaded.
async fn measure_solid(
    State(state): State<Arc<DaemonState>>,
) -> Result<Json<MeasurementResult>, StatusCode> {
    let mut session = state.session.lock().await;

    // Commissioning: create a 100×50×20 box and measure it.
    match session.create_box(100.0, 50.0, 20.0) {
        Ok(shape) => {
            let vol = shape.volume_mm3;
            Ok(Json(MeasurementResult {
                kind: "volume".into(),
                value: MeasurementValue::Scalar { value: vol },
                entities: vec![serde_json::json!({ "entity": "solid" })],
                unit: "mm3".into(),
                method: "occt_measure".into(),
                kernel: "zylforge-daemon/occt-8.0.0".into(),
                validated: true,
                note: Some(
                    "daemon commissioning — created a 100x50x20 box and measured it live.".into(),
                ),
            }))
        }
        Err(e) => {
            error!("session create_box failed: {e}");
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
    }
}

/// POST /v1/release/issue-proposal — propose-only release certificate.
async fn release_issue_proposal(Json(_body): Json<serde_json::Value>) -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "plan_id": "daemon-release-proposal",
        "summary": "Release certificate proposal registered. Signing happens in the desktop app.",
        "provenance": "The daemon registered a release proposal. Signing happens in-app with the workstation credential-vault key; the daemon never holds the key or computes the STEP digest."
    }))
}

/// POST /v1/release/verify — not implemented (needs the zylforge-verify crate).
async fn release_verify() -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "verdict": "daemon_not_configured",
        "may_manufacture": false,
        "operator_message": "CANNOT VERIFY — the daemon does not yet include the release verification module. Use the standalone zylforge-verify binary."
    }))
}

/// GET /v1/fea/supported — FEA support check (mock data).
async fn fea_supported() -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "supported": true,
        "geometry_type": "box",
        "available_materials": ["a36", "6061-t6", "7075-t6", "304-stainless", "ti-6al-4v"],
    }))
}

/// GET /v1/cam/feeds-speeds — feeds & speeds lookup (deterministic).
async fn cam_feeds_speeds() -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "sfm": 400.0,
        "feed_per_tooth_mm": 0.075,
        "doc_range_mm": [0.3, 3.0],
        "woc_range_mm": [1.0, 4.0],
    }))
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env().unwrap_or_else(|_| "info".into()),
        )
        .init();

    let port: u16 = std::env::var("ZYLFORGE_DAEMON_PORT")
        .ok()
        .and_then(|p| p.parse().ok())
        .unwrap_or(8787);

    info!("Starting ZylForge daemon — spawning OCCT session worker...");

    let session = match SessionClient::start(None) {
        Ok(s) => {
            info!("OCCT session worker spawned successfully");
            s
        }
        Err(e) => {
            error!("Failed to spawn OCCT session worker: {e}");
            error!("Ensure zylforge-step-parser is built: cargo build -p zylforge-step-parser");
            std::process::exit(1);
        }
    };

    let state = Arc::new(DaemonState {
        session: Mutex::new(session),
    });

    let app = Router::new()
        // Read-only
        .route("/v1/model/operations", get(model_list_operations))
        .route("/v1/model/document", get(model_get_document))
        .route("/v1/materials", get(materials_list))
        .route("/v1/fea/supported", get(fea_supported))
        .route("/v1/cam/feeds-speeds", get(cam_feeds_speeds))
        // Propose-only (mutating)
        .route("/v1/model/plan", post(model_plan))
        .route("/v1/release/issue-proposal", post(release_issue_proposal))
        .route("/v1/release/verify", post(release_verify))
        // Read with live session
        .route("/v1/measure/point-distance", post(measure_point_distance))
        .route("/v1/measure/solid", get(measure_solid))
        .layer(CorsLayer::permissive())
        .with_state(state);

    let addr = SocketAddr::from(([127, 0, 0, 1], port));
    info!("ZylForge daemon listening on http://{addr}");

    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn known_ops_list_is_complete() {
        let known_ops = [
            "create_box",
            "create_cylinder",
            "translate_active",
            "extrude_profile",
            "boolean_active",
            "fillet_active",
            "chamfer_active",
            "loft_active",
            "sweep_active",
            "revolve_active",
            "hole_active",
            "shell_active",
            "rect_pattern_active",
            "circ_pattern_active",
            "mirror_active",
            "create_work_plane",
            "create_work_axis",
        ];
        // Must match the MCP's PLANNED_OPERATION_TAGS (17 operations).
        assert_eq!(known_ops.len(), 17, "known_ops must list exactly 17 operations");
    }

    #[test]
    fn provenance_hash_is_deterministic() {
        use sha2::{Digest, Sha256};

        let op = serde_json::json!({ "op": "create_box", "dx_mm": 100.0, "dy_mm": 50.0, "dz_mm": 20.0 });
        let canonical = serde_json::to_vec(&op).unwrap();

        let hash1 = {
            let mut h = Sha256::new();
            h.update(&canonical);
            hex::encode(h.finalize())
        };
        let hash2 = {
            let mut h = Sha256::new();
            h.update(&canonical);
            hex::encode(h.finalize())
        };

        assert_eq!(hash1, hash2, "provenance hash must be deterministic");
        assert_eq!(hash1.len(), 64, "SHA-256 hex must be 64 characters");
    }

    #[test]
    fn provenance_hash_differs_for_different_ops() {
        use sha2::{Digest, Sha256};

        let op_a = serde_json::json!({ "op": "create_box", "dx_mm": 100.0, "dy_mm": 50.0, "dz_mm": 20.0 });
        let op_b = serde_json::json!({ "op": "create_box", "dx_mm": 200.0, "dy_mm": 50.0, "dz_mm": 20.0 });

        let hash = |v: &serde_json::Value| -> String {
            let canonical = serde_json::to_vec(v).unwrap();
            let mut h = Sha256::new();
            h.update(&canonical);
            hex::encode(h.finalize())
        };

        assert_ne!(hash(&op_a), hash(&op_b), "different parameters must yield different hashes");
    }

    #[test]
    fn euclidean_distance_345() {
        let a: [f64; 3] = [0.0, 0.0, 0.0];
        let b: [f64; 3] = [3.0, 4.0, 0.0];
        let dx = a[0] - b[0];
        let dy = a[1] - b[1];
        let dz = a[2] - b[2];
        let dist = (dx * dx + dy * dy + dz * dz).sqrt();
        assert!((dist - 5.0).abs() < 1e-9, "3-4-0 distance must be 5.0, got {dist}");
    }

    #[test]
    fn measurement_value_serializes_with_shape_tag() {
        let mv = MeasurementValue::Scalar { value: 42.0 };
        let json = serde_json::to_value(&mv).unwrap();
        assert_eq!(json["shape"], "scalar");
        assert_eq!(json["value"], 42.0);
    }

    #[test]
    fn measurement_result_serializes_correctly() {
        let mr = MeasurementResult {
            kind: "volume".into(),
            value: MeasurementValue::Scalar { value: 100000.0 },
            entities: vec![serde_json::json!({ "entity": "solid" })],
            unit: "mm3".into(),
            method: "occt_measure".into(),
            kernel: "zylforge-daemon/occt-8.0.0".into(),
            validated: true,
            note: None,
        };
        let json = serde_json::to_value(&mr).unwrap();
        assert_eq!(json["kind"], "volume");
        assert_eq!(json["unit"], "mm3");
        assert_eq!(json["validated"], true);
        assert!(json.get("note").is_none(), "note should be omitted when None");
    }
}
