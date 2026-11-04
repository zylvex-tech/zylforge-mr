//! Fabrication Passport verification for the shop-floor verifier (Truth OS T3).
//!
//! Same discipline as the release certificate: no network, no clock, no
//! secret. A passport file verifies offline against its EMBEDDED issuer key,
//! and the operator may optionally PIN the engineering team's published key
//! to also prove WHO issued it — a foreign but self-consistent passport then
//! fails with `UntrustedSigner`.
//!
//! Exit-code mapping for the passport path (distinct range so a controller
//! can tell which document was checked):
//!
//! | code | meaning                                    |
//! |------|--------------------------------------------|
//! | 0    | authentic — geometry claims intact          |
//! | 10   | signed by an untrusted (pinned-mismatch) key|
//! | 11   | signature invalid (passport altered)        |
//! | 14   | malformed passport or key                   |

use zylforge_kernel::fabrication::{self, FabricationPassport, PassportVerdict};

/// The stable verdict codes for the passport path.
pub fn exit_code(verdict: PassportVerdict) -> u8 {
    match verdict {
        PassportVerdict::Authentic => 0,
        PassportVerdict::Tampered => 11,
        PassportVerdict::Malformed => 14,
    }
}

/// Read and parse a `.passport.json` file. An unreadable file is a hard
/// `Err` (usage/I-O problem); a readable but broken file is a `Malformed`
/// verdict — the operator asked a real question and "cannot verify" is a
/// real answer.
pub fn read_passport(path: &std::path::Path) -> Result<FabricationPassport, String> {
    let text = std::fs::read_to_string(path)
        .map_err(|e| format!("could not read the passport: {e}"))?;
    serde_json::from_str(&text).map_err(|e| format!("the passport is not valid JSON: {e}"))
}

/// Verify a parsed passport: embedded-key mode, or pinned-key when the
/// operator supplies the engineering team's published key.
pub fn verify_passport(
    passport: &FabricationPassport,
    pinned_key: Option<&str>,
) -> PassportVerdict {
    match pinned_key {
        Some(key) => fabrication::verify_fabrication_passport_pinned(passport, key),
        None => fabrication::verify_fabrication_passport(passport),
    }
}

/// The artifact check behind `--step <file>`: re-hash the shipped file's
/// exact bytes and compare with the SIGNED binding. `Ok(Some(detail))`
/// reports the mismatch; `Ok(None)` means the artifact matches (or the
/// passport carries no binding, which is not a failure).
pub fn check_artifact(
    passport: &FabricationPassport,
    artifact_path: &std::path::Path,
) -> Result<Option<String>, String> {
    let binding = match &passport.artifact {
        Some(a) => a,
        None => return Ok(None),
    };
    let bytes = std::fs::read(artifact_path)
        .map_err(|e| format!("could not read the artifact file: {e}"))?;
    let actual = zylforge_kernel::release::step_digest(&bytes);
    if actual == binding.sha256 {
        Ok(None)
    } else {
        Ok(Some(format!(
            "the artifact hashes to {} but the passport signs {} ({})",
            &actual[..16],
            &binding.sha256[..16],
            binding.name
        )))
    }
}

/// Print the operator-facing report (the passport's claims, verbatim).
pub fn print_report(passport: &FabricationPassport) {
    println!("Fabrication Passport {}", passport.passport_id);
    println!("  issued:    {}", passport.issued_at);
    println!("  subject:   {}", match &passport.subject {
        zylforge_kernel::proof::ProofSubject::Model => "model".to_string(),
        zylforge_kernel::proof::ProofSubject::Feature { id } => format!("feature {id}"),
    });
    println!("  fingerprint: {}", passport.model_fingerprint);
    for claim in &passport.geometry_claims {
        println!(
            "  claim:     {} = {} {} (tol {})",
            serde_json::to_string(&claim.kind).unwrap_or_default(),
            claim.value,
            claim.kind.unit(),
            claim.tolerance
        );
    }
    for entry in &passport.provenance {
        println!("  provenance: {entry}");
    }
    if let Some(link) = &passport.gs1_digital_link {
        println!("  gs1:       {link}");
    }
    if let Some(a) = &passport.artifact {
        println!("  artifact:  {} ({}, sha256 {}…)", a.name, a.kind, &a.sha256[..16]);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use zylforge_kernel::proof::{self, ProofClaim, ProofClaimKind, ProofSubject};

    fn sample() -> FabricationPassport {
        let keypair = proof::generate_proof_keypair().expect("keypair");
        fabrication::issue_fabrication_passport(
            &keypair,
            ProofSubject::Model,
            "fp-test-model".into(),
            vec![ProofClaim {
                kind: ProofClaimKind::VolumeExactMm3,
                value: 125_678.76,
                tolerance: 1e-7,
            }],
            vec!["ExtrudeProfile:f-plate".into()],
            None,
            None,
            "2026-11-02T10:00:00Z".into(),
            "f2ea1c44-0000-4000-8000-000000000003".into(),
        )
    }

    #[test]
    fn a_valid_passport_verifies_authentic() {
        let passport = sample();
        assert_eq!(
            verify_passport(&passport, None),
            PassportVerdict::Authentic
        );
    }

    #[test]
    fn pinning_the_issuer_key_passes_only_for_that_issuer() {
        let passport = sample();
        let key = passport.issuer_public_key_hex.clone();
        assert_eq!(
            verify_passport(&passport, Some(&key)),
            PassportVerdict::Authentic
        );
        assert_eq!(
            verify_passport(&passport, Some("beef")),
            PassportVerdict::Tampered
        );
    }

    #[test]
    fn an_altered_passport_is_tampered() {
        let mut passport = sample();
        passport.geometry_claims[0].value = 1.0;
        assert_eq!(
            verify_passport(&passport, None),
            PassportVerdict::Tampered
        );
    }

    #[test]
    fn the_artifact_check_matches_exact_bytes_only() {
        use zylforge_kernel::fabrication::ArtifactBinding;
        let keypair = proof::generate_proof_keypair().expect("keypair");
        let passport = fabrication::issue_fabrication_passport(
            &keypair,
            ProofSubject::Model,
            "fp".into(),
            vec![],
            vec![],
            None,
            Some(ArtifactBinding {
                sha256: zylforge_kernel::release::step_digest(b"exact step bytes"),
                name: "part.step".into(),
                kind: "step".into(),
            }),
            "2026-11-02T10:00:00Z".into(),
            "f2ea1c44-0000-4000-8000-000000000004".into(),
        );
        let dir = std::env::temp_dir().join(format!(
            "zf-artifact-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("part.step");
        std::fs::write(&path, b"exact step bytes").unwrap();
        assert!(check_artifact(&passport, &path).unwrap().is_none());
        std::fs::write(&path, b"TAMPERED bytes").unwrap();
        assert!(check_artifact(&passport, &path).unwrap().is_some());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn round_trip_through_json_preserves_the_verdict() {
        let passport = sample();
        let json = serde_json::to_string(&passport).unwrap();
        let back: FabricationPassport = serde_json::from_str(&json).unwrap();
        assert_eq!(verify_passport(&back, None), PassportVerdict::Authentic);
    }
}
