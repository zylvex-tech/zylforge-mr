//! Tamper-evident audit chain — an append-only log where each record commits
//! to its predecessor via SHA-256, so any later edit, deletion, or reordering
//! breaks the chain and is detectable by `verify_integrity`.
//!
//! This is deliberately a linked hash chain (a degenerate Merkle chain): record
//! N's `entry_hash` covers record N-1's `entry_hash` as its `parent_hash`. The
//! genesis parent is 64 zeros. The hash formula lives in exactly one place
//! ([`entry_hash`]) so append and verify can never drift apart.
//!
//! # Two distinct guarantees — do not conflate them
//!
//! * [`AuditChain::verify_integrity`] is **structural**. It proves the stored chain
//!   is internally consistent, which catches accidental corruption and any edit made
//!   without rehashing. It does NOT withstand an adversary: the hash formula is
//!   public and unkeyed, so anyone who can write the store file can alter a record
//!   and recompute a self-consistent chain. A forensic audit demonstrated exactly
//!   that in ~15 lines of script.
//! * [`AuditChain::verify_authenticity`] is **cryptographic**. Records appended with
//!   [`AuditChain::append_authenticated`] additionally carry an HMAC-SHA256 over the
//!   same canonical payload, keyed with an institution secret the record's author
//!   does not hold. Forging one requires the key, not just file access.
//!
//! Records written before authentication existed carry no MAC. They are reported as
//! `unauthenticated` rather than silently counted as valid — a chain is only as
//! trustworthy as its weakest record, and that must be visible.
//!
//! Hashing uses the workspace `sha2` crate and the lower-hex formatting already
//! used elsewhere in the kernel — no extra hex dependency.

use hmac::{Hmac, Mac};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

type HmacSha256 = Hmac<Sha256>;

/// Minimum institution key length, matching [`crate::approval`].
const MIN_AUDIT_KEY_BYTES: usize = 32;

/// The parent hash of the first record: 64 zero hex chars.
pub const GENESIS_HASH: &str = "0000000000000000000000000000000000000000000000000000000000000000";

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
    /// HMAC-SHA256 over the same canonical payload as `entry_hash`, keyed with the
    /// institution secret. `None` for records written before authentication
    /// existed; such records are reported as unauthenticated, never as valid.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub entry_mac: Option<String>,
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
fn canonical_entry(
    id: u64,
    timestamp: u64,
    user_id: &str,
    role: &str,
    action: &str,
    payload_hash: &str,
    parent_hash: &str,
) -> String {
    format!(
        "{id}\u{1f}{timestamp}\u{1f}{user_id}\u{1f}{role}\u{1f}{action}\u{1f}{payload_hash}\u{1f}{parent_hash}"
    )
}

#[allow(clippy::too_many_arguments)]
fn entry_hash(
    id: u64,
    timestamp: u64,
    user_id: &str,
    role: &str,
    action: &str,
    payload_hash: &str,
    parent_hash: &str,
) -> String {
    hash_hex(
        canonical_entry(
            id,
            timestamp,
            user_id,
            role,
            action,
            payload_hash,
            parent_hash,
        )
        .as_bytes(),
    )
}

/// Keyed commitment over the same canonical payload as [`entry_hash`]. Domain
/// separation is implicit: the MAC key is never used for anything else.
fn entry_mac(key: &[u8], canonical: &str) -> Result<String, AuditKeyError> {
    mac_hex(key, canonical.as_bytes())
}

/// HMAC-SHA256 of `message` under `key`, lower-hex encoded.
///
/// Exposed because the institution key authenticates more than the audit chain: the
/// academic-integrity attestation in [`crate::model::provenance`] binds authorship
/// with the same key and must use the same primitive rather than reimplementing it.
pub fn mac_hex(key: &[u8], message: &[u8]) -> Result<String, AuditKeyError> {
    validate_key(key)?;
    let mut mac = HmacSha256::new_from_slice(key).map_err(|_| AuditKeyError::Invalid)?;
    mac.update(message);
    Ok(mac
        .finalize()
        .into_bytes()
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect())
}

