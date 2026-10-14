//! Authenticated approval capabilities for deterministic geometry operations.
//!
//! Tokens are HMAC-SHA256 authenticated with a native-process secret. The
//! renderer may hold and return a token, but cannot alter the plan identity,
//! source-intent hash, geometry-parameter hash, or validity window without
//! invalidating the signature.

use hmac::{Hmac, Mac};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::fmt;
use std::time::{SystemTime, UNIX_EPOCH};

use crate::{KernelError, KernelResult};

type HmacSha256 = Hmac<Sha256>;

pub const DEFAULT_APPROVAL_TTL_SECONDS: u64 = 15 * 60;
pub const MAX_APPROVAL_TTL_SECONDS: u64 = 24 * 60 * 60;
const APPROVAL_TOKEN_VERSION: u8 = 1;

#[derive(Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ApprovalToken {
    pub plan_id: String,
    pub source_intent_hash: String,
    pub geometry_params_hash: String,
    pub timestamp: u64,
    pub expiration: u64,
    pub signature: String,
}

impl fmt::Debug for ApprovalToken {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("ApprovalToken")
            .field("plan_id", &self.plan_id)
            .field("source_intent_hash", &self.source_intent_hash)
            .field("geometry_params_hash", &self.geometry_params_hash)
            .field("timestamp", &self.timestamp)
            .field("expiration", &self.expiration)
            .field("signature", &"[redacted]")
            .finish()
    }
}

/// Native-only authority for geometry approval capabilities.
///
/// The key is generated per process and is intentionally never serialised,
/// accepted from the renderer, or included in a debug representation. A
/// restart therefore invalidates every token issued by the previous process.
pub struct ApprovalAuthority {
    key: [u8; 32],
}

impl fmt::Debug for ApprovalAuthority {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("ApprovalAuthority")
            .field("key", &"[redacted]")
            .finish()
    }
}

impl ApprovalAuthority {
    /// Generate a fresh process-local signing key from 32 raw CSPRNG bytes.
    ///
    /// This previously concatenated two UUID v4 values. That yields only 244 bits
    /// of entropy in a 256-bit key, because UUID v4 fixes 4 version bits and 2
    /// variant bits at publicly known positions — twelve known bits across the
    /// pair. Not exploitable against HMAC-SHA256, but there is no reason to ship a
    /// signing key with structure in it when the platform CSPRNG is right here.
    ///
    /// `getrandom` reads the OS entropy source directly and cannot fail on any
    /// supported desktop platform; if it ever did, continuing with a partially
    /// initialised key would be worse than refusing, so this panics rather than
    /// silently degrading the gate.
    pub fn generate() -> Self {
        let mut key = [0_u8; 32];
        getrandom::fill(&mut key)
            .expect("the operating system CSPRNG must be available to mint an approval key");
        Self { key }
    }

    /// Issue a token for hashes computed by the kernel planner.
    pub(crate) fn issue(
        &self,
        plan_id: impl Into<String>,
        source_intent_hash: impl Into<String>,
        geometry_params_hash: impl Into<String>,
    ) -> KernelResult<ApprovalToken> {
        ApprovalToken::issue(&self.key, plan_id, source_intent_hash, geometry_params_hash)
    }

    /// Verify the token and bind every signed claim to the expected plan
    /// identity and kernel-recomputed hashes.
    pub fn verify_for(
        &self,
        token: &ApprovalToken,
        plan_id: &str,
        source_intent_hash: &str,
        geometry_params_hash: &str,
    ) -> KernelResult<()> {
        token.verify(&self.key)?;
        if token.plan_id != plan_id {
            return Err(unauthorized(
                "approval token plan_id does not match the operation",
            ));
        }
        if token.source_intent_hash != source_intent_hash {
            return Err(unauthorized(
                "approval token source_intent_hash does not match the request",
            ));
        }
        if token.geometry_params_hash != geometry_params_hash {
            return Err(unauthorized(
                "approval token geometry_params_hash does not match the operation",
            ));
        }
        Ok(())
    }

