//! Provider abstraction: the trait every AI backend implements, plus the
//! descriptor/capability/availability types the registry and UI reason about.
//!
//! A provider PROPOSES a structured engineering intent. It never validates
//! geometry or engineering facts — that is the kernel's job. Providers return
//! either a [`ProviderResponse`] (raw model/template JSON to be validated and
//! normalized downstream) or a typed [`AiError`].

use serde::{Deserialize, Serialize};

use super::chat::{ChatProviderReply, ChatRequest};
use super::error::AiError;

/// What kind of backend a provider represents.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ProviderKind {
    /// Deterministic offline template — NOT a language model.
    Template,
    /// OpenAI-compatible cloud chat API (OpenAI, DeepSeek, Together, Groq, …).
    // Explicit rename so the serialized wire value matches `label()` exactly
    // ("openai_compatible", not serde's default "open_ai_compatible").
    #[serde(rename = "openai_compatible")]
    OpenAiCompatible,
    /// Anthropic Messages API.
    Anthropic,
    /// Local inference server on this machine (Ollama / llama.cpp HTTP).
    Local,
}

impl ProviderKind {
    pub const fn label(self) -> &'static str {
        match self {
            ProviderKind::Template => "template",
            ProviderKind::OpenAiCompatible => "openai_compatible",
            ProviderKind::Anthropic => "anthropic",
            ProviderKind::Local => "local",
        }
    }

    /// Whether output from this kind is model-derived (vs. a fixed template).
    pub const fn is_model_derived(self) -> bool {
        !matches!(self, ProviderKind::Template)
    }
}

/// Live availability — always determined at runtime, never assumed.
///
/// A cloud provider is never `Verified` merely because a key is present: a key
/// only makes it `ConfiguredUnverified`. It becomes `Verified` after a real
/// probe or a successful call, and `Failed` when the last probe/call failed.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Availability {
    /// A real probe or call succeeded — the provider is known to work now.
    Verified,
    /// A key/model is configured but has not been verified against the provider.
    ConfiguredUnverified,
    /// The last probe/call failed (a real outage or a bad request/model id).
    Failed,
    /// Software/endpoint present but no credentials or model configured.
    NotConfigured,
    /// Configured, but the endpoint/binary could not be reached on probe.
    Unreachable,
    /// A local runtime is not installed on this machine.
    NotInstalled,
    /// Present but explicitly disabled by configuration.
    Disabled,
}

impl Availability {
    pub const fn as_str(self) -> &'static str {
        match self {
            Availability::Verified => "VERIFIED",
            Availability::ConfiguredUnverified => "CONFIGURED_UNVERIFIED",
            Availability::Failed => "FAILED",
            Availability::NotConfigured => "NOT_CONFIGURED",
            Availability::Unreachable => "UNREACHABLE",
            Availability::NotInstalled => "NOT_INSTALLED",
            Availability::Disabled => "DISABLED",
        }
    }

    pub const fn is_ready(self) -> bool {
        matches!(self, Availability::Verified)
    }
}

/// Static declaration of what a provider *can* do. Availability says whether it
/// can do it *right now*.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProviderCapabilities {
    /// Can request/parse a structured (JSON) response.
    pub structured_output: bool,
    /// Can stream tokens (declared for the UI; intent path uses non-streaming).
    pub streaming: bool,
    /// Runs fully offline (no network).
    pub offline: bool,
    /// Requires an API key / credential.
    pub requires_auth: bool,
}

/// Everything the registry and UI need to describe a provider without running
/// it. Contains no secrets — `endpoint` is a base URL, never a key.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProviderDescriptor {
    pub id: String,
    pub name: String,
    pub kind: ProviderKind,
    pub capabilities: ProviderCapabilities,
    pub model: Option<String>,
    pub endpoint: Option<String>,
}

/// The request handed to a provider.
#[derive(Debug, Clone)]
pub struct IntentRequest {
    /// The user's natural-language prompt, verbatim.
    pub prompt: String,
    /// The versioned engineering system prompt the provider must obey.
    pub system_prompt: String,
}

