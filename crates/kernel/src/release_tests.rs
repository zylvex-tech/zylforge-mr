//! Tests for the signed manufacturing release certificate.
//!
//! The threat model under test: an operator holds a STEP file and a certificate, and
//! a verifier that has only the public key. Nothing here may pass unless the file is
//! the approved file AND the certificate came from the trusted engineering key.

use super::*;

const STEP: &[u8] =
    b"ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('approved part'),'2;1');\nENDSEC;\n";
const TAMPERED_STEP: &[u8] =
    b"ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('altered part'),'2;1');\nENDSEC;\n";

fn approver() -> Approver {
    Approver {
        user_id: "e.okafor".into(),
        role: "engineer".into(),
    }
}

fn constraints() -> Vec<ConstraintVerdict> {
    vec![
        ConstraintVerdict {
            quantity: "volume".into(),
            verdict: "satisfied".into(),
            value: Some(60_000.0),
            unit: Some("mm3".into()),
        },
        ConstraintVerdict {
            quantity: "wall_thickness".into(),
            verdict: "unknown".into(),
            value: None,
            unit: None,
        },
    ]
}

fn issue(pkcs8: &[u8], step: &[u8]) -> ReleaseCertificate {
    issue_release_certificate(
        pkcs8,
        "cert-0001",
        "proj-bracket",
        "a".repeat(64),
        step,
        approver(),
        constraints(),
        1_000_000,
    )
    .expect("issuance must succeed")
}

#[test]
fn an_approved_part_verifies_against_the_trusted_key() {
    let keys = generate_release_keypair().unwrap();
    let cert = issue(&keys.private_pkcs8, STEP);

    let verdict = verify_release_certificate(&keys.public_hex, &cert, STEP);
    assert_eq!(verdict, ReleaseVerdict::Authentic);
    assert!(verdict.may_manufacture());
    assert!(verdict.operator_message().starts_with("APPROVED"));
}

/// The core security property: a verifier holds only the PUBLIC key, so it cannot
/// mint a certificate. Proven by showing the public key alone cannot issue.
#[test]
fn the_public_key_alone_cannot_issue_a_certificate() {
    let keys = generate_release_keypair().unwrap();
    let public_bytes = from_hex(&keys.public_hex).unwrap();
    assert_eq!(public_bytes.len(), 32);
    // A 32-byte public key is not a PKCS#8 private key, and issuance refuses it.
    assert_eq!(
        issue_release_certificate(&public_bytes, "c", "p", "f", STEP, approver(), vec![], 1)
            .unwrap_err(),
        ReleaseKeyError::InvalidPrivateKey
    );
}

/// The attack that a self-describing certificate invites: an attacker signs with
/// their own keypair and embeds their own public key, so the certificate verifies
/// against itself. The trust check runs first and independently, so it fails.
#[test]
fn a_self_signed_forgery_is_rejected_as_an_untrusted_signer() {
    let trusted = generate_release_keypair().unwrap();
    let attacker = generate_release_keypair().unwrap();

    // Internally consistent: signed by the attacker, carrying the attacker's key.
    let forged = issue(&attacker.private_pkcs8, STEP);
    assert_eq!(
        verify_release_certificate(&attacker.public_hex, &forged, STEP),
        ReleaseVerdict::Authentic,
        "the forgery is self-consistent — which is exactly why the trusted key matters"
    );

    // Against the real engineering key it is rejected, and specifically as an
    // untrusted signer rather than a bad signature.
    let verdict = verify_release_certificate(&trusted.public_hex, &forged, STEP);
    assert_eq!(verdict, ReleaseVerdict::UntrustedSigner);
    assert!(!verdict.may_manufacture());
    assert!(verdict.operator_message().contains("DO NOT MACHINE"));
}

/// Swapping the embedded key to the trusted one does not help the attacker: the
/// signature was made with the wrong private key.
#[test]
fn relabelling_a_forged_certificate_with_the_trusted_key_fails_the_signature() {
    let trusted = generate_release_keypair().unwrap();
    let attacker = generate_release_keypair().unwrap();
    let mut forged = issue(&attacker.private_pkcs8, STEP);
    forged.public_key = trusted.public_hex.clone();

    assert_eq!(
        verify_release_certificate(&trusted.public_hex, &forged, STEP),
        ReleaseVerdict::SignatureInvalid
    );
}

