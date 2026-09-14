//! Signed manufacturing release certificates (N1).
//!
//! # The problem
//!
//! A CNC operator receives a STEP file. Nothing in that file says who approved it,
//! what was checked before approval, or whether the bytes in front of them are the
//! bytes an engineer signed off. G-code and STEP are plain text; anyone can edit
//! either. No CAM ecosystem performs cryptographic geometry-to-machine
//! authorization.
//!
//! # Why Ed25519 and not HMAC
//!
//! The audit chain and the academic attestation both use HMAC, which is right for
//! them: the verifier is the institution, and the institution holds the key.
//!
//! A shop-floor verifier is different. It sits on a workshop bench or a Raspberry Pi
//! that may be shared, borrowed, or stolen. With HMAC, every verifier device would
//! need the signing key — and anyone holding a verifier could forge a certificate
//! for any part. That inverts the guarantee.
//!
//! So release certificates are **asymmetrically signed**. The engineering
//! workstation holds the private key; a verifier holds only the public key and can
//! check authenticity while being structurally incapable of producing a valid
//! certificate. A stolen verifier reveals nothing.
//!
//! # What the certificate binds
//!
//! The SHA-256 of the exact STEP bytes, the model definition fingerprint they came
//! from, the project, the human who approved it and in what role, and the constraint
//! verdicts that were true at approval time. An operator can therefore answer three
//! questions offline: is this the approved part, who approved it, and what was
//! checked.

use ring::signature::{self, Ed25519KeyPair, KeyPair, UnparsedPublicKey};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

pub const RELEASE_CERTIFICATE_VERSION: u32 = 1;

/// Errors from certificate issuance. Verification does not use this type: a failed
/// verification is a *verdict*, not an error, because "this part is not authentic"
/// is a successful answer to the operator's question.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ReleaseKeyError {
    /// The OS random source was unavailable, so no keypair could be minted.
    Entropy,
    /// The supplied key material is not a usable Ed25519 private key.
    InvalidPrivateKey,
    /// The supplied public key is not 32 bytes.
    InvalidPublicKey,
}

impl std::fmt::Display for ReleaseKeyError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            ReleaseKeyError::Entropy => {
                write!(f, "the operating system random source was unavailable")
            }
            ReleaseKeyError::InvalidPrivateKey => {
                write!(
                    f,
                    "the release signing key is not a valid Ed25519 private key"
                )
            }
            ReleaseKeyError::InvalidPublicKey => write!(
                f,
                "an Ed25519 public key must be exactly 32 bytes of lower-hex"
            ),
        }
    }
}

/// Who approved the release, and under what authority. Recorded verbatim from the
/// decision layer — this module does not decide who may approve.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Approver {
    pub user_id: String,
    pub role: String,
}

/// One constraint and its verdict at approval time.
///
/// The verdict is a string rather than an enum so a certificate can carry a
/// verdict vocabulary this build predates without becoming unreadable — a verifier
/// must be able to display an unfamiliar verdict rather than reject the whole
/// certificate.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ConstraintVerdict {
    pub quantity: String,
    pub verdict: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub value: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub unit: Option<String>,
}

/// An offline-verifiable statement that a specific STEP file was approved for
/// manufacture.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ReleaseCertificate {
    pub version: u32,
    pub certificate_id: String,
    pub project_id: String,
    /// Definition fingerprint of the model the part came from.
    pub model_fingerprint: String,
    /// SHA-256 of the exact STEP bytes this certificate authorizes.
    pub step_sha256: String,
    pub step_bytes: usize,
    pub approver: Approver,
    pub constraints: Vec<ConstraintVerdict>,
    /// Unix seconds, caller-supplied so issuance is deterministic and verification
    /// never depends on hidden clock state.
    pub issued_at: u64,
    /// Lower-hex Ed25519 public key of the signer.
    ///
    /// This is a CONVENIENCE for display and diagnostics — it is NOT what a verifier
    /// trusts. A verifier compares it against its own installed key and rejects a
    /// mismatch, because otherwise an attacker signs with their own keypair, embeds
    /// their own public key, and the certificate verifies against itself.
    pub public_key: String,
    /// Lower-hex Ed25519 signature over [`ReleaseCertificate::signing_payload`].
    pub signature: String,
}

fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

fn from_hex(value: &str) -> Option<Vec<u8>> {
    if !value.len().is_multiple_of(2) || !value.bytes().all(|b| b.is_ascii_hexdigit()) {
        return None;
    }
    (0..value.len())
        .step_by(2)
        .map(|i| u8::from_str_radix(&value[i..i + 2], 16).ok())
        .collect()
}

