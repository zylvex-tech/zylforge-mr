//! AI Runtime — provider-neutral engineering-intent inference.
//!
//! Architecture (master directive, Stage B):
//!   [`config::AiConfig`] → [`registry::ProviderRegistry`] of
//!   [`provider::AiProvider`]s → [`registry::ProviderRegistry::resolve`]
//!   (selection policy + failover) → [`intent::validate_and_normalize`] →
//!   [`intent::IntentEnvelope`] → [`crate::eim::EngineeringIntent`].
//!
//! Engineering Truth Protocol enforced here:
//!   * AI PROPOSES, the KERNEL DETERMINES. Providers only supply name +
//!     requirements + constraints; provenance, confidence, and validation are
//!     stamped by the kernel in [`intent`].
//!   * When nothing genuine can be produced, `nl_to_eim` returns a typed error
//!     string (`AI_NOT_CONFIGURED`, `AI_PROVIDER_UNAVAILABLE`,
//!     `AI_INVALID_RESPONSE`, `AI_TIMEOUT`, …) — NEVER a canned answer.
//!   * The offline template is the honest default only when no cloud/local
//!     provider is configured; it is never a silent failover.
//!   * The real network transport is compiled in only under the `cloud-http`
//!     feature, so the default build pulls in no HTTP/TLS stack.

pub mod chat;
pub mod config;
pub mod error;
pub mod intent;
pub mod provider;
pub mod providers;
pub mod registry;
pub mod transport;

pub use chat::{
    ChatMessage, ChatReply, ChatRequest, ChatStream, StreamEvent, ToolCall, ToolDefinition,
    TranscriptionResult,
};

#[cfg(feature = "cloud-http")]
pub use chat::transcribe_audio;

#[cfg(test)]
pub(crate) mod testutil;

use std::sync::Arc;

use crate::{KernelError, KernelResult};

use config::AiConfig;
use provider::ProviderStatus;
use providers::TemplateProvider;
use registry::ProviderRegistry;

#[cfg(feature = "cloud-http")]
use transport::HttpTransport;

/// The application-facing AI runtime. Holds the configured provider registry.
pub struct AiRuntime {
    registry: ProviderRegistry,
    config: AiConfig,
    /// The single shared HTTP transport (a pooled blocking reqwest client),
    /// built once at startup and reused by every cloud provider AND the
    /// streaming worker. Connection keep-alive is therefore shared across
    /// requests; building a fresh client per request (as the streaming worker
    /// used to) repeated a TCP+TLS handshake every turn and was a root cause of
    /// `AI_TIMEOUT` against OpenAI-compatible gateways.
    #[cfg(feature = "cloud-http")]
    transport: Option<Arc<dyn HttpTransport>>,
}

impl AiRuntime {
    /// Build from the process environment (see `.env.example` for variables).
    pub fn new() -> Self {
        Self::from_config(AiConfig::from_env())
    }

    /// Build from an explicit configuration. The template provider is always
    /// registered; real network providers are registered only when both the
    /// `cloud-http` feature is enabled AND they are configured.
    pub fn from_config(config: AiConfig) -> Self {
        let mut registry = ProviderRegistry::new();

        // Always available, deterministic, offline. Registered first so it is
        // the default when nothing else is configured — but the selection
        // policy will prefer any ready real provider over it.
        registry.register(Arc::new(TemplateProvider::new()));

        #[cfg(feature = "cloud-http")]
        let transport = Self::register_network_providers(&mut registry, &config);

        #[cfg(not(feature = "cloud-http"))]
        if config.openai.is_some() || config.anthropic.is_some() {
            log::warn!(
                "[ai] cloud provider credentials are configured but this build lacks the \
                 `cloud-http` feature; only the offline template is available"
            );
        }

        #[cfg(feature = "cloud-http")]
        {
            Self {
                registry,
                config,
                transport,
            }
        }

        #[cfg(not(feature = "cloud-http"))]
        {
            Self { registry, config }
        }
    }

