//! Proof-of-Geometry records (Truth OS Wave T1).
//!
//! # The primitive
//!
//! Every CAD kernel on earth COMPUTES; none of them WITNESS. A ZylForge
//! regeneration measures the real OCCT result — exact volume, watertightness,
//! face/edge counts, solve DOF. A Proof-of-Geometry record turns that
//! measurement into a portable, Ed25519-signed statement bound to the model
//! fingerprint it was measured on:
//!
//! *"The kernel that regenerated model `a3f…` measured the body produced by
//!   feature `f-plate` at exactly 125 678.76 mm³, watertight."*
//!
//! Anyone holding the record and the workstation's PUBLIC key can verify the
//! statement offline — without the model, without ZylForge, without trust in
//! the party handing them the record. A stolen verifier forges nothing
//! (same asymmetry reasoning as the release certificates: see `release.rs`).
//!
//! # Honesty boundaries (by construction, not prose)
//!
//! * A record claims only what the kernel MEASURED. The claim kinds name
//!   their quantity and unit; there is no free-text claim field to abuse.
//! * `evidence_chain` carries the deterministic hashes of the pipeline that
//!   produced the measurement (plan id, approval-token signature hash,
//!   regeneration fingerprint) — verifiable context, not decoration.
//! * The signature covers the canonical bytes of every field, so any edit
//!   to the record (value, fingerprint, timestamp) invalidates it.
//! * PoG proves statements about the MODEL. It does not certify a physical
//!   part; that is the attestation-tier work of later Truth OS waves, and
//!   nothing here may be read as claiming it.

use ring::signature::{Ed25519KeyPair, KeyPair, UnparsedPublicKey};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

pub const PROOF_OF_GEOMETRY_VERSION: u32 = 1;

/// The canonical signing-domain prefix. A PoG signature can never be replayed
/// as a release-certificate signature or vice versa.
const PROOF_DOMAIN: &[u8] = b"zylforge.proof-of-geometry.v1\0";

// ---------------------------------------------------------------------------
// Claims
// ---------------------------------------------------------------------------

/// What a record asserts. Each kind names its quantity and unit explicitly —
/// there is deliberately NO free-text claim.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ProofClaimKind {
    /// The kernel-measured volume of the subject body, in mm³, with the
    /// measurement tolerance stated.
    VolumeExactMm3,
    /// The subject body closed a shell with zero boundary/non-manifold edges.
    Watertight,
    /// The kernel-measured surface area of the subject body, in mm².
    AreaMm2,
    /// The kernel-counted face count of the subject body.
    FaceCount,
    /// The kernel-counted edge count of the subject body.
    EdgeCount,
    /// The sketch solve reported the named DOF status (value = status code).
    DofStatus,
}

impl ProofClaimKind {
    pub fn unit(&self) -> &'static str {
        match self {
            ProofClaimKind::VolumeExactMm3 => "mm3",
            ProofClaimKind::Watertight => "boolean",
            ProofClaimKind::AreaMm2 => "mm2",
            ProofClaimKind::FaceCount | ProofClaimKind::EdgeCount => "count",
            ProofClaimKind::DofStatus => "status_code",
        }
    }
}

/// One measured claim. `tolerance` states the measurement tolerance where the
/// quantity is continuous (0 for exact counts/booleans).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ProofClaim {
    pub kind: ProofClaimKind,
    pub value: f64,
    pub tolerance: f64,
}

// ---------------------------------------------------------------------------
// Record + keypair
// ---------------------------------------------------------------------------

/// What the subject is: the whole model or one feature's body.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ProofSubject {
    Model,
    Feature { id: String },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProofOfGeometryRecord {
    pub pog_version: u32,
    pub subject: ProofSubject,
    pub claim: ProofClaim,
    /// The fingerprint of the model definition the measurement belongs to.
    /// A record detaches from the model the moment the model changes.
    pub model_fingerprint: String,
    /// Deterministic pipeline hashes (plan id, approval-token signature
    /// hash, regeneration fingerprint, …) — verifiable context.
    pub evidence_chain: Vec<String>,
    /// ISO-8601 UTC instant of the measurement.
    pub recorded_at: String,
    /// Ed25519 signature over the record's canonical bytes (hex).
    pub signature: String,
}

