#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use sha2::{Digest, Sha256};
use std::fs::{self, File, OpenOptions};
use std::io::{BufReader, Read, Write};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, Manager, State};
use zylforge_kernel::ai::provider::AiProvider;
use zylforge_kernel::{
    ai::{provider::ProviderStatus, AiRuntime},
    approval::ApprovalAuthority,
    constraint::EvaluationSet,
    decision::{
        DecisionAction, DecisionAuthority, DecisionLog, DecisionProjectContext, DecisionSnapshot,
    },
    geometry::{isolated_parser::ShapeData, EdgeData, FaceData, GeometryEngine, ShapeHandle},
    institution::{
        authorize as institution_authorize_action, ActionRequest as InstitutionActionRequest,
        AuditChain, AuditRecord, SafetyPolicy, SystemRole,
    },
    init as kernel_init,
    measurement,
    plan::ApprovedOperation,
};
mod credential;

/// The Phase 7 session project context: which project the desktop session is
/// currently bound to. Set when a project document is saved or opened. The
/// authoritative source-geometry fingerprint is computed natively from the
/// loaded shape's source file at decision-record time — never supplied by the
/// renderer.
#[derive(Debug, Clone)]
struct SessionProjectContext {
    project_id: String,
}

struct AppState {
    geometry: Mutex<GeometryEngine>,
    ai: Arc<Mutex<AiRuntime>>,
    loaded_shape: Mutex<Option<ShapeHandle>>,
    /// Phase 2A stateful document: persists created/transformed bodies across
    /// chat turns so "translate the active body" operates on what was built
    /// earlier, not a fresh empty scene.
    geometry_document: Mutex<zylforge_kernel::plan::GeometryDocument>,
    approval_authority: ApprovalAuthority,
    /// Phase 5: the native engineering-decision authority context (current
    /// human role). The role is NEVER taken from a decision payload — only from
    /// this context, established through the authority lifecycle command.
    decision_authority: Mutex<DecisionAuthority>,
    /// Phase 7: the session project context (project id of the last saved /
    /// opened project). None when no project document is active this session.
    session_project: Mutex<Option<SessionProjectContext>>,
    /// The student model of record: the persisted feature list each authored feature
    /// appends to. Kept in the native layer so the renderer cannot rewrite
    /// provenance — it can only request that a feature be authored, and the kernel
    /// decides what origin gets stamped.
    session_model: Mutex<zylforge_kernel::model::Model>,
}

#[tauri::command]
fn get_kernel_status() -> String {
    "ZylForge Kernel v0.1.0 | OCCT 8.0.0 geometry engine (real, not mock)".to_string()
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

/// Serialize a kernel [`ShapeHandle`] into the structured JSON the frontend
/// consumes (source_file, measured facts, entity topology, mesh).
fn serialize_shape(shape: &ShapeHandle, volume: f64) -> Result<String, String> {
    let faces = shape
        .faces
        .iter()
        .map(|face| {
            serde_json::json!({
                "id": face.id.to_string(),
                "edge_ids": face.edge_ids.iter().map(u64::to_string).collect::<Vec<_>>(),
            })
        })
        .collect::<Vec<_>>();
    let edges = shape
        .edges
        .iter()
        .map(|edge| {
            serde_json::json!({
                "id": edge.id.to_string(),
                "start_mm": edge.start_mm,
                "end_mm": edge.end_mm,
                "is_closed": edge.is_closed,
                "length_mm": edge.length_mm,
                "polyline_mm": edge.polyline_mm,
            })
        })
        .collect::<Vec<_>>();
    let mesh_edges = shape
        .mesh
        .edges
        .iter()
        .map(|edge| {
            serde_json::json!({
                "id": edge.id.to_string(),
                "points_mm": edge.points_mm,
            })
        })
        .collect::<Vec<_>>();
    // Structured JSON so the UI renders real kernel values (watertight, face/
    // edge counts) instead of parsing a formatted string. Same command, same
    // signature — the payload is the only change.
    serde_json::to_string(&serde_json::json!({
        "source_file": shape.source_file,
        "volume_mm3": volume,
        "area_mm2": shape.area_mm2,
        "center_mm": shape.center_mm,
        "bounding_box_mm": shape.bounding_box_mm,
        "is_valid": shape.is_valid,
        "is_watertight": shape.is_watertight,
        "face_count": shape.face_count,
        "edge_count": shape.edge_count,
        "faces": faces,
        "edges": edges,
        "mesh": {
            "schema_version": shape.mesh.schema_version,
            "vertices": shape.mesh.vertices,
            "normals": shape.mesh.normals,
            "indices": shape.mesh.indices,
            "face_ids": shape.mesh.face_ids.iter().map(u64::to_string).collect::<Vec<_>>(),
            "edges": mesh_edges,
            "bounds_mm": shape.mesh.bounds_mm,
        },
        "topology": &shape.topology,
    }))
    .map_err(|e| e.to_string())
}

/// Serialize raw isolated-worker plain data into the SAME JSON shape as
/// [`serialize_shape`], so a created primitive (which never materializes a
/// `ShapeHandle` in the parent) renders identically to a loaded STEP file.
/// Derived validity is recomputed from the authoritative topology, exactly as
/// `ShapeHandle::from_shape_data` does.
fn serialize_shape_data(data: &ShapeData) -> Result<String, String> {
    let handle = ShapeHandle::from_shape_data(data.clone());
    serialize_shape(&handle, handle.volume_mm3)
}

const MAX_PROJECT_BYTES: usize = 10 * 1024 * 1024;
const PROJECT_SCHEMA_V1: u64 = 1;
const PROJECT_SCHEMA_CURRENT: u64 = 2;
const MAX_RECENT_PROJECTS: usize = 20;
const RECENT_PROJECTS_SCHEMA: u64 = 1;
const MAX_RECOVERY_BYTES: usize = 5 * 1024 * 1024;
const RECOVERY_SCHEMA: u64 = 1;

fn project_error(code: &str, message: impl Into<String>) -> String {
    serde_json::json!({ "code": code, "message": message.into() }).to_string()
}

fn classify_project_error(message: String) -> String {
    let code = if message.contains("source STEP file does not exist") {
        "MODEL_NOT_FOUND"
    } else if message.contains("does not exist") || message.contains("could not read project file")
    {
        "PROJECT_NOT_FOUND"
    } else if message.contains("not valid JSON") {
        "PROJECT_CORRUPT"
    } else if message.contains("unsupported project schema")
        || message.contains("schema 2 is missing")
    {
        "PROJECT_UNSUPPORTED_VERSION"
    } else if message.contains("permission") || message.contains("Access is denied") {
        "PROJECT_PERMISSION_DENIED"
    } else if message.contains("already exists") {
        "PROJECT_OVERWRITE_REJECTED"
    } else if message.contains("source") || message.contains("project path") {
        "PROJECT_INVALID"
    } else {
        "PROJECT_OPERATION_FAILED"
    };
    project_error(code, message)
}

#[derive(Clone, Debug, serde::Deserialize, serde::Serialize)]
struct RecentProjectEntry {
    project_id: String,
    display_name: String,
    path: String,
    last_opened_unix_ms: u128,
    schema_version: u64,
}

#[derive(Debug, serde::Deserialize, serde::Serialize)]
struct RecentProjectStore {
    schema_version: u64,
    entries: Vec<RecentProjectEntry>,
}

fn recovery_project_id(parsed: &serde_json::Value) -> Result<&str, String> {
    parsed
        .get("project_id")
        .and_then(serde_json::Value::as_str)
        .filter(|value| {
            !value.is_empty()
                && value.len() <= 128
                && value
                    .bytes()
                    .all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_')
        })
        .ok_or_else(|| "recovery snapshot has an invalid project_id".to_string())
}

fn validate_recovery_snapshot(document: &str) -> Result<serde_json::Value, String> {
    if document.len() > MAX_RECOVERY_BYTES {
        return Err("recovery snapshot exceeds the 5 MiB limit".to_string());
    }
    let parsed: serde_json::Value = serde_json::from_str(document)
        .map_err(|_| "recovery snapshot is not valid JSON".to_string())?;
    if parsed
        .get("schema_version")
        .and_then(serde_json::Value::as_u64)
        != Some(RECOVERY_SCHEMA)
    {
        return Err("unsupported recovery schema version".to_string());
    }
    recovery_project_id(&parsed)?;
    for field in [
        "source_path",
        "saved_at",
        "application_version",
        "dirty_state",
    ] {
        if parsed
            .get(field)
            .and_then(serde_json::Value::as_str)
            .is_none_or(str::is_empty)
        {
            return Err(format!("recovery snapshot is missing {field}"));
        }
    }
    if !matches!(
        parsed
            .get("dirty_state")
            .and_then(serde_json::Value::as_str),
        Some("DIRTY" | "RECOVERABLE")
    ) {
        return Err("recovery snapshot has an invalid dirty_state".to_string());
    }
    Ok(parsed)
}

fn recovery_directory(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map(|path| path.join("recovery"))
        .map_err(|e| format!("could not resolve recovery directory: {e}"))
}

fn recovery_path(directory: &Path, project_id: &str) -> PathBuf {
    directory.join(format!("{project_id}.recovery.json"))
}

fn read_recovery_entries(directory: &Path) -> Vec<serde_json::Value> {
    let Ok(entries) = fs::read_dir(directory) else {
        return Vec::new();
    };
    let mut snapshots = entries
        .filter_map(Result::ok)
        .filter(|entry| entry.path().extension().and_then(|value| value.to_str()) == Some("json"))
        .filter_map(|entry| fs::read_to_string(entry.path()).ok())
        .filter_map(|contents| validate_recovery_snapshot(&contents).ok())
        .collect::<Vec<_>>();
    snapshots.sort_by(|a, b| {
        b.get("saved_at")
            .and_then(serde_json::Value::as_str)
            .cmp(&a.get("saved_at").and_then(serde_json::Value::as_str))
    });
    snapshots.truncate(MAX_RECENT_PROJECTS);
    snapshots
}

fn corrupt_recovery_count(directory: &Path) -> usize {
    let Ok(entries) = fs::read_dir(directory) else {
        return 0;
    };
    entries
        .filter_map(Result::ok)
        .filter(|entry| entry.path().extension().and_then(|value| value.to_str()) == Some("json"))
        .filter(|entry| {
            fs::read_to_string(entry.path())
                .ok()
                .and_then(|contents| validate_recovery_snapshot(&contents).ok())
                .is_none()
        })
        .count()
}

fn write_recovery_snapshot_path(
    directory: &Path,
    parsed: &serde_json::Value,
) -> Result<(), String> {
    fs::create_dir_all(directory)
        .map_err(|e| format!("could not create recovery directory: {e}"))?;
    let project_id = recovery_project_id(parsed)?;
    let path = recovery_path(directory, project_id);
    let temp = PathBuf::from(format!("{}.{}.tmp", path.display(), std::process::id()));
    let bytes = serde_json::to_vec_pretty(parsed)
        .map_err(|e| format!("could not serialize recovery snapshot: {e}"))?;
    let mut file = OpenOptions::new()
        .write(true)
        .create(true)
        .truncate(true)
        .open(&temp)
        .map_err(|e| format!("could not create recovery temporary file: {e}"))?;
    file.write_all(&bytes)
        .map_err(|e| format!("could not write recovery snapshot: {e}"))?;
    file.sync_all()
        .map_err(|e| format!("could not flush recovery snapshot: {e}"))?;
    drop(file);
    let backup = PathBuf::from(format!("{}.bak", path.display()));
    let result = if path.exists() {
        replace_file_with_backup(&path, &temp, &backup)
    } else {
        fs::rename(&temp, &path).map_err(|e| format!("could not finalize recovery snapshot: {e}"))
    };
    if result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    result
}

fn unix_time_ms() -> u128 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis()
}

fn read_recent_projects(path: &Path) -> Vec<RecentProjectEntry> {
    let Ok(contents) = fs::read_to_string(path) else {
        return Vec::new();
    };
    let Ok(store) = serde_json::from_str::<RecentProjectStore>(&contents) else {
        return Vec::new();
    };
    if store.schema_version != RECENT_PROJECTS_SCHEMA {
        return Vec::new();
    }
    store
        .entries
        .into_iter()
        .filter(|entry| {
            !entry.project_id.is_empty()
                && !entry.display_name.is_empty()
                && has_project_extension(Path::new(&entry.path))
                && Path::new(&entry.path).is_file()
        })
        .take(MAX_RECENT_PROJECTS)
        .collect()
}