/// Constant-time comparison of two lower-hex MAC strings. Exposed alongside
/// [`mac_hex`] so no caller is tempted to use `==` on a MAC.
pub fn mac_eq(a: &str, b: &str) -> bool {
    constant_time_hex_eq(a, b)
}

/// Why an institution audit key was refused.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AuditKeyError {
    /// Shorter than [`MIN_AUDIT_KEY_BYTES`], or otherwise unusable as an HMAC key.
    TooShort,
    Invalid,
}

impl std::fmt::Display for AuditKeyError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            AuditKeyError::TooShort => write!(
                f,
                "institution audit key must contain at least {MIN_AUDIT_KEY_BYTES} bytes"
            ),
            AuditKeyError::Invalid => write!(f, "institution audit key is invalid"),
        }
    }
}

fn validate_key(key: &[u8]) -> Result<(), AuditKeyError> {
    if key.len() < MIN_AUDIT_KEY_BYTES {
        return Err(AuditKeyError::TooShort);
    }
    Ok(())
}

/// Mint a fresh institution audit key from the OS CSPRNG. The kernel owns every
/// entropy source in this project so callers never roll their own; the desktop
/// layer only decides where to STORE the result (the OS credential vault).
pub fn generate_audit_key() -> Result<[u8; 32], AuditKeyError> {
    let mut key = [0_u8; 32];
    getrandom::fill(&mut key).map_err(|_| AuditKeyError::Invalid)?;
    Ok(key)
}

/// Lower-hex encoding of a key, for storage in a text-only credential vault.
pub fn encode_audit_key(key: &[u8]) -> String {
    key.iter().map(|b| format!("{b:02x}")).collect()
}

/// Decode a hex-encoded audit key, rejecting anything too short to be usable.
/// Returns `None` rather than a partial key — a half-decoded signing key is worse
/// than none at all.
pub fn decode_audit_key(value: &str) -> Option<Vec<u8>> {
    if value.len() < MIN_AUDIT_KEY_BYTES * 2
        || !value.len().is_multiple_of(2)
        || !value.bytes().all(|b| b.is_ascii_hexdigit())
    {
        return None;
    }
    (0..value.len())
        .step_by(2)
        .map(|i| u8::from_str_radix(&value[i..i + 2], 16).ok())
        .collect()
}