/// SHA-256 of STEP bytes, lower-hex. The operator's verifier recomputes this from
/// the file on disk; it is the link between the certificate and the actual geometry.
pub fn step_digest(step_bytes: &[u8]) -> String {
    format!("{:x}", Sha256::digest(step_bytes))
}

impl ReleaseCertificate {
    /// The exact bytes the signature covers.
    ///
    /// Fields are length-prefixed, for the same reason the approval token's payload
    /// is: without it, moving a character from one field to the next would produce
    /// the same payload and a signature for one certificate would validate another.
    /// Constraints are included in authored order — reordering them is a different
    /// statement about what was checked.
    pub fn signing_payload(&self) -> Vec<u8> {
        let mut out = Vec::with_capacity(512);
        out.extend_from_slice(b"zylforge.release.v1\0");
        let field = |bytes: &[u8], out: &mut Vec<u8>| {
            out.extend_from_slice(&(bytes.len() as u32).to_be_bytes());
            out.extend_from_slice(bytes);
        };
        out.extend_from_slice(&self.version.to_be_bytes());
        field(self.certificate_id.as_bytes(), &mut out);
        field(self.project_id.as_bytes(), &mut out);
        field(self.model_fingerprint.as_bytes(), &mut out);
        field(self.step_sha256.as_bytes(), &mut out);
        out.extend_from_slice(&(self.step_bytes as u64).to_be_bytes());
        field(self.approver.user_id.as_bytes(), &mut out);
        field(self.approver.role.as_bytes(), &mut out);
        out.extend_from_slice(&(self.constraints.len() as u32).to_be_bytes());
        for c in &self.constraints {
            field(c.quantity.as_bytes(), &mut out);
            field(c.verdict.as_bytes(), &mut out);
            // An absent value and a present 0.0 are different claims, so the
            // presence flag is signed too.
            match c.value {
                Some(v) => {
                    out.push(1);
                    out.extend_from_slice(&v.to_bits().to_be_bytes());
                }
                None => out.push(0),
            }
            field(c.unit.as_deref().unwrap_or("").as_bytes(), &mut out);
        }
        out.extend_from_slice(&self.issued_at.to_be_bytes());
        out
    }
}

/// A freshly minted Ed25519 keypair for release signing.
///
/// `private_pkcs8` belongs on the engineering workstation, in the OS credential
/// vault. `public_hex` is what ships to every verifier — it can be printed, emailed,
/// or painted on a wall without weakening anything.
pub struct ReleaseKeypair {
    pub private_pkcs8: Vec<u8>,
    pub public_hex: String,
}

/// Mint a release signing keypair.
pub fn generate_release_keypair() -> Result<ReleaseKeypair, ReleaseKeyError> {
    let rng = ring::rand::SystemRandom::new();
    let pkcs8 = Ed25519KeyPair::generate_pkcs8(&rng).map_err(|_| ReleaseKeyError::Entropy)?;
    let pair = Ed25519KeyPair::from_pkcs8(pkcs8.as_ref())
        .map_err(|_| ReleaseKeyError::InvalidPrivateKey)?;
    Ok(ReleaseKeypair {
        private_pkcs8: pkcs8.as_ref().to_vec(),
        public_hex: hex(pair.public_key().as_ref()),
    })
}

/// Derive the public half of a stored private key.
///
/// Callers persist only the private key, so the pair can never be stored
/// inconsistently — there is one secret and the public half is always computed from
/// it rather than trusted alongside it.
pub fn public_key_of(private_pkcs8: &[u8]) -> Result<String, ReleaseKeyError> {
    let pair = Ed25519KeyPair::from_pkcs8(private_pkcs8)
        .map_err(|_| ReleaseKeyError::InvalidPrivateKey)?;
    Ok(hex(pair.public_key().as_ref()))
}

