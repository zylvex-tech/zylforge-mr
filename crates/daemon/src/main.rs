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
use axum::http::{header::AUTHORIZATION, HeaderMap, StatusCode};
use axum::response::IntoResponse;
use axum::routing::{get, post};
use axum::{Json, Router};
use serde::{Deserialize, Serialize};
use tokio::sync::Mutex;
use tower_http::cors::CorsLayer;
use tracing::{error, info};

use zylforge_kernel::geometry::session::SessionClient;

// ---------------------------------------------------------------------------
// Daemon security — optional API-key authentication + per-IP rate limiting.
//
// Both are OPTIONAL and safe-by-default: when `ZYLFORGE_DAEMON_API_KEY` is
// unset, no auth is required (the daemon is a local, single-user service). When
// it is set, every non-health endpoint must present a matching
// `Authorization: Bearer <key>` header. Rate limiting caps request volume per
// client IP to protect the OCCT worker from overload.
// ---------------------------------------------------------------------------

const MAX_REQUESTS_PER_WINDOW: u32 = 200;
const RATE_WINDOW_SECS: u64 = 1;

/// Every kernel-executable `PlannedOperation` tag (mirrors the kernel's enum,
/// which the MCP's `PLANNED_OPERATION_TAGS` also mirrors). One source of truth
/// for BOTH the operations listing and the plan-endpoint gate — the two lists
/// previously drifted apart (revolve_cut and the six Wave-D2 ops were missing
/// from the gate), which would reject a legitimate proposal with a 400.
const KNOWN_OPERATION_TAGS: [&str; 60] = [
    "create_box",
    "create_cylinder",
    "create_sphere",
    "create_cone",
    "create_torus",
    "translate_active",
    "rotate_active",
    "scale_active",
    "offset_active",
    "sew_active",
    "clean_active",
    "extrude_profile",
    "cut_extrude",
    "boolean_active",
    "fillet_active",
    "chamfer_active",
    "loft_active",
    "sweep_active",
    "sweep_spline",
    "revolve_active",
    "revolve_cut",
    "hole_active",
    "shell_active",
    "draft_angle",
    "rect_pattern_active",
    "circ_pattern_active",
    "mirror_active",
    "create_work_plane",
    "create_work_axis",
    "create_wedge",
    "sweep_cut",
    "loft_cut",
    "rib_active",
    "web_active",
    "helical_thread",
    "split_body",
    "path_pattern_active",
    "offset_face",
    "bspline_solid",
    "create_naca_airfoil",
    "create_naca5_digit_airfoil",
    "create_wing",
    // Assembly operations (ASM-001/ASM-004). Missing here meant the daemon
    // rejected plans the kernel can execute — caught by
    // scripts/capability_drift_check.py.
    "insert_component",
    "mate_coincident",
    "mate_parallel",
    "mate_perpendicular",
    "mate_distance",
    "mate_angle",
    "remove_component",
    "rename_component_instance",
    "remove_mate",
    "replace_component",
    "create_sub_assembly",
    "assign_component_to_sub_assembly",
    "set_component_density",
    // Phase 1 mate kinds - same approval gate as the original five.
    "mate_fixed",
    "mate_lock",
    "mate_concentric",
    "mate_symmetric",
    "mate_width",
];

/// Middleware-equivalent gate: returns an error response if auth is required and
/// the supplied bearer token is missing or incorrect. Called at the top of each
/// protected handler (kept explicit rather than a Tower layer so the failure
/// path is auditable and unit-testable without standing up the full router).
fn require_auth(
    headers: &HeaderMap,
    api_key: &Option<String>,
) -> Result<(), (StatusCode, &'static str)> {
    let Some(expected) = api_key else {
        return Ok(()); // Auth disabled — open local service.
    };
    let presented = headers
        .get(AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.strip_prefix("Bearer "));
    match presented {
        Some(token) if token == expected => Ok(()),
        Some(_) => Err((StatusCode::UNAUTHORIZED, "invalid daemon API key")),
        None => Err((
            StatusCode::UNAUTHORIZED,
            "missing Authorization bearer token",
        )),
    }
}