    #[cfg(test)]
    pub(crate) fn from_key(key: [u8; 32]) -> Self {
        Self { key }
    }
}

impl ApprovalToken {
    pub fn issue(
        secret: &[u8],
        plan_id: impl Into<String>,
        source_intent_hash: impl Into<String>,
        geometry_params_hash: impl Into<String>,
    ) -> KernelResult<Self> {
        Self::issue_at(
            secret,
            plan_id,
            source_intent_hash,
            geometry_params_hash,
            unix_timestamp()?,
            DEFAULT_APPROVAL_TTL_SECONDS,
        )
    }

    pub fn verify(&self, secret: &[u8]) -> KernelResult<()> {
        self.verify_at(secret, unix_timestamp()?)
    }

    pub(crate) fn issue_at(
        secret: &[u8],
        plan_id: impl Into<String>,
        source_intent_hash: impl Into<String>,
        geometry_params_hash: impl Into<String>,
        timestamp: u64,
        ttl_seconds: u64,
    ) -> KernelResult<Self> {
        validate_secret(secret)?;
        if ttl_seconds == 0 || ttl_seconds > MAX_APPROVAL_TTL_SECONDS {
            return Err(unauthorized(format!(
                "approval token lifetime must be between 1 and {MAX_APPROVAL_TTL_SECONDS} seconds"
            )));
        }

        let expiration = timestamp
            .checked_add(ttl_seconds)
            .ok_or_else(|| unauthorized("approval token expiration overflowed"))?;
        let mut token = Self {
            plan_id: plan_id.into(),
            source_intent_hash: source_intent_hash.into(),
            geometry_params_hash: geometry_params_hash.into(),
            timestamp,
            expiration,
            signature: String::new(),
        };
        token.validate_claims()?;
        token.signature = sign(secret, &token)?;
        Ok(token)
    }

    pub(crate) fn verify_at(&self, secret: &[u8], now: u64) -> KernelResult<()> {
        validate_secret(secret)?;
        self.validate_claims()?;
        if self.timestamp > now {
            return Err(unauthorized("approval token is not valid yet"));
        }
        if now >= self.expiration {
            return Err(unauthorized("approval token has expired"));
        }

        let signature = decode_hex_32(&self.signature)
            .ok_or_else(|| unauthorized("approval token signature is malformed"))?;
        let mut mac = HmacSha256::new_from_slice(secret)
            .map_err(|_| unauthorized("approval token signing key is invalid"))?;
        mac.update(&self.canonical_payload());
        mac.verify_slice(&signature)
            .map_err(|_| unauthorized("approval token signature is invalid"))
    }

    fn validate_claims(&self) -> KernelResult<()> {
        if self.plan_id.is_empty() || self.plan_id.len() > 128 {
            return Err(unauthorized("approval token plan_id is invalid"));
        }
        if !is_sha256_hex(&self.source_intent_hash) {
            return Err(unauthorized("approval token source_intent_hash is invalid"));
        }
        if !is_sha256_hex(&self.geometry_params_hash) {
            return Err(unauthorized(
                "approval token geometry_params_hash is invalid",
            ));
        }
        if self.expiration <= self.timestamp {
            return Err(unauthorized("approval token validity window is invalid"));
        }
        if self.expiration - self.timestamp > MAX_APPROVAL_TTL_SECONDS {
            return Err(unauthorized("approval token validity window is too long"));
        }
        Ok(())
    }

    fn canonical_payload(&self) -> Vec<u8> {
        let mut payload = Vec::with_capacity(320);
        payload.push(APPROVAL_TOKEN_VERSION);
        append_field(&mut payload, self.plan_id.as_bytes());
        append_field(&mut payload, self.source_intent_hash.as_bytes());
        append_field(&mut payload, self.geometry_params_hash.as_bytes());
        payload.extend_from_slice(&self.timestamp.to_be_bytes());
        payload.extend_from_slice(&self.expiration.to_be_bytes());
        payload
    }
}