/// Issue a signed release certificate for `step_bytes`.
///
/// The digest is computed here from the bytes rather than accepted from a caller, so
/// a certificate cannot claim a digest the geometry does not have.
#[allow(clippy::too_many_arguments)]
pub fn issue_release_certificate(
    private_pkcs8: &[u8],
    certificate_id: impl Into<String>,
    project_id: impl Into<String>,
    model_fingerprint: impl Into<String>,
    step_bytes: &[u8],
    approver: Approver,
    constraints: Vec<ConstraintVerdict>,
    issued_at: u64,
) -> Result<ReleaseCertificate, ReleaseKeyError> {
    let pair = Ed25519KeyPair::from_pkcs8(private_pkcs8)
        .map_err(|_| ReleaseKeyError::InvalidPrivateKey)?;
    let mut certificate = ReleaseCertificate {
        version: RELEASE_CERTIFICATE_VERSION,
        certificate_id: certificate_id.into(),
        project_id: project_id.into(),
        model_fingerprint: model_fingerprint.into(),
        step_sha256: step_digest(step_bytes),
        step_bytes: step_bytes.len(),
        approver,
        constraints,
        issued_at,
        public_key: hex(pair.public_key().as_ref()),
        signature: String::new(),
    };
    certificate.signature = hex(pair.sign(&certificate.signing_payload()).as_ref());
    Ok(certificate)
}

/// What the operator's verifier concluded.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ReleaseVerdict {
    /// These bytes are the approved part, signed by the trusted key.
    Authentic,
    /// The certificate was signed by a key this verifier does not trust. Checked
    /// before the signature, so a self-signed forgery cannot pass by carrying its
    /// own public key.
    UntrustedSigner,
    /// The signature does not verify — the certificate was altered.
    SignatureInvalid,
    /// The signature is good, but the file on disk is not the file that was signed.
    StepFileMismatch,
    /// A certificate format this verifier does not understand. Refuse rather than
    /// guess: a partially-understood authorization is not an authorization.
    UnsupportedVersion,
    /// The certificate is structurally malformed.
    Malformed,
}

impl ReleaseVerdict {
    /// The single question an operator is asking. Only one verdict answers yes.
    pub fn may_manufacture(&self) -> bool {
        matches!(self, ReleaseVerdict::Authentic)
    }

    /// A line an operator can act on, in plain language.
    pub fn operator_message(&self) -> &'static str {
        match self {
            ReleaseVerdict::Authentic => {
                "APPROVED — this file matches the signed release. Safe to machine."
            }
            ReleaseVerdict::UntrustedSigner => {
                "DO NOT MACHINE — signed by an unrecognised key. This did not come from your engineering team."
            }
            ReleaseVerdict::SignatureInvalid => {
                "DO NOT MACHINE — the certificate has been altered."
            }
            ReleaseVerdict::StepFileMismatch => {
                "DO NOT MACHINE — the certificate is genuine but this file is not the approved part."
            }
            ReleaseVerdict::UnsupportedVersion => {
                "CANNOT VERIFY — this certificate needs a newer verifier. Do not machine on trust."
            }
            ReleaseVerdict::Malformed => {
                "CANNOT VERIFY — the certificate is unreadable. Do not machine on trust."
            }
        }
    }
}

/// Verify a release certificate against the STEP file the operator holds.
///
/// `trusted_public_key_hex` is the verifier's OWN installed key, not the one inside
/// the certificate. That distinction is the entire security model: the embedded key
/// is compared to the trusted key first, so a certificate signed with an attacker's
/// keypair is rejected as `UntrustedSigner` before its signature is ever checked.
///
/// Needs no network, no clock, and no secret.
pub fn verify_release_certificate(
    trusted_public_key_hex: &str,
    certificate: &ReleaseCertificate,
    step_bytes: &[u8],
) -> ReleaseVerdict {
    if certificate.version != RELEASE_CERTIFICATE_VERSION {
        return ReleaseVerdict::UnsupportedVersion;
    }
    let Some(trusted) = from_hex(trusted_public_key_hex.trim()) else {
        return ReleaseVerdict::Malformed;
    };
    if trusted.len() != 32 {
        return ReleaseVerdict::Malformed;
    }
    let Some(embedded) = from_hex(&certificate.public_key) else {
        return ReleaseVerdict::Malformed;
    };
    // Trust decision first, and independent of the signature.
    if embedded != trusted {
        return ReleaseVerdict::UntrustedSigner;
    }
    let Some(signature) = from_hex(&certificate.signature) else {
        return ReleaseVerdict::Malformed;
    };

    let key = UnparsedPublicKey::new(&signature::ED25519, trusted.as_slice());
    if key
        .verify(&certificate.signing_payload(), &signature)
        .is_err()
    {
        return ReleaseVerdict::SignatureInvalid;
    }
    // The signature is authentic, so the certificate's claims are the engineer's.
    // Now check whether the file in front of the operator is the file it describes.
    if certificate.step_bytes != step_bytes.len()
        || certificate.step_sha256 != step_digest(step_bytes)
    {
        return ReleaseVerdict::StepFileMismatch;
    }
    ReleaseVerdict::Authentic
}