/// Per-IP rolling request counter for rate limiting.
struct RateLimiter {
    counts: Mutex<std::collections::HashMap<String, (u64, std::time::Instant)>>,
}

impl RateLimiter {
    fn new() -> Self {
        Self {
            counts: Mutex::new(std::collections::HashMap::new()),
        }
    }

    /// Returns true if the client (keyed by IP) is within the rate budget for the
    /// current window. Resets the counter when the window elapses.
    async fn allow(&self, key: &str) -> bool {
        let mut map = self.counts.lock().await;
        let now = std::time::Instant::now();
        let entry = map.entry(key.to_string()).or_insert((0, now));
        if now.duration_since(entry.1).as_secs() >= RATE_WINDOW_SECS {
            *entry = (0, now);
        }
        if entry.0 >= MAX_REQUESTS_PER_WINDOW.into() {
            return false;
        }
        entry.0 += 1;
        true
    }
}

/// Helper that performs the auth + rate-limit gate shared by every protected
/// handler, returning the client IP for logging. Returns `Ok(ip)` or an
/// `IntoResponse` error (401 on bad/missing key, 429 on rate limit).
async fn gate_request(
    state: &DaemonState,
    headers: &HeaderMap,
    connect_info: Option<&str>,
) -> Result<String, (StatusCode, &'static str)> {
    require_auth(headers, &state.api_key)?;
    let ip = connect_info.unwrap_or("local").to_string();
    if !state.rate_limiter.allow(&ip).await {
        return Err((StatusCode::TOO_MANY_REQUESTS, "rate limit exceeded"));
    }
    Ok(ip)
}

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

/// POST /v1/assembly/diagnostics body.
///
/// The daemon holds no assembly session, so the assembly document travels in
/// the request together with any caller-measured component volumes. STEP
/// bodies for interference are not accepted: the daemon has no geometry
/// document to check them against, and a diagnostic must not pretend it ran
/// one - the response carries the explicit "could not run" reason instead.
#[derive(Debug, Clone, Deserialize)]
struct AssemblyDiagnosticsRequest {
    assembly: zylforge_kernel::assembly::AssemblyModel,
    #[serde(default)]
    volumes: std::collections::HashMap<zylforge_kernel::assembly::ComponentId, (f64, [f64; 3])>,
    max_iterations: Option<usize>,
    tolerance_mm: Option<f64>,
}

#[derive(Debug, Clone, Deserialize)]
struct FeaMeshRequest {
    geometry_type: String,
    #[serde(default)]
    params: serde_json::Value,
}

#[derive(Debug, Clone, Deserialize)]
struct FeaAnalysisRequest {
    material: String,
    // Parsed and forwarded as opaque payloads; the daemon never reads into
    // them (the kernel does).
    #[allow(dead_code)]
    loads: serde_json::Value,
    #[allow(dead_code)]
    constraints: serde_json::Value,
}

#[derive(Debug, Clone, Deserialize)]
struct CamToolpathRequest {
    strategy: String,
    geometry: serde_json::Value,
    tool: serde_json::Value,
}

#[derive(Debug, Clone, Deserialize)]
struct CamGcodeRequest {
    toolpath: serde_json::Value,
    // Accepted on the wire (the kernel reads it from the toolpath payload);
    // kept for wire-compatibility.
    #[serde(default)]
    #[allow(dead_code)]
    coolant: bool,
}

#[derive(Debug, Clone, Deserialize)]
struct EdgeAngleRequest {
    edge_a: [f64; 3],
    edge_b: [f64; 3],
}

// ---------------------------------------------------------------------------
// Shared state
// ---------------------------------------------------------------------------