pub struct ProofKeypair {
    pub private_pkcs8: Vec<u8>,
    pub public_hex: String,
}

/// Mint a PoG signing keypair. The private half stays on the workstation
/// (credential vault); verifiers hold only the public half.
pub fn generate_proof_keypair() -> Result<ProofKeypair, &'static str> {
    let rng = ring::rand::SystemRandom::new();
    let pkcs8 = Ed25519KeyPair::generate_pkcs8(&rng).map_err(|_| "key generation failed")?;
    let pair = Ed25519KeyPair::from_pkcs8(pkcs8.as_ref()).map_err(|_| "key parse failed")?;
    Ok(ProofKeypair {
        private_pkcs8: pkcs8.as_ref().to_vec(),
        public_hex: hex(pair.public_key().as_ref()),
    })
}

/// Derive the public half of a stored private key (single-secret storage —
/// the same invariant as the release keypair).
pub fn proof_public_key_of(private_pkcs8: &[u8]) -> Result<String, &'static str> {
    let pair = Ed25519KeyPair::from_pkcs8(private_pkcs8).map_err(|_| "key parse failed")?;
    Ok(hex(pair.public_key().as_ref()))
}

/// Length-prefixed append — two different field values can never encode to
/// the same bytes (the same discipline as the approval canonical encoding).
fn append_field(bytes: &mut Vec<u8>, field: &[u8]) {
    bytes.extend_from_slice(&(field.len() as u32).to_be_bytes());
    bytes.extend_from_slice(field);
}

fn append_f64(bytes: &mut Vec<u8>, value: f64) {
    bytes.extend_from_slice(&value.to_bits().to_be_bytes());
}

impl ProofOfGeometryRecord {
    /// Canonical, versioned bytes of every signed field, in fixed order.
    /// The signature binds exactly these bytes; any later edit to the record
    /// changes them and the signature stops verifying.
    pub fn signing_payload(&self) -> Vec<u8> {
        let mut bytes = Vec::with_capacity(160);
        bytes.extend_from_slice(PROOF_DOMAIN);
        append_field(&mut bytes, &self.pog_version.to_be_bytes());
        let subject_tag: Vec<u8> = match &self.subject {
            ProofSubject::Model => b"model".to_vec(),
            ProofSubject::Feature { id } => {
                let mut tagged = Vec::with_capacity(id.len() + 8);
                append_field(&mut tagged, b"feature");
                append_field(&mut tagged, id.as_bytes());
                tagged
            }
        };
        append_field(&mut bytes, &subject_tag);
        append_field(
            &mut bytes,
            serde_json::to_string(&self.claim.kind)
                .unwrap_or_default()
                .as_bytes(),
        );
        append_f64(&mut bytes, self.claim.value);
        append_f64(&mut bytes, self.claim.tolerance);
        append_field(&mut bytes, self.model_fingerprint.as_bytes());
        for link in &self.evidence_chain {
            append_field(&mut bytes, link.as_bytes());
        }
        append_field(&mut bytes, self.recorded_at.as_bytes());
        bytes
    }
}

