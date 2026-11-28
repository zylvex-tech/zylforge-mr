//! Application startup, the shared [`AppState`], and kernel initialization.
//!
//! Extracted from `main.rs`, which had grown past 3,300 lines. The state every
//! command depends on now lives in one place, leaving `main.rs` with the Tauri
//! builder and the command definitions.

use std::sync::{Arc, Mutex};
use zylforge_kernel::{
    ai::AiRuntime,
    approval::ApprovalAuthority,
    decision::DecisionAuthority,
    geometry::{GeometryEngine, ShapeHandle},
    init as kernel_init,
    sync::SyncEngine,
};

/// The Phase 7 session project context: which project the desktop session is
/// currently bound to. Set when a project document is saved or opened. The
/// authoritative source-geometry fingerprint is computed natively from the
/// loaded shape's source file at decision-record time — never supplied by the
/// renderer.
///
/// D0: `saved_fingerprint` carries the engineering-model fingerprint of the
/// last save/open so the shell's dirty indicator compares CURRENT state
/// against SAVED state instead of merely "an edit happened".
#[derive(Debug, Clone)]
pub struct SessionProjectContext {
    pub project_id: String,
    pub saved_fingerprint: Option<String>,
}

/// Dedicated speech-to-text provider state. Kept separate from the chat
/// providers: STT needs its own endpoint/model/credential, and a chat-only
/// provider (e.g. DeepSeek) can never transcribe. `status` is one of
/// `not_configured`, `configured`, `verified`, or `failed`.
#[derive(Debug, Clone, Default, serde::Serialize, serde::Deserialize)]
pub struct SttState {
    pub endpoint: String,
    pub model: String,
    pub status: String,
    pub reason: String,
}

impl SttState {
    pub fn available(&self) -> bool {
        self.status == "verified"
    }
}

/// Everything the Tauri command surface shares.
pub struct AppState {
    pub geometry: Mutex<GeometryEngine>,
    pub ai: Arc<Mutex<AiRuntime>>,
    pub loaded_shape: Mutex<Option<ShapeHandle>>,
    /// Phase 2A stateful document: persists created/transformed bodies across
    /// chat turns so "translate the active body" operates on what was built
    /// earlier, not a fresh empty scene.
    pub geometry_document: Mutex<zylforge_kernel::plan::GeometryDocument>,
    /// The session assembly. Owned natively, like `geometry_document`: the
    /// renderer may request an approved insert or mate, but it neither holds nor
    /// supplies the component list that interference and solving run against.
    pub assembly: Mutex<zylforge_kernel::assembly::AssemblyModel>,
    /// Two-stack undo/redo over `assembly`. Recorded before every approved
    /// mutation, so undo returns to a document the kernel actually held.
    pub assembly_history: Mutex<zylforge_kernel::assembly::AssemblyHistory>,
    /// Append-only record of approved assembly mutations, with the document
    /// hash before and after each one.
    pub assembly_audit: Mutex<zylforge_kernel::assembly::AssemblyAudit>,
    pub approval_authority: ApprovalAuthority,
    /// Native human-approval ledger (security boundary). Planning registers a
    /// Pending proposal here; only an explicit native approval command can
    /// transition it to Approved and issue execution authorization. Execution
    /// consumes it atomically; rejection is terminal. The renderer cannot reach
    /// this state directly.
    pub approval_ledger: Mutex<zylforge_kernel::plan::PlanApprovalLedger>,
    /// Phase 5: the native engineering-decision authority context (current
    /// human role). The role is NEVER taken from a decision payload — only from
    /// this context, established through the authority lifecycle command.
    pub decision_authority: Mutex<DecisionAuthority>,
    /// Phase 7: the session project context (project id of the last saved /
    /// opened project). None when no project document is active this session.
    pub session_project: Mutex<Option<SessionProjectContext>>,
    /// The student model of record: the persisted feature list each authored
    /// feature appends to. Kept in the native layer so the renderer cannot
    /// rewrite provenance — it can only request that a feature be authored, and
    /// the kernel decides what origin gets stamped.
    pub session_model: Mutex<zylforge_kernel::model::Model>,
    /// Two-stack undo/redo for geometry state navigation (Gate 5).
    pub undo_stack: Mutex<zylforge_kernel::plan::undo::UndoRedoStack>,
    /// Truth OS T1: the session's latest Proof-of-Geometry records (JSON),
    /// refreshed by proof_issue_for_session. None until the user asks —
    /// proofs are issued on demand, never fabricated on mount.
    pub latest_proofs: Mutex<Option<String>>,
    /// Truth OS T1: the session's latest Proof-of-Geometry records (JSON),
    /// refreshed by proof_issue_for_session. None until the user asks —
    /// proofs are issued on demand, never fabricated on mount.
    /// CRDT-based sync engine for collaboration (Automerge-backed).
    pub sync_engine: Mutex<SyncEngine>,
    /// Dedicated speech-to-text provider (endpoint/model/credential + status).
    pub stt: Mutex<SttState>,
}

/// Initialize the kernel. Nothing in the app works without it, so a failure is
/// fatal — this preserves the behaviour that previously lived inline in `main`.
pub fn init_kernel_or_exit() {
    if let Err(e) = kernel_init() {
        eprintln!("Kernel init failed: {e}");
        std::process::exit(1);
    }
}

/// Build the shared application state.
///
/// Fallible on purpose: the geometry engine can fail to start, and the Tauri
/// setup hook turns that into a startup error rather than a half-initialized
/// app that fails later in a confusing way.
pub fn build_app_state() -> Result<AppState, String> {
    let geometry = GeometryEngine::new().map_err(|e| e.to_string())?;
    let ai = AiRuntime::new();

    Ok(AppState {
        geometry: Mutex::new(geometry),
        ai: Arc::new(Mutex::new(ai)),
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
            zylforge_kernel::model::ModelId::from_string("session-model"),
        )),
        undo_stack: Mutex::new(zylforge_kernel::plan::undo::UndoRedoStack::default()),
        latest_proofs: Mutex::new(None),
        sync_engine: Mutex::new(SyncEngine::new()),
        stt: Mutex::new(SttState::default()),
    })
}