    /// Register the network providers and return the single shared transport
    /// they (and the streaming worker) will use. Returns `None` when the
    /// transport could not be built — no provider is registered in that case.
    #[cfg(feature = "cloud-http")]
    fn register_network_providers(
        registry: &mut ProviderRegistry,
        config: &AiConfig,
    ) -> Option<Arc<dyn HttpTransport>> {
        use providers::{AnthropicProvider, LocalProvider, OpenAiCompatibleProvider};
        use transport::ReqwestTransport;

        let transport: Arc<dyn HttpTransport> = match ReqwestTransport::new() {
            Ok(t) => Arc::new(t),
            Err(e) => {
                log::warn!("[ai] could not initialize HTTP transport: {e}");
                return None;
            }
        };

        // Registration order defines failover priority (before any explicit
        // preferred_provider): OpenAI-compatible → Anthropic → local.
        if let Some(cfg) = &config.openai {
            registry.register(Arc::new(OpenAiCompatibleProvider::new(
                "openai",
                "OpenAI-compatible",
                cfg.clone(),
                transport.clone(),
            )));
        }
        if let Some(cfg) = &config.anthropic {
            registry.register(Arc::new(AnthropicProvider::new(
                "anthropic",
                "Anthropic",
                cfg.clone(),
                transport.clone(),
            )));
        }
        if config.local_enabled {
            registry.register(Arc::new(LocalProvider::new(
                config.local.clone(),
                true,
                transport.clone(),
            )));
        }
        Some(transport)
    }

    /// The shared HTTP transport used by the streaming chat worker (cloud
    /// builds only). The worker reuses this pooled client instead of building
    /// a fresh one per request, so keep-alive/TLS handshakes are not repeated.
    #[cfg(feature = "cloud-http")]
    pub(crate) fn shared_transport(&self) -> Option<Arc<dyn HttpTransport>> {
        self.transport.clone()
    }

    /// Register or replace a provider in the runtime registry at runtime.
    /// Used by the desktop shell to push the user's Settings-configured provider
    /// (endpoint, model, OS-stored credential) into the kernel so that
    /// `ai_chat_send` / `ai_chat_stream_start` resolve by id correctly.
    /// `availability` is the probe result (`Verified` after a successful
    /// `/models` check, `Failed` otherwise) so the registry never reports a
    /// configured-but-unverified cloud provider as ready.
    #[cfg(feature = "cloud-http")]
    pub fn register_cloud_provider(
        &mut self,
        kind: provider::ProviderKind,
        cfg: config::CloudProviderConfig,
        availability: provider::Availability,
    ) {
        use providers::{AnthropicProvider, OpenAiCompatibleProvider};
        use transport::{HttpTransport, ReqwestTransport};

        let transport: Arc<dyn HttpTransport> = match ReqwestTransport::new() {
            Ok(t) => Arc::new(t),
            Err(e) => {
                log::warn!("[ai] could not initialize HTTP transport: {e}");
                return;
            }
        };
        match kind {
            provider::ProviderKind::OpenAiCompatible => {
                let provider = Arc::new(
                    OpenAiCompatibleProvider::new(
                        "openai-compatible",
                        "OpenAI-compatible",
                        cfg.clone(),
                        transport,
                    )
                    .with_availability(availability),
                );
                self.registry.register_or_replace(provider);
                // Keep the runtime config in sync so the streaming worker
                // (`stream_request`) builds the request from the same settings.
                self.config.openai = Some(cfg);
            }
            provider::ProviderKind::Anthropic => {
                let provider = Arc::new(
                    AnthropicProvider::new(
                        "anthropic",
                        "Anthropic-compatible",
                        cfg.clone(),
                        transport,
                    )
                    .with_availability(availability),
                );
                self.registry.register_or_replace(provider);
                self.config.anthropic = Some(cfg);
            }
            _ => {
                log::warn!(
                    "[ai] register_cloud_provider called for unsupported kind {:?}",
                    kind
                );
            }
        }
    }

    /// Register or replace the local (Ollama) provider with a
    /// Settings-configured endpoint + model. A local server has no OS
    /// credential, so the desktop shell pushes this whenever the user saves
    /// the Local Ollama provider — otherwise the registry keeps the built-in
    /// default model and the report reads NOT_CONFIGURED even though the user
    /// configured one. Keeps `config.local` in sync so the streaming worker
    /// builds local requests from the same host/model/timeout.
    #[cfg(feature = "cloud-http")]
    pub fn register_local_provider(&mut self, cfg: config::LocalProviderConfig) {
        use providers::LocalProvider;
        use transport::{HttpTransport, ReqwestTransport};

        let transport: Arc<dyn HttpTransport> = match ReqwestTransport::new() {
            Ok(t) => Arc::new(t),
            Err(e) => {
                log::warn!("[ai] could not initialize HTTP transport: {e}");
                return;
            }
        };
        self.registry
            .register_or_replace(Arc::new(LocalProvider::new(cfg.clone(), true, transport)));
        self.config.local = cfg;
        self.config.local_enabled = true;
    }

