//! Project persistence: save/open, recovery snapshots, recent projects.
//! Extracted from main.rs to reduce monolith size.

use sha2::{Digest, Sha256};
use std::fs::{self, File, OpenOptions};
use std::io::{BufReader, Read, Write};
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager, State};

use crate::commands::util::{
    has_project_extension, has_step_extension, resolve_export_path, unix_time_ms,
};
use crate::{AppState, SessionProjectContext};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

pub const MAX_PROJECT_BYTES: usize = 10 * 1024 * 1024;
const PROJECT_SCHEMA_V1: u64 = 1;
const PROJECT_SCHEMA_CURRENT: u64 = 2;
const MAX_RECENT_PROJECTS: usize = 20;
const RECENT_PROJECTS_SCHEMA: u64 = 1;
pub const MAX_RECOVERY_BYTES: usize = 5 * 1024 * 1024;
const RECOVERY_SCHEMA: u64 = 1;

/// Maximum size for an embedded native model within a project document (10 MiB).
const MAX_NATIVE_MODEL_BYTES: usize = 10 * 1024 * 1024;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

fn project_error(code: &str, message: impl Into<String>) -> String {
    serde_json::json!({ "code": code, "message": message.into() }).to_string()
}

pub fn classify_project_error(message: String) -> String {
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
    } else if message.contains("native_model") && message.contains("malformed") {
        "NATIVE_MODEL_INVALID"
    } else if message.contains("native_model") && message.contains("regeneration") {
        "NATIVE_MODEL_REGENERATION_FAILED"
    } else if message.contains("source") || message.contains("project path") {
        "PROJECT_INVALID"
    } else {
        "PROJECT_OPERATION_FAILED"
    };
    project_error(code, message)
}

/// Returns `true` when the project document carries an embedded native model
/// (the `native_model` key is a non-null object). This determines the project
/// mode: native vs. imported-STEP.
pub fn is_native_project(parsed: &serde_json::Value) -> bool {
    parsed
        .get("native_model")
        .and_then(|v| v.as_object())
        .is_some()
}

