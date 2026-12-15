//! Fabrication Passport (Truth OS Wave T3) — the signed, portable statement
//! that accompanies a part on its way to the shop floor.
//!
//! A passport binds, under one Ed25519 signature:
//!   * the kernel-measured geometry claims of the model (volume, area,
//!     watertightness, face/edge counts) — never renderer-supplied numbers,
//!   * the model fingerprint (the passport dies the moment the model changes),
//!   * the provenance chain (which features, in which order, produced it),
//!   * an OPTIONAL GS1 Digital Link string for partners who mint GTINs
//!     (ZylForge does not mint identifiers; the field exists so a partner's
//!     identifier travels inside the signature instead of beside it).
//!
//! ESPR framing: EU regulation 2024/1781 (ESPR) moves toward Digital Product
//! Passports. This schema is ZylForge's kernel-grounded contribution — the
//! geometry claims are exactly what a DPP for a machined part needs, signed
//! at the source. It is a step TOWARD that regime, not a claim of compliance.
//!
//! Honesty: a passport proves GEOMETRY and PROVENANCE. It says nothing about
//! material, process, or inspection — those are different attestations.

use ring::signature::{Ed25519KeyPair, UnparsedPublicKey};
use serde::{Deserialize, Serialize};

pub const FABRICATION_PASSPORT_VERSION: u32 = 1;

/// The canonical signing-domain prefix. A passport signature can never be
/// replayed as a proof-of-geometry or release-certificate signature.
const PASSPORT_DOMAIN: &[u8] = b"zylforge.fabrication-passport.v1\0";

/// The exported ARTIFACT this passport accompanies — a signed sha256 over the
/// exact file bytes plus a display name. This is the Fabrication Contract
/// binding: a passport shipped beside a STEP/DXF file is ABOUT that file, and
/// any downstream verifier can re-hash the file and compare.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ArtifactBinding {
    /// Lowercase hex sha256 over the artifact file's exact bytes.
    pub sha256: String,
    /// The artifact file's name (no directory) for display and matching.
    pub name: String,
    /// Machine-readable artifact kind: "step", "iges", "stl", "obj", "gltf",
    /// "dxf", "svg", "3mf".
    pub kind: String,
}

pub use crate::proof::{ProofClaim, ProofClaimKind, ProofKeypair, ProofSubject};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct FabricationPassport {
    pub passport_version: u32,
    /// Unique identifier minted at issue time (UUID v4).
    pub passport_id: String,
    /// ISO-8601 UTC instant of issuance.
    pub issued_at: String,
    /// What the passport describes: the whole model or one feature's body.
    pub subject: ProofSubject,
    /// The fingerprint of the model definition at issuance. Any later model
    /// change makes this passport describe a part that no longer exists.
    pub model_fingerprint: String,
    /// Kernel-measured geometry claims (volume/area/watertight/faces/edges).
    pub geometry_claims: Vec<ProofClaim>,
    /// The provenance chain: ordered `FeatureKind:feature_id` entries naming
    /// the features whose approved operations produced the subject.
    pub provenance: Vec<String>,
    /// Optional partner identifier (e.g. a GS1 Digital Link the partner
    /// minted). Signed when present so it cannot be swapped downstream.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub gs1_digital_link: Option<String>,
    /// The exported artifact this passport accompanies (signed sha256 + name
    /// + kind). `None` for a model-only passport issued before any export.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub artifact: Option<ArtifactBinding>,
    /// The issuer's Ed25519 public key (hex) — embedded so a verifier needs
    /// ONLY this file. It is part of the signing payload: swapping the key
    /// (and re-embedding) invalidates the signature unless re-signed, and a
    /// forger cannot re-sign without the private half.
    pub issuer_public_key_hex: String,
    /// Ed25519 signature over the canonical payload (hex).
    pub signature: String,
}

fn append_field(bytes: &mut Vec<u8>, field: &[u8]) {
    bytes.extend_from_slice(&(field.len() as u32).to_be_bytes());
    bytes.extend_from_slice(field);
}

fn append_f64(bytes: &mut Vec<u8>, value: f64) {
    bytes.extend_from_slice(&value.to_bits().to_be_bytes());
}

