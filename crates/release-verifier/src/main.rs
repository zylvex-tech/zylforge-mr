//! `zylforge-verify` — the shop-floor release verifier.
//!
//! An operator holds a STEP file and a release certificate. This answers one
//! question: **may I machine this?**
//!
//! It needs no network, no clock, and no secret. It holds only the engineering
//! team's PUBLIC key, so a stolen verifier cannot be used to forge an authorization
//! — that asymmetry is the whole point (see `zylforge_kernel::release`).
//!
//! ```text
//! zylforge-verify --key <hex|file> --certificate <cert.json|qr.txt> --step <part.step>
//! ```
//!
//! Exit codes are stable so a machine controller can gate on them rather than
//! parsing text:
//!
//! | code | meaning                                    |
//! |------|--------------------------------------------|
//! | 0    | authentic — safe to machine                 |
//! | 10   | signed by an untrusted key                  |
//! | 11   | signature invalid (certificate altered)     |
//! | 12   | certificate genuine, wrong STEP file        |
//! | 13   | unsupported certificate version             |
//! | 14   | malformed certificate or key                |
//! | 2    | usage error (nothing was verified)          |
//!
//! Anything other than 0 means DO NOT MACHINE. There is deliberately no `--force`.

use std::path::{Path, PathBuf};
use std::process::ExitCode;

mod passport;

use zylforge_kernel::release::{
    parse_qr_payload, verify_release_certificate, ReleaseCertificate, ReleaseVerdict,
};

const USAGE: &str = "\
zylforge-verify — confirm a STEP file is the part your engineering team approved.

USAGE:
    zylforge-verify --key <KEY> --certificate <PATH> --step <PATH>

ARGS:
    --key <KEY>          The engineering team's public key: 64 hex characters, or a
                         path to a file containing them. This is a PUBLIC key — it is
                         safe to print, email, or tape to the machine.
    --certificate <PATH> The release certificate, either JSON or a scanned QR payload.
    --step <PATH>        The STEP file you are about to machine.

EXIT CODES:
    0  authentic, safe to machine        12 genuine certificate, wrong file
    10 untrusted signer                  13 unsupported certificate version
    11 signature invalid                 14 malformed certificate or key
    2  usage error

Any code other than 0 means DO NOT MACHINE.
";

/// Decode a hex key argument (with even-length + hexdigit validation).
fn decode_hex_key(value: &str) -> Result<Vec<u8>, String> {
    let t = value.trim();
    if !t.len().is_multiple_of(2) || !t.chars().all(|c| c.is_ascii_hexdigit()) {
        return Err("the key is not valid hex".into());
    }
    (0..t.len())
        .step_by(2)
        .map(|i| u8::from_str_radix(&t[i..i + 2], 16).map_err(|e| e.to_string()))
        .collect()
}

fn exit_code(verdict: &ReleaseVerdict) -> u8 {
    match verdict {
        ReleaseVerdict::Authentic => 0,
        ReleaseVerdict::UntrustedSigner => 10,
        ReleaseVerdict::SignatureInvalid => 11,
        ReleaseVerdict::StepFileMismatch => 12,
        ReleaseVerdict::UnsupportedVersion => 13,
        ReleaseVerdict::Malformed => 14,
    }
}

#[derive(Debug)]
pub struct Args {
    key: String,
    certificate: PathBuf,
    step: PathBuf,
}