    /// Register a raw provider (tests / advanced use). Does not touch config.
    pub fn register_provider(&mut self, provider: Arc<dyn provider::AiProvider>) {
        self.registry.register_or_replace(provider);
    }

    /// Resolve a natural-language prompt into the intent envelope JSON.
    ///
    /// Preserves the historical signature `main.rs` invokes. On any genuine
    /// failure returns a typed AI error string (code-prefixed) rather than a
    /// fabricated answer.
    pub fn nl_to_eim(&self, prompt: &str) -> KernelResult<String> {
        match self
            .registry
            .resolve(prompt, self.config.preferred_provider.as_deref())
        {
            Ok((envelope, _trace)) => envelope
                .to_pretty_json()
                .map_err(|e| KernelError::AiInference(e.to_string())),
            Err(e) => {
                log::warn!("[ai] intent resolution failed: {e}");
                Err(KernelError::AiInference(e.to_string()))
            }
        }
    }

    /// Live provider statuses (descriptor + probed availability) for the UI.
    pub fn provider_statuses(&self) -> Vec<ProviderStatus> {
        self.registry.statuses()
    }
}

impl Default for AiRuntime {
    fn default() -> Self {
        Self::new()
    }
}

/// Probe a local Ollama endpoint using the same provider implementation as the
/// runtime registry. Returns only the public provider status; no credential or
/// response body crosses this boundary.
#[cfg(feature = "cloud-http")]
pub fn probe_ollama(
    endpoint: &str,
    model: &str,
    timeout_secs: u64,
) -> Result<ProviderStatus, String> {
    use crate::ai::provider::AiProvider;
    use providers::LocalProvider;
    use transport::{HttpTransport, ReqwestTransport};
    if !matches!(url_scheme(endpoint), Some("http")) {
        return Err("Ollama endpoint must use HTTP in this build".into());
    }
    let transport: Arc<dyn HttpTransport> =
        Arc::new(ReqwestTransport::new().map_err(|e| e.to_string())?);
    let provider = LocalProvider::new(
        config::LocalProviderConfig {
            host: endpoint.to_string(),
            model: model.to_string(),
            timeout_secs,
        },
        true,
        transport,
    );
    Ok(ProviderStatus {
        descriptor: provider.descriptor(),
        availability: provider.availability(),
    })
}

/// Parse the `data[].id` array from an OpenAI-compatible `/models` response.
/// Pure and testable; the network half lives in [`probe_openai_models`].
pub fn parse_models_json(text: &str) -> Result<Vec<String>, String> {
    let value: serde_json::Value = serde_json::from_str(text)
        .map_err(|e| format!("AI_INVALID_RESPONSE: /models was not JSON: {e}"))?;
    let data = value
        .get("data")
        .and_then(|d| d.as_array())
        .ok_or_else(|| "AI_INVALID_RESPONSE: /models had no data array".to_string())?;
    let mut models = Vec::new();
    for entry in data {
        if let Some(id) = entry.get("id").and_then(|i| i.as_str()) {
            models.push(id.to_string());
        }
    }
    Ok(models)
}