fn hex(data: &[u8]) -> String {
    data.iter().map(|b| format!("{b:02x}")).collect()
}

impl FabricationPassport {
    /// Canonical, versioned bytes of every signed field, in fixed order.
    /// The issuer public key is INSIDE the payload (key-swap fails closed).
    pub fn signing_payload(&self) -> Vec<u8> {
        let mut bytes = Vec::with_capacity(256);
        bytes.extend_from_slice(PASSPORT_DOMAIN);
        append_field(&mut bytes, &self.passport_version.to_be_bytes());
        append_field(&mut bytes, self.passport_id.as_bytes());
        append_field(&mut bytes, self.issued_at.as_bytes());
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
        append_field(&mut bytes, self.model_fingerprint.as_bytes());
        for claim in &self.geometry_claims {
            append_field(
                &mut bytes,
                serde_json::to_string(&claim.kind)
                    .unwrap_or_default()
                    .as_bytes(),
            );
            append_f64(&mut bytes, claim.value);
            append_f64(&mut bytes, claim.tolerance);
        }
        for entry in &self.provenance {
            append_field(&mut bytes, entry.as_bytes());
        }
        match &self.gs1_digital_link {
            Some(link) => {
                append_field(&mut bytes, b"gs1");
                append_field(&mut bytes, link.as_bytes());
            }
            None => append_field(&mut bytes, b"gs1-absent"),
        }
        match &self.artifact {
            Some(a) => {
                append_field(&mut bytes, b"artifact");
                append_field(&mut bytes, a.sha256.as_bytes());
                append_field(&mut bytes, a.name.as_bytes());
                append_field(&mut bytes, a.kind.as_bytes());
            }
            None => append_field(&mut bytes, b"artifact-absent"),
        }
        append_field(&mut bytes, self.issuer_public_key_hex.as_bytes());
        bytes
    }
}

/// The verification verdict. Stable naming mirrors the PoG verdict so shop
/// floor tooling treats both documents with one convention.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PassportVerdict {
    /// The signature verifies against the EMBEDDED issuer key and the payload
    /// is intact.
    Authentic,
    /// The payload was altered after signing (or fields disagree with it).
    Tampered,
    /// The embedded key is not valid hex — the file is not a passport.
    Malformed,
}

impl PassportVerdict {
    pub fn as_str(&self) -> &'static str {
        match self {
            PassportVerdict::Authentic => "authentic",
            PassportVerdict::Tampered => "tampered",
            PassportVerdict::Malformed => "malformed",
        }
    }
}

impl FabricationPassport {
    /// The signed `volume_exact_mm3` claim, if the passport carries one.
    pub fn claimed_volume_mm3(&self) -> Option<f64> {
        self.geometry_claims
            .iter()
            .find_map(|c| (c.kind == ProofClaimKind::VolumeExactMm3).then_some(c.value))
    }

    /// The signed artifact sha256, if the passport binds an artifact.
    pub fn artifact_sha256(&self) -> Option<&str> {
        self.artifact.as_ref().map(|a| a.sha256.as_str())
    }
}

/// Mint a passport: measure-free by design — the CALLER supplies claims that
/// came from the kernel measurement path (the IPC layer reads them from the
/// session shape), so this function stays pure and testable.
#[allow(clippy::too_many_arguments)]
pub fn issue_fabrication_passport(
    keypair: &ProofKeypair,
    subject: ProofSubject,
    model_fingerprint: String,
    geometry_claims: Vec<ProofClaim>,
    provenance: Vec<String>,
    gs1_digital_link: Option<String>,
    artifact: Option<ArtifactBinding>,
    issued_at: String,
    passport_id: String,
) -> FabricationPassport {
    let mut passport = FabricationPassport {
        passport_version: FABRICATION_PASSPORT_VERSION,
        passport_id,
        issued_at,
        subject,
        model_fingerprint,
        geometry_claims,
        provenance,
        gs1_digital_link,
        artifact,
        issuer_public_key_hex: keypair.public_hex.clone(),
        signature: String::new(),
    };
    let payload = passport.signing_payload();
    let pair =
        Ed25519KeyPair::from_pkcs8(&keypair.private_pkcs8).expect("a held keypair must parse");
    passport.signature = hex(pair.sign(&payload).as_ref());
    passport
}