impl IntentRequest {
    pub fn new(prompt: impl Into<String>, system_prompt: impl Into<String>) -> Self {
        Self {
            prompt: prompt.into(),
            system_prompt: system_prompt.into(),
        }
    }
}

/// A provider's answer BEFORE kernel validation and normalization.
///
/// `raw_json` is the model/template JSON describing the intent. The kernel — not
/// the provider — decides provenance, confidence, and validation downstream, so
/// providers never populate those.
#[derive(Debug, Clone)]
pub struct ProviderResponse {
    /// Raw JSON the model/template emitted for the intent fields.
    pub raw_json: String,
    /// The concrete model that produced it, if known.
    pub model: Option<String>,
    /// A genuine, provider-reported confidence in [0,1] — `None` when the
    /// provider does not report one (which is the usual case; chat APIs do not
    /// return calibrated confidence, so we do NOT invent one).
    pub reported_confidence: Option<f64>,
}

/// The contract every AI backend implements.
pub trait AiProvider: Send + Sync {
    /// Static description — cheap, no I/O.
    fn descriptor(&self) -> ProviderDescriptor;

    /// Probe live availability. May perform a cheap localhost/endpoint check
    /// for network providers; must not run a full inference.
    fn availability(&self) -> Availability;

    /// Produce a structured engineering-intent envelope for the prompt.
    ///
    /// MUST return an [`AiError`] on any failure — never a canned success.
    fn infer_intent(&self, request: &IntentRequest) -> Result<ProviderResponse, AiError>;

    /// Perform a free-form chat completion over the provider's real transport.
    ///
    /// The provider returns the raw reply text plus the concrete model that
    /// produced it (if known). Provenance (provider id, template vs model,
    /// timing) is stamped by the runtime in [`crate::ai::chat`]. MUST return an
    /// [`AiError`] on any failure — never a canned success.
    fn chat(&self, request: &ChatRequest) -> Result<ChatProviderReply, AiError>;
}

/// Descriptor + live availability, the shape the UI consumes for its provider
/// status list.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProviderStatus {
    #[serde(flatten)]
    pub descriptor: ProviderDescriptor,
    pub availability: Availability,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn kind_model_derived_is_false_only_for_template() {
        assert!(!ProviderKind::Template.is_model_derived());
        assert!(ProviderKind::OpenAiCompatible.is_model_derived());
        assert!(ProviderKind::Anthropic.is_model_derived());
        assert!(ProviderKind::Local.is_model_derived());
    }

    #[test]
    fn descriptor_serializes_without_secrets() {
        let d = ProviderDescriptor {
            id: "openai".into(),
            name: "OpenAI".into(),
            kind: ProviderKind::OpenAiCompatible,
            capabilities: ProviderCapabilities {
                structured_output: true,
                streaming: true,
                offline: false,
                requires_auth: true,
            },
            model: Some("gpt-4o-mini".into()),
            endpoint: Some("https://api.openai.com/v1".into()),
        };
        let json = serde_json::to_string(&d).unwrap();
        assert!(json.contains("openai_compatible"));
        assert!(json.contains("gpt-4o-mini"));
        // Sanity: nothing that looks like a key field is present.
        assert!(!json.contains("api_key"));
    }

    #[test]
    fn availability_is_verified_only_after_a_probe_or_call() {
        assert_eq!(Availability::Verified.as_str(), "VERIFIED");
        assert_eq!(
            Availability::ConfiguredUnverified.as_str(),
            "CONFIGURED_UNVERIFIED"
        );
        assert_eq!(Availability::Failed.as_str(), "FAILED");
        assert_eq!(Availability::NotConfigured.as_str(), "NOT_CONFIGURED");
        assert_eq!(Availability::Unreachable.as_str(), "UNREACHABLE");
        assert_eq!(Availability::NotInstalled.as_str(), "NOT_INSTALLED");
        assert_eq!(Availability::Disabled.as_str(), "DISABLED");
        // Only a real success is "ready". A configured-but-unverified provider
        // must never read as ready.
        assert!(Availability::Verified.is_ready());
        assert!(!Availability::ConfiguredUnverified.is_ready());
        assert!(!Availability::Failed.is_ready());
    }
}
