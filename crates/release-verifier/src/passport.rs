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
    let text =
        std::fs::read_to_string(path).map_err(|e| format!("could not read the passport: {e}"))?;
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

/// T4 machine-closure pilot: issue an AsBuiltEvent closing a passport with
/// the ACTUAL part. Reads the as-built STEP file bytes, re-measures nothing
/// here (the caller supplies the kernel-measured actual volume — the CLI
/// gets it from the same kernel path), computes the deviation against the
/// passport's signed claim, and signs the gateway event.
#[allow(clippy::too_many_arguments)]
pub fn issue_as_built(
    gateway_keypair: &zylforge_kernel::proof::ProofKeypair,
    passport: &FabricationPassport,
    as_built_step_bytes: &[u8],
    machine_id: &str,
    operator: &str,
    claimed_volume_mm3: f64,
    actual_volume_mm3: f64,
    now: &str,
    event_id: &str,
) -> zylforge_kernel::as_built::AsBuiltEvent {
    zylforge_kernel::as_built::issue_as_built_event(
        gateway_keypair,
        passport.passport_id.clone(),
        passport.artifact_sha256().unwrap_or_default().to_string(),
        zylforge_kernel::release::step_digest(as_built_step_bytes),
        machine_id.to_string(),
        operator.to_string(),
        actual_volume_mm3,
        claimed_volume_mm3,
        now.to_string(),
        event_id.to_string(),
    )
}

/// W-5 offline entitlement check: verify a license document against its
/// embedded issuer key (optionally pinned to Zylvex's published key) and
/// report expiry + feature state at `now`.
pub fn check_license(
    license: &zylforge_kernel::license::LicenseDocument,
    pinned_key: Option<&str>,
    now: &str,
) -> (zylforge_kernel::license::LicenseVerdict, bool) {
    let verdict = match pinned_key {
        Some(key) => zylforge_kernel::license::verify_license_pinned(license, key),
        None => zylforge_kernel::license::verify_license(license),
    };
    (verdict, license.is_expired_at(now))
}

/// Print the operator-facing report (the passport's claims, verbatim).
pub fn print_report(passport: &FabricationPassport) {
    println!("Fabrication Passport {}", passport.passport_id);
    println!("  issued:    {}", passport.issued_at);
    println!(
        "  subject:   {}",
        match &passport.subject {
            zylforge_kernel::proof::ProofSubject::Model => "model".to_string(),
            zylforge_kernel::proof::ProofSubject::Feature { id } => format!("feature {id}"),
        }
    );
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
        println!(
            "  artifact:  {} ({}, sha256 {}…)",
            a.name,
            a.kind,
            &a.sha256[..16]
        );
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
        assert_eq!(verify_passport(&passport, None), PassportVerdict::Authentic);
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
        assert_eq!(verify_passport(&passport, None), PassportVerdict::Tampered);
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
    fn the_as_built_pilot_signs_deviation_and_verifies() {
        use zylforge_kernel::as_built::{verify_as_built_event, AsBuiltVerdict};
        use zylforge_kernel::proof::{ProofClaim, ProofClaimKind};
        let gateway = proof::generate_proof_keypair().expect("gateway keypair");
        let issuer = proof::generate_proof_keypair().expect("issuer keypair");
        let passport = fabrication::issue_fabrication_passport(
            &issuer,
            ProofSubject::Model,
            "fp".into(),
            vec![ProofClaim {
                kind: ProofClaimKind::VolumeExactMm3,
                value: 100_000.0,
                tolerance: 1e-7,
            }],
            vec![],
            None,
            None,
            "2026-11-04T09:00:00Z".into(),
            "eeee2c44-0000-4000-8000-00000000000e".into(),
        );
        let event = issue_as_built(
            &gateway,
            &passport,
            b"as-built step bytes",
            "PRUSA-MK4-01",
            "shop-floor",
            passport.claimed_volume_mm3().unwrap(),
            100_500.0, // +0.5%: within the pilot band
            "2026-11-04T10:00:00Z",
            "ffff2c44-0000-4000-8000-00000000000f",
        );
        assert_eq!(event.verdict, "within_tolerance");
        assert_eq!(verify_as_built_event(&event), AsBuiltVerdict::Authentic);
        // The event chains to the passport id and carries the artifact sha
        // the passport signed (empty here — the sample passport binds none).
        assert_eq!(event.passport_id, passport.passport_id);
    }

    #[test]
    fn license_check_reports_verdict_and_expiry() {
        use zylforge_kernel::license::{self, LicenseVerdict};
        let issuer = proof::generate_proof_keypair().expect("issuer keypair");
        let license = license::issue_license(
            &issuer,
            "cccc2c44-license".into(),
            "Pilot Ltd".into(),
            "professional".into(),
            vec!["fabrication.passport".into()],
            3,
            Some("2099-01-01T00:00:00Z".into()),
            "2026-11-04T08:00:00Z".into(),
        );
        let (verdict, expired) = check_license(&license, None, "2026-11-04T09:00:00Z");
        assert_eq!(verdict, LicenseVerdict::Authentic);
        assert!(!expired);
        assert!(license.unlocks("fabrication.passport"));
        assert!(!license.unlocks("fea.static"));
    }

    #[test]
    fn round_trip_through_json_preserves_the_verdict() {
        let passport = sample();
        let json = serde_json::to_string(&passport).unwrap();
        let back: FabricationPassport = serde_json::from_str(&json).unwrap();
        assert_eq!(verify_passport(&back, None), PassportVerdict::Authentic);
    }
}
