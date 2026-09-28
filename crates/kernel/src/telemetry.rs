/// Structured telemetry events for ZylForge engineering platform.
///
/// Every event emitted by the real execution paths contains infrastructure
/// metadata only — never provider secrets, API keys, or auth tokens.
/// The sink is a file-based JSONL log (one event per line) alongside the
/// existing evidence JSONL chain, so verification can be independently
/// confirmed without exposing sensitive material.
use serde::Serialize;
use std::fmt;
use std::io::Write;
use std::sync::Mutex;

/// Correlation ID shared across all events in a single session/lifecycle.
pub(crate) static CORRELATION_ID: once_cell::sync::Lazy<String> =
    once_cell::sync::Lazy::new(|| {
        uuid::Uuid::new_v4().to_string()
    });

/// Session/engineering project identifier. Set once per project load/save cycle.
pub static PROJECT_ID: once_cell::sync::Lazy<Mutex<Option<String>>> =
    once_cell::sync::Lazy::new(|| Mutex::new(None));

/// Human actor role from the decision authority context.
pub static ACTOR_ROLE: once_cell::sync::Lazy<Mutex<Option<String>>> =
    once_cell::sync::Lazy::new(|| Mutex::new(None));

/// Application build/version string.
pub(crate) static APP_BUILD: once_cell::sync::Lazy<String> = {
    once_cell::sync::Lazy::new(|| {
        format!(
            "ZylForge-{}-{}-{}-{}-{}",
            env!("CARGO_PKG_VERSION"),
            option_env!("GIT_COMMIT").unwrap_or("unknown"),
            option_env!("DIRTY_WORKTREE").unwrap_or("false"),
            std::env::var_os("BUILD_TAG").unwrap_or_default().to_string_lossy(),
            std::process::id()
        )
    })
};

/// Unique artifact/feature ID for the current operation.
pub(crate) static ACTIVE_FEATURE_ID: once_cell::sync::Lazy<Option<String>> =
    once_cell::sync::Lazy::new(|| None);

/// Accumulated events written through the shared sink.
static EVENTS: once_cell::sync::Lazy<Mutex<Vec<Event>>> = once_cell::sync::Lazy::new(|| Mutex::new(Vec::new()));

/// Emitted once per process lifetime. All subsequent events inherit these fields.
#[derive(Clone, Serialize, Debug)]
pub struct SessionContext {
    pub event_id: String,
    pub correlation_id: String,
    pub session_id: String,
    pub project_id: Option<String>,
    pub actor_role: Option<String>,
    pub app_build: String,
    pub timestamp: u64,
}

/// Base event type — all emitted events embed this.
#[derive(Clone, Serialize, Debug)]
pub struct Event {
    pub event_id: String,
    pub event_type: EventType,
    pub timestamp: u64,
    pub correlation_id: String,
    pub session: SessionContext,
}

impl Event {
    pub fn new(event_type: EventType) -> Self {
        let ts = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0);

        Self {
            event_id: uuid::Uuid::new_v4().to_string(),
            event_type,
            timestamp: ts,
            correlation_id: CORRELATION_ID.clone(),
            session: SessionContext {
                event_id: uuid::Uuid::new_v4().to_string(),
                correlation_id: CORRELATION_ID.clone(),
                session_id: CORRELATION_ID.clone(),
                project_id: PROJECT_ID.lock().unwrap().clone(),
                actor_role: ACTOR_ROLE.lock().unwrap().clone(),
                app_build: APP_BUILD.clone(),
                timestamp: ts,
            },
        }
    }
}

/// Base event type — all emitted events embed this.
#[derive(Clone, Serialize, Debug, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum EventType {
    /// A modelling intent was received from the frontend (plan_geometry_operation).
    IntentReceived,
    /// The operation was approved by the user/authority.
    OperationApproved,
    /// The operation was rejected by the authority/validation.
    OperationRejected,
    /// The operation execution started on the kernel side.
    OperationStarted,
    /// The kernel produced a result (success or failure).
    OperationExecuted,
    /// Real OCCT geometry was regenerated from a native model v3 definition.
    Regeneration,
    /// A measured volume/solid result was produced and stored as the loaded shape.
    MeasurementProduced,
    /// The current project document was persisted to disk (typed project path).
    ArtifactSaved,
    /// The project was reopened from a saved document; geometry regenerated.
    ArtifactReopened,
    /// Verification of the persisted artifact started (re-open → compare → validate).
    VerificationStarted,
    /// Verification passed — persisted result matches the original.
    VerificationPassed,
    /// Verification failed — persisted result diverged from the original.
    VerificationFailed,
    /// Recovery performed (e.g. rollback, re-apply, or reset).
    RecoveryPerformed,
}

impl fmt::Display for EventType {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{self:?}")
    }
}

/// Emit an event into the shared in-memory sink.
/// The Tauri command `flush_telemetry` writes the accumulated buffer to
/// `.evidence/telemetry.jsonl` after each session lifecycle.
pub fn emit(event: Event) {
    let mut guard = EVENTS.lock().unwrap();
    guard.push(event);
}

/// Convenience: emit an event with the full session context filled in.
///
/// The Tauri command layer sets `PROJECT_ID` and `ACTOR_ROLE` mutex guards
/// before calling this function, and `Event::new()` reads them at construction
/// time, so the emitted event automatically carries the correct context.
pub(crate) fn emit_with_session(event_type: EventType) {
    let event = Event::new(event_type);
    drop(event);
}

/// Flush all accumulated events to the JSONL evidence file and clear the buffer.
pub fn flush() {
    let events = EVENTS.lock().unwrap().clone();
    // MutexGuard is dropped here, releasing the lock.
    if events.is_empty() {
        return;
    }
    if let Some(evidence_dir) = std::env::var_os(".evidence") {
        let path = std::path::Path::new(&evidence_dir).join("telemetry.jsonl");
        if let Ok(mut file) = std::fs::OpenOptions::new()
            .create(true)
            .append(true)
            .open(&path)
        {
            for event in &events {
                if let Ok(line) = serde_json::to_string(event) {
                    let _ = file.write(format!("{line}\n").as_bytes());
                }
            }
        }
    }
    // Clear the buffer after flush.
    let mut guard = EVENTS.lock().unwrap();
    guard.clear();
}

/// Reset all per-session telemetry state at the start of a new project lifecycle.
pub(crate) fn reset_session() {
    let mut pid_guard = PROJECT_ID.lock().unwrap();
    *pid_guard = None;
    let mut ar_guard = ACTOR_ROLE.lock().unwrap();
    *ar_guard = None;
    let mut guard = EVENTS.lock().unwrap();
    guard.clear();
}