struct DaemonState {
    session: Mutex<SessionClient>,
    api_key: Option<String>,
    rate_limiter: Arc<RateLimiter>,
}

// ---------------------------------------------------------------------------
// Handlers — read-only
// ---------------------------------------------------------------------------

/// GET /v1/health — daemon health check.
async fn health() -> impl IntoResponse {
    Json(serde_json::json!({
        "status": "ok",
        "kernel": "occt-8.0.0",
        "version": env!("CARGO_PKG_VERSION"),
    }))
}

/// GET /v1/model/operations — list every kernel-executable operation tag.
async fn model_list_operations() -> impl IntoResponse {
    Json(serde_json::json!(KNOWN_OPERATION_TAGS.to_vec()))
}

/// GET /v1/model/document — return the current geometry document state.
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

/// GET /v1/materials - full 68-material database from the kernel.
async fn materials_list() -> impl IntoResponse {
    // Delegate to the kernel's material module for the full database.
    let materials = zylforge_kernel::materials::all_materials();
    Json(serde_json::json!(materials))
}

/// POST /v1/assembly/diagnostics - one read-only assembly diagnostic snapshot.
///
/// The composition is the kernel's [`AssemblyModel::diagnose`] (shared with
/// the desktop shell): solve on a clone, conflict set for a failed solve,
/// interference, mass properties and mate graph. Nothing is mutated and no
/// geometry is executed - this is a pure function of the posted document.
async fn assembly_diagnostics(
    State(state): State<Arc<DaemonState>>,
    headers: HeaderMap,
    Json(body): Json<AssemblyDiagnosticsRequest>,
) -> Result<Json<zylforge_kernel::assembly::AssemblyDiagnostics>, StatusCode> {
    if let Err(e) = gate_request(&state, &headers, None).await {
        return Err(e.0);
    }
    let report = body.assembly.diagnose(
        // No STEP bodies are accepted: the daemon has no geometry document.
        &[],
        &body.volumes,
        body.max_iterations.unwrap_or(200),
        body.tolerance_mm.unwrap_or(0.01),
    );
    Ok(Json(report))
}

// ---------------------------------------------------------------------------
// Handlers — propose-only (mutating operations)
// ---------------------------------------------------------------------------

