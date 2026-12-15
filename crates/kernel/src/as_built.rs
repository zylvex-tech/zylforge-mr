//! As-Built Attestation (Truth OS Wave T4 pilot) — the machine-closure link.
//!
//! The shop floor measures what it actually MADE and the gateway signs the
//! deviation against the passport's claims. The pilot loop:
//!
//!   passport (design truth) → machine makes the part → measure the as-built
//!   STEP → gateway signs an AsBuiltEvent (volume deviation, verdict) →
//!   anyone can verify the event offline against the passport and gateway key.
//!
//! Deviation model (pilot scope, honest): VOLUME ratio only. The passport
//! signs `volume_exact_mm3`; the gateway re-measures the as-built body
//! through the same kernel path and reports `deviation_pct = |actual-claim|
//! / claim * 100`. Verdict bands are the CALLER's policy (this module
//! computes, it does not judge — but ships the pilot default band ±2% used
//! by the CLI).
//!
//! A machine attestation says the MACHINE reported these numbers. It does
//! not certify process, material, or inspection.

use ring::signature::{Ed25519KeyPair, UnparsedPublicKey};
use serde::{Deserialize, Serialize};

use crate::proof::{ProofKeypair, ProofSubject};

pub const AS_BUILT_EVENT_VERSION: u32 = 1;
const AS_BUILT_DOMAIN: &[u8] = b"zylforge.as-built-event.v1\\0";