/// A genuine certificate paired with a different file is the substitution attack the
/// whole feature exists to catch.
#[test]
fn a_genuine_certificate_does_not_authorize_a_different_file() {
    let keys = generate_release_keypair().unwrap();
    let cert = issue(&keys.private_pkcs8, STEP);

    let verdict = verify_release_certificate(&keys.public_hex, &cert, TAMPERED_STEP);
    assert_eq!(verdict, ReleaseVerdict::StepFileMismatch);
    assert!(!verdict.may_manufacture());
    assert!(verdict.operator_message().contains("not the approved part"));
}

/// A single byte is enough. Same length, different content.
#[test]
fn a_one_byte_edit_to_the_step_file_is_caught() {
    let keys = generate_release_keypair().unwrap();
    let cert = issue(&keys.private_pkcs8, STEP);
    let mut edited = STEP.to_vec();
    let last = edited.len() - 2;
    edited[last] ^= 0x01;
    assert_eq!(
        edited.len(),
        STEP.len(),
        "same length, so only the digest catches it"
    );

    assert_eq!(
        verify_release_certificate(&keys.public_hex, &cert, &edited),
        ReleaseVerdict::StepFileMismatch
    );
}

#[test]
fn every_signed_field_is_covered_by_the_signature() {
    let keys = generate_release_keypair().unwrap();
    let cert = issue(&keys.private_pkcs8, STEP);

    #[allow(clippy::type_complexity)]
    let mutations: Vec<(&str, fn(&mut ReleaseCertificate))> = vec![
        ("certificate_id", |c| c.certificate_id = "cert-9999".into()),
        ("project_id", |c| c.project_id = "proj-other".into()),
        ("model_fingerprint", |c| {
            c.model_fingerprint = "b".repeat(64)
        }),
        ("step_sha256", |c| c.step_sha256 = "c".repeat(64)),
        ("step_bytes", |c| c.step_bytes += 1),
        ("approver.user_id", |c| {
            c.approver.user_id = "someone.else".into()
        }),
        ("approver.role", |c| {
            c.approver.role = "administrator".into()
        }),
        ("issued_at", |c| c.issued_at += 1),
        ("constraint verdict", |c| {
            c.constraints[0].verdict = "violated".into()
        }),
        ("constraint value", |c| c.constraints[0].value = Some(1.0)),
        ("constraint order", |c| c.constraints.reverse()),
        ("constraint removal", |c| {
            c.constraints.truncate(1);
        }),
    ];

    for (label, mutate) in mutations {
        let mut tampered = cert.clone();
        mutate(&mut tampered);
        let verdict = verify_release_certificate(&keys.public_hex, &tampered, STEP);
        assert!(
            matches!(
                verdict,
                ReleaseVerdict::SignatureInvalid | ReleaseVerdict::StepFileMismatch
            ),
            "changing {label} must invalidate the certificate, got {verdict:?}"
        );
        assert!(
            !verdict.may_manufacture(),
            "{label} must not be manufacturable"
        );
    }
}

/// Absent and zero are different claims about a constraint, and both are signed.
#[test]
fn an_absent_constraint_value_is_distinguished_from_zero() {
    let keys = generate_release_keypair().unwrap();
    let cert = issue(&keys.private_pkcs8, STEP);
    let mut zeroed = cert.clone();
    // The second constraint has value None; setting it to Some(0.0) is a different
    // statement ("measured zero" vs "not measured").
    zeroed.constraints[1].value = Some(0.0);
    assert_eq!(
        verify_release_certificate(&keys.public_hex, &zeroed, STEP),
        ReleaseVerdict::SignatureInvalid
    );
}

#[test]
fn an_unknown_certificate_version_is_refused_rather_than_guessed() {
    let keys = generate_release_keypair().unwrap();
    let mut future = issue(&keys.private_pkcs8, STEP);
    future.version = RELEASE_CERTIFICATE_VERSION + 1;
    let verdict = verify_release_certificate(&keys.public_hex, &future, STEP);
    assert_eq!(verdict, ReleaseVerdict::UnsupportedVersion);
    assert!(!verdict.may_manufacture());
    assert!(verdict.operator_message().contains("CANNOT VERIFY"));
}

#[test]
fn malformed_key_or_signature_material_is_refused_not_treated_as_a_bad_signature() {
    let keys = generate_release_keypair().unwrap();
    let cert = issue(&keys.private_pkcs8, STEP);

    // A trusted key that is not 32 bytes cannot be used to decide anything.
    assert_eq!(
        verify_release_certificate("abcd", &cert, STEP),
        ReleaseVerdict::Malformed
    );
    assert_eq!(
        verify_release_certificate("zz".repeat(32).as_str(), &cert, STEP),
        ReleaseVerdict::Malformed
    );

    let mut broken = cert.clone();
    broken.signature = "not-hex".into();
    assert_eq!(
        verify_release_certificate(&keys.public_hex, &broken, STEP),
        ReleaseVerdict::Malformed
    );
}