pub fn validated_existing_step_path(path: &Path) -> Result<PathBuf, String> {
    let absolute = resolve_export_path(path.to_string_lossy().as_ref())?;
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

pub fn sha256_file(path: &Path) -> Result<String, String> {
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

// ---------------------------------------------------------------------------
// Recovery snapshots
// ---------------------------------------------------------------------------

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

pub fn validate_recovery_snapshot(document: &str) -> Result<serde_json::Value, String> {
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

pub fn read_recovery_entries(directory: &Path) -> Vec<serde_json::Value> {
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

pub fn write_recovery_snapshot_path(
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
        crate::replace_file_with_backup(&path, &temp, &backup)
    } else {
        fs::rename(&temp, &path).map_err(|e| format!("could not finalize recovery snapshot: {e}"))
    };
    if result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    result
}

// ---------------------------------------------------------------------------
// Recent projects
// ---------------------------------------------------------------------------

#[derive(Clone, Debug, serde::Deserialize, serde::Serialize)]
pub struct RecentProjectEntry {
    pub project_id: String,
    pub display_name: String,
    pub path: String,
    pub last_opened_unix_ms: u128,
    pub schema_version: u64,
}

#[derive(Debug, serde::Deserialize, serde::Serialize)]
struct RecentProjectStore {
    schema_version: u64,
    entries: Vec<RecentProjectEntry>,
}

pub fn read_recent_projects(path: &Path) -> Vec<RecentProjectEntry> {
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

pub fn write_recent_projects(path: &Path, entries: &[RecentProjectEntry]) -> Result<(), String> {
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
        crate::replace_file_with_backup(path, &temp, &backup)
    } else {
        fs::rename(&temp, path).map_err(|e| format!("could not finalize recent projects: {e}"))
    };
    if result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    result
}

pub fn record_recent_project(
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

// ---------------------------------------------------------------------------
// Project save/open
// ---------------------------------------------------------------------------

#[cfg_attr(not(test), allow(dead_code))]
pub fn atomic_create_project(path: &Path, document: &str) -> Result<(), String> {
    if !has_project_extension(path) {
        return Err("project path must end with .zylforge.json".to_string());
    }
    if document.len() > MAX_PROJECT_BYTES {
        return Err("project document exceeds the 10 MiB limit".to_string());
    }
    let parsed: serde_json::Value = serde_json::from_str(document)
        .map_err(|_| "project document is not valid JSON".to_string())?;
    supported_project_schema(&parsed)?;

    if is_native_project(&parsed) {
        // Native project: validate native_model is present and well-formed.
        let native = parsed
            .get("native_model")
            .and_then(|v| v.as_object())
            .ok_or_else(|| "native project document is missing native_model".to_string())?;
        if native.get("schema_version").and_then(|v| v.as_u64()) != Some(3) {
            return Err(
                "native model schema_version must be 3 (kernel v3 model definition)".to_string(),
            );
        }
        if native
            .get("model_id")
            .and_then(|v| v.as_str())
            .is_none_or(str::is_empty)
        {
            return Err("native model is missing model_id".to_string());
        }
    } else {
        // STEP project: source_path is required.
        let source_path = parsed
            .get("source_path")
            .and_then(serde_json::Value::as_str)
            .unwrap_or("");
        if source_path.is_empty() {
            return Err("project document is missing source_path".to_string());
        }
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

    if !is_native_project(&parsed) {
        // STEP project: source_path is required.
        if parsed
            .get("source_path")
            .and_then(serde_json::Value::as_str)
            .is_none_or(str::is_empty)
        {
            return Err("project document is missing source_path".to_string());
        }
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
pub struct ProjectOpenResult {
    pub schema_version: u64,
    pub project_path: String,
    pub source_path: String,
    pub source_file: String,
    pub source_status: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub saved_fingerprint: Option<String>,
    /// Recomputed content fingerprint (STEP file sha256 / native model
    /// fingerprint). Omitted when it could not be computed (G1-03).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub current_fingerprint: Option<String>,
    pub project_document: serde_json::Value,
    /// Embedded native Model v3 definition, present only for native projects.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub native_model: Option<serde_json::Value>,
}

pub fn open_project_path(path: &Path) -> Result<ProjectOpenResult, String> {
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

    let native_model = if is_native_project(&parsed) {
        let model = parsed
            .get("native_model")
            .cloned()
            .ok_or_else(|| "native project is missing native_model".to_string())?;
        // Validate size: reject unreasonably large embedded models.
        let model_bytes = serde_json::to_vec(&model)
            .map_err(|e| format!("could not measure native model: {e}"))?;
        if model_bytes.len() > MAX_NATIVE_MODEL_BYTES {
            return Err(format!(
                "embedded native model is {} bytes, exceeds {} byte limit",
                model_bytes.len(),
                MAX_NATIVE_MODEL_BYTES
            ));
        }
        // Validate v3 schema_version within the embedded model.
        if model.get("schema_version").and_then(|v| v.as_u64()) != Some(3) {
            return Err(
                "native model schema_version must be 3 (kernel v3 model definition)".to_string(),
            );
        }
        if model
            .get("model_id")
            .and_then(|v| v.as_str())
            .is_none_or(str::is_empty)
        {
            return Err("native model is missing model_id".to_string());
        }
        Some(model)
    } else {
        None
    };

    let source_path = if native_model.is_some() {
        // Native projects do not require an external source file.
        String::new()
    } else {
        parsed
            .get("source_path")
            .and_then(serde_json::Value::as_str)
            .filter(|value| !value.is_empty())
            .ok_or_else(|| "project document is missing source_path".to_string())?
            .to_string()
    };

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

    let (source_file, current_fingerprint, source_status) = if let Some(ref nm) = native_model {
        // Native project: no STEP file to hash. G1-03 — recompute the model
        // fingerprint from the embedded definition and compare it against BOTH
        // stored copies (native_model + envelope). A disagreement is detected
        // here and surfaced as `source_status = "mismatch"`; it is never
        // silently tolerated. Projects with no stored fingerprint surface as
        // "unverified", mirroring the STEP path.
        let stored_native = nm
            .get("model_fingerprint")
            .and_then(serde_json::Value::as_str)
            .filter(|value| !value.is_empty())
            .map(str::to_owned);
        let stored_envelope = parsed
            .get("model_fingerprint")
            .and_then(serde_json::Value::as_str)
            .filter(|value| !value.is_empty())
            .map(str::to_owned);
        // Saved copy: native_model is authoritative, envelope is the fallback
        // (the same selection rule the save path stamps back into the envelope).
        let saved = stored_native.clone().or(stored_envelope.clone());
        let recomputed = zylforge_kernel::model::serde_v3::from_v3_document(nm)
            .ok()
            .map(|model| zylforge_kernel::model::model_fingerprint(&model));
        let source_status: &'static str = match (&saved, &recomputed) {
            (None, _) => "unverified",
            // Content could not be parsed — verification impossible, not a mismatch.
            (Some(_), None) => "unverified",
            (Some(saved), Some(current)) => {
                let copies_agree = stored_native
                    .as_deref()
                    .is_none_or(|value| value.eq_ignore_ascii_case(saved))
                    && stored_envelope
                        .as_deref()
                        .is_none_or(|value| value.eq_ignore_ascii_case(saved));
                if copies_agree && current.eq_ignore_ascii_case(saved) {
                    "verified"
                } else {
                    "mismatch"
                }
            }
        };
        (String::new(), recomputed, source_status)
    } else {
        // STEP project: validate the source file exists and fingerprint it.
        let source = validated_source_path(path, &source_path)?;
        let current_fp = sha256_file(&source)?;
        let sf = parsed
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
        let ss = match saved_fingerprint {
            Some(saved) if saved.eq_ignore_ascii_case(&current_fp) => "verified",
            Some(_) => "changed",
            None => "unverified",
        };
        (sf, Some(current_fp), ss)
    };

    Ok(ProjectOpenResult {
        schema_version,
        project_path: path.to_string_lossy().into_owned(),
        source_path,
        source_file,
        source_status,
        saved_fingerprint: saved_fingerprint.map(str::to_ascii_lowercase),
        current_fingerprint,
        project_document: parsed,
        native_model,
    })
}

fn set_session_project_from_document(state: &AppState, document: &serde_json::Value) {
    let project_id = document
        .get("project_id")
        .and_then(serde_json::Value::as_str)
        .map(str::to_owned)
        .filter(|id| !id.is_empty());
    // D0: the envelope's model_fingerprint (stamped by save_project_path from
    // the authoritative native model, or carried by the opened document) is
    // the SAVED engineering state the dirty indicator compares against.
    let saved_fingerprint = document
        .get("model_fingerprint")
        .and_then(serde_json::Value::as_str)
        .map(str::to_owned)
        .filter(|f| !f.is_empty());
    let mut session = state.session_project.lock().expect("session project lock");
    *session = project_id.map(|project_id| SessionProjectContext {
        project_id,
        saved_fingerprint,
    });
}

pub fn save_project_path(project_path: &Path, document: &str) -> Result<(), String> {
    let mut parsed: serde_json::Value = serde_json::from_str(document)
        .map_err(|_| "project document is not valid JSON".to_string())?;

    if is_native_project(&parsed) {
        // Native project: validate native_model, stamp model_fingerprint.
        let native = parsed
            .get("native_model")
            .and_then(|v| v.as_object())
            .ok_or_else(|| "native project document is missing native_model".to_string())?;
        if native.get("schema_version").and_then(|v| v.as_u64()) != Some(3) {
            return Err(
                "native model schema_version must be 3 (kernel v3 model definition)".to_string(),
            );
        }
        if native
            .get("model_id")
            .and_then(|v| v.as_str())
            .is_none_or(str::is_empty)
        {
            return Err("native model is missing model_id".to_string());
        }
        // Stamp the envelope-level model_fingerprint from the authoritative
        // native_model for downstream consumers.
        let model_fingerprint = native
            .get("model_fingerprint")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        parsed["model_fingerprint"] = serde_json::json!(model_fingerprint);
    } else {
        // STEP project: existing fingerprint logic.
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
    }

    let enriched = serde_json::to_string_pretty(&parsed)
        .map_err(|e| format!("could not serialize project document: {e}"))?;
    atomic_replace_project(project_path, &enriched)
}

// ---------------------------------------------------------------------------
// Tauri commands
// ---------------------------------------------------------------------------

#[tauri::command]
pub fn save_project_file(
    app: AppHandle,
    state: State<'_, AppState>,
    path: String,
    document: String,
) -> Result<(), String> {
    // The session assembly is native state. Stamping it into the saved
    // envelope makes the saved document describe the assembly the kernel
    // actually holds, instead of relying on the renderer to mirror it.
    let document = attach_session_assembly(state.inner(), &document)?;
    save_project_path(Path::new(&path), &document).map_err(classify_project_error)?;
    if let Ok(parsed) = serde_json::from_str::<serde_json::Value>(&document) {
        set_session_project_from_document(state.inner(), &parsed);
        if let Ok(recent_path) = recent_projects_path(&app) {
            let _ = record_recent_project(&recent_path, Path::new(&path), &parsed);
        }
    }
    Ok(())
}

/// Insert the native session assembly into a project document before saving.
fn attach_session_assembly(state: &AppState, document: &str) -> Result<String, String> {
    let mut parsed: serde_json::Value = serde_json::from_str(document)
        .map_err(|_| "project document is not valid JSON".to_string())?;
    let assembly = state.assembly.lock().map_err(|e| e.to_string())?;
    zylforge_kernel::assembly::persist::validate(&assembly)
        .map_err(|e| project_error("PROJECT_ASSEMBLY_INVALID", e))?;
    parsed["assembly"] =
        serde_json::to_value(zylforge_kernel::assembly::assembly_to_document(&assembly))
            .map_err(|e| project_error("PROJECT_OPERATION_FAILED", e.to_string()))?;
    serde_json::to_string(&parsed)
        .map_err(|e| project_error("PROJECT_OPERATION_FAILED", e.to_string()))
}

/// Restore the session assembly from an opened project document.
///
/// A document without an `assembly` key is an older project with no assembly;
/// the session starts empty rather than keeping whatever was open before.
fn restore_session_assembly(state: &AppState, document: &str) -> Result<(), String> {
    let parsed: serde_json::Value = serde_json::from_str(document)
        .map_err(|_| "project document is not valid JSON".to_string())?;
    let assembly = match parsed.get("assembly") {
        Some(value) => zylforge_kernel::assembly::persist::from_json(&value.to_string())
            .map_err(|e| project_error("PROJECT_ASSEMBLY_INVALID", e))?,
        None => zylforge_kernel::assembly::AssemblyModel::new(),
    };
    *state.assembly.lock().map_err(|e| e.to_string())? = assembly;
    state
        .assembly_history
        .lock()
        .map_err(|e| e.to_string())?
        .clear();
    state
        .assembly_audit
        .lock()
        .map_err(|e| e.to_string())?
        .clear();
    Ok(())
}

#[tauri::command]
pub fn open_project_file(
    app: AppHandle,
    state: State<'_, AppState>,
    path: String,
) -> Result<String, String> {
    let result = open_project_path(Path::new(&path)).map_err(classify_project_error)?;
    // Validate and install the assembly before the rest of the session is
    // switched over: a corrupt assembly must leave the previous project
    // untouched, not half-open it and then fail.
    restore_session_assembly(state.inner(), &result.project_document.to_string())
        .map_err(classify_project_error)?;
    set_session_project_from_document(state.inner(), &result.project_document);
    if let Ok(recent_path) = recent_projects_path(&app) {
        let _ = record_recent_project(&recent_path, Path::new(&path), &result.project_document);
    }
    serde_json::to_string(&result)
        .map_err(|e| project_error("PROJECT_OPERATION_FAILED", e.to_string()))
}

#[tauri::command]
pub fn list_recent_projects(app: AppHandle) -> Result<String, String> {
    let path = recent_projects_path(&app)?;
    let entries = read_recent_projects(&path);
    write_recent_projects(&path, &entries)?;
    serde_json::to_string(&entries)
        .map_err(|e| project_error("PROJECT_OPERATION_FAILED", e.to_string()))
}

#[tauri::command]
pub fn remove_recent_project(app: AppHandle, project_id: String) -> Result<(), String> {
    let path = recent_projects_path(&app)?;
    let mut entries = read_recent_projects(&path);
    entries.retain(|entry| entry.project_id != project_id);
    write_recent_projects(&path, &entries)
}

#[tauri::command]
pub fn clear_recent_projects(app: AppHandle) -> Result<(), String> {
    let path = recent_projects_path(&app)?;
    if path.exists() {
        fs::remove_file(path).map_err(|e| format!("could not clear recent projects: {e}"))?;
    }
    Ok(())
}

#[tauri::command]
pub fn write_recovery_snapshot(app: AppHandle, document: String) -> Result<(), String> {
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
pub fn list_recovery_snapshots(app: AppHandle) -> Result<String, String> {
    let directory = recovery_directory(&app)?;
    serde_json::to_string(&serde_json::json!({
        "snapshots": read_recovery_entries(&directory),
        "corrupt_count": corrupt_recovery_count(&directory),
    }))
    .map_err(|e| project_error("RECOVERY_READ_FAILED", e.to_string()))
}

#[tauri::command]
pub fn discard_recovery_snapshot(app: AppHandle, project_id: String) -> Result<(), String> {
    let path = recovery_path(&recovery_directory(&app)?, &project_id);
    if path.exists() {
        fs::remove_file(path)
            .map_err(|e| project_error("RECOVERY_DISCARD_FAILED", e.to_string()))?;
    }
    Ok(())
}

#[tauri::command]
pub fn clear_recovery_snapshot(app: AppHandle, project_id: String) -> Result<(), String> {
    discard_recovery_snapshot(app, project_id)
}

#[tauri::command]
pub fn discard_corrupt_recovery_snapshots(app: AppHandle) -> Result<(), String> {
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

// ---------------------------------------------------------------------------
// Tests (owner-gate recovery 2026-10-06): the save/open boundary at the REAL
// filesystem. The D1.4 manual gate failed on exactly this boundary, so the
// round trip is proven against a temp directory, not a mock.
// ---------------------------------------------------------------------------
#[cfg(test)]
mod owner_gate_persistence_tests {
    use super::*;

    /// A D1.4-representative project envelope: native model + a sketch holding
    /// a rectangle, its constraints, and kernel-created pattern links
    /// (PatternOffset) — the state the manual gate must survive.
    fn representative_document() -> String {
        serde_json::json!({
            "schema_version": 2,
            "project_id": "d14-owner-gate-test",
            "project_name": "D14 Owner Gate Round Trip",
            "created_at": "2026-10-06T00:00:00.000Z",
            "modified_at": "2026-10-06T00:00:00.000Z",
            "native_model": {
                "schema_version": 3,
                "model_id": "m-d14-roundtrip",
                "model_fingerprint": "fp-d14-roundtrip",
                "features": [
                    { "id": "f-sphere", "kind": "create_sphere", "params": { "radius": 10.0 } }
                ]
            },
            "sketch": {
                "points": [
                    { "id": "p0", "x": 0.0, "y": 0.0, "fixed": true },
                    { "id": "p1", "x": 95.0, "y": 0.0, "fixed": false },
                    { "id": "p2", "x": 95.0, "y": 70.0, "fixed": false },
                    { "id": "p3", "x": 0.0, "y": 70.0, "fixed": false },
                    { "id": "p4", "x": 20.0, "y": 0.0, "fixed": false },
                    { "id": "p5", "x": 115.0, "y": 0.0, "fixed": false }
                ],
                "segments": [
                    { "id": "s0", "type": "line", "p1": "p0", "p2": "p1" },
                    { "id": "s1", "type": "line", "p1": "p1", "p2": "p2" },
                    { "id": "s2", "type": "line", "p1": "p2", "p2": "p3" },
                    { "id": "s3", "type": "line", "p1": "p3", "p2": "p0" },
                    { "id": "s4", "type": "line", "p1": "p4", "p2": "p5" }
                ],
                "constraints": [
                    { "type": "horizontal", "segmentId": "s0" },
                    { "type": "distance", "p1": "p0", "p2": "p1", "distanceMm": 95 },
                    { "type": "distance", "p1": "p1", "p2": "p2", "distanceMm": 70 },
                    { "type": "pattern_offset", "p1": "p0", "p2": "p4", "dx": 20, "dy": 0 },
                    { "type": "pattern_offset", "p1": "p1", "p2": "p5", "dx": 20, "dy": 0 }
                ],
                "metadata": {
                    "created": "2026-10-06T00:00:00.000Z",
                    "modified": "2026-10-06T00:00:00.000Z",
                    "units": "mm",
                    "gridSize": 5
                }
            },
            "viewport": {},
            "geometry_summary": { "volume_mm3": 4188.79 }
        })
        .to_string()
    }

    /// FILESYSTEM + ROUND-TRIP: save to a real temp file, assert exact
    /// existence, read the bytes back, reopen through the loader, and compare
    /// the D1.4-owned state semantically. This is the boundary the owner's
    /// manual gate crosses; a mocked Ok is not proof here.
    #[test]
    fn d14_owner_gate_save_then_reopen_preserves_the_project_and_sketch_state() {
        let dir = std::env::temp_dir().join("zylforge-d14-owner-gate-test");
        fs::create_dir_all(&dir).expect("temp dir");
        let path = dir.join("D14_OWNER_GATE_TEST.zylforge.json");
        let _ = fs::remove_file(&path);

        let document = representative_document();

        // SAVE: the real write path (atomic replace + fingerprint stamping).
        save_project_path(&path, &document).expect("save must succeed");

        // DISK TRUTH: the file exists, non-empty, parseable.
        let metadata = fs::metadata(&path).expect("file exists after save");
        assert!(metadata.is_file(), "the saved project is a regular file");
        assert!(metadata.len() > 0, "the saved project is non-empty");
        let bytes = fs::read_to_string(&path).expect("read back");
        let on_disk: serde_json::Value = serde_json::from_str(&bytes).expect("parses");

        // The stamped fingerprint travels at the envelope level.
        assert_eq!(
            on_disk["model_fingerprint"].as_str(),
            Some("fp-d14-roundtrip"),
            "the envelope carries the model fingerprint"
        );

        // REOPEN through the real loader.
        let result = open_project_path(&path).expect("reopen must succeed");
        let reopened: serde_json::Value =
            serde_json::to_value(&result.project_document).expect("document serializable");

        // The reopened project IS the saved project (not a sample fallback).
        assert_eq!(
            reopened["project_id"].as_str(),
            Some("d14-owner-gate-test"),
            "the reopened project identity matches"
        );
        assert!(result.native_model.is_some(), "native model restores");

        // SKETCH-OWNED D1.4 STATE survives verbatim.
        let sketch = reopened
            .get("sketch")
            .and_then(|v| v.as_object())
            .expect("the sketch rides in the envelope");
        assert_eq!(
            sketch
                .get("points")
                .and_then(|v| v.as_array())
                .map(|a| a.len()),
            Some(6),
            "all six sketch points survive"
        );
        assert_eq!(
            sketch
                .get("segments")
                .and_then(|v| v.as_array())
                .map(|a| a.len()),
            Some(5),
            "all five segments survive"
        );
        let constraints = sketch
            .get("constraints")
            .and_then(|v| v.as_array())
            .expect("constraints survive");
        assert_eq!(constraints.len(), 5, "all five constraints survive");
        // The pattern LINKAGE (the SKETCH-021 acceptance state) survives with
        // its constants intact.
        let links: Vec<&serde_json::Value> = constraints
            .iter()
            .filter(|c| c.get("type").and_then(|v| v.as_str()) == Some("pattern_offset"))
            .collect();
        assert_eq!(links.len(), 2, "both pattern links survive");
        assert_eq!(links[0].get("dx").and_then(|v| v.as_f64()), Some(20.0));
        assert_eq!(links[0].get("dy").and_then(|v| v.as_f64()), Some(0.0));
        // The rectangle dimensions survive.
        assert!(
            constraints.iter().any(|c| {
                c.get("type").and_then(|v| v.as_str()) == Some("distance")
                    && c.get("distanceMm").and_then(|v| v.as_f64()) == Some(95.0)
            }),
            "the 95mm dimension survives"
        );

        // Cleanup.
        let _ = fs::remove_file(&path);
        let _ = fs::remove_dir(&dir);
    }

    /// A path WITHOUT the project extension is refused at reopen — the open
    /// boundary the native dialog's extension behaviour must respect.
    #[test]
    fn d14_reopen_refuses_a_non_project_extension() {
        let dir = std::env::temp_dir().join("zylforge-d14-owner-gate-test2");
        fs::create_dir_all(&dir).expect("temp dir");
        let path = dir.join("no-extension");
        fs::write(&path, representative_document()).expect("write");
        let err = open_project_path(&path).expect_err("must refuse");
        assert!(
            err.contains(".zylforge.json"),
            "the refusal names the extension requirement: {err}"
        );
        let _ = fs::remove_file(&path);
        let _ = fs::remove_dir(&dir);
    }
}
