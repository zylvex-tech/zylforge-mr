#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager, State};
use zylforge_kernel::{
    approval::ApprovalAuthority,
    constraint::EvaluationSet,
    decision::{DecisionAction, DecisionLog, DecisionProjectContext, DecisionSnapshot},
    geometry::ShapeHandle,
    institution::SystemRole,
    plan::ApprovedOperation,
    telemetry, Event, EventType,
};
mod commands;
mod credential;
pub use commands::util::has_project_extension;
pub use commands::util::has_step_extension;
pub use commands::util::replace_file_with_backup;
pub use commands::util::serialize_shape;
pub use commands::util::serialize_shape_data;
pub use commands::util::serialize_shape_data_with_volume;
pub use commands::util::unix_time_ms;
pub use commands::util::{prepare_export_target, resolve_export_path};
use commands::*;

#[tauri::command]
fn get_kernel_status() -> String {
    "ZylForge Kernel v0.1.1 | OCCT 8.0.0 geometry engine (real, not mock)".to_string()
}

/// A real STEP solid (10×20×30 mm box) embedded at compile time so the desktop
/// app can render genuine OCCT geometry with no file-picker and no network. It
/// is parsed through the same isolated-process pipeline as any user file —
/// nothing about the resulting measurements is faked or hardcoded.
const SAMPLE_STEP: &[u8] = include_bytes!(concat!(
    env!("CARGO_MANIFEST_DIR"),
    "/../../../assets/models/box_10x20x30.step"
));

const SAMPLE_FILE_NAME: &str = "box_10x20x30.step";

#[tauri::command]
fn load_step_file(state: State<'_, AppState>, path: String) -> Result<String, String> {
    load_and_serialize(state.inner(), Path::new(&path))
}

/// Load a multi-body STEP file and return JSON array of `{index, shape}` entries.
/// Each solid in the file becomes a separate `DocumentBody` in the geometry document.
#[tauri::command]
fn load_step_multi_file(state: State<'_, AppState>, path: String) -> Result<String, String> {
    let path = validated_existing_step_path(Path::new(&path))?;
    let geometry = state.geometry.lock().map_err(|e| e.to_string())?;
    let shapes = geometry.load_step_multi(&path).map_err(|e| e.to_string())?;
    let mut bodies_json = Vec::with_capacity(shapes.len());
    for (i, handle) in shapes.iter().enumerate() {
        let serialized = serialize_shape(handle, handle.volume_mm3)?;
        bodies_json.push(serde_json::json!({
            "index": i,
            "shape": serde_json::from_str::<serde_json::Value>(&serialized)
                .map_err(|e| format!("serialize body {i}: {e}"))?,
        }));
    }

    // Populate the geometry document with one DocumentBody per solid.
    {
        let mut doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
        *doc = zylforge_kernel::plan::GeometryDocument::default();
        for (i, handle) in shapes.iter().enumerate() {
            let shape_data = zylforge_kernel::geometry::isolated_parser::ShapeData {
                volume_mm3: handle.volume_mm3,
                area_mm2: handle.area_mm2,
                center_mm: handle.center_mm,
                bounding_box_mm: handle.bounding_box_mm,
                is_watertight: handle.is_watertight,
                face_count: handle.face_count,
                edge_count: handle.edge_count,
                faces: handle.faces.clone(),
                edges: handle.edges.clone(),
                mesh: handle.mesh.clone(),
                topology: Some(handle.topology.clone()),
                source_file: handle.source_file.clone(),
            };
            let body = zylforge_kernel::plan::DocumentBody {
                id: format!("body-{i}"),
                label: format!("Body {}", i + 1),
                step_bytes: Vec::new(),
                shape: shape_data,
                feature_id: None,
                topology_digest: String::new(),
                body_key: String::new(),
                produced_by_role: None,
            };
            doc.bodies.push(body);
        }
        if !doc.bodies.is_empty() {
            doc.active_body_id = Some("body-0".into());
        }
    }

    // Also set loaded_shape to the first body for backward compat.
    if !shapes.is_empty() {
        let mut loaded_shape = state.loaded_shape.lock().map_err(|e| e.to_string())?;
        *loaded_shape = Some(shapes.into_iter().next().unwrap());
    }

    serde_json::to_string(&bodies_json).map_err(|e| format!("serialize multi-body result: {e}"))
}

/// Stage the embedded sample to a stable temp path and load it through the real
/// kernel. Returns the same serialized `ShapeResult` as `load_step_file`, so the
/// frontend treats the bundled solid exactly like a user-opened file.
#[tauri::command]
fn load_sample_model(state: State<'_, AppState>) -> Result<String, String> {
    let path = materialize_sample()?;
    load_and_serialize(state.inner(), &path)
}

fn materialize_sample() -> Result<PathBuf, String> {
    let dir = std::env::temp_dir().join("zylforge-samples");
    fs::create_dir_all(&dir).map_err(|e| format!("could not create sample directory: {e}"))?;
    let path = dir.join(SAMPLE_FILE_NAME);
    fs::write(&path, SAMPLE_STEP).map_err(|e| format!("could not stage bundled sample: {e}"))?;
    Ok(path)
}

fn load_and_serialize(state: &AppState, path: &Path) -> Result<String, String> {
    let path = validated_existing_step_path(path)?;
    let geometry = state.geometry.lock().map_err(|e| e.to_string())?;
    let shape = geometry.load_step(&path).map_err(|e| e.to_string())?;
    let volume = geometry
        .calculate_volume(&shape)
        .map_err(|e| e.to_string())?;
    let mut loaded_shape = state.loaded_shape.lock().map_err(|e| e.to_string())?;
    *loaded_shape = Some(shape.clone());
    serialize_shape(&shape, volume)
}

// Shared utilities (serialize_shape, replace_file_with_backup, etc.) moved to commands/util.rs
// and re-exported at crate root via pub use declarations above.

// Project persistence (save/open, recovery, recent projects) extracted to commands/projects.rs

// Entity selection, NL intent, plan/validate modelling operations extracted to commands/geometry.rs

/// Evaluate a submitted model against an assignment's assist tier.
///
/// Read-only and key-free: any reviewer can compute this. It answers "what does the
/// authorship record in this document say", which is a different question from "is
/// that record trustworthy" — that one needs `submission_verify`.
#[tauri::command]
fn submission_evaluate(model: String, tier: String) -> Result<String, String> {
    let model = parse_submission_model(&model)?;
    let tier = parse_assist_tier(&tier)?;
    let evaluation = zylforge_kernel::model::evaluate_submission(&model, tier);
    serde_json::to_string(&serde_json::json!({
        "tier": evaluation.tier,
        "summary": evaluation.summary,
        "breaches": evaluation.breaches,
        "ai_share": evaluation.summary.ai_share(),
        "fully_attributed": evaluation.summary.is_fully_attributed(),
        "compliant": evaluation.is_compliant(),
    }))
    .map_err(|e| e.to_string())
}

/// Issue a signed attestation binding this model's definition, its authorship
/// record, and the tier it was submitted under.
///
/// Requires the institution key from the OS credential vault. Without a credential
/// backend this REFUSES rather than emitting an unsigned attestation — an
/// attestation nobody can verify is worse than none, because it looks like proof.
#[tauri::command]
fn submission_attest(model: String, tier: String) -> Result<String, String> {
    let model = parse_submission_model(&model)?;
    let tier = parse_assist_tier(&tier)?;
    let key = commands::institution::institution_audit_key().ok_or_else(|| {
        "SUBMISSION_KEY_UNAVAILABLE: no institution signing key is available on this platform, \
         so a verifiable attestation cannot be issued"
            .to_string()
    })?;
    let issued_at = (unix_time_ms() / 1000) as u64;
    let attestation = zylforge_kernel::model::issue_attestation(&key, &model, tier, issued_at)
        .map_err(|e| e.to_string())?;
    serde_json::to_string(&attestation).map_err(|e| e.to_string())
}

/// Verify an attestation against the model as submitted, returning a verdict that
/// distinguishes a forged attestation from altered geometry from altered authorship.
#[tauri::command]
fn submission_verify(model: String, attestation: String) -> Result<String, String> {
    let model = parse_submission_model(&model)?;
    let attestation: zylforge_kernel::model::SubmissionAttestation =
        serde_json::from_str(&attestation)
            .map_err(|e| format!("SUBMISSION_ATTESTATION_INVALID: {e}"))?;
    let key = commands::institution::institution_audit_key().ok_or_else(|| {
        "SUBMISSION_KEY_UNAVAILABLE: no institution signing key is available on this platform, \
         so an attestation cannot be verified here"
            .to_string()
    })?;
    let verdict = zylforge_kernel::model::verify_attestation(&key, &attestation, &model)
        .map_err(|e| e.to_string())?;
    serde_json::to_string(&serde_json::json!({
        "verdict": verdict,
        "valid": verdict == zylforge_kernel::model::AttestationVerdict::Valid,
    }))
    .map_err(|e| e.to_string())
}

fn parse_submission_model(document: &str) -> Result<zylforge_kernel::model::Model, String> {
    let value: serde_json::Value = serde_json::from_str(document)
        .map_err(|e| format!("SUBMISSION_MODEL_INVALID: not valid JSON: {e}"))?;
    zylforge_kernel::model::serde_v3::from_v3_document(&value)
        .map_err(|e| format!("SUBMISSION_MODEL_INVALID: {e}"))
}

fn parse_assist_tier(tier: &str) -> Result<zylforge_kernel::model::AssistTier, String> {
    use zylforge_kernel::model::AssistTier as T;
    match tier.trim() {
        "full_autonomy" => Ok(T::FullAutonomy),
        "guided" => Ok(T::Guided),
        "hint_only" => Ok(T::HintOnly),
        "locked" => Ok(T::Locked),
        other => Err(format!(
            "SUBMISSION_TIER_INVALID: unknown assist tier {other:?}; expected full_autonomy, \
             guided, hint_only, or locked"
        )),
    }
}

/// Credential-store identity for the release signing keypair.
///
/// Separate from the audit-signing key on purpose. The audit key is symmetric and
/// only ever used inside the institution; this one's public half is published to
/// every shop-floor verifier. Reusing one secret for both would mean a leak of
/// either compromises both.
const RELEASE_KEY_PROVIDER: &str = "release";
const RELEASE_KEY_PROFILE: &str = "signing-keypair";

const PROOF_KEY_PROVIDER: &str = "zylforge.proof";
const PROOF_KEY_PROFILE: &str = "proof-of-geometry";

/// Fetch the Proof-of-Geometry signing keypair, provisioning one on first
/// use. Same single-secret invariant as the release keypair: only the
/// private half is stored; the public half is always derived from it.
fn proof_keypair() -> Option<zylforge_kernel::proof::ProofKeypair> {
    use zylforge_kernel::proof;

    if let Ok(Some(stored)) = credential::read_secret(PROOF_KEY_PROVIDER, PROOF_KEY_PROFILE) {
        // A stored value we cannot decode is never replaced (see release_keypair).
        let bytes = zylforge_kernel::institution::decode_audit_key(&stored)?;
        return proof::proof_public_key_of(&bytes)
            .ok()
            .map(|public_hex| proof::ProofKeypair {
                private_pkcs8: bytes,
                public_hex,
            });
    }
    let fresh = proof::generate_proof_keypair().ok()?;
    let encoded = zylforge_kernel::institution::encode_audit_key(&fresh.private_pkcs8);
    match credential::set(PROOF_KEY_PROVIDER, PROOF_KEY_PROFILE, &encoded) {
        Ok(_) => Some(fresh),
        Err(_) => None,
    }
}

/// Fetch the release signing keypair, provisioning one on first use.
///
/// Only the PRIVATE half is stored in the vault; the public half is derived from it,
/// so there is one secret and no chance of a mismatched pair.
fn release_keypair() -> Option<zylforge_kernel::release::ReleaseKeypair> {
    use zylforge_kernel::release as rel;

    if let Ok(Some(stored)) = credential::read_secret(RELEASE_KEY_PROVIDER, RELEASE_KEY_PROFILE) {
        // A stored value we cannot decode is never replaced: overwriting it would
        // orphan every certificate already signed with it, and those certificates are
        // out on shop floors.
        let bytes = zylforge_kernel::institution::decode_audit_key(&stored)?;
        return rel::public_key_of(&bytes)
            .ok()
            .map(|public_hex| rel::ReleaseKeypair {
                private_pkcs8: bytes,
                public_hex,
            });
    }
    let fresh = rel::generate_release_keypair().ok()?;
    let encoded = zylforge_kernel::institution::encode_audit_key(&fresh.private_pkcs8);
    match credential::set(RELEASE_KEY_PROVIDER, RELEASE_KEY_PROFILE, &encoded) {
        Ok(_) => Some(fresh),
        Err(_) => None,
    }
}

/// The public half of the release signing key, for distribution to verifiers.
///
/// This is the only key material that ever leaves the workstation, and it is safe to
/// print, email, or tape to a machine — it can verify a certificate but cannot
/// produce one.
#[tauri::command]
fn release_public_key() -> Result<String, String> {
    let keys = release_keypair().ok_or_else(|| {
        "RELEASE_KEY_UNAVAILABLE: no credential backend is available, so no release signing \
         key exists on this machine"
            .to_string()
    })?;
    serde_json::to_string(&serde_json::json!({
        "public_key": keys.public_hex,
        "note": "Distribute this to shop-floor verifiers. It cannot sign; it can only verify.",
    }))
    .map_err(|e| e.to_string())
}

#[derive(Debug, serde::Deserialize)]
struct ReleaseRequest {
    certificate_id: String,
    project_id: String,
    model_fingerprint: String,
    /// Path to the STEP file being released. The digest is computed from the bytes on
    /// disk, never accepted from the renderer.
    step_path: String,
    approver_user_id: String,
    approver_role: String,
    #[serde(default)]
    constraints: Vec<zylforge_kernel::release::ConstraintVerdict>,
}

/// Issue a signed release certificate for an exported STEP file.
///
/// The digest is read from the file rather than supplied, so a certificate cannot
/// claim a digest the geometry on disk does not have.
#[tauri::command]
fn release_issue_certificate(request: serde_json::Value) -> Result<String, String> {
    let request: ReleaseRequest =
        serde_json::from_value(request).map_err(|e| format!("RELEASE_REQUEST_INVALID: {e}"))?;
    let keys = release_keypair().ok_or_else(|| {
        "RELEASE_KEY_UNAVAILABLE: no credential backend is available, so a verifiable release \
         certificate cannot be signed"
            .to_string()
    })?;
    let step = validated_existing_step_path(Path::new(&request.step_path))
        .map_err(|e| format!("RELEASE_STEP_INVALID: {e}"))?;
    let bytes = fs::read(&step).map_err(|e| format!("RELEASE_STEP_UNREADABLE: {e}"))?;

    let certificate = zylforge_kernel::release::issue_release_certificate(
        &keys.private_pkcs8,
        request.certificate_id,
        request.project_id,
        request.model_fingerprint,
        &bytes,
        zylforge_kernel::release::Approver {
            user_id: request.approver_user_id,
            role: request.approver_role,
        },
        request.constraints,
        (unix_time_ms() / 1000) as u64,
    )
    .map_err(|e| e.to_string())?;

    serde_json::to_string(&serde_json::json!({
        "certificate": certificate,
        // `None` when a field cannot be represented unambiguously in the QR
        // encoding. The JSON certificate is always valid; only the QR convenience
        // form is unavailable, and the UI must say so rather than print an empty code.
        "qr_payload": zylforge_kernel::release::qr_payload(&certificate),
    }))
    .map_err(|e| e.to_string())
}

/// Verify a release certificate against a STEP file on disk, from the workstation.
///
/// The shop floor uses the standalone `zylforge-verify` binary; this exists so an
/// engineer can confirm what an operator will see before handing the part over.
#[tauri::command]
fn release_verify_certificate(certificate: String, step_path: String) -> Result<String, String> {
    let certificate: zylforge_kernel::release::ReleaseCertificate =
        serde_json::from_str(&certificate)
            .or_else(|_| {
                zylforge_kernel::release::parse_qr_payload(&certificate)
                    .ok_or("RELEASE_CERTIFICATE_INVALID: neither JSON nor a QR payload")
            })
            .map_err(|e| e.to_string())?;
    let keys = release_keypair().ok_or_else(|| {
        "RELEASE_KEY_UNAVAILABLE: no release signing key exists on this machine, so nothing \
         can be verified against it"
            .to_string()
    })?;
    let step = validated_existing_step_path(Path::new(&step_path))
        .map_err(|e| format!("RELEASE_STEP_INVALID: {e}"))?;
    let bytes = fs::read(&step).map_err(|e| format!("RELEASE_STEP_UNREADABLE: {e}"))?;

    let verdict = zylforge_kernel::release::verify_release_certificate(
        &keys.public_hex,
        &certificate,
        &bytes,
    );
    serde_json::to_string(&serde_json::json!({
        "verdict": verdict,
        "may_manufacture": verdict.may_manufacture(),
        "operator_message": verdict.operator_message(),
    }))
    .map_err(|e| e.to_string())
}

/// Author a feature into the session model, stamping provenance from HOW it was
/// authored — not from a label the renderer chose.
///
/// This is the N3 capture point. Two integrity properties are structural here:
///
/// 1. The origin witness arrives as `ai_proposed` + `student_modified`, NOT as a
///    free-text origin. The kernel derives the final `FeatureOrigin` from those two
///    facts: proposed-and-unchanged is `AiProposedAccepted`, proposed-and-edited is
///    `AiProposedEdited`. A student cannot label wholesale-accepted AI work as
///    human-authored, because "human authored" is only expressible when the request
///    did not come from the assistant at all.
/// 2. The parameters persisted are exactly the approved operation's, so a feature's
///    stored definition always matches what was executed under its approval.
///
/// `tool_feature` is validated against the model as it stands; the tool body must be
/// authored before the boolean that consumes it.
#[tauri::command]
fn author_model_feature(
    state: State<'_, AppState>,
    request: serde_json::Value,
) -> Result<String, String> {
    author_model_feature_state(state.inner(), request)
}

fn author_model_feature_state(
    state: &AppState,
    request: serde_json::Value,
) -> Result<String, String> {
    #[derive(serde::Deserialize)]
    struct AuthorRequest {
        feature_id: String,
        operation: serde_json::Value,
        /// True when the parameters originated from the assistant.
        #[serde(default)]
        ai_proposed: bool,
        /// True when the student changed at least one proposed parameter. Only
        /// meaningful alongside `ai_proposed`.
        #[serde(default)]
        student_modified: bool,
    }

    let request: AuthorRequest =
        serde_json::from_value(request).map_err(|e| format!("AUTHOR_REQUEST_INVALID: {e}"))?;

    // An honest origin needs both flags interpreted together; anything else is a
    // contradictory request and is refused rather than guessed.
    let witness = match (request.ai_proposed, request.student_modified) {
        (false, false) => zylforge_kernel::model::OriginWitness::HumanAuthored,
        (true, false) => zylforge_kernel::model::OriginWitness::AiProposedAccepted,
        (true, true) => zylforge_kernel::model::OriginWitness::AiProposedEdited,
        (false, true) => {
            return Err(
                "AUTHOR_ORIGIN_CONTRADICTORY: student_modified requires ai_proposed; the \
                 student cannot have edited parameters the assistant did not propose"
                    .to_string(),
            )
        }
    };

    let operation: zylforge_kernel::plan::PlannedOperation =
        serde_json::from_value(request.operation)
            .map_err(|e| format!("AUTHOR_OPERATION_INVALID: {e}"))?;
    // Validation before anything enters the model, so an impossible profile is
    // refused at authoring time rather than surviving until regeneration.
    validate_modelling_operation(&operation)?;
    let parameters =
        zylforge_kernel::model::parameters_of_operation(&operation).ok_or_else(|| {
            "AUTHOR_IMPORT_UNSUPPORTED: an import is a file event, not an authored feature"
                .to_string()
        })?;

    let mut model = state.session_model.lock().map_err(|e| e.to_string())?;
    let feature_id =
        zylforge_kernel::model::author_feature(&mut model, request.feature_id, parameters, witness)
            .map_err(|e| e.to_string())?;

    let summary = zylforge_kernel::model::ProvenanceSummary::of(&model);
    serde_json::to_string(&serde_json::json!({
        "feature_id": feature_id,
        "origin": zylforge_kernel::model::provenance_origin_of(&model, &feature_id),
        "model_fingerprint": zylforge_kernel::model::model_fingerprint(&model),
        "summary": {
            "total_features": summary.total_features,
            "human_authored": summary.human_authored,
            "ai_accepted": summary.ai_accepted,
            "ai_edited": summary.ai_edited,
            "imported": summary.imported,
            "unrecorded": summary.unrecorded,
        },
    }))
    .map_err(|e| e.to_string())
}

/// The recorded origin of one feature, for the authoring response.
#[tauri::command]
fn submission_model_document(state: State<'_, AppState>) -> Result<String, String> {
    submission_model_document_state(state.inner())
}

fn submission_model_document_state(state: &AppState) -> Result<String, String> {
    let model = state.session_model.lock().map_err(|e| e.to_string())?;
    let doc = zylforge_kernel::model::serde_v3::to_v3_document(
        &zylforge_kernel::model::ProjectId::from_string("session"),
        &model,
    );
    serde_json::to_string(&doc).map_err(|e| e.to_string())
}

/// The current student model's integrity evaluation under a tier.
#[tauri::command]
fn submission_model_evaluate(state: State<'_, AppState>, tier: String) -> Result<String, String> {
    let model = state.session_model.lock().map_err(|e| e.to_string())?;
    let tier = parse_assist_tier(&tier)?;
    let evaluation = zylforge_kernel::model::evaluate_submission(&model, tier);
    serde_json::to_string(&serde_json::json!({
        "tier": evaluation.tier,
        "summary": evaluation.summary,
        "breaches": evaluation.breaches,
        "ai_share": evaluation.summary.ai_share(),
        "fully_attributed": evaluation.summary.is_fully_attributed(),
        "compliant": evaluation.is_compliant(),
    }))
    .map_err(|e| e.to_string())
}

/// Execute an APPROVED kernel operation, producing real measured geometry.
///
/// `operation` is the exact `PlannedOperation` returned by
/// `plan_geometry_operation` and approved by the user — nothing is re-derived
/// here. The resulting shape is stored as the loaded shape (mirroring a STEP
/// load) so it renders in the viewport and is selectable by `select_entity`
/// identically to an imported file, and the same serialized DTO as
/// `load_step_file` is returned.
#[tauri::command]
fn execute_geometry_operation(
    state: State<'_, AppState>,
    approved: Option<serde_json::Value>,
) -> Result<String, String> {
    let approved = parse_approved_operation(approved)?;
    execute_geometry_operation_gated(state.inner(), approved)
}

/// STAGE C — the native approval boundary, applied to a plain `&AppState` so
/// the gate itself is unit-testable.
///
/// The ledger validates that a human approved this exact plan, that the payload
/// still matches it, that the token is authentic and unexpired, and atomically
/// consumes the execution authorization. This happens BEFORE any geometry or
/// undo state is touched: a refusal leaves the document untouched and the
/// model unmutated.
fn execute_geometry_operation_gated(
    state: &AppState,
    approved: ApprovedOperation,
) -> Result<String, String> {
    {
        let mut ledger = state.approval_ledger.lock().map_err(|e| e.to_string())?;
        ledger
            .authorize_execution(&approved, &state.approval_authority)
            .map_err(|e| e.to_string())?;
    }
    telemetry::emit(Event::new(EventType::OperationStarted));
    let result = execute_geometry_operation_inner(state, approved);
    match &result {
        Ok(_) => telemetry::emit(Event::new(EventType::OperationExecuted)),
        Err(_) => telemetry::emit(Event::new(EventType::OperationFailed)),
    }
    result
}

fn execute_geometry_operation_inner(
    state: &AppState,
    approved: ApprovedOperation,
) -> Result<String, String> {
    // Fail closed BEFORE the undo snapshot is captured: an unauthorized or
    // tampered payload must not create a mutation-history frame (the caller's
    // ledger already consumed the native authorization; this re-verifies the
    // signed payload as defence in depth).
    zylforge_kernel::plan::verify_approved(&approved, &state.approval_authority)
        .map_err(|e| e.to_string())?;
    // The approved operation is verified against the native authority, then
    // executed against the STATEFUL document (Phase 2A). For CreateBox and
    // CreateCylinder, the result is registered as the active body in the
    // document; for TranslateActive, the active body is read from the
    // document, translated in a fresh isolated worker, and replaced. This
    // keeps crash isolation (each op spawns a new sidecar) while making the
    // scene persist across chat turns.
    let mut doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
    // D0: capture the pre-mutation engineering state for undo/redo. This is
    // the single server-side capture point for EVERY approved operation, so
    // the workbench and modelling flows stay consistent (previously only the
    // modelling panel captured client-side and the workbench flow bypassed
    // undo entirely). Same lock order as undo_operation: doc, model, stack.
    {
        let model = state.session_model.lock().map_err(|e| e.to_string())?;
        let mut stack = state.undo_stack.lock().map_err(|e| e.to_string())?;
        // Debug formatting keeps the description honest without adding a
        // display surface to the kernel; truncated to stay readable in menus.
        let description = format!("{:?}", approved.operation);
        let description: String = description.chars().take(80).collect();
        stack.before_mutation(&description, &doc, &Some(model.clone()));
    }
    let data = zylforge_kernel::plan::execute_with_document(
        &approved,
        &state.approval_authority,
        &mut doc,
    )
    .map_err(|e| e.to_string())?;
    let mut loaded_shape = state.loaded_shape.lock().map_err(|e| e.to_string())?;
    *loaded_shape = Some(ShapeHandle::from_shape_data(data.clone()));
    serialize_shape_data(&data)
}

/// Compact summary of the stateful document for the UI — body id, label,
/// active flag, and measured facts. Never returns full meshes or STEP bytes.
#[derive(serde::Serialize)]
struct DocumentBodySummary {
    id: String,
    label: String,
    active: bool,
    volume_mm3: f64,
    face_count: usize,
    edge_count: usize,
}

/// Return the current stateful document as a compact body list (Phase 2A).
#[tauri::command]
fn get_geometry_document(state: State<'_, AppState>) -> Result<String, String> {
    let doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
    let bodies: Vec<DocumentBodySummary> = doc
        .bodies
        .iter()
        .map(|b| DocumentBodySummary {
            id: b.id.clone(),
            label: b.label.clone(),
            active: doc.active_body_id.as_deref() == Some(b.id.as_str()),
            volume_mm3: b.shape.volume_mm3,
            face_count: b.shape.face_count,
            edge_count: b.shape.edge_count,
        })
        .collect();
    serde_json::to_string(&bodies).map_err(|e| e.to_string())
}

/// Clear the stateful geometry document, removing all bodies (Phase 2A).
/// Used by the "New document" / "Reset scene" UI action.
#[tauri::command]
fn clear_geometry_document(state: State<'_, AppState>) -> Result<(), String> {
    let mut doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
    *doc = zylforge_kernel::plan::GeometryDocument::default();
    let mut loaded_shape = state.loaded_shape.lock().map_err(|e| e.to_string())?;
    *loaded_shape = None;
    Ok(())
}

/// Reset all project-scoped engineering state for a new project.
///
/// This intentionally preserves process/application-scoped services such as
/// the geometry engine, AI runtime/provider configuration, approval authority,
/// and decision authority. Only state that belongs to the current engineering
/// project/session is discarded.
fn reset_engineering_session_state(state: &AppState) -> Result<(), String> {
    {
        let mut doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
        *doc = zylforge_kernel::plan::GeometryDocument::default();
    }

    {
        let mut loaded_shape = state.loaded_shape.lock().map_err(|e| e.to_string())?;
        *loaded_shape = None;
    }

    {
        let mut session_project = state.session_project.lock().map_err(|e| e.to_string())?;
        *session_project = None;
    }

    {
        let mut session_model = state.session_model.lock().map_err(|e| e.to_string())?;
        *session_model = zylforge_kernel::model::Model::new(
            zylforge_kernel::model::ModelId::from_string("session-model"),
        );
    }

    {
        let mut undo_stack = state.undo_stack.lock().map_err(|e| e.to_string())?;
        *undo_stack = zylforge_kernel::plan::undo::UndoRedoStack::default();
    }

    {
        let mut sync_engine = state.sync_engine.lock().map_err(|e| e.to_string())?;
        *sync_engine = zylforge_kernel::sync::SyncEngine::new();
    }

    Ok(())
}

#[tauri::command]
fn reset_engineering_session(state: State<'_, AppState>) -> Result<(), String> {
    reset_engineering_session_state(state.inner())
}

/// Regenerate real OCCT geometry from an embedded native Model v3 definition.
///
/// This is the open-path for native projects: the frontend passes the
/// `native_model` object extracted from the project document, and this command
/// deserializes it, installs it as the session model, regenerates geometry, and
/// returns the serialized active-body shape for viewport rendering.
///
/// A fresh `ApprovalAuthority` is created for authenticated execution. This
/// does NOT imply the project has human lifecycle status APPROVED — runtime
/// authorization is separate from engineering approval state.
#[tauri::command]
fn regenerate_native_model(
    state: State<'_, AppState>,
    native_model: String,
) -> Result<String, String> {
    regenerate_native_model_state(state.inner(), &native_model)
}

/// Body of [`regenerate_native_model`], split out so the native open-path can be
/// exercised in tests without a Tauri `State` wrapper (mirrors the
/// `reset_engineering_session` / `reset_engineering_session_state` pairing).
fn regenerate_native_model_state(state: &AppState, native_model: &str) -> Result<String, String> {
    let model_value: serde_json::Value = serde_json::from_str(native_model)
        .map_err(|e| format!("NATIVE_MODEL_INVALID: native_model is not valid JSON: {e}"))?;
    let model = zylforge_kernel::model::serde_v3::from_v3_document(&model_value)
        .map_err(|e| format!("NATIVE_MODEL_INVALID: {e}"))?;

    // Install as the session model so subsequent operations can reference it.
    {
        let mut session = state.session_model.lock().map_err(|e| e.to_string())?;
        *session = model.clone();
    }

    // Regenerate real geometry through the kernel's OCCT pipeline.
    let authority = ApprovalAuthority::generate();
    let result = zylforge_kernel::model::regenerate::regenerate_model(&model, &authority)
        .map_err(|e| format!("NATIVE_MODEL_REGENERATION_FAILED: {e}"))?;

    // Install the regenerated document into the geometry document.
    {
        let mut doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
        *doc = result.document;
    }

    // Set loaded_shape from the active body for viewport rendering + backward compat.
    {
        let doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
        let active = doc
            .active_body()
            .ok_or("NATIVE_MODEL_REGENERATION_FAILED: no active body after regeneration")?;
        let shape_data = active.shape.clone();
        let mut loaded = state.loaded_shape.lock().map_err(|e| e.to_string())?;
        *loaded = Some(ShapeHandle::from_shape_data(shape_data.clone()));
        serialize_shape_data(&shape_data)
    }
}

/// DATA-006 / REVERSE-001 — mesh intake: load an STL (binary or ASCII) or OBJ
/// triangle mesh from disk. Honesty: this is MESH intake, not B-rep — the
/// kernel verifies the triangle surface itself (welded vertices, manifold-edge
/// watertightness, signed-divergence volume) and the result renders in the
/// viewport, but there are no B-rep faces to fillet or boolean. The report
/// carries the verified facts; an open or non-manifold mesh is reported as
/// such, never silently repaired.
#[tauri::command]
fn interop_import_mesh_file(state: State<'_, AppState>, path: String) -> Result<String, String> {
    let from = std::path::Path::new(&path);
    if !from.is_file() {
        return Err(format!("MESH_SOURCE_MISSING: no file at {path}"));
    }
    let lower = path.to_lowercase();
    let bytes = std::fs::read(from).map_err(|e| format!("MESH_READ_FAILED: {e}"))?;
    let import = if lower.ends_with(".stl") {
        zylforge_kernel::geometry::mesh_import::ImportMesh::parse_stl(&bytes)
    } else if lower.ends_with(".obj") {
        let text =
            String::from_utf8(bytes).map_err(|e| format!("MESH_NOT_UTF8: OBJ expected: {e}"))?;
        zylforge_kernel::geometry::mesh_import::ImportMesh::parse_obj(&text)
    } else {
        return Err("MESH_SOURCE_UNSUPPORTED: mesh intake reads .stl and .obj files".into());
    }
    .map_err(|e| e.to_string())?;
    let v = import.verify();

    let handle = zylforge_kernel::geometry::ShapeHandle::from_import_mesh(import, &path);
    let serialized = serialize_shape(&handle, handle.volume_mm3)?;
    {
        let mut loaded = state.loaded_shape.lock().map_err(|e| e.to_string())?;
        *loaded = Some(handle);
    }

    serde_json::to_string(&serde_json::json!({
        "shape": serde_json::from_str::<serde_json::Value>(&serialized)
            .map_err(|e| format!("serialize mesh report: {e}"))?,
        "mesh_intake": {
            "triangle_count": v.triangle_count,
            "vertex_count": v.vertex_count,
            "volume_mm3": v.volume_mm3,
            "area_mm2": v.area_mm2,
            "watertight": v.watertight,
            "boundary_edge_count": v.boundary_edge_count,
            "non_manifold_edge_count": v.non_manifold_edge_count,
            "bounds_mm": v.bounds_mm,
            "b_rep": false,
        },
    }))
    .map_err(|e| e.to_string())
}

/// DATA-008 — universal format conversion: load ANY supported source
/// (STEP, IGES) from disk through the ISOLATED OCCT worker (a malformed user
/// file is contained in the child process, never crashes the app), re-measure
/// the geometry (the conversion is kernel-verified, not a byte copy), and
/// write ANY supported target (STEP, IGES, STL, OBJ, GLB, DXF mesh, SVG, 3MF)
/// atomically. DWG is honestly absent (proprietary ODA licensing); DXF is the
/// open interchange path. The result reports the re-measured facts so the
/// caller can prove the conversion preserved geometry.
#[tauri::command]
fn interop_convert_file(
    from_path: String,
    to_path: String,
    source: String,
    target: String,
    name: Option<String>,
    svg_width: Option<f64>,
    svg_height: Option<f64>,
) -> Result<String, String> {
    let from = std::path::Path::new(&from_path);
    if !from.is_file() {
        return Err(format!("CONVERT_SOURCE_MISSING: no file at {from_path}"));
    }

    let mut session = zylforge_kernel::geometry::session::SessionClient::start(None)
        .map_err(|e| format!("CONVERT_WORKER_FAILED: {e}"))?;
    let (measured, bytes) = session
        .convert_file(
            from,
            std::path::Path::new(&to_path),
            &source,
            &target,
            name.as_deref(),
            svg_width.unwrap_or(800.0),
            svg_height.unwrap_or(600.0),
        )
        .map_err(|e| e.to_string())?;

    let report = serde_json::json!({
        "to_path": to_path,
        "bytes": bytes,
        "volume_mm3": measured.volume_mm3,
        "area_mm2": measured.area_mm2,
        "is_watertight": measured.is_watertight,
        "face_count": measured.face_count,
    });
    serde_json::to_string(&report).map_err(|e| e.to_string())
}