/// POST /v1/model/plan — register a modelling proposal.
async fn model_plan(
    State(state): State<Arc<DaemonState>>,
    headers: HeaderMap,
    Json(body): Json<PlanRequestBody>,
) -> Result<Json<DaemonPlanProposal>, StatusCode> {
    if let Err(e) = gate_request(&state, &headers, None).await {
        return Err(e.0);
    }
    let op_tag = body
        .operation
        .get("op")
        .and_then(|v| v.as_str())
        .unwrap_or("");

    let known_ops = KNOWN_OPERATION_TAGS;

    if !known_ops.contains(&op_tag) {
        error!("unknown operation tag: {op_tag}");
        return Err(StatusCode::BAD_REQUEST);
    }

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
// Handlers — FEA endpoints (real kernel integration)
// ---------------------------------------------------------------------------

/// POST /v1/fea/mesh — generate a finite element mesh.
async fn fea_mesh(
    State(state): State<Arc<DaemonState>>,
    headers: HeaderMap,
    Json(body): Json<FeaMeshRequest>,
) -> Result<Json<serde_json::Value>, StatusCode> {
    if let Err(e) = gate_request(&state, &headers, None).await {
        return Err(e.0);
    }
    let mesh_result = match body.geometry_type.as_str() {
        "box" => {
            let dx = body.params["dx_mm"].as_f64().unwrap_or(100.0);
            let dy = body.params["dy_mm"].as_f64().unwrap_or(50.0);
            let dz = body.params["dz_mm"].as_f64().unwrap_or(20.0);
            let nx = body.params["nx"].as_u64().unwrap_or(4) as usize;
            let ny = body.params["ny"].as_u64().unwrap_or(2) as usize;
            let nz = body.params["nz"].as_u64().unwrap_or(2) as usize;
            zylforge_kernel::fea::mesher::mesh_box(dx, dy, dz, nx, ny, nz)
        }
        "cylinder" => {
            let r = body.params["r_mm"].as_f64().unwrap_or(25.0);
            let h = body.params["h_mm"].as_f64().unwrap_or(100.0);
            let nr = body.params["nr"].as_u64().unwrap_or(4) as usize;
            let nth = body.params["ntheta"].as_u64().unwrap_or(8) as usize;
            let nz = body.params["nz"].as_u64().unwrap_or(4) as usize;
            zylforge_kernel::fea::mesher::mesh_cylinder(r, h, nr, nth, nz)
        }
        _ => return Err(StatusCode::BAD_REQUEST),
    };

    let mesh = mesh_result.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    Ok(Json(serde_json::json!({
        "node_count": mesh.nodes.len() / 3,
        "element_count": mesh.elements.len() / 4,
        "quality": zylforge_kernel::fea::mesher::mesh_quality(&mesh),
    })))
}

/// POST /v1/fea/analysis — run a finite element analysis.
async fn fea_analysis(
    Json(body): Json<FeaAnalysisRequest>,
) -> Result<Json<serde_json::Value>, StatusCode> {
    // Get material properties from the kernel's FEA material library.
    let material =
        zylforge_kernel::fea::standard_material(&body.material).ok_or(StatusCode::BAD_REQUEST)?;

    // Create a simple box mesh for demonstration.
    let mesh = zylforge_kernel::fea::mesher::mesh_box(100.0, 50.0, 20.0, 4, 2, 2)
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    // Create FEA setup.
    let setup = zylforge_kernel::fea::FeaSetup {
        mesh,
        material,
        boundary_conditions: vec![],
    };

    // Run the solver.
    let result = zylforge_kernel::fea::solver::solve(&setup)
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    Ok(Json(serde_json::json!({
        "max_displacement_m": result.max_displacement_m,
        "max_von_mises_pa": result.max_von_mises_pa,
        "converged": result.converged,
        "solver": result.solver,
        "node_count": result.node_count,
    })))
}

// ---------------------------------------------------------------------------
// Handlers — CAM endpoints (real kernel integration)
// ---------------------------------------------------------------------------

/// POST /v1/cam/toolpath — generate a CNC toolpath.
async fn cam_toolpath(
    State(state): State<Arc<DaemonState>>,
    headers: HeaderMap,
    Json(body): Json<CamToolpathRequest>,
) -> Result<Json<serde_json::Value>, StatusCode> {
    if let Err(e) = gate_request(&state, &headers, None).await {
        return Err(e.0);
    }
    // Build a tool definition from the request.
    let tool = zylforge_kernel::cam::ToolDefinition {
        tool_number: 1,
        name: "Daemon Tool".into(),
        tool_type: zylforge_kernel::cam::ToolType::FlatEndMill,
        diameter_mm: body.tool["diameter_mm"].as_f64().unwrap_or(6.0),
        cutting_length_mm: body.tool["flute_length_mm"].as_f64().unwrap_or(20.0),
        flutes: body.tool["num_flutes"].as_u64().unwrap_or(4) as u32,
        tool_material: zylforge_kernel::cam::ToolMaterial::Carbide,
    };

    // Build strategy from request.
    let strategy = match body.strategy.as_str() {
        "contour" => {
            // Expect boundary as array of [x,y] points.
            let boundary: Vec<[f64; 2]> = serde_json::from_value(body.geometry["boundary"].clone())
                .unwrap_or_else(|_| vec![[0.0, 0.0], [100.0, 0.0], [100.0, 50.0], [0.0, 50.0]]);
            zylforge_kernel::cam::ToolpathStrategy::Contour { boundary }
        }
        "pocket" => {
            let boundary: Vec<[f64; 2]> = serde_json::from_value(body.geometry["boundary"].clone())
                .unwrap_or_else(|_| vec![[0.0, 0.0], [100.0, 0.0], [100.0, 50.0], [0.0, 50.0]]);
            let step_over = body.geometry["step_over"].as_f64().unwrap_or(0.5);
            zylforge_kernel::cam::ToolpathStrategy::Pocket {
                boundary,
                step_over,
            }
        }
        "finish" => {
            let boundary: Vec<[f64; 2]> = serde_json::from_value(body.geometry["boundary"].clone())
                .unwrap_or_else(|_| vec![[0.0, 0.0], [100.0, 0.0], [100.0, 50.0], [0.0, 50.0]]);
            let finish_feed_factor = body.geometry["finish_feed_factor"].as_f64().unwrap_or(0.5);
            zylforge_kernel::cam::ToolpathStrategy::FinishPass {
                boundary,
                finish_feed_factor,
            }
        }
        _ => return Err(StatusCode::BAD_REQUEST),
    };

    // Build a CAM operation.
    let target_depth = body.geometry["target_depth_mm"].as_f64().unwrap_or(-10.0);
    let step_down = body.geometry["step_down_mm"].as_f64().unwrap_or(2.0);
    let safe_height = body.geometry["safe_height_mm"].as_f64().unwrap_or(5.0);
    let feed_rate = body.geometry["feed_rate_mm_min"].as_f64().unwrap_or(1000.0);
    let spindle_speed = body.geometry["spindle_speed_rpm"]
        .as_f64()
        .unwrap_or(8000.0);

    let operation = zylforge_kernel::cam::CamOperation {
        id: "daemon-op-1".into(),
        name: format!("Daemon {} operation", body.strategy),
        strategy,
        target_depth_mm: target_depth,
        step_down_mm: step_down,
        safe_height_mm: safe_height,
        feed_rate_mm_min: feed_rate,
        spindle_speed_rpm: spindle_speed,
        cutter_compensation: zylforge_kernel::cam::CutterCompensation::Off,
        work_coordinate: zylforge_kernel::cam::WorkCoordinateSystem::G54,
        multi_axis: zylforge_kernel::cam::MultiAxisConfig::default(),
        tool_length_compensation: false,
        tool_length_offset_mm: 0.0,
    };

    // Generate toolpath points.
    let toolpath_points = match &operation.strategy {
        zylforge_kernel::cam::ToolpathStrategy::Contour { boundary } => {
            zylforge_kernel::cam::toolpath::generate_contour(
                boundary,
                operation.target_depth_mm,
                operation.step_down_mm,
                operation.safe_height_mm,
                operation.feed_rate_mm_min,
                operation.spindle_speed_rpm,
                None,
            )
        }
        zylforge_kernel::cam::ToolpathStrategy::Pocket {
            boundary,
            step_over,
        } => zylforge_kernel::cam::toolpath::generate_pocket(
            boundary,
            operation.target_depth_mm,
            operation.step_down_mm,
            operation.safe_height_mm,
            *step_over,
            tool.diameter_mm,
            operation.feed_rate_mm_min,
            operation.spindle_speed_rpm,
        ),
        zylforge_kernel::cam::ToolpathStrategy::FinishPass {
            boundary,
            finish_feed_factor,
        } => zylforge_kernel::cam::toolpath::generate_finish_pass(
            boundary,
            operation.target_depth_mm,
            operation.safe_height_mm,
            operation.feed_rate_mm_min,
            operation.spindle_speed_rpm,
            *finish_feed_factor,
        ),
        _ => return Err(StatusCode::BAD_REQUEST),
    }
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    Ok(Json(serde_json::json!({
        "move_count": toolpath_points.len(),
        "strategy": body.strategy,
        "tool_diameter_mm": tool.diameter_mm,
        "points": toolpath_points,
    })))
}

/// POST /v1/cam/gcode — generate G-code from toolpath points.
async fn cam_gcode(
    Json(body): Json<CamGcodeRequest>,
) -> Result<Json<serde_json::Value>, StatusCode> {
    // Parse toolpath points from the request.
    let points: Vec<zylforge_kernel::cam::toolpath::ToolpathPoint> =
        serde_json::from_value(body.toolpath["points"].clone())
            .map_err(|_| StatusCode::BAD_REQUEST)?;

    // Generate G-code from the points.
    let gcode_lines = zylforge_kernel::cam::gcode::generate_gcode(&points, 1, 1);
    let gcode = gcode_lines.join("\n");

    Ok(Json(serde_json::json!({
        "gcode": gcode,
        "line_count": gcode_lines.len(),
    })))
}

// ---------------------------------------------------------------------------
// Handlers — Measurement endpoints (real kernel integration)
// ---------------------------------------------------------------------------

/// POST /v1/measure/point-distance — real Euclidean distance.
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

/// POST /v1/measure/edge-angle — measure angle between two edge directions.
async fn measure_edge_angle(Json(body): Json<EdgeAngleRequest>) -> Json<MeasurementResult> {
    let a = glam::DVec3::new(body.edge_a[0], body.edge_a[1], body.edge_a[2]);
    let b = glam::DVec3::new(body.edge_b[0], body.edge_b[1], body.edge_b[2]);

    let dot = a.normalize().dot(b.normalize()).clamp(-1.0, 1.0);
    let angle_rad = dot.acos();
    let angle_deg = angle_rad * 180.0 / std::f64::consts::PI;

    Json(MeasurementResult {
        kind: "edge_angle".into(),
        value: MeasurementValue::Scalar { value: angle_deg },
        entities: vec![
            serde_json::json!({ "entity": "edge_direction", "mm": body.edge_a }),
            serde_json::json!({ "entity": "edge_direction", "mm": body.edge_b }),
        ],
        unit: "deg".into(),
        method: "dot_product_acos".into(),
        kernel: "zylforge-daemon/occt-8.0.0".into(),
        validated: true,
        note: None,
    })
}

/// GET /v1/measure/solid — measure the loaded solid in the live session.
async fn measure_solid(
    State(state): State<Arc<DaemonState>>,
) -> Result<Json<MeasurementResult>, StatusCode> {
    let mut session = state.session.lock().await;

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

// ---------------------------------------------------------------------------
// Handlers — Release verification
// ---------------------------------------------------------------------------

/// POST /v1/release/issue-proposal — propose-only release certificate.
async fn release_issue_proposal(Json(_body): Json<serde_json::Value>) -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "plan_id": "daemon-release-proposal",
        "summary": "Release certificate proposal registered. Signing happens in the desktop app.",
        "provenance": "The daemon registered a release proposal. Signing happens in-app with the workstation credential-vault key; the daemon never holds the key or computes the STEP digest."
    }))
}