/// Probe an OpenAI-compatible `/models` endpoint with the stored credential and
/// return the advertised model ids. The key is placed in the Authorization
/// header and never logged, serialized, or returned in an error.
#[cfg(feature = "cloud-http")]
pub fn probe_openai_models(
    base_url: &str,
    api_key: &str,
    timeout_secs: u64,
) -> Result<Vec<String>, String> {
    let url = format!("{}/models", base_url.trim_end_matches('/'));
    let client = reqwest::blocking::Client::builder()
        .user_agent("zylforge-kernel/0.1")
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .map_err(|e| format!("AI_TRANSPORT_ERROR: could not build HTTP client: {e}"))?;
    let response = client
        .get(&url)
        .timeout(std::time::Duration::from_secs(timeout_secs))
        .header("authorization", format!("Bearer {api_key}"))
        .send()
        .map_err(|e| {
            let kind = if e.is_timeout() {
                "AI_TIMEOUT"
            } else {
                "AI_TRANSPORT_ERROR"
            };
            format!("{kind}: {e}")
        })?;
    let status = response.status();
    let text = response.text().unwrap_or_default();
    if !status.is_success() {
        let snippet = text
            .chars()
            .take(240)
            .collect::<String>()
            .replace(['\n', '\r'], " ");
        let code = match status.as_u16() {
            400 | 422 => "AI_BAD_REQUEST",
            401 | 403 => "AI_AUTH_REJECTED",
            404 => "AI_MODEL_NOT_FOUND",
            429 => "AI_RATE_LIMITED",
            _ => "AI_PROVIDER_UNAVAILABLE",
        };
        return Err(format!(
            "{code}: /models returned HTTP {status} — {snippet}"
        ));
    }
    parse_models_json(&text)
}

/// Verify the provider actually exposes a speech-to-text endpoint. Many
/// OpenAI-compatible APIs serve `/models` and `/chat/completions` but have NO
/// `/audio/transcriptions` (verified: DeepSeek and NVIDIA both return 404
/// there), so a `/models` probe alone would verify a provider that can never
/// transcribe. A GET is sent to the transcription endpoint: HTTP 404 proves
/// the endpoint is absent; ANY other status (405 method-not-allowed, 400 bad
/// request, 401 auth, 200) proves it is present. The response body is never
/// read beyond the status.
#[cfg(feature = "cloud-http")]
pub fn probe_transcription_endpoint(
    base_url: &str,
    api_key: &str,
    timeout_secs: u64,
) -> Result<(), String> {
    let url = format!("{}/audio/transcriptions", base_url.trim_end_matches('/'));
    let client = reqwest::blocking::Client::builder()
        .user_agent("zylforge-kernel/0.1")
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .map_err(|e| format!("AI_TRANSPORT_ERROR: could not build HTTP client: {e}"))?;
    let response = client
        .get(&url)
        .timeout(std::time::Duration::from_secs(timeout_secs))
        .header("authorization", format!("Bearer {api_key}"))
        .send()
        .map_err(|e| {
            let kind = if e.is_timeout() {
                "AI_TIMEOUT"
            } else {
                "AI_TRANSPORT_ERROR"
            };
            format!("{kind}: {e}")
        })?;
    let status = response.status().as_u16();
    transcription_probe_verdict(&url, status)
}

/// The status-only decision of [`probe_transcription_endpoint`], split out so
/// it can be pinned by tests without a live HTTP server. 404 → no endpoint;
/// every other status proves the endpoint exists.
#[cfg(any(test, feature = "cloud-http"))]
fn transcription_probe_verdict(url: &str, status: u16) -> Result<(), String> {
    if status == 404 {
        return Err(format!(
            "AI_TRANSCRIPTION_UNAVAILABLE: {url} — this provider exposes no audio \
             transcription endpoint. Voice input needs a provider with POST \
             /audio/transcriptions; chat completions on this provider are unaffected."
        ));
    }
    Ok(())
}