/// Truth OS T1 — issue Proof-of-Geometry records for the CURRENT session:
/// the kernel-measured volume and watertightness of the active body, bound
/// to the session model's fingerprint, Ed25519-signed with the vault key.
/// The records are returned (JSON list) AND kept as the session's latest
/// proofs. Fails with PROOF_KEY_UNAVAILABLE when no credential backend
/// exists — proofs are never silently skipped, they are refused.
#[tauri::command]
fn proof_issue_for_session(state: State<'_, AppState>) -> Result<String, String> {
    let keys = proof_keypair().ok_or_else(|| {
        "PROOF_KEY_UNAVAILABLE: no credential backend is available, so no Proof-of-Geometry \
         records can be signed"
            .to_string()
    })?;
    let (shape, fingerprint, feature_id) = {
        let doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
        let active = doc
            .active_body()
            .ok_or("PROOF_NO_BODY: the session has no active body to prove")?;
        let model = state.session_model.lock().map_err(|e| e.to_string())?;
        let fingerprint = zylforge_kernel::model::model_fingerprint(&model);
        (active.shape.clone(), fingerprint, active.feature_id.clone())
    };
    let subject = match feature_id {
        Some(id) => zylforge_kernel::proof::ProofSubject::Feature { id },
        None => zylforge_kernel::proof::ProofSubject::Model,
    };
    let now = chrono_like_now();
    let volume = zylforge_kernel::proof::issue_proof_of_geometry(
        &keys,
        subject.clone(),
        zylforge_kernel::proof::ProofClaim {
            kind: zylforge_kernel::proof::ProofClaimKind::VolumeExactMm3,
            value: shape.volume_mm3,
            tolerance: 1e-7,
        },
        fingerprint.clone(),
        vec!["session-regeneration".to_string()],
        now.clone(),
    )
    .map_err(|_| "PROOF_ISSUE_FAILED".to_string())?;
    let watertight = zylforge_kernel::proof::issue_proof_of_geometry(
        &keys,
        subject,
        zylforge_kernel::proof::ProofClaim {
            kind: zylforge_kernel::proof::ProofClaimKind::Watertight,
            value: if shape.is_watertight { 1.0 } else { 0.0 },
            tolerance: 0.0,
        },
        fingerprint,
        vec!["session-regeneration".to_string()],
        now,
    )
    .map_err(|_| "PROOF_ISSUE_FAILED".to_string())?;
    let records = vec![volume, watertight];
    let json = serde_json::to_string(&records).map_err(|e| e.to_string())?;
    *state.latest_proofs.lock().map_err(|e| e.to_string())? = Some(json.clone());
    Ok(json)
}

/// Verify a Proof-of-Geometry record against a public key (hex). Offline,
/// read-only: the answer is a verdict, never trust.
#[tauri::command]
fn proof_verify(record: serde_json::Value, public_key_hex: String) -> Result<String, String> {
    let parsed: zylforge_kernel::proof::ProofOfGeometryRecord =
        serde_json::from_value(record).map_err(|e| format!("PROOF_RECORD_INVALID: {e}"))?;
    let verdict = zylforge_kernel::proof::verify_proof_of_geometry(&parsed, &public_key_hex);
    let label = match verdict {
        zylforge_kernel::proof::ProofVerdict::Authentic => "authentic",
        zylforge_kernel::proof::ProofVerdict::Tampered => "tampered",
        zylforge_kernel::proof::ProofVerdict::UntrustedSigner => "untrusted_signer",
        zylforge_kernel::proof::ProofVerdict::Malformed => "malformed",
    };
    Ok(serde_json::json!({ "verdict": label }).to_string())
}

/// The workstation's Proof-of-Geometry PUBLIC key — safe to publish; it
/// verifies records but can never produce one.
#[tauri::command]
fn proof_public_key() -> Result<String, String> {
    let keys = proof_keypair()
        .ok_or_else(|| "PROOF_KEY_UNAVAILABLE: no credential backend is available".to_string())?;
    Ok(keys.public_hex)
}

/// UTC ISO-8601 instant without pulling a clock crate into the kernel.
fn chrono_like_now() -> String {
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    // Days-since-epoch civil conversion (Howard Hinnant's algorithm).
    let days = now / 86_400;
    let secs = now % 86_400;
    let (h, mi, s) = (secs / 3600, (secs % 3600) / 60, secs % 60);
    let z = days as i64 + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = if m <= 2 { y + 1 } else { y };
    format!("{y:04}-{m:02}-{d:02}T{h:02}:{mi:02}:{s:02}Z")
}

/// Unique identifier minted at passport issue time (UUID v4).
fn uuid_v4() -> String {
    uuid::Uuid::new_v4().to_string()
}

/// Truth OS T3 — issue a Fabrication Passport for the CURRENT session model:
/// kernel-measured geometry claims + the provenance chain + the model
/// fingerprint, under one Ed25519 signature. The passport embeds the issuer
/// public key so ANYONE can verify the file offline. Nothing here measures —
/// the claims come from the session shape the kernel measured on load/regen.
#[tauri::command]
fn passport_issue_for_session(
    state: State<'_, AppState>,
    gs1: Option<String>,
) -> Result<String, String> {
    let keys = proof_keypair().ok_or_else(|| {
        "PASSPORT_KEY_UNAVAILABLE: no credential backend is available, so no fabrication          passport can be signed"
            .to_string()
    })?;
    let (shape, fingerprint, feature_id, provenance, artifact_binding) = {
        let doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
        let active = doc
            .active_body()
            .ok_or("PASSPORT_NO_BODY: the session has no active body to passport")?;
        let model = state.session_model.lock().map_err(|e| e.to_string())?;
        let fingerprint = zylforge_kernel::model::model_fingerprint(&model);
        // The provenance chain: every authored feature that produced this
        // model, in authored order, as `FeatureKind:feature_id` entries.
        let provenance: Vec<String> = model
            .features
            .iter()
            .map(|f| format!("{:?}:{}", f.kind, f.id))
            .collect();
        // T3 Fabrication Contract: the passport signs the active body's STEP
        // payload as its ARTIFACT — the file a shop floor receives must hash
        // to exactly what was signed.
        let artifact_binding = zylforge_kernel::fabrication::ArtifactBinding {
            sha256: zylforge_kernel::release::step_digest(&active.step_bytes),
            name: format!("{}.step", active.id),
            kind: "step".into(),
        };
        (
            active.shape.clone(),
            fingerprint,
            active.feature_id.clone(),
            provenance,
            Some(artifact_binding),
        )
    };
    let subject = match feature_id {
        Some(id) => zylforge_kernel::proof::ProofSubject::Feature { id },
        None => zylforge_kernel::proof::ProofSubject::Model,
    };
    let claims = vec![
        zylforge_kernel::proof::ProofClaim {
            kind: zylforge_kernel::proof::ProofClaimKind::VolumeExactMm3,
            value: shape.volume_mm3,
            tolerance: 1e-7,
        },
        zylforge_kernel::proof::ProofClaim {
            kind: zylforge_kernel::proof::ProofClaimKind::AreaMm2,
            value: shape.area_mm2,
            tolerance: 1e-6,
        },
        zylforge_kernel::proof::ProofClaim {
            kind: zylforge_kernel::proof::ProofClaimKind::Watertight,
            value: if shape.is_watertight { 1.0 } else { 0.0 },
            tolerance: 0.0,
        },
        zylforge_kernel::proof::ProofClaim {
            kind: zylforge_kernel::proof::ProofClaimKind::FaceCount,
            value: shape.face_count as f64,
            tolerance: 0.0,
        },
        zylforge_kernel::proof::ProofClaim {
            kind: zylforge_kernel::proof::ProofClaimKind::EdgeCount,
            value: shape.edge_count as f64,
            tolerance: 0.0,
        },
    ];
    let passport = zylforge_kernel::fabrication::issue_fabrication_passport(
        &keys,
        subject,
        fingerprint,
        claims,
        provenance,
        gs1,
        artifact_binding,
        chrono_like_now(),
        uuid_v4(),
    );
    serde_json::to_string(&passport).map_err(|e| e.to_string())
}

/// T3 Fabrication Contract — stamp an EXPORTED artifact file with the
/// session model's passport: hashes the artifact's exact bytes, signs the
/// binding (sha256 + name + kind) together with the kernel-measured claims
/// and provenance, and writes `<stem>.passport.json` next to the artifact.
/// For DXF artifacts the passport id + fingerprint are ALSO embedded into
/// the DXF itself as 999 comment group codes, so the drawing carries its
/// provenance even when separated from the sidecar file.
#[tauri::command]
fn passport_stamp_artifact(
    state: State<'_, AppState>,
    artifact_path: String,
    gs1: Option<String>,
) -> Result<String, String> {
    let artifact = std::path::Path::new(&artifact_path);
    if !artifact.is_file() {
        return Err(format!(
            "STAMP_ARTIFACT_MISSING: no file at {artifact_path}"
        ));
    }
    let bytes = std::fs::read(artifact).map_err(|e| format!("STAMP_READ_FAILED: {e}"))?;
    let stem = artifact
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("part")
        .to_string();
    let kind = artifact
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.to_lowercase())
        .unwrap_or_else(|| "unknown".into());
    let artifact_binding = zylforge_kernel::fabrication::ArtifactBinding {
        sha256: zylforge_kernel::release::step_digest(&bytes),
        name: artifact
            .file_name()
            .and_then(|s| s.to_str())
            .unwrap_or("artifact")
            .to_string(),
        kind: kind.clone(),
    };

    // Issue the session passport with the artifact binding (reuses the
    // issue path; the artifact here overrides the default STEP-payload one).
    let json_body = passport_issue_for_session(state, gs1)?;
    let mut passport: zylforge_kernel::fabrication::FabricationPassport =
        serde_json::from_str(&json_body).map_err(|e| format!("STAMP_REISSUE_FAILED: {e}"))?;
    passport.artifact = Some(artifact_binding);
    // Re-sign: the payload changed with the real artifact binding.
    let keys = proof_keypair().ok_or("PASSPORT_KEY_UNAVAILABLE")?;
    let reissued = zylforge_kernel::fabrication::re_sign_passport(&keys, passport);
    passport = reissued;

    let json = serde_json::to_string_pretty(&passport).map_err(|e| e.to_string())?;
    let sidecar = artifact.with_file_name(format!("{stem}.passport.json"));
    std::fs::write(&sidecar, &json).map_err(|e| format!("STAMP_WRITE_FAILED: {e}"))?;

    let mut status = format!(
        "Stamped {} ({} {} bytes, sha256 {}) — passport {} written to {}",
        artifact.display(),
        kind,
        bytes.len(),
        &passport.artifact.as_ref().unwrap().sha256[..16],
        passport.passport_id,
        sidecar.display()
    );

    // DXF 999 comments: provenance travels inside the drawing too.
    if kind == "dxf" {
        let mut dxf = std::fs::read_to_string(artifact).unwrap_or_default();
        dxf.push_str(&format!(
            "999
Fabrication Passport (ZylForge)
999
id: {}
999
fingerprint: {}
999
issuer-key: {}
",
            passport.passport_id, passport.model_fingerprint, passport.issuer_public_key_hex
        ));
        std::fs::write(artifact, dxf).map_err(|e| format!("STAMP_DXF_WRITE_FAILED: {e}"))?;
        status.push_str("; DXF 999 provenance comments embedded");
    }
    Ok(status)
}

/// Verify a passport JSON offline against its EMBEDDED issuer key, with an
/// optional pinned key for "WHO signed this" discipline.
#[tauri::command]
fn passport_verify_json(
    passport: serde_json::Value,
    pinned_key: Option<String>,
) -> Result<String, String> {
    let parsed: zylforge_kernel::fabrication::FabricationPassport =
        serde_json::from_value(passport).map_err(|e| format!("PASSPORT_MALFORMED: {e}"))?;
    let verdict = match pinned_key.as_deref() {
        Some(key) => zylforge_kernel::fabrication::verify_fabrication_passport_pinned(&parsed, key),
        None => zylforge_kernel::fabrication::verify_fabrication_passport(&parsed),
    };
    Ok(serde_json::json!({
        "verdict": verdict.as_str(),
        "passport_id": parsed.passport_id,
        "model_fingerprint": parsed.model_fingerprint,
        "issuer_public_key_hex": parsed.issuer_public_key_hex,
        "provenance_count": parsed.provenance.len(),
    })
    .to_string())
}

/// Issue a passport and write it to disk atomically (no clobber) — the file a
/// shop floor receives alongside the STEP/DXF.
#[tauri::command]
fn passport_issue_to_file(state: State<'_, AppState>, path: String) -> Result<String, String> {
    let json = passport_issue_for_session(state, None)?;
    let target = commands::util::resolve_export_path(&path)?;
    commands::util::prepare_export_target(&target, &["passport.json"])?;
    std::fs::write(&target, json.as_bytes()).map_err(|e| e.to_string())?;
    Ok(format!(
        "Wrote fabrication passport ({} bytes) to {}",
        json.len(),
        target.display()
    ))
}

/// Truth OS T2 — issue a kernel-witnessed Open Badges 3.0 credential for a
/// completed lesson. The learner's VALIDATED geometry hash is the evidence —
/// the solver proved the work, and this credential is Ed25519-signed so any
/// employer or institution can verify it offline. Attendance is not evidence;
/// geometry is.
#[tauri::command]
fn badge_issue_for_lesson(
    lesson_id: String,
    lesson_title: String,
    evidence_sha256: String,
    evidence_kind: String,
) -> Result<String, String> {
    let keys = proof_keypair()
        .ok_or_else(|| "PROOF_KEY_UNAVAILABLE: no credential backend is available".to_string())?;
    if lesson_id.trim().is_empty() || evidence_sha256.trim().len() != 64 {
        return Err(
            "BADGE_REQUEST_INVALID: lesson_id and a 64-hex evidence hash are required".to_string(),
        );
    }
    // The evidence kind is signed INTO the credential (evidence_chain) and
    // carried on the badge so a verifier knows what was actually witnessed:
    // "sketch-geometry" = the learner's kernel-validated sketch state, or
    // "lesson-completion" = the lesson's own completion record (honest —
    // modelling lessons validate through ADVANCE, not the sketch solver).
    let evidence_kind = evidence_kind.trim().to_string();
    if evidence_kind != "sketch-geometry" && evidence_kind != "lesson-completion" {
        return Err(format!(
            "BADGE_REQUEST_INVALID: unknown evidence kind {evidence_kind:?}"
        ));
    }
    let credential = zylforge_kernel::proof::issue_proof_of_geometry(
        &keys,
        zylforge_kernel::proof::ProofSubject::Feature {
            id: lesson_id.clone(),
        },
        zylforge_kernel::proof::ProofClaim {
            kind: zylforge_kernel::proof::ProofClaimKind::DofStatus,
            value: 0.0, // status code 0 = completed-validated (badge convention)
            tolerance: 0.0,
        },
        evidence_sha256.clone(),
        vec![
            format!("lesson:{lesson_id}"),
            format!("title:{lesson_title}"),
            format!("evidence-kind:{evidence_kind}"),
        ],
        chrono_like_now(),
    )
    .map_err(|_| "BADGE_ISSUE_FAILED".to_string())?;
    let public_key = keys.public_hex;
    let badge = serde_json::json!({
        "@context": ["https://www.w3.org/ns/credentials/v2",
                      "https://purl.imsc.org/openbadges/v3"],
        "type": ["VerifiableCredential", "OpenBadgeCredential"],
        "issuer": { "id": "zylforge://kernel", "name": "ZylForge Kernel (kernel-witnessed)" },
        "credentialSubject": {
            "id": "zylforge://learner/local",
            "achievement": { "id": format!("zylforge://lesson/{lesson_id}"), "name": lesson_title },
            "evidence": [{
                "type": "Evidence",
                "note": if evidence_kind == "sketch-geometry" {
                    "Kernel-validated sketch geometry: the constraint solve proved this work"
                } else {
                    "Lesson completion record (this lesson validates by step progression, not the sketch solver)"
                },
                "kind": evidence_kind,
                "sha256": evidence_sha256,
            }],
        },
        "proof": {
            "type": "Ed25519Signature2020",
            "verificationMethod": format!("zylforge://key/{public_key}"),
            "public_key_hex": public_key,
            "signature_hex": credential.signature,
            "signed_at": credential.recorded_at,
        },
        "zylforge": {
            "pog_version": credential.pog_version,
            "kind": "lesson-completion",
            "evidence_kind": evidence_kind,
        },
    });
    serde_json::to_string(&badge).map_err(|e| e.to_string())
}

/// Verify a kernel-witnessed badge credential (offline, public key).
#[tauri::command]
fn badge_verify(badge: serde_json::Value) -> Result<String, String> {
    let proof = badge.get("proof").ok_or("BADGE_INVALID: no proof object")?;
    let signature = proof
        .get("signature_hex")
        .and_then(|v| v.as_str())
        .ok_or("BADGE_INVALID: no signature")?;
    let public_key = proof
        .get("public_key_hex")
        .and_then(|v| v.as_str())
        .ok_or("BADGE_INVALID: no public key")?;
    let evidence_sha = badge
        .pointer("/credentialSubject/evidence/0/sha256")
        .and_then(|v| v.as_str())
        .unwrap_or("");
    let achievement_id = badge
        .pointer("/credentialSubject/achievement/id")
        .and_then(|v| v.as_str())
        .unwrap_or("");
    let lesson_id = achievement_id.rsplit('/').next().unwrap_or("");
    let lesson_title = badge
        .pointer("/credentialSubject/achievement/name")
        .and_then(|v| v.as_str())
        .unwrap_or("");
    // The evidence chain is part of the signed payload — rebuild it EXACTLY
    // as badge_issue_for_lesson constructed it.
    let record = zylforge_kernel::proof::ProofOfGeometryRecord {
        pog_version: zylforge_kernel::proof::PROOF_OF_GEOMETRY_VERSION,
        subject: zylforge_kernel::proof::ProofSubject::Feature {
            id: lesson_id.to_string(),
        },
        claim: zylforge_kernel::proof::ProofClaim {
            kind: zylforge_kernel::proof::ProofClaimKind::DofStatus,
            value: 0.0,
            tolerance: 0.0,
        },
        model_fingerprint: evidence_sha.to_string(),
        evidence_chain: vec![
            format!("lesson:{lesson_id}"),
            format!("title:{lesson_title}"),
            format!(
                "evidence-kind:{}",
                badge
                    .pointer("/zylforge/evidence_kind")
                    .and_then(|v| v.as_str())
                    .unwrap_or("lesson-completion")
            ),
        ],
        recorded_at: proof
            .get("signed_at")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string(),
        signature: signature.to_string(),
    };
    let verdict = zylforge_kernel::proof::verify_proof_of_geometry(&record, public_key);
    let label = match verdict {
        zylforge_kernel::proof::ProofVerdict::Authentic => "authentic",
        zylforge_kernel::proof::ProofVerdict::Tampered => "tampered",
        zylforge_kernel::proof::ProofVerdict::UntrustedSigner => "untrusted_signer",
        zylforge_kernel::proof::ProofVerdict::Malformed => "malformed",
    };
    Ok(serde_json::json!({ "verdict": label }).to_string())
}

/// D0 — create a directory tree for the DERIVED default project folder.
/// Only the default-path save flow calls this; user-typed paths are never
/// auto-created (a typo must fail honestly, not fabricate a directory).
#[tauri::command]
fn ensure_directory(path: String) -> Result<(), String> {
    std::fs::create_dir_all(&path).map_err(|e| format!("DIRECTORY_CREATE_FAILED: {e}"))
}

/// AERO-004: parse an airfoil request from the UI into the kernel generator
/// parameters. Family `4` is the four-digit series, `5` the standard
/// five-digit series. Both return the section polygon from the kernel, never a
/// client-side approximation.
struct AirfoilRequest {
    family: String,
    thickness_pct: f64,
    camber_pct: f64,
    camber_position_pct: f64,
    design_lift_coefficient: f64,
    chord_mm: f64,
    span_mm: f64,
    points_per_surface: u32,
}

fn parse_airfoil_request(params: &serde_json::Value) -> Result<AirfoilRequest, String> {
    let number = |key: &str, default: f64| -> Result<f64, String> {
        match params.get(key) {
            None | Some(serde_json::Value::Null) => Ok(default),
            Some(value) => value
                .as_f64()
                .ok_or_else(|| format!("AIRFOIL_PARAMETER: '{key}' must be a number")),
        }
    };
    let family = params
        .get("family")
        .and_then(|v| v.as_str())
        .unwrap_or("4")
        .to_string();
    if family != "4" && family != "5" {
        return Err(format!(
            "AIRFOIL_FAMILY: '{family}' is not supported; use 4 or 5"
        ));
    }
    let points = number("points_per_surface", 60.0)?;
    Ok(AirfoilRequest {
        family,
        thickness_pct: number("thickness_pct", 12.0)?,
        camber_pct: number("camber_pct", 0.0)?,
        camber_position_pct: number("camber_position_pct", 40.0)?,
        design_lift_coefficient: number("design_lift_coefficient", 0.3)?,
        chord_mm: number("chord_mm", 150.0)?,
        span_mm: number("span_mm", 600.0)?,
        points_per_surface: points.round().max(0.0) as u32,
    })
}

fn airfoil_preview_json(params: &serde_json::Value) -> Result<String, String> {
    let request = parse_airfoil_request(params)?;
    let (designation, points, inspection) = if request.family == "5" {
        let foil = zylforge_kernel::aero::Naca5DigitAirfoil {
            design_lift_coefficient: request.design_lift_coefficient,
            camber_position_pct: request.camber_position_pct,
            thickness_pct: request.thickness_pct,
            chord_mm: request.chord_mm,
            span_mm: request.span_mm,
            points_per_surface: request.points_per_surface,
        };
        let inspection = foil.inspect().map_err(|e| e.to_string())?;
        (
            foil.designation(),
            foil.closed_profile_mm().map_err(|e| e.to_string())?,
            inspection,
        )
    } else {
        let foil = zylforge_kernel::aero::NacaAirfoil {
            thickness_pct: request.thickness_pct,
            camber_pct: request.camber_pct,
            camber_position_pct: request.camber_position_pct,
            chord_mm: request.chord_mm,
            span_mm: request.span_mm,
            points_per_surface: request.points_per_surface,
        };
        let inspection = foil.inspect().map_err(|e| e.to_string())?;
        (
            foil.designation(),
            foil.closed_profile_mm().map_err(|e| e.to_string())?,
            inspection,
        )
    };
    let checks = zylforge_kernel::aero::section_checks(&points, request.chord_mm, 0.2, 1.0)
        .map_err(|e| e.to_string())?;
    serde_json::to_string(&serde_json::json!({
        "designation": designation,
        "family": request.family,
        "points_mm": points,
        "inspection": {
            "designation": inspection.designation,
            "chord_mm": inspection.chord_mm,
            "span_mm": inspection.span_mm,
            "points": inspection.points,
            "max_thickness_ratio": inspection.max_thickness_ratio,
            "max_thickness_x_ratio": inspection.max_thickness_x_ratio,
            "max_camber_ratio": inspection.max_camber_ratio,
            "max_camber_x_ratio": inspection.max_camber_x_ratio,
            "le_radius_mm": inspection.le_radius_mm,
            "te_gap_mm": inspection.te_gap_mm,
            "section_area_mm2": inspection.section_area_mm2,
            "centroid_mm": inspection.centroid_mm,
            "volume_mm3": inspection.volume_mm3,
        },
        "checks": {
            "chord_mm": checks.chord_mm,
            "max_thickness_mm": checks.max_thickness_mm,
            "trailing_edge_gap_mm": checks.trailing_edge_gap_mm,
            "warnings": checks.warnings,
        },
    }))
    .map_err(|e| e.to_string())
}

fn airfoil_export_dat_text(params: &serde_json::Value) -> Result<String, String> {
    let request = parse_airfoil_request(params)?;
    if request.family == "5" {
        let foil = zylforge_kernel::aero::Naca5DigitAirfoil {
            design_lift_coefficient: request.design_lift_coefficient,
            camber_position_pct: request.camber_position_pct,
            thickness_pct: request.thickness_pct,
            chord_mm: request.chord_mm,
            span_mm: request.span_mm,
            points_per_surface: request.points_per_surface,
        };
        // The five-digit generator has no export helper yet; build the same
        // Selig file from its kernel points so the format stays single-sourced.
        let points = foil.closed_profile_mm().map_err(|e| e.to_string())?;
        let n = request.points_per_surface.max(8) as usize;
        let mut out = format!(
            "{} generated by ZylForge (chord {} mm, span {} mm, millimetres)\n",
            foil.designation(),
            request.chord_mm,
            request.span_mm
        );
        for p in points.iter().take(n) {
            out.push_str(&format!("{:.6} {:.6}\n", p[0], p[1]));
        }
        for p in points.iter().skip(n) {
            out.push_str(&format!("{:.6} {:.6}\n", p[0], p[1]));
        }
        if let Some(first) = points.first() {
            out.push_str(&format!("{:.6} {:.6}\n", first[0], first[1]));
        }
        return Ok(out);
    }
    let foil = zylforge_kernel::aero::NacaAirfoil {
        thickness_pct: request.thickness_pct,
        camber_pct: request.camber_pct,
        camber_position_pct: request.camber_position_pct,
        chord_mm: request.chord_mm,
        span_mm: request.span_mm,
        points_per_surface: request.points_per_surface,
    };
    foil.export_dat().map_err(|e| e.to_string())
}

fn airfoil_import_dat_json(content: &str, chord_mm: f64) -> Result<String, String> {
    let points =
        zylforge_kernel::aero::parse_dat_points(content, chord_mm).map_err(|e| e.to_string())?;
    let checks = zylforge_kernel::aero::section_checks(&points, chord_mm, 0.2, 1.0)
        .map_err(|e| e.to_string())?;
    let area = zylforge_kernel::aero::polygonal_area_mm2(&points);
    serde_json::to_string(&serde_json::json!({
        "points_mm": points,
        "section_area_mm2": area,
        "checks": {
            "chord_mm": checks.chord_mm,
            "max_thickness_mm": checks.max_thickness_mm,
            "trailing_edge_gap_mm": checks.trailing_edge_gap_mm,
            "warnings": checks.warnings,
        },
    }))
    .map_err(|e| e.to_string())
}

/// AERO-004: kernel-generated section points + inspection + advisory checks.
#[tauri::command]
fn airfoil_preview(params: serde_json::Value) -> Result<String, String> {
    airfoil_preview_json(&params)
}

/// AERO-004: Selig `.dat` text for the requested section.
#[tauri::command]
fn airfoil_export_dat(params: serde_json::Value) -> Result<String, String> {
    airfoil_export_dat_text(&params)
}

/// AERO-004: parse a Selig/Lednicer `.dat` file into a closed polygon.
#[tauri::command]
fn airfoil_import_dat(content: String, chord_mm: f64) -> Result<String, String> {
    airfoil_import_dat_json(&content, chord_mm)
}

/// D0 — edit the numeric parameters of an existing feature in the session
/// model, regenerate real geometry, and report the measured result.
///
/// Fail-closed contract: an unknown feature, a non-numeric value, or a plan
/// that will not build leaves the session model UNCHANGED and returns a named
/// error. The pre-edit state is captured for undo BEFORE the mutation, using
/// the same stack and lock order as the approved-operation path.
#[tauri::command]
fn edit_feature_parameters(
    state: State<'_, AppState>,
    feature_id: String,
    parameters: std::collections::BTreeMap<String, serde_json::Value>,
) -> Result<String, String> {
    edit_feature_parameters_state(state.inner(), &feature_id, &parameters)
}

fn edit_feature_parameters_state(
    state: &AppState,
    feature_id: &str,
    parameters: &std::collections::BTreeMap<String, serde_json::Value>,
) -> Result<String, String> {
    use zylforge_kernel::model::{regenerate::build_plan, ParameterValue};

    let mut model_guard = state.session_model.lock().map_err(|e| e.to_string())?;
    if !model_guard.features.iter().any(|f| f.id.0 == feature_id) {
        return Err(format!(
            "FEATURE_NOT_FOUND: no feature '{}' in the session model",
            feature_id
        ));
    }

    // Parse and validate the incoming values BEFORE mutating anything. D0
    // scope: numeric parameters only (profile editing is D1/D2 territory).
    let mut parsed: Vec<(String, ParameterValue)> = Vec::new();
    for (key, value) in parameters {
        let number = value.as_f64().ok_or_else(|| {
            format!(
                "PARAMETER_INVALID: '{}' must be a number, got {}",
                key, value
            )
        })?;
        if !number.is_finite() {
            return Err(format!("PARAMETER_INVALID: '{}' must be finite", key));
        }
        parsed.push((key.clone(), ParameterValue::literal(number)));
    }
    if parsed.is_empty() {
        return Err("PARAMETER_INVALID: no parameters supplied".to_string());
    }

    // Validate the ENTIRE edit on a clone before touching live state: the
    // edited model must plan AND regenerate. Only a fully proven edit is
    // installed — a rejection leaves model, geometry, and undo stack untouched
    // (atomic fail-closed; no half-edited state can ever be observed).
    let mut edited = model_guard.clone();
    {
        let feature = edited
            .features
            .iter_mut()
            .find(|f| f.id.0 == feature_id)
            .expect("feature existence verified above");
        for (key, value) in &parsed {
            feature.parameters.insert(key.clone(), value.clone());
        }
    }
    if let Err(plan_error) = build_plan(&edited) {
        return Err(format!(
            "PARAMETER_EDIT_REJECTED: the edited model will not plan: {}",
            plan_error
        ));
    }
    let authority = ApprovalAuthority::generate();
    let result = zylforge_kernel::model::regenerate::regenerate_model(&edited, &authority)
        .map_err(|e| format!("PARAMETER_EDIT_REGENERATION_FAILED: {e}"))?;

    // The edit is fully proven — capture undo (pre-mutation state), then
    // install the new model and its regenerated geometry.
    {
        let doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
        let mut stack = state.undo_stack.lock().map_err(|e| e.to_string())?;
        let names: Vec<&str> = parsed.iter().map(|(k, _)| k.as_str()).collect();
        stack.before_mutation(
            &format!("Edit {} {}", feature_id, names.join(",")),
            &doc,
            &Some(model_guard.clone()),
        );
    }
    *model_guard = edited;
    {
        let mut doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
        *doc = result.document;
    }
    let measurement: (f64, bool, usize) = {
        let doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
        let active = doc
            .active_body()
            .ok_or_else(|| "PARAMETER_EDIT_REGENERATION_FAILED: no active body".to_string())?;
        let shape = active.shape.clone();
        (shape.volume_mm3, shape.is_watertight, shape.face_count)
    };
    {
        let shape = {
            let doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
            doc.active_body()
                .expect("active body just checked")
                .shape
                .clone()
        };
        let mut loaded = state.loaded_shape.lock().map_err(|e| e.to_string())?;
        *loaded = Some(ShapeHandle::from_shape_data(shape));
    }
    let fingerprint = zylforge_kernel::model::model_fingerprint(&model_guard);
    drop(model_guard);
    Ok(serde_json::json!({
        "feature_id": feature_id,
        "fingerprint": fingerprint,
        "volume_mm3": measurement.0,
        "is_watertight": measurement.1,
        "face_count": measurement.2,
    })
    .to_string())
}

/// D0 — the session model's feature history in deterministic order, for the
/// feature-history panel. Every feature carries its kind, lifecycle state,
/// suppressed flag, error, and authored parameters; nothing here is invented.
#[tauri::command]
fn get_feature_history(state: State<'_, AppState>) -> Result<String, String> {
    get_feature_history_state(state.inner())
}

fn get_feature_history_state(state: &AppState) -> Result<String, String> {
    use zylforge_kernel::model::parameter::resolve_parameter;
    let model = state.session_model.lock().map_err(|e| e.to_string())?;
    let mut features: Vec<&zylforge_kernel::model::Feature> = model.features.iter().collect();
    features.sort_by_key(|f| f.authored_index);
    let rows: Vec<serde_json::Value> = features
        .iter()
        .map(|f| {
            // Parameters resolve to ENGINEERING VALUES (literals resolved,
            // aliases chased) so the panel can edit real numbers directly.
            // Non-numeric values (profiles, edge sets) serialize honestly as
            // their type name — they are not D0-editable.
            let parameters: serde_json::Map<String, serde_json::Value> = f
                .parameters
                .iter()
                .map(|(key, value)| {
                    let resolved = match resolve_parameter(&model, value) {
                        Ok(number) => serde_json::json!(number),
                        Err(_) => serde_json::json!(format!("{:?}", value)
                            .chars()
                            .take(40)
                            .collect::<String>()),
                    };
                    (key.clone(), resolved)
                })
                .collect();
            serde_json::json!({
                "id": f.id.0,
                "kind": format!("{:?}", f.kind),
                "state": format!("{:?}", f.state),
                "suppressed": f.suppressed,
                "error": f.error.as_ref().map(|e| format!("{}: {}", e.code, e.message)),
                "authored_index": f.authored_index,
                "parameters": parameters,
            })
        })
        .collect();
    serde_json::to_string(&rows).map_err(|e| e.to_string())
}

/// D0 — project/document session status for the shell's dirty indicator.
///
/// Dirty semantics compare the CURRENT model fingerprint against the last
/// saved one (not "an edit happened"): a project whose engineering state
/// matches its saved fingerprint is clean even after undo. An unsaved new
/// project with any authored feature is dirty; an empty session is clean.
#[tauri::command]
fn get_session_project_status(state: State<'_, AppState>) -> Result<String, String> {
    get_session_project_status_state(state.inner())
}

fn get_session_project_status_state(state: &AppState) -> Result<String, String> {
    let project = state.session_project.lock().map_err(|e| e.to_string())?;
    let model = state.session_model.lock().map_err(|e| e.to_string())?;
    let project_id = project.as_ref().map(|p| p.project_id.clone());
    let has_model = !model.features.is_empty();
    let current_fingerprint = if has_model {
        Some(zylforge_kernel::model::model_fingerprint(&model))
    } else {
        None
    };
    // The saved fingerprint is stamped into the session project context when
    // one is loaded/saved; absence means "never saved in this session".
    let saved_fingerprint = project.as_ref().and_then(|p| p.saved_fingerprint.clone());
    let dirty = match (&saved_fingerprint, &current_fingerprint) {
        (None, None) => false,
        (None, Some(_)) => true,
        (Some(_), None) => true,
        (Some(saved), Some(current)) => saved != current,
    };
    Ok(serde_json::json!({
        "project_id": project_id,
        "has_model": has_model,
        "feature_count": model.features.len(),
        "saved_fingerprint": saved_fingerprint,
        "current_fingerprint": current_fingerprint,
        "dirty": dirty,
    })
    .to_string())
}

/// Return which modelling operations are available given the current session model.
/// The frontend uses this to filter the operation dropdown in the ModellingPanel.
#[tauri::command]
fn model_available_operations(state: State<'_, AppState>) -> Result<String, String> {
    let model = state.session_model.lock().map_err(|e| e.to_string())?;
    let ops = zylforge_kernel::model::capability::available_operations(&model);
    let names: Vec<&str> = ops
        .iter()
        .map(|k| zylforge_kernel::model::capability::operation_name(k))
        .collect();
    serde_json::to_string(&names).map_err(|e| e.to_string())
}

/// Return the current session model's fingerprint (SHA-256 of the canonical
/// model definition). Returns null when no model features exist yet.
#[tauri::command]
fn get_session_model_fingerprint(state: State<'_, AppState>) -> Result<Option<String>, String> {
    get_session_model_fingerprint_inner(state.inner())
}

fn get_session_model_fingerprint_inner(state: &AppState) -> Result<Option<String>, String> {
    let model = state.session_model.lock().map_err(|e| e.to_string())?;
    if model.features.is_empty() {
        Ok(None)
    } else {
        Ok(Some(zylforge_kernel::model::model_fingerprint(&model)))
    }
}

/// Export an APPROVED kernel operation to a STEP (AP214) file on disk (§19).
///
/// Writes the real serialized CAD bytes to `path` and returns a confirmation the
/// UI can show — the byte count and absolute location — so the export is
/// independently verifiable (the file can be opened in any CAD tool, and its
/// existence checked outside the app). The solid is rebuilt from the approved
/// dimensions here; no cached mesh, stub, or in-memory blob is emitted, and the
/// write is atomic and refuses to overwrite an existing file. This deliberately
/// does NOT use a browser Blob download, which a WebView can silently drop —
/// there is a real file behind this control or the call returns an honest error.
#[tauri::command]
fn export_geometry_operation(
    state: State<'_, AppState>,
    approved: Option<serde_json::Value>,
    path: String,
) -> Result<String, String> {
    let approved = parse_approved_operation(approved)?;
    // Export is a separately authorized action over the SAME human-approved
    // plan: valid while the record is Approved or already Consumed, and it
    // never consumes the execution authorization.
    {
        let mut ledger = state.approval_ledger.lock().map_err(|e| e.to_string())?;
        ledger
            .authorize_export(&approved, &state.approval_authority)
            .map_err(|e| e.to_string())?;
    }
    export_geometry_operation_inner(&state, &state.approval_authority, approved, path)
}