/// Issue a signed Proof-of-Geometry record.
pub fn issue_proof_of_geometry(
    keypair: &ProofKeypair,
    subject: ProofSubject,
    claim: ProofClaim,
    model_fingerprint: String,
    evidence_chain: Vec<String>,
    recorded_at: String,
) -> Result<ProofOfGeometryRecord, &'static str> {
    if !claim.value.is_finite() || !claim.tolerance.is_finite() || claim.tolerance < 0.0 {
        return Err("invalid claim");
    }
    let mut record = ProofOfGeometryRecord {
        pog_version: PROOF_OF_GEOMETRY_VERSION,
        subject,
        claim,
        model_fingerprint,
        evidence_chain,
        recorded_at,
        signature: String::new(),
    };
    let pair =
        Ed25519KeyPair::from_pkcs8(&keypair.private_pkcs8).map_err(|_| "key parse failed")?;
    let signature = pair.sign(&record.signing_payload());
    record.signature = hex(signature.as_ref());
    Ok(record)
}

/// The verification verdict. Like the release verdict, a failed verification
/// is an ANSWER ("this record is not authentic"), not an error.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ProofVerdict {
    /// The signature is valid for this record and this public key.
    Authentic,
    /// The record was tampered with (or signed by a different key).
    Tampered,
    /// The public key is malformed.
    UntrustedSigner,
    /// The record itself cannot be parsed into a verifiable shape.
    Malformed,
}

/// Verify a record against a public key (hex). Offline, trust-free.
pub fn verify_proof_of_geometry(
    record: &ProofOfGeometryRecord,
    public_key_hex: &str,
) -> ProofVerdict {
    let public = match hex_decode(public_key_hex) {
        Some(bytes) if bytes.len() == 32 => bytes,
        _ => return ProofVerdict::UntrustedSigner,
    };
    let signature = match hex_decode(&record.signature) {
        Some(bytes) if bytes.len() == 64 => bytes,
        _ => return ProofVerdict::Malformed,
    };
    if record.pog_version != PROOF_OF_GEOMETRY_VERSION {
        return ProofVerdict::Malformed;
    }
    let key = UnparsedPublicKey::new(&ring::signature::ED25519, public);
    match key.verify(&record.signing_payload(), &signature) {
        Ok(()) => ProofVerdict::Authentic,
        Err(_) => ProofVerdict::Tampered,
    }
}

/// SHA-256 of the record's canonical JSON — a stable record digest for
/// evidence chains and audit logs.
pub fn proof_record_digest(record: &ProofOfGeometryRecord) -> String {
    let canonical = serde_json::to_string(record).unwrap_or_default();
    hex(Sha256::digest(canonical.as_bytes()).as_slice())
}

fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

