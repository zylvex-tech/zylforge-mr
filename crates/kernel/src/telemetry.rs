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
    once_cell::sync::Lazy::new(|| uuid::Uuid::new_v4().to_string());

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
            std::env::var_os("BUILD_TAG")
                .unwrap_or_default()
                .to_string_lossy(),
            std::process::id()
        )
    })
};

/// Unique artifact/feature ID for the current operation.
// Session-context API surface: written by the session-context entry points and
// read by Event::new(); reached only through those paths today.
#[allow(dead_code)]
pub(crate) static ACTIVE_FEATURE_ID: once_cell::sync::Lazy<Option<String>> =
    once_cell::sync::Lazy::new(|| None);

/// Accumulated events written through the shared sink.
static EVENTS: once_cell::sync::Lazy<Mutex<Vec<Event>>> =
    once_cell::sync::Lazy::new(|| Mutex::new(Vec::new()));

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
    /// The kernel resolved and validated a proposal. NO execution authorization
    /// exists at this point — the plan still requires a human decision.
    OperationPlanned,
    /// The operation was approved by the user/authority.
    ///
    /// LEGACY: emitted by the pre-ledger flow when a token was issued during
    /// planning. Kept for telemetry-serialization compatibility; new code emits
    /// [`EventType::HumanApproved`] and [`EventType::AuthorizationIssued`].
    OperationApproved,
    /// A human approved the exact native plan (native approval command).
    HumanApproved,
    /// An execution authorization was issued, bound to the approved plan.
    AuthorizationIssued,
    /// A human rejected the proposal (terminal).
    HumanRejected,
    /// The operation was rejected by the authority/validation.
    OperationRejected,
    /// The operation execution started on the kernel side.
    OperationStarted,
    /// The kernel produced a result (success or failure).
    OperationExecuted,
    /// Execution was authorized but the kernel/worker failed. The authorization
    /// is spent; retrying requires a new plan and approval.
    OperationFailed,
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
// Session-context API surface reserved for the IPC layer; reached indirectly
// today.
#[allow(dead_code)]
pub(crate) fn emit_with_session(event_type: EventType) {
    let event = Event::new(event_type);
    let mut guard = EVENTS.lock().unwrap();
    guard.push(event);
}