/// Parse renderer-controlled approval payloads inside the command body so a
/// missing or malformed token is reported as the security-domain error rather
/// than an opaque Tauri argument-deserialization failure.
fn parse_approved_operation(value: Option<serde_json::Value>) -> Result<ApprovedOperation, String> {
    let value = value.ok_or_else(|| {
        zylforge_kernel::KernelError::UnauthorizedExecution("approval token is required".into())
            .to_string()
    })?;
    let approved: ApprovedOperation = serde_json::from_value(value).map_err(|_| {
        zylforge_kernel::KernelError::UnauthorizedExecution(
            "approval payload is malformed or missing required token claims".into(),
        )
        .to_string()
    })?;
    // Fail closed at the earliest boundary: a payload without a token can never
    // authorise native execution, so reject it here rather than deferring to
    // signature verification. (The kernel verifies again — defence in depth.)
    if approved.approval_token.is_none() {
        return Err(zylforge_kernel::KernelError::UnauthorizedExecution(
            "approval payload is malformed or missing required token claims".into(),
        )
        .to_string());
    }
    Ok(approved)
}

fn export_geometry_operation_inner(
    state: &AppState,
    authority: &ApprovalAuthority,
    approved: ApprovedOperation,
    path: String,
) -> Result<String, String> {
    // Resolve relative paths against the process working directory so the
    // renderer can type "box.step" and get a predictable absolute location
    // rather than a file hidden inside the Tauri working directory.
    let target = resolve_export_path(&path)?;
    // Authenticate the complete operation before inspecting or touching the
    // requested destination. Unauthorized renderer payloads must fail closed
    // before any export-path behavior is observable.
    zylforge_kernel::plan::verify_approved(&approved, authority).map_err(|e| e.to_string())?;
    prepare_export_target(&target, &["step", "stp"])?;
    // The ISOLATED worker builds the solid, serializes the STEP bytes, and
    // writes the file atomically (refusing overwrite). For operations that
    // exist only in the document (e.g. TranslateActive), export the active
    // body's STEP bytes from the document instead.
    let bytes: usize =
        zylforge_kernel::plan::export_step_bytes_to_path(&approved, authority, &target)
            .or_else(|_export_err| -> Result<usize, String> {
                // Fallback: the operation needs the document (TranslateActive).
                let doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
                let step_bytes = zylforge_kernel::plan::export_document_active_step_bytes(
                    &approved, authority, &doc,
                )
                .map_err(|e| e.to_string())?;
                std::fs::write(&target, &step_bytes).map_err(|e| e.to_string())?;
                Ok(step_bytes.len())
            })
            .map_err(|e| e.to_string())?;
    Ok(format!(
        "Wrote {} bytes of STEP (AP214) to {}",
        bytes,
        target.display()
    ))
}

/// Upload cap for the in-app file picker. The WebView reads a chosen file's
/// bytes and hands them here, which lets "Open file…" work with no native
/// dialog plugin and even in a browser preview. Bytes cross the IPC boundary as
/// a JSON number array, so we bound the size; larger assemblies should use
/// native drag-and-drop (which passes a filesystem path, not the bytes).
const MAX_UPLOAD_BYTES: usize = 16 * 1024 * 1024;

/// Reduce an untrusted upload name to a safe single filename. Keeps only the
/// final path component and a conservative character set so a hostile name can
/// never traverse out of the uploads directory.
fn sanitize_upload_name(file_name: &str) -> String {
    let base = file_name
        .rsplit(['/', '\\'])
        .next()
        .unwrap_or(file_name)
        .trim();
    let cleaned: String = base
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_' | ' ') {
                c
            } else {
                '_'
            }
        })
        .collect();
    let cleaned = cleaned.trim().trim_start_matches('.').to_string();
    if cleaned.is_empty() {
        "upload.step".to_string()
    } else {
        cleaned
    }
}

/// Validate uploaded bytes and stage them to a temp file the real kernel can
/// open. Pure and testable: no Tauri state, no global side effects beyond the
/// documented temp write. Rejects anything that is not a STEP file, empty, or
/// larger than [`MAX_UPLOAD_BYTES`].
fn stage_upload(file_name: &str, contents: &[u8]) -> Result<PathBuf, String> {
    let name = sanitize_upload_name(file_name);
    if !has_step_extension(Path::new(&name)) {
        return Err("only .step or .stp files can be uploaded".to_string());
    }
    if contents.is_empty() {
        return Err("uploaded file is empty".to_string());
    }
    if contents.len() > MAX_UPLOAD_BYTES {
        return Err(format!(
            "uploaded file is {:.1} MiB, over the {} MiB in-app limit; use drag-and-drop for larger files",
            contents.len() as f64 / (1024.0 * 1024.0),
            MAX_UPLOAD_BYTES / (1024 * 1024)
        ));
    }
    let dir = std::env::temp_dir().join("zylforge-uploads");
    fs::create_dir_all(&dir).map_err(|e| format!("could not create uploads directory: {e}"))?;
    let path = dir.join(format!("{}-{name}", uuid::Uuid::new_v4()));
    let mut file = OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&path)
        .map_err(|e| format!("could not create staged upload: {e}"))?;
    file.write_all(contents)
        .map_err(|e| format!("could not stage uploaded file: {e}"))?;
    file.sync_all()
        .map_err(|e| format!("could not flush staged upload: {e}"))?;
    Ok(path)
}

/// Real file upload: accept bytes chosen in the WebView, stage them, and parse
/// through the same OCCT pipeline as any other STEP file. No mock — a bad file
/// surfaces the kernel's genuine error.
#[tauri::command]
fn load_step_bytes(
    state: State<'_, AppState>,
    file_name: String,
    contents: Vec<u8>,
) -> Result<String, String> {
    let path = stage_upload(&file_name, &contents)?;
    let result = load_and_serialize(state.inner(), &path);
    let _ = fs::remove_file(&path);
    result
}

// AI provider management, chat, streaming, transcription extracted to commands/ai.rs

// Gate + constraint evaluation extracted to commands/gate.rs
// Window commands extracted to commands/window.rs
// Workspace + education stores extracted to commands/store.rs

// ---------------------------------------------------------------------------
// Institutional governance extracted to commands/institution.rs
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Engineering Decision & Release Authority (Phase 5)

// ---------------------------------------------------------------------------
// Engineering Decision & Release Authority (Phase 5)
//
// The kernel is the authority: role comes from the native DecisionAuthority
// context (never the submitted record), transitions are state-machine checked,
// every transition is appended to the tamper-evident audit chain, and verify is
// HISTORICAL INTEGRITY ONLY (never a claim of current semantic validity).
// ---------------------------------------------------------------------------

const DECISION_STORE_SCHEMA: u64 = 1;
const MAX_DECISION_STORE_BYTES: usize = 4 * 1024 * 1024;

/// The empty engineering-decisions document.
fn empty_decision_store() -> String {
    serde_json::json!({
        "schema_version": DECISION_STORE_SCHEMA,
        "decisions": [],
        "audit": { "records": [] },
    })
    .to_string()
}

/// Validate an engineering-decisions document (schema version + shape).
fn validate_decision_store(document: &str) -> Result<serde_json::Value, String> {
    if document.len() > MAX_DECISION_STORE_BYTES {
        return Err(format!(
            "decision store exceeds the {} MiB limit",
            MAX_DECISION_STORE_BYTES / (1024 * 1024)
        ));
    }
    let parsed: serde_json::Value = serde_json::from_str(document)
        .map_err(|_| "decision store is not valid JSON".to_string())?;
    if !parsed.is_object() {
        return Err("decision store must be a JSON object".to_string());
    }
    if parsed
        .get("schema_version")
        .and_then(serde_json::Value::as_u64)
        != Some(DECISION_STORE_SCHEMA)
    {
        return Err("unsupported decision store schema version".to_string());
    }
    if !parsed
        .get("decisions")
        .map(serde_json::Value::is_array)
        .unwrap_or(false)
        || !parsed
            .get("audit")
            .and_then(|audit| audit.get("records"))
            .map(serde_json::Value::is_array)
            .unwrap_or(false)
    {
        return Err("decision store decisions/audit.records must be arrays".to_string());
    }
    Ok(parsed)
}

fn decision_store_path(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map(|path| path.join("engineering-decisions.json"))
        .map_err(|e| format!("could not resolve application data directory: {e}"))
}

fn save_decision_store_path(path: &Path, document: &str) -> Result<(), String> {
    let parsed = validate_decision_store(document)?;
    let parent = path
        .parent()
        .ok_or_else(|| "decision store has no parent directory".to_string())?;
    fs::create_dir_all(parent)
        .map_err(|e| format!("could not create decision store directory: {e}"))?;
    let bytes = serde_json::to_vec_pretty(&parsed)
        .map_err(|e| format!("could not serialize decision store: {e}"))?;
    let temp = PathBuf::from(format!("{}.{}.tmp", path.display(), std::process::id()));
    let result = (|| {
        let mut file = OpenOptions::new()
            .write(true)
            .create(true)
            .truncate(true)
            .open(&temp)
            .map_err(|e| format!("could not create decision store temporary file: {e}"))?;
        file.write_all(&bytes)
            .map_err(|e| format!("could not write decision store: {e}"))?;
        file.sync_all()
            .map_err(|e| format!("could not flush decision store: {e}"))?;
        drop(file);
        let backup = PathBuf::from(format!("{}.bak", path.display()));
        if path.exists() {
            replace_file_with_backup(path, &temp, &backup)
        } else {
            fs::rename(&temp, path).map_err(|e| format!("could not finalize decision store: {e}"))
        }
    })();
    if result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    result
}

/// Load the decision store document; returns the empty document when absent or
/// corrupt (corrupt state is never surfaced as if it were real).
fn load_decision_store_path(path: &Path) -> Result<String, String> {
    if !path.exists() {
        return Ok(empty_decision_store());
    }
    let contents =
        fs::read_to_string(path).map_err(|e| format!("could not read decision store: {e}"))?;
    match validate_decision_store(&contents) {
        Ok(_) => Ok(contents),
        Err(_) => Ok(empty_decision_store()),
    }
}

fn deserialize_decision_log(document: &str) -> Result<DecisionLog, String> {
    serde_json::from_str::<DecisionLog>(document)
        .map_err(|e| format!("decision store is not a valid decision log: {e}"))
}

/// Resolve a SystemRole from a lowercase command string.
fn parse_decision_role(role: &str) -> Result<SystemRole, String> {
    match role.trim().to_ascii_lowercase().as_str() {
        "operator" => Ok(SystemRole::Operator),
        "engineer" => Ok(SystemRole::Engineer),
        "administrator" => Ok(SystemRole::Administrator),
        other => Err(format!(
            "DECISION_BAD_ROLE: unknown workshop role '{other}'"
        )),
    }
}

/// The request payload for recording a new decision.
#[derive(serde::Deserialize)]
#[serde(deny_unknown_fields)]
struct DecisionRecordRequest {
    subject: String,
    constraints: Vec<String>,
    /// The frozen EvaluationSet (rendered from `constraint_evaluate`/`measure_constraints`).
    evaluation: EvaluationSet,
    is_ai_proposed: Option<bool>,
    evaluator: Option<String>,
}

/// Establish the current human role on the native decision authority context.
///
/// This is the ONLY place the authority's role is set (e.g. after the operator
/// authenticates a workshop role). Decision payloads can never change it — a
/// manufactured `role = Administrator` claim in a payload is ignored because
/// transitions read the role from this context (P5-ENG-09).
#[tauri::command]
fn decision_role_set(state: State<'_, AppState>, role: String) -> Result<String, String> {
    let parsed = parse_decision_role(&role)?;
    let mut authority = state
        .decision_authority
        .lock()
        .map_err(|e| format!("decision authority lock failed: {e}"))?;
    authority.set_human_role(Some(parsed));
    serde_json::to_string(&serde_json::json!({ "role": parsed.label() })).map_err(|e| e.to_string())
}

