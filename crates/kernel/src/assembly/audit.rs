//! Assembly audit trail.
//!
//! Every approved mutation appends one entry carrying the plan id, the operation
//! tag, the human-readable summary, and a stable hash of the document before and
//! after. The hash is FNV-1a over [`AssemblyModel::canonical_bytes`], so two
//! entries with the same hash really describe the same document state — it is
//! not a timestamp or a counter pretending to be identity.

use super::AssemblyModel;
use serde::{Deserialize, Serialize};

/// Default number of entries retained in a session.
pub const DEFAULT_MAX_ENTRIES: usize = 512;

/// One approved mutation.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuditEntry {
    /// Monotonic per-session sequence, starting at 1.
    pub seq: u64,
    pub at_unix_ms: u128,
    pub plan_id: String,
    pub operation: String,
    pub summary: String,
    /// FNV-1a of the document before the mutation, as 16 hex digits so the
    /// value survives JSON without losing precision in a JavaScript client.
    pub before_hash: String,
    pub after_hash: String,
}

/// Append-only session audit trail.
#[derive(Debug, Clone)]
pub struct AssemblyAudit {
    entries: Vec<AuditEntry>,
    max_entries: usize,
    next_seq: u64,
}

impl Default for AssemblyAudit {
    fn default() -> Self {
        Self::new(DEFAULT_MAX_ENTRIES)
    }
}

impl AssemblyAudit {
    pub fn new(max_entries: usize) -> Self {
        Self {
            entries: Vec::new(),
            max_entries: max_entries.max(1),
            next_seq: 1,
        }
    }

    /// Record an approved mutation. Returns the entry that was appended.
    pub fn record(
        &mut self,
        plan_id: impl Into<String>,
        operation: impl Into<String>,
        summary: impl Into<String>,
        before: &AssemblyModel,
        after: &AssemblyModel,
    ) -> AuditEntry {
        let entry = AuditEntry {
            seq: self.next_seq,
            at_unix_ms: std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_millis())
                .unwrap_or(0),
            plan_id: plan_id.into(),
            operation: operation.into(),
            summary: summary.into(),
            before_hash: format!("{:016x}", hash_assembly(before)),
            after_hash: format!("{:016x}", hash_assembly(after)),
        };
        self.next_seq += 1;
        self.entries.push(entry.clone());
        if self.entries.len() > self.max_entries {
            self.entries.remove(0);
        }
        entry
    }

    pub fn entries(&self) -> &[AuditEntry] {
        &self.entries
    }

    pub fn len(&self) -> usize {
        self.entries.len()
    }

    pub fn is_empty(&self) -> bool {
        self.entries.is_empty()
    }

    pub fn clear(&mut self) {
        self.entries.clear();
        self.next_seq = 1;
    }
}

/// Stable FNV-1a 64-bit hash over the assembly's canonical bytes.
pub fn hash_assembly(assembly: &AssemblyModel) -> u64 {
    const OFFSET: u64 = 0xcbf2_9ce4_8422_2325;
    const PRIME: u64 = 0x0000_0100_0000_01b3;
    let mut hash = OFFSET;
    for byte in assembly.canonical_bytes() {
        hash ^= byte as u64;
        hash = hash.wrapping_mul(PRIME);
    }
    hash
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assembly::ComponentInstance;

    #[test]
    fn entries_carry_before_and_after_hashes() {
        let before = AssemblyModel::new();
        let mut after = before.clone();
        after.add_component(ComponentInstance::new("a", "A", "fa"));

        let mut audit = AssemblyAudit::default();
        let entry = audit.record("plan-1", "InsertComponent", "insert A", &before, &after);

        assert_eq!(entry.seq, 1);
        assert_ne!(entry.before_hash, entry.after_hash);
        assert_eq!(
            entry.before_hash,
            format!("{:016x}", hash_assembly(&before))
        );
        assert_eq!(entry.after_hash, format!("{:016x}", hash_assembly(&after)));
    }

    #[test]
    fn sequence_is_monotonic_and_distinct_states_hash_alike_only_when_equal() {
        let mut audit = AssemblyAudit::default();
        let mut a = AssemblyModel::new();
        let b = a.clone();
        audit.record("p1", "Noop", "same", &a, &b);
        a.add_component(ComponentInstance::new("x", "X", "fx"));
        let second = audit.record("p2", "Insert", "insert", &b, &a);
        assert_eq!(second.seq, 2);
        assert_eq!(a.canonical_bytes(), a.clone().canonical_bytes());
        assert_ne!(hash_assembly(&a), hash_assembly(&b));
    }

    #[test]
    fn trail_is_capped() {
        let mut audit = AssemblyAudit::new(2);
        let a = AssemblyModel::new();
        let mut b = a.clone();
        for i in 0..3 {
            b.add_component(ComponentInstance::new(format!("{i}"), "N", "f"));
            audit.record(format!("p{i}"), "Insert", "insert", &a, &b);
        }
        assert_eq!(audit.len(), 2);
        assert_eq!(audit.entries()[1].seq, 3);
    }

    #[test]
    fn clear_resets_sequence() {
        let mut audit = AssemblyAudit::default();
        let a = AssemblyModel::new();
        audit.record("p", "Op", "s", &a, &a);
        audit.clear();
        assert!(audit.is_empty());
        let entry = audit.record("p", "Op", "s", &a, &a);
        assert_eq!(entry.seq, 1);
    }
}