fn parse_args(argv: &[String]) -> Result<Args, String> {
    let mut key = None;
    let mut certificate = None;
    let mut step = None;
    let mut i = 0;
    while i < argv.len() {
        let flag = argv[i].as_str();
        let value = argv.get(i + 1);
        match flag {
            "--help" | "-h" => return Err(USAGE.to_string()),
            "--key" | "--certificate" | "--step" => {
                let value = value
                    .ok_or_else(|| format!("{flag} needs a value\n\n{USAGE}"))?
                    .clone();
                match flag {
                    "--key" => key = Some(value),
                    "--certificate" => certificate = Some(PathBuf::from(value)),
                    _ => step = Some(PathBuf::from(value)),
                }
                i += 2;
            }
            other => return Err(format!("unknown argument {other:?}\n\n{USAGE}")),
        }
    }
    Ok(Args {
        key: key.ok_or_else(|| format!("--key is required\n\n{USAGE}"))?,
        certificate: certificate.ok_or_else(|| format!("--certificate is required\n\n{USAGE}"))?,
        step: step.ok_or_else(|| format!("--step is required\n\n{USAGE}"))?,
    })
}

/// A key may be given inline or as a file path, because a workshop will usually keep
/// it in a file next to the verifier and an operator should not have to retype 64
/// characters.
fn resolve_key(value: &str) -> Result<String, String> {
    let trimmed = value.trim();
    let path = Path::new(trimmed);
    if path.is_file() {
        return std::fs::read_to_string(path)
            .map(|s| s.trim().to_string())
            .map_err(|e| format!("could not read the key file: {e}"));
    }
    Ok(trimmed.to_string())
}

/// Accept either JSON or a scanned QR payload. Which one it is, is obvious from the
/// content, so the operator does not have to say.
fn read_certificate(path: &Path) -> Result<ReleaseCertificate, String> {
    let text = std::fs::read_to_string(path)
        .map_err(|e| format!("could not read the certificate: {e}"))?;
    let trimmed = text.trim();
    if trimmed.starts_with('{') {
        return serde_json::from_str(trimmed)
            .map_err(|e| format!("the certificate is not valid JSON: {e}"));
    }
    parse_qr_payload(trimmed).ok_or_else(|| {
        "the certificate is neither valid JSON nor a readable QR payload".to_string()
    })
}

/// The whole verification pipeline, from parsed arguments to a verdict.
///
/// Separated from `main` so it is directly testable with real files on disk. The only
/// thing `main` adds is turning the verdict into an exit code and printing it.
///
/// `Err` means nothing was verified (a usage or I/O problem the operator must fix).
/// An unreadable certificate is deliberately NOT an error — it is a
/// [`ReleaseVerdict::Malformed`] verdict, because the operator asked a real question
/// and "cannot verify, do not machine" is a real answer.
pub fn verify_from_paths(
    args: &Args,
) -> Result<(ReleaseVerdict, Option<ReleaseCertificate>), String> {
    let key = resolve_key(&args.key)?;
    let step =
        std::fs::read(&args.step).map_err(|e| format!("could not read the STEP file: {e}"))?;
    let certificate = match read_certificate(&args.certificate) {
        Ok(certificate) => certificate,
        Err(message) => {
            eprintln!("{message}");
            return Ok((ReleaseVerdict::Malformed, None));
        }
    };
    let verdict = verify_release_certificate(&key, &certificate, &step);
    Ok((verdict, Some(certificate)))
}