pub fn sha256_hex(bytes: &[u8]) -> String {
    hex_lower(&Sha256::digest(bytes))
}

fn sign(secret: &[u8], token: &ApprovalToken) -> KernelResult<String> {
    let mut mac = HmacSha256::new_from_slice(secret)
        .map_err(|_| unauthorized("approval token signing key is invalid"))?;
    mac.update(&token.canonical_payload());
    Ok(hex_lower(&mac.finalize().into_bytes()))
}

fn validate_secret(secret: &[u8]) -> KernelResult<()> {
    if secret.len() < 32 {
        return Err(unauthorized(
            "approval token signing key must contain at least 32 bytes",
        ));
    }
    Ok(())
}

fn append_field(payload: &mut Vec<u8>, field: &[u8]) {
    payload.extend_from_slice(&(field.len() as u32).to_be_bytes());
    payload.extend_from_slice(field);
}

fn unix_timestamp() -> KernelResult<u64> {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_secs())
        .map_err(|_| unauthorized("system clock precedes the Unix epoch"))
}

fn is_sha256_hex(value: &str) -> bool {
    value.len() == 64 && value.bytes().all(|byte| byte.is_ascii_hexdigit())
}

// chunks_exact_to_as_chunks is a newer-toolchain lint (rust 1.99 clippy);
// keeping chunks_exact(2) keeps this hex decoder compilable on the oldest
// supported toolchain. The unknown_lints allow covers older clippys that do
// not know the name.
#[allow(unknown_lints)]
#[allow(clippy::chunks_exact_to_as_chunks)]
fn decode_hex_32(value: &str) -> Option<[u8; 32]> {
    if value.len() != 64 {
        return None;
    }
    let mut bytes = [0_u8; 32];
    for (index, pair) in value.as_bytes().chunks_exact(2).enumerate() {
        bytes[index] = (hex_nibble(pair[0])? << 4) | hex_nibble(pair[1])?;
    }
    Some(bytes)
}

fn hex_nibble(value: u8) -> Option<u8> {
    match value {
        b'0'..=b'9' => Some(value - b'0'),
        b'a'..=b'f' => Some(value - b'a' + 10),
        b'A'..=b'F' => Some(value - b'A' + 10),
        _ => None,
    }
}

fn hex_lower(bytes: &[u8]) -> String {
    const HEX: &[u8; 16] = b"0123456789abcdef";
    let mut output = String::with_capacity(bytes.len() * 2);
    for byte in bytes {
        output.push(HEX[(byte >> 4) as usize] as char);
        output.push(HEX[(byte & 0x0f) as usize] as char);
    }
    output
}

fn unauthorized(message: impl Into<String>) -> KernelError {
    KernelError::UnauthorizedExecution(message.into())
}

#[cfg(test)]
mod tests {
    use super::*;

    const SECRET: &[u8; 32] = b"0123456789abcdef0123456789abcdef";
    const SOURCE_HASH: &str = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
    const PARAMS_HASH: &str = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";

    #[test]
    fn issues_and_verifies_an_authenticated_token() {
        let token =
            ApprovalToken::issue_at(SECRET, "plan-123", SOURCE_HASH, PARAMS_HASH, 1_000, 300)
                .unwrap();

        assert_eq!(token.timestamp, 1_000);
        assert_eq!(token.expiration, 1_300);
        assert_eq!(token.signature.len(), 64);
        token.verify_at(SECRET, 1_299).unwrap();
    }