/// The pilot default acceptance band for volume deviation (±2%).
pub const PILOT_VOLUME_TOLERANCE_PCT: f64 = 2.0;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct AsBuiltEvent {
    pub event_version: u32,
    /// Unique identifier minted by the gateway (UUID v4).
    pub event_id: String,
    /// The passport this event closes: its id + the SIGNED artifact sha256,
    /// so the event is chained to exactly the design file that was built.
    pub passport_id: String,
    /// The artifact sha256 carried by the passport ("" when the passport
    /// carried no binding).
    pub artifact_sha256: String,
    /// sha256 over the AS-BUILT body's STEP payload — what was actually made.
    pub as_built_sha256: String,
    /// Which machine/tool produced it (operator-supplied identifier).
    pub machine_id: String,
    /// Operator-supplied, free text, part of the signed record.
    pub operator: String,
    /// Kernel-measured as-built volume in mm³.
    pub actual_volume_mm3: f64,
    /// The passport's claimed volume in mm³ (copied for self-containedness).
    pub claimed_volume_mm3: f64,
    /// |actual - claimed| / claimed * 100.
    pub deviation_pct: f64,
    /// The gateway's verdict at signing time (pilot band ±2%).
    pub verdict: String,
    /// ISO-8601 UTC instant of the attestation.
    pub attested_at: String,
    /// The gateway's Ed25519 public key (hex) — embedded so the event
    /// verifies offline with only this file.
    pub gateway_public_key_hex: String,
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

fn append_f64(bytes: &mut Vec<u8>, value: f64) {
    bytes.extend_from_slice(&value.to_bits().to_be_bytes());
}

impl AsBuiltEvent {
    /// Canonical bytes of every signed field, in fixed order.
    pub fn signing_payload(&self) -> Vec<u8> {
        let mut bytes = Vec::with_capacity(256);
        bytes.extend_from_slice(AS_BUILT_DOMAIN);
        append_field(&mut bytes, &self.event_version.to_be_bytes());
        append_field(&mut bytes, self.event_id.as_bytes());
        append_field(&mut bytes, self.passport_id.as_bytes());
        append_field(&mut bytes, self.artifact_sha256.as_bytes());
        append_field(&mut bytes, self.as_built_sha256.as_bytes());
        append_field(&mut bytes, self.machine_id.as_bytes());
        append_field(&mut bytes, self.operator.as_bytes());
        append_f64(&mut bytes, self.actual_volume_mm3);
        append_f64(&mut bytes, self.claimed_volume_mm3);
        append_f64(&mut bytes, self.deviation_pct);
        append_field(&mut bytes, self.verdict.as_bytes());
        append_field(&mut bytes, self.attested_at.as_bytes());
        append_field(&mut bytes, self.gateway_public_key_hex.as_bytes());
        bytes
    }
}

/// Pilot verdict band: within ±`tolerance_pct` is `within_tolerance`,
/// anything else `out_of_tolerance`. A non-finite or non-positive claim
/// yields `undetermined` (the gateway refuses to judge nonsense).
pub fn volume_deviation_verdict(
    actual_mm3: f64,
    claimed_mm3: f64,
    tolerance_pct: f64,
) -> (&'static str, f64) {
    if !(claimed_mm3.is_finite()
        && claimed_mm3 > 0.0
        && actual_mm3.is_finite()
        && actual_mm3 >= 0.0)
    {
        return ("undetermined", f64::NAN);
    }
    let deviation = ((actual_mm3 - claimed_mm3) / claimed_mm3).abs() * 100.0;
    let verdict = if deviation <= tolerance_pct {
        "within_tolerance"
    } else {
        "out_of_tolerance"
    };
    (verdict, deviation)
}

/// Sign an as-built event at the gateway. The caller supplies the
/// kernel-measured actual volume; the claimed volume comes from the
/// passport's `volume_exact_mm3` claim (extracted by the caller — this
/// module stays schema-agnostic over passport versions).
#[allow(clippy::too_many_arguments)]
pub fn issue_as_built_event(
    gateway_keypair: &ProofKeypair,
    passport_id: String,
    artifact_sha256: String,
    as_built_sha256: String,
    machine_id: String,
    operator: String,
    actual_volume_mm3: f64,
    claimed_volume_mm3: f64,
    attested_at: String,
    event_id: String,
) -> AsBuiltEvent {
    let (verdict, deviation) = volume_deviation_verdict(
        actual_volume_mm3,
        claimed_volume_mm3,
        PILOT_VOLUME_TOLERANCE_PCT,
    );
    let mut event = AsBuiltEvent {
        event_version: AS_BUILT_EVENT_VERSION,
        event_id,
        passport_id,
        artifact_sha256,
        as_built_sha256,
        machine_id,
        operator,
        actual_volume_mm3,
        claimed_volume_mm3,
        deviation_pct: deviation,
        verdict: verdict.to_string(),
        attested_at,
        gateway_public_key_hex: gateway_keypair.public_hex.clone(),
        signature: String::new(),
    };
    let pair = Ed25519KeyPair::from_pkcs8(&gateway_keypair.private_pkcs8)
        .expect("a held gateway keypair must parse");
    event.signature = hex(pair.sign(&event.signing_payload()).as_ref());
    event
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AsBuiltVerdict {
    Authentic,
    Tampered,
    Malformed,
}

impl AsBuiltVerdict {
    pub fn as_str(&self) -> &'static str {
        match self {
            AsBuiltVerdict::Authentic => "authentic",
            AsBuiltVerdict::Tampered => "tampered",
            AsBuiltVerdict::Malformed => "malformed",
        }
    }
}

/// Verify an as-built event offline against its EMBEDDED gateway key.
/// Optional pinning proves WHICH machine issued it.
pub fn verify_as_built_event(event: &AsBuiltEvent) -> AsBuiltVerdict {
    let key_bytes = match hex_decode(&event.gateway_public_key_hex) {
        Some(k) => k,
        None => return AsBuiltVerdict::Malformed,
    };
    let public = UnparsedPublicKey::new(&ring::signature::ED25519, &key_bytes);
    let signature = match hex_decode(&event.signature) {
        Some(s) => s,
        None => return AsBuiltVerdict::Malformed,
    };
    if public.verify(&event.signing_payload(), &signature).is_ok() {
        AsBuiltVerdict::Authentic
    } else {
        AsBuiltVerdict::Tampered
    }
}

/// Verify AND pin the gateway key (machine identity discipline).
pub fn verify_as_built_event_pinned(
    event: &AsBuiltEvent,
    expected_gateway_key_hex: &str,
) -> AsBuiltVerdict {
    if event.gateway_public_key_hex != expected_gateway_key_hex {
        return AsBuiltVerdict::Tampered;
    }
    verify_as_built_event(event)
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

// The gateway is an operator of ProofSubject's sibling schema family; keep
// the re-export so CLI code can treat keys uniformly.
pub use crate::proof::ProofKeypair as GatewayKeypair;
const _: fn(&[u8]) -> Result<String, &'static str> = crate::proof::proof_public_key_of;

#[allow(dead_code)]
fn _subject_touch(_s: &ProofSubject) {}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::proof::generate_proof_keypair;

    fn sample() -> AsBuiltEvent {
        let gateway = generate_proof_keypair().expect("gateway keypair");
        issue_as_built_event(
            &gateway,
            "f2ea1c44-0000-4000-8000-000000000001".into(),
            "e".repeat(64),
            "a".repeat(64),
            "PRUSA-MK4-01".into(),
            "shop-floor".into(),
            125_700.0,  // actual: +0.17% off the claim
            125_678.76, // claimed
            "2026-11-04T09:00:00Z".into(),
            "aaaa2c44-0000-4000-8000-00000000000a".into(),
        )
    }

    #[test]
    fn an_in_band_event_verdicts_within_tolerance_and_verifies() {
        let event = sample();
        assert_eq!(event.verdict, "within_tolerance");
        assert!(event.deviation_pct < PILOT_VOLUME_TOLERANCE_PCT);
        assert_eq!(verify_as_built_event(&event), AsBuiltVerdict::Authentic);
    }

    #[test]
    fn an_out_of_band_event_is_signed_as_out_of_tolerance() {
        let gateway = generate_proof_keypair().expect("gateway keypair");
        let event = issue_as_built_event(
            &gateway,
            "p".into(),
            String::new(),
            "a".repeat(64),
            "CNC-HAAS-02".into(),
            "op".into(),
            150_000.0,
            125_678.76,
            "2026-11-04T09:00:00Z".into(),
            "b".repeat(16),
        );
        assert_eq!(event.verdict, "out_of_tolerance");
        assert!(event.deviation_pct > PILOT_VOLUME_TOLERANCE_PCT);
        // The gateway STILL signs it: the record of a bad part is evidence too.
        assert_eq!(verify_as_built_event(&event), AsBuiltVerdict::Authentic);
    }

    #[test]
    fn tampering_the_measured_volume_flips_the_verdict() {
        let mut tampered = sample();
        tampered.actual_volume_mm3 = 100_000.0;
        assert_eq!(verify_as_built_event(&tampered), AsBuiltVerdict::Tampered);
        // Verdict text alone cannot be forged — it is signed. The sample is
        // in-band, so forging the OPPOSITE verdict must fail.
        let mut tampered = sample();
        tampered.verdict = "out_of_tolerance".into();
        assert_eq!(verify_as_built_event(&tampered), AsBuiltVerdict::Tampered);
    }

    #[test]
    fn machine_pinning_rejects_a_foreign_gateway() {
        let event = sample();
        let foreign = generate_proof_keypair().expect("foreign keypair");
        let mut swapped = event.clone();
        swapped.gateway_public_key_hex = foreign.public_hex.clone();
        assert_eq!(
            verify_as_built_event_pinned(&swapped, "beef"),
            AsBuiltVerdict::Tampered
        );
        // Self-consistent but unpinned: authentic (the operator chose no pin).
        assert_eq!(
            verify_as_built_event(&swapped),
            AsBuiltVerdict::Tampered,
            "the key swap must break the signature even unpinned"
        );
    }

    #[test]
    fn degenerate_claims_are_undetermined_not_judged() {
        let (verdict, dev) = volume_deviation_verdict(100.0, 0.0, 2.0);
        assert_eq!(verdict, "undetermined");
        assert!(dev.is_nan());
    }
}