fn hex_decode(text: &str) -> Option<Vec<u8>> {
    if !text.len().is_multiple_of(2) {
        return None;
    }
    (0..text.len())
        .step_by(2)
        .map(|i| u8::from_str_radix(&text[i..i + 2], 16).ok())
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn fixture_claim() -> ProofClaim {
        ProofClaim {
            kind: ProofClaimKind::VolumeExactMm3,
            value: 125_678.76,
            tolerance: 1e-7,
        }
    }

    fn fixture_keypair() -> ProofKeypair {
        generate_proof_keypair().expect("keypair generation")
    }

    #[test]
    fn issued_record_verifies_authentic_offline() {
        let keys = fixture_keypair();
        let record = issue_proof_of_geometry(
            &keys,
            ProofSubject::Feature {
                id: "f-plate".into(),
            },
            fixture_claim(),
            "a".repeat(64),
            vec!["plan-77".into(), "token:9f2c".into()],
            "2026-10-26T12:00:00Z".into(),
        )
        .expect("issue");
        assert_eq!(
            verify_proof_of_geometry(&record, &keys.public_hex),
            ProofVerdict::Authentic
        );
    }

    #[test]
    fn any_field_edit_makes_the_record_tampered() {
        let keys = fixture_keypair();
        let mut record = issue_proof_of_geometry(
            &keys,
            ProofSubject::Model,
            fixture_claim(),
            "f".repeat(64),
            vec![],
            "2026-10-26T12:00:00Z".into(),
        )
        .expect("issue");
        assert_eq!(
            verify_proof_of_geometry(&record, &keys.public_hex),
            ProofVerdict::Authentic
        );
        // The classic fraud: inflate the measured volume after the fact.
        record.claim.value = 999_999.0;
        assert_eq!(
            verify_proof_of_geometry(&record, &keys.public_hex),
            ProofVerdict::Tampered
        );
        // Rebinding to a different model fingerprint also invalidates.
        let mut rebound = issue_proof_of_geometry(
            &keys,
            ProofSubject::Model,
            fixture_claim(),
            "f".repeat(64),
            vec![],
            "2026-10-26T12:00:00Z".into(),
        )
        .expect("issue");
        rebound.model_fingerprint = "0".repeat(64);
        assert_eq!(
            verify_proof_of_geometry(&rebound, &keys.public_hex),
            ProofVerdict::Tampered
        );
    }

    #[test]
    fn a_different_signer_is_tampered_and_bad_keys_are_refused() {
        let signer = fixture_keypair();
        let other = fixture_keypair();
        let record = issue_proof_of_geometry(
            &signer,
            ProofSubject::Model,
            fixture_claim(),
            "f".repeat(64),
            vec![],
            "2026-10-26T12:00:00Z".into(),
        )
        .expect("issue");
        // Verified against someone else's key: not authentic.
        assert_eq!(
            verify_proof_of_geometry(&record, &other.public_hex),
            ProofVerdict::Tampered
        );
        // Malformed key / signature surfaces as the named verdicts.
        assert_eq!(
            verify_proof_of_geometry(&record, "not-hex"),
            ProofVerdict::UntrustedSigner
        );
        let mut bad_sig = record.clone();
        bad_sig.signature = "ff".into();
        assert_eq!(
            verify_proof_of_geometry(&bad_sig, &signer.public_hex),
            ProofVerdict::Malformed
        );
    }

    #[test]
    fn non_finite_or_negative_claims_are_refused_at_issue() {
        let keys = fixture_keypair();
        assert!(issue_proof_of_geometry(
            &keys,
            ProofSubject::Model,
            ProofClaim {
                kind: ProofClaimKind::VolumeExactMm3,
                value: f64::NAN,
                tolerance: 0.0,
            },
            "f".repeat(64),
            vec![],
            "t".into(),
        )
        .is_err());
        assert!(issue_proof_of_geometry(
            &keys,
            ProofSubject::Model,
            ProofClaim {
                kind: ProofClaimKind::VolumeExactMm3,
                value: 1.0,
                tolerance: -0.1,
            },
            "f".repeat(64),
            vec![],
            "t".into(),
        )
        .is_err());
    }

    #[test]
    fn subject_encoding_cannot_collide_between_model_and_feature() {
        // A feature literally NAMED "model" must not encode like a Model
        // subject — the length-prefixed tags keep the two apart.
        let keys = fixture_keypair();
        let model_record = issue_proof_of_geometry(
            &keys,
            ProofSubject::Model,
            fixture_claim(),
            "f".repeat(64),
            vec![],
            "t".into(),
        )
        .unwrap();
        let feature_record = issue_proof_of_geometry(
            &keys,
            ProofSubject::Feature { id: "model".into() },
            fixture_claim(),
            "f".repeat(64),
            vec![],
            "t".into(),
        )
        .unwrap();
        assert_ne!(
            model_record.signing_payload(),
            feature_record.signing_payload()
        );
    }

    #[test]
    fn record_digest_is_stable_and_content_sensitive() {
        let keys = fixture_keypair();
        let record = issue_proof_of_geometry(
            &keys,
            ProofSubject::Model,
            fixture_claim(),
            "f".repeat(64),
            vec![],
            "t".into(),
        )
        .unwrap();
        let digest_a = proof_record_digest(&record);
        assert_eq!(digest_a, proof_record_digest(&record));
        assert_eq!(digest_a.len(), 64);
        let mut edited = record.clone();
        edited.claim.value += 1.0;
        assert_ne!(digest_a, proof_record_digest(&edited));
    }
}
