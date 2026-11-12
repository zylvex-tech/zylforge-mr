//! Local offline provider: Ollama's HTTP API on this machine.
//!
//! Availability is genuinely probed (GET `/api/tags`), never assumed:
//!   * disabled by config                         → `Disabled`
//!   * server unreachable / transport error       → `Unreachable`
//!   * server up but the configured model absent  → `NotConfigured`
//!   * server up and model present                → `Ready`
//!
//! We deliberately do NOT auto-pull models — a missing model is reported as
//! `NotConfigured` so the user can `ollama pull` it themselves rather than this
//! process downloading multi-gigabyte weights without consent.
//!
//! (Over HTTP alone we cannot distinguish "Ollama not installed" from "installed
//! but not running" — both are a refused connection — so both honestly report
//! `Unreachable` rather than guessing `NotInstalled`.)

use std::sync::Arc;
use std::time::Duration;

use serde_json::{json, Value};

use crate::ai::chat::{ollama_messages_json, ChatProviderReply, ChatRequest};
use crate::ai::config::LocalProviderConfig;
use crate::ai::error::AiError;
use crate::ai::provider::{
    AiProvider, Availability, IntentRequest, ProviderCapabilities, ProviderDescriptor,
    ProviderKind, ProviderResponse,
};
use crate::ai::transport::{HttpRequest, HttpTransport};

pub const LOCAL_PROVIDER_ID: &str = "local-ollama";

/// A short timeout for the availability probe — it must never block the UI.
const PROBE_TIMEOUT_SECS: u64 = 2;

pub struct LocalProvider {
    config: LocalProviderConfig,
    enabled: bool,
    transport: Arc<dyn HttpTransport>,
}

impl LocalProvider {
    pub fn new(
        config: LocalProviderConfig,
        enabled: bool,
        transport: Arc<dyn HttpTransport>,
    ) -> Self {
        Self {
            config,
            enabled,
            transport,
        }
    }

    /// True if `model` matches a tag name, allowing the implicit `:latest` tag
    /// (Ollama lists "llama3.1:latest" for a `llama3.1` pull).
    fn model_matches(configured: &str, tag_name: &str) -> bool {
        tag_name == configured
            || tag_name
                .strip_prefix(configured)
                .is_some_and(|rest| rest.starts_with(':'))
    }
}

impl AiProvider for LocalProvider {
    fn descriptor(&self) -> ProviderDescriptor {
        ProviderDescriptor {
            id: LOCAL_PROVIDER_ID.to_string(),
            name: "Local (Ollama)".to_string(),
            kind: ProviderKind::Local,
            capabilities: ProviderCapabilities {
                structured_output: true,
                streaming: true,
                offline: true,
                requires_auth: false,
            },
            model: Some(self.config.model.clone()),
            endpoint: Some(self.config.host.clone()),
        }
    }

    fn availability(&self) -> Availability {
        if !self.enabled {
            return Availability::Disabled;
        }
        let url = format!("{}/api/tags", self.config.host.trim_end_matches('/'));
        match self
            .transport
            .get(&url, Duration::from_secs(PROBE_TIMEOUT_SECS))
        {
            Ok(resp) if resp.is_success() => {
                let has_model = serde_json::from_str::<Value>(&resp.body)
                    .ok()
                    .and_then(|v| v["models"].as_array().cloned())
                    .map(|models| {
                        models.iter().any(|m| {
                            m["name"]
                                .as_str()
                                .is_some_and(|n| Self::model_matches(&self.config.model, n))
                        })
                    })
                    .unwrap_or(false);
                if has_model {
                    Availability::Verified
                } else {
                    // Server is up but the model isn't pulled. We won't download it.
                    Availability::NotConfigured
                }
            }
            Ok(_) => Availability::Unreachable,
            Err(_) => Availability::Unreachable,
        }
    }

    fn infer_intent(&self, request: &IntentRequest) -> Result<ProviderResponse, AiError> {
        if !self.enabled {
            return Err(
                AiError::unavailable("local provider is disabled").from_provider(LOCAL_PROVIDER_ID)
            );
        }
        log::info!(
            "[{}] POST /api/chat model={}",
            LOCAL_PROVIDER_ID,
            self.config.model
        );

        let url = format!("{}/api/chat", self.config.host.trim_end_matches('/'));
        let body = json!({
            "model": self.config.model,
            "stream": false,
            // Ask Ollama to constrain output to JSON.
            "format": "json",
            "messages": [
                { "role": "system", "content": request.system_prompt },
                { "role": "user", "content": request.prompt }
            ]
        })
        .to_string();

        let http_req =
            HttpRequest::json_post(url, body, Duration::from_secs(self.config.timeout_secs));
        let resp = self.transport.post_json(&http_req)?;

        if !resp.is_success() {
            return Err(AiError::unavailable(format!(
                "local server returned HTTP {}",
                resp.status
            ))
            .from_provider(LOCAL_PROVIDER_ID));
        }

        let value: Value = serde_json::from_str(&resp.body).map_err(|e| {
            AiError::invalid_response(format!("local envelope was not JSON: {e}"))
                .from_provider(LOCAL_PROVIDER_ID)
        })?;
        let content = value["message"]["content"].as_str().ok_or_else(|| {
            AiError::invalid_response("local response had no message.content")
                .from_provider(LOCAL_PROVIDER_ID)
        })?;
        let model = value["model"].as_str().map(str::to_string);

        Ok(ProviderResponse {
            raw_json: content.to_string(),
            model,
            reported_confidence: None,
        })
    }