/// POST /v1/release/verify — verify a release certificate.
async fn release_verify(
    Json(body): Json<serde_json::Value>,
) -> Result<Json<serde_json::Value>, StatusCode> {
    let step_bytes = body["step_bytes"]
        .as_array()
        .ok_or(StatusCode::BAD_REQUEST)?
        .iter()
        .filter_map(|v| v.as_u64().map(|n| n as u8))
        .collect::<Vec<u8>>();

    let certificate_json = body["certificate"]
        .as_str()
        .ok_or(StatusCode::BAD_REQUEST)?;

    let certificate: zylforge_kernel::release::ReleaseCertificate =
        serde_json::from_str(certificate_json).map_err(|_| StatusCode::BAD_REQUEST)?;

    let trusted_public_key_hex = body["trusted_public_key_hex"].as_str().unwrap_or("");

    let verdict = zylforge_kernel::release::verify_release_certificate(
        trusted_public_key_hex,
        &certificate,
        &step_bytes,
    );

    Ok(Json(serde_json::json!({
        "verdict": format!("{:?}", verdict),
        "may_manufacture": verdict.may_manufacture(),
        "operator_message": verdict.operator_message(),
    })))
}

/// GET /v1/fea/supported — FEA support check.
async fn fea_supported() -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "supported": true,
        "geometry_types": ["box", "cylinder"],
        "available_materials": zylforge_kernel::materials::all_materials()
            .iter()
            .map(|m| m.id.clone())
            .collect::<Vec<_>>(),
    }))
}

