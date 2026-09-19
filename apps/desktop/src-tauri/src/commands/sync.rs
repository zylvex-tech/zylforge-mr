use crate::AppState;
use tauri::State;
use zylforge_kernel::sync::{LocalFileBackend, SyncBackend};

/// Generate a CRDT sync patch from the session sync engine.
///
/// Returns the Automerge document bytes as a number array so the frontend can
/// push them to a local file or HTTP backend.
#[tauri::command]
pub fn get_project_data_for_sync(state: State<'_, AppState>) -> Result<Vec<u8>, String> {
    let mut engine = state.sync_engine.lock().map_err(|e| e.to_string())?;
    engine.generate_patch().map_err(|e| e.to_string())
}

/// Push a CRDT sync patch to a local file backend.
///
/// The `data` is the Automerge document bytes (from
/// `get_project_data_for_sync`) and `path` is the target file path on a USB
/// drive or shared folder.
#[tauri::command]
pub fn sync_local_file_push(path: String, data: Vec<u8>) -> Result<(), String> {
    let backend = LocalFileBackend::new(&path);
    backend.push(&data).map_err(|e| e.to_string())
}

/// Pull a CRDT sync patch from a local file backend.
///
/// Returns `null` when the file does not exist yet (first sync).
#[tauri::command]
pub fn sync_local_file_pull(path: String) -> Result<Option<Vec<u8>>, String> {
    let backend = LocalFileBackend::new(&path);
    backend.pull().map_err(|e| e.to_string())
}

/// Apply an incoming CRDT sync patch to the session sync engine.
///
/// Merges the remote Automerge document into the local document — this is
/// conflict-free by design (CRDT).
#[tauri::command]
pub fn apply_sync_data(
    state: State<'_, AppState>,
    data: Vec<u8>,
) -> Result<(), String> {
    let mut engine = state.sync_engine.lock().map_err(|e| e.to_string())?;
    engine.apply_patch(&data).map_err(|e| e.to_string())
}