/// Re-sign a passport after the caller amended a field (e.g. attached the
/// real artifact binding post-issue). The held keypair must be the SAME
/// issuer key already embedded — this re-signature never changes authorship.
pub fn re_sign_passport(
    keypair: &ProofKeypair,
    mut passport: FabricationPassport,
) -> FabricationPassport {
    let pair =
        Ed25519KeyPair::from_pkcs8(&keypair.private_pkcs8).expect("a held keypair must parse");
    passport.issuer_public_key_hex = keypair.public_hex.clone();
    let payload = passport.signing_payload();
    passport.signature = hex(pair.sign(&payload).as_ref());
    passport
}

/// Verify a passport offline using ONLY the embedded issuer key.
pub fn verify_fabrication_passport(passport: &FabricationPassport) -> PassportVerdict {
    let key_bytes = match hex_decode(&passport.issuer_public_key_hex) {
        Some(k) => k,
        None => return PassportVerdict::Malformed,
    };
    let public = UnparsedPublicKey::new(&ring::signature::ED25519, &key_bytes);
    let signature = match hex_decode(&passport.signature) {
        Some(s) => s,
        None => return PassportVerdict::Malformed,
    };
    if public
        .verify(&passport.signing_payload(), &signature)
        .is_ok()
    {
        PassportVerdict::Authentic
    } else {
        PassportVerdict::Tampered
    }
}

/// Verify AND pin the issuer: the caller demands a specific key (e.g. the
/// engineering team's published key). A passport signed by anyone else is
/// `Tampered` — the embedded-key mechanism proves self-consistency, pinning
/// proves WHO.
pub fn verify_fabrication_passport_pinned(
    passport: &FabricationPassport,
    expected_public_key_hex: &str,
) -> PassportVerdict {
    if passport.issuer_public_key_hex != expected_public_key_hex {
        return PassportVerdict::Tampered;
    }
    verify_fabrication_passport(passport)
}

