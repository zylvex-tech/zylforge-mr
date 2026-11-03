//! AI error taxonomy.
//!
//! Engineering Truth Protocol: when the AI path cannot produce a *genuine*
//! model/template result, it returns one of these typed errors — it NEVER
//! falls back to a canned "answer". Each code is stable and machine-readable so
//! the UI can distinguish "no provider configured" from "provider timed out"
//! from "provider returned garbage".

use std::fmt;

/// Stable, machine-readable AI failure codes surfaced all the way to the UI.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AiErrorCode {
    /// No provider is registered/configured that can serve the request.
    NotConfigured,
    /// A provider exists but is not available right now (offline, unreachable,
    /// not installed, or missing credentials).
    ProviderUnavailable,
    /// The provider responded, but the response failed schema validation.
    InvalidResponse,
    /// The provider did not respond within its configured timeout.
    Timeout,
    /// Transport-level failure (connection refused, TLS, DNS, socket).
    Transport,
    /// Authentication was rejected by the provider (bad/expired key).
    Auth,
    /// The request itself was malformed before any provider ran.
    BadRequest,
    /// The provider returned 404 — the model id or endpoint path does not exist.
    ModelOrEndpointNotFound,
    /// The provider returned 429 — rate limited (transient, retryable later).
    RateLimited,
}

impl AiErrorCode {
    /// The stable string surfaced to the frontend and logs.
    pub const fn as_str(self) -> &'static str {
        match self {
            AiErrorCode::NotConfigured => "AI_NOT_CONFIGURED",
            AiErrorCode::ProviderUnavailable => "AI_PROVIDER_UNAVAILABLE",
            AiErrorCode::InvalidResponse => "AI_INVALID_RESPONSE",
            AiErrorCode::Timeout => "AI_TIMEOUT",
            AiErrorCode::Transport => "AI_TRANSPORT_ERROR",
            AiErrorCode::Auth => "AI_AUTH_REJECTED",
            AiErrorCode::BadRequest => "AI_BAD_REQUEST",
            AiErrorCode::ModelOrEndpointNotFound => "AI_MODEL_NOT_FOUND",
            AiErrorCode::RateLimited => "AI_RATE_LIMITED",
        }
    }

    /// Whether it is reasonable to try the next provider in the failover chain.
    /// A malformed *request*, a rejected *key*, or a missing model/endpoint will
    /// not be fixed by retrying elsewhere in the same way a transient
    /// network/timeout/rate-limit might be. `BadRequest` and
    /// `ModelOrEndpointNotFound` are non-recoverable by failover.
    pub const fn is_failover_candidate(self) -> bool {
        !matches!(
            self,
            AiErrorCode::BadRequest | AiErrorCode::ModelOrEndpointNotFound
        )
    }
}

/// A typed AI error carrying a stable code, a human message, and (optionally)
/// the provider that produced it. Never contains secrets.
#[derive(Debug, Clone)]
pub struct AiError {
    pub code: AiErrorCode,
    pub message: String,
    pub provider_id: Option<String>,
}

impl AiError {
    pub fn new(code: AiErrorCode, message: impl Into<String>) -> Self {
        Self {
            code,
            message: message.into(),
            provider_id: None,
        }
    }

    /// Attach the id of the provider this error came from (for logs/traces).
    pub fn from_provider(mut self, provider_id: impl Into<String>) -> Self {
        self.provider_id = Some(provider_id.into());
        self
    }

    pub fn not_configured(message: impl Into<String>) -> Self {
        Self::new(AiErrorCode::NotConfigured, message)
    }
    pub fn unavailable(message: impl Into<String>) -> Self {
        Self::new(AiErrorCode::ProviderUnavailable, message)
    }
    pub fn invalid_response(message: impl Into<String>) -> Self {
        Self::new(AiErrorCode::InvalidResponse, message)
    }
    pub fn timeout(message: impl Into<String>) -> Self {
        Self::new(AiErrorCode::Timeout, message)
    }
    pub fn transport(message: impl Into<String>) -> Self {
        Self::new(AiErrorCode::Transport, message)
    }
    pub fn auth(message: impl Into<String>) -> Self {
        Self::new(AiErrorCode::Auth, message)
    }
    pub fn bad_request(message: impl Into<String>) -> Self {
        Self::new(AiErrorCode::BadRequest, message)
    }
    pub fn not_found(message: impl Into<String>) -> Self {
        Self::new(AiErrorCode::ModelOrEndpointNotFound, message)
    }
    pub fn rate_limited(message: impl Into<String>) -> Self {
        Self::new(AiErrorCode::RateLimited, message)
    }

    pub const fn code_str(&self) -> &'static str {
        self.code.as_str()
    }
}

impl fmt::Display for AiError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        // Code first so the frontend can pattern-match on a stable prefix.
        write!(f, "{}: {}", self.code.as_str(), self.message)
    }
}

impl std::error::Error for AiError {}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn codes_map_to_stable_strings() {
        assert_eq!(AiErrorCode::NotConfigured.as_str(), "AI_NOT_CONFIGURED");
        assert_eq!(
            AiErrorCode::ProviderUnavailable.as_str(),
            "AI_PROVIDER_UNAVAILABLE"
        );
        assert_eq!(AiErrorCode::InvalidResponse.as_str(), "AI_INVALID_RESPONSE");
        assert_eq!(AiErrorCode::Timeout.as_str(), "AI_TIMEOUT");
        assert_eq!(AiErrorCode::Transport.as_str(), "AI_TRANSPORT_ERROR");
        assert_eq!(AiErrorCode::Auth.as_str(), "AI_AUTH_REJECTED");
        assert_eq!(AiErrorCode::BadRequest.as_str(), "AI_BAD_REQUEST");
        assert_eq!(
            AiErrorCode::ModelOrEndpointNotFound.as_str(),
            "AI_MODEL_NOT_FOUND"
        );
        assert_eq!(AiErrorCode::RateLimited.as_str(), "AI_RATE_LIMITED");
    }

    #[test]
    fn display_is_code_prefixed() {
        let err = AiError::timeout("provider did not answer in 30s").from_provider("openai");
        assert!(format!("{err}").starts_with("AI_TIMEOUT: "));
        assert_eq!(err.provider_id.as_deref(), Some("openai"));
    }

    #[test]
    fn bad_request_is_not_a_failover_candidate() {
        assert!(!AiErrorCode::BadRequest.is_failover_candidate());
        assert!(!AiErrorCode::ModelOrEndpointNotFound.is_failover_candidate());
        assert!(AiErrorCode::Timeout.is_failover_candidate());
        assert!(AiErrorCode::ProviderUnavailable.is_failover_candidate());
        assert!(AiErrorCode::RateLimited.is_failover_candidate());
    }
}
