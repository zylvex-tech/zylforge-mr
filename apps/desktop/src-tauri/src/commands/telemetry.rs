use tauri::State;
use zylforge_kernel::telemetry;

/// Flush all accumulated telemetry events to the JSONL evidence file.
///
/// This command is typically called by the Tauri frontend at the end of a
/// session lifecycle (e.g. on app shutdown, project close, or explicit
/// "Export Telemetry" action). It writes one JSON line per event to
/// `.evidence/telemetry.jsonl`, relative to the workspace root, and then
/// clears the in-memory buffer.
///
/// Each event contains: event_id, event_type, timestamp, correlation_id,
/// and a session_context embedding project_id, actor_role, app_build, and
/// the event-specific event_id. No provider secrets, API keys, or auth
/// tokens are ever included in any event payload.
#[tauri::command]
pub fn flush_telemetry(_state: State<'_, crate::AppState>) -> Result<String, String> {
    telemetry::flush();
    Ok("telemetry flushed".to_string())
}

/// Set the current engineering project ID for the active session.
///
/// This is called by the project-load command so that every subsequently
/// emitted telemetry event carries the correct project identifier.
#[tauri::command]
pub fn set_project_id(
    _state: State<'_, crate::AppState>,
    project_id: String,
) -> Result<String, String> {
    *telemetry::PROJECT_ID.lock().unwrap() = Some(project_id);
    Ok("project_id set".to_string())
}

/// Set the current actor role from the decision authority context.
///
/// This is called once the operator authenticates their workshop role
/// (operator/engineer/administrator). All subsequent telemetry events
/// will carry this actor_role.
#[tauri::command]
pub fn set_actor_role(_state: State<'_, crate::AppState>, role: String) -> Result<String, String> {
    *telemetry::ACTOR_ROLE.lock().unwrap() = Some(role);
    Ok("actor_role set".to_string())
}