/// Validate a provider endpoint before any credentialed request is made.
///
/// Rules (SSRF / credential-leak guard):
///   * scheme must be `https` or `http`;
///   * `http` is allowed only for loopback hosts (`localhost`, `127.0.0.1`,
///     `::1`) — e.g. a local Ollama / LM Studio server;
///   * the URL must not embed credentials (`user:pass@host`);
///   * literal private / link-local / unspecified IPs (10.x, 172.16-31.x,
///     192.168.x, 169.254.x including the 169.254.169.254 metadata address) are
///     refused unless `allow_private` is set (the user opted into a custom
///     endpoint with a confirmation).
///
/// Hostnames are allowed over https — the transport disables redirects, so the
/// Authorization header can never be forwarded to a different host.
pub fn validate_provider_endpoint(endpoint: &str, allow_private: bool) -> Result<(), String> {
    let trimmed = endpoint.trim();
    if trimmed.is_empty() {
        return Err("AI_BAD_REQUEST: endpoint is empty".into());
    }
    let (scheme, rest) = trimmed.split_once("://").ok_or_else(|| {
        "AI_BAD_REQUEST: endpoint must include a scheme (http:// or https://)".to_string()
    })?;
    let scheme = scheme.to_ascii_lowercase();
    if scheme != "https" && scheme != "http" {
        return Err("AI_BAD_REQUEST: endpoint scheme must be http or https".into());
    }
    let authority = rest.split(['/', '?', '#']).next().unwrap_or(rest);
    if authority.contains('@') {
        return Err("AI_BAD_REQUEST: endpoint must not embed credentials (user:pass@host)".into());
    }
    // Strip a bracketed IPv6 literal or a trailing :port.
    let host = if authority.starts_with('[') {
        authority
            .split(']')
            .next()
            .and_then(|h| h.strip_prefix('['))
            .unwrap_or("")
            .to_ascii_lowercase()
    } else {
        authority
            .split(':')
            .next()
            .unwrap_or(authority)
            .to_ascii_lowercase()
    };
    if host.is_empty() {
        return Err("AI_BAD_REQUEST: endpoint host is empty".into());
    }
    let is_loopback = host == "localhost" || host == "127.0.0.1" || host == "::1";
    if scheme == "http" && !is_loopback && !allow_private {
        return Err(
            "AI_BAD_REQUEST: http is only allowed for localhost/127.0.0.1/::1 endpoints (enable the Custom endpoint option to allow other http hosts)".into(),
        );
    }
    if !allow_private {
        if let Ok(ip) = host.parse::<std::net::IpAddr>() {
            let blocked = match ip {
                std::net::IpAddr::V4(v4) => {
                    v4.is_link_local()
                        || v4.is_unspecified()
                        || v4.is_broadcast()
                        || (v4.is_private() && !v4.is_loopback())
                }
                std::net::IpAddr::V6(v6) => {
                    v6.is_unspecified() || v6.is_unique_local() || v6.is_unicast_link_local()
                }
            };
            if blocked {
                return Err(format!(
                    "AI_BAD_REQUEST: endpoint host {host} is a private/link-local address (enable the Custom endpoint option to allow it)"
                ));
            }
        }
        if host == "169.254.169.254" {
            return Err("AI_BAD_REQUEST: endpoint host is a cloud metadata address".into());
        }
    }
    Ok(())
}