/// Flush all accumulated events to the JSONL evidence file and clear the buffer.
pub fn flush() {
    let events = EVENTS.lock().unwrap().clone();
    // MutexGuard is dropped here, releasing the lock.
    if events.is_empty() {
        return;
    }
    if let Some(evidence_dir) = std::env::var_os(".evidence") {
        // Create the .evidence directory if it doesn't exist
        let _ = std::fs::create_dir_all(&evidence_dir);
        // Path is already the full path to the file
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
// Session-context API surface: invoked by the project-lifecycle entry points.
#[allow(dead_code)]
pub(crate) fn reset_session() {
    let mut pid_guard = PROJECT_ID.lock().unwrap();
    *pid_guard = None;
    let mut ar_guard = ACTOR_ROLE.lock().unwrap();
    *ar_guard = None;
    let mut guard = EVENTS.lock().unwrap();
    guard.clear();
}

// ---------------------------------------------------------------------------
// Wave C regression tests: telemetry emission/flush contract
//
// All of these tests touch process-global state (the `.evidence` env var and
// the shared EVENTS buffer), so they serialize on ENV_LOCK. Each test uses its
// own isolated temp directory and restores the prior env var value, so no test
// depends on — or pollutes — a real `.evidence` directory.
// ---------------------------------------------------------------------------

#[cfg(test)]
mod telemetry_tests {
    use super::*;
    use std::path::PathBuf;
    use std::sync::Mutex;

    /// Serializes every test in this module: all of them mutate the
    /// process-global `.evidence` env var and the shared EVENTS buffer.
    static ENV_LOCK: Mutex<()> = Mutex::new(());

    /// Create a unique isolated temp directory for one test.
    fn isolated_dir(tag: &str) -> PathBuf {
        let nanos = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let dir =
            std::env::temp_dir().join(format!("zf-telemetry-{tag}-{}-{nanos}", std::process::id()));
        std::fs::create_dir_all(&dir).expect("create isolated temp dir");
        dir
    }

    /// Guard that saves/restores the `.evidence` env var and drains the shared
    /// buffer so each test starts and ends with clean global state.
    struct EnvGuard {
        previous: Option<std::ffi::OsString>,
        _lock: std::sync::MutexGuard<'static, ()>,
    }

    impl EnvGuard {
        fn acquire() -> Self {
            let lock = ENV_LOCK.lock().unwrap_or_else(|e| e.into_inner());
            let previous = std::env::var_os(".evidence");
            EnvGuard {
                previous,
                _lock: lock,
            }
        }

        fn set_evidence_dir(&self, dir: &PathBuf) {
            std::env::set_var(".evidence", dir);
        }

        fn remove_evidence_var(&self) {
            std::env::remove_var(".evidence");
        }
    }

    impl Drop for EnvGuard {
        fn drop(&mut self) {
            match &self.previous {
                Some(value) => std::env::set_var(".evidence", value),
                None => std::env::remove_var(".evidence"),
            }
            EVENTS.lock().unwrap().clear();
        }
    }

    /// The full emission contract:
    /// emit → event enters the buffer → flush → evidence directory exists →
    /// telemetry.jsonl exists → JSONL contains the emitted event → the
    /// event/session fields deserialize with the expected values.
    ///
    /// Regression for the feaf8f3 defect where `emit_with_session` constructed
    /// the event and dropped it without ever inserting it into EVENTS, so
    /// session-path events silently vanished from the evidence trail.
    #[test]
    fn new_lifecycle_events_serialize_with_their_stable_wire_names() {
        let cases = [
            (EventType::OperationPlanned, "operation_planned"),
            (EventType::HumanApproved, "human_approved"),
            (EventType::AuthorizationIssued, "authorization_issued"),
            (EventType::HumanRejected, "human_rejected"),
            (EventType::OperationFailed, "operation_failed"),
            // Legacy wire name preserved for existing telemetry consumers.
            (EventType::OperationApproved, "operation_approved"),
        ];
        for (event_type, expected) in cases {
            let json = serde_json::to_value(Event::new(event_type)).unwrap();
            assert_eq!(json["event_type"], expected);
        }
    }

    #[test]
    fn emitted_event_enters_buffer_then_flush_writes_deserializable_jsonl() {
        let guard = EnvGuard::acquire();
        let temp_dir = isolated_dir("full-contract");
        let evidence_dir = temp_dir.join(".evidence");
        guard.set_evidence_dir(&evidence_dir);

        // Emit one event through the session-convenience path.
        emit_with_session(EventType::IntentReceived);

        // The event MUST be in the shared buffer (the regression: it used to be
        // constructed and dropped without insertion).
        {
            let buffered = EVENTS.lock().unwrap();
            assert_eq!(
                buffered.len(),
                1,
                "emit_with_session must insert exactly one event into EVENTS"
            );
            assert_eq!(buffered[0].event_type, EventType::IntentReceived);
        }

        // Flush writes the buffered event out and drains the buffer.
        flush();
        {
            let buffered = EVENTS.lock().unwrap();
            assert!(buffered.is_empty(), "flush must drain the buffer");
        }

        // The evidence directory and JSONL file must exist after flush.
        assert!(
            evidence_dir.exists(),
            ".evidence directory must be created by flush()"
        );
        assert!(evidence_dir.is_dir(), ".evidence must be a directory");
        let telemetry_path = evidence_dir.join("telemetry.jsonl");
        assert!(
            telemetry_path.exists(),
            "telemetry.jsonl must be created by flush()"
        );

        // The JSONL must contain exactly the emitted event, deserializable into
        // the expected event/session field structure.
        let content = std::fs::read_to_string(&telemetry_path).expect("read telemetry.jsonl");
        let lines: Vec<&str> = content.lines().filter(|l| !l.is_empty()).collect();
        assert_eq!(
            lines.len(),
            1,
            "exactly one emitted event must be in the JSONL"
        );

        let record: serde_json::Value =
            serde_json::from_str(lines[0]).expect("each JSONL line must deserialize as JSON");
        assert_eq!(record["event_type"], "intent_received");
        assert!(
            record["event_id"]
                .as_str()
                .map(|s| !s.is_empty())
                .unwrap_or(false),
            "event_id must be a non-empty string"
        );
        assert!(
            record["timestamp"].as_u64().unwrap_or(0) > 0,
            "timestamp must be a positive epoch value"
        );

        // Session sub-object must carry the context fields.
        let session = &record["session"];
        assert_eq!(
            session["session_id"], record["correlation_id"],
            "session_id is the per-process correlation id"
        );
        assert_eq!(session["correlation_id"], record["correlation_id"]);
        assert!(
            session["event_id"]
                .as_str()
                .map(|s| !s.is_empty())
                .unwrap_or(false),
            "session event_id must be a non-empty string"
        );
        assert!(
            session["app_build"]
                .as_str()
                .map(|s| !s.is_empty())
                .unwrap_or(false),
            "app_build must be a non-empty string"
        );
        assert!(
            session["timestamp"].as_u64().unwrap_or(0) > 0,
            "session timestamp must be positive"
        );
        // project_id / actor_role default to null when the Tauri layer has not set them.
        assert!(session["project_id"].is_null() || session["project_id"].is_string());
        assert!(session["actor_role"].is_null() || session["actor_role"].is_string());

        std::fs::remove_dir_all(&temp_dir).ok();
    }

    /// Multiple events accumulate in order and successive flushes APPEND to the
    /// same telemetry.jsonl (never truncate prior evidence).
    #[test]
    fn multiple_events_append_across_flushes_in_order() {
        let guard = EnvGuard::acquire();
        let temp_dir = isolated_dir("append-contract");
        let evidence_dir = temp_dir.join(".evidence");
        guard.set_evidence_dir(&evidence_dir);

        emit_with_session(EventType::IntentReceived);
        emit_with_session(EventType::OperationApproved);
        flush();

        emit_with_session(EventType::OperationExecuted);
        flush();

        let telemetry_path = evidence_dir.join("telemetry.jsonl");
        let content = std::fs::read_to_string(&telemetry_path).expect("read telemetry.jsonl");
        let types: Vec<serde_json::Value> = content
            .lines()
            .filter(|l| !l.is_empty())
            .map(|l| {
                serde_json::from_str::<serde_json::Value>(l).expect("valid JSONL line")
                    ["event_type"]
                    .clone()
            })
            .collect();
        assert_eq!(
            types,
            vec![
                serde_json::Value::String("intent_received".into()),
                serde_json::Value::String("operation_approved".into()),
                serde_json::Value::String("operation_executed".into()),
            ],
            "append-mode flushes must preserve all events in emission order"
        );

        std::fs::remove_dir_all(&temp_dir).ok();
    }

    /// Without a configured sink, flush writes no file. Current contract: the
    /// buffer is still drained (events are dropped rather than retried).
    #[test]
    fn flush_without_evidence_env_var_writes_no_file() {
        let guard = EnvGuard::acquire();
        let temp_dir = isolated_dir("no-env-var");
        guard.remove_evidence_var();

        emit_with_session(EventType::IntentReceived);
        flush();

        assert!(
            !temp_dir.join(".evidence").exists(),
            "no directory may be created when the .evidence env var is unset"
        );
        assert!(
            EVENTS.lock().unwrap().is_empty(),
            "current contract: flush drains the buffer even without a configured sink"
        );

        std::fs::remove_dir_all(&temp_dir).ok();
    }

    /// An empty buffer must not create any file system state.
    #[test]
    fn flush_with_empty_buffer_creates_nothing() {
        let guard = EnvGuard::acquire();
        let temp_dir = isolated_dir("empty-buffer");
        let evidence_dir = temp_dir.join(".evidence");
        guard.set_evidence_dir(&evidence_dir);

        flush();

        assert!(
            !evidence_dir.exists(),
            "flush with an empty buffer must not create the evidence directory"
        );

        std::fs::remove_dir_all(&temp_dir).ok();
    }
}