#[cfg(windows)]
fn replace_file_with_backup(path: &Path, temp: &Path, backup: &Path) -> Result<(), String> {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::Storage::FileSystem::{ReplaceFileW, REPLACEFILE_WRITE_THROUGH};

    let wide = |value: &Path| {
        value
            .as_os_str()
            .encode_wide()
            .chain(std::iter::once(0))
            .collect::<Vec<_>>()
    };
    let path_wide = wide(path);
    let temp_wide = wide(temp);
    let backup_wide = wide(backup);
    // ReplaceFileW refuses to replace an existing backup destination. Removing
    // only the stale backup leaves the authoritative store intact if the OS
    // replacement itself fails.
    if backup.exists() {
        fs::remove_file(backup)
            .map_err(|e| format!("could not rotate recent-project backup: {e}"))?;
    }
    let replaced = unsafe {
        ReplaceFileW(
            path_wide.as_ptr(),
            temp_wide.as_ptr(),
            backup_wide.as_ptr(),
            REPLACEFILE_WRITE_THROUGH,
            std::ptr::null_mut(),
            std::ptr::null_mut(),
        )
    };
    if replaced == 0 {
        return Err(format!(
            "could not atomically replace recent projects: {}",
            std::io::Error::last_os_error()
        ));
    }
    Ok(())
}

#[cfg(not(windows))]
fn replace_file_with_backup(path: &Path, temp: &Path, backup: &Path) -> Result<(), String> {
    fs::copy(path, backup).map_err(|e| format!("could not back up recent projects: {e}"))?;
    fs::rename(temp, path).map_err(|e| format!("could not finalize recent projects: {e}"))
}

fn write_recent_projects(path: &Path, entries: &[RecentProjectEntry]) -> Result<(), String> {
    let parent = path
        .parent()
        .ok_or_else(|| "recent-project store has no parent directory".to_string())?;
    fs::create_dir_all(parent)
        .map_err(|e| format!("could not create recent-project directory: {e}"))?;
    let store = RecentProjectStore {
        schema_version: RECENT_PROJECTS_SCHEMA,
        entries: entries.iter().take(MAX_RECENT_PROJECTS).cloned().collect(),
    };
    let bytes = serde_json::to_vec_pretty(&store)
        .map_err(|e| format!("could not serialize recent projects: {e}"))?;
    let temp = PathBuf::from(format!("{}.{}.tmp", path.display(), std::process::id()));
    let mut file = OpenOptions::new()
        .write(true)
        .create(true)
        .truncate(true)
        .open(&temp)
        .map_err(|e| format!("could not create recent-project temporary file: {e}"))?;
    file.write_all(&bytes)
        .map_err(|e| format!("could not write recent projects: {e}"))?;
    file.sync_all()
        .map_err(|e| format!("could not flush recent projects: {e}"))?;
    drop(file);
    let backup = PathBuf::from(format!("{}.bak", path.display()));
    let result = if path.exists() {
        replace_file_with_backup(path, &temp, &backup)
    } else {
        fs::rename(&temp, path).map_err(|e| format!("could not finalize recent projects: {e}"))
    };
    if result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    result
}

fn record_recent_project(
    store_path: &Path,
    project_path: &Path,
    document: &serde_json::Value,
) -> Result<(), String> {
    let canonical = project_path
        .canonicalize()
        .map_err(|e| format!("could not resolve saved project path: {e}"))?;
    let project_id = document
        .get("project_id")
        .and_then(serde_json::Value::as_str)
        .filter(|value| !value.is_empty())
        .ok_or_else(|| "project document is missing project_id".to_string())?;
    let display_name = document
        .get("project_name")
        .and_then(serde_json::Value::as_str)
        .filter(|value| !value.is_empty())
        .ok_or_else(|| "project document is missing project_name".to_string())?;
    let schema_version = supported_project_schema(document)?;
    let canonical_text = canonical.to_string_lossy().into_owned();
    let mut entries = read_recent_projects(store_path);
    entries.retain(|entry| entry.project_id != project_id && entry.path != canonical_text);
    entries.insert(
        0,
        RecentProjectEntry {
            project_id: project_id.to_string(),
            display_name: display_name.to_string(),
            path: canonical_text,
            last_opened_unix_ms: unix_time_ms(),
            schema_version,
        },
    );
    write_recent_projects(store_path, &entries)
}

fn recent_projects_path(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map(|path| path.join("recent-projects.json"))
        .map_err(|e| format!("could not resolve application data directory: {e}"))
}

fn supported_project_schema(parsed: &serde_json::Value) -> Result<u64, String> {
    let schema_version = parsed
        .get("schema_version")
        .and_then(serde_json::Value::as_u64)
        .ok_or_else(|| "project document is missing schema_version".to_string())?;
    match schema_version {
        PROJECT_SCHEMA_V1 => Ok(PROJECT_SCHEMA_V1),
        PROJECT_SCHEMA_CURRENT => {
            for field in ["project_id", "project_name", "created_at", "modified_at"] {
                if parsed
                    .get(field)
                    .and_then(serde_json::Value::as_str)
                    .is_none_or(str::is_empty)
                {
                    return Err(format!("project schema 2 is missing {field}"));
                }
            }
            Ok(PROJECT_SCHEMA_CURRENT)
        }
        _ => Err("unsupported project schema version".to_string()),
    }
}

fn has_project_extension(path: &Path) -> bool {
    path.to_string_lossy()
        .to_ascii_lowercase()
        .ends_with(".zylforge.json")
}

fn has_step_extension(path: &Path) -> bool {
    matches!(
        path.extension()
            .and_then(|ext| ext.to_str())
            .map(str::to_ascii_lowercase)
            .as_deref(),
        Some("step" | "stp")
    )
}

fn validated_existing_step_path(path: &Path) -> Result<PathBuf, String> {
    // Resolve relative paths against the working directory, matching the
    // export handler's behaviour so "C:/exports/box.step" works regardless of
    // how the user types it.
    let absolute = if path.is_absolute() {
        path.to_path_buf()
    } else {
        std::env::current_dir()
            .map_err(|e| format!("could not resolve working directory: {e}"))?
            .join(path)
    };
    if !has_step_extension(&absolute) {
        return Err("STEP path must end with .step or .stp".to_string());
    }
    let resolved = absolute
        .canonicalize()
        .map_err(|e| format!("could not resolve STEP path: {e}"))?;
    if !resolved.is_file() {
        return Err("STEP path is not a regular file".to_string());
    }
    Ok(resolved)
}

fn sha256_file(path: &Path) -> Result<String, String> {
    let file = File::open(path).map_err(|e| format!("could not open source STEP file: {e}"))?;
    let mut reader = BufReader::new(file);
    let mut hasher = Sha256::new();
    let mut buffer = [0_u8; 64 * 1024];
    loop {
        let read = reader
            .read(&mut buffer)
            .map_err(|e| format!("could not fingerprint source STEP file: {e}"))?;
        if read == 0 {
            break;
        }
        hasher.update(&buffer[..read]);
    }
    Ok(format!("{:x}", hasher.finalize()))
}

fn validated_source_path(project_path: &Path, source_path: &str) -> Result<PathBuf, String> {
    let source = PathBuf::from(source_path);
    let resolved = if source.is_absolute() {
        source
    } else {
        project_path
            .parent()
            .ok_or_else(|| "project path has no parent directory".to_string())?
            .join(source)
    };
    if !has_step_extension(&resolved) {
        return Err("project source_path must reference a .step or .stp file".to_string());
    }
    if !resolved.is_file() {
        return Err("source STEP file does not exist or is not a regular file".to_string());
    }
    Ok(resolved)
}

/// Persist a brand-new project without exposing a partially written document.
/// This first-save path refuses to overwrite an existing file. It is exercised
/// by the test suite; the desktop first-save flow currently routes through the
/// file dialog command layer, so the production build does not call it directly.
#[cfg_attr(not(test), allow(dead_code))]
fn atomic_create_project(path: &Path, document: &str) -> Result<(), String> {
    if !has_project_extension(path) {
        return Err("project path must end with .zylforge.json".to_string());
    }
    if document.len() > MAX_PROJECT_BYTES {
        return Err("project document exceeds the 10 MiB limit".to_string());
    }
    let parsed: serde_json::Value = serde_json::from_str(document)
        .map_err(|_| "project document is not valid JSON".to_string())?;
    supported_project_schema(&parsed)?;
    let source_path = parsed
        .get("source_path")
        .and_then(serde_json::Value::as_str)
        .unwrap_or("");
    if source_path.is_empty() {
        return Err("project document is missing source_path".to_string());
    }
    let parent = path
        .parent()
        .ok_or_else(|| "project path has no parent directory".to_string())?;
    if !parent.is_dir() {
        return Err("project parent directory does not exist".to_string());
    }
    if path.exists() {
        return Err(
            "project already exists; overwrite is disabled for this first save path".to_string(),
        );
    }
    let persisted = document.to_string();
    let temp = PathBuf::from(format!("{}.{}.tmp", path.display(), std::process::id()));
    let result = (|| {
        let mut file = OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&temp)
            .map_err(|e| format!("could not create temporary project file: {e}"))?;
        file.write_all(persisted.as_bytes())
            .map_err(|e| format!("could not write project file: {e}"))?;
        file.sync_all()
            .map_err(|e| format!("could not flush project file: {e}"))?;
        fs::rename(&temp, path).map_err(|e| format!("could not finalize project file: {e}"))
    })();
    if result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    result
}

/// Persist an existing project without exposing a partially written document.
/// The previous file is copied to a sibling `.bak` before replacement so a
/// failed or interrupted save leaves a recoverable prior version.
fn atomic_replace_project(path: &Path, document: &str) -> Result<(), String> {
    if !has_project_extension(path) {
        return Err("project path must end with .zylforge.json".to_string());
    }
    if document.len() > MAX_PROJECT_BYTES {
        return Err("project document exceeds the 10 MiB limit".to_string());
    }
    let parsed: serde_json::Value = serde_json::from_str(document)
        .map_err(|_| "project document is not valid JSON".to_string())?;
    supported_project_schema(&parsed)?;
    if parsed
        .get("source_path")
        .and_then(serde_json::Value::as_str)
        .is_none_or(str::is_empty)
    {
        return Err("project document is missing source_path".to_string());
    }
    let parent = path
        .parent()
        .ok_or_else(|| "project path has no parent directory".to_string())?;
    if !parent.is_dir() {
        return Err("project parent directory does not exist".to_string());
    }

    let temp = PathBuf::from(format!("{}.{}.tmp", path.display(), std::process::id()));
    let backup = PathBuf::from(format!("{}.bak", path.display()));
    let result = (|| {
        let mut file = OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&temp)
            .map_err(|e| format!("could not create temporary project file: {e}"))?;
        file.write_all(document.as_bytes())
            .map_err(|e| format!("could not write project file: {e}"))?;
        file.sync_all()
            .map_err(|e| format!("could not flush project file: {e}"))?;

        if path.exists() {
            fs::copy(path, &backup).map_err(|e| format!("could not create project backup: {e}"))?;
            fs::remove_file(path)
                .map_err(|e| format!("could not prepare project replacement: {e}"))?;
        }
        fs::rename(&temp, path).map_err(|e| {
            if backup.exists() && !path.exists() {
                let _ = fs::copy(&backup, path);
            }
            format!("could not finalize project file: {e}")
        })
    })();
    if result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    result
}

#[derive(Debug, serde::Serialize)]
struct ProjectOpenResult {
    schema_version: u64,
    project_path: String,
    source_path: String,
    source_file: String,
    source_status: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    saved_fingerprint: Option<String>,
    current_fingerprint: String,
    project_document: serde_json::Value,
}

