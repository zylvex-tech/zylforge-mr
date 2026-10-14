//! Offline-first synchronization using Automerge CRDTs
//!
//! This module provides:
//! 1. CRDT-based change merging for conflict-free collaboration
//! 2. Sync backend interface for local and remote sync
//! 3. WebRTC data channel integration (via frontend)

use crate::{KernelError, KernelResult};
use automerge::transaction::Transactable;
use automerge::{AutoCommit, ReadDoc, ScalarValue, ROOT};
use serde::{Deserialize, Serialize};
use serde_json::Value;

pub mod transport;

/// A change that can be synced between peers.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SyncChange {
    pub id: String,
    pub feature_id: String,
    pub operation: SyncOperation,
    pub timestamp: i64,
    pub data: Value,
}

/// The type of sync operation.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SyncOperation {
    Add,
    Update,
    Delete,
}

/// Trait for sync backends (local file, HTTP, etc.).
pub trait SyncBackend: Send + Sync {
    /// Push data to the backend.
    fn push(&self, data: &[u8]) -> KernelResult<()>;

    /// Pull data from the backend.
    fn pull(&self) -> KernelResult<Option<Vec<u8>>>;

    /// Get the backend name for display.
    fn name(&self) -> String;
}

/// Local file sync backend — syncs to a file path (USB drive, shared folder).
pub struct LocalFileBackend {
    path: std::path::PathBuf,
}

impl LocalFileBackend {
    pub fn new(path: impl Into<std::path::PathBuf>) -> Self {
        Self { path: path.into() }
    }
}

impl SyncBackend for LocalFileBackend {
    fn push(&self, data: &[u8]) -> KernelResult<()> {
        std::fs::write(&self.path, data)
            .map_err(|e| KernelError::SyncConflict(format!("Local file push failed: {}", e)))
    }

    fn pull(&self) -> KernelResult<Option<Vec<u8>>> {
        match std::fs::read(&self.path) {
            Ok(data) => Ok(Some(data)),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
            Err(e) => Err(KernelError::SyncConflict(format!(
                "Local file pull failed: {}",
                e
            ))),
        }
    }

    fn name(&self) -> String {
        format!("Local File: {}", self.path.display())
    }
}

/// HTTP sync backend — syncs to a configurable URL.
///
/// When compiled with the `cloud-http` feature, this uses reqwest for real HTTP
/// push/pull. Without the feature, push/pull return a clear error explaining
/// the backend requires `cloud-http` to be enabled.
pub struct HttpBackend {
    url: String,
    // Wire/constructor field: accepted per the backend contract and used by
    // the cloud-http feature path; kept even where the local build never
    // reads it.
    #[allow(dead_code)]
    auth_token: Option<String>,
}

impl HttpBackend {
    pub fn new(url: impl Into<String>, auth_token: Option<String>) -> Self {
        Self {
            url: url.into(),
            auth_token,
        }
    }

    #[cfg(feature = "cloud-http")]
    fn client(&self) -> reqwest::blocking::Client {
        reqwest::blocking::Client::builder()
            .timeout(std::time::Duration::from_secs(30))
            .build()
            .unwrap_or_default()
    }
}

#[cfg(feature = "cloud-http")]
impl SyncBackend for HttpBackend {
    fn push(&self, data: &[u8]) -> KernelResult<()> {
        let client = self.client();
        let mut req = client
            .put(format!("{}/sync/push", self.url))
            .header("Content-Type", "application/octet-stream")
            .body(data.to_vec());
        if let Some(ref token) = self.auth_token {
            req = req.bearer_auth(token);
        }
        let resp = req
            .send()
            .map_err(|e| KernelError::SyncConflict(format!("HTTP push failed: {}", e)))?;
        if !resp.status().is_success() {
            return Err(KernelError::SyncConflict(format!(
                "HTTP push returned status {}",
                resp.status()
            )));
        }
        Ok(())
    }

    fn pull(&self) -> KernelResult<Option<Vec<u8>>> {
        let client = self.client();
        let mut req = client.get(format!("{}/sync/pull", self.url));
        if let Some(ref token) = self.auth_token {
            req = req.bearer_auth(token);
        }
        let resp = req
            .send()
            .map_err(|e| KernelError::SyncConflict(format!("HTTP pull failed: {}", e)))?;
        if resp.status().as_u16() == 404 {
            return Ok(None);
        }
        if !resp.status().is_success() {
            return Err(KernelError::SyncConflict(format!(
                "HTTP pull returned status {}",
                resp.status()
            )));
        }
        let bytes = resp
            .bytes()
            .map_err(|e| KernelError::SyncConflict(format!("HTTP pull body read failed: {}", e)))?;
        Ok(Some(bytes.to_vec()))
    }

    fn name(&self) -> String {
        format!("HTTP: {}", self.url)
    }
}

#[cfg(not(feature = "cloud-http"))]
impl SyncBackend for HttpBackend {
    fn push(&self, _data: &[u8]) -> KernelResult<()> {
        Err(KernelError::SyncConflict(
            "HTTP sync backend requires the 'cloud-http' feature to be enabled".to_string(),
        ))
    }