fn hex_decode(s: &str) -> Option<Vec<u8>> {
    if !s.len().is_multiple_of(2) || !s.chars().all(|c| c.is_ascii_hexdigit()) {
        return None;
    }
    (0..s.len())
        .step_by(2)
        .map(|i| u8::from_str_radix(&s[i..i + 2], 16).ok())
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::proof::generate_proof_keypair;

    fn sample_passport() -> FabricationPassport {
        let keypair = generate_proof_keypair().expect("keypair");
        issue_fabrication_passport(
            &keypair,
            ProofSubject::Model,
            "970e39ce-model-fingerprint".into(),
            vec![
                ProofClaim {
                    kind: ProofClaimKind::VolumeExactMm3,
                    value: 125_678.76,
                    tolerance: 1e-7,
                },
                ProofClaim {
                    kind: ProofClaimKind::Watertight,
                    value: 1.0,
                    tolerance: 0.0,
                },
                ProofClaim {
                    kind: ProofClaimKind::FaceCount,
                    value: 14.0,
                    tolerance: 0.0,
                },
            ],
            vec![
                "ExtrudeProfile:f-plate".into(),
                "HoleBody:f-plate-bore-a".into(),
                "HoleBody:f-plate-bore-b".into(),
            ],
            Some("https://gs1.example/01/09506000134352".into()),
            Some(ArtifactBinding {
                sha256: "e".repeat(64),
                name: "bracket.step".into(),
                kind: "step".into(),
            }),
            "2026-11-02T10:00:00Z".into(),
            "f2ea1c44-0000-4000-8000-000000000001".into(),
        )
    }

    #[test]
    fn a_passport_verifies_authentic_offline() {
        let passport = sample_passport();
        assert_eq!(
            verify_fabrication_passport(&passport),
            PassportVerdict::Authentic
        );
    }

    #[test]
    fn tampering_any_signed_field_flips_the_verdict() {
        // Geometry claim
        let mut tampered = sample_passport();
        tampered.geometry_claims[0].value = 999_999.0;
        assert_eq!(
            verify_fabrication_passport(&tampered),
            PassportVerdict::Tampered
        );
        // Provenance (a feature removed from the chain)
        let mut tampered = sample_passport();
        tampered.provenance.pop();
        assert_eq!(
            verify_fabrication_passport(&tampered),
            PassportVerdict::Tampered
        );
        // GS1 link swapped downstream
        let mut tampered = sample_passport();
        tampered.gs1_digital_link = Some("https://gs1.example/01/09506000134399".into());
        assert_eq!(
            verify_fabrication_passport(&tampered),
            PassportVerdict::Tampered
        );
        // Fingerprint (model changed after issue)
        let mut tampered = sample_passport();
        tampered.model_fingerprint = "changed".into();
        assert_eq!(
            verify_fabrication_passport(&tampered),
            PassportVerdict::Tampered
        );
    }

    #[test]
    fn swapping_the_embedded_issuer_key_fails_closed() {
        let passport = sample_passport();
        let attacker = generate_proof_keypair().expect("attacker keypair");
        let mut swapped = passport;
        swapped.issuer_public_key_hex = attacker.public_hex.clone();
        // The key is inside the signing payload: the original signature no
        // longer verifies, and the attacker cannot mint a new one.
        assert_eq!(
            verify_fabrication_passport(&swapped),
            PassportVerdict::Tampered
        );
    }

    #[test]
    fn pinning_rejects_a_foreign_but_self_consistent_passport() {
        let keypair = generate_proof_keypair().expect("keypair");
        let foreign = issue_fabrication_passport(
            &keypair,
            ProofSubject::Model,
            "some-other-model".into(),
            vec![ProofClaim {
                kind: ProofClaimKind::Watertight,
                value: 1.0,
                tolerance: 0.0,
            }],
            vec![],
            None,
            None,
            "2026-11-02T10:00:00Z".into(),
            "f2ea1c44-0000-4000-8000-000000000002".into(),
        );
        // Self-consistent: verifies against its own embedded key.
        assert_eq!(
            verify_fabrication_passport(&foreign),
            PassportVerdict::Authentic
        );
        // But the shop floor pins the engineering team's key — a passport from
        // any other issuer is DO NOT MACHINE.
        assert_eq!(
            verify_fabrication_passport_pinned(&foreign, "aa00"),
            PassportVerdict::Tampered
        );
    }

    #[test]
    fn malformed_keys_and_signatures_are_not_passports() {
        let mut junk = sample_passport();
        junk.issuer_public_key_hex = "not-hex".into();
        assert_eq!(
            verify_fabrication_passport(&junk),
            PassportVerdict::Malformed
        );
        let mut junk = sample_passport();
        junk.signature = "zz".into();
        // An unparseable signature is MALFORMED (not a tamper verdict — the
        // file never carried a verifiable signature at all).
        assert_eq!(
            verify_fabrication_passport(&junk),
            PassportVerdict::Malformed
        );
    }

    #[test]
    fn tampering_the_artifact_binding_flips_the_verdict() {
        // The Fabrication Contract guarantee: swap the shipped file (or its
        // hash) and the passport stops verifying.
        let mut tampered = sample_passport();
        tampered.artifact.as_mut().unwrap().sha256 = "f".repeat(64);
        assert_eq!(
            verify_fabrication_passport(&tampered),
            PassportVerdict::Tampered
        );
        let mut renamed = sample_passport();
        renamed.artifact.as_mut().unwrap().name = "other.step".into();
        assert_eq!(
            verify_fabrication_passport(&renamed),
            PassportVerdict::Tampered
        );
        // Strip the binding entirely: also a tamper.
        let mut stripped = sample_passport();
        stripped.artifact = None;
        assert_eq!(
            verify_fabrication_passport(&stripped),
            PassportVerdict::Tampered
        );
    }

    #[test]
    fn serde_round_trip_preserves_the_verdict() {
        let passport = sample_passport();
        let json = serde_json::to_string(&passport).unwrap();
        let back: FabricationPassport = serde_json::from_str(&json).unwrap();
        assert_eq!(
            verify_fabrication_passport(&back),
            PassportVerdict::Authentic
        );
        // The optional GS1 field survives.
        assert!(back.gs1_digital_link.is_some());
    }
}
