//! Workspace and education progress stores. Both follow the same
//! atomic/validated/bounded pattern: validate the JSON, write to a temp file,
//! sync, then atomically rename with a `.bak` backup.

use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager};

// ---------------------------------------------------------------------------
// Workspace store
// ---------------------------------------------------------------------------

pub const MAX_WORKSPACE_STORE_BYTES: usize = 1024 * 1024;

pub fn validate_workspace_store(document: &str) -> Result<serde_json::Value, String> {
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

pub fn workspace_store_path(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map(|path| path.join("workspace.json"))
        .map_err(|e| format!("could not resolve application data directory: {e}"))
}

pub fn save_workspace_store_path(path: &Path, document: &str) -> Result<(), String> {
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
            crate::replace_file_with_backup(path, &temp, &backup)
        } else {
            fs::rename(&temp, path).map_err(|e| format!("could not finalize workspace store: {e}"))
        }
    })();
    if result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    result
}

pub fn load_workspace_store_path(path: &Path) -> Result<String, String> {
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
pub fn workspace_store_save(app: AppHandle, state: String) -> Result<(), String> {
    let path = workspace_store_path(&app)?;
    save_workspace_store_path(&path, &state)
}

#[tauri::command]
pub fn workspace_store_load(app: AppHandle) -> Result<String, String> {
    let path = workspace_store_path(&app)?;
    load_workspace_store_path(&path)
}

// ---------------------------------------------------------------------------
// Education progress store
// ---------------------------------------------------------------------------

pub const MAX_EDUCATION_STORE_BYTES: usize = 1024 * 1024;
const EDUCATION_STORE_SCHEMA: u64 = 1;
const EMPTY_EDUCATION_STORE: &str =
    "{\"schema_version\":1,\"completed_module_ids\":[],\"passed_task_ids\":[],\"badges\":[]}";

pub fn validate_education_store(document: &str) -> Result<serde_json::Value, String> {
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

pub fn education_store_path(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map(|path| path.join("education-progress.json"))
        .map_err(|e| format!("could not resolve application data directory: {e}"))
}

pub fn save_education_store_path(path: &Path, document: &str) -> Result<(), String> {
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
            crate::replace_file_with_backup(path, &temp, &backup)
        } else {
            fs::rename(&temp, path).map_err(|e| format!("could not finalize education store: {e}"))
        }
    })();
    if result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    result
}

pub fn load_education_store_path(path: &Path) -> Result<String, String> {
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
pub fn education_store_save(app: AppHandle, state: String) -> Result<(), String> {
    let path = education_store_path(&app)?;
    save_education_store_path(&path, &state)
}

#[tauri::command]
pub fn education_store_load(app: AppHandle) -> Result<String, String> {
    let path = education_store_path(&app)?;
    load_education_store_path(&path)
}

// ---------------------------------------------------------------------------
// Learn progress store
// ---------------------------------------------------------------------------

pub const MAX_LEARN_STORE_BYTES: usize = 1024 * 1024;
const LEARN_STORE_SCHEMA: u64 = 1;

pub fn validate_learn_store(document: &str) -> Result<serde_json::Value, String> {
    if document.len() > MAX_LEARN_STORE_BYTES {
        return Err(format!(
            "learn store exceeds the {} MiB limit",
            MAX_LEARN_STORE_BYTES / (1024 * 1024)
        ));
    }
    let parsed: serde_json::Value =
        serde_json::from_str(document).map_err(|_| "learn store is not valid JSON".to_string())?;
    if !parsed.is_object() {
        return Err("learn store must be a JSON object".to_string());
    }
    if parsed
        .get("schema_version")
        .and_then(serde_json::Value::as_u64)
        != Some(LEARN_STORE_SCHEMA)
    {
        return Err("unsupported learn store schema version".to_string());
    }
    for field in ["lessons", "assessments"] {
        if !parsed
            .get(field)
            .map(serde_json::Value::is_object)
            .unwrap_or(false)
        {
            return Err(format!("learn store field {field} must be an object"));
        }
    }
    if !parsed
        .get("skills")
        .map(serde_json::Value::is_array)
        .unwrap_or(false)
    {
        return Err("learn store field skills must be an array".to_string());
    }
    Ok(parsed)
}

pub fn learn_store_path(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map(|path| path.join("learn-progress.json"))
        .map_err(|e| format!("could not resolve application data directory: {e}"))
}

pub fn save_learn_store_path(path: &Path, document: &str) -> Result<(), String> {
    let parsed = validate_learn_store(document)?;
    let parent = path
        .parent()
        .ok_or_else(|| "learn store has no parent directory".to_string())?;
    fs::create_dir_all(parent)
        .map_err(|e| format!("could not create learn store directory: {e}"))?;
    let bytes = serde_json::to_vec_pretty(&parsed)
        .map_err(|e| format!("could not serialize learn store: {e}"))?;
    let temp = PathBuf::from(format!("{}.{}.tmp", path.display(), std::process::id()));
    let result = (|| {
        let mut file = OpenOptions::new()
            .write(true)
            .create(true)
            .truncate(true)
            .open(&temp)
            .map_err(|e| format!("could not create learn store temporary file: {e}"))?;
        file.write_all(&bytes)
            .map_err(|e| format!("could not write learn store: {e}"))?;
        file.sync_all()
            .map_err(|e| format!("could not flush learn store: {e}"))?;
        drop(file);
        let backup = PathBuf::from(format!("{}.bak", path.display()));
        if path.exists() {
            crate::replace_file_with_backup(path, &temp, &backup)
        } else {
            fs::rename(&temp, path).map_err(|e| format!("could not finalize learn store: {e}"))
        }
    })();
    if result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    result
}

/// Absent, unreadable, or corrupt stores all load as `None` so the frontend
/// falls back to its honest empty state — never a fabricated document.
pub fn load_learn_store_path(path: &Path) -> Result<Option<String>, String> {
    if !path.exists() {
        return Ok(None);
    }
    let contents =
        fs::read_to_string(path).map_err(|e| format!("could not read learn store: {e}"))?;
    match validate_learn_store(&contents) {
        Ok(_) => Ok(Some(contents)),
        Err(_) => Ok(None),
    }
}

#[tauri::command]
pub fn learn_store_save(app: AppHandle, state: String) -> Result<(), String> {
    let path = learn_store_path(&app)?;
    save_learn_store_path(&path, &state)
}

#[tauri::command]
pub fn learn_store_load(app: AppHandle) -> Result<Option<String>, String> {
    let path = learn_store_path(&app)?;
    load_learn_store_path(&path)
}