    fn pull(&self) -> KernelResult<Option<Vec<u8>>> {
        Err(KernelError::SyncConflict(
            "HTTP sync backend requires the 'cloud-http' feature to be enabled".to_string(),
        ))
    }

    fn name(&self) -> String {
        format!("HTTP: {} (disabled — build with cloud-http)", self.url)
    }
}

pub struct SyncEngine {
    doc: AutoCommit,
}

impl SyncEngine {
    pub fn new() -> Self {
        Self {
            doc: AutoCommit::new(),
        }
    }

    /// Update a metadata field (CRDT-safe, conflict-free).
    /// Scalars are stored natively; anything else is stored as its JSON encoding.
    pub fn update_field(&mut self, key: &str, value: Value) -> KernelResult<()> {
        let err = |e| KernelError::SyncConflict(format!("Field update failed: {}", e));
        match value {
            Value::Bool(b) => self.doc.put(ROOT, key, b).map_err(err)?,
            Value::String(s) => self.doc.put(ROOT, key, s).map_err(err)?,
            Value::Number(n) => {
                if let Some(i) = n.as_i64() {
                    self.doc.put(ROOT, key, i).map_err(err)?;
                } else if let Some(f) = n.as_f64() {
                    self.doc.put(ROOT, key, f).map_err(err)?;
                } else {
                    self.doc.put(ROOT, key, n.to_string()).map_err(err)?;
                }
            }
            other => self.doc.put(ROOT, key, other.to_string()).map_err(err)?,
        }
        Ok(())
    }

    /// Remove a metadata field from the CRDT entirely.
    ///
    /// This is the only correct way to clear an optional field: writing
    /// `Value::Null` stores the literal string `"null"` (see `update_field`),
    /// and skipping the write leaves a previous value in place. Removing an
    /// absent key is a no-op.
    pub fn remove_field(&mut self, key: &str) -> KernelResult<()> {
        if self.get_field(key)?.is_some() {
            self.doc
                .delete(ROOT, key)
                .map_err(|e| KernelError::SyncConflict(format!("Field removal failed: {}", e)))?;
        }
        Ok(())
    }

    /// Read a metadata field back, converting Automerge scalars to JSON.
    pub fn get_field(&self, key: &str) -> KernelResult<Option<Value>> {
        let found = self
            .doc
            .get(ROOT, key)
            .map_err(|e| KernelError::SyncConflict(format!("Field read failed: {}", e)))?;
        Ok(found.map(|(v, _)| match v {
            automerge::Value::Scalar(s) => match s.as_ref() {
                ScalarValue::Str(t) => Value::String(t.to_string()),
                ScalarValue::Int(i) => Value::from(*i),
                ScalarValue::Uint(u) => Value::from(*u),
                ScalarValue::F64(f) => Value::from(*f),
                ScalarValue::Counter(c) => Value::from(i64::from(c)),
                ScalarValue::Timestamp(t) => Value::from(*t),
                ScalarValue::Boolean(b) => Value::Bool(*b),
                ScalarValue::Bytes(b) => {
                    Value::Array(b.iter().map(|byte| Value::from(*byte)).collect())
                }
                ScalarValue::Unknown { .. } | ScalarValue::Null => Value::Null,
            },
            automerge::Value::Object(_) => Value::Null,
        }))
    }

    /// Generate a sync patch for remote peers
    pub fn generate_patch(&mut self) -> KernelResult<Vec<u8>> {
        let bytes = self.doc.save();
        Ok(bytes)
    }

    /// Apply remote patch to synchronize state
    pub fn apply_patch(&mut self, patch: &[u8]) -> KernelResult<()> {
        match self.doc.load_incremental(patch) {
            Ok(_) => Ok(()),
            Err(e) => Err(KernelError::SyncConflict(format!(
                "Patch apply failed: {}",
                e
            ))),
        }
    }
}

impl Default for SyncEngine {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn test_sync_engine_roundtrip() {
        let mut engine1 = SyncEngine::new();
        engine1.update_field("project", json!("zylforge")).unwrap();
        engine1.update_field("revision", json!(2)).unwrap();

        let patch = engine1.generate_patch().unwrap();
        let mut engine2 = SyncEngine::new();
        engine2.apply_patch(&patch).unwrap();

        assert_eq!(
            engine2.get_field("project").unwrap(),
            Some(json!("zylforge"))
        );
        assert_eq!(engine2.get_field("revision").unwrap(), Some(json!(2)));
        assert_eq!(engine2.get_field("missing").unwrap(), None);
    }

    #[test]
    fn test_sync_patch_generation() {
        let mut engine = SyncEngine::new();
        engine.update_field("phase", json!("0a")).unwrap();
        let patch = engine.generate_patch().unwrap();
        assert!(!patch.is_empty());
    }

    #[test]
    fn test_sync_apply_invalid_patch() {
        let mut engine = SyncEngine::new();
        // Applying a non-incremental patch should give a sensible error
        let result = engine.apply_patch(b"not-valid-automerge-data");
        // Error is expected but should be a KernelError, not a panic
        assert!(result.is_err());
    }
}