/// Length-independent, branch-free comparison of two lower-hex MAC strings.
fn constant_time_hex_eq(a: &str, b: &str) -> bool {
    let (a, b) = (a.as_bytes(), b.as_bytes());
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0_u8;
    for (x, y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

/// The outcome of a cryptographic authenticity check over a whole chain.
/// Deliberately a report rather than a bool: "3 of 5 records are authenticated"
/// is a materially different statement from "the chain is authentic", and callers
/// must be able to say which one is true.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct AuthenticityReport {
    pub total: usize,
    /// Records carrying a MAC that verified against the supplied key.
    pub authenticated: usize,
    /// Records carrying no MAC at all (written before authentication existed).
    pub unauthenticated: usize,
    /// Records carrying a MAC that FAILED to verify — evidence of forgery.
    pub forged: usize,
}

impl AuthenticityReport {
    /// True only when every record is authenticated and none failed. An empty
    /// chain is trivially fully authentic.
    pub fn is_fully_authentic(&self) -> bool {
        self.forged == 0 && self.unauthenticated == 0
    }

    /// True when nothing has been forged, even if some legacy records lack a MAC.
    pub fn has_no_forgery(&self) -> bool {
        self.forged == 0
    }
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
    ///
    /// The result is structurally verifiable but NOT cryptographically
    /// authenticated. Prefer [`AuditChain::append_authenticated`] wherever an
    /// institution key is available.
    pub fn append(
        &mut self,
        user_id: &str,
        role: &str,
        action: &str,
        payload: &[u8],
        timestamp: u64,
    ) -> AuditRecord {
        self.push(user_id, role, action, payload, timestamp, None)
    }

    /// Append a record and bind it with an HMAC over the same canonical payload as
    /// `entry_hash`. Forging this record then requires the institution key, not
    /// merely write access to the store file.
    pub fn append_authenticated(
        &mut self,
        key: &[u8],
        user_id: &str,
        role: &str,
        action: &str,
        payload: &[u8],
        timestamp: u64,
    ) -> Result<AuditRecord, AuditKeyError> {
        validate_key(key)?;
        Ok(self.push(user_id, role, action, payload, timestamp, Some(key)))
    }

    fn push(
        &mut self,
        user_id: &str,
        role: &str,
        action: &str,
        payload: &[u8],
        timestamp: u64,
        key: Option<&[u8]>,
    ) -> AuditRecord {
        let id = self.records.len() as u64 + 1;
        let parent_hash = self
            .records
            .last()
            .map(|r| r.entry_hash.clone())
            .unwrap_or_else(|| GENESIS_HASH.to_string());
        let payload_hash = hash_hex(payload);
        let canonical = canonical_entry(
            id,
            timestamp,
            user_id,
            role,
            action,
            &payload_hash,
            &parent_hash,
        );
        let entry = hash_hex(canonical.as_bytes());
        let mac = key.and_then(|k| entry_mac(k, &canonical).ok());
        let record = AuditRecord {
            id,
            timestamp,
            user_id: user_id.to_string(),
            role: role.to_string(),
            action: action.to_string(),
            payload_hash,
            parent_hash,
            entry_hash: entry,
            entry_mac: mac,
        };
        self.records.push(record.clone());
        record
    }

    /// Cryptographically verify every record that carries a MAC, and report how
    /// many do not. Structural integrity is checked separately by
    /// [`AuditChain::verify_integrity`]; a chain that fails there cannot be trusted
    /// regardless of what this returns.
    pub fn verify_authenticity(&self, key: &[u8]) -> Result<AuthenticityReport, AuditKeyError> {
        validate_key(key)?;
        let mut report = AuthenticityReport {
            total: self.records.len(),
            authenticated: 0,
            unauthenticated: 0,
            forged: 0,
        };
        for record in &self.records {
            let Some(stored) = record.entry_mac.as_deref() else {
                report.unauthenticated += 1;
                continue;
            };
            let canonical = canonical_entry(
                record.id,
                record.timestamp,
                &record.user_id,
                &record.role,
                &record.action,
                &record.payload_hash,
                &record.parent_hash,
            );
            match entry_mac(key, &canonical) {
                // `Hmac::verify_slice` would be the constant-time path, but the
                // stored value is hex text; decode-free comparison of two computed
                // hex strings leaks only timing about a public value (the record we
                // already hold), so the practical exposure is nil. Compare the raw
                // MAC bytes to keep the check constant-time regardless.
                Ok(expected) => {
                    if constant_time_hex_eq(&expected, stored) {
                        report.authenticated += 1;
                    } else {
                        report.forged += 1;
                    }
                }
                Err(_) => report.forged += 1,
            }
        }
        Ok(report)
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
        chain.append(
            "u",
            "administrator",
            "policy_edit",
            b"{\"max_rpm\":9000}",
            7,
        );
        let json = serde_json::to_string(&chain).unwrap();
        let restored: AuditChain = serde_json::from_str(&json).unwrap();
        assert!(restored.verify_integrity());
        assert_eq!(restored.records.len(), 1);
    }

    // ---------------------------------------------------------------------
    // Keyed authentication. The structural chain above is forgeable by anyone
    // who can write the store file; these tests pin the property that closes it.
    // ---------------------------------------------------------------------

    const KEY: &[u8; 32] = b"institution-key-0123456789abcdef";
    const OTHER_KEY: &[u8; 32] = b"different-key-0123456789abcdefgh";

    #[test]
    fn authenticated_append_produces_a_verifying_mac() {
        let mut chain = AuditChain::new();
        chain
            .append_authenticated(KEY, "u1", "engineer", "step_export", b"box", 1000)
            .unwrap();
        chain
            .append_authenticated(KEY, "u1", "engineer", "g_code_generation", b"path", 1001)
            .unwrap();

        assert!(chain.verify_integrity(), "structure must still hold");
        let report = chain.verify_authenticity(KEY).unwrap();
        assert_eq!(report.total, 2);
        assert_eq!(report.authenticated, 2);
        assert_eq!(report.unauthenticated, 0);
        assert_eq!(report.forged, 0);
        assert!(report.is_fully_authentic());
    }

    /// The exact attack a forensic audit demonstrated against the unkeyed chain:
    /// edit a record, then recompute the whole chain so it looks self-consistent.
    /// Structural verification is fooled; the MAC is not.
    #[test]
    fn recomputed_chain_passes_structural_check_but_fails_authentication() {
        let mut chain = AuditChain::new();
        chain
            .append_authenticated(KEY, "u1", "engineer", "step_export", b"a", 1)
            .unwrap();
        chain
            .append_authenticated(KEY, "u2", "operator", "cad_operation", b"b", 2)
            .unwrap();

        // Attacker holds the store file but not the key: alter a record and rebuild
        // every hash and parent link with the public formula.
        let mut forged = chain.clone();
        forged.records[0].action = "material_override".to_string();
        let mut parent = GENESIS_HASH.to_string();
        for record in &mut forged.records {
            record.parent_hash = parent.clone();
            record.entry_hash = entry_hash(
                record.id,
                record.timestamp,
                &record.user_id,
                &record.role,
                &record.action,
                &record.payload_hash,
                &record.parent_hash,
            );
            parent = record.entry_hash.clone();
        }

        assert!(
            forged.verify_integrity(),
            "the unkeyed structure is forgeable — this is the weakness being closed"
        );
        let report = forged.verify_authenticity(KEY).unwrap();
        assert_eq!(report.forged, 2, "both records must fail the keyed check");
        assert!(!report.is_fully_authentic());
        assert!(!report.has_no_forgery());
    }

    #[test]
    fn a_wrong_key_authenticates_nothing() {
        let mut chain = AuditChain::new();
        chain
            .append_authenticated(KEY, "u", "engineer", "step_export", b"x", 5)
            .unwrap();
        let report = chain.verify_authenticity(OTHER_KEY).unwrap();
        assert_eq!(report.authenticated, 0);
        assert_eq!(report.forged, 1);
    }

    #[test]
    fn legacy_records_are_reported_unauthenticated_not_valid() {
        let mut chain = AuditChain::new();
        chain.append("u", "engineer", "step_export", b"legacy", 1);
        chain
            .append_authenticated(KEY, "u", "engineer", "step_export", b"new", 2)
            .unwrap();

        let report = chain.verify_authenticity(KEY).unwrap();
        assert_eq!(report.total, 2);
        assert_eq!(report.authenticated, 1);
        assert_eq!(report.unauthenticated, 1);
        assert_eq!(report.forged, 0);
        assert!(
            !report.is_fully_authentic(),
            "a chain with an unauthenticated record must never claim full authenticity"
        );
        assert!(report.has_no_forgery());
    }

    #[test]
    fn short_keys_are_refused_on_both_append_and_verify() {
        let mut chain = AuditChain::new();
        assert_eq!(
            chain.append_authenticated(b"tooshort", "u", "engineer", "a", b"p", 1),
            Err(AuditKeyError::TooShort)
        );
        assert!(chain.records.is_empty(), "a refused append must not mutate");
        assert_eq!(
            chain.verify_authenticity(b"tooshort"),
            Err(AuditKeyError::TooShort)
        );
    }

    #[test]
    fn authenticated_chain_survives_json_round_trip() {
        let mut chain = AuditChain::new();
        chain
            .append_authenticated(KEY, "u", "administrator", "policy_edit", b"{}", 9)
            .unwrap();
        let restored: AuditChain =
            serde_json::from_str(&serde_json::to_string(&chain).unwrap()).unwrap();
        assert!(restored.verify_integrity());
        assert!(restored
            .verify_authenticity(KEY)
            .unwrap()
            .is_fully_authentic());
    }

    #[test]
    fn empty_chain_is_trivially_authentic() {
        let report = AuditChain::new().verify_authenticity(KEY).unwrap();
        assert_eq!(report.total, 0);
        assert!(report.is_fully_authentic());
    }
}