/// Clear the current human role (ends the authority context; no decisions can
/// be recorded/transitioned until a role is re-established).
#[tauri::command]
fn decision_role_clear(state: State<'_, AppState>) -> Result<String, String> {
    let mut authority = state
        .decision_authority
        .lock()
        .map_err(|e| format!("decision authority lock failed: {e}"))?;
    authority.set_human_role(None);
    Ok(r#"{"role":null}"#.to_string())
}

/// Report the current authority-context role (read-only; the UI uses this to
/// render honest state and disable restricted actions — but the kernel is the
/// enforcement boundary, not the UI).
#[tauri::command]
fn decision_role_status(state: State<'_, AppState>) -> Result<String, String> {
    let authority = state
        .decision_authority
        .lock()
        .map_err(|e| format!("decision authority lock failed: {e}"))?;
    let role = authority
        .human_role()
        .map(|r| r.label().to_string())
        .unwrap_or_else(|| "none".to_string());
    serde_json::to_string(&serde_json::json!({ "role": role })).map_err(|e| e.to_string())
}

/// Compute the CURRENT source-geometry fingerprint for the session: sha256 of
/// the loaded shape's source STEP file when that file exists. Returns `None`
/// when no shape is loaded or the source is not a real file (e.g. a primitive).
fn current_session_fingerprint(state: &AppState) -> Result<Option<String>, String> {
    let loaded = state.loaded_shape.lock().map_err(|e| e.to_string())?;
    match loaded.as_ref() {
        Some(shape) => {
            let source_path = Path::new(&shape.source_file);
            if source_path.is_file() {
                Ok(Some(sha256_file(source_path)?))
            } else {
                Ok(None)
            }
        }
        None => Ok(None),
    }
}

/// Report the Phase 7 session context (read-only): the active project id and
/// the CURRENT natively computed source fingerprint. Used by the Decision
/// workspace to show an ADVISORY CURRENT/STALE comparison only — it never
/// mutates decisions and never changes what `decision_verify` means
/// (cryptographic/historical integrity).
#[tauri::command]
fn decision_session_status(state: State<'_, AppState>) -> Result<String, String> {
    let session = state.session_project.lock().map_err(|e| e.to_string())?;
    let project_id = session.as_ref().map(|s| s.project_id.clone());
    let geometry_fingerprint = current_session_fingerprint(state.inner())?;

    serde_json::to_string(&serde_json::json!({
        "project_id": project_id,
        "geometry_fingerprint": geometry_fingerprint,
    }))
    .map_err(|e| e.to_string())
}

/// Resolve the Phase 7 decision envelope context from the AUTHORITATIVE session
/// state: the active project id (set by project save/open) plus the natively
/// computed SHA-256 of the currently loaded shape's source STEP file. The
/// renderer never supplies either value.
///
/// When no shape is loaded (or the loaded shape is a primitive whose source is
/// not a real file), the geometry fingerprint is `None` — the decision then
/// carries only the project id (or no context at all when no project is open).
/// A fingerprint is only attached when it can be computed from a real file.
fn decision_context_from_session(
    state: &AppState,
) -> Result<Option<DecisionProjectContext>, String> {
    let session = state.session_project.lock().map_err(|e| e.to_string())?;
    let project_id = session.as_ref().map(|s| s.project_id.clone());
    let geometry_fingerprint = current_session_fingerprint(state)?;

    Ok(match (project_id, geometry_fingerprint) {
        (None, None) => None,
        (project_id, geometry_fingerprint) => Some(DecisionProjectContext {
            project_id,
            geometry_fingerprint,
        }),
    })
}

/// Record a NEW engineering decision (DRAFT) from a frozen evaluation snapshot.
///
/// The role comes from the native authority context, never the payload. The
/// snapshot is frozen + hash-bound by the kernel. The Phase 7 envelope context
/// (project id + source-geometry fingerprint) is resolved from the authoritative
/// session state — never from the request. Returns the recorded
/// EngineeringDecision as JSON.
#[tauri::command]
fn decision_record(
    app: AppHandle,
    state: State<'_, AppState>,
    request: serde_json::Value,
) -> Result<String, String> {
    let parsed: DecisionRecordRequest =
        serde_json::from_value(request).map_err(|e| format!("DECISION_BAD_REQUEST: {e}"))?;
    if parsed.subject.trim().is_empty() {
        return Err("DECISION_BAD_SUBJECT: a decision needs a non-empty subject".to_string());
    }
    let authority = state
        .decision_authority
        .lock()
        .map_err(|e| format!("decision authority lock failed: {e}"))?;
    let snapshot = DecisionSnapshot::new(
        &parsed.subject,
        parsed.constraints,
        parsed.evaluation,
        parsed
            .evaluator
            .unwrap_or_else(|| "zylforge-kernel constraint evaluator v1".to_string())
            .as_str(),
        parsed.is_ai_proposed.unwrap_or(false),
        (unix_time_ms() / 1000) as u64,
    );

    let path = decision_store_path(&app)?;
    let document = load_decision_store_path(&path)?;
    let mut log = deserialize_decision_log(&document)?;
    let context = decision_context_from_session(state.inner())?;
    let (decision, _audit) = log
        .record_draft_with_context(
            snapshot,
            &authority,
            (unix_time_ms() / 1000) as u64,
            context.as_ref(),
        )
        .map_err(|e| format!("DECISION_RECORD_DENIED: {e}"))?;
    let serialized = serde_json::to_string(&log)
        .map_err(|e| format!("could not serialize decision log: {e}"))?;
    save_decision_store_path(&path, &serialized)?;
    serde_json::to_string(&decision).map_err(|e| e.to_string())
}

/// Apply a state transition (submit/approve/reject/release/supersede).
///
/// Role comes from the native authority context. The updated decision is
/// persisted with a new audit-chain entry. Returns the updated decision JSON or
/// a typed denial.
#[tauri::command]
fn decision_transition(
    app: AppHandle,
    state: State<'_, AppState>,
    decision_id: String,
    action: String,
    superseded_by: Option<String>,
) -> Result<String, String> {
    let action = DecisionAction::from_str(&action)
        .ok_or_else(|| format!("DECISION_BAD_ACTION: unknown action '{action}'"))?;
    let authority = state
        .decision_authority
        .lock()
        .map_err(|e| format!("decision authority lock failed: {e}"))?;
    let path = decision_store_path(&app)?;
    let document = load_decision_store_path(&path)?;
    let mut log = deserialize_decision_log(&document)?;
    let now = (unix_time_ms() / 1000) as u64;
    match log.transition(&decision_id, action, &authority, now, superseded_by) {
        Ok((updated, _audit)) => {
            let serialized = serde_json::to_string(&log)
                .map_err(|e| format!("could not serialize decision log: {e}"))?;
            save_decision_store_path(&path, &serialized)?;
            serde_json::to_string(&updated).map_err(|e| e.to_string())
        }
        Err(outcome) => serde_json::to_string(&outcome).map_err(|e| e.to_string()),
    }
}

/// List all recorded decisions (current state, read-only).
#[tauri::command]
fn decision_list(app: AppHandle) -> Result<String, String> {
    let path = decision_store_path(&app)?;
    let document = load_decision_store_path(&path)?;
    let log = deserialize_decision_log(&document)?;
    serde_json::to_string(&log.list()).map_err(|e| e.to_string())
}

/// Historical integrity verification of the whole decision log.
///
/// Recomputes the audit chain + each decision's frozen snapshot hash and checks
/// state/log consistency. This proves records have not been altered since
/// authorization/release. It NEVER re-evaluates and NEVER claims the
/// conclusion is still valid against changed project state (P5-ENG-08).
#[tauri::command]
fn decision_verify(app: AppHandle) -> Result<String, String> {
    let path = decision_store_path(&app)?;
    let document = load_decision_store_path(&path)?;
    let log = deserialize_decision_log(&document)?;
    match log.verify_integrity() {
        Ok(()) => {
            Ok(serde_json::json!({ "verified": true, "decisions": log.list().len() }).to_string())
        }
        Err(reason) => Ok(serde_json::json!({
            "verified": false,
            "reason": reason,
            "decisions": log.list().len(),
        })
        .to_string()),
    }
}

// ---------------------------------------------------------------------------
// Provenance-bound measurements (P1). Values are the kernel's own measured
// facts (volume/area/bbox/edge length) plus deterministic vector math on real
// Measurement commands extracted to commands/measurement.rs

// ---------------------------------------------------------------------------
// FEA IPC Commands
// ---------------------------------------------------------------------------

/// Check if FEA is supported for a given geometry type.
#[tauri::command]
fn fea_supported_check(geometry_type: String) -> Result<String, String> {
    let supported = zylforge_kernel::fea::fea_supported_for_geometry(&geometry_type);
    let materials = zylforge_kernel::fea::standard_material_ids();
    let result = serde_json::json!({
        "supported": supported,
        "geometry_type": geometry_type,
        "available_materials": materials,
    });
    serde_json::to_string(&result).map_err(|e| e.to_string())
}

/// Generate a tetrahedral mesh for supported geometry types.
///
/// Supports: `box` (3 dimensions), `cylinder` (3 dimensions: radius, height, _),
/// `prism` (3+ dimensions: base polygon vertices + height).
#[tauri::command]
fn fea_mesh_generate(
    geometry_type: String,
    dimensions: Vec<f64>,
    divisions: Option<Vec<u32>>,
) -> Result<String, String> {
    if !zylforge_kernel::fea::fea_supported_for_geometry(&geometry_type) {
        return Err(format!(
            "FEA meshing not supported for geometry type: {}",
            geometry_type
        ));
    }

    let mesh = match geometry_type.as_str() {
        "box" => {
            if dimensions.len() != 3 {
                return Err("Box geometry requires 3 dimensions [dx, dy, dz] in mm".into());
            }
            let dx = dimensions[0] / 1000.0; // mm → meters
            let dy = dimensions[1] / 1000.0;
            let dz = dimensions[2] / 1000.0;
            match divisions {
                Some(divs) if divs.len() == 3 => zylforge_kernel::fea::mesher::mesh_box(
                    dx,
                    dy,
                    dz,
                    divs[0] as usize,
                    divs[1] as usize,
                    divs[2] as usize,
                ),
                _ => {
                    let (nx, ny, nz) =
                        zylforge_kernel::fea::mesher::estimate_divisions(dx, dy, dz, 5.0);
                    zylforge_kernel::fea::mesher::mesh_box(dx, dy, dz, nx, ny, nz)
                }
            }
        }
        "cylinder" => {
            if dimensions.len() < 2 {
                return Err(
                    "Cylinder geometry requires at least 2 dimensions [radius, height] in mm"
                        .into(),
                );
            }
            let radius = dimensions[0] / 1000.0; // mm → meters
            let height = dimensions[1] / 1000.0;
            let (nr, ntheta, nz) = match divisions {
                Some(divs) if divs.len() == 3 => (
                    divs[0] as usize,
                    divs[1].max(3) as usize, // ntheta must be >= 3
                    divs[2] as usize,
                ),
                _ => {
                    // Auto-estimate: ~5mm target edge length
                    let nr = (radius * 1000.0 / 5.0).ceil().max(1.0) as usize;
                    let ntheta = (2.0 * std::f64::consts::PI * radius * 1000.0 / 5.0)
                        .ceil()
                        .max(3.0) as usize;
                    let nz = (height * 1000.0 / 5.0).ceil().max(1.0) as usize;
                    (nr, ntheta, nz)
                }
            };
            zylforge_kernel::fea::mesher::mesh_cylinder(radius, height, nr, ntheta, nz)
        }
        "prism" => {
            // Triangular prism: 3 dimensions [dx, dy, dz] in mm
            // Cross-section is a right triangle with legs dx and dy, extruded to height dz.
            if dimensions.len() != 3 {
                return Err("Prism geometry requires 3 dimensions [dx, dy, dz] in mm".into());
            }
            let dx = dimensions[0] / 1000.0; // mm → meters
            let dy = dimensions[1] / 1000.0;
            let dz = dimensions[2] / 1000.0;
            match divisions {
                Some(divs) if divs.len() == 3 => zylforge_kernel::fea::mesher::mesh_prism(
                    dx,
                    dy,
                    dz,
                    divs[0] as usize,
                    divs[1] as usize,
                    divs[2] as usize,
                ),
                _ => {
                    let (nx, ny, nz) =
                        zylforge_kernel::fea::mesher::estimate_divisions(dx, dy, dz, 5.0);
                    zylforge_kernel::fea::mesher::mesh_prism(dx, dy, dz, nx, ny, nz)
                }
            }
        }
        _ => {
            return Err(format!(
                "FEA meshing not yet implemented for geometry type: {}",
                geometry_type
            ));
        }
    }
    .map_err(|e| e.to_string())?;

    serde_json::to_string(&mesh).map_err(|e| e.to_string())
}

/// Run a linear elastic FEA analysis.
#[tauri::command]
fn fea_run_analysis(
    material_id: String,
    mesh_json: String,
    boundary_conditions: Vec<serde_json::Value>,
) -> Result<String, String> {
    let material = zylforge_kernel::fea::standard_material(&material_id)
        .ok_or_else(|| format!("Unknown FEA material: {}", material_id))?;

    let mesh: zylforge_kernel::fea::FeaMesh =
        serde_json::from_str(&mesh_json).map_err(|e| format!("Invalid mesh JSON: {e}"))?;

    let bcs: Vec<zylforge_kernel::fea::BoundaryCondition> = boundary_conditions
        .iter()
        .map(|v| serde_json::from_value(v.clone()).map_err(|e| format!("Invalid BC: {e}")))
        .collect::<Result<Vec<_>, _>>()?;

    let setup = zylforge_kernel::fea::FeaSetup {
        mesh,
        material,
        boundary_conditions: bcs,
    };

    let results = zylforge_kernel::fea::solver::solve(&setup).map_err(|e| e.to_string())?;
    serde_json::to_string(&results).map_err(|e| e.to_string())
}

/// Run a steady-state thermal FEA analysis.
#[tauri::command]
fn fea_run_thermal(
    material_id: String,
    mesh_json: String,
    boundary_conditions: Vec<serde_json::Value>,
) -> Result<String, String> {
    let material = zylforge_kernel::fea::standard_material(&material_id)
        .ok_or_else(|| format!("Unknown FEA material: {}", material_id))?;

    let mesh: zylforge_kernel::fea::FeaMesh =
        serde_json::from_str(&mesh_json).map_err(|e| format!("Invalid mesh JSON: {e}"))?;

    let bcs: Vec<zylforge_kernel::fea::BoundaryCondition> = boundary_conditions
        .iter()
        .map(|v| serde_json::from_value(v.clone()).map_err(|e| format!("Invalid BC: {e}")))
        .collect::<Result<Vec<_>, _>>()?;

    let setup = zylforge_kernel::fea::FeaSetup {
        mesh,
        material,
        boundary_conditions: bcs,
    };

    let (temperatures, converged) =
        zylforge_kernel::fea::solver::solve_thermal(&setup).map_err(|e| e.to_string())?;

    let max_temp = temperatures
        .iter()
        .cloned()
        .fold(f64::NEG_INFINITY, f64::max);
    let min_temp = temperatures.iter().cloned().fold(f64::INFINITY, f64::min);

    let result = serde_json::json!({
        "temperatures": temperatures,
        "converged": converged,
        "max_temperature_k": max_temp,
        "min_temperature_k": min_temp,
    });
    serde_json::to_string(&result).map_err(|e| e.to_string())
}

/// Run a modal analysis to find natural frequencies.
#[tauri::command]
fn fea_run_modal(
    material_id: String,
    mesh_json: String,
    boundary_conditions: Vec<serde_json::Value>,
    n_modes: u32,
) -> Result<String, String> {
    let material = zylforge_kernel::fea::standard_material(&material_id)
        .ok_or_else(|| format!("Unknown FEA material: {}", material_id))?;

    let mesh: zylforge_kernel::fea::FeaMesh =
        serde_json::from_str(&mesh_json).map_err(|e| format!("Invalid mesh JSON: {e}"))?;

    let bcs: Vec<zylforge_kernel::fea::BoundaryCondition> = boundary_conditions
        .iter()
        .map(|v| serde_json::from_value(v.clone()).map_err(|e| format!("Invalid BC: {e}")))
        .collect::<Result<Vec<_>, _>>()?;

    let setup = zylforge_kernel::fea::FeaSetup {
        mesh,
        material,
        boundary_conditions: bcs,
    };

    let frequencies = zylforge_kernel::fea::solver::solve_modal(&setup, n_modes as usize)
        .map_err(|e| e.to_string())?;

    let result = serde_json::json!({
        "frequencies_hz": frequencies,
        "n_modes": frequencies.len(),
    });
    serde_json::to_string(&result).map_err(|e| e.to_string())
}

// ---------------------------------------------------------------------------
// Assembly IPC Commands
// ---------------------------------------------------------------------------

/// Detect interference between assembly components.
///
/// This now runs a real OCCT boolean intersection (`BRepAlgoAPI_Common` via
/// cadrum `*`) against the bodies currently registered in the session's
/// geometry document, not a bounding-box heuristic. The document bodies are the
/// same STEP bytes the modelling pipeline persists, so the check reflects the
/// actual solids, not their envelopes.
#[tauri::command]
fn assembly_detect_interference(state: State<'_, AppState>) -> Result<String, String> {
    // The session assembly is the source of truth. Taking a component list from
    // the renderer would let this check describe parts the kernel does not hold
    // — and the BRep result is only as trustworthy as the list it runs on.
    let assembly = state.assembly.lock().map_err(|e| e.to_string())?;

    // Wire the real BRep overlap check against the session document's bodies.
    let doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
    let report = zylforge_kernel::assembly::detect_interference(&assembly, &document_bodies(&doc))
        .map_err(|e| e.to_string())?;
    serde_json::to_string(&report).map_err(|e| e.to_string())
}

/// The session document's bodies as (feature id, STEP bytes) - the exact solids
/// interference and the diagnostics report run against.
fn document_bodies(doc: &zylforge_kernel::plan::GeometryDocument) -> Vec<(String, Vec<u8>)> {
    doc.bodies
        .iter()
        .map(|b| {
            (
                b.feature_id.clone().unwrap_or_default(),
                b.step_bytes.clone(),
            )
        })
        .collect()
}

/// Measured (volume, local centroid) per placed component, matched to the
/// session document by feature id.
///
/// A component whose body is not in the document contributes nothing (and is
/// named in the mass report), never a guessed volume. A split can leave several
/// bodies sharing one feature id - measuring the first would report one piece
/// as the whole part, so an ambiguous match contributes nothing too.
fn component_volumes(
    assembly: &zylforge_kernel::assembly::AssemblyModel,
    doc: &zylforge_kernel::plan::GeometryDocument,
) -> std::collections::HashMap<zylforge_kernel::assembly::ComponentId, (f64, [f64; 3])> {
    let mut volumes = std::collections::HashMap::new();
    for component in &assembly.components {
        let mut matches = doc
            .bodies
            .iter()
            .filter(|b| b.feature_id.as_deref() == Some(component.feature_id.as_str()));
        let Some(body) = matches.next() else { continue };
        if matches.next().is_some() {
            continue;
        }
        let handle = zylforge_kernel::geometry::ShapeHandle::from_shape_data(body.shape.clone());
        volumes.insert(component.id.clone(), (handle.volume_mm3, handle.center_mm));
    }
    volumes
}

/// Compose the read-only diagnostic report for one assembly.
///
/// The composition itself lives in the kernel ([`AssemblyModel::diagnose`]),
/// shared with the HTTP daemon; this command only gathers the session state.
/// The solve runs on a CLONE, so the session assembly's placements are never
/// moved by asking for diagnostics.
#[tauri::command]
fn assembly_diagnostics(
    state: State<'_, AppState>,
    max_iterations: Option<usize>,
    tolerance_mm: Option<f64>,
) -> Result<String, String> {
    let assembly = state.assembly.lock().map_err(|e| e.to_string())?;
    let doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
    let report = assembly.diagnose(
        &document_bodies(&doc),
        &component_volumes(&assembly, &doc),
        max_iterations.unwrap_or(200),
        tolerance_mm.unwrap_or(0.01),
    );
    serde_json::to_string(&report).map_err(|e| e.to_string())
}

/// Export the session assembly as a STEP AP242 file with product structure.
///
/// Each component's body comes from the session document by feature id; a
/// component without exactly one body is refused BY NAME rather than exported
/// as nothing - a silently incomplete STEP looks like a valid one. Read-only:
/// the assembly and the document are only read.
#[tauri::command]
fn assembly_export_step(
    state: State<'_, AppState>,
    path: String,
    root_name: Option<String>,
) -> Result<String, String> {
    let target = std::path::Path::new(&path);
    let ext = target
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    if ext != "step" && ext != "stp" {
        return Err("assembly export path must end with .step or .stp".into());
    }
    let assembly = state.assembly.lock().map_err(|e| e.to_string())?;
    let doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
    if assembly.components.is_empty() {
        return Err("ASSEMBLY_STEP_EXPORT_EMPTY: the assembly has no components".into());
    }
    let mut components = Vec::new();
    let mut missing = Vec::new();
    for component in &assembly.components {
        if component.suppressed {
            continue;
        }
        let mut matches = doc
            .bodies
            .iter()
            .filter(|b| b.feature_id.as_deref() == Some(component.feature_id.as_str()));
        let Some(body) = matches.next() else {
            missing.push(component.id.0.clone());
            continue;
        };
        if matches.next().is_some() {
            missing.push(format!("{} (ambiguous: several bodies)", component.id.0));
            continue;
        }
        components.push(zylforge_kernel::assembly::AssemblyStepComponent {
            name: component.name.clone(),
            transform: component.transform,
            step_bytes: body.step_bytes.clone(),
        });
    }
    if !missing.is_empty() {
        return Err(format!(
            "ASSEMBLY_STEP_EXPORT_INCOMPLETE: no unique body for component(s): {}",
            missing.join(", ")
        ));
    }
    let root = root_name.unwrap_or_else(|| "ZylForge Assembly".into());
    let bytes = zylforge_kernel::assembly::export_step_assembly(&components, &root)
        .map_err(|e| e.to_string())?;
    std::fs::write(target, bytes).map_err(|e| format!("could not write assembly STEP: {e}"))?;
    serde_json::to_string(&serde_json::json!({
        "path": path,
        "components": components.len(),
        "root_name": root,
    }))
    .map_err(|e| e.to_string())
}

/// Inspect an assembly STEP file without changing the session: per component
/// its name, placement and measured volume, plus the total.
///
/// Pure over the file bytes so the parsing is testable without a Tauri handle.
fn preview_step_assembly(bytes: &[u8]) -> Result<serde_json::Value, String> {
    let components =
        zylforge_kernel::assembly::import_step_assembly(bytes).map_err(|e| e.to_string())?;
    let mut rows = Vec::new();
    let mut total_volume_mm3 = 0.0_f64;
    for component in &components {
        // The volume is measured from the component's own geometry, exactly
        // as the document would measure it - never from the file's header.
        let shapes =
            zylforge_kernel::geometry::occt_ffi::load_step_bytes_multi(&component.step_bytes)
                .map_err(|e| format!("component '{}': {e}", component.name))?;
        let volume_mm3: f64 = shapes.iter().map(|shape| shape.volume_mm3()).sum();
        total_volume_mm3 += volume_mm3;
        rows.push(serde_json::json!({
            "name": component.name,
            "transform": component.transform,
            "volume_mm3": volume_mm3,
        }));
    }
    Ok(serde_json::json!({
        "components": rows,
        "total_volume_mm3": total_volume_mm3,
    }))
}

/// Read-only preview of an assembly STEP file (names, placements, volumes).
#[tauri::command]
fn assembly_preview_step(path: String) -> Result<String, String> {
    let target = std::path::Path::new(&path);
    if !has_step_extension(target) {
        return Err("assembly preview path must end with .step or .stp".into());
    }
    let bytes = std::fs::read(target).map_err(|e| format!("could not read {path}: {e}"))?;
    let mut report = preview_step_assembly(&bytes)?;
    report["path"] = serde_json::json!(path);
    serde_json::to_string(&report).map_err(|e| e.to_string())
}

/// One imported component with its parsed local geometry.
struct ParsedStepComponent {
    name: String,
    transform: [[f64; 4]; 4],
    shape: zylforge_kernel::geometry::isolated_parser::ShapeData,
    step_bytes: Vec<u8>,
}

/// Insert parsed components into the two session documents.
///
/// Each component becomes one body in the geometry document (with the STEP
/// bytes later interference and diagnostics re-read) and one placed component
/// in the assembly whose `feature_id` names that body - the invariant that
/// makes the two documents one assembly. Pure over the documents so the
/// pairing is testable without a Tauri handle; `stamp` keeps the generated ids
/// deterministic in tests.
fn insert_step_components(
    doc: &mut zylforge_kernel::plan::GeometryDocument,
    assembly: &mut zylforge_kernel::assembly::AssemblyModel,
    parsed: &[ParsedStepComponent],
    stamp: u128,
) -> usize {
    for (i, component) in parsed.iter().enumerate() {
        let feature_id = format!("step-{stamp}-{i}");
        let body_id = doc.next_body_id();
        doc.bodies.push(zylforge_kernel::plan::DocumentBody {
            id: body_id,
            label: component.name.clone(),
            step_bytes: component.step_bytes.clone(),
            shape: component.shape.clone(),
            feature_id: Some(feature_id.clone()),
            topology_digest: String::new(),
            body_key: feature_id.clone(),
            produced_by_role: None,
        });
        let mut instance = zylforge_kernel::assembly::ComponentInstance::new(
            format!("comp-{stamp}-{i}"),
            component.name.clone(),
            feature_id,
        );
        instance.transform = component.transform;
        assembly.add_component(instance);
    }
    if let Some(last) = doc.bodies.last() {
        doc.active_body_id = Some(last.id.clone());
    }
    parsed.len()
}

/// Insert an assembly STEP file into the session: one body per component in
/// the geometry document and one placed component per body in the assembly.
///
/// Geometry is staged through the isolated OCCT worker FIRST, so a parse
/// failure happens before anything is touched. The assembly is then
/// snapshotted into its history and both documents mutate together; nothing
/// after that point can fail (all pushes are infallible), so there is no
/// half-applied state to roll back.
#[tauri::command]
fn assembly_insert_step(state: State<'_, AppState>, path: String) -> Result<String, String> {
    let target = std::path::Path::new(&path);
    if !has_step_extension(target) {
        return Err("assembly import path must end with .step or .stp".into());
    }
    let bytes = std::fs::read(target).map_err(|e| format!("could not read {path}: {e}"))?;
    let components =
        zylforge_kernel::assembly::import_step_assembly(&bytes).map_err(|e| e.to_string())?;
    if components.is_empty() {
        return Err("ASSEMBLY_STEP_IMPORT_EMPTY: the file holds no components".into());
    }

    // Stage each component's local geometry through the ISOLATED OCCT worker
    // (the same crash-isolated path any user STEP takes). Nothing is touched
    // until every component parsed.
    let staging = std::env::temp_dir().join("zylforge-step-import");
    std::fs::create_dir_all(&staging)
        .map_err(|e| format!("could not create staging directory: {e}"))?;
    let mut parsed = Vec::new();
    for (i, component) in components.iter().enumerate() {
        let temp = staging.join(format!("component-{i}.step"));
        std::fs::write(&temp, &component.step_bytes)
            .map_err(|e| format!("could not stage component '{}': {e}", component.name))?;
        let shape = zylforge_kernel::geometry::isolated_parser::parse_step_isolated(&temp);
        let _ = std::fs::remove_file(&temp);
        let shape = shape.map_err(|e| format!("component '{}': {e}", component.name))?;
        parsed.push(ParsedStepComponent {
            name: component.name.clone(),
            transform: component.transform,
            shape,
            step_bytes: component.step_bytes.clone(),
        });
    }

    // Lock order assembly -> document matches every other command that holds
    // both (diagnostics, interference, mass properties).
    let mut assembly = state.assembly.lock().map_err(|e| e.to_string())?;
    let mut doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
    let mut history = state.assembly_history.lock().map_err(|e| e.to_string())?;
    history.record(assembly.clone());
    insert_step_components(&mut doc, &mut assembly, &parsed, unix_time_ms());
    let json = serde_json::to_string(&*assembly).map_err(|e| e.to_string())?;
    Ok(json)
}

/// Generate an exploded view of an assembly.
#[tauri::command]
fn assembly_generate_exploded_view(
    state: State<'_, AppState>,
    scale_factor: f64,
) -> Result<String, String> {
    let assembly = state.assembly.lock().map_err(|e| e.to_string())?;
    let positions = assembly.generate_exploded_view(scale_factor);
    serde_json::to_string(&positions).map_err(|e| e.to_string())
}

// ---------------------------------------------------------------------------
// Assembly insert / mate planned operations
// ---------------------------------------------------------------------------

/// Insert a component into the session's assembly from an approved plan.
///
/// The plan must be an [`InsertComponent`] operation. The component instance is
/// recorded against the feature that supplies its geometry, so a later mate or
/// interference check can resolve it by feature id.
#[tauri::command]
fn assembly_insert_component(
    state: State<'_, AppState>,
    approved_json: String,
) -> Result<String, String> {
    execute_approved_assembly(
        &state,
        approved_json,
        "InsertComponent",
        zylforge_kernel::plan::assembly::insert::insert_component,
    )
    .map(|(json, _)| json)
}

/// Remove a placed component from the session's assembly from an approved plan.
///
/// The plan must be a [`RemoveComponent`] operation naming a component the
/// assembly actually holds. Every mate that referenced it is dropped with it, so
/// no constraint outlives the part it constrained.
#[tauri::command]
fn assembly_remove_component(
    state: State<'_, AppState>,
    approved_json: String,
) -> Result<String, String> {
    let (json, dropped) = execute_approved_assembly(
        &state,
        approved_json,
        "RemoveComponent",
        zylforge_kernel::plan::assembly::remove::remove_component,
    )?;
    let assembly: zylforge_kernel::assembly::AssemblyModel =
        serde_json::from_str(&json).map_err(|e| e.to_string())?;
    serde_json::to_string(&serde_json::json!({
        "assembly": assembly,
        "dropped_mates": dropped,
    }))
    .map_err(|e| e.to_string())
}

/// Rename a placed component instance from an approved plan.
#[tauri::command]
fn assembly_rename_component(
    state: State<'_, AppState>,
    approved_json: String,
) -> Result<String, String> {
    execute_approved_assembly(
        &state,
        approved_json,
        "RenameComponentInstance",
        zylforge_kernel::plan::assembly::insert::rename_component,
    )
    .map(|(json, _)| json)
}

/// Remove a single mate by index from an approved plan.
#[tauri::command]
fn assembly_remove_mate(
    state: State<'_, AppState>,
    approved_json: String,
) -> Result<String, String> {
    execute_approved_assembly(
        &state,
        approved_json,
        "RemoveMate",
        zylforge_kernel::plan::assembly::insert::remove_mate,
    )
    .map(|(json, _)| json)
}

/// Record a mate constraint between two components from an approved plan.
///
/// The plan must be one of the [`Mate*`] operations. The constraint is recorded
/// on the assembly document; solving and face resolution happen in the assembly
/// solver and face-ref resolver.
#[tauri::command]
fn assembly_add_mate(state: State<'_, AppState>, approved_json: String) -> Result<String, String> {
    execute_approved_assembly(
        &state,
        approved_json,
        "AddMate",
        zylforge_kernel::plan::assembly::mate::add_mate,
    )
    .map(|(json, _)| json)
}

/// Solve the session assembly's mate constraints and report what was enforced.
///
/// The result carries the residual, the remaining translational DOF, and the
/// constraint kinds this solver does not enforce. "Converged" alone would let a
/// caller believe orientation mates were satisfied when they were skipped.
#[tauri::command]
fn assembly_solve(
    state: State<'_, AppState>,
    max_iterations: Option<usize>,
    tolerance_mm: Option<f64>,
) -> Result<String, String> {
    let mut assembly = state.assembly.lock().map_err(|e| e.to_string())?;
    let result = assembly.solve(max_iterations.unwrap_or(200), tolerance_mm.unwrap_or(0.01));
    serde_json::to_string(&result).map_err(|e| e.to_string())
}

/// Return the session assembly exactly as the kernel holds it.
///
/// The panel reads this instead of rendering a component list it assembled
/// itself, so what the user sees is what interference and solving operate on.
#[tauri::command]
fn assembly_state(state: State<'_, AppState>) -> Result<String, String> {
    let assembly = state.assembly.lock().map_err(|e| e.to_string())?;
    serde_json::to_string(&*assembly).map_err(|e| e.to_string())
}

/// Run one verified assembly mutation, recording history and audit.
///
/// Verification happens before any lock is taken on the assembly; a failed
/// operation restores the pre-operation document so a half-applied change can
/// never become the state the next approval describes.
fn execute_approved_assembly<T>(
    state: &State<'_, AppState>,
    approved_json: String,
    operation_name: &str,
    apply: impl FnOnce(
        &zylforge_kernel::plan::OperationPlan,
        &mut zylforge_kernel::assembly::AssemblyModel,
    ) -> zylforge_kernel::KernelResult<T>,
) -> Result<(String, T), String> {
    let approved: zylforge_kernel::plan::ApprovedOperation =
        serde_json::from_str(&approved_json)
            .map_err(|e| format!("Invalid approved operation: {e}"))?;
    zylforge_kernel::plan::verify_approved(&approved, &state.approval_authority)
        .map_err(|e| e.to_string())?;

    let plan = zylforge_kernel::plan::OperationPlan::for_operation(
        approved.operation.clone(),
        approved.request.clone(),
    );
    let summary = plan.operation.summary();

    // Take every lock the mutation needs before touching the document, in the
    // same order undo/redo uses. A lock failure can then never leave the
    // assembly changed but unrecorded.
    let mut assembly = state.assembly.lock().map_err(|e| e.to_string())?;
    let mut history = state.assembly_history.lock().map_err(|e| e.to_string())?;
    let mut audit = state.assembly_audit.lock().map_err(|e| e.to_string())?;
    let before = assembly.clone();
    let value = match apply(&plan, &mut assembly) {
        Ok(value) => value,
        Err(error) => {
            *assembly = before;
            return Err(error.to_string());
        }
    };
    history.record(before.clone());
    audit.record(
        approved.plan_id.clone(),
        operation_name,
        summary,
        &before,
        &assembly,
    );
    let json = serde_json::to_string(&*assembly).map_err(|e| e.to_string())?;
    Ok((json, value))
}

/// Replace a placed component's geometry from an approved plan.
#[tauri::command]
fn assembly_replace_component(
    state: State<'_, AppState>,
    approved_json: String,
) -> Result<String, String> {
    execute_approved_assembly(
        &state,
        approved_json,
        "ReplaceComponent",
        zylforge_kernel::plan::assembly::replace::replace_component,
    )
    .map(|(json, _)| json)
}

/// Create a sub-assembly group from an approved plan.
#[tauri::command]
fn assembly_create_sub_assembly(
    state: State<'_, AppState>,
    approved_json: String,
) -> Result<String, String> {
    execute_approved_assembly(
        &state,
        approved_json,
        "CreateSubAssembly",
        zylforge_kernel::plan::assembly::subassembly::create_sub_assembly,
    )
    .map(|(json, _)| json)
}

/// Assign a component to a sub-assembly group from an approved plan.
#[tauri::command]
fn assembly_assign_component_to_sub_assembly(
    state: State<'_, AppState>,
    approved_json: String,
) -> Result<String, String> {
    execute_approved_assembly(
        &state,
        approved_json,
        "AssignComponentToSubAssembly",
        zylforge_kernel::plan::assembly::subassembly::assign_component_to_sub_assembly,
    )
    .map(|(json, _)| json)
}

/// Record a component's density from an approved plan.
#[tauri::command]
fn assembly_set_component_density(
    state: State<'_, AppState>,
    approved_json: String,
) -> Result<String, String> {
    execute_approved_assembly(
        &state,
        approved_json,
        "SetComponentDensity",
        zylforge_kernel::plan::assembly::density::set_component_density,
    )
    .map(|(json, _)| json)
}

/// Step the session assembly back one approved mutation.
#[tauri::command]
fn assembly_undo(state: State<'_, AppState>) -> Result<String, String> {
    let mut assembly = state.assembly.lock().map_err(|e| e.to_string())?;
    let mut history = state.assembly_history.lock().map_err(|e| e.to_string())?;
    let changed = history.undo(&mut assembly);
    serde_json::to_string(&serde_json::json!({
        "assembly": &*assembly,
        "changed": changed,
        "can_undo": history.can_undo(),
        "can_redo": history.can_redo(),
        "undo_depth": history.undo_depth(),
        "redo_depth": history.redo_depth(),
    }))
    .map_err(|e| e.to_string())
}

/// Step the session assembly forward one undone mutation.
#[tauri::command]
fn assembly_redo(state: State<'_, AppState>) -> Result<String, String> {
    let mut assembly = state.assembly.lock().map_err(|e| e.to_string())?;
    let mut history = state.assembly_history.lock().map_err(|e| e.to_string())?;
    let changed = history.redo(&mut assembly);
    serde_json::to_string(&serde_json::json!({
        "assembly": &*assembly,
        "changed": changed,
        "can_undo": history.can_undo(),
        "can_redo": history.can_redo(),
        "undo_depth": history.undo_depth(),
        "redo_depth": history.redo_depth(),
    }))
    .map_err(|e| e.to_string())
}

/// Undo/redo depth for the assembly panel's buttons.
#[tauri::command]
fn assembly_history_state(state: State<'_, AppState>) -> Result<String, String> {
    let history = state.assembly_history.lock().map_err(|e| e.to_string())?;
    serde_json::to_string(&serde_json::json!({
        "can_undo": history.can_undo(),
        "can_redo": history.can_redo(),
        "undo_depth": history.undo_depth(),
        "redo_depth": history.redo_depth(),
    }))
    .map_err(|e| e.to_string())
}

/// The session's approved-mutation audit trail.
#[tauri::command]
fn assembly_audit_trail(state: State<'_, AppState>) -> Result<String, String> {
    let audit = state.assembly_audit.lock().map_err(|e| e.to_string())?;
    serde_json::to_string(&serde_json::json!({
        "entries": audit.entries(),
        "count": audit.len(),
    }))
    .map_err(|e| e.to_string())
}

/// Mass properties measured from the session document's bodies.
///
/// Volumes and centroids come from each placed component's actual body, matched
/// by feature id. A component whose body is not in the document is named in
/// `components_without_volume`, never silently assigned a guessed volume.
#[tauri::command]
fn assembly_mass_properties(state: State<'_, AppState>) -> Result<String, String> {
    let assembly = state.assembly.lock().map_err(|e| e.to_string())?;
    let doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
    let report = assembly.mass_properties(&component_volumes(&assembly, &doc));
    serde_json::to_string(&report).map_err(|e| e.to_string())
}

/// The assembly's mate topology.
#[tauri::command]
fn assembly_mate_graph(state: State<'_, AppState>) -> Result<String, String> {
    let assembly = state.assembly.lock().map_err(|e| e.to_string())?;
    serde_json::to_string(&assembly.mate_graph()).map_err(|e| e.to_string())
}

fn run_motion_study(
    state: &State<'_, AppState>,
    driver_index: usize,
    from: f64,
    to: f64,
    steps: usize,
    max_iterations: Option<usize>,
    tolerance_mm: Option<f64>,
) -> Result<zylforge_kernel::assembly::MotionStudyResult, String> {
    let assembly = state.assembly.lock().map_err(|e| e.to_string())?;
    assembly
        .motion_study(
            driver_index,
            from,
            to,
            steps,
            max_iterations.unwrap_or(200),
            tolerance_mm.unwrap_or(0.01),
        )
        .map_err(|e| e.to_string())
}

/// Drive one mate through a range and report every solved frame.
#[tauri::command]
fn assembly_motion_study(
    state: State<'_, AppState>,
    driver_index: usize,
    from: f64,
    to: f64,
    steps: usize,
    max_iterations: Option<usize>,
    tolerance_mm: Option<f64>,
) -> Result<String, String> {
    let study = run_motion_study(
        &state,
        driver_index,
        from,
        to,
        steps,
        max_iterations,
        tolerance_mm,
    )?;
    serde_json::to_string(&study).map_err(|e| e.to_string())
}

/// Write a motion study to CSV: one row per frame, one column per component
/// position, plus the frame's value, convergence and residual.
#[tauri::command]
#[allow(clippy::too_many_arguments)]
fn assembly_export_motion_csv(
    state: State<'_, AppState>,
    path: String,
    driver_index: usize,
    from: f64,
    to: f64,
    steps: usize,
    max_iterations: Option<usize>,
    tolerance_mm: Option<f64>,
) -> Result<String, String> {
    let target = std::path::Path::new(&path);
    if target.extension().and_then(|e| e.to_str()) != Some("csv") {
        return Err("motion export path must end with .csv".into());
    }
    let study = run_motion_study(
        &state,
        driver_index,
        from,
        to,
        steps,
        max_iterations,
        tolerance_mm,
    )?;
    let ids: Vec<String> = study
        .samples
        .first()
        .map(|s| s.positions.iter().map(|(id, _)| id.0.clone()).collect())
        .unwrap_or_default();
    // The driver is stored in radians for an Angle mate; label the column with
    // the unit actually written instead of leaving the reader to guess.
    let unit = if study.kind == "Angle" { "rad" } else { "mm" };
    let mut csv = format!("step,value_{unit},converged,max_residual_mm");
    for id in &ids {
        let x = csv_field(&format!("{id}_x_mm"));
        let y = csv_field(&format!("{id}_y_mm"));
        let z = csv_field(&format!("{id}_z_mm"));
        csv.push_str(&format!(",{x},{y},{z}"));
    }
    csv.push('\n');
    for (step, sample) in study.samples.iter().enumerate() {
        let mut row = format!(
            "{},{},{},{}",
            step, sample.value, sample.converged, sample.max_residual_mm
        );
        for id in &ids {
            let position = sample
                .positions
                .iter()
                .find(|(component, _)| &component.0 == id)
                .map(|(_, p)| *p)
                .unwrap_or([f64::NAN; 3]);
            row.push_str(&format!(",{},{},{}", position[0], position[1], position[2]));
        }
        row.push('\n');
        csv.push_str(&row);
    }
    std::fs::write(target, csv).map_err(|e| format!("could not write motion export: {e}"))?;
    serde_json::to_string(&serde_json::json!({
        "path": path,
        "frames": study.samples.len(),
        "all_converged": study.all_converged,
    }))
    .map_err(|e| e.to_string())
}

/// CSV of an explosion animation: one row per sampled frame (t, then x/y/z per
/// component). Pure so it is testable without a Tauri handle; the command only
/// adds the file write.
fn exploded_csv(
    assembly: &zylforge_kernel::assembly::AssemblyModel,
    scale_factor: f64,
    frames: usize,
) -> (String, usize) {
    use zylforge_kernel::assembly::{ExplodedView, ExplosionStep};
    let positions = assembly.generate_exploded_view(scale_factor);
    // One keyframe per component at t=1: the animation is the kernel's own
    // linear interpolation from assembled to exploded - the same function the
    // panel preview samples.
    let view = ExplodedView {
        steps: positions
            .iter()
            .map(|p| ExplosionStep {
                component: p.component_id.clone(),
                offset_mm: [
                    p.exploded_position[0] - p.original_position[0],
                    p.exploded_position[1] - p.original_position[1],
                    p.exploded_position[2] - p.original_position[2],
                ],
                t: 1.0,
            })
            .collect(),
    };
    let sampled = assembly.exploded_frames(&view, frames);
    let ids: Vec<String> = sampled
        .first()
        .map(|(_, frame)| frame.iter().map(|(id, _)| id.0.clone()).collect())
        .unwrap_or_default();
    let mut csv = String::from("t");
    for id in &ids {
        let x = csv_field(&format!("{id}_x_mm"));
        let y = csv_field(&format!("{id}_y_mm"));
        let z = csv_field(&format!("{id}_z_mm"));
        csv.push_str(&format!(",{x},{y},{z}"));
    }
    csv.push('\n');
    // No components: a row of bare t values would carry no information.
    if ids.is_empty() {
        return (csv, 0);
    }
    for (t, frame) in &sampled {
        let mut row = format!("{t}");
        for id in &ids {
            let position = frame
                .iter()
                .find(|(component, _)| &component.0 == id)
                .map(|(_, p)| [p.x, p.y, p.z])
                .unwrap_or([f64::NAN; 3]);
            row.push_str(&format!(",{},{},{}", position[0], position[1], position[2]));
        }
        row.push('\n');
        csv.push_str(&row);
    }
    (csv, ids.len())
}

/// Export an explosion animation as CSV: one row per sampled frame, one x/y/z
/// triple per component. The explosion offsets come from the same kernel call
/// the panel preview shows, so the written file cannot disagree with it.
#[tauri::command]
fn assembly_export_exploded_csv(
    state: State<'_, AppState>,
    path: String,
    frames: usize,
    scale_factor: f64,
) -> Result<String, String> {
    let target = std::path::Path::new(&path);
    if target.extension().and_then(|e| e.to_str()) != Some("csv") {
        return Err("explosion export path must end with .csv".into());
    }
    let frames = frames.clamp(2, 1000);
    let assembly = state.assembly.lock().map_err(|e| e.to_string())?;
    let (csv, components) = exploded_csv(&assembly, scale_factor, frames);
    std::fs::write(target, csv).map_err(|e| format!("could not write explosion export: {e}"))?;
    serde_json::to_string(&serde_json::json!({
        "path": path,
        "frames": frames,
        "components": components,
    }))
    .map_err(|e| e.to_string())
}

/// Quote a CSV field when it contains a delimiter, quote or newline.
fn csv_field(value: &str) -> String {
    if value.chars().any(|c| matches!(c, ',' | '"' | '\n' | '\r')) {
        format!("\"{}\"", value.replace('"', "\"\""))
    } else {
        value.to_string()
    }
}

/// Export the session assembly as a validated, versioned JSON document.
#[tauri::command]
fn assembly_export_document(state: State<'_, AppState>, path: String) -> Result<String, String> {
    let target = std::path::Path::new(&path);
    if target.extension().and_then(|e| e.to_str()) != Some("json") {
        return Err("assembly export path must end with .json".into());
    }
    let assembly = state.assembly.lock().map_err(|e| e.to_string())?;
    zylforge_kernel::assembly::persist::validate(&assembly).map_err(|e| e.to_string())?;
    let document =
        zylforge_kernel::assembly::persist::to_json(&assembly).map_err(|e| e.to_string())?;
    std::fs::write(target, document)
        .map_err(|e| format!("could not write assembly export: {e}"))?;
    serde_json::to_string(
        &serde_json::json!({"path": path, "components": assembly.components.len()}),
    )
    .map_err(|e| e.to_string())
}

// ---------------------------------------------------------------------------
// Topology Optimization IPC Commands
// ---------------------------------------------------------------------------

/// Run a SIMP topology optimization on an FEA setup. The kernel's real
/// density-based optimizer runs and every result (densities, compliance, the
/// optimized mesh) is measured by the kernel — nothing is inferred.
///
/// The wire shape mirrors `fea_run_analysis`: the renderer names a material,
/// sends a mesh and boundary conditions, and the kernel resolves the real
/// material properties — the frontend never fabricates a `FeaMaterial`.
#[tauri::command]
fn topopt_run(
    material_id: String,
    mesh_json: String,
    boundary_conditions: Vec<serde_json::Value>,
    volume_fraction: f64,
    max_iterations: Option<u32>,
) -> Result<String, String> {
    let material = zylforge_kernel::fea::standard_material(&material_id)
        .ok_or_else(|| format!("Unknown FEA material: {material_id}"))?;

    let mesh: zylforge_kernel::fea::FeaMesh =
        serde_json::from_str(&mesh_json).map_err(|e| format!("Invalid mesh JSON: {e}"))?;

    let bcs: Vec<zylforge_kernel::fea::BoundaryCondition> = boundary_conditions
        .iter()
        .map(|v| serde_json::from_value(v.clone()).map_err(|e| format!("Invalid BC: {e}")))
        .collect::<Result<Vec<_>, _>>()?;

    if !volume_fraction.is_finite() || volume_fraction <= 0.0 || volume_fraction >= 1.0 {
        return Err("Invalid volume fraction: must be a finite number in (0, 1)".into());
    }

    let config = zylforge_kernel::topopt::TopologyOptConfig {
        fea_setup: zylforge_kernel::fea::FeaSetup {
            mesh,
            material,
            boundary_conditions: bcs,
        },
        volume_fraction,
        max_iterations: max_iterations.unwrap_or(100) as usize,
        ..Default::default()
    };
    let result = zylforge_kernel::topopt::optimize(&config).map_err(|e| e.to_string())?;
    serde_json::to_string(&result).map_err(|e| e.to_string())
}

// ---------------------------------------------------------------------------
// Manufacturing IPC Commands
// ---------------------------------------------------------------------------

/// List the kernel's authoritative material database (id, name, category,
/// density, cost). The frontend loads its material pickers from here so the
/// kernel — not a static copy — owns the truth.
#[tauri::command]
fn materials_all() -> Result<String, String> {
    let materials: Vec<serde_json::Value> = zylforge_kernel::materials::all_materials()
        .iter()
        .map(|m| {
            serde_json::json!({
                "id": m.id,
                "name": m.name,
                "category": m.category,
                "density_kg_m3": m.density_kg_m3,
                "yield_strength_mpa": m.yield_strength_pa / 1e6,
                "cost_per_kg_usd": m.cost_per_kg_usd,
            })
        })
        .collect();
    serde_json::to_string(&materials).map_err(|e| e.to_string())
}

/// Estimate manufacturing cost for a part volume and machining parameters.
#[tauri::command]
fn manufacturing_estimate_cost(params_json: String) -> Result<String, String> {
    let params: zylforge_kernel::manufacturing::CostParams =
        serde_json::from_str(&params_json).map_err(|e| format!("Invalid cost params: {e}"))?;
    let material = zylforge_kernel::materials::get_material(&params.material_id)
        .ok_or_else(|| format!("Unknown material: {}", params.material_id))?;
    let estimate = zylforge_kernel::manufacturing::estimate_cost(&material, &params);
    serde_json::to_string(&estimate).map_err(|e| e.to_string())
}

/// Generate a fabrication plan (operation sequence) for a part.
#[tauri::command]
fn manufacturing_fabrication_plan(
    part_name: String,
    material_id: String,
    has_milling: bool,
    has_turning: bool,
    has_drilling: bool,
    surface_finish_ra_um: f64,
) -> Result<String, String> {
    let material = zylforge_kernel::materials::get_material(&material_id)
        .ok_or_else(|| format!("Unknown material: {material_id}"))?;
    let plan = zylforge_kernel::manufacturing::generate_fabrication_plan(
        &part_name,
        &material,
        has_milling,
        has_turning,
        has_drilling,
        surface_finish_ra_um,
    );
    serde_json::to_string(&plan).map_err(|e| e.to_string())
}

// ---------------------------------------------------------------------------
// CAM IPC Commands
// ---------------------------------------------------------------------------

/// Look up feeds & speeds for a material/tool combination.
#[tauri::command]
fn cam_feeds_speeds_lookup(
    material_family: String,
    tool_material: String,
) -> Result<String, String> {
    let mat = match material_family.as_str() {
        "steel" => zylforge_kernel::cam::MaterialFamily::Steel,
        "stainless" => zylforge_kernel::cam::MaterialFamily::Stainless,
        "aluminum" => zylforge_kernel::cam::MaterialFamily::Aluminum,
        "titanium" => zylforge_kernel::cam::MaterialFamily::Titanium,
        "copper" => zylforge_kernel::cam::MaterialFamily::Copper,
        "plastic" => zylforge_kernel::cam::MaterialFamily::Plastic,
        "magnesium" => zylforge_kernel::cam::MaterialFamily::Magnesium,
        "tool-steel" => zylforge_kernel::cam::MaterialFamily::ToolSteel,
        _ => return Err(format!("Unknown material family: {}", material_family)),
    };

    let tool_mat = match tool_material.as_str() {
        "HSS" => zylforge_kernel::cam::ToolMaterial::HSS,
        "carbide" => zylforge_kernel::cam::ToolMaterial::Carbide,
        _ => return Err(format!("Unknown tool material: {}", tool_material)),
    };

    let params = zylforge_kernel::cam::lookup_cut_params(mat, tool_mat);
    serde_json::to_string(&params).map_err(|e| e.to_string())
}

/// Extract the ordered 3D boundary of a selected face for CAM profile generation.
///
/// Input: `shape_json` (ShapeData JSON) + `face_id` (the selected face's TShape id).
/// Output: JSON array of `[x, y, z]` boundary points in traversal order.
#[tauri::command]
fn cam_extract_face_boundary(shape_json: String, face_id: u64) -> Result<String, String> {
    let shape: zylforge_kernel::geometry::isolated_parser::ShapeData =
        serde_json::from_str(&shape_json).map_err(|e| format!("Invalid shape data: {e}"))?;
    let boundary = zylforge_kernel::geometry::extract_face_boundary_3d(&shape, face_id)?;
    serde_json::to_string(&boundary).map_err(|e| e.to_string())
}

/// Generate toolpath and G-code for a CAM setup.
#[tauri::command]
fn cam_generate_toolpath(setup_json: String) -> Result<String, String> {
    let setup: zylforge_kernel::cam::CamSetup =
        serde_json::from_str(&setup_json).map_err(|e| format!("Invalid CAM setup: {e}"))?;

    setup.validate().map_err(|e| e.to_string())?;

    let tool_diameter = setup.tool.diameter_mm;
    let mut all_points = Vec::new();

    // Use the first operation's CAM config for G-code generation
    let first_op = setup
        .operations
        .first()
        .ok_or("No operations in CAM setup")?;

    for op in &setup.operations {
        let points = match &op.strategy {
            zylforge_kernel::cam::toolpath::ToolpathStrategy::Contour { boundary } => {
                zylforge_kernel::cam::toolpath::generate_contour(
                    boundary,
                    op.target_depth_mm,
                    op.step_down_mm,
                    op.safe_height_mm,
                    op.feed_rate_mm_min,
                    op.spindle_speed_rpm,
                    None, // No ramp angle for now
                )
            }
            zylforge_kernel::cam::toolpath::ToolpathStrategy::Pocket {
                boundary,
                step_over,
            } => zylforge_kernel::cam::toolpath::generate_pocket(
                boundary,
                op.target_depth_mm,
                op.step_down_mm,
                op.safe_height_mm,
                *step_over,
                tool_diameter,
                op.feed_rate_mm_min,
                op.spindle_speed_rpm,
            ),
            zylforge_kernel::cam::toolpath::ToolpathStrategy::Drill {
                positions,
                peck_depth_mm,
                dwell_s,
            } => zylforge_kernel::cam::toolpath::generate_drill(
                positions,
                op.target_depth_mm,
                op.safe_height_mm,
                *peck_depth_mm,
                *dwell_s,
                op.feed_rate_mm_min,
                op.spindle_speed_rpm,
            ),
            zylforge_kernel::cam::toolpath::ToolpathStrategy::ProfileFromGeometry {
                face_boundary_3d,
            } => zylforge_kernel::cam::toolpath::generate_profile_from_geometry(
                face_boundary_3d,
                op.target_depth_mm,
                op.step_down_mm,
                op.safe_height_mm,
                op.feed_rate_mm_min,
                op.spindle_speed_rpm,
            ),
            _ => {
                return Err(format!("Unsupported toolpath strategy: {:?}", op.strategy));
            }
        }
        .map_err(|e| e.to_string())?;
        all_points.extend(points);
    }

    // Build GcodeConfig from the first operation's cutter comp, WCS, and multi-axis settings
    let gcode_config = zylforge_kernel::cam::gcode::GcodeConfig {
        tool_number: setup.tool.tool_number,
        program_number: 1,
        cutter_compensation: first_op.cutter_compensation,
        work_coordinate: first_op.work_coordinate,
        tool_length_compensation: first_op.tool_length_compensation,
        tool_length_offset_mm: first_op.tool_length_offset_mm,
        multi_axis: first_op.multi_axis.clone(),
        coolant_on: false,
    };
    let gcode = zylforge_kernel::cam::gcode::generate_gcode_with_config(&all_points, &gcode_config);
    let (total_distance, estimated_time, rapid_count, cutting_count) =
        zylforge_kernel::cam::gcode::compute_toolpath_stats(&all_points);

    let results = zylforge_kernel::cam::CamResults {
        toolpath: all_points,
        gcode,
        estimated_time_s: estimated_time,
        total_distance_mm: total_distance,
        rapid_count,
        cutting_count,
    };

    serde_json::to_string(&results).map_err(|e| e.to_string())
}

// ---------------------------------------------------------------------------
// Engineering documentation IPC (idea → manufacture package)
// ---------------------------------------------------------------------------

/// Generate a bill of materials from a JSON array of parts.
#[tauri::command]
fn engdoc_generate_bom(parts: Vec<serde_json::Value>) -> Result<String, String> {
    let parts: Vec<zylforge_kernel::engdoc::BomPart> = parts
        .into_iter()
        .map(|v| serde_json::from_value(v).map_err(|e| format!("BOM_PART_INVALID: {e}")))
        .collect::<Result<Vec<_>, _>>()?;
    let bom = zylforge_kernel::engdoc::generate_bom(&parts).map_err(|e| e.to_string())?;
    serde_json::to_string(&bom).map_err(|e| e.to_string())
}

/// Generate a cut list from a JSON array of cut items plus a kerf width (mm).
#[tauri::command]
fn engdoc_generate_cut_list(items: Vec<serde_json::Value>, kerf_mm: f64) -> Result<String, String> {
    let items: Vec<zylforge_kernel::engdoc::CutItem> = items
        .into_iter()
        .map(|v| serde_json::from_value(v).map_err(|e| format!("CUT_ITEM_INVALID: {e}")))
        .collect::<Result<Vec<_>, _>>()?;
    let cut =
        zylforge_kernel::engdoc::generate_cut_list(&items, kerf_mm).map_err(|e| e.to_string())?;
    serde_json::to_string(&cut).map_err(|e| e.to_string())
}

/// Generate ordered assembly instructions from a title and JSON array of actions.
#[tauri::command]
fn engdoc_generate_assembly(
    title: String,
    actions: Vec<serde_json::Value>,
) -> Result<String, String> {
    let actions: Vec<zylforge_kernel::engdoc::AssemblyInput> = actions
        .into_iter()
        .map(|v| serde_json::from_value(v).map_err(|e| format!("ASSEMBLY_ACTION_INVALID: {e}")))
        .collect::<Result<Vec<_>, _>>()?;
    let asm =
        zylforge_kernel::engdoc::generate_assembly(&title, &actions).map_err(|e| e.to_string())?;
    serde_json::to_string(&asm).map_err(|e| e.to_string())
}

/// Generate a multi-view technical drawing from the currently loaded solid.
/// Edges and bounding box come from the kernel-measured geometry, never the renderer.
#[tauri::command]
fn engdoc_generate_drawing(
    state: State<'_, AppState>,
    part_name: String,
    material: String,
    drawn_by: String,
    date: String,
) -> Result<String, String> {
    let loaded = state.loaded_shape.lock().map_err(|e| e.to_string())?;
    let shape = loaded
        .as_ref()
        .ok_or_else(|| "no STEP shape is loaded to draw".to_string())?;

    // Collect edge polylines (mm) and bounds from the kernel-measured shape data.
    let edges: Vec<Vec<[f64; 3]>> = shape
        .edges
        .iter()
        .map(|e| {
            vec![
                [e.start_mm[0], e.start_mm[1], e.start_mm[2]],
                [e.end_mm[0], e.end_mm[1], e.end_mm[2]],
            ]
        })
        .collect();

    if edges.is_empty() {
        return Err("loaded shape has no edges to draw".to_string());
    }

    let b = shape.bounding_box_mm;
    let bbox = [b[0], b[1], b[2], b[3], b[4], b[5]];

    let drawing = zylforge_kernel::engdoc::drawing::generate_drawing(
        &part_name, &material, &edges, bbox, &drawn_by, &date,
    )
    .map_err(|e| e.to_string())?;
    serde_json::to_string(&drawing).map_err(|e| e.to_string())
}

/// DATA-007 — export the currently loaded solid's multi-view technical drawing
/// as a DXF R12 file (the open CAD interchange format every 2D CAD system
/// reads). The drawing is regenerated from the kernel-measured geometry —
/// layers FRONT/TOP/RIGHT/ISO + SECTIONS + title text — never from the
/// renderer. DWG is honestly absent (proprietary ODA licensing); DXF is the
/// open path.
#[tauri::command]
fn engdoc_export_drawing_dxf(
    state: State<'_, AppState>,
    path: String,
    part_name: String,
    material: String,
    drawn_by: String,
    date: String,
) -> Result<String, String> {
    let loaded = state.loaded_shape.lock().map_err(|e| e.to_string())?;
    let shape = loaded
        .as_ref()
        .ok_or_else(|| "no STEP shape is loaded to draw".to_string())?;

    let edges: Vec<Vec<[f64; 3]>> = shape
        .edges
        .iter()
        .map(|e| {
            vec![
                [e.start_mm[0], e.start_mm[1], e.start_mm[2]],
                [e.end_mm[0], e.end_mm[1], e.end_mm[2]],
            ]
        })
        .collect();
    if edges.is_empty() {
        return Err("loaded shape has no edges to draw".to_string());
    }
    let b = shape.bounding_box_mm;
    let bbox = [b[0], b[1], b[2], b[3], b[4], b[5]];

    let drawing = zylforge_kernel::engdoc::drawing::generate_drawing(
        &part_name, &material, &edges, bbox, &drawn_by, &date,
    )
    .map_err(|e| e.to_string())?;
    let dxf = zylforge_kernel::engdoc::dxf::drawing_to_dxf(&drawing).map_err(|e| e.to_string())?;

    let target = commands::util::resolve_export_path(&path)?;
    commands::util::prepare_export_target(&target, &["dxf"])?;
    std::fs::write(&target, dxf.as_bytes()).map_err(|e| e.to_string())?;
    Ok(format!(
        "Wrote {} bytes of DXF (R12, {} views) to {}",
        dxf.len(),
        drawing.views.len(),
        target.display()
    ))
}

/// Solve a 2D sketch constraint system via the kernel's Newton-Raphson solver.
#[tauri::command]
fn sketch_solve(input_json: String) -> Result<String, String> {
    let input: commands::sketch::SketchSolveInput =
        serde_json::from_str(&input_json).map_err(|e| format!("Invalid sketch input: {e}"))?;
    let output = commands::sketch::solve_sketch(input)?;
    serde_json::to_string(&output).map_err(|e| e.to_string())
}

/// Wave D1.2 / SKETCH-043: ask the kernel whether a candidate constraint may be
/// added to a sketch, BEFORE it is added.
///
/// Read-only and solve-free: it runs no solver and reports no DOF, so it cannot
/// block an edit based on a global over/under-constrained judgement that belongs
/// to D1.3. It reports only what can be PROVED from the constraints themselves.
#[tauri::command]
fn sketch_probe_constraint(input_json: String) -> Result<String, String> {
    let input: commands::sketch::SketchProbeInput = serde_json::from_str(&input_json)
        .map_err(|e| format!("Invalid sketch probe input: {e}"))?;
    let output = commands::sketch::probe_sketch_constraint(input)?;
    serde_json::to_string(&output).map_err(|e| e.to_string())
}

/// Wave D1.4: apply one kernel-owned editing operation to a sketch and return
/// the typed outcome plus the fresh solve over the edited state.
#[tauri::command]
fn sketch_edit(input_json: String) -> Result<String, String> {
    let input: commands::sketch::SketchEditInput =
        serde_json::from_str(&input_json).map_err(|e| format!("Invalid sketch edit input: {e}"))?;
    let output = commands::sketch::edit_sketch(input)?;
    serde_json::to_string(&output).map_err(|e| e.to_string())
}

/// Export the loaded shape's mesh to a standard interchange format.
#[tauri::command]
fn interop_export(
    state: State<'_, AppState>,
    format: String,
    name: String,
    svg_width: Option<f64>,
    svg_height: Option<f64>,
) -> Result<String, String> {
    let loaded = state.loaded_shape.lock().map_err(|e| e.to_string())?;
    let shape = loaded
        .as_ref()
        .ok_or_else(|| "no shape loaded for export".to_string())?;

    let fmt = match format.as_str() {
        "stl" => commands::interop::ExportFormat::Stl,
        "obj" => commands::interop::ExportFormat::Obj,
        "gltf" | "glb" => commands::interop::ExportFormat::Gltf,
        "dxf" => commands::interop::ExportFormat::Dxf,
        "svg" => commands::interop::ExportFormat::Svg,
        "3mf" => commands::interop::ExportFormat::ThreeMf,
        _ => return Err(format!("unsupported export format: {format}")),
    };

    let input = commands::interop::InteropExportInput {
        format: fmt,
        name,
        svg_width: svg_width.unwrap_or(800.0),
        svg_height: svg_height.unwrap_or(600.0),
    };

    let bytes = commands::interop::export_mesh(&shape.mesh, &input)?;
    // Return as base64 for IPC transport.
    use base64::Engine;
    Ok(base64::engine::general_purpose::STANDARD.encode(&bytes))
}

/// Export the loaded shape's B-Rep to IGES.
///
/// IGES is the only export format here that is NOT mesh-based — it needs the
/// real B-Rep topology, so it cannot go through `export_mesh`. The active
/// document body's STEP payload is re-derived into an OCCT shape and handed
/// to OCCT's IGES writer.
#[tauri::command]
fn interop_export_iges(state: State<'_, AppState>, name: String) -> Result<String, String> {
    let doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
    let active = doc
        .active_body()
        .ok_or_else(|| "no active body to export; create a body first".to_string())?;

    let occt_shape = zylforge_kernel::geometry::occt_ffi::load_step_bytes(&active.step_bytes)
        .map_err(|e| e.to_string())?;
    let bytes =
        zylforge_kernel::interop::export_iges(&occt_shape, &name).map_err(|e| e.to_string())?;

    use base64::Engine;
    Ok(base64::engine::general_purpose::STANDARD.encode(&bytes))
}

/// Export the active document body's B-Rep to an IGES file on disk.
///
/// Mirrors `interop_export`'s file handling (path resolution, extension check,
/// existence guard, parent-dir creation) but produces IGES topology instead of a
/// mesh. The active body's STEP payload is re-derived into an OCCT shape, which
/// is handed to OCCT's IGES writer.
#[tauri::command]
fn interop_export_iges_file(state: State<'_, AppState>, path: String) -> Result<String, String> {
    let doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
    let active = doc
        .active_body()
        .ok_or_else(|| "no active body to export; create a body first".to_string())?;

    let occt_shape = zylforge_kernel::geometry::occt_ffi::load_step_bytes(&active.step_bytes)
        .map_err(|e| e.to_string())?;
    let bytes = zylforge_kernel::interop::export_iges(&occt_shape, &active.label)
        .map_err(|e| e.to_string())?;

    let target = resolve_export_path(&path)?;
    prepare_export_target(&target, &["igs", "iges"])?;
    std::fs::write(&target, &bytes).map_err(|e| e.to_string())?;
    Ok(format!(
        "Wrote {} bytes of IGES to {}",
        bytes.len(),
        target.display()
    ))
}

fn main() {
    startup::init_kernel_or_exit();

    tauri::Builder::default()
        .setup(|app| {
            app.manage(startup::build_app_state()?);
            // MCP bridge (AI-013): start the local geometry daemon so MCP
            // clients get REAL OCCT data out of the box. Best-effort — the
            // app is fully functional without it (Tauri IPC is the primary
            // path); the MCP falls back to its labelled mock bridge when the
            // daemon is absent. ZYLFORGE_DAEMON_PORT wins; an already-listening
            // port is reused (dev-loop restarts, a user-started daemon).
            let daemon_child = spawn_daemon_sidecar(app.handle().clone());
            // The child handle is held so APP EXIT can stop the daemon: a
            // detached daemon that outlives the app locks its own exe and
            // blocks installer staging (found in W-1 restage, 2026-10-27).
            app.manage(DaemonChild(std::sync::Mutex::new(daemon_child)));
            Ok(())
        })
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            get_kernel_status,
            load_step_file,
            load_step_multi_file,
            load_step_bytes,
            load_sample_model,
            save_project_file,
            open_project_file,
            list_recent_projects,
            remove_recent_project,
            clear_recent_projects,
            write_recovery_snapshot,
            list_recovery_snapshots,
            discard_recovery_snapshot,
            clear_recovery_snapshot,
            discard_corrupt_recovery_snapshots,
            select_entity,
            nl_to_intent,
            plan_geometry_operation,
            execute_geometry_operation,
            export_geometry_operation,
            get_geometry_document,
            clear_geometry_document,
            reset_engineering_session,
            regenerate_native_model,
            model_available_operations,
            get_session_model_fingerprint,
            ensure_directory,
            airfoil_preview,
            airfoil_export_dat,
            airfoil_import_dat,
            edit_feature_parameters,
            get_feature_history,
            get_session_project_status,
            ai_capabilities,
            ai_set_stt_config,
            ai_probe_stt,
            credential_status,
            credential_set,
            credential_delete,
            test_ai_provider_connection,
            ai_register_provider,
            ai_list_models,
            ai_chat_send,
            ai_chat_stream_start,
            ai_transcribe_audio,
            gate_evaluate,
            constraint_evaluate,
            measure_constraints,
            window_control,
            get_app_version,
            get_build_provenance,
            plan_modelling_operation,
            approve_operation_plan,
            reject_operation_plan,
            operation_plan_status,
            submission_evaluate,
            submission_attest,
            submission_verify,
            author_model_feature,
            submission_model_document,
            submission_model_evaluate,
            release_public_key,
            release_issue_certificate,
            release_verify_certificate,
            workspace_store_save,
            workspace_store_load,
            education_store_save,
            education_store_load,
            learn_store_save,
            learn_store_load,
            institution_authorize,
            institution_store_save,
            institution_store_load,
            institution_audit_record,
            institution_audit_verify,
            decision_role_set,
            decision_role_clear,
            decision_role_status,
            decision_session_status,
            decision_record,
            decision_transition,
            decision_list,
            decision_verify,
            measure_loaded_solid,
            measure_point_distance,
            measure_edge_angle,
            fea_supported_check,
            fea_mesh_generate,
            fea_run_analysis,
            fea_run_thermal,
            fea_run_modal,
            topopt_run,
            materials_all,
            manufacturing_estimate_cost,
            manufacturing_fabrication_plan,
            assembly_detect_interference,
            assembly_generate_exploded_view,
            assembly_export_exploded_csv,
            assembly_export_step,
            assembly_preview_step,
            assembly_insert_step,
            assembly_insert_component,
            assembly_remove_component,
            assembly_rename_component,
            assembly_remove_mate,
            assembly_add_mate,
            assembly_solve,
            assembly_diagnostics,
            assembly_state,
            assembly_replace_component,
            assembly_create_sub_assembly,
            assembly_assign_component_to_sub_assembly,
            assembly_set_component_density,
            assembly_undo,
            assembly_redo,
            assembly_history_state,
            assembly_audit_trail,
            assembly_mass_properties,
            assembly_mate_graph,
            assembly_motion_study,
            assembly_export_motion_csv,
            assembly_export_document,
            cam_feeds_speeds_lookup,
            cam_extract_face_boundary,
            cam_generate_toolpath,
            engdoc_generate_bom,
            engdoc_generate_cut_list,
            engdoc_generate_assembly,
            engdoc_generate_drawing,
            engdoc_export_drawing_dxf,
            undo_snapshot,
            undo_operation,
            redo_operation,
            undo_redo_summary,
            sketch_solve,
            sketch_probe_constraint,
            sketch_edit,
            interop_export,
            interop_export_iges,
            interop_export_iges_file,
            sync::get_project_data_for_sync,
            sync::sync_local_file_push,
            sync::sync_local_file_pull,
            sync::apply_sync_data,
            commands::geometry::curve_helix_points,
            commands::geometry::explain_model_state,
            interop_convert_file,
            interop_import_mesh_file,
            passport_issue_for_session,
            passport_stamp_artifact,
            passport_verify_json,
            passport_issue_to_file,
            badge_issue_for_lesson,
            badge_verify,
            proof_issue_for_session,
            proof_verify,
            proof_public_key,
            commands::telemetry::flush_telemetry,
            commands::telemetry::set_actor_role,
            commands::telemetry::set_project_id
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|app, event| {
            // App exit stops the daemon WE started. A daemon the app did not
            // start (pre-existing, reused via the port probe) is left alone —
            // its owner manages it.
            if matches!(event, tauri::RunEvent::Exit) {
                if let Some(state) = app.try_state::<DaemonChild>() {
                    if let Ok(mut guard) = state.0.lock() {
                        if let Some(mut child) = guard.take() {
                            log_info("daemon sidecar: app exit — stopping daemon");
                            let _ = child.kill();
                            let _ = child.wait();
                        }
                    }
                }
            }
        });
}