fn open_project_path(path: &Path) -> Result<ProjectOpenResult, String> {
    if !has_project_extension(path) {
        return Err("project path must end with .zylforge.json".to_string());
    }
    let metadata =
        fs::metadata(path).map_err(|e| format!("could not read project file metadata: {e}"))?;
    if !metadata.is_file() {
        return Err("project path is not a regular file".to_string());
    }
    if metadata.len() > MAX_PROJECT_BYTES as u64 {
        return Err("project document exceeds the 10 MiB limit".to_string());
    }
    let document =
        fs::read_to_string(path).map_err(|e| format!("could not read project file: {e}"))?;
    let parsed: serde_json::Value = serde_json::from_str(&document)
        .map_err(|_| "project document is not valid JSON".to_string())?;
    let schema_version = supported_project_schema(&parsed)?;
    let source_path = parsed
        .get("source_path")
        .and_then(serde_json::Value::as_str)
        .filter(|value| !value.is_empty())
        .ok_or_else(|| "project document is missing source_path".to_string())?;
    let saved_fingerprint = match parsed.get("source_fingerprint") {
        None => None,
        Some(value) => {
            let fingerprint = value
                .as_object()
                .ok_or_else(|| "project source_fingerprint must be an object".to_string())?;
            if fingerprint
                .get("algorithm")
                .and_then(serde_json::Value::as_str)
                != Some("sha256")
            {
                return Err("project fingerprint algorithm must be sha256".to_string());
            }
            Some(
                fingerprint
                    .get("digest")
                    .and_then(serde_json::Value::as_str)
                    .filter(|digest| {
                        digest.len() == 64 && digest.bytes().all(|byte| byte.is_ascii_hexdigit())
                    })
                    .ok_or_else(|| "project source fingerprint is invalid".to_string())?,
            )
        }
    };
    let source = validated_source_path(path, source_path)?;
    let current_fingerprint = sha256_file(&source)?;
    let source_file = parsed
        .get("source_file")
        .and_then(serde_json::Value::as_str)
        .filter(|value| !value.is_empty())
        .map(str::to_owned)
        .or_else(|| {
            source
                .file_name()
                .and_then(|name| name.to_str())
                .map(str::to_owned)
        })
        .unwrap_or_else(|| "source.step".to_string());

    Ok(ProjectOpenResult {
        schema_version,
        project_path: path.to_string_lossy().into_owned(),
        source_path: source.to_string_lossy().into_owned(),
        source_file,
        source_status: match saved_fingerprint {
            Some(saved) if saved.eq_ignore_ascii_case(&current_fingerprint) => "verified",
            Some(_) => "changed",
            None => "unverified",
        },
        saved_fingerprint: saved_fingerprint.map(str::to_ascii_lowercase),
        current_fingerprint,
        project_document: parsed,
    })
}

/// Update the Phase 7 session project context from a project document's
/// `project_id` (when present). A document without a project id leaves the
/// session context unchanged.
fn set_session_project_from_document(state: &AppState, document: &serde_json::Value) {
    let project_id = document
        .get("project_id")
        .and_then(serde_json::Value::as_str)
        .map(str::to_owned)
        .filter(|id| !id.is_empty());
    let mut session = state.session_project.lock().expect("session project lock");
    *session = project_id.map(|project_id| SessionProjectContext { project_id });
}

#[tauri::command]
fn save_project_file(
    app: AppHandle,
    state: State<'_, AppState>,
    path: String,
    document: String,
) -> Result<(), String> {
    save_project_path(Path::new(&path), &document).map_err(classify_project_error)?;
    if let Ok(parsed) = serde_json::from_str::<serde_json::Value>(&document) {
        set_session_project_from_document(state.inner(), &parsed);
        if let Ok(recent_path) = recent_projects_path(&app) {
            let _ = record_recent_project(&recent_path, Path::new(&path), &parsed);
        }
    }
    Ok(())
}

fn save_project_path(project_path: &Path, document: &str) -> Result<(), String> {
    let mut parsed: serde_json::Value = serde_json::from_str(document)
        .map_err(|_| "project document is not valid JSON".to_string())?;
    let source_path = parsed
        .get("source_path")
        .and_then(serde_json::Value::as_str)
        .unwrap_or("");
    let source = validated_source_path(project_path, source_path)?;
    let digest = sha256_file(&source)?;
    parsed["source_fingerprint"] = serde_json::json!({
        "algorithm": "sha256",
        "digest": digest,
    });
    // Phase 7: stamp the authoritative source digest onto every persisted
    // measurement/validation record. The renderer never knows the fingerprint —
    // the native save layer is the sole authority for source identity. Records
    // written by older builds (empty fingerprint) are upgraded on the next save.
    for record in parsed
        .get_mut("measurements")
        .and_then(serde_json::Value::as_array_mut)
        .into_iter()
        .flatten()
    {
        if let Some(evidence) = record.get_mut("kernelEvidence") {
            evidence["sourceFingerprint"] = serde_json::Value::String(digest.clone());
        }
    }
    for record in parsed
        .get_mut("validation")
        .and_then(serde_json::Value::as_array_mut)
        .into_iter()
        .flatten()
    {
        record["sourceFingerprint"] = serde_json::Value::String(digest.clone());
    }
    let enriched = serde_json::to_string_pretty(&parsed)
        .map_err(|e| format!("could not serialize project document: {e}"))?;
    atomic_replace_project(project_path, &enriched)
}

#[tauri::command]
fn open_project_file(
    app: AppHandle,
    state: State<'_, AppState>,
    path: String,
) -> Result<String, String> {
    let result = open_project_path(Path::new(&path)).map_err(classify_project_error)?;
    set_session_project_from_document(state.inner(), &result.project_document);
    if let Ok(recent_path) = recent_projects_path(&app) {
        let _ = record_recent_project(&recent_path, Path::new(&path), &result.project_document);
    }
    serde_json::to_string(&result)
        .map_err(|e| project_error("PROJECT_OPERATION_FAILED", e.to_string()))
}

#[tauri::command]
fn list_recent_projects(app: AppHandle) -> Result<String, String> {
    let path = recent_projects_path(&app)?;
    let entries = read_recent_projects(&path);
    write_recent_projects(&path, &entries)?;
    serde_json::to_string(&entries)
        .map_err(|e| project_error("PROJECT_OPERATION_FAILED", e.to_string()))
}

#[tauri::command]
fn remove_recent_project(app: AppHandle, project_id: String) -> Result<(), String> {
    let path = recent_projects_path(&app)?;
    let mut entries = read_recent_projects(&path);
    entries.retain(|entry| entry.project_id != project_id);
    write_recent_projects(&path, &entries)
}

#[tauri::command]
fn clear_recent_projects(app: AppHandle) -> Result<(), String> {
    let path = recent_projects_path(&app)?;
    if path.exists() {
        fs::remove_file(path).map_err(|e| format!("could not clear recent projects: {e}"))?;
    }
    Ok(())
}

#[tauri::command]
fn write_recovery_snapshot(app: AppHandle, document: String) -> Result<(), String> {
    let mut parsed =
        validate_recovery_snapshot(&document).map_err(|e| project_error("RECOVERY_INVALID", e))?;
    let source_path = parsed
        .get("source_path")
        .and_then(serde_json::Value::as_str)
        .ok_or_else(|| {
            project_error(
                "RECOVERY_INVALID",
                "recovery snapshot is missing source_path",
            )
        })?;
    let source = validated_existing_step_path(Path::new(source_path))
        .map_err(|e| project_error("RECOVERY_MODEL_INVALID", e))?;
    parsed["source_fingerprint"] = serde_json::json!({
        "algorithm": "sha256",
        "digest": sha256_file(&source).map_err(|e| project_error("RECOVERY_MODEL_INVALID", e))?,
    });
    write_recovery_snapshot_path(&recovery_directory(&app)?, &parsed)
        .map_err(|e| project_error("RECOVERY_WRITE_FAILED", e))
}

#[tauri::command]
fn list_recovery_snapshots(app: AppHandle) -> Result<String, String> {
    let directory = recovery_directory(&app)?;
    serde_json::to_string(&serde_json::json!({
        "snapshots": read_recovery_entries(&directory),
        "corrupt_count": corrupt_recovery_count(&directory),
    }))
    .map_err(|e| project_error("RECOVERY_READ_FAILED", e.to_string()))
}

#[tauri::command]
fn discard_recovery_snapshot(app: AppHandle, project_id: String) -> Result<(), String> {
    let path = recovery_path(&recovery_directory(&app)?, &project_id);
    if path.exists() {
        fs::remove_file(path)
            .map_err(|e| project_error("RECOVERY_DISCARD_FAILED", e.to_string()))?;
    }
    Ok(())
}

#[tauri::command]
fn clear_recovery_snapshot(app: AppHandle, project_id: String) -> Result<(), String> {
    discard_recovery_snapshot(app, project_id)
}

#[tauri::command]
fn discard_corrupt_recovery_snapshots(app: AppHandle) -> Result<(), String> {
    let directory = recovery_directory(&app)?;
    let Ok(entries) = fs::read_dir(&directory) else {
        return Ok(());
    };
    for entry in entries.filter_map(Result::ok) {
        let path = entry.path();
        if path.extension().and_then(|value| value.to_str()) != Some("json") {
            continue;
        }
        let valid = fs::read_to_string(&path)
            .ok()
            .and_then(|contents| validate_recovery_snapshot(&contents).ok())
            .is_some();
        if !valid {
            fs::remove_file(path)
                .map_err(|e| project_error("RECOVERY_DISCARD_FAILED", e.to_string()))?;
        }
    }
    Ok(())
}

#[derive(serde::Serialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
enum SelectedEntity {
    Face { id: String, entity: FaceData },
    Edge { id: String, entity: EdgeData },
}

/// Validate a renderer pick against the last kernel-loaded topology.
/// Entity IDs are strings at this boundary so JavaScript never has to carry
/// arbitrary OCCT u64 identifiers through a lossy IEEE-754 number.
#[tauri::command]
fn select_entity(state: State<'_, AppState>, kind: String, id: String) -> Result<String, String> {
    let loaded_shape = state.loaded_shape.lock().map_err(|e| e.to_string())?;
    select_shape_entity(loaded_shape.as_ref(), &kind, &id)
}

fn select_shape_entity(
    shape: Option<&ShapeHandle>,
    kind: &str,
    id: &str,
) -> Result<String, String> {
    let entity_id = id
        .parse::<u64>()
        .map_err(|_| format!("invalid {kind} entity id: {id}"))?;
    let shape = shape.ok_or_else(|| "no STEP shape is loaded".to_string())?;

    let selected = match kind.to_ascii_lowercase().as_str() {
        "face" => shape
            .faces
            .iter()
            .find(|face| face.id == entity_id)
            .cloned()
            .map(|entity| SelectedEntity::Face {
                id: id.to_string(),
                entity,
            }),
        "edge" => shape
            .edges
            .iter()
            .find(|edge| edge.id == entity_id)
            .cloned()
            .map(|entity| SelectedEntity::Edge {
                id: id.to_string(),
                entity,
            }),
        other => return Err(format!("unsupported entity kind: {other}")),
    }
    .ok_or_else(|| format!("{kind} entity {id} is not present in the loaded shape"))?;

    serde_json::to_string(&selected).map_err(|e| e.to_string())
}

#[tauri::command]
fn nl_to_intent(state: State<'_, AppState>, prompt: String) -> Result<String, String> {
    let ai = state.ai.lock().map_err(|e| e.to_string())?;
    ai.nl_to_eim(&prompt).map_err(|e| e.to_string())
}

// ---------------------------------------------------------------------------
// Group 3 geometry-operation pipeline (master directive §14–§19):
//   request → PLAN (kernel determines) → APPROVE → EXECUTE (real geometry) →
//   render in viewport → select → inspect.
//
// Planning and execution are two separate commands so no geometry is ever
// built — and no state is ever mutated — without the user first approving the
// concrete, deterministic plan the kernel produced.
// ---------------------------------------------------------------------------

/// Propose a kernel operation from a natural-language engineering request
/// (the KERNEL-DETERMINES step). The deterministic planner resolves the request
/// into a concrete, executable operation with exact dimensions parsed from the
/// request text. This performs NO state mutation and builds NO geometry — it
/// only returns an `OperationPlan` for the user to approve. Unsupported or
/// under-specified requests fail with a typed, honest error, never a silent
/// default shape.
#[tauri::command]
fn plan_geometry_operation(state: State<'_, AppState>, prompt: String) -> Result<String, String> {
    let plan = zylforge_kernel::plan::plan_geometry_operation(&prompt, &state.approval_authority)
        .map_err(|e| e.to_string())?;
    serde_json::to_string(&plan).map_err(|e| e.to_string())
}

/// Plan a MODELLING operation from typed parameters, returning a plan for the user
/// to approve.
///
/// `plan_geometry_operation` parses natural language into a primitive. This is its
/// counterpart for the operations whose parameters cannot be expressed as a
/// sentence: an extrusion carries a profile, a blend carries an edge selection, a
/// boolean names a tool feature.
///
/// The renderer PROPOSES the operation; the kernel binds it. The approval hashes and
/// the HMAC token are computed here from the operation itself, so a renderer cannot
/// supply a hash that fails to match what it is asking to approve. Parameters are
/// validated before a plan is minted, so an impossible profile is refused at
/// planning time rather than surviving approval and failing at execution.
#[tauri::command]
fn plan_modelling_operation(
    state: State<'_, AppState>,
    operation: Option<serde_json::Value>,
) -> Result<String, String> {
    let value = operation.ok_or_else(|| "a modelling operation is required".to_string())?;
    let operation: zylforge_kernel::plan::PlannedOperation = serde_json::from_value(value)
        .map_err(|e| format!("MODELLING_OPERATION_INVALID: {e}"))?;

    validate_modelling_operation(&operation)?;

    let mut plan = zylforge_kernel::plan::OperationPlan::for_operation(
        operation,
        "modelling operation authored in the workspace",
    );
    zylforge_kernel::plan::authorize_plan(&mut plan, &state.approval_authority)
        .map_err(|e| e.to_string())?;
    serde_json::to_string(&plan).map_err(|e| e.to_string())
}