    #[test]
    fn rejects_tampered_claims_and_signatures() {
        let token =
            ApprovalToken::issue_at(SECRET, "plan-123", SOURCE_HASH, PARAMS_HASH, 1_000, 300)
                .unwrap();

        let mut tampered_plan = token.clone();
        tampered_plan.plan_id.push_str("-tampered");
        assert!(matches!(
            tampered_plan.verify_at(SECRET, 1_100),
            Err(KernelError::UnauthorizedExecution(_))
        ));

        let mut tampered_source = token.clone();
        tampered_source.source_intent_hash = "c".repeat(64);
        assert!(matches!(
            tampered_source.verify_at(SECRET, 1_100),
            Err(KernelError::UnauthorizedExecution(_))
        ));

        let mut tampered_geometry = token.clone();
        tampered_geometry.geometry_params_hash = "d".repeat(64);
        assert!(matches!(
            tampered_geometry.verify_at(SECRET, 1_100),
            Err(KernelError::UnauthorizedExecution(_))
        ));

        let mut tampered_timestamp = token.clone();
        tampered_timestamp.timestamp += 1;
        assert!(matches!(
            tampered_timestamp.verify_at(SECRET, 1_100),
            Err(KernelError::UnauthorizedExecution(_))
        ));

        let mut tampered_expiration = token.clone();
        tampered_expiration.expiration += 1;
        assert!(matches!(
            tampered_expiration.verify_at(SECRET, 1_100),
            Err(KernelError::UnauthorizedExecution(_))
        ));

        let mut tampered_signature = token.clone();
        let first = tampered_signature.signature.as_bytes()[0];
        let replacement = if first == b'0' { '1' } else { '0' };
        tampered_signature
            .signature
            .replace_range(0..1, &replacement.to_string());
        assert!(matches!(
            tampered_signature.verify_at(SECRET, 1_100),
            Err(KernelError::UnauthorizedExecution(_))
        ));
    }

    #[test]
    fn rejects_expired_and_future_tokens() {
        let token =
            ApprovalToken::issue_at(SECRET, "plan-123", SOURCE_HASH, PARAMS_HASH, 1_000, 60)
                .unwrap();

        assert!(token.verify_at(SECRET, 999).is_err());
        assert!(token.verify_at(SECRET, 1_060).is_err());
    }

    #[test]
    fn rejects_weak_signing_keys() {
        assert!(ApprovalToken::issue_at(
            b"too-short",
            "plan-123",
            SOURCE_HASH,
            PARAMS_HASH,
            1_000,
            60,
        )
        .is_err());
    }

    #[test]
    fn rejects_excessive_token_lifetimes() {
        assert!(ApprovalToken::issue_at(
            SECRET,
            "plan-123",
            SOURCE_HASH,
            PARAMS_HASH,
            1_000,
            MAX_APPROVAL_TTL_SECONDS + 1,
        )
        .is_err());
    }

    #[test]
    fn authority_binds_token_to_the_expected_plan_and_hashes() {
        let authority = ApprovalAuthority::from_key(*SECRET);
        let token = authority
            .issue("plan-123", SOURCE_HASH, PARAMS_HASH)
            .unwrap();

        authority
            .verify_for(&token, "plan-123", SOURCE_HASH, PARAMS_HASH)
            .unwrap();
        assert!(authority
            .verify_for(&token, "plan-other", SOURCE_HASH, PARAMS_HASH)
            .is_err());
        assert!(authority
            .verify_for(&token, "plan-123", &"c".repeat(64), PARAMS_HASH)
            .is_err());
        assert!(authority
            .verify_for(&token, "plan-123", SOURCE_HASH, &"d".repeat(64))
            .is_err());
    }

    #[test]
    fn authority_key_is_redacted_and_rotating_it_invalidates_tokens() {
        let authority = ApprovalAuthority::from_key(*SECRET);
        let other = ApprovalAuthority::from_key(*b"abcdef0123456789abcdef0123456789");
        let token = authority
            .issue("plan-123", SOURCE_HASH, PARAMS_HASH)
            .unwrap();

        assert!(format!("{authority:?}").contains("[redacted]"));
        assert!(!format!("{authority:?}").contains("0123456789abcdef"));
        assert!(other
            .verify_for(&token, "plan-123", SOURCE_HASH, PARAMS_HASH)
            .is_err());
    }
}
