//! Emit a demonstration release certificate, so the verifier can be exercised by
//! hand and so an integrator can see exactly what issuance looks like.
//!
//! ```text
//! cargo run -p zylforge-verify --example issue_demo_certificate -- <output-dir>
//! ```
//!
//! Writes four files: a public key, a certificate (JSON), the same certificate as a
//! QR payload, and the STEP file it authorizes. It also writes a deliberately
//! tampered copy of the STEP file so the refusal path can be exercised too.
//!
//! The private key is generated in memory and **never written to disk**. This example
//! demonstrates issuance; it is not a key-management tool. On a real workstation the
//! private key lives in the OS credential vault and is reached through
//! `release_issue_certificate`.

use std::path::PathBuf;

use zylforge_kernel::release::{
    generate_release_keypair, issue_release_certificate, qr_payload, Approver, ConstraintVerdict,
};

const DEMO_STEP: &[u8] = b"ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('demonstration bracket'),'2;1');
FILE_NAME('bracket-rev-b','1979-01-01T00:00:00',('ZylForge'),('Zylvex'),'','','');
FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));
ENDSEC;
DATA;
ENDSEC;
END-ISO-10303-21;
";

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let out: PathBuf = std::env::args()
        .nth(1)
        .map(PathBuf::from)
        .ok_or("usage: issue_demo_certificate <output-dir>")?;
    std::fs::create_dir_all(&out)?;

    // Fresh keypair every run. Nothing is read from, or written to, a credential store.
    let keys = generate_release_keypair().map_err(|e| e.to_string())?;

    let certificate = issue_release_certificate(
        &keys.private_pkcs8,
        "cert-demo-0001",
        "proj-demo-bracket",
        // Stand-in for a real model definition fingerprint.
        "a".repeat(64),
        DEMO_STEP,
        Approver {
            user_id: "demo.engineer".into(),
            role: "engineer".into(),
        },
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
        ],
        1_757_000_000,
    )
    .map_err(|e| e.to_string())?;

    // A one-byte edit: same length, different content, so only the digest catches it.
    let mut tampered = DEMO_STEP.to_vec();
    let position = tampered.len() / 2;
    tampered[position] ^= 0x01;

    let write = |name: &str, bytes: &[u8]| -> std::io::Result<PathBuf> {
        let path = out.join(name);
        std::fs::write(&path, bytes)?;
        Ok(path)
    };

    let key_path = write("engineering.pub", keys.public_hex.as_bytes())?;
    let cert_path = write(
        "release-certificate.json",
        serde_json::to_string_pretty(&certificate)?.as_bytes(),
    )?;
    let qr_payload_text = qr_payload(&certificate)
        .ok_or("the certificate contains a field the QR encoding cannot represent")?;
    let qr_path = write("release-certificate.qr.txt", qr_payload_text.as_bytes())?;
    let step_path = write("bracket.step", DEMO_STEP)?;
    let tampered_path = write("bracket-tampered.step", &tampered)?;

    println!("wrote demonstration release material to {}", out.display());
    println!("  public key   {}", key_path.display());
    println!("  certificate  {}", cert_path.display());
    println!("  qr payload   {}", qr_path.display());
    println!("  approved     {}", step_path.display());
    println!("  tampered     {}", tampered_path.display());
    println!();
    println!("Expect exit code 0 for the approved file and 12 for the tampered one.");
    Ok(())
}