/// A verifier with the wrong key must never say "authentic", whatever else is true.
#[test]
fn no_verdict_other_than_authentic_permits_manufacture() {
    for verdict in [
        ReleaseVerdict::UntrustedSigner,
        ReleaseVerdict::SignatureInvalid,
        ReleaseVerdict::StepFileMismatch,
        ReleaseVerdict::UnsupportedVersion,
        ReleaseVerdict::Malformed,
    ] {
        assert!(
            !verdict.may_manufacture(),
            "{verdict:?} must not permit machining"
        );
    }
    assert!(ReleaseVerdict::Authentic.may_manufacture());
}

// ---------------------------------------------------------------------------
// QR payload — the form an operator scans at the machine.
// ---------------------------------------------------------------------------

#[test]
fn a_qr_payload_round_trips_and_still_verifies() {
    let keys = generate_release_keypair().unwrap();
    let cert = issue_release_certificate(
        &keys.private_pkcs8,
        "cert-0002",
        "proj-bracket",
        "a".repeat(64),
        STEP,
        approver(),
        vec![ConstraintVerdict {
            quantity: "volume".into(),
            verdict: "satisfied".into(),
            value: None,
            unit: None,
        }],
        2_000_000,
    )
    .unwrap();

    let payload = qr_payload(&cert).expect("a well-formed certificate must encode");
    let scanned = parse_qr_payload(&payload).expect("a payload we emitted must parse");
    assert_eq!(
        scanned, cert,
        "the scanned certificate must be byte-identical"
    );
    assert_eq!(
        verify_release_certificate(&keys.public_hex, &scanned, STEP),
        ReleaseVerdict::Authentic
    );
}

/// REGRESSION. The first QR encoding dropped each constraint's `value` and `unit`,
/// so any certificate carrying a MEASUREMENT round-tripped into one that failed
/// verification — the signature covers the value bits and the value-present flag.
/// The unit tests missed it because they only exercised value-less constraints; a
/// manual run of the real binary caught it. This is the case that was broken.
#[test]
fn a_qr_payload_carrying_measured_values_round_trips() {
    let keys = generate_release_keypair().unwrap();
    // Deliberately mixed: one constraint measured with a unit, one unmeasured.
    let cert = issue(&keys.private_pkcs8, STEP);
    assert_eq!(cert.constraints[0].value, Some(60_000.0));
    assert_eq!(cert.constraints[1].value, None);

    let payload = qr_payload(&cert).expect("must encode");
    let scanned = parse_qr_payload(&payload).expect("must parse");

    assert_eq!(
        scanned.constraints[0].value,
        Some(60_000.0),
        "a measured value must survive the QR round trip"
    );
    assert_eq!(scanned.constraints[0].unit.as_deref(), Some("mm3"));
    assert_eq!(
        scanned.constraints[1].value, None,
        "an unmeasured constraint must stay unmeasured, not become zero"
    );
    assert_eq!(scanned, cert);
    assert_eq!(
        verify_release_certificate(&keys.public_hex, &scanned, STEP),
        ReleaseVerdict::Authentic,
        "the whole point: a scanned certificate with measurements must verify"
    );
}

/// Awkward values must survive bit-for-bit, which is why the encoding uses IEEE-754
/// bits rather than decimal text.
#[test]
fn awkward_measured_values_survive_the_qr_round_trip_bit_for_bit() {
    let keys = generate_release_keypair().unwrap();
    for value in [
        0.1_f64,
        1.0 / 3.0,
        f64::MIN_POSITIVE,
        f64::MAX,
        -0.0,
        1e-300,
        99_999.999_999_999_99,
    ] {
        let cert = issue_release_certificate(
            &keys.private_pkcs8,
            "cert-precision",
            "p",
            "a".repeat(64),
            STEP,
            approver(),
            vec![ConstraintVerdict {
                quantity: "mass".into(),
                verdict: "satisfied".into(),
                value: Some(value),
                unit: Some("kg".into()),
            }],
            1,
        )
        .unwrap();
        let scanned = parse_qr_payload(&qr_payload(&cert).unwrap()).unwrap();
        assert_eq!(
            scanned.constraints[0].value.unwrap().to_bits(),
            value.to_bits(),
            "{value} must round-trip bit-for-bit"
        );
        assert_eq!(
            verify_release_certificate(&keys.public_hex, &scanned, STEP),
            ReleaseVerdict::Authentic
        );
    }
}