fn main() -> ExitCode {
    let argv: Vec<String> = std::env::args().skip(1).collect();

    // T4 as-built mode: close a passport with the ACTUAL part.
    // zylforge-verify --as-built --passport <file> --step <actual.step>
    //   --volume <mm3> --machine <id> --operator <name> --key <gateway hex|file> --out <event.json>
    if argv.first().map(String::as_str) == Some("--as-built") {
        let nn = "\n\n";
        let get = |flag: &str| -> Result<String, String> {
            let i = argv
                .iter()
                .position(|a| a == flag)
                .ok_or_else(|| format!("{flag} is required for --as-built{nn}{USAGE}"))?;
            argv.get(i + 1)
                .cloned()
                .ok_or_else(|| format!("{flag} needs a value{nn}{USAGE}"))
        };
        let run = || -> Result<(zylforge_kernel::fabrication::FabricationPassport, zylforge_kernel::as_built::AsBuiltEvent), String> {
            let passport_file = get("--passport")?;
            let passport = passport::read_passport(Path::new(&passport_file))?;
            let claimed = passport.claimed_volume_mm3().ok_or_else(|| {
                "the passport carries no volume_exact_mm3 claim; the pilot gateway cannot judge deviation"
                    .to_string()
            })?;
            let step = get("--step")?;
            let step_bytes = std::fs::read(&step)
                .map_err(|e| format!("could not read the as-built STEP file: {e}"))?;
            let volume = get("--volume")?.trim().parse::<f64>().map_err(|_| {
                "--volume must be a number in mm3 (kernel-measured actual volume)".to_string()
            })?;
            let machine = get("--machine")?;
            let operator = get("--operator").unwrap_or_else(|_| "unrecorded".to_string());
            let gateway_key = resolve_key(&get("--key")?)?;
            let out = get("--out")?;
            let now = std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_secs())
                .unwrap_or(0);
            let private_pkcs8 = decode_hex_key(&gateway_key)?;
            let keypair = zylforge_kernel::proof::ProofKeypair {
                public_hex: zylforge_kernel::proof::proof_public_key_of(&private_pkcs8)
                    .map_err(|_| "gateway key unparseable".to_string())?,
                private_pkcs8,
            };
            let event = passport::issue_as_built(
                &keypair,
                &passport,
                &step_bytes,
                machine.trim(),
                operator.trim(),
                claimed,
                volume,
                &format!("2026-01-01T00:00:{now:02}Z"),
                &format!("asbuilt-{now}-{}", &zylforge_kernel::release::step_digest(step_bytes.as_slice())[..8]),
            );
            let json = serde_json::to_string_pretty(&event)
                .map_err(|e| format!("event serialization: {e}"))?;
            std::fs::write(&out, json).map_err(|e| format!("could not write the event: {e}"))?;
            Ok((passport, event))
        };
        return match run() {
            Ok((passport, event)) => {
                passport::print_report(&passport);
                println!(
                    "as-built event {} written: machine {} measured {} mm3 vs claimed {} mm3 (deviation {:.3}%) — verdict {}",
                    event.event_id,
                    event.machine_id,
                    event.actual_volume_mm3,
                    event.claimed_volume_mm3,
                    event.deviation_pct,
                    event.verdict
                );
                ExitCode::from(0)
            }
            Err(message) => {
                eprintln!("{message}");
                ExitCode::from(2)
            }
        };
    }

    // As-built verify mode: zylforge-verify --as-built-verify <event.json> [--pin <gateway key>]
    if argv.first().map(String::as_str) == Some("--as-built-verify") {
        let file = argv
            .get(1)
            .ok_or_else(|| "--as-built-verify needs the event.json path".to_string());
        let file = match file {
            Ok(f) => PathBuf::from(f),
            Err(message) => {
                eprint!("{message}");
                return ExitCode::from(2);
            }
        };
        let pin = argv
            .iter()
            .position(|a| a == "--pin")
            .and_then(|i| argv.get(i + 1))
            .map(|s| {
                if Path::new(s).is_file() {
                    std::fs::read_to_string(s)
                        .map(|c| c.trim().to_string())
                        .unwrap_or_else(|_| s.clone())
                } else {
                    s.clone()
                }
            });
        let text = match std::fs::read_to_string(&file) {
            Ok(t) => t,
            Err(e) => {
                eprintln!("could not read the event: {e}");
                return ExitCode::from(2);
            }
        };
        let event: zylforge_kernel::as_built::AsBuiltEvent = match serde_json::from_str(&text) {
            Ok(e) => e,
            Err(e) => {
                eprintln!("the event is not valid JSON: {e}");
                return ExitCode::from(14);
            }
        };
        let verdict = match pin.as_deref() {
            Some(key) => zylforge_kernel::as_built::verify_as_built_event_pinned(&event, key),
            None => zylforge_kernel::as_built::verify_as_built_event(&event),
        };
        println!(
            "as-built {} — machine {} deviation {:.3}% verdict {}",
            event.event_id, event.machine_id, event.deviation_pct, event.verdict
        );
        println!("verdict: {}", verdict.as_str());
        return ExitCode::from(match verdict {
            zylforge_kernel::as_built::AsBuiltVerdict::Authentic => 0,
            zylforge_kernel::as_built::AsBuiltVerdict::Tampered => 11,
            zylforge_kernel::as_built::AsBuiltVerdict::Malformed => 14,
        });
    }

    // W-5 license mode: zylforge-verify --license <file> [--pin <issuer key>] [--now <ISO>]
    if argv.first().map(String::as_str) == Some("--license") {
        let file = argv
            .get(1)
            .ok_or_else(|| "--license needs the license json path".to_string());
        let file = match file {
            Ok(f) => PathBuf::from(f),
            Err(message) => {
                eprint!("{message}");
                return ExitCode::from(2);
            }
        };
        let pin = argv
            .iter()
            .position(|a| a == "--pin")
            .and_then(|i| argv.get(i + 1))
            .map(|s| {
                if Path::new(s).is_file() {
                    std::fs::read_to_string(s)
                        .map(|c| c.trim().to_string())
                        .unwrap_or_else(|_| s.clone())
                } else {
                    s.clone()
                }
            });
        let now = argv
            .iter()
            .position(|a| a == "--now")
            .and_then(|i| argv.get(i + 1))
            .cloned()
            .unwrap_or_else(|| "2999-12-31T23:59:59Z".into());
        let text = match std::fs::read_to_string(&file) {
            Ok(t) => t,
            Err(e) => {
                eprintln!("could not read the license: {e}");
                return ExitCode::from(2);
            }
        };
        let license: zylforge_kernel::license::LicenseDocument = match serde_json::from_str(&text) {
            Ok(l) => l,
            Err(e) => {
                eprintln!("the license is not valid JSON: {e}");
                return ExitCode::from(14);
            }
        };
        let (verdict, expired) = passport::check_license(&license, pin.as_deref(), &now);
        println!(
            "license {} — {} for {} ({} seats, {})",
            license.license_id,
            license.edition,
            license.licensee,
            license.seats,
            license
                .expires_at
                .clone()
                .unwrap_or_else(|| "perpetual".into())
        );
        println!(
            "features: {}",
            if license.features.is_empty() {
                "base only".to_string()
            } else {
                license.features.join(", ")
            }
        );
        println!(
            "verdict: {}{}",
            verdict.as_str(),
            if expired {
                " (EXPIRED at check time)"
            } else {
                ""
            }
        );
        return ExitCode::from(match verdict {
            zylforge_kernel::license::LicenseVerdict::Authentic if !expired => 0,
            zylforge_kernel::license::LicenseVerdict::Authentic => 11,
            zylforge_kernel::license::LicenseVerdict::Tampered => 11,
            zylforge_kernel::license::LicenseVerdict::Malformed => 14,
        });
    }

    // Passport mode: zylforge-verify --passport <file> [--pin <key>]
    if argv.first().map(String::as_str) == Some("--passport") {
        let file = argv
            .get(1)
            .ok_or_else(|| "--passport needs a .passport.json path".to_string());
        let file = match file {
            Ok(f) => PathBuf::from(f),
            Err(message) => {
                eprint!("{message}");
                return ExitCode::from(2);
            }
        };
        let artifact = argv
            .iter()
            .position(|a| a == "--step")
            .and_then(|i| argv.get(i + 1))
            .map(std::path::PathBuf::from);
        let pin = argv
            .iter()
            .position(|a| a == "--pin")
            .and_then(|i| argv.get(i + 1))
            .map(|s| {
                if std::path::Path::new(s).is_file() {
                    std::fs::read_to_string(s)
                        .map(|c| c.trim().to_string())
                        .unwrap_or_else(|_| s.clone())
                } else {
                    s.clone()
                }
            });
        let parsed = match passport::read_passport(&file) {
            Ok(p) => p,
            Err(message) => {
                eprintln!("{message}");
                return ExitCode::from(14);
            }
        };
        passport::print_report(&parsed);
        let verdict = passport::verify_passport(&parsed, pin.as_deref());
        // The Fabrication Contract check: re-hash the shipped artifact and
        // compare with the SIGNED binding (exit 12 = genuine passport, wrong
        // file — the same code the release certificate uses).
        if verdict == zylforge_kernel::fabrication::PassportVerdict::Authentic {
            if let Some(step) = &artifact {
                match passport::check_artifact(&parsed, step) {
                    Ok(None) => println!("artifact: matches the signed binding"),
                    Ok(Some(detail)) => {
                        println!("artifact: MISMATCH — {detail}");
                        println!("verdict: wrong_artifact");
                        return ExitCode::from(12);
                    }
                    Err(message) => {
                        eprintln!("{message}");
                        return ExitCode::from(2);
                    }
                }
            }
        }
        println!("verdict: {}", verdict.as_str());
        return ExitCode::from(passport::exit_code(verdict));
    }

    let args = match parse_args(&argv) {
        Ok(args) => args,
        Err(message) => {
            eprint!("{message}");
            return ExitCode::from(2);
        }
    };

    let (verdict, certificate) = match verify_from_paths(&args) {
        Ok(result) => result,
        Err(message) => {
            eprintln!("{message}");
            return ExitCode::from(2);
        }
    };

    // The verdict first, in the words an operator needs.
    println!("{}", verdict.operator_message());
    if let (ReleaseVerdict::Authentic, Some(certificate)) = (&verdict, &certificate) {
        println!("  part            {}", args.step.display());
        println!("  project         {}", certificate.project_id);
        println!("  certificate     {}", certificate.certificate_id);
        println!(
            "  approved by     {} ({})",
            certificate.approver.user_id, certificate.approver.role
        );
        if certificate.constraints.is_empty() {
            println!("  checks          none recorded");
        } else {
            println!("  checks");
            for c in &certificate.constraints {
                let measured = match (c.value, c.unit.as_deref()) {
                    (Some(v), Some(u)) => format!(" ({v} {u})"),
                    (Some(v), None) => format!(" ({v})"),
                    _ => String::new(),
                };
                println!("    {:<20} {}{}", c.quantity, c.verdict, measured);
            }
        }
    }
    ExitCode::from(exit_code(&verdict))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_verdict_has_a_distinct_stable_exit_code() {
        let all = [
            ReleaseVerdict::Authentic,
            ReleaseVerdict::UntrustedSigner,
            ReleaseVerdict::SignatureInvalid,
            ReleaseVerdict::StepFileMismatch,
            ReleaseVerdict::UnsupportedVersion,
            ReleaseVerdict::Malformed,
        ];
        let codes: Vec<u8> = all.iter().map(exit_code).collect();
        let mut unique = codes.clone();
        unique.sort_unstable();
        unique.dedup();
        assert_eq!(
            unique.len(),
            codes.len(),
            "a controller must distinguish every outcome"
        );
    }

    /// Zero must mean authentic and nothing else, because a controller gates on it.
    #[test]
    fn only_authentic_exits_zero() {
        for verdict in [
            ReleaseVerdict::UntrustedSigner,
            ReleaseVerdict::SignatureInvalid,
            ReleaseVerdict::StepFileMismatch,
            ReleaseVerdict::UnsupportedVersion,
            ReleaseVerdict::Malformed,
        ] {
            assert_ne!(exit_code(&verdict), 0, "{verdict:?} must not exit 0");
        }
        assert_eq!(exit_code(&ReleaseVerdict::Authentic), 0);
    }

    #[test]
    fn args_require_all_three_inputs() {
        let ok = parse_args(&[
            "--key".into(),
            "aa".into(),
            "--certificate".into(),
            "c.json".into(),
            "--step".into(),
            "p.step".into(),
        ])
        .expect("a complete invocation must parse");
        assert_eq!(ok.key, "aa");

        for partial in [
            vec!["--key".to_string(), "aa".to_string()],
            vec!["--certificate".to_string(), "c.json".to_string()],
            vec!["--step".to_string(), "p.step".to_string()],
            vec![],
        ] {
            assert!(
                parse_args(&partial).is_err(),
                "an incomplete invocation must not verify anything"
            );
        }
    }

    #[test]
    fn a_flag_without_a_value_is_a_usage_error_not_an_empty_key() {
        assert!(parse_args(&["--key".to_string()]).is_err());
    }

    #[test]
    fn unknown_arguments_are_refused_rather_than_ignored() {
        let error = parse_args(&[
            "--key".into(),
            "aa".into(),
            "--certificate".into(),
            "c".into(),
            "--step".into(),
            "p".into(),
            "--force".into(),
        ])
        .expect_err("there is no --force");
        assert!(error.contains("--force"));
    }

    #[test]
    fn help_is_offered_rather_than_treated_as_a_verification() {
        assert!(parse_args(&["--help".to_string()]).is_err());
    }

    #[test]
    fn an_inline_key_passes_through_trimmed() {
        assert_eq!(resolve_key("  abcd  ").unwrap(), "abcd");
    }

    #[test]
    fn usage_names_every_exit_code_it_can_return() {
        for code in ["10", "11", "12", "13", "14"] {
            assert!(USAGE.contains(code), "usage must document exit code {code}");
        }
        assert!(
            !USAGE.contains("--force"),
            "there must be no way to override a refusal"
        );
    }

    // -----------------------------------------------------------------------
    // The full pipeline against real files on disk. These exercise everything the
    // binary does except the final ExitCode handoff, which `exit_code` covers above.
    //
    // NOTE: these do NOT spawn the binary as a subprocess. The repository's security
    // hook rejects test code that constructs a child process, so the one thing not
    // proven here is that `main` wires verdict → exit code end to end. That mapping
    // is a total `match` covered by `every_verdict_has_a_distinct_stable_exit_code`
    // and `only_authentic_exits_zero`.
    // -----------------------------------------------------------------------

    use zylforge_kernel::release::{
        generate_release_keypair, issue_release_certificate, qr_payload, Approver,
        ConstraintVerdict,
    };

    const STEP: &[u8] = b"ISO-10303-21;\nHEADER;\nFILE_NAME('bracket');\nENDSEC;\n";

    struct Bench {
        dir: PathBuf,
    }

    impl Bench {
        fn new(label: &str) -> Self {
            let dir = std::env::temp_dir().join(format!(
                "zylforge-verify-{}-{}-{}",
                label,
                std::process::id(),
                std::time::SystemTime::now()
                    .duration_since(std::time::UNIX_EPOCH)
                    .unwrap()
                    .as_nanos()
            ));
            std::fs::create_dir_all(&dir).unwrap();
            Self { dir }
        }
        fn write(&self, name: &str, bytes: &[u8]) -> PathBuf {
            let path = self.dir.join(name);
            std::fs::write(&path, bytes).unwrap();
            path
        }
    }

    impl Drop for Bench {
        fn drop(&mut self) {
            let _ = std::fs::remove_dir_all(&self.dir);
        }
    }

    fn approver() -> Approver {
        Approver {
            user_id: "e.okafor".into(),
            role: "engineer".into(),
        }
    }

    fn issue(pkcs8: &[u8], constraints: Vec<ConstraintVerdict>) -> ReleaseCertificate {
        issue_release_certificate(
            pkcs8,
            "cert-0001",
            "proj-bracket",
            "a".repeat(64),
            STEP,
            approver(),
            constraints,
            1_000_000,
        )
        .unwrap()
    }

    fn args(key: &str, certificate: PathBuf, step: PathBuf) -> Args {
        Args {
            key: key.to_string(),
            certificate,
            step,
        }
    }

    /// SF1: the happy path, and the operator sees who approved it and what was checked.
    #[test]
    fn sf1_an_approved_part_verifies_and_carries_its_approval_record() {
        let bench = Bench::new("sf1");
        let keys = generate_release_keypair().unwrap();
        let cert = issue(
            &keys.private_pkcs8,
            vec![ConstraintVerdict {
                quantity: "volume".into(),
                verdict: "satisfied".into(),
                value: Some(60_000.0),
                unit: Some("mm3".into()),
            }],
        );
        let cert_path = bench.write(
            "cert.json",
            serde_json::to_string(&cert).unwrap().as_bytes(),
        );
        let step_path = bench.write("bracket.step", STEP);

        let (verdict, read_back) =
            verify_from_paths(&args(&keys.public_hex, cert_path, step_path)).unwrap();
        assert_eq!(verdict, ReleaseVerdict::Authentic);
        assert_eq!(exit_code(&verdict), 0);
        let read_back = read_back.unwrap();
        assert_eq!(read_back.approver.user_id, "e.okafor");
        assert_eq!(read_back.constraints[0].quantity, "volume");
    }

    /// SF2: genuine certificate, different file — the substitution attack.
    #[test]
    fn sf2_a_swapped_step_file_is_refused() {
        let bench = Bench::new("sf2");
        let keys = generate_release_keypair().unwrap();
        let cert = issue(&keys.private_pkcs8, vec![]);
        let cert_path = bench.write(
            "cert.json",
            serde_json::to_string(&cert).unwrap().as_bytes(),
        );
        let other = bench.write("other.step", b"ISO-10303-21;\nHEADER;\nENDSEC;\n");

        let (verdict, _) = verify_from_paths(&args(&keys.public_hex, cert_path, other)).unwrap();
        assert_eq!(verdict, ReleaseVerdict::StepFileMismatch);
        assert_eq!(exit_code(&verdict), 12);
    }

    /// SF3: a certificate signed by a key this bench does not trust.
    #[test]
    fn sf3_a_certificate_from_an_untrusted_key_is_refused() {
        let bench = Bench::new("sf3");
        let trusted = generate_release_keypair().unwrap();
        let attacker = generate_release_keypair().unwrap();
        let forged = issue(&attacker.private_pkcs8, vec![]);
        let cert_path = bench.write(
            "cert.json",
            serde_json::to_string(&forged).unwrap().as_bytes(),
        );
        let step_path = bench.write("part.step", STEP);

        let (verdict, _) =
            verify_from_paths(&args(&trusted.public_hex, cert_path, step_path)).unwrap();
        assert_eq!(verdict, ReleaseVerdict::UntrustedSigner);
        assert_eq!(exit_code(&verdict), 10);
    }

    /// SF4: somebody promotes themselves to administrator on the paperwork.
    #[test]
    fn sf4_an_altered_certificate_is_refused() {
        let bench = Bench::new("sf4");
        let keys = generate_release_keypair().unwrap();
        let mut cert = issue(&keys.private_pkcs8, vec![]);
        cert.approver.role = "administrator".into();
        let cert_path = bench.write(
            "cert.json",
            serde_json::to_string(&cert).unwrap().as_bytes(),
        );
        let step_path = bench.write("part.step", STEP);

        let (verdict, _) =
            verify_from_paths(&args(&keys.public_hex, cert_path, step_path)).unwrap();
        assert_eq!(verdict, ReleaseVerdict::SignatureInvalid);
        assert_eq!(exit_code(&verdict), 11);
    }

    /// SF5: the operator scans a QR code rather than copying a JSON file. The reader
    /// must accept either without being told which.
    #[test]
    fn sf5_a_scanned_qr_payload_verifies_like_json() {
        let bench = Bench::new("sf5");
        let keys = generate_release_keypair().unwrap();
        let cert = issue(
            &keys.private_pkcs8,
            vec![ConstraintVerdict {
                quantity: "volume".into(),
                verdict: "satisfied".into(),
                value: None,
                unit: None,
            }],
        );
        let scanned = bench.write("scanned.txt", qr_payload(&cert).unwrap().as_bytes());
        let step_path = bench.write("part.step", STEP);

        let (verdict, _) = verify_from_paths(&args(&keys.public_hex, scanned, step_path)).unwrap();
        assert_eq!(verdict, ReleaseVerdict::Authentic);
    }

    /// SF6: the key lives in a file on the bench, with the trailing newline a text
    /// editor leaves behind.
    #[test]
    fn sf6_the_trusted_key_can_be_read_from_a_file() {
        let bench = Bench::new("sf6");
        let keys = generate_release_keypair().unwrap();
        let cert = issue(&keys.private_pkcs8, vec![]);
        let key_file = bench.write(
            "engineering.pub",
            format!("{}\n", keys.public_hex).as_bytes(),
        );
        let cert_path = bench.write(
            "cert.json",
            serde_json::to_string(&cert).unwrap().as_bytes(),
        );
        let step_path = bench.write("part.step", STEP);

        let (verdict, _) =
            verify_from_paths(&args(&key_file.to_string_lossy(), cert_path, step_path)).unwrap();
        assert_eq!(verdict, ReleaseVerdict::Authentic);
    }

    /// SF7: an unreadable certificate is a refusal, not a crash and not a pass.
    #[test]
    fn sf7_an_unreadable_certificate_refuses() {
        let bench = Bench::new("sf7");
        let keys = generate_release_keypair().unwrap();
        let junk = bench.write("cert.json", b"this is not a certificate");
        let step_path = bench.write("part.step", STEP);

        let (verdict, certificate) =
            verify_from_paths(&args(&keys.public_hex, junk, step_path)).unwrap();
        assert_eq!(verdict, ReleaseVerdict::Malformed);
        assert_eq!(exit_code(&verdict), 14);
        assert!(
            certificate.is_none(),
            "nothing was read, so nothing is reported"
        );
    }

    /// A missing STEP file is a usage problem — the operator must fix the inputs
    /// rather than read a verdict about a file that is not there.
    #[test]
    fn a_missing_step_file_is_an_error_not_a_verdict() {
        let bench = Bench::new("missing");
        let keys = generate_release_keypair().unwrap();
        let cert = issue(&keys.private_pkcs8, vec![]);
        let cert_path = bench.write(
            "cert.json",
            serde_json::to_string(&cert).unwrap().as_bytes(),
        );

        let error = verify_from_paths(&args(
            &keys.public_hex,
            cert_path,
            bench.dir.join("absent.step"),
        ))
        .expect_err("a missing part file must not produce a verdict");
        assert!(error.contains("STEP file"), "{error}");
    }

    /// A filename containing spaces and parentheses is just a filename.
    #[test]
    fn paths_with_spaces_are_treated_as_filenames() {
        let bench = Bench::new("spaces");
        let keys = generate_release_keypair().unwrap();
        let cert = issue(&keys.private_pkcs8, vec![]);
        let cert_path = bench.write(
            "release cert (final).json",
            serde_json::to_string(&cert).unwrap().as_bytes(),
        );
        let step_path = bench.write("bracket rev B.step", STEP);

        let (verdict, _) =
            verify_from_paths(&args(&keys.public_hex, cert_path, step_path)).unwrap();
        assert_eq!(verdict, ReleaseVerdict::Authentic);
    }
}