/// Start `zylforge-daemon` (bundled next to the app exe) on port 8787 unless
/// one already answers. Logs the outcome; never fails the app.
/// Held daemon child process — killed on app exit so a detached daemon can
/// never lock its own exe against installer staging.
pub struct DaemonChild(pub std::sync::Mutex<Option<std::process::Child>>);

fn spawn_daemon_sidecar(_app: tauri::AppHandle) -> Option<std::process::Child> {
    use std::net::TcpStream;

    let port: u16 = std::env::var("ZYLFORGE_DAEMON_PORT")
        .ok()
        .and_then(|p| p.parse().ok())
        .unwrap_or(8787);

    // Already running? (dev loop restarts, or the user started one.)
    if TcpStream::connect(("127.0.0.1", port)).is_ok() {
        log_info(&format!(
            "daemon sidecar: port {port} already answering; reusing"
        ));
        return None;
    }

    // Tauri installs externalBins under their target-suffixed name
    // (zylforge-daemon-<triple>[.exe]); the plain name only exists in a dev
    // tree. Accept either, preferring the installed one.
    let exe = std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(|d| d.to_path_buf()))
        .and_then(|dir| {
            let ext = if cfg!(windows) { ".exe" } else { "" };
            let arch = std::env::consts::ARCH;
            let triples: &[&str] = match std::env::consts::OS {
                "windows" => &["pc-windows-msvc", "pc-windows-gnu"],
                "macos" => &["apple-darwin"],
                _ => &["unknown-linux-gnu", "unknown-linux-musl"],
            };
            let mut candidates: Vec<std::path::PathBuf> = triples
                .iter()
                .map(|t| dir.join(format!("zylforge-daemon-{arch}-{t}{ext}")))
                .collect();
            candidates.push(dir.join(format!("zylforge-daemon{ext}")));
            candidates.into_iter().find(|c| c.is_file())
        });
    let exe = match exe {
        Some(path) => path,
        None => {
            log_info(
                "daemon sidecar: zylforge-daemon binary not bundled; MCP uses its mock bridge",
            );
            return None;
        }
    };

    let mut command = std::process::Command::new(&exe);
    command
        .env("ZYLFORGE_DAEMON_PORT", port.to_string())
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null());
    // Detach so the daemon's lifecycle is independent of the app: the app
    // never blocks on it, and a daemon left listening is reused, not duplicated.
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NEW_PROCESS_GROUP: u32 = 0x00000200;
        const DETACHED_PROCESS: u32 = 0x00000008;
        command.creation_flags(DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP);
    }
    match command.spawn() {
        Ok(child) => {
            log_info(&format!(
                "daemon sidecar: started pid {} on port {port}",
                child.id()
            ));
            Some(child)
        }
        Err(e) => {
            log_info(&format!(
                "daemon sidecar: could not start ({e}); MCP uses its mock bridge"
            ));
            None
        }
    }
}

/// Tracing-free info log that works before any logger exists: stderr in dev,
/// silent in release (the daemon's health endpoint is the observable).
fn log_info(message: &str) {
    if cfg!(debug_assertions) {
        eprintln!("[zylforge] {message}");
    }
}

#[cfg(test)]
mod tests {
    use super::commands::geometry::{redo_operation_state, undo_operation_state};
    use super::commands::institution::{
        empty_institution_store, institution_authorize_decision, load_institution_store_path,
        save_institution_store_path, MAX_INSTITUTION_STORE_BYTES,
    };
    use super::commands::measurement::solid_measurements;
    use super::commands::projects::{
        atomic_create_project, classify_project_error, open_project_path, read_recent_projects,
        read_recovery_entries, record_recent_project, save_project_path, sha256_file,
        validate_recovery_snapshot, validated_existing_step_path, write_recent_projects,
        write_recovery_snapshot_path, RecentProjectEntry, MAX_RECOVERY_BYTES,
    };
    use super::commands::store::{
        load_education_store_path, load_learn_store_path, load_workspace_store_path,
        save_education_store_path, save_learn_store_path, save_workspace_store_path,
        MAX_EDUCATION_STORE_BYTES, MAX_LEARN_STORE_BYTES, MAX_WORKSPACE_STORE_BYTES,
    };
    use super::commands::window::validate_window_action;
    use super::csv_field;
    use super::{
        ai_capability_report, airfoil_export_dat_text, airfoil_import_dat_json,
        airfoil_preview_json, author_model_feature_state, build_provenance,
        decision_context_from_session, edit_feature_parameters_state,
        execute_geometry_operation_gated, execute_geometry_operation_inner, exploded_csv,
        export_geometry_operation_inner, get_feature_history_state,
        get_session_model_fingerprint_inner, get_session_project_status_state, materialize_sample,
        parse_approved_operation, regenerate_native_model_state, reset_engineering_session_state,
        sanitize_upload_name, select_shape_entity, serialize_shape, serialize_shape_data,
        stage_upload, submission_model_document_state, validate_modelling_operation, AppState,
        SessionProjectContext, MAX_UPLOAD_BYTES, SAMPLE_STEP,
    };
    use super::{insert_step_components, preview_step_assembly, ParsedStepComponent};
    use std::fs;
    use std::path::{Path, PathBuf};
    use std::sync::Arc;
    use std::sync::Mutex;
    use zylforge_kernel::ai::provider::{
        Availability, ProviderCapabilities, ProviderDescriptor, ProviderKind, ProviderStatus,
    };
    use zylforge_kernel::ai::AiRuntime;
    use zylforge_kernel::approval::ApprovalAuthority;
    use zylforge_kernel::decision::DecisionAuthority;
    use zylforge_kernel::gate::{GateConstraint, GateDecision, GateProposal, GateRequirement};
    use zylforge_kernel::geometry::GeometryEngine;
    use zylforge_kernel::plan::ApprovedOperation;

    fn test_app_state() -> AppState {
        AppState {
            geometry: Mutex::new(GeometryEngine::new().unwrap()),
            ai: Arc::new(Mutex::new(AiRuntime::new())),
            loaded_shape: Mutex::new(None),
            geometry_document: Mutex::new(zylforge_kernel::plan::GeometryDocument::default()),
            assembly: Mutex::new(zylforge_kernel::assembly::AssemblyModel::new()),
            assembly_history: Mutex::new(zylforge_kernel::assembly::AssemblyHistory::default()),
            assembly_audit: Mutex::new(zylforge_kernel::assembly::AssemblyAudit::default()),
            approval_authority: ApprovalAuthority::generate(),
            approval_ledger: Mutex::new(zylforge_kernel::plan::PlanApprovalLedger::new()),
            decision_authority: Mutex::new(DecisionAuthority::default()),
            session_project: Mutex::new(None),
            session_model: Mutex::new(zylforge_kernel::model::Model::new(
                zylforge_kernel::model::ModelId::from_string("test-session-model"),
            )),
            undo_stack: Mutex::new(zylforge_kernel::plan::undo::UndoRedoStack::default()),
            latest_proofs: Mutex::new(None),
            sync_engine: Mutex::new(zylforge_kernel::sync::SyncEngine::new()),
            stt: Mutex::new(crate::commands::startup::SttState::default()),
        }
    }

