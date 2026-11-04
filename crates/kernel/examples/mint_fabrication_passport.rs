//! `mint_fabrication_passport` — mint a sample Fabrication Passport with a
//! throwaway keypair for OFFLINE verifier testing (W-4b). The output file is
//! self-contained: it embeds the issuer key, so `zylforge-verify --passport`
//! verifies it without any network, key, or app.
//!
//! NOT a production issue path — production issuance happens inside the app
//! where the signing key lives in the OS credential vault.
//!
//! Usage: cargo run -p zylforge-kernel --example mint_fabrication_passport <out.passport.json>

use std::path::PathBuf;
use zylforge_kernel::fabrication;
use zylforge_kernel::proof::{self, ProofClaim, ProofClaimKind, ProofSubject};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let out = std::env::args()
        .nth(1)
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("sample.passport.json"));

    let keypair = proof::generate_proof_keypair().map_err(|_| "keypair")?;
    let passport = fabrication::issue_fabrication_passport(
        &keypair,
        ProofSubject::Model,
        "sample-fingerprint-for-verifier-testing".into(),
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
            "ExtrudeProfile:f-plate".to_string(),
            "HoleBody:f-plate-bore-a".to_string(),
            "HoleBody:f-plate-bore-b".to_string(),
        ],
        None,
        None,
        "2026-11-02T10:00:00Z".to_string(),
        uuid::Uuid::new_v4().to_string(),
    );
    let json = serde_json::to_string_pretty(&passport)?;
    std::fs::write(&out, json)?;
    println!(
        "passport {} written to {} (issuer key {}…)",
        passport.passport_id,
        out.display(),
        &passport.issuer_public_key_hex[..16]
    );
    Ok(())
}