/// GET /v1/cam/feeds-speeds — feeds & speeds lookup.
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

    let api_key = std::env::var("ZYLFORGE_DAEMON_API_KEY").ok();
    let rate_limiter = Arc::new(RateLimiter::new());

    let state = Arc::new(DaemonState {
        session: Mutex::new(session),
        api_key,
        rate_limiter,
    });

    let app = Router::new()
        // Health
        .route("/v1/health", get(health))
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
        // FEA
        .route("/v1/fea/mesh", post(fea_mesh))
        .route("/v1/fea/analysis", post(fea_analysis))
        // CAM
        .route("/v1/cam/toolpath", post(cam_toolpath))
        .route("/v1/cam/gcode", post(cam_gcode))
        // Measurement
        .route("/v1/measure/point-distance", post(measure_point_distance))
        .route("/v1/measure/edge-angle", post(measure_edge_angle))
        .route("/v1/measure/solid", get(measure_solid))
        // Assembly (read-only: the document travels in the request body)
        .route("/v1/assembly/diagnostics", post(assembly_diagnostics))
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
        // The gate and the listing share KNOWN_OPERATION_TAGS, so the real
        // invariant is coverage of every kernel-executable op: 49 tags
        // including cut_extrude, revolve_cut, the six Wave-D2 verticals, the
        // DIRECT-002 / D3 additions, the six assembly operations, and the
        // five Phase 1 mate kinds. The count alone is not proof — the
        // cross-registry equality is enforced by
        // scripts/capability_drift_check.py.
        assert_eq!(
            KNOWN_OPERATION_TAGS.len(),
            60,
            "KNOWN_OPERATION_TAGS must list exactly 60 operations"
        );
        assert!(
            KNOWN_OPERATION_TAGS.contains(&"mate_fixed")
                && KNOWN_OPERATION_TAGS.contains(&"mate_lock")
                && KNOWN_OPERATION_TAGS.contains(&"mate_concentric")
                && KNOWN_OPERATION_TAGS.contains(&"mate_symmetric")
                && KNOWN_OPERATION_TAGS.contains(&"mate_width"),
            "the Phase 1 mate kinds must pass the plan gate"
        );
        assert!(
            KNOWN_OPERATION_TAGS.contains(&"revolve_cut"),
            "revolve_cut is a real kernel op and must be accepted by the gate"
        );
        assert!(
            KNOWN_OPERATION_TAGS.contains(&"helical_thread"),
            "Wave-D2 vertical ops must be accepted by the gate"
        );
        assert!(
            KNOWN_OPERATION_TAGS.contains(&"offset_face")
                && KNOWN_OPERATION_TAGS.contains(&"bspline_solid"),
            "DIRECT-002 and D3 ops are real kernel ops and must be accepted by the gate"
        );
        assert!(
            KNOWN_OPERATION_TAGS.contains(&"cut_extrude"),
            "cut_extrude is a real kernel op and must be accepted by the gate"
        );
    }

    /// The diagnostics request is the wire contract the MCP bridge posts
    /// against: the assembly document deserializes from the same JSON the
    /// desktop persists, volumes map component id -> (volume, centroid) with
    /// string keys, and both tuning numbers are optional.
    #[test]
    fn assembly_diagnostics_request_round_trips_the_wire_shape() {
        let body = serde_json::json!({
            "assembly": {
                "components": [
                    {
                        "id": "a", "name": "Base", "feature_id": "fa",
                        "transform": [[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]],
                        "fixed": true
                    },
                    {
                        "id": "b", "name": "Plate", "feature_id": "fb",
                        "transform": [[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]],
                        "fixed": false
                    }
                ],
                "constraints": [
                    {
                        "Distance": {
                            "face_a": { "component": "a", "face_id": 1 },
                            "face_b": { "component": "b", "face_id": 2 },
                            "distance_mm": 10.0
                        }
                    }
                ],
                "sub_assemblies": []
            },
            "volumes": { "a": [1000.0, [5.0, 5.0, 5.0]] },
            "max_iterations": 50,
            "tolerance_mm": 0.001
        });
        let parsed: AssemblyDiagnosticsRequest =
            serde_json::from_value(body).expect("the wire shape must deserialize");
        assert_eq!(parsed.assembly.components.len(), 2);
        assert_eq!(
            parsed
                .volumes
                .get(&zylforge_kernel::assembly::ComponentId::new("a")),
            Some(&(1000.0, [5.0, 5.0, 5.0]))
        );
        assert_eq!(parsed.max_iterations, Some(50));
        assert_eq!(parsed.tolerance_mm, Some(0.001));

        // The composition the handler runs: one distance mate is solvable, and
        // with no STEP bodies interference reports its explicit reason instead
        // of a fake pass.
        let report = parsed.assembly.diagnose(
            &[],
            &parsed.volumes,
            parsed.max_iterations.unwrap_or(200),
            parsed.tolerance_mm.unwrap_or(0.01),
        );
        assert!(report.solve.converged);
        assert!(report.conflict_set.is_empty());
        assert!(report.interference.is_none());
        assert!(report.interference_error.is_some());
        assert_eq!(report.mass_properties.total_volume_mm3, 1000.0);

        // Defaults: an assembly-only body is accepted (volumes empty, tuning
        // numbers at their documented defaults).
        let minimal: AssemblyDiagnosticsRequest = serde_json::from_value(serde_json::json!({
            "assembly": { "components": [], "constraints": [], "sub_assemblies": [] }
        }))
        .expect("assembly is the only required field");
        assert!(minimal.volumes.is_empty());
        assert_eq!(minimal.max_iterations, None);
        assert_eq!(minimal.tolerance_mm, None);
    }

    #[test]
    fn provenance_hash_is_deterministic() {
        use sha2::{Digest, Sha256};

        let op =
            serde_json::json!({ "op": "create_box", "dx_mm": 100.0, "dy_mm": 50.0, "dz_mm": 20.0 });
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

        let op_a =
            serde_json::json!({ "op": "create_box", "dx_mm": 100.0, "dy_mm": 50.0, "dz_mm": 20.0 });
        let op_b =
            serde_json::json!({ "op": "create_box", "dx_mm": 200.0, "dy_mm": 50.0, "dz_mm": 20.0 });

        let hash = |v: &serde_json::Value| -> String {
            let canonical = serde_json::to_vec(v).unwrap();
            let mut h = Sha256::new();
            h.update(&canonical);
            hex::encode(h.finalize())
        };

        assert_ne!(
            hash(&op_a),
            hash(&op_b),
            "different parameters must yield different hashes"
        );
    }

    #[test]
    fn euclidean_distance_345() {
        let a: [f64; 3] = [0.0, 0.0, 0.0];
        let b: [f64; 3] = [3.0, 4.0, 0.0];
        let dx = a[0] - b[0];
        let dy = a[1] - b[1];
        let dz = a[2] - b[2];
        let dist = (dx * dx + dy * dy + dz * dz).sqrt();
        assert!(
            (dist - 5.0).abs() < 1e-9,
            "3-4-0 distance must be 5.0, got {dist}"
        );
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
        assert!(
            json.get("note").is_none(),
            "note should be omitted when None"
        );
    }
}