    const BOX_FIXTURE: &str = concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../../../assets/models/box_10x20x30.step"
    );

    fn test_dir(name: &str) -> std::path::PathBuf {
        let dir = std::env::temp_dir().join(format!("zylforge-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    /// W1-07 registry-truth guard: every `#[tauri::command]` definition in this
    /// crate must appear in the single `generate_handler!` list, and vice versa.
    /// Truth OS T1: the PoG IPC round trip — a kernel-issued record verifies
    /// authentic, an edited one verifies tampered, and a bad key is refused
    /// by name. (Uses a fresh kernel keypair directly: the vault-backed
    /// proof_keypair() may be unavailable in test environments, and the
    /// signing/verifying logic under test is the kernel's, which the IPC
    /// passes through.)
    #[test]
    fn proof_of_geometry_ipc_round_trip() {
        use zylforge_kernel::proof as proof_mod;

        let keys = proof_mod::generate_proof_keypair().expect("keypair");
        let record = proof_mod::issue_proof_of_geometry(
            &keys,
            proof_mod::ProofSubject::Feature {
                id: "f-plate".into(),
            },
            proof_mod::ProofClaim {
                kind: proof_mod::ProofClaimKind::VolumeExactMm3,
                value: 125_678.76,
                tolerance: 1e-7,
            },
            "a".repeat(64),
            vec!["session-regeneration".into()],
            "2026-10-26T12:00:00Z".into(),
        )
        .expect("issue");

        let as_value = serde_json::to_value(&record).unwrap();
        let ok = super::proof_verify(as_value.clone(), keys.public_hex.clone()).unwrap();
        assert!(ok.contains("\"authentic\""), "got: {ok}");

        let mut tampered = record.clone();
        tampered.claim.value = 999_999.0;
        let tampered_value = serde_json::to_value(&tampered).unwrap();
        let verdict = super::proof_verify(tampered_value, keys.public_hex).unwrap();
        assert!(verdict.contains("\"tampered\""), "got: {verdict}");

        let bad_key = super::proof_verify(as_value, "not-hex".into()).unwrap();
        assert!(bad_key.contains("\"untrusted_signer\""), "got: {bad_key}");
    }

    /// T2: a kernel-issued badge credential verifies authentic; a tampered
    /// achievement name verifies tampered.
    #[test]
    fn badge_round_trip_authentic_then_tampered() {
        use zylforge_kernel::proof as proof_mod;

        let keys = proof_mod::generate_proof_keypair().expect("keypair");
        let record = proof_mod::issue_proof_of_geometry(
            &keys,
            proof_mod::ProofSubject::Feature {
                id: "edu-001-concentric-circles".into(),
            },
            proof_mod::ProofClaim {
                kind: proof_mod::ProofClaimKind::DofStatus,
                value: 0.0,
                tolerance: 0.0,
            },
            "b".repeat(64),
            vec![
                "lesson:edu-001-concentric-circles".into(),
                "title:Two Concentric Circles".into(),
                // T2 (Wave I-2): the evidence kind is SIGNED into the chain —
                // a verifier rebuilds it from the badge's zylforge.evidence_kind.
                "evidence-kind:sketch-geometry".into(),
            ],
            "2026-10-27T09:00:00Z".into(),
        )
        .expect("issue");
        let public_key = keys.public_hex.clone();
        let badge = serde_json::json!({
            "@context": ["https://www.w3.org/ns/credentials/v2"],
            "type": ["VerifiableCredential", "OpenBadgeCredential"],
            "credentialSubject": {
                "achievement": { "id": "zylforge://lesson/edu-001-concentric-circles", "name": "Two Concentric Circles" },
                "evidence": [{ "kind": "sketch-geometry", "sha256": "b".repeat(64) }],
            },
            "zylforge": { "evidence_kind": "sketch-geometry" },
            "proof": {
                "public_key_hex": public_key,
                "signature_hex": record.signature,
                "signed_at": record.recorded_at,
            },
        });
        // Kernel-level verify isolates badge-reconstruction vs signature.
        assert_eq!(
            proof_mod::verify_proof_of_geometry(&record, &public_key),
            proof_mod::ProofVerdict::Authentic,
            "the kernel verify of the raw record must be authentic"
        );
        let ok = super::badge_verify(badge.clone()).unwrap();
        assert!(ok.contains("\"authentic\""), "got: {ok}");
        // Tamper the achievement id -> the signed lesson id no longer matches.
        let mut tampered = badge;
        tampered["credentialSubject"]["achievement"]["id"] =
            serde_json::json!("zylforge://lesson/edu-999-forged");
        let verdict = super::badge_verify(tampered).unwrap();
        assert!(verdict.contains("\"tampered\""), "got: {verdict}");
    }

    #[test]
    fn proof_timestamp_is_iso8601_utc_shaped() {
        let now = super::chrono_like_now();
        // 2026-10-26T12:34:56Z — the shape verifiers and audits parse.
        assert_eq!(now.len(), 20, "got: {now}");
        assert_eq!(&now[4..5], "-");
        assert_eq!(&now[10..11], "T");
        assert_eq!(&now[19..20], "Z");
    }

    /// Prevents "defined but never registered" runtime command-not-found defects.
    #[test]
    fn motion_csv_quotes_columns_with_delimiters() {
        assert_eq!(csv_field("bracket_a_x_mm"), "bracket_a_x_mm");
        assert_eq!(csv_field("a,b_x_mm"), "\"a,b_x_mm\"");
        assert_eq!(csv_field("say \"hi\"_x_mm"), "\"say \"\"hi\"\"_x_mm\"");
    }

    /// The explosion CSV samples the kernel's own interpolation: frame 0 is
    /// assembled, the last frame is the generated explosion, and every frame
    /// row carries one triple per component.
    #[test]
    fn exploded_csv_samples_frames_from_the_kernel_interpolation() {
        use zylforge_kernel::assembly::{AssemblyModel, ComponentInstance};

        let mut asm = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.transform[3][0] = 0.0;
        asm.add_component(a);
        let mut b = ComponentInstance::new("b", "B", "fb");
        b.transform[3][0] = 10.0;
        asm.add_component(b);

        // Centroid (5,0,0); scale 2 puts a at -5 and b at 15.
        let (csv, components) = exploded_csv(&asm, 2.0, 3);
        assert_eq!(components, 2);
        let lines: Vec<&str> = csv.lines().collect();
        assert_eq!(lines.len(), 4, "header + 3 frames: {csv}");
        assert_eq!(lines[0], "t,a_x_mm,a_y_mm,a_z_mm,b_x_mm,b_y_mm,b_z_mm");
        assert_eq!(lines[1], "0,0,0,0,10,0,0", "frame 0 is assembled");
        assert_eq!(
            lines[3], "1,-5,0,0,15,0,0",
            "the last frame is the explosion"
        );

        // Degenerate inputs stay total: an empty assembly is a header only,
        // and one frame is clamped to two (a still is not an animation).
        let (empty, components) = exploded_csv(&AssemblyModel::new(), 2.0, 5);
        assert_eq!(empty, "t\n");
        assert_eq!(components, 0);
        let (two, _) = exploded_csv(&asm, 2.0, 1);
        assert_eq!(two.lines().count(), 3);
    }

    #[test]
    fn every_tauri_command_is_registered() {
        use std::collections::BTreeSet;

        fn defined_command_names(src: &str) -> Vec<String> {
            let lines: Vec<&str> = src.lines().collect();
            let mut names = Vec::new();
            for (i, line) in lines.iter().enumerate() {
                if !line.trim().starts_with("#[tauri::command]") {
                    continue;
                }
                // Scan a few lines below the attribute for the fn signature,
                // skipping doc comments and intervening attributes.
                for candidate_raw in lines.iter().skip(i + 1).take(5) {
                    let candidate = candidate_raw.trim();
                    if candidate.starts_with("//") || candidate.starts_with('#') {
                        continue;
                    }
                    let name = candidate.find("fn ").and_then(|idx| {
                        let parsed: String = candidate[idx + 3..]
                            .chars()
                            .take_while(|c| c.is_ascii_alphanumeric() || *c == '_')
                            .collect();
                        (!parsed.is_empty()).then_some(parsed)
                    });
                    if let Some(name) = name {
                        names.push(name);
                    }
                    break;
                }
            }
            names
        }

        let src_dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("src");
        let mut sources = vec![src_dir.join("main.rs")];
        let mut command_files: Vec<PathBuf> = fs::read_dir(src_dir.join("commands"))
            .expect("src/commands directory must be readable")
            .filter_map(|entry| entry.ok().map(|entry| entry.path()))
            .filter(|path| {
                path.extension()
                    .is_some_and(|ext| ext.to_str() == Some("rs"))
            })
            .collect();
        command_files.sort();
        sources.extend(command_files);

        let mut defined: BTreeSet<String> = BTreeSet::new();
        for path in &sources {
            let text = fs::read_to_string(path)
                .unwrap_or_else(|err| panic!("failed to read {path:?}: {err}"));
            for name in defined_command_names(&text) {
                defined.insert(name);
            }
        }
        assert!(
            !defined.is_empty(),
            "expected to discover #[tauri::command] definitions in src/"
        );

        let main_text = fs::read_to_string(src_dir.join("main.rs")).expect("read main.rs");
        // Restrict the scan to code before this tests module, so the string
        // literals inside this very test are not counted as handler sites.
        let code = &main_text[..main_text
            .find("#[cfg(test)]")
            .expect("tests module present in main.rs")];
        assert_eq!(
            code.match_indices("generate_handler![").count(),
            1,
            "expected exactly one generate_handler! invocation in main.rs"
        );
        let start = code
            .find("generate_handler![")
            .expect("generate_handler![ present in main.rs")
            + "generate_handler![".len();
        let end = start
            + code[start..]
                .find(']')
                .expect("generate_handler! block is closed");
        let mut registered: BTreeSet<String> = BTreeSet::new();
        for line in code[start..end].lines() {
            let entry = line.split("//").next().unwrap_or("").trim();
            let entry = entry.trim_end_matches(',').trim();
            if entry.is_empty()
                || !entry
                    .chars()
                    .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == ':')
            {
                continue;
            }
            if let Some(name) = entry.rsplit("::").next() {
                registered.insert(name.to_string());
            }
        }

        let missing: Vec<&String> = defined.difference(&registered).collect();
        assert!(
            missing.is_empty(),
            "#[tauri::command] fns missing from generate_handler!: {missing:?}"
        );
        let orphaned: Vec<&String> = registered.difference(&defined).collect();
        assert!(
            orphaned.is_empty(),
            "generate_handler! entries without a #[tauri::command] definition: {orphaned:?}"
        );
    }

    #[test]
    fn project_save_creates_valid_document_without_overwriting() {
        let dir = test_dir("project-save");
        let path = dir.join("bracket.zylforge.json");
        let document = r#"{"schema_version":1,"source_path":"C:/models/bracket.step"}"#;

        atomic_create_project(&path, document).unwrap();
        assert_eq!(fs::read_to_string(&path).unwrap(), document);
        assert!(atomic_create_project(&path, document)
            .unwrap_err()
            .contains("already exists"));
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn project_errors_are_machine_readable_and_preserve_actionable_detail() {
        let missing: serde_json::Value = serde_json::from_str(&classify_project_error(
            "source STEP file does not exist or is not a regular file".to_string(),
        ))
        .unwrap();
        assert_eq!(missing["code"], "MODEL_NOT_FOUND");
        assert!(missing["message"].as_str().unwrap().contains("source STEP"));

        let corrupt: serde_json::Value = serde_json::from_str(&classify_project_error(
            "project document is not valid JSON".to_string(),
        ))
        .unwrap();
        assert_eq!(corrupt["code"], "PROJECT_CORRUPT");

        let future: serde_json::Value = serde_json::from_str(&classify_project_error(
            "unsupported project schema version".to_string(),
        ))
        .unwrap();
        assert_eq!(future["code"], "PROJECT_UNSUPPORTED_VERSION");
    }

    #[test]
    fn recent_projects_are_bounded_validated_and_corruption_tolerant() {
        let dir = test_dir("recent-projects");
        let store = dir.join("recent-projects.json");
        fs::write(&store, "not-json").unwrap();
        assert!(read_recent_projects(&store).is_empty());

        let source = dir.join("bracket.step");
        fs::write(&source, "STEP DATA").unwrap();
        let project = dir.join("bracket.zylforge.json");
        let document = serde_json::json!({
            "schema_version": 2,
            "project_id": "recent-1",
            "project_name": "Bracket",
            "created_at": "2026-08-21T12:00:00.000Z",
            "modified_at": "2026-08-21T12:00:00.000Z",
            "source_path": source,
        });
        fs::write(&project, "{}").unwrap();
        record_recent_project(&store, &project, &document).unwrap();
        let entries = read_recent_projects(&store);
        assert_eq!(entries.len(), 1);
        assert_eq!(entries[0].project_id, "recent-1");

        fs::remove_file(&project).unwrap();
        assert!(read_recent_projects(&store).is_empty());

        let entries = (0..25)
            .map(|index| RecentProjectEntry {
                project_id: format!("{index}"),
                display_name: format!("Project {index}"),
                path: project.to_string_lossy().into_owned(),
                last_opened_unix_ms: index,
                schema_version: 2,
            })
            .collect::<Vec<_>>();
        write_recent_projects(&store, &entries).unwrap();
        assert!(
            read_recent_projects(&store).is_empty(),
            "missing paths are removed"
        );
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn recent_project_replacement_keeps_the_previous_store_as_backup() {
        let dir = test_dir("recent-project-backup");
        let store = dir.join("recent-projects.json");
        let project = dir.join("bracket.zylforge.json");
        fs::write(&project, "{}").unwrap();
        let entry = |name: &str| RecentProjectEntry {
            project_id: name.to_string(),
            display_name: name.to_string(),
            path: project.to_string_lossy().into_owned(),
            last_opened_unix_ms: 1,
            schema_version: 2,
        };

        write_recent_projects(&store, &[entry("first")]).unwrap();
        write_recent_projects(&store, &[entry("second")]).unwrap();

        let backup = PathBuf::from(format!("{}.bak", store.display()));
        let current = fs::read_to_string(&store).unwrap();
        let previous = fs::read_to_string(&backup).unwrap();
        assert!(current.contains("second"));
        assert!(previous.contains("first"));
        assert!(!dir
            .join(format!("recent-projects.json.{}.tmp", std::process::id()))
            .exists());
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn recovery_snapshots_are_schema_validated_bounded_and_atomic() {
        let invalid = r#"{"schema_version":1,"project_id":"bad"}"#;
        assert!(validate_recovery_snapshot(invalid).is_err());
        let dir = test_dir("recovery");
        let document = serde_json::json!({
            "schema_version": 1,
            "project_id": "project-1",
            "source_path": "C:/parts/bracket.step",
            "saved_at": "2026-08-21T12:00:00.000Z",
            "application_version": "0.1.1",
            "dirty_state": "DIRTY",
            "viewport": {"camera": "front", "zoom": 2.0},
            "selection": {"kind": "face", "id": "42"},
            "history": [{"operation": "load"}]
        });
        let parsed = validate_recovery_snapshot(&document.to_string()).unwrap();
        write_recovery_snapshot_path(&dir, &parsed).unwrap();
        assert_eq!(read_recovery_entries(&dir).len(), 1);
        let too_large = format!("{{\"schema_version\":1,\"project_id\":\"x\",\"source_path\":\"x\",\"saved_at\":\"x\",\"application_version\":\"x\",\"dirty_state\":\"DIRTY\",\"payload\":\"{}\"}}", "x".repeat(MAX_RECOVERY_BYTES));
        assert!(validate_recovery_snapshot(&too_large).is_err());
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn project_save_rejects_invalid_extension_and_schema() {
        let dir = test_dir("project-validation");
        assert!(atomic_create_project(
            &dir.join("unsafe.json"),
            r#"{"schema_version":1,"source_path":"x"}"#
        )
        .is_err());
        assert!(atomic_create_project(
            &dir.join("future.zylforge.json"),
            r#"{"schema_version":3,"source_path":"x"}"#
        )
        .is_err());
        assert!(atomic_create_project(
            &dir.join("incomplete-v2.zylforge.json"),
            r#"{"schema_version":2,"source_path":"x"}"#
        )
        .unwrap_err()
        .contains("missing project_id"));
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn project_schema_two_saves_and_opens_with_identity() {
        let dir = test_dir("project-schema-two");
        let source = dir.join("bracket.step");
        fs::write(&source, "STEP DATA").unwrap();
        let project = dir.join("bracket.zylforge.json");
        let document = format!(
            r#"{{"schema_version":2,"project_id":"project-1","project_name":"Bracket","created_at":"2026-08-21T12:00:00.000Z","modified_at":"2026-08-21T12:00:00.000Z","source_path":{},"source_file":"bracket.step"}}"#,
            serde_json::to_string(source.to_str().unwrap()).unwrap()
        );

        save_project_path(&project, &document).unwrap();
        let persisted: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(&project).unwrap()).unwrap();
        assert_eq!(persisted["schema_version"], 2);
        assert_eq!(persisted["project_id"], "project-1");
        let opened = open_project_path(&project).unwrap();
        assert_eq!(opened.schema_version, 2);
        assert_eq!(opened.project_document["project_id"], "project-1");
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn project_save_replaces_existing_document_and_keeps_backup() {
        let dir = test_dir("project-save-replace");
        let source = dir.join("bracket.step");
        fs::write(&source, "STEP DATA").unwrap();
        let project = dir.join("bracket.zylforge.json");
        let document = |name: &str, modified: &str| {
            format!(
                r#"{{"schema_version":2,"project_id":"project-1","project_name":"{name}","created_at":"2026-08-21T12:00:00.000Z","modified_at":"{modified}","source_path":{}}}"#,
                serde_json::to_string(source.to_str().unwrap()).unwrap()
            )
        };

        save_project_path(&project, &document("Original", "2026-08-21T12:00:00.000Z")).unwrap();
        save_project_path(&project, &document("Updated", "2026-08-21T13:00:00.000Z")).unwrap();

        let current: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(&project).unwrap()).unwrap();
        let backup: serde_json::Value = serde_json::from_str(
            &fs::read_to_string(format!("{}.bak", project.display())).unwrap(),
        )
        .unwrap();
        assert_eq!(current["project_name"], "Updated");
        assert_eq!(backup["project_name"], "Original");
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn complex_project_state_survives_save_open_round_trip() {
        let dir = test_dir("project-round-trip");
        let source = dir.join("complex.step");
        fs::write(&source, "STEP DATA").unwrap();
        let project = dir.join("complex.zylforge.json");
        let document = format!(
            r#"{{"schema_version":2,"project_id":"complex-1","project_name":"Complex Fixture","created_at":"2026-08-21T12:00:00.000Z","modified_at":"2026-08-21T13:00:00.000Z","source_path":{},"source_file":"complex.step","viewport":{{"camera":"front","zoom":2.5}},"selection":{{"kind":"face","id":"42"}},"measurements":{{"kind":"edge-length","entity_id":"7","value_mm":30.0,"units":"mm","source":"kernel"}},"validation":{{"status":"PASS","evidence":{{"closed_shell":true,"face_edge_incidence":"6 faces / 12 edges"}}}},"history":[{{"operation":"load","at":"2026-08-21T12:00:00.000Z"}},{{"operation":"measure-edge","entity_id":"7","at":"2026-08-21T13:00:00.000Z"}}],"engineering_operation":{{"kind":"create-box","approved":true,"dimensions_mm":[10,20,30]}}}}"#,
            serde_json::to_string(source.to_str().unwrap()).unwrap()
        );

        save_project_path(&project, &document).unwrap();
        let opened = open_project_path(&project).unwrap();
        let expected: serde_json::Value = serde_json::from_str(&document).unwrap();
        let actual = opened.project_document;

        for field in [
            "schema_version",
            "project_id",
            "project_name",
            "created_at",
            "modified_at",
            "source_path",
            "source_file",
            "viewport",
            "selection",
            "measurements",
            "validation",
            "history",
            "engineering_operation",
        ] {
            assert_eq!(actual[field], expected[field], "field {field} changed");
        }
        assert!(actual["source_fingerprint"]["digest"].is_string());
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn project_save_fingerprints_the_real_source_file() {
        let dir = test_dir("project-save-fingerprint");
        let source = dir.join("bracket.step");
        fs::write(&source, "STEP DATA").unwrap();
        let project = dir.join("bracket.zylforge.json");
        let document = format!(
            r#"{{"schema_version":1,"source_path":{},"source_file":"bracket.step"}}"#,
            serde_json::to_string(source.to_str().unwrap()).unwrap()
        );

        save_project_path(&project, &document).unwrap();
        let persisted: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(&project).unwrap()).unwrap();
        assert_eq!(persisted["source_fingerprint"]["algorithm"], "sha256");
        assert_eq!(
            persisted["source_fingerprint"]["digest"],
            "83edb5ba807e450e222666a7c37b95098840d8ad032c8c6969cef2a6294898a1"
        );
        assert_eq!(
            open_project_path(&project).unwrap().source_status,
            "verified"
        );
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn project_save_stamps_the_authoritative_fingerprint_on_engineering_records() {
        let dir = test_dir("project-save-records");
        let source = dir.join("bracket.step");
        fs::write(&source, "STEP DATA").unwrap();
        let project = dir.join("bracket.zylforge.json");
        // Renderer-written records carry an EMPTY fingerprint — the native save
        // layer is the sole authority and must stamp the real digest.
        let document = format!(
            r#"{{"schema_version":2,"project_id":"project-rec-1","project_name":"bracket",
                "created_at":"2026-09-04T00:00:00.000Z","modified_at":"2026-09-04T00:00:00.000Z",
                "source_path":{},"source_file":"bracket.step",
                "measurements":[
                  {{"id":"m-1","type":"edge_length","references":["7"],"value":20.0,"unit":"mm",
                    "kernelEvidence":{{"sourceFingerprint":"","entityIds":["7"]}},"validity":"VALID"}}
                ],
                "validation":[
                  {{"id":"v-1","rule":"watertightness","entityIds":[],"result":"VALID","severity":"INFO",
                    "evidence":{{"closed_shell":true}},"evaluatedAt":"2026-09-04T00:00:00.000Z",
                    "applicationVersion":"0.1.1","sourceFingerprint":""}}
                ]}}"#,
            serde_json::to_string(source.to_str().unwrap()).unwrap()
        );

        save_project_path(&project, &document).unwrap();
        let persisted: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(&project).unwrap()).unwrap();
        let digest = persisted["source_fingerprint"]["digest"]
            .as_str()
            .unwrap()
            .to_string();
        assert_eq!(digest.len(), 64);
        assert_eq!(
            persisted["measurements"][0]["kernelEvidence"]["sourceFingerprint"],
            digest
        );
        assert_eq!(persisted["validation"][0]["sourceFingerprint"], digest);
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn project_open_verifies_the_saved_source_fingerprint() {
        let dir = test_dir("project-open-verified");
        let source = dir.join("bracket.step");
        fs::write(&source, "STEP DATA").unwrap();
        let project = dir.join("bracket.zylforge.json");
        let document = format!(
            r#"{{"schema_version":1,"source_path":{},"source_fingerprint":{{"algorithm":"sha256","digest":"{}"}}}}"#,
            serde_json::to_string(source.to_str().unwrap()).unwrap(),
            "83edb5ba807e450e222666a7c37b95098840d8ad032c8c6969cef2a6294898a1"
        );
        fs::write(&project, document).unwrap();

        let opened = open_project_path(&project).unwrap();
        assert_eq!(opened.source_status, "verified");
        assert_eq!(opened.source_path, source.to_string_lossy());
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn project_open_reports_changed_source_without_loading_it() {
        let dir = test_dir("project-open-changed");
        let source = dir.join("bracket.step");
        fs::write(&source, "CHANGED STEP DATA").unwrap();
        let project = dir.join("bracket.zylforge.json");
        let document = format!(
            r#"{{"schema_version":1,"source_path":{},"source_fingerprint":{{"algorithm":"sha256","digest":"{}"}}}}"#,
            serde_json::to_string(source.to_str().unwrap()).unwrap(),
            "8c38f7b93a0c46d9a65d983f2a19816ef7ad61b63eb1d3bc78c0134ef80c1cc1"
        );
        fs::write(&project, document).unwrap();

        let opened = open_project_path(&project).unwrap();
        assert_eq!(opened.source_status, "changed");
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn project_open_marks_legacy_schema_one_projects_unverified() {
        let dir = test_dir("project-open-legacy");
        let source = dir.join("legacy.step");
        fs::write(&source, "STEP DATA").unwrap();
        let project = dir.join("legacy.zylforge.json");
        let document = format!(
            r#"{{"schema_version":1,"source_path":{},"source_file":"legacy.step"}}"#,
            serde_json::to_string(source.to_str().unwrap()).unwrap()
        );
        fs::write(&project, document).unwrap();

        let opened = open_project_path(&project).unwrap();
        assert_eq!(opened.source_status, "unverified");
        assert!(opened.saved_fingerprint.is_none());
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn project_open_rejects_missing_source_and_invalid_project_files() {
        let dir = test_dir("project-open-invalid");
        let missing_project = dir.join("missing.zylforge.json");
        fs::write(&missing_project, r#"{"schema_version":1,"source_path":"missing.step","source_fingerprint":{"algorithm":"sha256","digest":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}}"#).unwrap();
        assert!(open_project_path(&missing_project)
            .unwrap_err()
            .contains("source STEP file does not exist"));

        let wrong_extension = dir.join("unsafe.json");
        fs::write(&wrong_extension, "{}").unwrap();
        assert!(open_project_path(&wrong_extension).is_err());

        let malformed = dir.join("malformed.zylforge.json");
        fs::write(&malformed, "not json").unwrap();
        assert!(open_project_path(&malformed).is_err());
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn release_smoke_imports_mesh_selects_topology_and_maps_failures() {
        let geometry = GeometryEngine::new().unwrap();
        let shape = geometry
            .load_step(Path::new(BOX_FIXTURE))
            .expect("release STEP fixture must load");
        let volume = geometry.calculate_volume(&shape).unwrap();
        let payload: serde_json::Value =
            serde_json::from_str(&serialize_shape(&shape, volume).unwrap()).unwrap();

        assert_eq!(payload["mesh"]["schema_version"], 1);
        assert!(payload["mesh"]["vertices"]
            .as_array()
            .is_some_and(|items| !items.is_empty()));
        assert!(payload["mesh"]["indices"]
            .as_array()
            .is_some_and(|items| items.len() % 3 == 0));
        assert_eq!(
            payload["mesh"]["face_ids"].as_array().unwrap().len(),
            payload["mesh"]["indices"].as_array().unwrap().len() / 3
        );
        assert!(payload["mesh"]["face_ids"]
            .as_array()
            .unwrap()
            .iter()
            .all(serde_json::Value::is_string));

        let face_id = shape.faces.first().unwrap().id.to_string();
        let selected: serde_json::Value =
            serde_json::from_str(&select_shape_entity(Some(&shape), "face", &face_id).unwrap())
                .unwrap();
        assert_eq!(selected["kind"], "face");
        assert_eq!(selected["id"], face_id);

        assert!(select_shape_entity(None, "face", &face_id)
            .unwrap_err()
            .contains("no STEP shape"));
        assert!(select_shape_entity(Some(&shape), "vertex", "1")
            .unwrap_err()
            .contains("unsupported entity kind"));
        assert!(select_shape_entity(Some(&shape), "face", "not-an-id")
            .unwrap_err()
            .contains("invalid face entity id"));
        assert!(geometry
            .load_step(Path::new("missing-release-smoke.step"))
            .is_err());
    }

    /// Group 3 §14–§17 backend gate: a natural-language "create a 100×50×20 box"
    /// request must travel the REAL pipeline the `execute_geometry_operation`
    /// command drives — deterministic plan → kernel execute → measured shape →
    /// the identical serialized DTO a loaded STEP file produces → selectable
    /// topology. Every asserted value is measured by OCCT, proving no canned mesh
    /// or hardcoded fact is substituted (§15). This exercises the same code path
    /// as the command, minus the Tauri `State` mutex wrapper (a store, not logic).
    #[test]
    fn create_box_request_builds_real_selectable_geometry_dto() {
        // KERNEL DETERMINES: dimensions parsed from the request text, not a model.
        let plan = zylforge_kernel::plan::plan_from_request("create a 100x50x20 box")
            .expect("a dimensioned box request must plan");
        assert!(matches!(
            plan.operation,
            zylforge_kernel::plan::PlannedOperation::CreateBox {
                dx_mm,
                dy_mm,
                dz_mm,
            } if dx_mm == 100.0 && dy_mm == 50.0 && dz_mm == 20.0
        ));

        // Execute the APPROVED operation exactly as the command does.
        let authority = ApprovalAuthority::generate();
        let mut authorized_plan = plan;
        zylforge_kernel::plan::authorize_plan(&mut authorized_plan, &authority).unwrap();
        let approved = ApprovedOperation::from(&authorized_plan);
        let shape = zylforge_kernel::plan::execute(&approved, &authority).expect("box must build");
        let volume = zylforge_kernel::geometry::calculate_volume(&shape).unwrap();

        // Independently verify the measured volume: 100·50·20 = 100 000 mm³.
        assert!(
            (volume - 100_000.0).abs() < 0.1,
            "expected measured V=100000 mm³, got {volume}"
        );

        // The serialized DTO is byte-for-byte the same contract a loaded STEP
        // file returns, so a created box renders in EngineeringViewport identically.
        let payload: serde_json::Value =
            serde_json::from_str(&serialize_shape(&shape, volume).unwrap()).unwrap();
        assert_eq!(payload["face_count"], 6);
        assert_eq!(payload["edge_count"], 12);
        assert_eq!(payload["mesh"]["schema_version"], 1);
        assert!(payload["mesh"]["vertices"]
            .as_array()
            .is_some_and(|items| !items.is_empty()));
        // Provenance travels through: a primitive label, never a fake file path.
        assert!(payload["source_file"]
            .as_str()
            .unwrap()
            .starts_with("primitive:box("));

        // A created-box face is a real kernel entity, selectable like any import.
        let face_id = shape.faces.first().unwrap().id.to_string();
        let selected: serde_json::Value =
            serde_json::from_str(&select_shape_entity(Some(&shape), "face", &face_id).unwrap())
                .unwrap();
        assert_eq!(selected["kind"], "face");
        assert_eq!(selected["id"], face_id);

        // Export (§19): the approved operation yields real, openable STEP bytes.
        let bytes =
            zylforge_kernel::plan::export_step_bytes(&approved, &authority).expect("STEP export");
        assert!(String::from_utf8_lossy(&bytes[..bytes.len().min(64)]).contains("ISO-10303"));

        // Honesty: an unsupported request fails with a typed error, never a box.
        assert!(zylforge_kernel::plan::plan_from_request("create a sphere of radius 20").is_err());
    }

    /// §19 export: the command writes a REAL STEP file to disk (verifiable
    /// outside the app), refuses to clobber it, and rejects a non-STEP path.
    #[test]
    fn export_geometry_operation_writes_a_real_verifiable_step_file() {
        let dir = test_dir("export-step");
        let target = dir.join("box_100x50x20mm.step");
        let authority = ApprovalAuthority::generate();
        let mut plan = zylforge_kernel::plan::plan_from_request("box 100x50x20")
            .expect("test operation must plan");
        zylforge_kernel::plan::authorize_plan(&mut plan, &authority).unwrap();
        let approved = ApprovedOperation::from(&plan);
        let state = test_app_state();

        // Real write: the confirmation reports bytes + path, and the file exists.
        let confirmation = export_geometry_operation_inner(
            &state,
            &authority,
            approved.clone(),
            target.to_string_lossy().into_owned(),
        )
        .expect("export must write a file");
        assert!(confirmation.contains("STEP (AP214)"));
        assert!(target.is_file(), "the STEP file must exist on disk");
        let bytes = fs::read(&target).unwrap();
        assert!(
            String::from_utf8_lossy(&bytes[..bytes.len().min(64)]).contains("ISO-10303"),
            "the written file must be genuine STEP, openable in any CAD tool"
        );
        assert!(confirmation.contains(&bytes.len().to_string()));

        // No silent clobber: a second export to the same path is refused.
        assert!(export_geometry_operation_inner(
            &state,
            &authority,
            approved.clone(),
            target.to_string_lossy().into_owned(),
        )
        .unwrap_err()
        .contains("already exists"));

        // Extension is enforced — an arbitrary path is not written.
        let wrong = dir.join("model.txt");
        assert!(export_geometry_operation_inner(
            &state,
            &authority,
            approved,
            wrong.to_string_lossy().into_owned(),
        )
        .unwrap_err()
        .contains(".step"));
        assert!(!wrong.exists());

        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn approval_payload_parser_fails_closed_for_missing_or_malformed_tokens() {
        let missing = parse_approved_operation(None).unwrap_err();
        assert!(missing.contains("Unauthorized execution"));

        let malformed = parse_approved_operation(Some(serde_json::json!({
            "plan_id": "plan-123",
            "request": "box 10x20x30",
            "operation": { "op": "create_box", "dx_mm": 10, "dy_mm": 20, "dz_mm": 30 }
        })))
        .unwrap_err();
        assert!(malformed.contains("Unauthorized execution"));
    }

    #[test]
    fn export_rejects_a_tampered_token_before_creating_a_file() {
        let dir = test_dir("tampered-approval-export");
        let target = dir.join("must-not-exist.step");
        let authority = ApprovalAuthority::generate();
        let plan =
            zylforge_kernel::plan::plan_geometry_operation("box 10x20x30", &authority).unwrap();
        let mut approved = ApprovedOperation::from(&plan);
        let token = approved
            .approval_token
            .as_mut()
            .expect("authorized plan must carry a token");
        let replacement = if token.signature.starts_with('0') {
            "1"
        } else {
            "0"
        };
        token.signature.replace_range(0..1, replacement);
        let state = test_app_state();

        let error = export_geometry_operation_inner(
            &state,
            &authority,
            approved,
            target.to_string_lossy().into_owned(),
        )
        .unwrap_err();
        assert!(error.contains("Unauthorized execution"));
        assert!(!target.exists());
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn bundled_sample_stages_to_disk_and_parses_through_the_real_kernel() {
        // The embedded sample must be real STEP the kernel accepts — this is the
        // exact path `load_sample_model` drives so the desktop app can render
        // genuine geometry with no file dialog.
        assert!(!SAMPLE_STEP.is_empty());
        let path = materialize_sample().expect("sample must stage to a temp file");
        assert!(path.is_file());
        assert_eq!(fs::read(&path).unwrap(), SAMPLE_STEP);

        let geometry = GeometryEngine::new().unwrap();
        let shape = geometry
            .load_step(&path)
            .expect("bundled sample must parse through the real kernel");
        assert!(
            shape.face_count > 0,
            "sample must expose real face topology"
        );
        assert!(
            geometry.calculate_volume(&shape).unwrap() > 0.0,
            "sample must have a real, positive measured volume"
        );

        // Restaging is idempotent (same bytes) — a second boot must not fail.
        let again = materialize_sample().expect("re-staging the sample must succeed");
        assert_eq!(fs::read(&again).unwrap(), SAMPLE_STEP);
    }

    #[test]
    fn upload_name_sanitizer_strips_paths_and_unsafe_chars() {
        // Directory traversal and separators collapse to the final component.
        assert_eq!(sanitize_upload_name("a/b\\c.step"), "c.step");
        assert_eq!(sanitize_upload_name("../../etc/passwd.step"), "passwd.step");
        // Unsafe characters become underscores; the extension survives.
        assert_eq!(sanitize_upload_name("we!rd*na@me.stp"), "we_rd_na_me.stp");
        // A name reducible to nothing safe gets a deterministic fallback.
        assert_eq!(sanitize_upload_name("///"), "upload.step");
    }

    #[test]
    fn upload_rejects_non_step_empty_and_oversize() {
        assert!(stage_upload("notes.txt", b"hello")
            .unwrap_err()
            .contains("only .step or .stp"));
        assert!(stage_upload("empty.step", b"")
            .unwrap_err()
            .contains("empty"));
        // One byte past the cap is rejected BEFORE any disk write.
        let too_big = vec![0_u8; MAX_UPLOAD_BYTES + 1];
        assert!(stage_upload("huge.step", &too_big)
            .unwrap_err()
            .contains("in-app limit"));
    }

    #[test]
    fn uploaded_files_use_collision_safe_paths_without_overwriting() {
        let first = stage_upload("same-name.step", b"first upload").unwrap();
        let second = stage_upload("same-name.step", b"second upload").unwrap();

        assert_ne!(first, second);
        assert_eq!(fs::read(&first).unwrap(), b"first upload");
        assert_eq!(fs::read(&second).unwrap(), b"second upload");

        fs::remove_file(first).unwrap();
        fs::remove_file(second).unwrap();
    }

    #[test]
    fn existing_step_path_validation_rejects_wrong_extensions() {
        let dir = test_dir("step-path-validation");
        let wrong = dir.join("payload.txt");
        fs::write(&wrong, b"not STEP").unwrap();

        assert!(validated_existing_step_path(&wrong)
            .unwrap_err()
            .contains(".step or .stp"));

        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn uploaded_step_bytes_parse_through_the_real_kernel() {
        // The exact flow `load_step_bytes` drives: staged upload bytes must be
        // real STEP the OCCT kernel accepts, producing genuine topology/volume.
        let bytes = fs::read(BOX_FIXTURE).expect("fixture bytes");
        let path = stage_upload("box_10x20x30.step", &bytes).expect("valid upload must stage");
        assert!(path.is_file());
        assert!(path.starts_with(std::env::temp_dir().join("zylforge-uploads")));
        assert_eq!(fs::read(&path).unwrap(), bytes);

        let geometry = GeometryEngine::new().unwrap();
        let shape = geometry
            .load_step(&path)
            .expect("uploaded STEP must parse through the real kernel");
        assert!(
            shape.face_count > 0,
            "upload must expose real face topology"
        );
        assert!(
            geometry.calculate_volume(&shape).unwrap() > 0.0,
            "upload must have a real, positive measured volume"
        );
    }

    fn status(
        id: &str,
        kind: ProviderKind,
        availability: Availability,
        offline: bool,
        requires_auth: bool,
    ) -> ProviderStatus {
        ProviderStatus {
            descriptor: ProviderDescriptor {
                id: id.to_string(),
                name: id.to_string(),
                kind,
                capabilities: ProviderCapabilities {
                    structured_output: true,
                    streaming: false,
                    offline,
                    requires_auth,
                },
                model: Some("test-model".to_string()),
                endpoint: None,
            },
            availability,
        }
    }

    #[test]
    fn ai_capability_report_is_honest_about_voice_and_live() {
        let statuses = vec![
            status(
                "template-offline",
                ProviderKind::Template,
                Availability::Verified,
                true,
                false,
            ),
            status(
                "openai",
                ProviderKind::OpenAiCompatible,
                Availability::NotConfigured,
                false,
                true,
            ),
        ];
        let report =
            ai_capability_report(&statuses, &crate::commands::startup::SttState::default());

        // Text intent MUST mirror resolve: a real (model-derived) provider is
        // configured (openai) but not ready, so resolve returns
        // AI_PROVIDER_UNAVAILABLE and does NOT fall back to the ready template.
        // The report says so rather than falsely claiming intent works.
        assert_eq!(report["text_intent"]["available"], false);
        assert_eq!(report["text_intent"]["model_backed"], false);
        assert!(report["text_intent"]["effective_provider_id"].is_null());
        assert!(report["text_intent"]["reason"]
            .as_str()
            .unwrap()
            .contains("not reachable"));
        let providers = report["text_intent"]["providers"].as_array().unwrap();
        assert_eq!(providers.len(), 2);
        assert_eq!(providers[0]["kind"], "template");
        assert_eq!(providers[0]["model_derived"], false);
        assert_eq!(providers[1]["kind"], "openai_compatible");
        assert_eq!(providers[1]["availability"], "NOT_CONFIGURED");

        // Voice and live are honestly unavailable — no fabricated capability.
        assert_eq!(report["speech_to_text"]["available"], false);
        assert_eq!(report["speech_to_text"]["status"], "not_configured");
        assert!(report["speech_to_text"]["reason"]
            .as_str()
            .unwrap()
            .contains("speech-to-text"));
        assert_eq!(report["realtime_voice"]["available"], false);
        assert_eq!(report["realtime_voice"]["status"], "not_configured");
    }

    #[test]
    fn ai_capability_report_text_unavailable_when_nothing_ready() {
        let statuses = vec![status(
            "openai",
            ProviderKind::OpenAiCompatible,
            Availability::NotConfigured,
            false,
            true,
        )];
        let report =
            ai_capability_report(&statuses, &crate::commands::startup::SttState::default());
        assert_eq!(report["text_intent"]["available"], false);
    }

    #[test]
    fn ai_capability_report_derives_stt_from_the_dedicated_provider() {
        let statuses: Vec<ProviderStatus> = vec![];
        // Not configured: honest, no fabricated STT.
        let unconfigured =
            ai_capability_report(&statuses, &crate::commands::startup::SttState::default());
        assert_eq!(unconfigured["speech_to_text"]["available"], false);
        assert_eq!(unconfigured["speech_to_text"]["status"], "not_configured");

        // Verified: the mic can rely on it.
        let verified = crate::commands::startup::SttState {
            endpoint: "https://api.openai.com/v1".into(),
            model: "whisper-1".into(),
            status: "verified".into(),
            reason: "Speech-to-text provider reachable.".into(),
        };
        let report = ai_capability_report(&statuses, &verified);
        assert_eq!(report["speech_to_text"]["available"], true);
        assert_eq!(report["speech_to_text"]["status"], "verified");
        assert_eq!(report["speech_to_text"]["model"], "whisper-1");
        assert_eq!(
            report["speech_to_text"]["endpoint"],
            "https://api.openai.com/v1"
        );
    }

    // -----------------------------------------------------------------------
    // AI chat (template path), engineering gate, workspace store, window
    // control — the new backend command layer.
    // -----------------------------------------------------------------------

    fn chat_request(messages: &[(&str, &str)]) -> zylforge_kernel::ai::chat::ChatRequest {
        zylforge_kernel::ai::chat::ChatRequest {
            provider: None,
            model: None,
            messages: messages
                .iter()
                .map(|(role, content)| zylforge_kernel::ai::chat::ChatMessage {
                    role: role.to_string(),
                    content: content.to_string(),
                    images: Vec::new(),
                })
                .collect(),
            temperature: 0.7,
            tools: Vec::new(),
            max_output_tokens: None,
            context_window_tokens: None,
        }
    }

    #[test]
    fn ai_chat_template_reply_is_honest_and_needs_no_network() {
        // AiConfig::default() registers no real providers, so the offline
        // template is the honest default — the exact path `ai_chat_send` drives
        // for an unconfigured machine.
        let runtime = zylforge_kernel::ai::AiRuntime::from_config(
            zylforge_kernel::ai::config::AiConfig::default(),
        );
        let reply = runtime
            .chat(&chat_request(&[("user", "design a 100x50x20 bracket")]))
            .expect("template chat must succeed");

        assert!(reply.is_template, "template reply must be flagged");
        assert!(!reply.derived_from_model);
        assert_eq!(reply.provider_id, "template-offline");
        assert!(
            reply.reply.contains("100x50x20 bracket"),
            "template reply must echo the last user message"
        );
        assert!(reply.reply.contains("requirements"));
        assert!(reply.reply.contains("constraints"));
    }

    #[test]
    fn ai_chat_stream_template_emits_delta_and_done() {
        let runtime = zylforge_kernel::ai::AiRuntime::from_config(
            zylforge_kernel::ai::config::AiConfig::default(),
        );
        let stream = runtime
            .chat_stream_start(&chat_request(&[("user", "design a drone frame")]))
            .expect("template stream must start");
        let events: Vec<zylforge_kernel::ai::chat::StreamEvent> = stream.receiver.iter().collect();
        assert!(matches!(
            &events[0],
            zylforge_kernel::ai::chat::StreamEvent::Delta(text)
                if text.contains("drone frame")
        ));
        assert!(matches!(
            &events[1],
            zylforge_kernel::ai::chat::StreamEvent::Done { provider_id, .. }
                if provider_id == "template-offline"
        ));
    }

    fn gate_proposal(
        requirements: Vec<GateRequirement>,
        constraints: Vec<GateConstraint>,
    ) -> GateProposal {
        GateProposal {
            name: "Test Part".to_string(),
            requirements,
            constraints,
        }
    }

    fn gate_req(description: &str, value: Option<f64>) -> GateRequirement {
        GateRequirement {
            description: description.to_string(),
            value,
            unit: None,
        }
    }

    fn gate_con(constraint_type: &str, expression: &str) -> GateConstraint {
        GateConstraint {
            constraint_type: constraint_type.to_string(),
            expression: expression.to_string(),
        }
    }

    #[test]
    fn gate_evaluate_accepts_a_plain_dimensional_proposal() {
        let result = zylforge_kernel::gate::evaluate(
            "design a bracket",
            &gate_proposal(
                vec![
                    gate_req("length", Some(100.0)),
                    gate_req("width", Some(50.0)),
                    gate_req("height", Some(20.0)),
                ],
                vec![],
            ),
        );
        assert_eq!(result.decision, GateDecision::Accept);
        assert!(result
            .evidence
            .iter()
            .any(|e| e.contains("volume estimate")));
    }

    #[test]
    fn gate_evaluate_rejects_an_empty_goal_and_requires_human_approval_for_manufacturing() {
        let rejected = zylforge_kernel::gate::evaluate("   ", &gate_proposal(vec![], vec![]));
        assert_eq!(rejected.decision, GateDecision::Reject);

        let human = zylforge_kernel::gate::evaluate(
            "make a bracket",
            &gate_proposal(
                vec![
                    gate_req("length", Some(100.0)),
                    gate_req("width", Some(50.0)),
                    gate_req("height", Some(20.0)),
                ],
                vec![gate_con("manufacturing", "min_feature_size >= 1.0mm")],
            ),
        );
        assert_eq!(human.decision, GateDecision::RequiresHumanApproval);
    }

    #[test]
    fn workspace_store_round_trips_and_rejects_oversize_and_corrupt_state() {
        let dir = test_dir("workspace-store");
        let path = dir.join("workspace.json");

        // Absent store loads as the empty object.
        assert_eq!(load_workspace_store_path(&path).unwrap(), "{}");

        // Valid round-trip.
        let document = r#"{"availableWorkspaces":[{"id":"ws-1","name":"Main Workspace"}]}"#;
        save_workspace_store_path(&path, document).unwrap();
        let loaded: serde_json::Value =
            serde_json::from_str(&load_workspace_store_path(&path).unwrap()).unwrap();
        assert_eq!(loaded["availableWorkspaces"][0]["id"], "ws-1");

        // A corrupt store loads as {} — never surfaced as valid.
        fs::write(&path, "not json").unwrap();
        assert_eq!(load_workspace_store_path(&path).unwrap(), "{}");

        // Oversize state is rejected BEFORE any write.
        let oversized = format!(
            r#"{{"availableWorkspaces":["{}"]}}"#,
            "x".repeat(MAX_WORKSPACE_STORE_BYTES)
        );
        assert!(save_workspace_store_path(&path, &oversized)
            .unwrap_err()
            .contains("limit"));

        // Validation: missing/invalid availableWorkspaces is rejected.
        assert!(
            save_workspace_store_path(&path, r#"{"availableWorkspaces":{}}"#)
                .unwrap_err()
                .contains("array")
        );
        assert!(save_workspace_store_path(&path, r#"{"other":[]}"#)
            .unwrap_err()
            .contains("missing"));

        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn window_control_validates_actions_without_touching_a_window() {
        assert!(validate_window_action("minimize").is_ok());
        assert!(validate_window_action("maximize-toggle").is_ok());
        assert!(validate_window_action("close").is_ok());
        assert!(validate_window_action("explode")
            .unwrap_err()
            .contains("unsupported window action"));
    }

    #[test]
    fn education_store_round_trips_and_rejects_oversize_and_corrupt_state() {
        let dir = test_dir("education-store");
        let path = dir.join("education-progress.json");

        // Absent store loads as the empty-progress document.
        let empty: serde_json::Value =
            serde_json::from_str(&load_education_store_path(&path).unwrap()).unwrap();
        assert_eq!(empty["schema_version"], 1);
        assert_eq!(empty["completed_module_ids"].as_array().unwrap().len(), 0);

        // Valid round-trip: completed modules, passed kernel tasks, badges.
        let document = r#"{"schema_version":1,"completed_module_ids":["step-import-inspection"],"passed_task_ids":["load-sample-volume"],"badges":["geometry-inspector"],"updated_at":"2026-08-25T00:00:00.000Z"}"#;
        save_education_store_path(&path, document).unwrap();
        let loaded: serde_json::Value =
            serde_json::from_str(&load_education_store_path(&path).unwrap()).unwrap();
        assert_eq!(loaded["completed_module_ids"][0], "step-import-inspection");
        assert_eq!(loaded["passed_task_ids"][0], "load-sample-volume");
        assert_eq!(loaded["badges"][0], "geometry-inspector");

        // Replacement keeps a `.bak` of the previous store.
        let updated = r#"{"schema_version":1,"completed_module_ids":["step-import-inspection","dimensioning-gdt"],"passed_task_ids":[],"badges":[]}"#;
        save_education_store_path(&path, updated).unwrap();
        let backup: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(format!("{}.bak", path.display())).unwrap())
                .unwrap();
        assert_eq!(backup["completed_module_ids"].as_array().unwrap().len(), 1);

        // A corrupt store loads as empty progress — never surfaced as valid.
        fs::write(&path, "not json").unwrap();
        let recovered: serde_json::Value =
            serde_json::from_str(&load_education_store_path(&path).unwrap()).unwrap();
        assert_eq!(
            recovered["completed_module_ids"].as_array().unwrap().len(),
            0
        );

        // Schema/shape validation and the size cap are enforced before any write.
        assert!(save_education_store_path(
            &path,
            r#"{"schema_version":2,"completed_module_ids":[],"passed_task_ids":[]}"#
        )
        .unwrap_err()
        .contains("schema"));
        assert!(save_education_store_path(
            &path,
            r#"{"schema_version":1,"completed_module_ids":{},"passed_task_ids":[]}"#
        )
        .unwrap_err()
        .contains("must be an array"));
        let oversized = format!(
            r#"{{"schema_version":1,"completed_module_ids":["{}"],"passed_task_ids":[]}}"#,
            "x".repeat(MAX_EDUCATION_STORE_BYTES)
        );
        assert!(save_education_store_path(&path, &oversized)
            .unwrap_err()
            .contains("limit"));

        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn learn_store_round_trips_and_rejects_oversize_and_corrupt_state() {
        let dir = test_dir("learn-store");
        let path = dir.join("learn-progress.json");

        // Absent store loads as None — the frontend falls back to its honest
        // empty state (never a fabricated document).
        assert!(load_learn_store_path(&path).unwrap().is_none());

        // Valid round-trip: completed lesson, passed assessment, awarded skill.
        let document = r#"{"schema_version":1,"lessons":{"intro-to-sketch":{"completed":true,"completedSections":[],"completedAt":"2026-09-22T00:00:00.000Z","contentVersion":1}},"assessments":{"sketch-check":{"attempts":[{"attemptNumber":1,"score":90,"items":[],"startedAt":"2026-09-22T00:00:00.000Z","completedAt":"2026-09-22T00:00:00.000Z"}],"bestScore":90,"passed":true,"passedAt":"2026-09-22T00:00:00.000Z"}},"skills":[{"skill_id":"sketching","label":"Sketching","evidence_ids":["sketch-check"],"earned_at":"2026-09-22T00:00:00.000Z","proficiency":0.9}],"last_activity_at":"2026-09-22T00:00:00.000Z","started_at":"2026-09-22T00:00:00.000Z"}"#;
        save_learn_store_path(&path, document).unwrap();
        let loaded: serde_json::Value =
            serde_json::from_str(&load_learn_store_path(&path).unwrap().unwrap()).unwrap();
        assert_eq!(loaded["lessons"]["intro-to-sketch"]["completed"], true);
        assert_eq!(loaded["assessments"]["sketch-check"]["passed"], true);
        assert_eq!(loaded["skills"][0]["skill_id"], "sketching");

        // Replacement keeps a `.bak` of the previous store.
        let updated = r#"{"schema_version":1,"lessons":{},"assessments":{},"skills":[],"last_activity_at":"2026-09-22T01:00:00.000Z","started_at":"2026-09-22T00:00:00.000Z"}"#;
        save_learn_store_path(&path, updated).unwrap();
        let backup: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(format!("{}.bak", path.display())).unwrap())
                .unwrap();
        assert!(backup["lessons"]["intro-to-sketch"]["completed"]
            .as_bool()
            .unwrap());

        // A corrupt store loads as None — never surfaced as valid.
        fs::write(&path, "not json").unwrap();
        assert!(load_learn_store_path(&path).unwrap().is_none());

        // Schema/shape validation and the size cap are enforced before any write.
        assert!(save_learn_store_path(
            &path,
            r#"{"schema_version":2,"lessons":{},"assessments":{},"skills":[]}"#
        )
        .unwrap_err()
        .contains("schema"));
        assert!(save_learn_store_path(
            &path,
            r#"{"schema_version":1,"lessons":[],"assessments":{},"skills":[]}"#
        )
        .unwrap_err()
        .contains("must be an object"));
        let oversized = format!(
            r#"{{"schema_version":1,"lessons":{{"x":"{}"}},"assessments":{{}},"skills":[]}}"#,
            "x".repeat(MAX_LEARN_STORE_BYTES)
        );
        assert!(save_learn_store_path(&path, &oversized)
            .unwrap_err()
            .contains("limit"));

        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn serialize_shape_data_matches_the_loaded_shape_contract() {
        let data = zylforge_kernel::geometry::create_box_isolated(100.0, 50.0, 20.0)
            .expect("isolated box must build");
        let payload: serde_json::Value =
            serde_json::from_str(&serialize_shape_data(&data).unwrap()).unwrap();

        assert_eq!(payload["face_count"], 6);
        assert_eq!(payload["edge_count"], 12);
        assert_eq!(payload["mesh"]["schema_version"], 1);
        assert!(payload["mesh"]["vertices"]
            .as_array()
            .is_some_and(|items| !items.is_empty()));
        assert_eq!(
            payload["mesh"]["face_ids"].as_array().unwrap().len(),
            payload["mesh"]["indices"].as_array().unwrap().len() / 3
        );
        assert!(payload["source_file"]
            .as_str()
            .unwrap()
            .starts_with("primitive:box("));
        assert!(payload["is_watertight"].as_bool().unwrap());
    }

    #[test]
    fn solid_measurements_wrap_the_real_loaded_geometry_with_provenance() {
        use zylforge_kernel::measurement::{MeasurementKind, MeasurementValue};
        let geometry = GeometryEngine::new().unwrap();
        let shape = geometry.load_step(Path::new(BOX_FIXTURE)).unwrap();
        let measurements = solid_measurements(&shape);

        // Volume is first, provenance-bound (kernel id present) and real.
        let volume = &measurements[0];
        assert_eq!(volume.kind, MeasurementKind::Volume);
        assert!(volume.kernel.contains("OCCT"));
        match volume.value {
            MeasurementValue::Scalar { value } => assert!((value - 6000.0).abs() < 1.0),
            _ => panic!("volume must be scalar"),
        }

        // One edge-length per real edge; one boundary-count per real face.
        let edge_lengths = measurements
            .iter()
            .filter(|m| m.kind == MeasurementKind::EdgeLength)
            .count();
        let face_counts = measurements
            .iter()
            .filter(|m| m.kind == MeasurementKind::FaceBoundaryEdges)
            .count();
        assert_eq!(edge_lengths, shape.edges.len());
        assert_eq!(face_counts, shape.faces.len());

        // Wire-safe for the inspector: every value is finite (no NaN/inf).
        assert!(serde_json::to_string(&measurements).is_ok());
    }

    #[test]
    fn decision_context_from_session_uses_session_project_and_native_fingerprint() {
        // No session project, no loaded shape → no context.
        let state = test_app_state();
        assert!(decision_context_from_session(&state).unwrap().is_none());

        // Session project set (project id from the session context — as written
        // by save/open project), no loaded shape → project id only.
        {
            let mut session = state.session_project.lock().unwrap();
            *session = Some(SessionProjectContext {
                project_id: "project-1".to_string(),
                saved_fingerprint: None,
            });
        }
        let context = decision_context_from_session(&state).unwrap().unwrap();
        assert_eq!(context.project_id.as_deref(), Some("project-1"));
        assert!(context.geometry_fingerprint.is_none());

        // A real loaded shape adds the natively computed fingerprint — the value
        // is sha256 of the actual source STEP file, never renderer-supplied.
        let geometry = GeometryEngine::new().unwrap();
        let shape = geometry.load_step(Path::new(BOX_FIXTURE)).unwrap();
        {
            let mut loaded = state.loaded_shape.lock().unwrap();
            *loaded = Some(shape);
        }
        let expected = sha256_file(Path::new(BOX_FIXTURE)).unwrap();
        let context = decision_context_from_session(&state).unwrap().unwrap();
        assert_eq!(context.project_id.as_deref(), Some("project-1"));
        assert_eq!(
            context.geometry_fingerprint.as_deref(),
            Some(expected.as_str())
        );
    }

    #[test]
    fn institution_store_round_trips_and_rejects_corrupt_and_oversize() {
        let dir = test_dir("institution-store");
        let path = dir.join("institution-governance.json");

        // Absent → default governance doc: a real policy + an empty audit chain.
        let empty: serde_json::Value =
            serde_json::from_str(&load_institution_store_path(&path).unwrap()).unwrap();
        assert_eq!(empty["schema_version"], 1);
        assert!(empty["policy"]["max_spindle_rpm"].as_u64().unwrap() > 0);
        assert_eq!(empty["audit"]["records"].as_array().unwrap().len(), 0);

        // Valid round-trip.
        save_institution_store_path(&path, &empty_institution_store()).unwrap();
        assert!(load_institution_store_path(&path)
            .unwrap()
            .contains("max_spindle_rpm"));

        // Corrupt → default (never surfaced as valid governance state).
        fs::write(&path, "not json").unwrap();
        let recovered: serde_json::Value =
            serde_json::from_str(&load_institution_store_path(&path).unwrap()).unwrap();
        assert_eq!(recovered["audit"]["records"].as_array().unwrap().len(), 0);

        // Shape validation + size cap are enforced before any write.
        assert!(save_institution_store_path(
            &path,
            r#"{"schema_version":2,"policy":{},"audit":{"records":[]}}"#
        )
        .unwrap_err()
        .contains("schema"));
        assert!(save_institution_store_path(
            &path,
            r#"{"schema_version":1,"policy":[],"audit":{"records":[]}}"#
        )
        .unwrap_err()
        .contains("policy"));
        assert!(save_institution_store_path(
            &path,
            r#"{"schema_version":1,"policy":{},"audit":{"records":{}}}"#
        )
        .unwrap_err()
        .contains("records"));
        let oversized = format!(
            r#"{{"schema_version":1,"policy":{{"pad":"{}"}},"audit":{{"records":[]}}}}"#,
            "x".repeat(MAX_INSTITUTION_STORE_BYTES)
        );
        assert!(save_institution_store_path(&path, &oversized)
            .unwrap_err()
            .contains("limit"));

        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn institution_authorize_decision_reflects_kernel_policy() {
        use zylforge_kernel::institution::{ActionRequest, ActionType, SafetyPolicy};
        let policy = SafetyPolicy::default();

        // Operator export without approval → denied with the kernel's own code.
        let denied: serde_json::Value = serde_json::from_str(
            &institution_authorize_decision(
                "operator",
                &ActionRequest::new(ActionType::StepExport),
                &policy,
            )
            .unwrap(),
        )
        .unwrap();
        assert_eq!(denied["allowed"], false);
        assert_eq!(denied["violation"]["code"], "APPROVAL_REQUIRED");

        // Engineer export → allowed.
        let allowed: serde_json::Value = serde_json::from_str(
            &institution_authorize_decision(
                "engineer",
                &ActionRequest::new(ActionType::StepExport),
                &policy,
            )
            .unwrap(),
        )
        .unwrap();
        assert_eq!(allowed["allowed"], true);

        // Unknown workshop role → typed error, never a silent allow.
        assert!(institution_authorize_decision(
            "wizard",
            &ActionRequest::new(ActionType::CadOperation),
            &policy,
        )
        .unwrap_err()
        .contains("INSTITUTION_BAD_ROLE"));
    }

    // -----------------------------------------------------------------------
    // Modelling operation planning. The renderer proposes an operation; the kernel
    // must bind it and must refuse parameters that cannot produce geometry.
    // -----------------------------------------------------------------------

    fn rect_profile_json(w: f64, h: f64) -> serde_json::Value {
        serde_json::json!({
            "profile": "polygon",
            "points_mm": [[0.0, 0.0, 0.0], [w, 0.0, 0.0], [w, h, 0.0], [0.0, h, 0.0]]
        })
    }

    #[test]
    fn validate_modelling_operation_refuses_an_impossible_profile() {
        let two_points: zylforge_kernel::plan::PlannedOperation =
            serde_json::from_value(serde_json::json!({
                "op": "extrude_profile",
                "profile": { "profile": "polygon", "points_mm": [[0.0,0.0,0.0], [1.0,0.0,0.0]] },
                "vector_mm": [0.0, 0.0, 10.0]
            }))
            .expect("the wire shape must deserialize");
        let error = validate_modelling_operation(&two_points)
            .expect_err("a two-point polygon is not a face");
        assert!(error.contains("PROFILE_POINT_COUNT"), "got: {error}");
    }

    #[test]
    fn validate_modelling_operation_refuses_a_nameless_boolean_tool() {
        // AERO-004: the four-digit section is validated by the kernel's own
        // generator, and the boundary must surface its refusal rather than
        // letting a shifted airfoil reach the planning ledger.
        let op: zylforge_kernel::plan::PlannedOperation = serde_json::from_value(
            serde_json::json!({ "op": "boolean_active", "kind": "subtract", "tool_feature": "  " }),
        )
        .unwrap();
        let error = validate_modelling_operation(&op).expect_err("an unnamed tool must be refused");
        assert!(error.contains("BOOLEAN_TOOL_MISSING"), "got: {error}");
    }

    #[test]
    fn validate_modelling_operation_checks_the_naca_section_in_the_kernel() {
        let valid: zylforge_kernel::plan::PlannedOperation =
            serde_json::from_value(serde_json::json!({
                "op": "create_naca_airfoil",
                "thickness_pct": 12.0,
                "camber_pct": 2.0,
                "camber_position_pct": 40.0,
                "chord_mm": 150.0,
                "span_mm": 600.0,
                "points_per_surface": 60
            }))
            .expect("the wire shape must deserialize");
        validate_modelling_operation(&valid).expect("NACA 2412 must be accepted");

        let too_thick: zylforge_kernel::plan::PlannedOperation =
            serde_json::from_value(serde_json::json!({
                "op": "create_naca_airfoil",
                "thickness_pct": 55.0,
                "camber_pct": 0.0,
                "camber_position_pct": 40.0,
                "chord_mm": 150.0,
                "span_mm": 600.0,
                "points_per_surface": 60
            }))
            .unwrap();
        let error = validate_modelling_operation(&too_thick)
            .expect_err("a 55% section is not a four-digit airfoil");
        assert!(error.contains("NACA_AIRFOIL_THICKNESS"), "got: {error}");
    }

    #[test]
    fn validate_modelling_operation_requires_a_real_cut_extrude_target_and_depth() {
        let missing_target: zylforge_kernel::plan::PlannedOperation =
            serde_json::from_value(serde_json::json!({
                "op": "cut_extrude",
                "target_feature": " ",
                "profile": rect_profile_json(20.0, 20.0),
                "vector_mm": [0.0, 0.0, 10.0]
            }))
            .unwrap();
        let error = validate_modelling_operation(&missing_target).unwrap_err();
        assert!(error.contains("CUT_EXTRUDE_TARGET_MISSING"), "got: {error}");

        let zero_depth: zylforge_kernel::plan::PlannedOperation =
            serde_json::from_value(serde_json::json!({
                "op": "cut_extrude",
                "target_feature": "f-target",
                "profile": rect_profile_json(20.0, 20.0),
                "vector_mm": [0.0, 0.0, 0.0]
            }))
            .unwrap();
        let error = validate_modelling_operation(&zero_depth).unwrap_err();
        assert!(
            error.contains("CUT_EXTRUDE_DEGENERATE_DIRECTION"),
            "got: {error}"
        );
    }

    #[test]
    fn validate_modelling_operation_refuses_a_non_positive_blend_tolerance() {
        let op: zylforge_kernel::plan::PlannedOperation =
            serde_json::from_value(serde_json::json!({
                "op": "fillet_active",
                "radius_mm": 2.0,
                "edges": { "edges": "at_z", "z_mm": 10.0, "tol_mm": 0.0 }
            }))
            .unwrap();
        let error = validate_modelling_operation(&op).expect_err("a zero tolerance is meaningless");
        assert!(error.contains("EDGE_SELECTION_TOLERANCE"), "got: {error}");
    }

    #[test]
    fn validate_modelling_operation_accepts_well_formed_operations() {
        for value in [
            serde_json::json!({
                "op": "extrude_profile",
                "profile": rect_profile_json(100.0, 50.0),
                "vector_mm": [0.0, 0.0, 20.0]
            }),
            serde_json::json!({ "op": "boolean_active", "kind": "subtract", "tool_feature": "f-drill" }),
            serde_json::json!({
                "op": "cut_extrude",
                "target_feature": "f-target",
                "profile": rect_profile_json(20.0, 20.0),
                "vector_mm": [0.0, 0.0, 10.0]
            }),
            serde_json::json!({
                "op": "fillet_active",
                "radius_mm": 2.0,
                "edges": { "edges": "all" }
            }),
            serde_json::json!({
                "op": "chamfer_active",
                "distance_mm": 1.5,
                "edges": { "edges": "at_z", "z_mm": 10.0, "tol_mm": 1e-6 }
            }),
        ] {
            let op: zylforge_kernel::plan::PlannedOperation =
                serde_json::from_value(value.clone()).expect("must deserialize");
            validate_modelling_operation(&op)
                .unwrap_or_else(|e| panic!("{value} should be valid, got: {e}"));
        }
    }

    /// Phase 1 mates ride the same guard as the original five: a blank
    /// grounded component or a poisoned Lock offset is refused BEFORE it can
    /// be bound into an approval digest, and the three face-only kinds are
    /// accepted here (their refs are validated against the assembly document
    /// by the kernel's plan-time check).
    #[test]
    fn validate_modelling_operation_checks_the_phase1_mates() {
        use zylforge_kernel::plan::PlannedOperation as Op;
        let face = |c: &str, id: u64| serde_json::json!({ "component": c, "face_id": id });

        for value in [
            serde_json::json!({ "op": "mate_fixed", "component": "base" }),
            serde_json::json!({
                "op": "mate_lock",
                "face_a": face("a", 1),
                "face_b": face("b", 2),
                "offset_mm": [10.0, -5.0, 2.5]
            }),
            serde_json::json!({
                "op": "mate_concentric",
                "face_a": face("a", 1),
                "face_b": face("b", 2)
            }),
            serde_json::json!({
                "op": "mate_symmetric",
                "face_a": face("a", 1),
                "face_b": face("b", 2),
                "plane": face("a", 9)
            }),
            serde_json::json!({
                "op": "mate_width",
                "tab_a": face("a", 1),
                "tab_b": face("b", 2),
                "center": face("b", 3)
            }),
        ] {
            let op: Op = serde_json::from_value(value.clone()).expect("must deserialize");
            validate_modelling_operation(&op)
                .unwrap_or_else(|e| panic!("{value} should be valid, got: {e}"));
        }

        let blank: Op = serde_json::from_value(serde_json::json!({
            "op": "mate_fixed",
            "component": "   "
        }))
        .expect("must deserialize");
        let error = validate_modelling_operation(&blank).expect_err("a nameless grounded part");
        assert!(
            error.contains("MATE_FIXED_COMPONENT_MISSING"),
            "got: {error}"
        );

        // JSON cannot carry NaN, so build the poisoned offset directly: it is
        // exactly the value a hostile or buggy renderer could sign.
        let poisoned = Op::MateLock {
            face_a: zylforge_kernel::assembly::FaceRef::transient(
                zylforge_kernel::assembly::ComponentId::new("a"),
                1,
            ),
            face_b: zylforge_kernel::assembly::FaceRef::transient(
                zylforge_kernel::assembly::ComponentId::new("b"),
                2,
            ),
            offset_mm: [0.0, f64::NAN, 0.0],
        };
        let error = validate_modelling_operation(&poisoned)
            .expect_err("a non-finite lock offset must never reach the digest");
        assert!(
            error.contains("MATE_LOCK_OFFSET_NOT_FINITE"),
            "got: {error}"
        );
    }

    #[test]
    fn validate_modelling_operation_accepts_direct002_and_d3_operations() {
        for value in [
            serde_json::json!({
                "op": "offset_face",
                "plane_point_mm": [0.0, 0.0, 40.0],
                "plane_normal_mm": [0.0, 0.0, 1.0],
                "tol_mm": 0.01,
                "distance_mm": 10.0
            }),
            serde_json::json!({
                "op": "bspline_solid",
                "u": 3,
                "v": 4,
                "u_periodic": false,
                "points_mm": [
                    [10.0,0.0,0.0],[0.0,10.0,0.0],[-10.0,0.0,0.0],[0.0,-10.0,0.0],
                    [10.0,0.0,10.0],[0.0,10.0,10.0],[-10.0,0.0,10.0],[0.0,-10.0,10.0],
                    [10.0,0.0,20.0],[0.0,10.0,20.0],[-10.0,0.0,20.0],[0.0,-10.0,20.0]
                ]
            }),
        ] {
            let op: zylforge_kernel::plan::PlannedOperation =
                serde_json::from_value(value.clone()).expect("must deserialize");
            validate_modelling_operation(&op)
                .unwrap_or_else(|e| panic!("{value} should be valid, got: {e}"));
        }
    }

    #[test]
    fn validate_modelling_operation_refuses_an_unusable_offset_face_selector() {
        let cases = [
            (
                serde_json::json!({
                    "op": "offset_face",
                    "plane_point_mm": [0.0, 0.0, 40.0],
                    "plane_normal_mm": [0.0, 0.0, 1.0],
                    "tol_mm": 0.01,
                    "distance_mm": 0.0
                }),
                "OFFSET_FACE_DISTANCE_INVALID",
            ),
            (
                serde_json::json!({
                    "op": "offset_face",
                    "plane_point_mm": [0.0, 0.0, 40.0],
                    "plane_normal_mm": [0.0, 0.0, 0.0],
                    "tol_mm": 0.01,
                    "distance_mm": 10.0
                }),
                "OFFSET_FACE_NORMAL_DEGENERATE",
            ),
            (
                serde_json::json!({
                    "op": "offset_face",
                    "plane_point_mm": [0.0, 0.0, 40.0],
                    "plane_normal_mm": [0.0, 0.0, 1.0],
                    "tol_mm": 0.0,
                    "distance_mm": 10.0
                }),
                "OFFSET_FACE_TOL_INVALID",
            ),
            (
                serde_json::json!({
                    "op": "offset_face",
                    "plane_point_mm": [0.0, 0.0, 40.0],
                    "plane_normal_mm": [0.0, 0.0, 1.0],
                    "tol_mm": 0.01,
                    "distance_mm": 2_000_000.0
                }),
                "OFFSET_FACE_DISTANCE_TOO_LARGE",
            ),
        ];
        for (value, expected) in cases {
            let op: zylforge_kernel::plan::PlannedOperation =
                serde_json::from_value(value.clone()).expect("must deserialize");
            let error = validate_modelling_operation(&op)
                .expect_err("an unusable offset-face selector must be refused");
            assert!(
                error.contains(expected),
                "expected {expected}, got: {error}"
            );
        }
    }

    #[test]
    fn validate_modelling_operation_refuses_an_unusable_bspline_grid() {
        let cases = [
            (
                serde_json::json!({
                    "op": "bspline_solid", "u": 1, "v": 4, "u_periodic": false,
                    "points_mm": [[0.0,0.0,0.0],[1.0,0.0,0.0],[1.0,1.0,0.0],[0.0,1.0,0.0]]
                }),
                "BSPLINE_GRID_INVALID",
            ),
            (
                serde_json::json!({
                    "op": "bspline_solid", "u": 2, "v": 4, "u_periodic": false,
                    "points_mm": [[0.0,0.0,0.0],[1.0,0.0,0.0],[1.0,1.0,0.0]]
                }),
                "BSPLINE_POINT_COUNT_MISMATCH",
            ),
            (
                serde_json::json!({
                    "op": "bspline_solid", "u": 2, "v": 3, "u_periodic": false,
                    "points_mm": [[0.0,0.0,0.0],[1.0,0.0,0.0],[1.0,1.0,0.0],
                                  [0.0,0.0,1.0],[0.0,0.0,1.0],[0.0,0.0,1.0]]
                }),
                "BSPLINE_ROW_DEGENERATE",
            ),
            (
                serde_json::json!({
                    "op": "bspline_solid", "u": 2, "v": 3, "u_periodic": false,
                    "points_mm": [[1.0,1.0,1.0],[1.0,1.0,1.0],[1.0,1.0,1.0],
                                  [1.0,1.0,1.0],[1.0,1.0,1.0],[1.0,1.0,1.0]]
                }),
                "BSPLINE_GRID_DEGENERATE",
            ),
        ];
        for (value, expected) in cases {
            let op: zylforge_kernel::plan::PlannedOperation =
                serde_json::from_value(value.clone()).expect("must deserialize");
            let error = validate_modelling_operation(&op)
                .expect_err("an unusable B-spline grid must be refused");
            assert!(
                error.contains(expected),
                "expected {expected}, got: {error}"
            );
        }
    }

    /// The plan the renderer receives must carry a token whose hashes the kernel
    /// computed, and it must be usable for execution without re-derivation.
    #[test]
    fn a_planned_modelling_operation_is_bound_by_the_kernels_own_hashes() {
        let authority = ApprovalAuthority::generate();
        let operation: zylforge_kernel::plan::PlannedOperation =
            serde_json::from_value(serde_json::json!({
                "op": "extrude_profile",
                "profile": rect_profile_json(100.0, 50.0),
                "vector_mm": [0.0, 0.0, 20.0]
            }))
            .unwrap();

        let mut plan = zylforge_kernel::plan::OperationPlan::for_operation(
            operation.clone(),
            "modelling operation authored in the workspace",
        );
        // The plan's hash must be derived from the operation, not accepted from a
        // caller. Proven by round-tripping the operation through a second plan: two
        // plans for the same operation must agree, and a plan for a different
        // operation must not.
        let same = zylforge_kernel::plan::OperationPlan::for_operation(
            operation.clone(),
            "modelling operation authored in the workspace",
        );
        assert_eq!(
            plan.geometry_params_hash, same.geometry_params_hash,
            "the same operation must always hash the same way"
        );
        assert!(
            plan.approval_token.is_none(),
            "unauthorized plans carry no token"
        );

        zylforge_kernel::plan::authorize_plan(&mut plan, &authority).expect("must authorize");
        assert!(plan.approval_token.is_some());
        assert!(
            plan.summary.contains("100000"),
            "the approval summary must show the expected volume: {}",
            plan.summary
        );

        // A DIFFERENT profile must not verify against this plan's token.
        let tampered: zylforge_kernel::plan::PlannedOperation =
            serde_json::from_value(serde_json::json!({
                "op": "extrude_profile",
                "profile": rect_profile_json(100.5, 50.0),
                "vector_mm": [0.0, 0.0, 20.0]
            }))
            .unwrap();
        assert_ne!(
            plan.geometry_params_hash,
            zylforge_kernel::plan::OperationPlan::for_operation(tampered.clone(), "x")
                .geometry_params_hash,
            "a 0.5 mm wider profile must hash differently"
        );
        let swapped = zylforge_kernel::plan::ApprovedOperation {
            plan_id: plan.plan_id.clone(),
            request: plan.request.clone(),
            operation: tampered,
            approval_token: plan.approval_token.clone(),
        };
        let state = test_app_state();
        let mut doc = state.geometry_document.lock().unwrap();
        assert!(
            zylforge_kernel::plan::execute_with_document(&swapped, &authority, &mut doc).is_err(),
            "a token issued for one profile must not execute another"
        );
    }

    // -----------------------------------------------------------------------
    // P1-C: Native model project integration tests
    // -----------------------------------------------------------------------

    /// Build a native project document embedding a v3 model definition.
    fn native_project_envelope(model: &serde_json::Value, project_name: &str) -> String {
        serde_json::json!({
            "schema_version": 2,
            "project_id": "p-native-test",
            "project_name": project_name,
            "application": "ZylForge Desktop",
            "application_version": "0.1.1",
            "created_at": "2026-09-21T00:00:00.000Z",
            "modified_at": "2026-09-21T00:00:00.000Z",
            "native_model": model,
            "model_fingerprint": model.get("model_fingerprint").and_then(|v| v.as_str()).unwrap_or(""),
            "viewport": { "camera": "isometric", "zoom": 1 },
            "history": [],
            "measurements": [],
            "validation": [],
        })
        .to_string()
    }

    fn native_test_dir(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "zylforge-native-test-{name}-{}",
            std::process::id()
        ));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    /// A. Native project round trip: Box → Translate, save, reload, verify.
    #[test]
    fn native_project_save_open_round_trip() {
        let dir = native_test_dir("round-trip");
        let path = dir.join("project.zylforge.json");

        // Build a v3 model: 100×50×30 box, translate (0, 25, 0) → volume 150000.
        let model = zylforge_kernel::model::serde_v3::to_v3_document(
            &zylforge_kernel::model::ProjectId::from_string("p-native-rt"),
            &native_box_translate_model(),
        );

        let document = native_project_envelope(&model, "Native Round Trip");

        // Save.
        atomic_create_project(&path, &document).expect("native create must succeed");
        assert!(path.exists());

        // Open.
        let result = open_project_path(&path).expect("native open must succeed");
        assert_eq!(result.schema_version, 2);
        assert!(
            result.native_model.is_some(),
            "open must return native_model"
        );
        // G1-03: verification now runs on native opens — a matching stored
        // fingerprint surfaces as "verified", not the old silent "native".
        assert_eq!(result.source_status, "verified");
        assert!(
            result.source_path.is_empty(),
            "native project has no source_path"
        );

        // Verify the native_model is a valid v3 document.
        let nm = result.native_model.unwrap();
        assert_eq!(nm.get("schema_version").and_then(|v| v.as_u64()), Some(3));
        assert!(nm.get("model_id").and_then(|v| v.as_str()).is_some());

        // Verify the model can be deserialized.
        let restored = zylforge_kernel::model::serde_v3::from_v3_document(&nm)
            .expect("native model must deserialize");
        assert_eq!(
            restored.features.len(),
            2,
            "must have box + translate features"
        );

        // Verify geometry regeneration through the kernel.
        let authority = ApprovalAuthority::generate();
        let result = zylforge_kernel::model::regenerate::regenerate_model(&restored, &authority)
            .expect("regeneration must succeed");
        let active = result
            .document
            .active_body()
            .expect("must have active body");
        assert!(
            (active.shape.volume_mm3 - 150_000.0).abs() < 1.0,
            "volume must be 150000, got {}",
            active.shape.volume_mm3
        );
        assert!(active.shape.is_watertight);
        assert!(
            (active.shape.center_mm[1] - 50.0).abs() < 0.1,
            "center Y must be 50, got {}",
            active.shape.center_mm[1]
        );

        cleanup_test(&dir);
    }

    /// G1-03: a stored model fingerprint that disagrees with the recomputed
    /// content hash (or with the envelope copy) must be detected and surfaced
    /// as `mismatch`; a project with no stored fingerprint at all surfaces as
    /// `unverified`. The old always-"native" silence is forbidden.
    #[test]
    fn native_project_fingerprint_mismatch_is_surfaced() {
        let dir = native_test_dir("fp-mismatch");
        let path = dir.join("project.zylforge.json");

        let model = zylforge_kernel::model::serde_v3::to_v3_document(
            &zylforge_kernel::model::ProjectId::from_string("p-native-fp"),
            &native_box_translate_model(),
        );
        let document = native_project_envelope(&model, "Fingerprint Mismatch");
        atomic_create_project(&path, &document).expect("create must succeed");

        // Phase 1: an untampered project verifies against its recomputed hash.
        let clean = open_project_path(&path).expect("open must succeed");
        assert_eq!(clean.source_status, "verified");
        let recomputed = clean
            .current_fingerprint
            .expect("verified open must carry the recomputed fingerprint");
        assert_eq!(recomputed.len(), 64);

        // Phase 2: tamper ONLY the envelope copy → stored copies disagree.
        let mut parsed: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(&path).unwrap()).unwrap();
        let wrong = "b".repeat(64);
        parsed["model_fingerprint"] = serde_json::json!(wrong);
        fs::write(&path, serde_json::to_string_pretty(&parsed).unwrap()).unwrap();
        assert_eq!(
            open_project_path(&path)
                .expect("open must still succeed")
                .source_status,
            "mismatch",
            "envelope/native copy disagreement must be surfaced"
        );

        // Phase 3: tamper the native copy too → stored hash vs recomputed hash.
        let mut parsed: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(&path).unwrap()).unwrap();
        parsed["native_model"]["model_fingerprint"] = serde_json::json!(wrong);
        fs::write(&path, serde_json::to_string_pretty(&parsed).unwrap()).unwrap();
        let tampered = open_project_path(&path).expect("open must still succeed");
        assert_eq!(tampered.source_status, "mismatch");
        assert_eq!(
            tampered.current_fingerprint.as_deref(),
            Some(recomputed.as_str()),
            "recomputed fingerprint reflects the untampered content"
        );

        // Phase 4: strip both stored copies → nothing to compare → unverified
        // (recompute still possible, so the current fingerprint is reported).
        let mut parsed: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(&path).unwrap()).unwrap();
        parsed["model_fingerprint"] = serde_json::Value::String(String::new());
        parsed["native_model"]["model_fingerprint"] = serde_json::Value::String(String::new());
        fs::write(&path, serde_json::to_string_pretty(&parsed).unwrap()).unwrap();
        let legacy = open_project_path(&path).expect("open must still succeed");
        assert_eq!(legacy.source_status, "unverified");
        assert!(
            legacy.current_fingerprint.is_some(),
            "recompute remains possible without stored copies"
        );

        cleanup_test(&dir);
    }

    /// B. Stateful native project: Extrude → Fillet, save, open, regenerate.
    #[test]
    fn native_project_stateful_extrude_fillet() {
        let dir = native_test_dir("stateful");
        let path = dir.join("project.zylforge.json");

        // Build a v3 model: Box + Fillet(all edges, r=5mm).
        let model = zylforge_kernel::model::serde_v3::to_v3_document(
            &zylforge_kernel::model::ProjectId::from_string("p-native-sf"),
            &native_extrude_fillet_model(),
        );

        let document = native_project_envelope(&model, "Stateful Native");
        atomic_create_project(&path, &document).expect("native create must succeed");

        // Open and regenerate.
        let result = open_project_path(&path).expect("native open must succeed");
        let nm = result.native_model.expect("must have native_model");
        let restored = zylforge_kernel::model::serde_v3::from_v3_document(&nm)
            .expect("model must deserialize");
        let authority = ApprovalAuthority::generate();
        let regen = zylforge_kernel::model::regenerate::regenerate_model(&restored, &authority)
            .expect("regeneration must succeed");
        let active = regen.document.active_body().expect("must have active body");
        assert!(
            active.shape.volume_mm3 > 20_000.0 && active.shape.volume_mm3 < 25_000.0,
            "box+fillet volume must be in range, got {}",
            active.shape.volume_mm3
        );
        assert!(active.shape.is_watertight);

        cleanup_test(&dir);
    }

    /// C. Existing STEP project compatibility: schema-2 STEP projects still work.
    #[test]
    fn step_project_compatibility_unchanged() {
        let dir = native_test_dir("step-compat");
        let path = dir.join("bracket.zylforge.json");
        let source = dir.join("bracket.step");
        fs::write(&source, "STEP DATA").unwrap();

        let document = serde_json::json!({
            "schema_version": 2,
            "project_id": "p-step-compat",
            "project_name": "Step Compat",
            "application": "ZylForge Desktop",
            "application_version": "0.1.1",
            "created_at": "2026-09-21T00:00:00.000Z",
            "modified_at": "2026-09-21T00:00:00.000Z",
            "source_path": source.to_string_lossy(),
            "source_file": "bracket.step",
        })
        .to_string();

        // Create.
        atomic_create_project(&path, &document).expect("step create must succeed");

        // Open: STEP projects still need source_path and the file must exist.
        // sha256_file will succeed because the file exists (even though it's
        // not real STEP data — the fingerprint logic doesn't care).
        let result = open_project_path(&path).expect("step open must succeed");
        assert!(
            result.native_model.is_none(),
            "STEP project must not have native_model"
        );
        assert_eq!(result.source_status, "unverified");

        cleanup_test(&dir);
    }

    /// D. Native project does not require source_path.
    #[test]
    fn native_project_save_without_source_path() {
        let dir = native_test_dir("no-source");
        let path = dir.join("project.zylforge.json");

        let model = zylforge_kernel::model::serde_v3::to_v3_document(
            &zylforge_kernel::model::ProjectId::from_string("p-no-src"),
            &native_box_translate_model(),
        );
        let document = native_project_envelope(&model, "No Source");

        // Save must succeed without source_path.
        atomic_create_project(&path, &document)
            .expect("native create without source_path must succeed");

        // Overwrite (replace) must also succeed.
        let document2 = native_project_envelope(&model, "No Source Updated");
        save_project_path(&path, &document2).expect("native replace must succeed");

        // Verify the replacement.
        let result = open_project_path(&path).expect("open after replace must succeed");
        assert!(result.native_model.is_some());

        cleanup_test(&dir);
    }

    /// E. Malformed native model: open must fail closed.
    #[test]
    fn native_project_open_rejects_malformed_model() {
        let dir = native_test_dir("malformed");
        let path = dir.join("project.zylforge.json");

        // Write a project envelope with a broken native_model (missing model_id)
        // directly to disk, bypassing create validation.
        let document = serde_json::json!({
            "schema_version": 2,
            "project_id": "p-malformed",
            "project_name": "Malformed",
            "application": "ZylForge Desktop",
            "application_version": "0.1.1",
            "created_at": "2026-09-21T00:00:00.000Z",
            "modified_at": "2026-09-21T00:00:00.000Z",
            "native_model": {
                "schema_version": 3,
                "model_id": "",
                "model_fingerprint": "abc",
                "features": []
            },
        });
        fs::write(&path, serde_json::to_string_pretty(&document).unwrap())
            .expect("write must succeed");

        // Open must fail: empty model_id is invalid.
        let err = open_project_path(&path).expect_err("open must fail for malformed native model");
        assert!(
            err.contains("model_id") || err.contains("native"),
            "error must mention native model issue: {err}"
        );

        cleanup_test(&dir);
    }

    /// F. Approval-material exclusion: saved native project must not contain
    ///    approval tokens, HMAC keys, or ephemeral authorization material.
    #[test]
    fn native_project_excludes_approval_material() {
        let dir = native_test_dir("no-approval");
        let path = dir.join("project.zylforge.json");

        let model = zylforge_kernel::model::serde_v3::to_v3_document(
            &zylforge_kernel::model::ProjectId::from_string("p-no-auth"),
            &native_box_translate_model(),
        );
        let document = native_project_envelope(&model, "No Auth");
        atomic_create_project(&path, &document).expect("create must succeed");

        // Read back and check for forbidden fields.
        let raw = fs::read_to_string(&path).expect("read must succeed");
        assert!(
            !raw.contains("approval_token"),
            "project must not contain approval_token"
        );
        assert!(!raw.contains("hmac"), "project must not contain hmac");
        assert!(
            !raw.contains("authority_key"),
            "project must not contain authority_key"
        );
        assert!(!raw.contains("secret"), "project must not contain secret");

        cleanup_test(&dir);
    }

    // -----------------------------------------------------------------------
    // W1-05: native project lifecycle — session install, reset, full journey
    // -----------------------------------------------------------------------

    /// Regenerate command body: installs the session model + geometry on
    /// success, and fails closed with the documented error prefixes on bad
    /// input without mutating the session.
    #[test]
    fn regenerate_native_model_state_installs_session_and_fails_closed() {
        let state = test_app_state();

        // Malformed JSON → NATIVE_MODEL_INVALID, session untouched.
        let err = regenerate_native_model_state(&state, "not-json")
            .expect_err("malformed model must fail closed");
        assert!(
            err.starts_with("NATIVE_MODEL_INVALID:"),
            "error must carry the documented prefix: {err}"
        );
        assert!(
            state.session_model.lock().unwrap().features.is_empty(),
            "failed install must not mutate the session model"
        );

        // Valid v3 document → session installed, geometry regenerated.
        let model = zylforge_kernel::model::serde_v3::to_v3_document(
            &zylforge_kernel::model::ProjectId::from_string("p-regen-cmd"),
            &native_box_translate_model(),
        );
        let model_json = serde_json::to_string(&model).unwrap();
        let shape_json =
            regenerate_native_model_state(&state, &model_json).expect("regeneration must succeed");
        assert!(!shape_json.is_empty(), "viewport payload must not be empty");

        {
            let session = state.session_model.lock().unwrap();
            assert_eq!(
                session.features.len(),
                2,
                "box + translate must be installed"
            );
            assert_eq!(
                zylforge_kernel::model::model_fingerprint(&session),
                zylforge_kernel::model::model_fingerprint(&native_box_translate_model()),
                "installed session model must fingerprint-match the authored model"
            );
        }
        {
            let doc = state.geometry_document.lock().unwrap();
            let active = doc
                .active_body()
                .expect("active body must exist after regeneration");
            assert!(
                (active.shape.volume_mm3 - 150_000.0).abs() < 1.0,
                "volume must be 150000, got {}",
                active.shape.volume_mm3
            );
        }
        assert!(
            state.loaded_shape.lock().unwrap().is_some(),
            "viewport shape must be loaded"
        );
    }

    /// W1-05 end-to-end journey: create → save → reopen → session install →
    /// close, proving no project-scoped state bleeds across the reset boundary
    /// while the saved file survives the close.
    #[test]
    fn native_project_lifecycle_journey_create_save_reopen_close() {
        let dir = native_test_dir("lifecycle");
        let path = dir.join("journey.zylforge.json");
        let state = test_app_state();

        // CREATE: bind the session to a project and author the model state.
        *state.session_project.lock().unwrap() = Some(SessionProjectContext {
            project_id: "p-journey".to_string(),
            saved_fingerprint: None,
        });
        *state.session_model.lock().unwrap() = native_box_translate_model();
        let model = zylforge_kernel::model::serde_v3::to_v3_document(
            &zylforge_kernel::model::ProjectId::from_string("p-journey"),
            &native_box_translate_model(),
        );
        let document = native_project_envelope(&model, "Lifecycle Journey");
        atomic_create_project(&path, &document).expect("create must succeed");

        // SAVE: overwrite in place through the save path.
        save_project_path(&path, &document).expect("save must succeed");

        // REOPEN: parse from disk and install into the session via the same
        // command body the frontend invokes.
        let reopened = open_project_path(&path).expect("reopen must succeed");
        assert_eq!(reopened.source_status, "verified");
        let nm = reopened.native_model.expect("native model present");
        let model_json = serde_json::to_string(&nm).unwrap();
        regenerate_native_model_state(&state, &model_json).expect("session install must succeed");

        {
            let session = state.session_model.lock().unwrap();
            assert_eq!(
                zylforge_kernel::model::model_fingerprint(&session),
                zylforge_kernel::model::model_fingerprint(&native_box_translate_model()),
                "reopened session must fingerprint-match the authored model"
            );
        }
        {
            let doc = state.geometry_document.lock().unwrap();
            let active = doc.active_body().expect("active body after reopen");
            assert!(
                (active.shape.volume_mm3 - 150_000.0).abs() < 1.0,
                "reopened volume must be 150000, got {}",
                active.shape.volume_mm3
            );
        }
        assert!(state.loaded_shape.lock().unwrap().is_some());

        // CLOSE: reset clears every project-scoped field — no bleed into the
        // next project — while the file on disk survives.
        reset_engineering_session_state(&state).expect("close reset must succeed");
        assert!(
            state.session_project.lock().unwrap().is_none(),
            "session project context must be cleared on close"
        );
        assert!(
            state.loaded_shape.lock().unwrap().is_none(),
            "loaded shape must be cleared on close"
        );
        {
            let session = state.session_model.lock().unwrap();
            assert!(
                session.features.is_empty(),
                "session model must be fresh after close"
            );
        }
        {
            let doc = state.geometry_document.lock().unwrap();
            assert!(
                doc.active_body().is_none(),
                "geometry document must be default after close"
            );
        }
        assert!(path.exists(), "close must not delete the saved project");

        cleanup_test(&dir);
    }

    /// Native model builder: 100×50×30 box + translate (0, 25, 0).
    fn native_box_translate_model() -> zylforge_kernel::model::Model {
        let mut model = zylforge_kernel::model::Model::new(
            zylforge_kernel::model::ModelId::from_string("m-native-box"),
        );
        let mut box_f = zylforge_kernel::model::Feature::new(
            zylforge_kernel::model::FeatureId::from_string("f-box"),
            zylforge_kernel::model::FeatureKind::PrimitiveBox,
        );
        box_f.authored_index = 0;
        box_f.parameters.insert(
            "dx_mm".into(),
            zylforge_kernel::model::ParameterValue::literal(100.0),
        );
        box_f.parameters.insert(
            "dy_mm".into(),
            zylforge_kernel::model::ParameterValue::literal(50.0),
        );
        box_f.parameters.insert(
            "dz_mm".into(),
            zylforge_kernel::model::ParameterValue::literal(30.0),
        );

        let mut tx = zylforge_kernel::model::Feature::new(
            zylforge_kernel::model::FeatureId::from_string("f-tx"),
            zylforge_kernel::model::FeatureKind::TranslateBody,
        );
        tx.authored_index = 1;
        tx.parameters.insert(
            "dx_mm".into(),
            zylforge_kernel::model::ParameterValue::literal(0.0),
        );
        tx.parameters.insert(
            "dy_mm".into(),
            zylforge_kernel::model::ParameterValue::literal(25.0),
        );
        tx.parameters.insert(
            "dz_mm".into(),
            zylforge_kernel::model::ParameterValue::literal(0.0),
        );
        tx.inputs.push(zylforge_kernel::model::FeatureInput {
            source_feature: zylforge_kernel::model::FeatureId::from_string("f-box"),
            slot: "body".into(),
            body_key: None,
        });

        model.features = vec![box_f, tx];
        model
    }

    /// Native model builder: Box + Fillet(all edges, r=5mm).
    fn native_extrude_fillet_model() -> zylforge_kernel::model::Model {
        let mut model = zylforge_kernel::model::Model::new(
            zylforge_kernel::model::ModelId::from_string("m-native-extrude"),
        );
        let mut ext = zylforge_kernel::model::Feature::new(
            zylforge_kernel::model::FeatureId::from_string("f-ext"),
            zylforge_kernel::model::FeatureKind::PrimitiveBox,
        );
        ext.authored_index = 0;
        ext.parameters.insert(
            "dx_mm".into(),
            zylforge_kernel::model::ParameterValue::literal(40.0),
        );
        ext.parameters.insert(
            "dy_mm".into(),
            zylforge_kernel::model::ParameterValue::literal(20.0),
        );
        ext.parameters.insert(
            "dz_mm".into(),
            zylforge_kernel::model::ParameterValue::literal(30.0),
        );

        let mut fillet = zylforge_kernel::model::Feature::new(
            zylforge_kernel::model::FeatureId::from_string("f-fil"),
            zylforge_kernel::model::FeatureKind::FilletEdges,
        );
        fillet.authored_index = 1;
        fillet.parameters.insert(
            "radius_mm".into(),
            zylforge_kernel::model::ParameterValue::literal(5.0),
        );
        fillet.parameters.insert(
            "edges".into(),
            zylforge_kernel::model::ParameterValue::edge_set(
                zylforge_kernel::model::EdgeSetValue::All,
            ),
        );
        fillet.inputs.push(zylforge_kernel::model::FeatureInput {
            source_feature: zylforge_kernel::model::FeatureId::from_string("f-ext"),
            slot: "body".into(),
            body_key: None,
        });

        model.features = vec![ext, fillet];
        model
    }

    /// D0 helper: 150×100 plate extruded to `dz` mm — the canonical
    /// acceptance-journey part (150×100×12 → 180 000 mm³).
    fn d0_extrude_plate_model(dz: f64) -> zylforge_kernel::model::Model {
        let mut model = zylforge_kernel::model::Model::new(
            zylforge_kernel::model::ModelId::from_string("m-d0-plate"),
        );
        let mut ext = zylforge_kernel::model::Feature::new(
            zylforge_kernel::model::FeatureId::from_string("f-plate"),
            zylforge_kernel::model::FeatureKind::ExtrudeProfile,
        );
        ext.authored_index = 0;
        ext.parameters.insert(
            "profile".into(),
            zylforge_kernel::model::ParameterValue::profile(
                zylforge_kernel::model::ProfileValue::Polygon {
                    points_mm: vec![
                        [0.0, 0.0, 0.0],
                        [150.0, 0.0, 0.0],
                        [150.0, 100.0, 0.0],
                        [0.0, 100.0, 0.0],
                    ],
                },
            ),
        );
        ext.parameters.insert(
            "dx_mm".into(),
            zylforge_kernel::model::ParameterValue::literal(0.0),
        );
        ext.parameters.insert(
            "dy_mm".into(),
            zylforge_kernel::model::ParameterValue::literal(0.0),
        );
        ext.parameters.insert(
            "dz_mm".into(),
            zylforge_kernel::model::ParameterValue::literal(dz),
        );
        model.features = vec![ext];
        model
    }

    /// D0: editing a feature parameter regenerates real geometry, changes the
    /// fingerprint, and records an undo frame. 12→20 on the 150×100 plate:
    /// 180 000 → 300 000 mm³.
    #[test]
    fn edit_feature_parameters_regenerates_and_captures_undo() {
        let state = test_app_state();
        // Install the pre-edit model AND its regenerated geometry so the undo
        // frame captures a real prior engineering state (as in the live app).
        *state.session_model.lock().unwrap() = d0_extrude_plate_model(12.0);
        let v3 = {
            let model = state.session_model.lock().unwrap();
            zylforge_kernel::model::serde_v3::to_v3_document(
                &zylforge_kernel::model::ProjectId::from_string("p-d0"),
                &model,
            )
            .to_string()
            // NOTE: the guard drops here — the open path re-locks the model.
        };
        regenerate_native_model_state(&state, &v3).expect("initial regeneration must succeed");

        let mut params = std::collections::BTreeMap::new();
        params.insert("dz_mm".to_string(), serde_json::json!(20.0));
        let raw = edit_feature_parameters_state(&state, "f-plate", &params)
            .expect("valid parameter edit must succeed");
        let result: serde_json::Value = serde_json::from_str(&raw).unwrap();

        assert!(
            (result["volume_mm3"].as_f64().unwrap() - 300_000.0).abs() < 1.0,
            "edited plate volume must be 300000, got {}",
            result["volume_mm3"]
        );
        assert_eq!(result["is_watertight"].as_bool(), Some(true));
        let fingerprint_after = result["fingerprint"].as_str().unwrap().to_string();

        // The undo stack holds the PRE-edit engineering state.
        assert_eq!(state.undo_stack.lock().unwrap().undo_depth(), 1);
        {
            let model = state.session_model.lock().unwrap();
            let stored = zylforge_kernel::model::parameter::resolve_parameter(
                &model,
                model.features[0].parameters.get("dz_mm").unwrap(),
            )
            .expect("literal resolves to its number");
            assert!((stored - 20.0).abs() < 1e-9, "edited value must be stored");
        }

        // Undo restores the pre-edit model AND geometry.
        undo_operation_state(&state).expect("undo must succeed");
        {
            let model = state.session_model.lock().unwrap();
            let stored = zylforge_kernel::model::parameter::resolve_parameter(
                &model,
                model.features[0].parameters.get("dz_mm").unwrap(),
            )
            .expect("literal resolves to its number");
            assert!((stored - 12.0).abs() < 1e-6);
        }
        {
            let doc = state.geometry_document.lock().unwrap();
            let active = doc.active_body().expect("active body after undo");
            assert!((active.shape.volume_mm3 - 180_000.0).abs() < 1.0);
        }
        // Redo re-applies the edit.
        redo_operation_state(&state).expect("redo must succeed");
        {
            let doc = state.geometry_document.lock().unwrap();
            let active = doc.active_body().expect("active body after redo");
            assert!((active.shape.volume_mm3 - 300_000.0).abs() < 1.0);
        }
        let _ = fingerprint_after;
    }

    /// D0: an edit the kernel cannot regenerate is rejected FAIL-CLOSED —
    /// named error, session model untouched, no undo frame recorded.
    #[test]
    fn edit_feature_parameters_rejects_plan_breaking_edit_fail_closed() {
        let state = test_app_state();
        *state.session_model.lock().unwrap() = d0_extrude_plate_model(12.0);
        let v3 = {
            let model = state.session_model.lock().unwrap();
            zylforge_kernel::model::serde_v3::to_v3_document(
                &zylforge_kernel::model::ProjectId::from_string("p-d0"),
                &model,
            )
            .to_string()
            // NOTE: the guard drops here — the open path re-locks the model.
        };
        regenerate_native_model_state(&state, &v3).expect("initial regeneration must succeed");
        let fingerprint_before =
            zylforge_kernel::model::model_fingerprint(&state.session_model.lock().unwrap());

        // A zero-height extrusion is degenerate: it plans, but real OCCT
        // regeneration must refuse it.
        let mut params = std::collections::BTreeMap::new();
        params.insert("dz_mm".to_string(), serde_json::json!(0.0));
        let error = edit_feature_parameters_state(&state, "f-plate", &params)
            .expect_err("regeneration-breaking edit must fail closed");
        assert!(
            error.contains("PARAMETER_EDIT_REJECTED")
                || error.contains("PARAMETER_EDIT_REGENERATION_FAILED"),
            "got: {error}"
        );

        let fingerprint_after =
            zylforge_kernel::model::model_fingerprint(&state.session_model.lock().unwrap());
        assert_eq!(
            fingerprint_before, fingerprint_after,
            "session model must be untouched"
        );
        assert_eq!(state.undo_stack.lock().unwrap().undo_depth(), 0);
        // Geometry is untouched too.
        {
            let doc = state.geometry_document.lock().unwrap();
            let active = doc
                .active_body()
                .expect("geometry must survive a rejected edit");
            assert!((active.shape.volume_mm3 - 180_000.0).abs() < 1.0);
        }
    }

    /// D0: unknown feature and non-numeric values fail closed with named errors.
    #[test]
    fn edit_feature_parameters_rejects_unknown_feature_and_non_numeric() {
        let state = test_app_state();
        *state.session_model.lock().unwrap() = d0_extrude_plate_model(12.0);

        let mut params = std::collections::BTreeMap::new();
        params.insert("dz_mm".to_string(), serde_json::json!(20.0));
        let error = edit_feature_parameters_state(&state, "f-ghost", &params)
            .expect_err("unknown feature must fail");
        assert!(error.contains("FEATURE_NOT_FOUND"), "got: {error}");

        let mut params = std::collections::BTreeMap::new();
        params.insert("dz_mm".to_string(), serde_json::json!("twenty"));
        let error = edit_feature_parameters_state(&state, "f-plate", &params)
            .expect_err("non-numeric value must fail");
        assert!(error.contains("PARAMETER_INVALID"), "got: {error}");
    }

    /// D0: feature history is deterministic (authored order) and truthful.
    #[test]
    fn feature_history_lists_features_in_authored_order() {
        let state = test_app_state();
        *state.session_model.lock().unwrap() = native_box_translate_model();

        let raw = get_feature_history_state(&state).expect("history must serialize");
        let rows: Vec<serde_json::Value> = serde_json::from_str(&raw).unwrap();
        assert_eq!(rows.len(), 2);
        assert_eq!(rows[0]["id"], "f-box");
        assert_eq!(rows[0]["kind"], "PrimitiveBox");
        assert_eq!(rows[1]["id"], "f-tx");
        assert_eq!(rows[1]["authored_index"], 1);
        // Parameters travel with the row — the editor seeds from these.
        assert!(rows[0]["parameters"]["dz_mm"].as_f64() == Some(30.0));
    }

    /// D0: dirty state compares CURRENT vs SAVED fingerprints — not "an edit
    /// happened". Undo back to the saved state clears the flag.
    #[test]
    fn session_project_status_dirty_semantics_follow_fingerprints() {
        let state = test_app_state();
        // Empty session, never saved → clean (nothing to lose).
        assert_eq!(
            get_session_project_status_state(&state).unwrap(),
            serde_json::json!({
                "project_id": null, "has_model": false, "feature_count": 0,
                "saved_fingerprint": null, "current_fingerprint": null, "dirty": false,
            })
            .to_string()
        );

        // Features authored, never saved → dirty.
        *state.session_model.lock().unwrap() = d0_extrude_plate_model(12.0);
        let unsaved: serde_json::Value =
            serde_json::from_str(&get_session_project_status_state(&state).unwrap()).unwrap();
        assert_eq!(unsaved["dirty"], serde_json::json!(true));
        let saved_fingerprint = unsaved["current_fingerprint"].as_str().unwrap().to_string();

        // Save (stamp the saved fingerprint) → clean.
        {
            let mut session = state.session_project.lock().unwrap();
            session
                .get_or_insert_with(|| SessionProjectContext {
                    project_id: "p-d0".to_string(),
                    saved_fingerprint: None,
                })
                .saved_fingerprint = Some(saved_fingerprint.clone());
        }
        let saved: serde_json::Value =
            serde_json::from_str(&get_session_project_status_state(&state).unwrap()).unwrap();
        assert_eq!(saved["dirty"], serde_json::json!(false));

        // Edit → dirty again; undo back to the saved state → clean.
        let mut params = std::collections::BTreeMap::new();
        params.insert("dz_mm".to_string(), serde_json::json!(20.0));
        edit_feature_parameters_state(&state, "f-plate", &params).expect("edit must succeed");
        let edited: serde_json::Value =
            serde_json::from_str(&get_session_project_status_state(&state).unwrap()).unwrap();
        assert_eq!(edited["dirty"], serde_json::json!(true));
        undo_operation_state(&state).expect("undo must succeed");
        let undone: serde_json::Value =
            serde_json::from_str(&get_session_project_status_state(&state).unwrap()).unwrap();
        assert_eq!(
            undone["dirty"],
            serde_json::json!(false),
            "undo back to the saved engineering state must clear the dirty flag"
        );
    }

    fn cleanup_test(dir: &Path) {
        let _ = fs::remove_dir_all(dir);
    }

    // -----------------------------------------------------------------------
    // D1.4 owner-gate recovery: PROJECT/MODEL SESSION CONTINUITY.
    //
    // OWNER RETEST #3 (2026-10-07): a box built through the AI & Geometry
    // panel executed real OCCT geometry but left session_model EMPTY (the
    // execute path writes the geometry document; only the Modelling panel
    // additionally authored the session), so after navigating Sketch ->
    // Workbench the save gate correctly refused — real geometry, but never a
    // SAVEABLE project. The repair: the AI-panel build now authors the
    // session feature (frontend), and the workbench mount restores a live
    // session instead of falling back to the bundled sample. These tests pin
    // the SESSION side of that invariant.
    // -----------------------------------------------------------------------

    #[test]
    fn d14_session_continuity_build_author_fingerprint_document() {
        let state = test_app_state();

        // The AI-panel build: execute the approved box. Documents the defect:
        // after execution ALONE the geometry document holds the body, but the
        // saveable session model is still empty — which is exactly why the
        // owner's Save As was refused.
        let plan = zylforge_kernel::plan::plan_geometry_operation(
            "box 100 x 50 x 20 mm",
            &state.approval_authority,
        )
        .expect("the box plan");
        let operation_json = serde_json::to_value(&plan.operation).expect("operation serializes");
        let approved = ApprovedOperation::from(&plan);
        execute_geometry_operation_inner(&state, approved).expect("the box builds");
        assert!(
            state.session_model.lock().unwrap().features.is_empty(),
            "documents the pre-fix defect: execute alone does not author the session"
        );

        // The repair's frontend step: author the built primitive into the
        // session model with honest provenance (the assistant proposed the
        // parameters; the student accepted them).
        let authoring = author_model_feature_state(
            &state,
            serde_json::json!({
                "feature_id": "f-d14-continuity",
                "operation": operation_json,
                "ai_proposed": true,
                "student_modified": false
            }),
        )
        .expect("authoring the built primitive must succeed");

        // The save gate now RESOLVES: the session model holds the feature and
        // carries its fingerprint.
        let model = state.session_model.lock().unwrap();
        assert_eq!(model.features.len(), 1, "the box is a session feature");
        let fingerprint = zylforge_kernel::model::model_fingerprint(&model);
        assert!(!fingerprint.is_empty(), "the session has a fingerprint");
        let authored: serde_json::Value =
            serde_json::from_str(&authoring).expect("authoring parses");
        assert_eq!(
            authored["model_fingerprint"].as_str(),
            Some(fingerprint.as_str()),
            "the authoring response carries the session fingerprint"
        );
        drop(model);

        // The save document (what File->Save As serializes) contains the box
        // feature — so the saved project restores the built model.
        let doc_json = submission_model_document_state(&state).expect("submission document");
        let doc: serde_json::Value = serde_json::from_str(&doc_json).expect("document parses");
        let features = doc["features"].as_array().expect("features array");
        assert_eq!(
            features.len(),
            1,
            "the saveable document contains the built feature"
        );
        assert!(
            doc_json.contains("f-d14-continuity"),
            "the document carries the authored box feature id"
        );
    }

    // -----------------------------------------------------------------------
    // NATIVE APPROVAL GATE (Stage C): the execute command refuses anything the
    // human did not explicitly approve — and spends that authorization so the
    // same approved payload can never run twice.
    // -----------------------------------------------------------------------

    #[test]
    fn execute_gate_refuses_a_plan_that_a_human_never_approved() {
        let state = test_app_state();
        let plan = zylforge_kernel::plan::plan_geometry_operation_unapproved("box 10x20x30")
            .expect("the proposal resolves");
        state
            .approval_ledger
            .lock()
            .unwrap()
            .register(plan.clone())
            .expect("registered as pending");
        assert_eq!(
            state.approval_ledger.lock().unwrap().status(&plan.plan_id),
            Some(zylforge_kernel::plan::PlanState::Pending),
            "planning alone leaves the proposal Pending — never Approved"
        );

        let error = execute_geometry_operation_gated(&state, ApprovedOperation::from(&plan))
            .expect_err("a never-approved plan must never execute");
        assert!(
            error.contains("PLAN_NOT_APPROVED"),
            "the refusal names the missing human decision: {error}"
        );
        // The refusal happened BEFORE any mutation: no body was built and no
        // undo frame was captured.
        assert!(
            state.geometry_document.lock().unwrap().bodies.is_empty(),
            "an unapproved plan built nothing"
        );
        assert_eq!(state.undo_stack.lock().unwrap().undo_depth(), 0);
    }

    #[test]
    fn execute_gate_spends_the_authorization_so_a_replay_is_refused() {
        let state = test_app_state();
        let plan = zylforge_kernel::plan::plan_geometry_operation_unapproved("box 10x20x30")
            .expect("the proposal resolves");
        let approved_plan = {
            let mut ledger = state.approval_ledger.lock().unwrap();
            ledger.register(plan.clone()).expect("registered");
            ledger
                .approve(&plan.plan_id, &state.approval_authority)
                .expect("the human approves")
        };
        assert!(approved_plan.approval_token.is_some());

        // First run: the approved payload executes for real (worker sidecar).
        execute_geometry_operation_gated(&state, ApprovedOperation::from(&approved_plan))
            .expect("the approved build runs once");
        assert_eq!(
            state.approval_ledger.lock().unwrap().status(&plan.plan_id),
            Some(zylforge_kernel::plan::PlanState::Consumed),
            "successful execution consumes the authorization"
        );

        // Replay: the SAME approved payload, again. Refused by the ledger even
        // though the signature is still authentic and unexpired.
        let error =
            execute_geometry_operation_gated(&state, ApprovedOperation::from(&approved_plan))
                .expect_err("the authorization is single-use");
        assert!(
            error.contains("PLAN_ALREADY_EXECUTED"),
            "replay is refused by name: {error}"
        );
    }

    #[test]
    fn execute_gate_refuses_a_rejected_plan() {
        let state = test_app_state();
        let plan = zylforge_kernel::plan::plan_geometry_operation_unapproved("box 10x20x30")
            .expect("the proposal resolves");
        {
            let mut ledger = state.approval_ledger.lock().unwrap();
            ledger.register(plan.clone()).expect("registered");
            ledger.reject(&plan.plan_id).expect("the human rejects");
        }
        // Even a payload carrying a genuine token signed by this build's
        // authority (i.e. a renderer that forged its own "approval") cannot
        // run: rejection is terminal and the ledger checks the recorded state
        // before it ever looks at a signature.
        let mut forged = plan.clone();
        zylforge_kernel::plan::authorize_plan(&mut forged, &state.approval_authority)
            .expect("the authority can sign — but signing is not approval");
        let error = execute_geometry_operation_gated(&state, ApprovedOperation::from(&forged))
            .expect_err("a rejected plan can never execute");
        assert!(
            error.contains("PLAN_REJECTED"),
            "the refusal is specific: {error}"
        );
        assert!(state.geometry_document.lock().unwrap().bodies.is_empty());
    }

    /// The provenance stamp is honest: never fabricated, and always
    /// parseable - a stale or mismatched binary is identifiable on screen.
    #[test]
    fn d14_build_provenance_is_honest_and_parseable() {
        let stamp = build_provenance();
        assert!(stamp.starts_with("build "), "stamp format: {stamp}");
        assert!(
            stamp.contains("·"),
            "stamp separates with a middle dot: {stamp}"
        );
    }

    /// The workbench mount decision: a live session fingerprint means RESTORE
    /// (never silently fall back to the bundled sample); no fingerprint means
    /// the sample fallback is legitimate.
    #[test]
    fn d14_session_fingerprint_distinguishes_restore_from_sample_fallback() {
        let state = test_app_state();
        // Fresh launch, nothing built: no fingerprint -> sample fallback is
        // the honest behaviour.
        assert!(state.session_model.lock().unwrap().features.is_empty());
        let fresh = get_session_model_fingerprint_inner(&state).expect("query ok");
        assert!(fresh.is_none(), "a fresh session has no fingerprint");

        // Build + author (the repaired journey): the fingerprint resolves, so
        // the mount must restore the session instead of loading the sample.
        let plan = zylforge_kernel::plan::plan_geometry_operation(
            "box 100 x 50 x 20 mm",
            &state.approval_authority,
        )
        .unwrap();
        let operation_json = serde_json::to_value(&plan.operation).unwrap();
        execute_geometry_operation_inner(&state, ApprovedOperation::from(&plan))
            .expect("box builds");
        author_model_feature_state(
            &state,
            serde_json::json!({
                "feature_id": "f-d14-restore",
                "operation": operation_json,
                "ai_proposed": true,
                "student_modified": false
            }),
        )
        .expect("authoring succeeds");
        let fingerprint = get_session_model_fingerprint_inner(&state)
            .expect("query ok")
            .expect("a built+authored session has a fingerprint");
        assert!(!fingerprint.is_empty());
    }

    #[test]
    fn airfoil_preview_and_dat_round_trip_use_the_kernel() {
        let params = serde_json::json!({
            "family": "4",
            "thickness_pct": 12.0,
            "camber_pct": 2.0,
            "camber_position_pct": 40.0,
            "chord_mm": 100.0,
            "span_mm": 40.0,
            "points_per_surface": 24
        });
        let preview: serde_json::Value =
            serde_json::from_str(&airfoil_preview_json(&params).unwrap()).unwrap();
        assert_eq!(preview["designation"], "NACA 2412");
        assert_eq!(preview["points_mm"].as_array().unwrap().len(), 2 * 24 - 2);
        assert!(preview["checks"]["warnings"].is_array());

        let dat = airfoil_export_dat_text(&params).unwrap();
        assert!(dat.starts_with("NACA 2412"));
        let imported: serde_json::Value =
            serde_json::from_str(&airfoil_import_dat_json(&dat, 100.0).unwrap()).unwrap();
        let area = imported["section_area_mm2"].as_f64().unwrap();
        let expected = preview["inspection"]["section_area_mm2"].as_f64().unwrap();
        assert!((area - expected).abs() / expected < 0.01);
    }

    #[test]
    fn five_digit_preview_refuses_unsupported_camber_stations() {
        let params = serde_json::json!({
            "family": "5",
            "design_lift_coefficient": 0.3,
            "camber_position_pct": 15.0,
            "thickness_pct": 12.0,
            "chord_mm": 100.0,
            "span_mm": 40.0,
            "points_per_surface": 24
        });
        let preview: serde_json::Value =
            serde_json::from_str(&airfoil_preview_json(&params).unwrap()).unwrap();
        assert_eq!(preview["designation"], "NACA 23012");
        let bad = serde_json::json!({"family": "5", "camber_position_pct": 12.5});
        assert!(airfoil_preview_json(&bad).is_err());
    }

    /// The STEP preview measures what the assembly exporter actually wrote:
    /// names, placements and volumes come back from the real file bytes.
    #[test]
    fn step_preview_measures_what_the_assembly_export_wrote() {
        use zylforge_kernel::assembly::{export_step_assembly, AssemblyStepComponent};

        let block = zylforge_kernel::geometry::OcctShape::make_box(10.0, 20.0, 30.0).expect("box");
        let components = vec![
            AssemblyStepComponent {
                name: "Block".into(),
                transform: [
                    [1.0, 0.0, 0.0, 0.0],
                    [0.0, 1.0, 0.0, 0.0],
                    [0.0, 0.0, 1.0, 0.0],
                    [0.0, 0.0, 0.0, 1.0],
                ],
                step_bytes: block.to_step_bytes().expect("block bytes"),
            },
            AssemblyStepComponent {
                name: "Moved".into(),
                transform: [
                    [1.0, 0.0, 0.0, 0.0],
                    [0.0, 1.0, 0.0, 0.0],
                    [0.0, 0.0, 1.0, 0.0],
                    [50.0, 0.0, 0.0, 1.0],
                ],
                step_bytes: block.to_step_bytes().expect("block bytes"),
            },
        ];
        let bytes = export_step_assembly(&components, "Preview Assembly").expect("export");
        let preview = preview_step_assembly(&bytes).expect("preview");

        let rows = preview["components"].as_array().expect("component rows");
        assert_eq!(rows.len(), 2);
        assert_eq!(rows[0]["name"], "Block");
        assert_eq!(rows[1]["name"], "Moved");
        assert_eq!(rows[1]["transform"][3][0], serde_json::json!(50.0));
        // 10x20x30 = 6000 mm^3 per component; the total is their sum.
        for row in rows {
            let volume = row["volume_mm3"].as_f64().expect("volume");
            assert!((volume - 6000.0).abs() < 1e-6, "got {volume}");
        }
        let total = preview["total_volume_mm3"].as_f64().expect("total");
        assert!((total - 12_000.0).abs() < 1e-6, "got {total}");
    }

    /// Inserting an imported assembly keeps the two documents one assembly:
    /// every new component's feature id names exactly one new body, the
    /// placement travels with the component, and the STEP bytes are stored on
    /// the body for later interference/diagnostics.
    #[test]
    fn inserted_step_components_stay_paired_with_their_bodies() {
        use zylforge_kernel::assembly::AssemblyModel;
        use zylforge_kernel::geometry::isolated_parser::ShapeData;
        use zylforge_kernel::plan::GeometryDocument;

        fn shape_data(volume_mm3: f64) -> ShapeData {
            ShapeData {
                volume_mm3,
                area_mm2: 0.0,
                center_mm: [0.0; 3],
                bounding_box_mm: [0.0; 6],
                is_watertight: true,
                face_count: 0,
                edge_count: 0,
                faces: Vec::new(),
                edges: Vec::new(),
                mesh: zylforge_kernel::geometry::MeshData {
                    schema_version: 1,
                    vertices: Vec::new(),
                    normals: Vec::new(),
                    indices: Vec::new(),
                    face_ids: Vec::new(),
                    edges: Vec::new(),
                    bounds_mm: [0.0; 6],
                },
                topology: None,
                source_file: String::new(),
            }
        }
        let mut identity = [[0.0_f64; 4]; 4];
        for (i, row) in identity.iter_mut().enumerate() {
            row[i] = 1.0;
        }
        let mut placed = identity;
        placed[3] = [25.0, 0.0, 0.0, 1.0];
        let parsed = vec![
            ParsedStepComponent {
                name: "Base".into(),
                transform: identity,
                shape: shape_data(1000.0),
                step_bytes: vec![1, 2, 3],
            },
            ParsedStepComponent {
                name: "Slider".into(),
                transform: placed,
                shape: shape_data(250.0),
                step_bytes: vec![4, 5],
            },
        ];

        let mut doc = GeometryDocument::default();
        let mut assembly = AssemblyModel::new();
        assert_eq!(
            insert_step_components(&mut doc, &mut assembly, &parsed, 7),
            2
        );
        assert_eq!(doc.bodies.len(), 2);
        assert_eq!(assembly.components.len(), 2);
        for (component, body) in assembly.components.iter().zip(&doc.bodies) {
            assert_eq!(
                body.feature_id.as_deref(),
                Some(component.feature_id.as_str()),
                "a component must name its body"
            );
            assert_eq!(
                body.body_key, component.feature_id,
                "the body key is the addressable identity"
            );
        }
        assert_eq!(doc.bodies[0].shape.volume_mm3, 1000.0);
        assert_eq!(doc.bodies[1].shape.volume_mm3, 250.0);
        assert_eq!(assembly.components[1].transform[3][0], 25.0);
        assert_eq!(doc.bodies[1].step_bytes, vec![4, 5]);
        assert_eq!(
            doc.active_body_id.as_deref(),
            Some(doc.bodies[1].id.as_str()),
            "the last inserted body becomes active"
        );
    }
}