/// The exact text to encode into a QR code.
///
/// Line-oriented rather than JSON so a verifier can parse it without a JSON library,
/// which matters on the small hardware this is meant to run on.
///
/// The encoding is **lossless**, and it has to be: the signature covers each
/// constraint's measured value bit-for-bit and covers whether a value is present at
/// all, so an encoding that dropped `value`/`unit` would produce a payload that fails
/// verification for every certificate carrying a measurement. An earlier version did
/// exactly that; `a_qr_payload_carrying_measured_values_round_trips` now pins it.
/// Values are therefore encoded as raw IEEE-754 bits, not as decimal text, because
/// decimal formatting is not guaranteed to round-trip.
///
/// Returns `None` if any text field contains the `=` separator or a newline, since
/// such a payload could not be parsed unambiguously. Refusing to emit is better than
/// emitting something that silently mis-parses at a machine.
pub fn qr_payload(certificate: &ReleaseCertificate) -> Option<String> {
    let safe = |value: &str| -> bool { !value.contains('=') && !value.contains('\n') };
    if !safe(&certificate.certificate_id)
        || !safe(&certificate.project_id)
        || !safe(&certificate.approver.user_id)
        || !safe(&certificate.approver.role)
    {
        return None;
    }

    let mut lines = vec![
        format!("ZFREL{}", certificate.version),
        certificate.certificate_id.clone(),
        certificate.project_id.clone(),
        certificate.model_fingerprint.clone(),
        certificate.step_sha256.clone(),
        certificate.step_bytes.to_string(),
        format!(
            "{}={}",
            certificate.approver.user_id, certificate.approver.role
        ),
        certificate.constraints.len().to_string(),
    ];
    for c in &certificate.constraints {
        let unit = c.unit.as_deref().unwrap_or("");
        if !safe(&c.quantity) || !safe(&c.verdict) || !safe(unit) {
            return None;
        }
        // Bits, not decimal: the signature covers `to_bits()`, so only a bit-exact
        // round trip verifies. An empty value field means "not measured", which is a
        // different signed claim from "measured zero".
        let value = match c.value {
            Some(v) => format!("{:016x}", v.to_bits()),
            None => String::new(),
        };
        lines.push(format!("{}={}={}={}", c.quantity, c.verdict, value, unit));
    }
    lines.push(certificate.issued_at.to_string());
    lines.push(certificate.public_key.clone());
    lines.push(certificate.signature.clone());
    Some(lines.join("\n"))
}

/// Parse a QR payload back into a certificate.
///
/// Returns `None` for anything it does not fully understand — a partially parsed
/// authorization is not an authorization.
pub fn parse_qr_payload(payload: &str) -> Option<ReleaseCertificate> {
    let lines: Vec<&str> = payload.trim().split('\n').map(str::trim).collect();
    // 8 header lines + n constraints + 3 trailer lines.
    if lines.len() < 11 {
        return None;
    }
    let version: u32 = lines[0].strip_prefix("ZFREL")?.parse().ok()?;
    let (user_id, role) = lines[6].split_once('=')?;
    let count: usize = lines[7].parse().ok()?;
    if lines.len() != 8 + count + 3 {
        return None;
    }

    let mut constraints = Vec::with_capacity(count);
    for line in &lines[8..8 + count] {
        let mut parts = line.split('=');
        let quantity = parts.next()?.to_string();
        let verdict = parts.next()?.to_string();
        let value_field = parts.next()?;
        let unit_field = parts.next()?;
        if parts.next().is_some() {
            return None;
        }
        let value = if value_field.is_empty() {
            None
        } else {
            Some(f64::from_bits(u64::from_str_radix(value_field, 16).ok()?))
        };
        constraints.push(ConstraintVerdict {
            quantity,
            verdict,
            value,
            unit: if unit_field.is_empty() {
                None
            } else {
                Some(unit_field.to_string())
            },
        });
    }

    let tail = 8 + count;
    Some(ReleaseCertificate {
        version,
        certificate_id: lines[1].to_string(),
        project_id: lines[2].to_string(),
        model_fingerprint: lines[3].to_string(),
        step_sha256: lines[4].to_string(),
        step_bytes: lines[5].parse().ok()?,
        approver: Approver {
            user_id: user_id.to_string(),
            role: role.to_string(),
        },
        constraints,
        issued_at: lines[tail].parse().ok()?,
        public_key: lines[tail + 1].to_string(),
        signature: lines[tail + 2].to_string(),
    })
}

#[cfg(test)]
#[path = "release_tests.rs"]
mod tests;