/// A field containing the separator would make the payload ambiguous, so the encoder
/// refuses rather than emitting something that mis-parses at a machine.
#[test]
fn a_field_containing_the_separator_is_refused_at_encode_time() {
    let keys = generate_release_keypair().unwrap();
    let mut cert = issue(&keys.private_pkcs8, STEP);
    cert.project_id = "proj=with=equals".into();
    assert!(
        qr_payload(&cert).is_none(),
        "an ambiguous payload must not be emitted"
    );

    let mut newline = issue(&keys.private_pkcs8, STEP);
    newline.approver.user_id = "line\nbreak".into();
    assert!(qr_payload(&newline).is_none());

    let mut in_constraint = issue(&keys.private_pkcs8, STEP);
    in_constraint.constraints[0].quantity = "vol=ume".into();
    assert!(qr_payload(&in_constraint).is_none());
}

#[test]
fn a_qr_payload_with_no_constraints_round_trips() {
    let keys = generate_release_keypair().unwrap();
    let cert = issue_release_certificate(
        &keys.private_pkcs8,
        "c",
        "p",
        "a".repeat(64),
        STEP,
        approver(),
        vec![],
        1,
    )
    .unwrap();
    let scanned = parse_qr_payload(&qr_payload(&cert).unwrap()).unwrap();
    assert!(scanned.constraints.is_empty());
    assert_eq!(
        verify_release_certificate(&keys.public_hex, &scanned, STEP),
        ReleaseVerdict::Authentic
    );
}

#[test]
fn a_truncated_or_malformed_qr_payload_parses_to_nothing() {
    let keys = generate_release_keypair().unwrap();
    let cert = issue(&keys.private_pkcs8, STEP);
    let payload = qr_payload(&cert).unwrap();

    // Dropping any line must fail: a partially-read authorization is not one.
    let lines: Vec<&str> = payload.split('\n').collect();
    for drop in 0..lines.len() {
        let mut kept = lines.clone();
        kept.remove(drop);
        assert!(
            parse_qr_payload(&kept.join("\n")).is_none(),
            "a payload missing line {drop} must not parse"
        );
    }
    assert!(parse_qr_payload("").is_none());
    assert!(parse_qr_payload("garbage").is_none());
}

/// A scanned payload whose signature line was altered must fail verification rather
/// than fail to parse — the operator needs "not authentic", not "unreadable".
#[test]
fn an_altered_signature_in_a_scanned_payload_fails_verification() {
    let keys = generate_release_keypair().unwrap();
    let cert = issue(&keys.private_pkcs8, STEP);
    let mut scanned = parse_qr_payload(&qr_payload(&cert).unwrap()).unwrap();
    scanned.signature = "0".repeat(128);
    assert_eq!(
        verify_release_certificate(&keys.public_hex, &scanned, STEP),
        ReleaseVerdict::SignatureInvalid
    );
}

#[test]
fn the_qr_payload_stays_small_enough_for_a_real_qr_code() {
    let keys = generate_release_keypair().unwrap();
    let cert = issue(&keys.private_pkcs8, STEP);
    let payload = qr_payload(&cert).unwrap();
    // A version-40 QR holds ~4296 alphanumeric characters. Staying well under that
    // keeps the printed code scannable on a workshop bench rather than theoretically
    // encodable.
    assert!(
        payload.len() < 1_000,
        "payload is {} bytes; keep it comfortably scannable",
        payload.len()
    );
}

#[test]
fn a_certificate_survives_json_round_trip() {
    let keys = generate_release_keypair().unwrap();
    let cert = issue(&keys.private_pkcs8, STEP);
    let restored: ReleaseCertificate =
        serde_json::from_str(&serde_json::to_string(&cert).unwrap()).unwrap();
    assert_eq!(restored, cert);
    assert_eq!(
        verify_release_certificate(&keys.public_hex, &restored, STEP),
        ReleaseVerdict::Authentic
    );
}

#[test]
fn two_keypairs_are_never_the_same() {
    let a = generate_release_keypair().unwrap();
    let b = generate_release_keypair().unwrap();
    assert_ne!(a.public_hex, b.public_hex);
    assert_eq!(a.public_hex.len(), 64, "32 bytes of lower hex");
}