    fn chat(&self, request: &ChatRequest) -> Result<ChatProviderReply, AiError> {
        if !self.enabled {
            return Err(
                AiError::unavailable("local provider is disabled").from_provider(LOCAL_PROVIDER_ID)
            );
        }
        log::info!(
            "[{}] POST /api/chat (chat) model={}",
            LOCAL_PROVIDER_ID,
            self.config.model
        );

        let model = request
            .model
            .clone()
            .unwrap_or_else(|| self.config.model.clone());
        let url = format!("{}/api/chat", self.config.host.trim_end_matches('/'));
        // Free-form chat: no `format: json` (unlike intent inference).
        // Text-only turns keep the string `content` shape; image turns gain
        // Ollama's `images` array of base64 strings.
        let body = json!({
            "model": model,
            "stream": false,
            "messages": ollama_messages_json(request),
        })
        .to_string();

        let http_req =
            HttpRequest::json_post(url, body, Duration::from_secs(self.config.timeout_secs));
        let resp = self.transport.post_json(&http_req)?;

        if !resp.is_success() {
            return Err(AiError::unavailable(format!(
                "local server returned HTTP {}",
                resp.status
            ))
            .from_provider(LOCAL_PROVIDER_ID));
        }

        let value: Value = serde_json::from_str(&resp.body).map_err(|e| {
            AiError::invalid_response(format!("local chat envelope was not JSON: {e}"))
                .from_provider(LOCAL_PROVIDER_ID)
        })?;
        let reply = value["message"]["content"].as_str().ok_or_else(|| {
            AiError::invalid_response("local chat response had no message.content")
                .from_provider(LOCAL_PROVIDER_ID)
        })?;
        let model = value["model"].as_str().map(str::to_string);
        Ok(ChatProviderReply {
            reply: reply.to_string(),
            model,
            // Ollama tool-call parsing is not implemented in this build.
            tool_calls: Vec::new(),
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::ai::intent::validate_and_normalize;
    use crate::ai::testutil::MockTransport;
    use crate::ai::transport::HttpResponse;

    fn cfg() -> LocalProviderConfig {
        LocalProviderConfig {
            host: "http://localhost:11434".into(),
            model: "llama3.1".into(),
            timeout_secs: 5,
        }
    }

    fn tags_body(names: &[&str]) -> String {
        let models: Vec<Value> = names.iter().map(|n| json!({ "name": n })).collect();
        json!({ "models": models }).to_string()
    }

    #[test]
    fn disabled_reports_disabled_and_refuses_inference() {
        let mock = Arc::new(MockTransport::new());
        let p = LocalProvider::new(cfg(), false, mock);
        assert_eq!(p.availability(), Availability::Disabled);
        let err = p.infer_intent(&IntentRequest::new("x", "s")).unwrap_err();
        assert_eq!(err.code_str(), "AI_PROVIDER_UNAVAILABLE");
    }

    #[test]
    fn unreachable_when_probe_connection_fails() {
        let mock = Arc::new(MockTransport::new().push_get(Err(AiError::transport("refused"))));
        let p = LocalProvider::new(cfg(), true, mock);
        assert_eq!(p.availability(), Availability::Unreachable);
    }

    #[test]
    fn not_configured_when_server_up_but_model_absent() {
        let mock = Arc::new(MockTransport::new().push_get(Ok(HttpResponse {
            status: 200,
            body: tags_body(&["mistral:latest"]),
        })));
        let p = LocalProvider::new(cfg(), true, mock);
        assert_eq!(p.availability(), Availability::NotConfigured);
    }

    #[test]
    fn ready_when_model_present_allowing_latest_tag() {
        let mock = Arc::new(MockTransport::new().push_get(Ok(HttpResponse {
            status: 200,
            body: tags_body(&["llama3.1:latest"]),
        })));
        let p = LocalProvider::new(cfg(), true, mock);
        assert_eq!(p.availability(), Availability::Verified);
    }

    #[test]
    fn chat_response_parses_and_normalizes() {
        let chat_body = json!({
            "model": "llama3.1",
            "message": { "role": "assistant", "content":
                "{\"name\":\"Gear\",\"requirements\":[{\"description\":\"mesh cleanly\",\"priority\":\"Medium\"}]}"
            },
            "done": true
        })
        .to_string();
        let mock = Arc::new(MockTransport::new().push_post(Ok(HttpResponse {
            status: 200,
            body: chat_body,
        })));
        let p = LocalProvider::new(cfg(), true, mock.clone());
        let resp = p
            .infer_intent(&IntentRequest::new("a gear", "SYS"))
            .unwrap();
        let env = validate_and_normalize("a gear", &p.descriptor(), &resp).unwrap();
        assert_eq!(env.name, "Gear");
        assert!(env.metadata.derived_from_model);

        let sent = mock.last_post();
        assert!(sent.url.ends_with("/api/chat"));
        assert!(sent.body.contains("\"format\":\"json\""));
    }
}
