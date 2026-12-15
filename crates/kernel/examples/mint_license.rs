//! `mint_license` — the ISSUER-side tool (Zylvex only): mint a signed,
//! offline `license.zylforge.json` entitlement document. The private key
//! never ships inside the app; the app (or `zylforge-verify --license`)
//! verifies with the published public key.
//!
//! Usage:
//!   cargo run -p zylforge-kernel --example mint_license -- \
//!     --out license.zylforge.json --licensee "Acme Ltd" \
//!     --edition professional --seats 5 \
//!     --features "fabrication.passport,surf.bspline_tube" \
//!     [--expires 2027-01-01T00:00:00Z] \
//!     [--private-key-file <pkcs8-hex file>]     (default: mint a fresh key)

use std::path::PathBuf;

use zylforge_kernel::license;
use zylforge_kernel::proof::{self, ProofKeypair};

fn arg(flag: &str) -> Option<String> {
    let args: Vec<String> = std::env::args().collect();
    args.iter()
        .position(|a| a == flag)
        .and_then(|i| args.get(i + 1))
        .cloned()
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let out = PathBuf::from(arg("--out").unwrap_or_else(|| "license.zylforge.json".into()));
    let licensee = arg("--licensee").ok_or("--licensee is required")?;
    let edition = arg("--edition").unwrap_or_else(|| "professional".into());
    let seats = arg("--seats")
        .and_then(|s| s.parse::<u32>().ok())
        .unwrap_or(1);
    let features: Vec<String> = arg("--features")
        .map(|f| {
            f.split(',')
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
                .collect()
        })
        .unwrap_or_default();
    let expires_at = arg("--expires");
    let issued_at = arg("--issued-at").unwrap_or_else(|| {
        // The issuer stamps issue time; a fixed format keeps expiry compare lexicographic.
        "2026-01-01T00:00:00Z".into()
    });

    let keypair = if let Some(path) = arg("--private-key-file") {
        let hex_str = std::fs::read_to_string(&path)?.trim().to_string();
        let private_pkcs8 = (0..hex_str.len())
            .step_by(2)
            .map(|i| u8::from_str_radix(&hex_str[i..i + 2], 16))
            .collect::<Result<Vec<u8>, _>>()?;
        ProofKeypair {
            public_hex: proof::proof_public_key_of(&private_pkcs8)
                .map_err(|_| "key unparseable")?,
            private_pkcs8,
        }
    } else {
        proof::generate_proof_keypair().map_err(|_| "keypair generation failed")?
    };

    let license_id =
        arg("--license-id").unwrap_or_else(|| format!("lic-{}", &keypair.public_hex[..12]));
    let license = license::issue_license(
        &keypair, license_id, licensee, edition, features, seats, expires_at, issued_at,
    );
    let json = serde_json::to_string_pretty(&license)?;
    std::fs::write(&out, json)?;
    println!(
        "license {} written to {} — ISSUER PUBLIC KEY (publish this to licensees):\n{}",
        license.license_id,
        out.display(),
        license.issuer_public_key_hex
    );
    Ok(())
}
