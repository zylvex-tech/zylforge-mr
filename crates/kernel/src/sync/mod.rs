//! Offline-first synchronization using Automerge CRDTs

use crate::{KernelError, KernelResult};
use automerge::transaction::Transactable;
use automerge::{AutoCommit, ReadDoc, ScalarValue, ROOT};
use serde_json::Value;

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
