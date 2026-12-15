//! ZylForge License (W-5) — the OFFLINE entitlement document.
//!
//! Architecture honesty: ZylForge is offline-first, so entitlements are a
//! SIGNED LICENSE FILE, not a phone-home server. Zylvex (the issuer) mints
//! `license.zylforge.json` documents with the Zylvex private key; every
//! installed app verifies them with the published public key. No network,
//! no clock dependency beyond the optional expiry check, no telemetry.
//!
//! A license binds: licensee (who), edition (what they bought), features
//! (exact gated capability ids), seat count, and an OPTIONAL expiry. It is
//! Ed25519-signed with the issuer key INSIDE the signing payload (key-swap
//! fails closed, the same discipline as passports and as-built events).
//!
//! This module is the SCHEMA + verification core. App-side entitlement
//! gating (reading the license at startup and flipping feature flags) is a
//! named follow-up slice — nothing here is consulted by default yet.

use ring::signature::{Ed25519KeyPair, UnparsedPublicKey};
use serde::{Deserialize, Serialize};

pub const LICENSE_VERSION: u32 = 1;
const LICENSE_DOMAIN: &[u8] = b"zylforge.license.v1\\0";

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct LicenseDocument {
    pub license_version: u32,
    /// Unique license id minted by the issuer (UUID v4).
    pub license_id: String,
    /// Who bought it: company or person (free text, signed).
    pub licensee: String,
    /// Edition: "personal", "professional", "institution" (pilot vocabulary).
    pub edition: String,
    /// The EXACT gated feature ids unlocked (empty list = base edition only).
    pub features: Vec<String>,
    /// Concurrent-installation seats purchased.
    pub seats: u32,
    /// Optional ISO-8601 UTC expiry. `None` = perpetual.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub expires_at: Option<String>,
    /// ISO-8601 UTC instant of issuance.
    pub issued_at: String,
    /// The issuer's Ed25519 public key (hex) — Zylvex's published key.
    pub issuer_public_key_hex: String,
    /// Ed25519 signature over the canonical payload (hex).
    pub signature: String,
}

fn hex(data: &[u8]) -> String {
    data.iter().map(|b| format!("{b:02x}")).collect()
}

fn append_field(bytes: &mut Vec<u8>, field: &[u8]) {
    bytes.extend_from_slice(&(field.len() as u32).to_be_bytes());
    bytes.extend_from_slice(field);
}

impl LicenseDocument {
    /// Canonical bytes of every signed field, in fixed order. The issuer key
    /// is INSIDE the payload: swapping it (and re-embedding) breaks the
    /// signature unless re-signed by the true issuer.
    pub fn signing_payload(&self) -> Vec<u8> {
        let mut bytes = Vec::with_capacity(192);
        bytes.extend_from_slice(LICENSE_DOMAIN);
        append_field(&mut bytes, &self.license_version.to_be_bytes());
        append_field(&mut bytes, self.license_id.as_bytes());
        append_field(&mut bytes, self.licensee.as_bytes());
        append_field(&mut bytes, self.edition.as_bytes());
        for feature in &self.features {
            append_field(&mut bytes, feature.as_bytes());
        }
        bytes.extend_from_slice(&self.seats.to_be_bytes());
        match &self.expires_at {
            Some(e) => {
                append_field(&mut bytes, b"expires");
                append_field(&mut bytes, e.as_bytes());
            }
            None => append_field(&mut bytes, b"perpetual"),
        }
        append_field(&mut bytes, self.issued_at.as_bytes());
        append_field(&mut bytes, self.issuer_public_key_hex.as_bytes());
        bytes
    }

    /// Feature check: is `feature_id` unlocked by this license?
    pub fn unlocks(&self, feature_id: &str) -> bool {
        self.features.iter().any(|f| f == feature_id)
    }