#[cfg(feature = "cloud-http")]
fn url_scheme(endpoint: &str) -> Option<&str> {
    endpoint.split_once("://").map(|(scheme, _)| scheme)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::Value;

    #[test]
    fn default_offline_runtime_emits_honest_template() {
        // AiConfig::default() configures no cloud providers and disables local,
        // so the offline template is the honest default in any build.
        let runtime = AiRuntime::from_config(AiConfig::default());
        let json = runtime
            .nl_to_eim("design a drone frame for 3kg payload")
            .expect("template resolution should succeed");
        let parsed: Value = serde_json::from_str(&json).unwrap();

        assert!(parsed["requirements"].is_array());
        assert!(parsed["constraints"].is_array());
        assert_eq!(parsed["metadata"]["phase"], "0a_template");
        // Engineering Truth Protocol: no fabricated confidence, never claims to
        // be model-derived.
        assert!(
            parsed["metadata"]["confidence"].is_null(),
            "template output must not fabricate a confidence score"
        );
        assert_eq!(parsed["metadata"]["is_template"], true);
        assert_eq!(parsed["metadata"]["derived_from_model"], false);
        assert_eq!(
            parsed["prompt_echo"],
            "design a drone frame for 3kg payload"
        );
    }

    #[test]
    fn default_runtime_lists_template_provider_status() {
        let runtime = AiRuntime::from_config(AiConfig::default());
        let statuses = runtime.provider_statuses();
        assert!(statuses
            .iter()
            .any(|s| s.descriptor.kind == provider::ProviderKind::Template
                && s.availability.is_ready()));
    }

    /// A Settings-configured Ollama endpoint/model must replace the built-in
    /// default in the registry (regression: the desktop's registration gate
    /// used to skip credential-free providers, so a saved model never landed).
    #[cfg(feature = "cloud-http")]
    #[test]
    fn register_local_provider_swaps_in_the_configured_model() {
        let mut runtime = AiRuntime::from_config(AiConfig::default());
        runtime.register_local_provider(config::LocalProviderConfig {
            host: "http://127.0.0.1:11434".into(),
            model: "commissioning-test-model".into(),
            timeout_secs: 90,
        });
        let status = runtime
            .provider_statuses()
            .into_iter()
            .find(|s| s.descriptor.kind == provider::ProviderKind::Local)
            .expect("local provider must be registered after register_local_provider");
        assert_eq!(
            status.descriptor.model.as_deref(),
            Some("commissioning-test-model")
        );
    }

    #[test]
    fn empty_prompt_surfaces_typed_bad_request() {
        let runtime = AiRuntime::from_config(AiConfig::default());
        let err = runtime.nl_to_eim("   ").unwrap_err();
        // KernelError wraps the code-prefixed AI error string.
        assert!(err.to_string().contains("AI_BAD_REQUEST"));
    }

    #[test]
    fn parse_models_json_extracts_ids_and_rejects_garbage() {
        let models = parse_models_json(
            r#"{"object":"list","data":[{"id":"deepseek-flash"},{"id":"deepseek-v4-pro","name":"x"}]}"#,
        )
        .expect("valid models response parses");
        assert_eq!(
            models,
            vec!["deepseek-flash".to_string(), "deepseek-v4-pro".to_string()]
        );

        assert!(parse_models_json(r#"{"data":"not-an-array"}"#).is_err());
        assert!(parse_models_json("not json at all").is_err());
        // An empty data array is valid and yields no ids (provider advertises none).
        assert_eq!(
            parse_models_json(r#"{"data":[]}"#).unwrap(),
            Vec::<String>::new()
        );
    }

    #[test]
    fn endpoint_validation_accepts_https_and_loopback_http() {
        assert!(validate_provider_endpoint("https://api.deepseek.com/v1", false).is_ok());
        assert!(validate_provider_endpoint("https://api.example.com", false).is_ok());
        assert!(validate_provider_endpoint("http://localhost:11434", false).is_ok());
        assert!(validate_provider_endpoint("http://127.0.0.1:11434", false).is_ok());
        assert!(validate_provider_endpoint("http://[::1]:11434", false).is_ok());
    }

    #[test]
    fn endpoint_validation_rejects_insecure_or_credentialed_urls() {
        assert!(validate_provider_endpoint("http://192.168.1.10:8000", false).is_err());
        assert!(validate_provider_endpoint("https://10.0.0.5", false).is_err());
        assert!(validate_provider_endpoint("https://172.16.0.1", false).is_err());
        assert!(validate_provider_endpoint("https://169.254.169.254", false).is_err());
        assert!(validate_provider_endpoint("http://example.com", false).is_err()); // http non-loopback
        assert!(validate_provider_endpoint("ftp://example.com", false).is_err());
        assert!(validate_provider_endpoint("https://user:pass@example.com", false).is_err());
        assert!(validate_provider_endpoint("", false).is_err());
    }

    #[test]
    fn endpoint_validation_allows_private_only_when_explicitly_opted_in() {
        assert!(validate_provider_endpoint("http://192.168.1.10:8000", false).is_err());
        assert!(validate_provider_endpoint("http://192.168.1.10:8000", true).is_ok());
        assert!(validate_provider_endpoint("https://169.254.169.254", false).is_err());
        assert!(validate_provider_endpoint("https://169.254.169.254", true).is_ok());
    }

    #[test]
    fn transcription_probe_404_means_no_endpoint_any_other_status_means_present() {
        let url = "https://api.example.com/v1/audio/transcriptions";
        // 404: the endpoint is absent (DeepSeek / NVIDIA chat-only APIs).
        let err = transcription_probe_verdict(url, 404).unwrap_err();
        assert!(err.starts_with("AI_TRANSCRIPTION_UNAVAILABLE:"), "{err}");
        assert!(err.contains(url), "the probed URL must be named: {err}");
        assert!(
            err.contains("chat completions on this provider are unaffected"),
            "the verdict must not imply chat is broken: {err}"
        );
        // Every other status proves presence: 405 (method not allowed on GET),
        // 400 (missing form fields), 401 (bad key), 200.
        assert!(transcription_probe_verdict(url, 405).is_ok());
        assert!(transcription_probe_verdict(url, 400).is_ok());
        assert!(transcription_probe_verdict(url, 401).is_ok());
        assert!(transcription_probe_verdict(url, 200).is_ok());
    }
}
