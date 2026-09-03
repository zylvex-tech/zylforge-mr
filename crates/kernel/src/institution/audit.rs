//! Tamper-evident audit chain — an append-only log where each record commits
//! to its predecessor via SHA-256, so any later edit, deletion, or reordering
//! breaks the chain and is detectable by `verify_integrity`.
//!
//! This is deliberately a linked hash chain (a degenerate Merkle chain): record
//! N's `entry_hash` covers record N-1's `entry_hash` as its `parent_hash`. The
//! genesis parent is 64 zeros. The hash formula lives in exactly one place
//! ([`entry_hash`]) so append and verify can never drift apart.
//!
//! Hashing uses the workspace `sha2` crate and the lower-hex formatting already
//! used elsewhere in the kernel — no extra hex dependency.

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

/// The parent hash of the first record: 64 zero hex chars.
pub const GENESIS_HASH: &str =
    "0000000000000000000000000000000000000000000000000000000000000000";

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AuditRecord {
    pub id: u64,
    /// Unix seconds. Supplied by the caller so the record is deterministic and
    /// the chain never depends on hidden clock state during verification.
    pub timestamp: u64,
    pub user_id: String,
    pub role: String,
    pub action: String,
    /// SHA-256 of the action payload bytes.
    pub payload_hash: String,
    /// `entry_hash` of the previous record (or [`GENESIS_HASH`]).
    pub parent_hash: String,
    /// SHA-256 commitment over this record's fields + `parent_hash`.
    pub entry_hash: String,
}

/// Lower-hex SHA-256 of `input`, matching the kernel's existing convention.
fn hash_hex(input: &[u8]) -> String {
    format!("{:x}", Sha256::digest(input))
}

/// Public payload-hash helper: the exact SHA-256 over action payload bytes that
/// [`AuditChain::append`] commits into `payload_hash`. Exposed so a caller can
/// confirm a specific payload was logged (the audit record stores only hashes,
/// never the raw payload).
pub fn payload_hash_of(payload: &[u8]) -> String {
    hash_hex(payload)
}

/// The single canonical entry-hash formula. Fields are joined with the ASCII
/// unit separator (0x1F) so ordinary text in a field cannot forge the boundary
/// between fields. Used by BOTH append and verify.
fn entry_hash(
    id: u64,
    timestamp: u64,
    user_id: &str,
    role: &str,
    action: &str,
    payload_hash: &str,
    parent_hash: &str,
) -> String {
    let canonical = format!(
        "{id}\u{1f}{timestamp}\u{1f}{user_id}\u{1f}{role}\u{1f}{action}\u{1f}{payload_hash}\u{1f}{parent_hash}"
    );
    hash_hex(canonical.as_bytes())
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct AuditChain {
    pub records: Vec<AuditRecord>,
}

impl AuditChain {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn from_records(records: Vec<AuditRecord>) -> Self {
        Self { records }
    }

    /// Append a new record, computing its payload and entry hashes. Returns the
    /// created record. `timestamp` is caller-supplied (unix seconds).
    pub fn append(
        &mut self,
        user_id: &str,
        role: &str,
        action: &str,
        payload: &[u8],
        timestamp: u64,
    ) -> AuditRecord {
        let id = self.records.len() as u64 + 1;
        let parent_hash = self
            .records
            .last()
            .map(|r| r.entry_hash.clone())
            .unwrap_or_else(|| GENESIS_HASH.to_string());
        let payload_hash = hash_hex(payload);
        let entry = entry_hash(
            id,
            timestamp,
            user_id,
            role,
            action,
            &payload_hash,
            &parent_hash,
        );
        let record = AuditRecord {
            id,
            timestamp,
            user_id: user_id.to_string(),
            role: role.to_string(),
            action: action.to_string(),
            payload_hash,
            parent_hash,
            entry_hash: entry,
        };
        self.records.push(record.clone());
        record
    }

    /// Verify the whole chain: sequential ids, intact parent links, and a
    /// recomputed `entry_hash` for every record. Any tamper returns `false`.
    /// An empty chain is trivially valid.
    pub fn verify_integrity(&self) -> bool {
        let mut expected_parent = GENESIS_HASH.to_string();
        for (index, record) in self.records.iter().enumerate() {
            if record.id != index as u64 + 1 {
                return false;
            }
            if record.parent_hash != expected_parent {
                return false;
            }
            let recomputed = entry_hash(
                record.id,
                record.timestamp,
                &record.user_id,
                &record.role,
                &record.action,
                &record.payload_hash,
                &record.parent_hash,
            );
            if recomputed != record.entry_hash {
                return false;
            }
            expected_parent = record.entry_hash.clone();
        }
        true
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn empty_chain_is_valid() {
        assert!(AuditChain::new().verify_integrity());
    }

    #[test]
    fn appended_chain_verifies_and_links_to_genesis() {
        let mut chain = AuditChain::new();
        let first = chain.append("u1", "engineer", "step_export", b"box_10x20x30", 1000);
        let second = chain.append("u1", "engineer", "g_code_generation", b"toolpath", 1001);

        assert_eq!(first.id, 1);
        assert_eq!(first.parent_hash, GENESIS_HASH);
        assert_eq!(second.id, 2);
        assert_eq!(second.parent_hash, first.entry_hash);
        assert_ne!(first.payload_hash, second.payload_hash);
        assert!(chain.verify_integrity());
    }

    #[test]
    fn hashing_is_deterministic_for_identical_inputs() {
        let mut a = AuditChain::new();
        let mut b = AuditChain::new();
        let ra = a.append("u", "operator", "cad_operation", b"payload", 42);
        let rb = b.append("u", "operator", "cad_operation", b"payload", 42);
        assert_eq!(ra.entry_hash, rb.entry_hash);
        assert_eq!(ra.payload_hash, rb.payload_hash);
    }

    #[test]
    fn tampering_with_a_field_breaks_verification() {
        let mut chain = AuditChain::new();
        chain.append("u1", "engineer", "step_export", b"a", 1);
        chain.append("u2", "operator", "cad_operation", b"b", 2);
        assert!(chain.verify_integrity());

        // Edit the recorded action without recomputing the hash → detected.
        let mut tampered = chain.clone();
        tampered.records[0].action = "material_override".to_string();
        assert!(!tampered.verify_integrity());

        // Edit a payload hash → detected.
        let mut tampered2 = chain.clone();
        tampered2.records[1].payload_hash = hash_hex(b"forged");
        assert!(!tampered2.verify_integrity());
    }

    #[test]
    fn deleting_or_reordering_records_breaks_the_chain() {
        let mut chain = AuditChain::new();
        chain.append("u", "engineer", "cad_operation", b"1", 1);
        chain.append("u", "engineer", "step_export", b"2", 2);
        chain.append("u", "engineer", "g_code_generation", b"3", 3);

        // Delete the middle record: id sequence + parent link both break.
        let mut deleted = chain.clone();
        deleted.records.remove(1);
        assert!(!deleted.verify_integrity());

        // Reorder: parent links no longer match.
        let mut reordered = chain.clone();
        reordered.records.swap(0, 1);
        assert!(!reordered.verify_integrity());
    }

    #[test]
    fn round_trips_through_json_and_still_verifies() {
        let mut chain = AuditChain::new();
        chain.append("u", "administrator", "policy_edit", b"{\"max_rpm\":9000}", 7);
        let json = serde_json::to_string(&chain).unwrap();
        let restored: AuditChain = serde_json::from_str(&json).unwrap();
        assert!(restored.verify_integrity());
        assert_eq!(restored.records.len(), 1);
    }
}