    /// Expiry check against an ISO-8601 `now` string. Lexicographic
    /// comparison is CORRECT for the canonical `YYYY-MM-DDTHH:MM:SSZ` format
    /// this schema requires; a malformed expiry fails CLOSED.
    pub fn is_expired_at(&self, now_iso8601: &str) -> bool {
        match &self.expires_at {
            None => false,
            Some(expires) => {
                if expires.len() != 20 || now_iso8601.len() != 20 {
                    return true; // malformed timestamps: fail closed
                }
                // Expired when `now` is past `expires` (canonical format
                // compares lexicographically).
                now_iso8601 > expires.as_str()
            }
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum LicenseVerdict {
    /// Signature verifies against the embedded issuer key and fields agree.
    Authentic,
    /// The payload was altered after signing.
    Tampered,
    /// Unparseable key or signature.
    Malformed,
}

impl LicenseVerdict {
    pub fn as_str(&self) -> &'static str {
        match self {
            LicenseVerdict::Authentic => "authentic",
            LicenseVerdict::Tampered => "tampered",
            LicenseVerdict::Malformed => "malformed",
        }
    }
}

/// Mint a license (the ISSUER side — Zylvex only; the private key never
/// ships inside the app).
#[allow(clippy::too_many_arguments)]
pub fn issue_license(
    issuer_keypair: &crate::proof::ProofKeypair,
    license_id: String,
    licensee: String,
    edition: String,
    features: Vec<String>,
    seats: u32,
    expires_at: Option<String>,
    issued_at: String,
) -> LicenseDocument {
    let mut license = LicenseDocument {
        license_version: LICENSE_VERSION,
        license_id,
        licensee,
        edition,
        features,
        seats,
        expires_at,
        issued_at,
        issuer_public_key_hex: issuer_keypair.public_hex.clone(),
        signature: String::new(),
    };
    let pair = Ed25519KeyPair::from_pkcs8(&issuer_keypair.private_pkcs8)
        .expect("a held issuer keypair must parse");
    license.signature = hex(pair.sign(&license.signing_payload()).as_ref());
    license
}

/// Verify a license offline against its embedded issuer key.
pub fn verify_license(license: &LicenseDocument) -> LicenseVerdict {
    let key_bytes = match hex_decode(&license.issuer_public_key_hex) {
        Some(k) => k,
        None => return LicenseVerdict::Malformed,
    };
    let public = UnparsedPublicKey::new(&ring::signature::ED25519, &key_bytes);
    let signature = match hex_decode(&license.signature) {
        Some(s) => s,
        None => return LicenseVerdict::Malformed,
    };
    if public
        .verify(&license.signing_payload(), &signature)
        .is_ok()
    {
        LicenseVerdict::Authentic
    } else {
        LicenseVerdict::Tampered
    }
}

/// Verify AND pin the issuer (the app ships Zylvex's published key; a
/// self-consistent license from anyone else is then Tampered).
pub fn verify_license_pinned(
    license: &LicenseDocument,
    expected_issuer_key_hex: &str,
) -> LicenseVerdict {
    if license.issuer_public_key_hex != expected_issuer_key_hex {
        return LicenseVerdict::Tampered;
    }
    verify_license(license)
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

    fn sample() -> LicenseDocument {
        let issuer = generate_proof_keypair().expect("issuer keypair");
        issue_license(
            &issuer,
            "cccc2c44-0000-4000-8000-00000000000c".into(),
            "Aerospace Workshop Ltd".into(),
            "professional".into(),
            vec![
                "fabrication.passport".into(),
                "surf.bspline_tube".into(),
                "institution.assignment".into(),
            ],
            5,
            None,
            "2026-11-04T08:00:00Z".into(),
        )
    }

    #[test]
    fn a_license_verifies_authentic_and_unlocks_its_features() {
        let license = sample();
        assert_eq!(verify_license(&license), LicenseVerdict::Authentic);
        assert!(license.unlocks("fabrication.passport"));
        assert!(
            !license.unlocks("fea.static"),
            "features not purchased stay locked"
        );
    }

    #[test]
    fn adding_a_feature_after_signing_is_tampered() {
        // THE attack the schema exists for: a user edits the JSON to unlock
        // features they never bought.
        let mut tampered = sample();
        tampered.features.push("fea.static".into());
        assert_eq!(verify_license(&tampered), LicenseVerdict::Tampered);
        // Seat inflation is the same attack.
        let mut tampered = sample();
        tampered.seats = 500;
        assert_eq!(verify_license(&tampered), LicenseVerdict::Tampered);
        // Edition upgrade is the same attack.
        let mut tampered = sample();
        tampered.edition = "institution".into();
        assert_eq!(verify_license(&tampered), LicenseVerdict::Tampered);
    }

    #[test]
    fn expiry_is_lexicographic_on_the_canonical_format_and_fails_closed() {
        let mut license = sample();
        license.expires_at = Some("2027-01-01T00:00:00Z".into());
        assert!(!license.is_expired_at("2026-11-04T00:00:00Z"));
        assert!(license.is_expired_at("2027-06-01T00:00:00Z"));
        // A perpetual license never expires.
        license.expires_at = None;
        assert!(!license.is_expired_at("2999-01-01T00:00:00Z"));
        // Malformed timestamps fail CLOSED (treated as expired).
        license.expires_at = Some("soon".into());
        assert!(license.is_expired_at("2026-11-04T00:00:00Z"));
    }

    #[test]
    fn pinned_verification_rejects_a_foreign_issuer() {
        let license = sample();
        let foreign = generate_proof_keypair().expect("foreign keypair");
        let mut swapped = license.clone();
        swapped.issuer_public_key_hex = foreign.public_hex.clone();
        assert_eq!(verify_license(&swapped), LicenseVerdict::Tampered);
        assert_eq!(
            verify_license_pinned(&license, "cafe"),
            LicenseVerdict::Tampered
        );
    }

    #[test]
    fn serde_round_trip_preserves_the_verdict_and_expiry() {
        // The expiry is set AT ISSUE (it is a signed field — mutating it
        // afterwards would be a tamper, which the other tests pin).
        let issuer = generate_proof_keypair().expect("issuer keypair");
        let license = issue_license(
            &issuer,
            "dddd2c44-0000-4000-8000-00000000000d".into(),
            "Expiry Pilot Ltd".into(),
            "professional".into(),
            vec![],
            1,
            Some("2027-01-01T00:00:00Z".into()),
            "2026-11-04T08:00:00Z".into(),
        );
        let json = serde_json::to_string(&license).unwrap();
        let back: LicenseDocument = serde_json::from_str(&json).unwrap();
        assert_eq!(verify_license(&back), LicenseVerdict::Authentic);
        assert_eq!(back.expires_at.as_deref(), Some("2027-01-01T00:00:00Z"));
    }
}