/// Reject a modelling operation whose parameters cannot produce geometry, before a
/// plan is minted for it. The kernel validates again at the native boundary; this is
/// the earlier, friendlier failure.
fn validate_modelling_operation(
    operation: &zylforge_kernel::plan::PlannedOperation,
) -> Result<(), String> {
    use zylforge_kernel::plan::PlannedOperation as Op;
    match operation {
        Op::ExtrudeProfile { profile, .. } => profile.validate().map_err(|e| e.to_string()),
        Op::FilletActive { edges, .. } | Op::ChamferActive { edges, .. } => {
            edges.validate().map_err(|e| e.to_string())
        }
        Op::BooleanActive { tool_feature, .. } => {
            if tool_feature.trim().is_empty() {
                return Err("BOOLEAN_TOOL_MISSING: a boolean must name the feature supplying its tool body".into());
            }
            Ok(())
        }
        Op::LoftActive { sections, .. } => {
            if sections.len() < 2 {
                return Err("LOFT_REQUIRES_SECTIONS: a loft needs at least 2 cross-sections".into());
            }
            for (i, profile) in sections.iter().enumerate() {
                profile.validate().map_err(|e| format!("section {}: {}", i + 1, e))?;
            }
            Ok(())
        }
        Op::SweepActive { profile, spine_points_mm, .. } => {
            profile.validate().map_err(|e| e.to_string())?;
            if spine_points_mm.len() < 2 {
                return Err("SWEEP_REQUIRES_SPINE: a sweep needs at least 2 spine points".into());
            }
            Ok(())
        }
        Op::CreateBox { .. } | Op::CreateCylinder { .. } | Op::TranslateActive { .. } => Ok(()),
    }
}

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
    let key = institution_audit_key().ok_or_else(|| {
        "SUBMISSION_KEY_UNAVAILABLE: no institution signing key is available on this platform, \
         so a verifiable attestation cannot be issued"
            .to_string()
    })?;
    let issued_at = (unix_time_ms() / 1000) as u64;
    let attestation =
        zylforge_kernel::model::issue_attestation(&key, &model, tier, issued_at)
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
    let key = institution_audit_key().ok_or_else(|| {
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
    let request: ReleaseRequest = serde_json::from_value(request)
        .map_err(|e| format!("RELEASE_REQUEST_INVALID: {e}"))?;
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
fn release_verify_certificate(
    certificate: String,
    step_path: String,
) -> Result<String, String> {
    let certificate: zylforge_kernel::release::ReleaseCertificate =
        serde_json::from_str(&certificate)
            .or_else(|_| {
                zylforge_kernel::release::parse_qr_payload(&certificate)
                    .ok_or_else(|| "RELEASE_CERTIFICATE_INVALID: neither JSON nor a QR payload")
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

    let verdict =
        zylforge_kernel::release::verify_release_certificate(&keys.public_hex, &certificate, &bytes);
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

    let request: AuthorRequest = serde_json::from_value(request)
        .map_err(|e| format!("AUTHOR_REQUEST_INVALID: {e}"))?;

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
    let parameters = zylforge_kernel::model::parameters_of_operation(&operation)
        .ok_or_else(|| "AUTHOR_IMPORT_UNSUPPORTED: an import is a file event, not an authored feature".to_string())?;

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
    execute_geometry_operation_inner(state.inner(), approved)
}

fn execute_geometry_operation_inner(
    state: &AppState,
    approved: ApprovedOperation,
) -> Result<String, String> {
    // The approved operation is verified against the native authority, then
    // executed against the STATEFUL document (Phase 2A). For CreateBox and
    // CreateCylinder, the result is registered as the active body in the
    // document; for TranslateActive, the active body is read from the
    // document, translated in a fresh isolated worker, and replaced. This
    // keeps crash isolation (each op spawns a new sidecar) while making the
    // scene persist across chat turns.
    let mut doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
    let data =
        zylforge_kernel::plan::execute_with_document(&approved, &state.approval_authority, &mut doc)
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

/// Return the current session model's fingerprint (SHA-256 of the canonical
/// model definition). Returns null when no model features exist yet.
#[tauri::command]
fn get_session_model_fingerprint(state: State<'_, AppState>) -> Result<Option<String>, String> {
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
    let target = {
        let p = PathBuf::from(&path);
        if p.is_absolute() {
            p
        } else {
            std::env::current_dir()
                .map_err(|e| format!("could not resolve working directory: {e}"))?
                .join(p)
        }
    };
    // Authenticate the complete operation before inspecting or touching the
    // requested destination. Unauthorized renderer payloads must fail closed
    // before any export-path behavior is observable.
    zylforge_kernel::plan::verify_approved(&approved, authority).map_err(|e| e.to_string())?;
    if !has_step_extension(&target) {
        return Err("export path must end with .step or .stp".to_string());
    }
    if target.exists() {
        return Err(format!(
            "a file already exists at {}; remove it first or choose a different name",
            target.display()
        ));
    }
    // Auto-create parent directories so the user can type "C:/exports/box.step"
    // without manually mkdir-ing first.
    if let Some(parent) = target.parent() {
        if !parent.exists() {
            std::fs::create_dir_all(parent)
                .map_err(|e| format!("could not create export directory {}: {e}", parent.display()))?;
        }
    }
    // The ISOLATED worker builds the solid, serializes the STEP bytes, and
    // writes the file atomically (refusing overwrite). For operations that
    // exist only in the document (e.g. TranslateActive), export the active
    // body's STEP bytes from the document instead.
    let bytes: usize = zylforge_kernel::plan::export_step_bytes_to_path(&approved, authority, &target)
        .or_else(|_export_err| -> Result<usize, String> {
            // Fallback: the operation needs the document (TranslateActive).
            let doc = state.geometry_document.lock().map_err(|e| e.to_string())?;
            let step_bytes = zylforge_kernel::plan::export_document_active_step_bytes(
                &approved,
                authority,
                &doc,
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

/// Build an honest capability report from live provider statuses.
///
/// Pure and testable. `text_intent.available` MIRRORS the kernel's
/// `registry::resolve` policy so the UI never claims intent parsing works when
/// the command would error: it is true only when resolve would succeed on the
/// default path (a model provider is ready, or — with no model provider
/// registered — the offline template default). `model_backed` distinguishes real
/// model inference from the template, `effective_provider_id` names the provider
/// resolve would pick, and `reason` explains any unavailable/template-only state.
/// Speech-to-text and realtime voice are reported as `not_configured` because
/// this build ships no STT/realtime backend — a genuine, disclosed limitation,
/// never a fake control. The UI gates its mic/live buttons on these flags and
/// shows the `reason` verbatim.
fn ai_capability_report(statuses: &[ProviderStatus]) -> serde_json::Value {
    let providers = statuses
        .iter()
        .map(|status| {
            serde_json::json!({
                "id": status.descriptor.id,
                "name": status.descriptor.name,
                "kind": status.descriptor.kind.label(),
                "model_derived": status.descriptor.kind.is_model_derived(),
                "availability": status.availability.as_str(),
                "ready": status.availability.is_ready(),
                "model": status.descriptor.model,
                "offline": status.descriptor.capabilities.offline,
                "requires_auth": status.descriptor.capabilities.requires_auth,
            })
        })
        .collect::<Vec<_>>();
    // `text_intent.available` MUST mirror what `nl_to_intent` (kernel
    // `registry::resolve`) actually does on the default path, or the header would
    // claim intent parsing works while the command errors — a trust bug. Resolve's
    // policy: a ready model-derived provider wins; if NO model-derived provider is
    // registered the offline template is the honest default; but if a model
    // provider IS registered and none is ready, resolve returns
    // AI_PROVIDER_UNAVAILABLE and explicitly does NOT fall back to the template.
    let model_ready = statuses
        .iter()
        .find(|s| s.descriptor.kind.is_model_derived() && s.availability.is_ready());
    let model_registered = statuses
        .iter()
        .any(|s| s.descriptor.kind.is_model_derived());
    let template_ready = statuses
        .iter()
        .find(|s| !s.descriptor.kind.is_model_derived() && s.availability.is_ready());

    // What resolve would use, whether it is real model inference, and — when it is
    // not usable — an honest reason the UI shows verbatim.
    let (available, model_backed, effective_id, reason): (
        bool,
        bool,
        Option<&str>,
        Option<String>,
    ) = if let Some(m) = model_ready {
        (true, true, Some(m.descriptor.id.as_str()), None)
    } else if !model_registered {
        match template_ready {
            Some(t) => (
                true,
                false,
                Some(t.descriptor.id.as_str()),
                Some(
                    "Intent comes from the deterministic offline template, not a language \
                         model. Configure a model provider (e.g. a local Ollama server) for \
                         model-derived intent."
                        .to_string(),
                ),
            ),
            None => (
                false,
                false,
                None,
                Some("No AI provider is ready.".to_string()),
            ),
        }
    } else {
        (
            false,
            false,
            None,
            Some(
                "A model AI provider is configured but not reachable right now, so intent \
                     parsing is unavailable (nl_to_intent returns AI_PROVIDER_UNAVAILABLE). The \
                     offline template is never a silent fallback."
                    .to_string(),
            ),
        )
    };
    serde_json::json!({
        "text_intent": {
            "available": available,
            "model_backed": model_backed,
            "effective_provider_id": effective_id,
            "reason": reason,
            "providers": providers,
        },
        "speech_to_text": {
            "available": false,
            "status": "not_configured",
            "reason": "No speech-to-text provider is configured in this build, so spoken prompts cannot be transcribed. Type your request instead.",
        },
        "realtime_voice": {
            "available": false,
            "status": "not_configured",
            "reason": "Realtime voice sessions need a streaming voice provider; none is available in this build.",
        },
    })
}

/// Expose real AI input-modality capabilities to the UI. Wraps the live
/// [`AiRuntime::provider_statuses`] so text intent reflects the actual registry
/// and voice/live are gated on genuine availability.
#[tauri::command]
fn ai_capabilities(state: State<'_, AppState>) -> Result<String, String> {
    let ai = state.ai.lock().map_err(|e| e.to_string())?;
    let report = ai_capability_report(&ai.provider_statuses());
    serde_json::to_string(&report).map_err(|e| e.to_string())
}

/// TEMPORARY DIAGNOSTIC: append a timestamped line to a temp log file so the
/// voice pipeline can be traced from the running app without a console.
/// This command writes ONLY diagnostic markers (event names, timestamps,
/// availability booleans) — never secrets or transcripts.
#[tauri::command]
fn debug_voice_log(line: String) -> Result<String, String> {
    use std::io::Write;
    let mut path = std::env::temp_dir();
    path.push("zylforge-voice-diag.log");
    let entry = format!(
        "[{}] {}\n",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_millis().to_string())
            .unwrap_or_else(|_| "?".into()),
        line
    );
    match std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(&path)
    {
        Ok(mut f) => {
            let _ = f.write_all(entry.as_bytes());
            Ok(path.to_string_lossy().into_owned())
        }
        Err(e) => Err(format!("cannot open diag log: {e}")),
    }
}

#[tauri::command]
fn credential_status(provider: String, profile: String) -> Result<String, String> {
    serde_json::to_string(&credential::status(&provider, &profile)).map_err(|e| e.to_string())
}

#[tauri::command]
fn credential_set(provider: String, profile: String, secret: String) -> Result<String, String> {
    let result = credential::set(&provider, &profile, &secret)?;
    serde_json::to_string(&result).map_err(|e| e.to_string())
}

#[tauri::command]
fn credential_delete(provider: String, profile: String) -> Result<String, String> {
    let result = credential::delete(&provider, &profile)?;
    serde_json::to_string(&result).map_err(|e| e.to_string())
}

#[derive(Debug, serde::Deserialize)]
struct ProviderConnectionRequest {
    provider: String,
    #[serde(default = "default_profile")]
    profile: String,
    endpoint: String,
    model: String,
}

fn default_profile() -> String {
    "default".into()
}

#[derive(Debug, serde::Serialize)]
struct ProviderConnectionResult {
    provider: String,
    status: String,
    reason: String,
    model: Option<String>,
}

#[tauri::command]
fn test_ai_provider_connection(request: ProviderConnectionRequest) -> Result<String, String> {
    // The frontend's provider id is "local-ollama" (canonical config id); the
    // kernel historically used "ollama". Accept both so the Ollama probe path
    // is actually reached instead of falling through to the credential/HTTP
    // path and reporting "Unsupported provider type."
    if request.provider == "ollama" || request.provider == "local-ollama" {
        let status = zylforge_kernel::ai::probe_ollama(&request.endpoint, &request.model, 3)
            .map_err(|e| e.to_string())?;
        return Ok(serde_json::json!({"provider":"ollama","status":status.availability.as_str(),"reason":match status.availability { zylforge_kernel::ai::provider::Availability::Ready => "Ollama responded and the configured model is available.", zylforge_kernel::ai::provider::Availability::NotConfigured => "Ollama responded, but the configured model is not available.", zylforge_kernel::ai::provider::Availability::Unreachable => "Ollama could not be reached.", zylforge_kernel::ai::provider::Availability::Disabled => "Ollama is disabled.", zylforge_kernel::ai::provider::Availability::NotInstalled => "Ollama is not installed.", },"model":status.descriptor.model}).to_string());
    }
    let secret = match credential::read_secret(&request.provider, &request.profile) {
        Ok(Some(secret)) if !secret.is_empty() => secret,
        Ok(_) => {
            return safe_connection_result(
                &request.provider,
                "NOT_CONFIGURED",
                "No native credential is configured.",
                None,
            )
        }
        Err(_) => {
            return safe_connection_result(
                &request.provider,
                "ERROR",
                "Native credential storage could not be queried.",
                None,
            )
        }
    };
    let transport: std::sync::Arc<dyn zylforge_kernel::ai::transport::HttpTransport> =
        std::sync::Arc::new(
            zylforge_kernel::ai::transport::ReqwestTransport::new().map_err(|e| e.to_string())?,
        );
    let cfg = zylforge_kernel::ai::config::CloudProviderConfig {
        api_key: secret,
        base_url: request.endpoint,
        model: request.model,
        timeout_secs: 10,
        temperature: 0.0,
    };
    let intent_request = zylforge_kernel::ai::provider::IntentRequest::new(
        "connection test: return a minimal valid engineering intent JSON",
        "Return only a valid engineering intent JSON object.",
    );
    let result = match request.provider.as_str() {
        "openai-compatible" | "openai" => {
            let provider = zylforge_kernel::ai::providers::OpenAiCompatibleProvider::new(
                "openai",
                "OpenAI-compatible",
                cfg,
                transport,
            );
            provider.infer_intent(&intent_request)
        }
        "anthropic-compatible" | "anthropic" => {
            let provider = zylforge_kernel::ai::providers::AnthropicProvider::new(
                "anthropic",
                "Anthropic-compatible",
                cfg,
                transport,
            );
            provider.infer_intent(&intent_request)
        }
        _ => {
            return safe_connection_result(
                &request.provider,
                "ERROR",
                "Unsupported provider type.",
                None,
            )
        }
    };
    match result {
        Ok(response) => safe_connection_result(
            &request.provider,
            "READY",
            "Provider responded successfully.",
            response.model,
        ),
        Err(error) => {
            let reason = format!("Provider connection test failed: {}", error);
            safe_connection_result(
                &request.provider,
                match error.code {
                    zylforge_kernel::ai::error::AiErrorCode::Auth => "AUTH_REQUIRED",
                    zylforge_kernel::ai::error::AiErrorCode::Timeout
                    | zylforge_kernel::ai::error::AiErrorCode::Transport => "UNREACHABLE",
                    _ => "ERROR",
                },
                &reason,
                None,
            )
        }
    }
}

fn safe_connection_result(
    provider: &str,
    status: &str,
    reason: &str,
    model: Option<String>,
) -> Result<String, String> {
    serde_json::to_string(&ProviderConnectionResult {
        provider: provider.into(),
        status: status.into(),
        reason: reason.into(),
        model,
    })
    .map_err(|e| e.to_string())
}

/// Register (or replace) a provider in the kernel's AiRuntime registry using the
/// configuration the user saved in Settings (endpoint, model) plus the API key
/// stored in the OS credential store. After this, `ai_chat_send` /
/// `ai_chat_stream_start` resolve the provider by id and send real completions.
///
/// The secret is read natively and passed into the kernel provider once; it is
/// never returned or logged.
#[tauri::command]
fn ai_register_provider(
    state: State<'_, AppState>,
    request: ProviderConnectionRequest,
) -> Result<String, String> {
    use zylforge_kernel::ai::provider::{Availability, ProviderKind};

    let (kind, kind_label): (ProviderKind, &str) = match request.provider.as_str() {
        "openai-compatible" | "openai" => (ProviderKind::OpenAiCompatible, "OpenAI-compatible"),
        "anthropic-compatible" | "anthropic" => (ProviderKind::Anthropic, "Anthropic-compatible"),
        _ => {
            return serde_json::to_string(&ProviderConnectionResult {
                provider: request.provider.clone(),
                status: "ERROR".into(),
                reason: "Unsupported provider type for registration.".into(),
                model: None,
            })
            .map_err(|e| e.to_string())
        }
    };

    // Read the OS-stored credential (Windows Credential Manager). Never echo it.
    let secret = match credential::read_secret(&request.provider, &request.profile) {
        Ok(Some(secret)) if !secret.is_empty() => secret,
        Ok(_) => {
            return serde_json::to_string(&ProviderConnectionResult {
                provider: request.provider.clone(),
                status: "NOT_CONFIGURED".into(),
                reason: "No native credential is configured for this provider.".into(),
                model: None,
            })
            .map_err(|e| e.to_string())
        }
        Err(_) => {
            return serde_json::to_string(&ProviderConnectionResult {
                provider: request.provider.clone(),
                status: "ERROR".into(),
                reason: "Native credential storage could not be queried.".into(),
                model: None,
            })
            .map_err(|e| e.to_string())
        }
    };

    let cfg = zylforge_kernel::ai::config::CloudProviderConfig {
        api_key: secret,
        base_url: request.endpoint.clone(),
        model: request.model.clone(),
        timeout_secs: 30,
        temperature: 0.0,
    };

    {
        let mut ai = state.ai.lock().map_err(|e| e.to_string())?;
        ai.register_cloud_provider(kind, cfg);
    }

    // Report the now-registered provider's status honestly.
    let availability = state
        .ai
        .lock()
        .map_err(|e| e.to_string())?
        .provider_statuses()
        .iter()
        .find(|s| s.descriptor.id == request.provider.as_str())
        .map(|s| s.availability.as_str())
        .unwrap_or("ERROR");
    let ready = availability == Availability::Ready.as_str();
    serde_json::to_string(&ProviderConnectionResult {
        provider: request.provider.clone(),
        status: if ready {
            "READY"
        } else if availability == Availability::NotConfigured.as_str() {
            "NOT_CONFIGURED"
        } else {
            "ERROR"
        }
        .into(),
        reason: if ready {
            format!("{kind_label} registered and ready for chat.")
        } else {
            format!("{kind_label} registered but not ready.")
        },
        model: Some(request.model.clone()),
    })
    .map_err(|e| e.to_string())
}

// ---------------------------------------------------------------------------
// AI chat + streaming + engineering gate + window control + workspace store.
// ---------------------------------------------------------------------------

/// Complete a chat over the resolved provider (template when no real provider
/// is registered; never a silent fallback). The provider call runs on a
/// background thread that the command waits on with a cap
/// (`chat_timeout_cap`), so a hung provider cannot block the command thread
/// forever — on timeout the honest `AI_TIMEOUT` error is returned.
#[tauri::command]
fn ai_chat_send(state: State<'_, AppState>, request: serde_json::Value) -> Result<String, String> {
    let request: zylforge_kernel::ai::chat::ChatRequest =
        serde_json::from_value(request).map_err(|e| format!("AI_BAD_REQUEST: {e}"))?;

    let cap = {
        let ai = state.ai.lock().map_err(|e| e.to_string())?;
        ai.chat_timeout_cap()
    };

    let ai = state.ai.clone();
    let (sender, receiver) =
        std::sync::mpsc::channel::<Result<zylforge_kernel::ai::chat::ChatReply, String>>();
    std::thread::spawn(move || {
        let result = match ai.lock() {
            Ok(runtime) => runtime.chat(&request).map_err(|e| e.to_string()),
            Err(e) => Err(format!("AI_INTERNAL_ERROR: AI runtime lock poisoned: {e}")),
        };
        let _ = sender.send(result);
    });

    match receiver.recv_timeout(cap) {
        Ok(Ok(reply)) => serde_json::to_string(&reply).map_err(|e| e.to_string()),
        Ok(Err(error)) => Err(error),
        Err(std::sync::mpsc::RecvTimeoutError::Timeout) => {
            Err("AI_TIMEOUT: provider did not respond within the configured timeout".to_string())
        }
        Err(std::sync::mpsc::RecvTimeoutError::Disconnected) => {
            Err("AI_TIMEOUT: provider thread terminated without a result".to_string())
        }
    }
}

/// Start a streaming chat and return `{"stream_id": ...}` immediately. A
/// draining thread emits `ai://stream` / `ai://stream-done` / `ai://stream-error`
/// events on the main event system as the provider's deltas arrive.
#[tauri::command]
fn ai_chat_stream_start(
    app: AppHandle,
    state: State<'_, AppState>,
    request: serde_json::Value,
) -> Result<String, String> {
    let request: zylforge_kernel::ai::chat::ChatRequest =
        serde_json::from_value(request).map_err(|e| format!("AI_BAD_REQUEST: {e}"))?;

    let stream = {
        let ai = state.ai.lock().map_err(|e| e.to_string())?;
        ai.chat_stream_start(&request).map_err(|e| e.to_string())?
    };
    let stream_id = stream.stream_id.clone();
    let stream_id_for_events = stream_id.clone();
    let receiver = stream.receiver;

    std::thread::spawn(move || {
        use zylforge_kernel::ai::chat::StreamEvent;
        while let Ok(event) = receiver.recv() {
            match event {
                StreamEvent::Delta(delta) => {
                    let _ = app.emit(
                        "ai://stream",
                        serde_json::json!({ "stream_id": stream_id_for_events, "delta": delta }),
                    );
                }
                StreamEvent::ToolCall(call) => {
                    let _ = app.emit(
                        "ai://stream-tool-call",
                        serde_json::json!({
                            "stream_id": stream_id_for_events,
                            "tool_call": call,
                        }),
                    );
                }
                StreamEvent::Done { provider_id, model } => {
                    let _ = app.emit(
                        "ai://stream-done",
                        serde_json::json!({
                            "stream_id": stream_id_for_events,
                            "provider_id": provider_id,
                            "model": model,
                        }),
                    );
                    break;
                }
                StreamEvent::Error(error) => {
                    let _ = app.emit(
                        "ai://stream-error",
                        serde_json::json!({ "stream_id": stream_id_for_events, "error": error }),
                    );
                    break;
                }
            }
        }
    });

    serde_json::to_string(&serde_json::json!({ "stream_id": stream_id })).map_err(|e| e.to_string())
}

/// Wire request for speech-to-text transcription: the configured provider
/// (endpoint/model), the recorded audio bytes, and its MIME type. The API key
/// is read from the native credential store — it is never sent from the
/// renderer and never returned.
#[derive(Debug, serde::Deserialize)]
struct TranscribeAudioRequest {
    provider: String,
    #[serde(default = "default_profile")]
    profile: String,
    endpoint: String,
    model: String,
    #[serde(default)]
    audio: Vec<u8>,
    #[serde(default)]
    mime_type: String,
}

/// Transcribe an audio clip through the configured OpenAI-compatible provider's
/// Whisper endpoint (`/audio/transcriptions`). The renderer records audio with
/// the MediaRecorder API (functional in WebView2) because the Web Speech API's
/// recognition service is not operational inside WebView2 even though the
/// constructor exists — the runtime proof, not an assumption. The credential is
/// read from the OS store and never leaves the kernel boundary.
#[tauri::command]
fn ai_transcribe_audio(request: TranscribeAudioRequest) -> Result<String, String> {
    if !matches!(request.provider.as_str(), "openai-compatible" | "openai") {
        return Err("AI_BAD_REQUEST: transcription is supported only by OpenAI-compatible providers in this build".into());
    }
    let secret = match credential::read_secret(&request.provider, &request.profile) {
        Ok(Some(secret)) if !secret.is_empty() => secret,
        Ok(_) => return Err("AI_NOT_CONFIGURED: no native credential is configured for this provider".into()),
        Err(e) => return Err(format!("AI_CREDENTIAL_ERROR: native credential storage could not be queried: {e}")),
    };
    let cfg = zylforge_kernel::ai::config::CloudProviderConfig {
        api_key: secret,
        base_url: request.endpoint,
        model: request.model,
        timeout_secs: 60,
        temperature: 0.0,
    };
    let mime = if request.mime_type.trim().is_empty() {
        "audio/webm"
    } else {
        request.mime_type.trim()
    };
    let result = zylforge_kernel::ai::transcribe_audio(&cfg, &request.audio, mime)
        .map_err(|e| e.to_string())?;
    serde_json::to_string(&result).map_err(|e| e.to_string())
}

/// The wire request for the engineering gate: the goal text plus the proposal.
#[derive(Debug, serde::Deserialize)]
#[serde(deny_unknown_fields)]
struct GateEvaluateRequest {
    goal: String,
    proposal: zylforge_kernel::gate::GateProposal,
}

/// Evaluate an engineering proposal with the deterministic Socratic gate and
/// return the `GateResult` JSON (decision, questions, missing parameters,
/// evidence, reason).
#[tauri::command]
fn gate_evaluate(request: serde_json::Value) -> Result<String, String> {
    let request: GateEvaluateRequest =
        serde_json::from_value(request).map_err(|e| format!("GATE_BAD_REQUEST: {e}"))?;
    let result = zylforge_kernel::gate::evaluate(&request.goal, &request.proposal);
    serde_json::to_string(&result).map_err(|e| e.to_string())
}

/// Request for the typed constraint evaluator: an array of constraints (the EIM
/// `Constraint` wire shape) plus an array of engineering facts (`EngineeringFact`
/// wire shape).
#[derive(Debug, serde::Deserialize)]
#[serde(deny_unknown_fields)]
struct ConstraintEvaluateRequest {
    constraints: Vec<zylforge_kernel::eim::Constraint>,
    facts: Vec<zylforge_kernel::constraint::EngineeringFact>,
}

/// Evaluate typed engineering constraints deterministically against a set of
/// engineering facts, returning `SATISFIED | VIOLATED | UNKNOWN` for each
/// constraint plus an overall status and evidence. This is the Phase 2 typed
/// evaluator exposed at the IPC boundary; `gate_evaluate` remains the legacy
/// heuristic Socratic gate.
#[tauri::command]
fn constraint_evaluate(request: serde_json::Value) -> Result<String, String> {
    let request: ConstraintEvaluateRequest =
        serde_json::from_value(request).map_err(|e| format!("CONSTRAINT_BAD_REQUEST: {e}"))?;
    let set =
        zylforge_kernel::constraint::ConstraintEvaluator::evaluate(&request.constraints, &request.facts);
    serde_json::to_string(&set).map_err(|e| e.to_string())
}

/// Request for the Phase 3 real fact feed: typed constraints plus an optional
/// material name. The command derives engineering facts from the currently
/// loaded OCCT shape (volume + bounding box) and the embedded material catalog,
/// then evaluates the constraints against those facts.
#[derive(Debug, serde::Deserialize)]
#[serde(deny_unknown_fields)]
struct MeasureConstraintsRequest {
    constraints: Vec<zylforge_kernel::eim::Constraint>,
    #[serde(default)]
    material: Option<String>,
}

/// Evaluate typed constraints against engineering facts DERIVED from the real
/// loaded geometry and the embedded material catalog (Phase 3 fact feed).
///
/// Unlike `constraint_evaluate` (which trusts caller-supplied facts), this
/// derives `Volume`/`Length`/`Width`/`Height`/`Diameter` from the loaded OCCT
/// shape and `Density`/`YieldStrength`/`Mass` from the material catalog, then
/// returns `SATISFIED`/`VIOLATED`/`UNKNOWN` per constraint. Errors when no shape
/// is loaded (there are no real geometry facts to evaluate against).
#[tauri::command]
fn measure_constraints(
    state: State<'_, AppState>,
    request: serde_json::Value,
) -> Result<String, String> {
    let request: MeasureConstraintsRequest =
        serde_json::from_value(request).map_err(|e| format!("CONSTRAINT_BAD_REQUEST: {e}"))?;
    let loaded = state.loaded_shape.lock().map_err(|e| e.to_string())?;
    let shape = loaded
        .as_ref()
        .ok_or_else(|| "no STEP shape is loaded; load a shape or execute an operation first".to_string())?;
    // Derive facts from the real geometry + material catalog (no invented facts).
    let facts = zylforge_kernel::gate::facts_from_shape(shape, request.material.as_deref());
    let set = zylforge_kernel::constraint::ConstraintEvaluator::evaluate(&request.constraints, &facts);
    serde_json::to_string(&set).map_err(|e| e.to_string())
}

/// Validate a window-control action without touching a window (pure, testable).
fn validate_window_action(action: &str) -> Result<(), String> {
    match action {
        "minimize" | "maximize-toggle" | "close" => Ok(()),
        other => Err(format!("unsupported window action: {other}")),
    }
}

/// The canonical application version, baked in at compile time from the crate
/// manifest. This is the ONLY source of truth for the version the UI shows —
/// hardcoded version strings in the renderer go stale silently, which matters most
/// for an offline field install whose operator cannot ask a server what build they
/// are running.
#[tauri::command]
fn get_app_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

/// Control the main application window: `"minimize"`, `"maximize-toggle"`, or
/// `"close"`.
#[tauri::command]
fn window_control(app: AppHandle, action: String) -> Result<(), String> {
    validate_window_action(&action)?;
    let window = app
        .get_webview_window("main")
        .ok_or_else(|| "main window not found".to_string())?;
    match action.as_str() {
        "minimize" => window.minimize().map_err(|e| e.to_string()),
        "maximize-toggle" => {
            // `WebviewWindow` in this Tauri version exposes `is_maximized` +
            // `maximize`/`unmaximize` rather than a `toggle_maximize` helper.
            if window.is_maximized().map_err(|e| e.to_string())? {
                window.unmaximize().map_err(|e| e.to_string())
            } else {
                window.maximize().map_err(|e| e.to_string())
            }
        }
        "close" => window.close().map_err(|e| e.to_string()),
        _ => unreachable!("validated above"),
    }
}

/// Bounded (≤ 1 MiB) validated workspace store. Must be a JSON object with an
/// array `availableWorkspaces` field.
const MAX_WORKSPACE_STORE_BYTES: usize = 1024 * 1024;

fn validate_workspace_store(document: &str) -> Result<serde_json::Value, String> {
    if document.len() > MAX_WORKSPACE_STORE_BYTES {
        return Err(format!(
            "workspace store exceeds the {} MiB limit",
            MAX_WORKSPACE_STORE_BYTES / (1024 * 1024)
        ));
    }
    let parsed: serde_json::Value = serde_json::from_str(document)
        .map_err(|_| "workspace store is not valid JSON".to_string())?;
    if !parsed.is_object() {
        return Err("workspace store must be a JSON object".to_string());
    }
    let workspaces = parsed
        .get("availableWorkspaces")
        .ok_or_else(|| "workspace store is missing availableWorkspaces".to_string())?;
    if !workspaces.is_array() {
        return Err("workspace store availableWorkspaces must be an array".to_string());
    }
    Ok(parsed)
}

fn workspace_store_path(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map(|path| path.join("workspace.json"))
        .map_err(|e| format!("could not resolve application data directory: {e}"))
}

/// Persist the workspace store atomically with a sibling `.bak` (same pattern
/// as project/recovery persistence).
fn save_workspace_store_path(path: &Path, document: &str) -> Result<(), String> {
    let parsed = validate_workspace_store(document)?;
    let parent = path
        .parent()
        .ok_or_else(|| "workspace store has no parent directory".to_string())?;
    fs::create_dir_all(parent)
        .map_err(|e| format!("could not create workspace store directory: {e}"))?;
    let bytes = serde_json::to_vec_pretty(&parsed)
        .map_err(|e| format!("could not serialize workspace store: {e}"))?;
    let temp = PathBuf::from(format!("{}.{}.tmp", path.display(), std::process::id()));
    let result = (|| {
        let mut file = OpenOptions::new()
            .write(true)
            .create(true)
            .truncate(true)
            .open(&temp)
            .map_err(|e| format!("could not create workspace store temporary file: {e}"))?;
        file.write_all(&bytes)
            .map_err(|e| format!("could not write workspace store: {e}"))?;
        file.sync_all()
            .map_err(|e| format!("could not flush workspace store: {e}"))?;
        drop(file);
        let backup = PathBuf::from(format!("{}.bak", path.display()));
        if path.exists() {
            replace_file_with_backup(path, &temp, &backup)
        } else {
            fs::rename(&temp, path).map_err(|e| format!("could not finalize workspace store: {e}"))
        }
    })();
    if result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    result
}

/// Load the workspace store; returns `{}` when absent or corrupt (validated
/// JSON only — a corrupt store is never surfaced as if it were valid).
fn load_workspace_store_path(path: &Path) -> Result<String, String> {
    if !path.exists() {
        return Ok("{}".to_string());
    }
    let contents =
        fs::read_to_string(path).map_err(|e| format!("could not read workspace store: {e}"))?;
    match validate_workspace_store(&contents) {
        Ok(_) => Ok(contents),
        Err(_) => Ok("{}".to_string()),
    }
}

#[tauri::command]
fn workspace_store_save(app: AppHandle, state: String) -> Result<(), String> {
    let path = workspace_store_path(&app)?;
    save_workspace_store_path(&path, &state)
}

#[tauri::command]
fn workspace_store_load(app: AppHandle) -> Result<String, String> {
    let path = workspace_store_path(&app)?;
    load_workspace_store_path(&path)
}

// ---------------------------------------------------------------------------
// Education progress store (Phase 2). Progress-of-record — completed modules,
// passed kernel-backed tasks, and earned competency badges — lives in native
// app-data, not only in the renderer, so a learner's advancement survives a
// reload. Same atomic/validated/bounded pattern as the workspace store; a
// corrupt store is never surfaced as if it were real progress.
// ---------------------------------------------------------------------------
const MAX_EDUCATION_STORE_BYTES: usize = 1024 * 1024;
const EDUCATION_STORE_SCHEMA: u64 = 1;
const EMPTY_EDUCATION_STORE: &str =
    "{\"schema_version\":1,\"completed_module_ids\":[],\"passed_task_ids\":[],\"badges\":[]}";

/// Validate an education store document: a JSON object with `schema_version: 1`
/// and array `completed_module_ids` / `passed_task_ids` fields. Bounded to
/// [`MAX_EDUCATION_STORE_BYTES`]. The `badges` field is derived on the renderer
/// and persisted for display; it is not required here.
fn validate_education_store(document: &str) -> Result<serde_json::Value, String> {
    if document.len() > MAX_EDUCATION_STORE_BYTES {
        return Err(format!(
            "education store exceeds the {} MiB limit",
            MAX_EDUCATION_STORE_BYTES / (1024 * 1024)
        ));
    }
    let parsed: serde_json::Value = serde_json::from_str(document)
        .map_err(|_| "education store is not valid JSON".to_string())?;
    if !parsed.is_object() {
        return Err("education store must be a JSON object".to_string());
    }
    if parsed
        .get("schema_version")
        .and_then(serde_json::Value::as_u64)
        != Some(EDUCATION_STORE_SCHEMA)
    {
        return Err("unsupported education store schema version".to_string());
    }
    for field in ["completed_module_ids", "passed_task_ids"] {
        if !parsed
            .get(field)
            .map(serde_json::Value::is_array)
            .unwrap_or(false)
        {
            return Err(format!("education store field {field} must be an array"));
        }
    }
    Ok(parsed)
}

fn education_store_path(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map(|path| path.join("education-progress.json"))
        .map_err(|e| format!("could not resolve application data directory: {e}"))
}

/// Persist the education store atomically with a sibling `.bak` (same pattern
/// as workspace/project/recovery persistence).
fn save_education_store_path(path: &Path, document: &str) -> Result<(), String> {
    let parsed = validate_education_store(document)?;
    let parent = path
        .parent()
        .ok_or_else(|| "education store has no parent directory".to_string())?;
    fs::create_dir_all(parent)
        .map_err(|e| format!("could not create education store directory: {e}"))?;
    let bytes = serde_json::to_vec_pretty(&parsed)
        .map_err(|e| format!("could not serialize education store: {e}"))?;
    let temp = PathBuf::from(format!("{}.{}.tmp", path.display(), std::process::id()));
    let result = (|| {
        let mut file = OpenOptions::new()
            .write(true)
            .create(true)
            .truncate(true)
            .open(&temp)
            .map_err(|e| format!("could not create education store temporary file: {e}"))?;
        file.write_all(&bytes)
            .map_err(|e| format!("could not write education store: {e}"))?;
        file.sync_all()
            .map_err(|e| format!("could not flush education store: {e}"))?;
        drop(file);
        let backup = PathBuf::from(format!("{}.bak", path.display()));
        if path.exists() {
            replace_file_with_backup(path, &temp, &backup)
        } else {
            fs::rename(&temp, path)
                .map_err(|e| format!("could not finalize education store: {e}"))
        }
    })();
    if result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    result
}

/// Load the education store; returns the empty-progress document when absent or
/// corrupt (validated JSON only — corrupt progress is never surfaced as real).
fn load_education_store_path(path: &Path) -> Result<String, String> {
    if !path.exists() {
        return Ok(EMPTY_EDUCATION_STORE.to_string());
    }
    let contents =
        fs::read_to_string(path).map_err(|e| format!("could not read education store: {e}"))?;
    match validate_education_store(&contents) {
        Ok(_) => Ok(contents),
        Err(_) => Ok(EMPTY_EDUCATION_STORE.to_string()),
    }
}

#[tauri::command]
fn education_store_save(app: AppHandle, state: String) -> Result<(), String> {
    let path = education_store_path(&app)?;
    save_education_store_path(&path, &state)
}

#[tauri::command]
fn education_store_load(app: AppHandle) -> Result<String, String> {
    let path = education_store_path(&app)?;
    load_education_store_path(&path)
}

// ---------------------------------------------------------------------------
// Institutional governance (Phase 3): workshop RBAC + tamper-evident audit
// chain. The admin-set safety policy and the SHA-256-linked audit log persist
// in native app-data (same atomic/validated pattern as the other stores).
// Authorization verdicts and hash-chain construction/verification are performed
// by the kernel `institution` module — the renderer supplies inputs, never
// verdicts or hashes, and can never present a laxer policy than the stored one.
// ---------------------------------------------------------------------------
const MAX_INSTITUTION_STORE_BYTES: usize = 4 * 1024 * 1024;
const INSTITUTION_STORE_SCHEMA: u64 = 1;

/// The empty governance document: default safety policy + an empty audit chain.
fn empty_institution_store() -> String {
    let policy = serde_json::to_value(SafetyPolicy::default()).unwrap_or(serde_json::Value::Null);
    serde_json::json!({
        "schema_version": INSTITUTION_STORE_SCHEMA,
        "policy": policy,
        "audit": { "records": [] },
    })
    .to_string()
}

/// Validate a governance document: object with `schema_version: 1`, a `policy`
/// object, and an `audit.records` array. Bounded to
/// [`MAX_INSTITUTION_STORE_BYTES`].
fn validate_institution_store(document: &str) -> Result<serde_json::Value, String> {
    if document.len() > MAX_INSTITUTION_STORE_BYTES {
        return Err(format!(
            "institution store exceeds the {} MiB limit",
            MAX_INSTITUTION_STORE_BYTES / (1024 * 1024)
        ));
    }
    let parsed: serde_json::Value = serde_json::from_str(document)
        .map_err(|_| "institution store is not valid JSON".to_string())?;
    if !parsed.is_object() {
        return Err("institution store must be a JSON object".to_string());
    }
    if parsed
        .get("schema_version")
        .and_then(serde_json::Value::as_u64)
        != Some(INSTITUTION_STORE_SCHEMA)
    {
        return Err("unsupported institution store schema version".to_string());
    }
    if !parsed.get("policy").map(serde_json::Value::is_object).unwrap_or(false) {
        return Err("institution store policy must be an object".to_string());
    }
    if !parsed
        .get("audit")
        .and_then(|audit| audit.get("records"))
        .map(serde_json::Value::is_array)
        .unwrap_or(false)
    {
        return Err("institution store audit.records must be an array".to_string());
    }
    Ok(parsed)
}

fn institution_store_path(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map(|path| path.join("institution-governance.json"))
        .map_err(|e| format!("could not resolve application data directory: {e}"))
}

fn save_institution_store_path(path: &Path, document: &str) -> Result<(), String> {
    let parsed = validate_institution_store(document)?;
    let parent = path
        .parent()
        .ok_or_else(|| "institution store has no parent directory".to_string())?;
    fs::create_dir_all(parent)
        .map_err(|e| format!("could not create institution store directory: {e}"))?;
    let bytes = serde_json::to_vec_pretty(&parsed)
        .map_err(|e| format!("could not serialize institution store: {e}"))?;
    let temp = PathBuf::from(format!("{}.{}.tmp", path.display(), std::process::id()));
    let result = (|| {
        let mut file = OpenOptions::new()
            .write(true)
            .create(true)
            .truncate(true)
            .open(&temp)
            .map_err(|e| format!("could not create institution store temporary file: {e}"))?;
        file.write_all(&bytes)
            .map_err(|e| format!("could not write institution store: {e}"))?;
        file.sync_all()
            .map_err(|e| format!("could not flush institution store: {e}"))?;
        drop(file);
        let backup = PathBuf::from(format!("{}.bak", path.display()));
        if path.exists() {
            replace_file_with_backup(path, &temp, &backup)
        } else {
            fs::rename(&temp, path)
                .map_err(|e| format!("could not finalize institution store: {e}"))
        }
    })();
    if result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    result
}

/// Load the governance document; returns the default document when absent or
/// corrupt (validated JSON only — corrupt governance state is never surfaced
/// as if it were real).
fn load_institution_store_path(path: &Path) -> Result<String, String> {
    if !path.exists() {
        return Ok(empty_institution_store());
    }
    let contents =
        fs::read_to_string(path).map_err(|e| format!("could not read institution store: {e}"))?;
    match validate_institution_store(&contents) {
        Ok(_) => Ok(contents),
        Err(_) => Ok(empty_institution_store()),
    }
}

/// Parse the currently-stored (admin-set) safety policy. Falls back to the
/// default policy if the stored value cannot be parsed — the default is the
/// STRICTER stance, so a corrupt policy never silently relaxes enforcement.
fn stored_safety_policy(document: &str) -> SafetyPolicy {
    serde_json::from_str::<serde_json::Value>(document)
        .ok()
        .and_then(|doc| doc.get("policy").cloned())
        .and_then(|policy| serde_json::from_value::<SafetyPolicy>(policy).ok())
        .unwrap_or_default()
}

fn parse_system_role(role: &str) -> Result<SystemRole, String> {
    match role.to_ascii_lowercase().as_str() {
        "operator" => Ok(SystemRole::Operator),
        "engineer" => Ok(SystemRole::Engineer),
        "administrator" => Ok(SystemRole::Administrator),
        other => Err(format!("INSTITUTION_BAD_ROLE: unknown workshop role '{other}'")),
    }
}

/// Pure authorization decision shaping (no Tauri state): evaluate the kernel
/// policy and render `{allowed, violation?}` JSON. Tested directly.
fn institution_authorize_decision(
    role: &str,
    request: &InstitutionActionRequest,
    policy: &SafetyPolicy,
) -> Result<String, String> {
    let role = parse_system_role(role)?;
    let value = match institution_authorize_action(role, request, policy) {
        Ok(()) => serde_json::json!({ "allowed": true, "action": request.action }),
        Err(violation) => serde_json::json!({ "allowed": false, "violation": violation }),
    };
    serde_json::to_string(&value).map_err(|e| e.to_string())
}

#[derive(serde::Deserialize)]
struct InstitutionAuthorizeRequest {
    role: String,
    request: InstitutionActionRequest,
}

/// Evaluate a workshop action against the STORED safety policy (never a policy
/// supplied by the caller), so authorization reflects the administrator's
/// configuration and cannot be relaxed per-call.
#[tauri::command]
fn institution_authorize(app: AppHandle, request: serde_json::Value) -> Result<String, String> {
    let parsed: InstitutionAuthorizeRequest =
        serde_json::from_value(request).map_err(|e| format!("INSTITUTION_BAD_REQUEST: {e}"))?;
    let document = load_institution_store_path(&institution_store_path(&app)?)?;
    let policy = stored_safety_policy(&document);
    institution_authorize_decision(&parsed.role, &parsed.request, &policy)
}

#[tauri::command]
fn institution_store_save(app: AppHandle, state: String) -> Result<(), String> {
    let path = institution_store_path(&app)?;
    save_institution_store_path(&path, &state)
}

#[tauri::command]
fn institution_store_load(app: AppHandle) -> Result<String, String> {
    let path = institution_store_path(&app)?;
    load_institution_store_path(&path)
}

/// Append a governed action to the tamper-evident audit chain. The kernel
/// computes the payload and entry hashes (the renderer cannot mint them), the
/// updated chain is persisted atomically, and the new record is returned.
#[tauri::command]
fn institution_audit_record(
    app: AppHandle,
    user_id: String,
    role: String,
    action: String,
    payload: String,
) -> Result<String, String> {
    let path = institution_store_path(&app)?;
    let document = load_institution_store_path(&path)?;
    let mut doc: serde_json::Value = serde_json::from_str(&document)
        .map_err(|_| "institution store is not valid JSON".to_string())?;
    let records: Vec<AuditRecord> = doc
        .get("audit")
        .and_then(|audit| audit.get("records"))
        .cloned()
        .and_then(|records| serde_json::from_value(records).ok())
        .unwrap_or_default();
    let mut chain = AuditChain::from_records(records);
    let timestamp = (unix_time_ms() / 1000) as u64;
    // Bind the record with the institution key when one is available so forging it
    // requires the key, not merely write access to the store file. Without a
    // credential backend the record is still hash-chained; `institution_audit_verify`
    // reports it as unauthenticated rather than implying protection it lacks.
    let record = match institution_audit_key() {
        Some(key) => chain
            .append_authenticated(&key, &user_id, &role, &action, payload.as_bytes(), timestamp)
            .map_err(|e| e.to_string())?,
        None => chain.append(&user_id, &role, &action, payload.as_bytes(), timestamp),
    };
    doc["audit"] = serde_json::json!({ "records": chain.records });
    let serialized =
        serde_json::to_string(&doc).map_err(|e| format!("could not serialize governance doc: {e}"))?;
    save_institution_store_path(&path, &serialized)?;
    serde_json::to_string(&record).map_err(|e| e.to_string())
}

/// Credential-store identity for the institution's audit-signing key.
const AUDIT_KEY_PROVIDER: &str = "institution";
const AUDIT_KEY_PROFILE: &str = "audit-signing-key";

/// Fetch the institution audit-signing key, provisioning one on first use.
///
/// The key lives in the OS credential store, NOT in the institution JSON store —
/// that separation is the whole point. An actor who can write `institution.json`
/// can already recompute the unkeyed hash chain; they must not also be able to
/// read the key that would let them recompute the MACs.
///
/// Returns `None` when no credential backend is available (non-Windows builds).
/// Callers then fall back to an unauthenticated append and must report that
/// honestly rather than implying cryptographic protection that is not present.
fn institution_audit_key() -> Option<Vec<u8>> {
    if let Ok(Some(existing)) = credential::read_secret(AUDIT_KEY_PROVIDER, AUDIT_KEY_PROFILE) {
        // A stored value we cannot decode is not silently replaced: overwriting it
        // would orphan every record already signed with it.
        return zylforge_kernel::institution::decode_audit_key(&existing);
    }
    let fresh = zylforge_kernel::institution::generate_audit_key().ok()?;
    let encoded = zylforge_kernel::institution::encode_audit_key(&fresh);
    match credential::set(AUDIT_KEY_PROVIDER, AUDIT_KEY_PROFILE, &encoded) {
        Ok(_) => Some(fresh.to_vec()),
        Err(_) => None,
    }
}

/// Verify the persisted audit chain. Reports the structural check and the
/// cryptographic check SEPARATELY, because they are different guarantees:
/// structural integrity catches corruption and un-rehashed edits, while
/// authenticity is what survives an actor holding the store file.
#[tauri::command]
fn institution_audit_verify(app: AppHandle) -> Result<String, String> {
    let document = load_institution_store_path(&institution_store_path(&app)?)?;
    let doc: serde_json::Value = serde_json::from_str(&document)
        .map_err(|_| "institution store is not valid JSON".to_string())?;
    let records: Vec<AuditRecord> = doc
        .get("audit")
        .and_then(|audit| audit.get("records"))
        .cloned()
        .and_then(|records| serde_json::from_value(records).ok())
        .unwrap_or_default();
    let chain = AuditChain::from_records(records);
    let structural = chain.verify_integrity();

    let (authenticity, key_available) = match institution_audit_key() {
        Some(key) => (chain.verify_authenticity(&key).ok(), true),
        None => (None, false),
    };

    serde_json::to_string(&serde_json::json!({
        "structural_integrity": structural,
        "key_available": key_available,
        "total": authenticity.map(|r| r.total),
        "authenticated": authenticity.map(|r| r.authenticated),
        "unauthenticated": authenticity.map(|r| r.unauthenticated),
        "forged": authenticity.map(|r| r.forged),
        "fully_authentic": authenticity.map(|r| r.is_fully_authentic()),
    }))
    .map_err(|e| e.to_string())
}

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
        other => Err(format!("DECISION_BAD_ROLE: unknown workshop role '{other}'")),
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
    Ok(serde_json::to_string(&serde_json::json!({ "role": parsed.label() }))
        .map_err(|e| e.to_string())?)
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
    Ok(serde_json::to_string(&serde_json::json!({ "role": role }))
        .map_err(|e| e.to_string())?)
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
fn decision_context_from_session(state: &AppState) -> Result<Option<DecisionProjectContext>, String> {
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
        .record_draft_with_context(snapshot, &authority, (unix_time_ms() / 1000) as u64, context.as_ref())
        .map_err(|e| format!("DECISION_RECORD_DENIED: {e}"))?;
    let serialized =
        serde_json::to_string(&log).map_err(|e| format!("could not serialize decision log: {e}"))?;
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
        Ok(()) => Ok(serde_json::json!({ "verified": true, "decisions": log.list().len() })
            .to_string()),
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
// coordinates (point distance, straight-edge angle). Every result carries its
// kernel, method, unit, tolerance, and validation status. Radius/diameter and
// true min-distance are intentionally absent — cadrum 0.8.16 exposes no
// curve-type / BRepExtrema FFI, and a fabricated value is worse than none.
// ---------------------------------------------------------------------------

/// All solid-level measurements for a loaded shape, each provenance-bound.
fn solid_measurements(shape: &ShapeHandle) -> Vec<measurement::MeasurementResult> {
    let mut out = vec![
        measurement::solid_volume(shape.volume_mm3, None),
        measurement::surface_area(shape.area_mm2, None),
        measurement::bounding_dimensions(shape.bounding_box_mm, None),
    ];
    out.extend(shape.edges.iter().map(|edge| measurement::edge_length(edge, None)));
    out.extend(
        shape
            .faces
            .iter()
            .map(|face| measurement::face_boundary_edges(face.id, face.edge_ids.len(), None)),
    );
    out
}

/// Look up a loaded edge by its string id (the renderer-facing identity).
fn loaded_edge<'a>(shape: &'a ShapeHandle, id: &str) -> Result<&'a EdgeData, String> {
    let parsed = id
        .parse::<u64>()
        .map_err(|_| format!("invalid edge id: {id}"))?;
    shape
        .edges
        .iter()
        .find(|edge| edge.id == parsed)
        .ok_or_else(|| format!("edge {id} is not present in the loaded shape"))
}

#[tauri::command]
fn measure_loaded_solid(state: State<'_, AppState>) -> Result<String, String> {
    let loaded = state.loaded_shape.lock().map_err(|e| e.to_string())?;
    let shape = loaded
        .as_ref()
        .ok_or_else(|| "no STEP shape is loaded".to_string())?;
    serde_json::to_string(&solid_measurements(shape)).map_err(|e| e.to_string())
}

/// Distance between two model-space points (mm). Points come from renderer
/// picks; the kernel computes the deterministic Euclidean distance.
#[tauri::command]
fn measure_point_distance(a: [f64; 3], b: [f64; 3]) -> Result<String, String> {
    match measurement::point_to_point_distance(a, b) {
        Ok(result) => serde_json::to_string(&result).map_err(|e| e.to_string()),
        Err(error) => Err(serde_json::to_string(&error).unwrap_or(error.message)),
    }
}

/// Undirected angle between two loaded straight edges (deg). A curved/closed
/// edge returns a typed error rather than a meaningless number.
#[tauri::command]
fn measure_edge_angle(
    state: State<'_, AppState>,
    edge_a: String,
    edge_b: String,
) -> Result<String, String> {
    let loaded = state.loaded_shape.lock().map_err(|e| e.to_string())?;
    let shape = loaded
        .as_ref()
        .ok_or_else(|| "no STEP shape is loaded".to_string())?;
    let a = loaded_edge(shape, &edge_a)?;
    let b = loaded_edge(shape, &edge_b)?;
    match measurement::edge_angle(a, b, measurement::LINEAR_EDGE_TOLERANCE_MM) {
        Ok(result) => serde_json::to_string(&result).map_err(|e| e.to_string()),
        Err(error) => Err(serde_json::to_string(&error).unwrap_or(error.message)),
    }
}

fn main() {
    // Initialize kernel
    if let Err(e) = kernel_init() {
        eprintln!("Kernel init failed: {}", e);
        std::process::exit(1);
    }

    tauri::Builder::default()
        .setup(|app| {
            // Initialize shared state
            let geometry = GeometryEngine::new().map_err(|e| e.to_string())?;
            let ai = AiRuntime::new();

            app.manage(AppState {
                geometry: Mutex::new(geometry),
                ai: Arc::new(Mutex::new(ai)),
                loaded_shape: Mutex::new(None),
                geometry_document: Mutex::new(zylforge_kernel::plan::GeometryDocument::default()),
                approval_authority: ApprovalAuthority::generate(),
                decision_authority: Mutex::new(DecisionAuthority::default()),
                session_project: Mutex::new(None),
                session_model: Mutex::new(zylforge_kernel::model::Model::new(
                    zylforge_kernel::model::ModelId::from_string("session-model"),
                )),
            });

            Ok(())
        })
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            get_kernel_status,
            load_step_file,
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
            get_session_model_fingerprint,
            ai_capabilities,
            debug_voice_log,
            credential_status,
            credential_set,
            credential_delete,
            test_ai_provider_connection,
            ai_register_provider,
            ai_chat_send,
            ai_chat_stream_start,
            ai_transcribe_audio,
            gate_evaluate,
            constraint_evaluate,
            measure_constraints,
            window_control,
            get_app_version,
            plan_modelling_operation,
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
            measure_edge_angle
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::{
        ai_capability_report, atomic_create_project, classify_project_error,
        decision_context_from_session, export_geometry_operation_inner, load_workspace_store_path,
        materialize_sample, open_project_path, parse_approved_operation, read_recent_projects,
        validate_modelling_operation,
        read_recovery_entries, record_recent_project, sanitize_upload_name, save_project_path,
        save_workspace_store_path, empty_institution_store, institution_authorize_decision,
        load_education_store_path, load_institution_store_path, save_education_store_path,
        save_institution_store_path, select_shape_entity, serialize_shape, serialize_shape_data,
        sha256_file, solid_measurements, stage_upload, validate_recovery_snapshot,
        validate_window_action, validated_existing_step_path, write_recent_projects,
        write_recovery_snapshot_path, AppState, RecentProjectEntry, SessionProjectContext,
        MAX_EDUCATION_STORE_BYTES, MAX_INSTITUTION_STORE_BYTES, MAX_RECOVERY_BYTES,
        MAX_UPLOAD_BYTES, MAX_WORKSPACE_STORE_BYTES, SAMPLE_STEP,
    };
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
            approval_authority: ApprovalAuthority::generate(),
            decision_authority: Mutex::new(DecisionAuthority::default()),
            session_project: Mutex::new(None),
            session_model: Mutex::new(zylforge_kernel::model::Model::new(
                zylforge_kernel::model::ModelId::from_string("test-session-model"),
            )),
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
            "application_version": "0.1.0",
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
                    "applicationVersion":"0.1.0","sourceFingerprint":""}}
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
        let plan = zylforge_kernel::plan::plan_geometry_operation(
            "box 10x20x30",
            &authority,
        )
        .unwrap();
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
                Availability::Ready,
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
        let report = ai_capability_report(&statuses);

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
        let report = ai_capability_report(&statuses);
        assert_eq!(report["text_intent"]["available"], false);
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
                })
                .collect(),
            temperature: 0.7,
            tools: Vec::new(),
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
        let backup: serde_json::Value = serde_json::from_str(
            &fs::read_to_string(format!("{}.bak", path.display())).unwrap(),
        )
        .unwrap();
        assert_eq!(backup["completed_module_ids"].as_array().unwrap().len(), 1);

        // A corrupt store loads as empty progress — never surfaced as valid.
        fs::write(&path, "not json").unwrap();
        let recovered: serde_json::Value =
            serde_json::from_str(&load_education_store_path(&path).unwrap()).unwrap();
        assert_eq!(recovered["completed_module_ids"].as_array().unwrap().len(), 0);

        // Schema/shape validation and the size cap are enforced before any write.
        assert!(save_education_store_path(&path, r#"{"schema_version":2,"completed_module_ids":[],"passed_task_ids":[]}"#)
            .unwrap_err()
            .contains("schema"));
        assert!(save_education_store_path(&path, r#"{"schema_version":1,"completed_module_ids":{},"passed_task_ids":[]}"#)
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
        assert_eq!(context.geometry_fingerprint.as_deref(), Some(expected.as_str()));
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
        assert!(
            save_institution_store_path(&path, r#"{"schema_version":2,"policy":{},"audit":{"records":[]}}"#)
                .unwrap_err()
                .contains("schema")
        );
        assert!(
            save_institution_store_path(&path, r#"{"schema_version":1,"policy":[],"audit":{"records":[]}}"#)
                .unwrap_err()
                .contains("policy")
        );
        assert!(
            save_institution_store_path(&path, r#"{"schema_version":1,"policy":{},"audit":{"records":{}}}"#)
                .unwrap_err()
                .contains("records")
        );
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
        let two_points: zylforge_kernel::plan::PlannedOperation = serde_json::from_value(
            serde_json::json!({
                "op": "extrude_profile",
                "profile": { "profile": "polygon", "points_mm": [[0.0,0.0,0.0], [1.0,0.0,0.0]] },
                "vector_mm": [0.0, 0.0, 10.0]
            }),
        )
        .expect("the wire shape must deserialize");
        let error = validate_modelling_operation(&two_points)
            .expect_err("a two-point polygon is not a face");
        assert!(error.contains("PROFILE_POINT_COUNT"), "got: {error}");
    }

    #[test]
    fn validate_modelling_operation_refuses_a_nameless_boolean_tool() {
        let op: zylforge_kernel::plan::PlannedOperation = serde_json::from_value(
            serde_json::json!({ "op": "boolean_active", "kind": "subtract", "tool_feature": "  " }),
        )
        .unwrap();
        let error = validate_modelling_operation(&op).expect_err("an unnamed tool must be refused");
        assert!(error.contains("BOOLEAN_TOOL_MISSING"), "got: {error}");
    }

    #[test]
    fn validate_modelling_operation_refuses_a_non_positive_blend_tolerance() {
        let op: zylforge_kernel::plan::PlannedOperation = serde_json::from_value(
            serde_json::json!({
                "op": "fillet_active",
                "radius_mm": 2.0,
                "edges": { "edges": "at_z", "z_mm": 10.0, "tol_mm": 0.0 }
            }),
        )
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

    /// The plan the renderer receives must carry a token whose hashes the kernel
    /// computed, and it must be usable for execution without re-derivation.
    #[test]
    fn a_planned_modelling_operation_is_bound_by_the_kernels_own_hashes() {
        let authority = ApprovalAuthority::generate();
        let operation: zylforge_kernel::plan::PlannedOperation = serde_json::from_value(
            serde_json::json!({
                "op": "extrude_profile",
                "profile": rect_profile_json(100.0, 50.0),
                "vector_mm": [0.0, 0.0, 20.0]
            }),
        )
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
        assert!(plan.approval_token.is_none(), "unauthorized plans carry no token");

        zylforge_kernel::plan::authorize_plan(&mut plan, &authority).expect("must authorize");
        assert!(plan.approval_token.is_some());
        assert!(
            plan.summary.contains("100000"),
            "the approval summary must show the expected volume: {}",
            plan.summary
        );

        // A DIFFERENT profile must not verify against this plan's token.
        let tampered: zylforge_kernel::plan::PlannedOperation = serde_json::from_value(
            serde_json::json!({
                "op": "extrude_profile",
                "profile": rect_profile_json(100.5, 50.0),
                "vector_mm": [0.0, 0.0, 20.0]
            }),
        )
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
}
