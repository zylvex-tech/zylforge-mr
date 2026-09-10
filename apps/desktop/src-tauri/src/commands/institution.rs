//! Institutional governance: workshop RBAC, tamper-evident audit chain,
//! safety policy management.

use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager, State};

use zylforge_kernel::institution::{
    authorize as institution_authorize_action, ActionRequest as InstitutionActionRequest,
    AuditChain, AuditRecord, SafetyPolicy, SystemRole,
};

use crate::AppState;

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

pub const MAX_INSTITUTION_STORE_BYTES: usize = 4 * 1024 * 1024;
const INSTITUTION_STORE_SCHEMA: u64 = 1;

const AUDIT_KEY_PROVIDER: &str = "institution";
const AUDIT_KEY_PROFILE: &str = "audit-signing-key";

// ---------------------------------------------------------------------------
// Store persistence
// ---------------------------------------------------------------------------

pub fn empty_institution_store() -> String {
    let policy = serde_json::to_value(SafetyPolicy::default()).unwrap_or(serde_json::Value::Null);
    serde_json::json!({
        "schema_version": INSTITUTION_STORE_SCHEMA,
        "policy": policy,
        "audit": { "records": [] },
    })
    .to_string()
}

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
    if !parsed
        .get("policy")
        .map(serde_json::Value::is_object)
        .unwrap_or(false)
    {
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

pub fn save_institution_store_path(path: &Path, document: &str) -> Result<(), String> {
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
            crate::replace_file_with_backup(path, &temp, &backup)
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

pub fn load_institution_store_path(path: &Path) -> Result<String, String> {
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

// ---------------------------------------------------------------------------
// Authorization
// ---------------------------------------------------------------------------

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
        other => Err(format!(
            "INSTITUTION_BAD_ROLE: unknown workshop role '{other}'"
        )),
    }
}

pub fn institution_authorize_decision(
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

// ---------------------------------------------------------------------------
// Audit chain
// ---------------------------------------------------------------------------

pub fn institution_audit_key() -> Option<Vec<u8>> {
    if let Ok(Some(existing)) =
        crate::credential::read_secret(AUDIT_KEY_PROVIDER, AUDIT_KEY_PROFILE)
    {
        return zylforge_kernel::institution::decode_audit_key(&existing);
    }
    let fresh = zylforge_kernel::institution::generate_audit_key().ok()?;
    let encoded = zylforge_kernel::institution::encode_audit_key(&fresh);
    match crate::credential::set(AUDIT_KEY_PROVIDER, AUDIT_KEY_PROFILE, &encoded) {
        Ok(_) => Some(fresh.to_vec()),
        Err(_) => None,
    }
}

// ---------------------------------------------------------------------------
// Tauri commands
// ---------------------------------------------------------------------------

#[derive(serde::Deserialize)]
struct InstitutionAuthorizeRequest {
    role: String,
    request: InstitutionActionRequest,
}

#[tauri::command]
pub fn institution_authorize(app: AppHandle, request: serde_json::Value) -> Result<String, String> {
    let parsed: InstitutionAuthorizeRequest =
        serde_json::from_value(request).map_err(|e| format!("INSTITUTION_BAD_REQUEST: {e}"))?;
    let document = load_institution_store_path(&institution_store_path(&app)?)?;
    let policy = stored_safety_policy(&document);
    institution_authorize_decision(&parsed.role, &parsed.request, &policy)
}

#[tauri::command]
pub fn institution_store_save(app: AppHandle, state: String) -> Result<(), String> {
    let path = institution_store_path(&app)?;
    save_institution_store_path(&path, &state)
}

#[tauri::command]
pub fn institution_store_load(app: AppHandle) -> Result<String, String> {
    let path = institution_store_path(&app)?;
    load_institution_store_path(&path)
}

#[tauri::command]
pub fn institution_audit_record(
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
    let timestamp = (crate::unix_time_ms() / 1000) as u64;
    let record = match institution_audit_key() {
        Some(key) => chain
            .append_authenticated(
                &key,
                &user_id,
                &role,
                &action,
                payload.as_bytes(),
                timestamp,
            )
            .map_err(|e| e.to_string())?,
        None => chain.append(&user_id, &role, &action, payload.as_bytes(), timestamp),
    };
    doc["audit"] = serde_json::json!({ "records": chain.records });
    let serialized = serde_json::to_string(&doc)
        .map_err(|e| format!("could not serialize governance doc: {e}"))?;
    save_institution_store_path(&path, &serialized)?;
    serde_json::to_string(&record).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn institution_audit_verify(app: AppHandle) -> Result<String, String> {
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
