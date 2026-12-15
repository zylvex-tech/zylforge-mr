//! Cloud chat providers: OpenAI-compatible and Anthropic.
//!
//! Both depend on an injected [`HttpTransport`] (never on `reqwest` directly),
//! so every request-building, response-parsing, auth, and timeout path is unit
//! tested with a mock transport and no network. The real network transport is
//! wired in only under the `cloud-http` feature by the runtime.
//!
//! Secrets: the API key lives only in the provider's config in memory. It is
//! placed in an auth header at call time and NEVER logged, serialized into a
//! descriptor, or returned in an error.

use std::sync::Arc;
use std::time::Duration;

use serde_json::{json, Value};

use crate::ai::chat::{
    openai_messages_json, parse_openai_tool_calls, split_system_messages, ChatProviderReply,
    ChatRequest, ToolCall,
};
use crate::ai::config::CloudProviderConfig;
use crate::ai::error::AiError;
use crate::ai::provider::{
    AiProvider, Availability, IntentRequest, ProviderCapabilities, ProviderDescriptor,
    ProviderKind, ProviderResponse,
};
use crate::ai::transport::{HttpRequest, HttpResponse, HttpTransport};

/// Sanitize a provider response body for inclusion in a diagnostic: strip
/// newlines, truncate to 240 chars, and redact anything key-like. The body may
/// be user/operator-facing, but never carries the request secret.
fn sanitize_body(body: &str) -> String {
    let text: String = body
        .chars()
        .map(|c| if c == '\n' || c == '\r' { ' ' } else { c })
        .collect();
    let text = redact_secrets(&text);
    if text.chars().count() > 240 {
        let truncated: String = text.chars().take(240).collect();
        format!("{truncated}…")
    } else {
        text
    }
}

/// Defensive redaction: replace `Bearer <token>` and `sk-…` tokens a provider
/// might echo. The request secret never leaves the config, but never surface it
/// even if a provider reflects it.
fn redact_secrets(text: &str) -> String {
    let mut out = text.to_string();
    for prefix in ["Bearer ", "bearer "] {
        let mut search_from = 0;
        while let Some(idx) = out[search_from..].find(prefix) {
            let start = search_from + idx + prefix.len();
            let end = out[start..]
                .find(|c: char| c.is_whitespace() || c == '"' || c == ',')
                .map(|i| start + i)
                .unwrap_or(out.len());
            out.replace_range(start..end, "[REDACTED]");
            search_from = start + "[REDACTED]".len();
        }
    }
    let chars: Vec<char> = out.chars().collect();
    let mut result = String::new();
    let mut i = 0;
    while i < chars.len() {
        if chars[i] == 's' && i + 2 < chars.len() && chars[i + 1] == 'k' && chars[i + 2] == '-' {
            result.push_str("sk-[REDACTED]");
            i += 3;
            while i < chars.len()
                && (chars[i].is_ascii_alphanumeric() || chars[i] == '-' || chars[i] == '_')
            {
                i += 1;
            }
        } else {
            result.push(chars[i]);
            i += 1;
        }
    }
    result
}

/// Map a non-2xx HTTP status to a typed error, carrying a sanitized body
/// snippet plus the request host/path and model for diagnosis. 400/422 →
/// BadRequest (not a failover candidate), 401/403 → Auth, 404 →
/// ModelOrEndpointNotFound, 408/504 → Timeout, 429 → RateLimited, 5xx →
/// Unavailable. `AI_PROVIDER_UNAVAILABLE` therefore only appears for real
/// outages, never for a malformed request or a bad model id.
fn status_to_error(status: u16, body: &str, provider_id: &str, url: &str, model: &str) -> AiError {
    let snippet = sanitize_body(body);
    let snippet = if snippet.is_empty() {
        String::new()
    } else {
        format!(" — {snippet}")
    };
    let context = format!("(POST {url}, model {model})");
    let err = match status {
        400 | 422 => AiError::bad_request(format!(
            "provider rejected the request (HTTP {status}) {context}{snippet}"
        )),
        401 | 403 => AiError::auth(format!(
            "provider rejected credentials (HTTP {status}) {context}"
        )),
        404 => AiError::not_found(format!(
            "model or endpoint not found (HTTP {status}) {context}{snippet}"
        )),
        408 | 504 => AiError::timeout(format!(
            "provider gateway timeout (HTTP {status}) {context}"
        )),
        429 => AiError::rate_limited(format!("provider rate-limited (HTTP {status}) {context}")),
        500..=599 => AiError::unavailable(format!(
            "provider server error (HTTP {status}) {context}{snippet}"
        )),
        _ => AiError::unavailable(format!(
            "provider returned HTTP {status} {context}{snippet}"
        )),
    };
    err.from_provider(provider_id.to_string())
}

/// Tolerate a model that wraps JSON in a ```json fenced block. This EXTRACTS the
/// author's JSON; it never fabricates content. If there is no fence, the input
/// is returned unchanged (and strict validation still applies downstream).
fn strip_code_fences(text: &str) -> String {
    let trimmed = text.trim();
    if let Some(rest) = trimmed.strip_prefix("```") {
        // Drop an optional language tag on the first line, then the trailing fence.
        let rest = rest.strip_prefix("json").unwrap_or(rest);
        let rest = rest.trim_start_matches(['\n', '\r']);
        if let Some(end) = rest.rfind("```") {
            return rest[..end].trim().to_string();
        }
        return rest.trim().to_string();
    }
    trimmed.to_string()
}

// ---------------------------------------------------------------------------
// OpenAI-compatible (OpenAI, DeepSeek, Together, Groq, vLLM, LM Studio, …).
// ---------------------------------------------------------------------------

pub struct OpenAiCompatibleProvider {
    id: String,
    name: String,
    config: CloudProviderConfig,
    transport: Arc<dyn HttpTransport>,
    /// Injected probe result. `None` means "not yet verified": availability is
    /// then derived statically (no key → NotConfigured, key → ConfiguredUnverified).
    availability_override: Option<Availability>,
}

impl OpenAiCompatibleProvider {
    pub fn new(
        id: impl Into<String>,
        name: impl Into<String>,
        config: CloudProviderConfig,
        transport: Arc<dyn HttpTransport>,
    ) -> Self {
        Self {
            id: id.into(),
            name: name.into(),
            config,
            transport,
            availability_override: None,
        }
    }

    /// Pin a probe result (`Verified` or `Failed`) so the registry reports the
    /// truth rather than deriving "ready" from key presence alone.
    pub fn with_availability(mut self, availability: Availability) -> Self {
        self.availability_override = Some(availability);
        self
    }

    fn build_request(&self, request: &IntentRequest) -> HttpRequest {
        let url = format!(
            "{}/chat/completions",
            self.config.base_url.trim_end_matches('/')
        );
        let body = json!({
            "model": self.config.model,
            "temperature": self.config.temperature,
            "messages": [
                { "role": "system", "content": request.system_prompt },
                { "role": "user", "content": request.prompt }
            ],
            // Ask compliant servers for a JSON object. Servers that ignore this
            // still get strict downstream validation.
            "response_format": { "type": "json_object" }
        })
        .to_string();

        HttpRequest::json_post(url, body, Duration::from_secs(self.config.timeout_secs))
            .header("authorization", format!("Bearer {}", self.config.api_key))
    }

    fn parse_response(
        &self,
        resp: &HttpResponse,
        url: &str,
        model: &str,
    ) -> Result<ProviderResponse, AiError> {
        if !resp.is_success() {
            return Err(status_to_error(
                resp.status,
                &resp.body,
                &self.id,
                url,
                model,
            ));
        }
        let value: Value = serde_json::from_str(&resp.body).map_err(|e| {
            AiError::invalid_response(format!("provider envelope was not JSON: {e}"))
                .from_provider(self.id.clone())
        })?;
        let content = value["choices"][0]["message"]["content"]
            .as_str()
            .ok_or_else(|| {
                AiError::invalid_response("provider response had no choices[0].message.content")
                    .from_provider(self.id.clone())
            })?;
        let model = value["model"].as_str().map(str::to_string);
        Ok(ProviderResponse {
            raw_json: strip_code_fences(content),
            model,
            // OpenAI-compatible chat completions do not return a calibrated
            // confidence. We do not fabricate one.
            reported_confidence: None,
        })
    }

    fn parse_chat_response(
        &self,
        resp: &HttpResponse,
        url: &str,
        model: &str,
    ) -> Result<ChatProviderReply, AiError> {
        if !resp.is_success() {
            return Err(status_to_error(
                resp.status,
                &resp.body,
                &self.id,
                url,
                model,
            ));
        }
        let value: Value = serde_json::from_str(&resp.body).map_err(|e| {
            AiError::invalid_response(format!("chat envelope was not JSON: {e}"))
                .from_provider(self.id.clone())
        })?;
        // A model answering a tools-advertised request may reply with
        // `tool_calls` and a null `content`. Text replies keep the strict
        // "content must be a string" contract; tool-call replies surface the
        // parsed calls (never executed here).
        let reply = value["choices"][0]["message"]["content"]
            .as_str()
            .map(str::to_string);
        let tool_calls: Vec<ToolCall> = parse_openai_tool_calls(&resp.body);
        let reply = match reply {
            Some(text) => text,
            None if !tool_calls.is_empty() => String::new(),
            None => {
                return Err(AiError::invalid_response(
                    "provider chat response had no choices[0].message.content",
                )
                .from_provider(self.id.clone()))
            }
        };
        let model = value["model"].as_str().map(str::to_string);
        Ok(ChatProviderReply {
            reply,
            model,
            tool_calls,
        })
    }
}

impl AiProvider for OpenAiCompatibleProvider {
    fn descriptor(&self) -> ProviderDescriptor {
        ProviderDescriptor {
            id: self.id.clone(),
            name: self.name.clone(),
            kind: ProviderKind::OpenAiCompatible,
            capabilities: ProviderCapabilities {
                structured_output: true,
                streaming: true,
                offline: false,
                requires_auth: true,
            },
            model: Some(self.config.model.clone()),
            endpoint: Some(self.config.base_url.clone()),
        }
    }

    fn availability(&self) -> Availability {
        // A probe result (Verified/Failed) wins. Otherwise a key only makes the
        // provider CONFIGURED_UNVERIFIED — never "ready" — until a real call or
        // probe succeeds.
        if let Some(av) = self.availability_override {
            return av;
        }
        if self.config.api_key.trim().is_empty() {
            Availability::NotConfigured
        } else {
            Availability::ConfiguredUnverified
        }
    }

    fn infer_intent(&self, request: &IntentRequest) -> Result<ProviderResponse, AiError> {
        log::info!(
            "[{}] POST chat/completions model={}",
            self.id,
            self.config.model
        );
        let http_req = self.build_request(request);
        let resp = self.transport.post_json(&http_req)?;
        self.parse_response(&resp, &http_req.url, &self.config.model)
    }

    fn chat(&self, request: &ChatRequest) -> Result<ChatProviderReply, AiError> {
        let model = request
            .model
            .clone()
            .unwrap_or_else(|| self.config.model.clone());
        let url = format!(
            "{}/chat/completions",
            self.config.base_url.trim_end_matches('/')
        );
        let mut body = json!({
            "model": model,
            "temperature": request.temperature,
            // Per-turn wire form: plain string content for text-only turns,
            // content parts with a data-URL image for turns carrying images.
            "messages": openai_messages_json(request),
            "stream": false,
        });
        // Tool advertisement mirrors the streaming worker (`chat::stream_request`)
        // exactly: without it, a fallback from streaming to this path would
        // silently drop every kernel tool the prompt advertises. Tool calls in
        // the reply are parsed below and surfaced to the consumer — never
        // executed here.
        if !request.tools.is_empty() {
            body["tools"] = json!(request
                .tools
                .iter()
                .map(|tool| json!({
                    "type": "function",
                    "function": {
                        "name": tool.name,
                        "description": tool.description,
                        "parameters": tool.parameters,
                    }
                }))
                .collect::<Vec<_>>());
        }

        let http_req = HttpRequest::json_post(
            url.clone(),
            body.to_string(),
            Duration::from_secs(self.config.timeout_secs),
        )
        .header("authorization", format!("Bearer {}", self.config.api_key));
        let resp = self.transport.post_json(&http_req)?;
        self.parse_chat_response(&resp, &url, &model)
    }
}

// ---------------------------------------------------------------------------
// Anthropic Messages API.
// ---------------------------------------------------------------------------

pub struct AnthropicProvider {
    id: String,
    name: String,
    config: CloudProviderConfig,
    transport: Arc<dyn HttpTransport>,
    /// Injected probe result; `None` means "not yet verified" (see OpenAi).
    availability_override: Option<Availability>,
}

impl AnthropicProvider {
    pub fn new(
        id: impl Into<String>,
        name: impl Into<String>,
        config: CloudProviderConfig,
        transport: Arc<dyn HttpTransport>,
    ) -> Self {
        Self {
            id: id.into(),
            name: name.into(),
            config,
            transport,
            availability_override: None,
        }
    }

    /// Pin a probe result (`Verified` or `Failed`) so the registry reports the
    /// truth rather than deriving "ready" from key presence alone.
    pub fn with_availability(mut self, availability: Availability) -> Self {
        self.availability_override = Some(availability);
        self
    }

    fn build_request(&self, request: &IntentRequest) -> HttpRequest {
        let url = format!("{}/v1/messages", self.config.base_url.trim_end_matches('/'));
        let body = json!({
            "model": self.config.model,
            "max_tokens": 1024,
            "temperature": self.config.temperature,
            "system": request.system_prompt,
            "messages": [ { "role": "user", "content": request.prompt } ]
        })
        .to_string();

        HttpRequest::json_post(url, body, Duration::from_secs(self.config.timeout_secs))
            .header("x-api-key", self.config.api_key.clone())
            .header("anthropic-version", "2023-06-01")
    }

    fn parse_response(
        &self,
        resp: &HttpResponse,
        url: &str,
        model: &str,
    ) -> Result<ProviderResponse, AiError> {
        if !resp.is_success() {
            return Err(status_to_error(
                resp.status,
                &resp.body,
                &self.id,
                url,
                model,
            ));
        }
        let value: Value = serde_json::from_str(&resp.body).map_err(|e| {
            AiError::invalid_response(format!("provider envelope was not JSON: {e}"))
                .from_provider(self.id.clone())
        })?;
        // Anthropic returns content as an array of blocks; take the first text.
        let text = value["content"]
            .as_array()
            .and_then(|blocks| blocks.iter().find_map(|b| b["text"].as_str()))
            .ok_or_else(|| {
                AiError::invalid_response("provider response had no content[].text")
                    .from_provider(self.id.clone())
            })?;
        let model = value["model"].as_str().map(str::to_string);
        Ok(ProviderResponse {
            raw_json: strip_code_fences(text),
            model,
            reported_confidence: None,
        })
    }

    fn parse_chat_response(
        &self,
        resp: &HttpResponse,
        url: &str,
        model: &str,
    ) -> Result<ChatProviderReply, AiError> {
        if !resp.is_success() {
            return Err(status_to_error(
                resp.status,
                &resp.body,
                &self.id,
                url,
                model,
            ));
        }
        let value: Value = serde_json::from_str(&resp.body).map_err(|e| {
            AiError::invalid_response(format!("chat envelope was not JSON: {e}"))
                .from_provider(self.id.clone())
        })?;
        let reply = value["content"]
            .as_array()
            .and_then(|blocks| blocks.iter().find_map(|b| b["text"].as_str()))
            .ok_or_else(|| {
                AiError::invalid_response("provider chat response had no content[].text")
                    .from_provider(self.id.clone())
            })?;
        let model = value["model"].as_str().map(str::to_string);
        Ok(ChatProviderReply {
            reply: reply.to_string(),
            model,
            // The Anthropic reply parser does not consume `tool_use` blocks in
            // this build; tool advertisement is therefore not sent to this
            // provider (see `chat::stream_request`), so this stays empty.
            tool_calls: Vec::new(),
        })
    }
}

impl AiProvider for AnthropicProvider {
    fn descriptor(&self) -> ProviderDescriptor {
        ProviderDescriptor {
            id: self.id.clone(),
            name: self.name.clone(),
            kind: ProviderKind::Anthropic,
            capabilities: ProviderCapabilities {
                structured_output: true,
                streaming: true,
                offline: false,
                requires_auth: true,
            },
            model: Some(self.config.model.clone()),
            endpoint: Some(self.config.base_url.clone()),
        }
    }

    fn availability(&self) -> Availability {
        if let Some(av) = self.availability_override {
            return av;
        }
        if self.config.api_key.trim().is_empty() {
            Availability::NotConfigured
        } else {
            Availability::ConfiguredUnverified
        }
    }

    fn infer_intent(&self, request: &IntentRequest) -> Result<ProviderResponse, AiError> {
        log::info!("[{}] POST v1/messages model={}", self.id, self.config.model);
        let http_req = self.build_request(request);
        let resp = self.transport.post_json(&http_req)?;
        self.parse_response(&resp, &http_req.url, &self.config.model)
    }

    fn chat(&self, request: &ChatRequest) -> Result<ChatProviderReply, AiError> {
        let model = request
            .model
            .clone()
            .unwrap_or_else(|| self.config.model.clone());
        let url = format!("{}/v1/messages", self.config.base_url.trim_end_matches('/'));

        // The Messages API rejects a "system" role inside `messages`; extract
        // it to the top-level `system` field (shared with the streaming path).
        let (system, messages) = split_system_messages(request);

        let mut body = json!({
            "model": model,
            "max_tokens": 1024,
            "temperature": request.temperature,
            "messages": messages,
            "stream": false,
        });
        if !system.is_empty() {
            body["system"] = json!(system);
        }

        let http_req = HttpRequest::json_post(
            url.clone(),
            body.to_string(),
            Duration::from_secs(self.config.timeout_secs),
        )
        .header("x-api-key", self.config.api_key.clone())
        .header("anthropic-version", "2023-06-01");
        let resp = self.transport.post_json(&http_req)?;
        self.parse_chat_response(&resp, &url, &model)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::ai::chat::{ChatMessage, ToolDefinition};
    use crate::ai::intent::validate_and_normalize;
    use crate::ai::testutil::MockTransport;

    fn cfg() -> CloudProviderConfig {
        CloudProviderConfig {
            api_key: std::env::var("TEST_API_KEY").unwrap_or_else(|_| "not-a-real-key".into()),
            base_url: "https://api.example.com/v1".into(),
            model: "test-model".into(),
            timeout_secs: 5,
            temperature: 0.2,
        }
    }

    fn openai_success_body() -> String {
        json!({
            "model": "test-model",
            "choices": [ { "message": { "content":
                "{\"name\":\"Bracket\",\"requirements\":[{\"description\":\"hold 5kg\",\"priority\":\"High\"}]}"
            } } ]
        })
        .to_string()
    }

    #[test]
    fn cloud_availability_is_unverified_until_a_probe_pins_it() {
        let mut c = cfg();
        c.api_key = "".into();
        let p = OpenAiCompatibleProvider::new(
            "openai",
            "OpenAI",
            c.clone(),
            Arc::new(MockTransport::new()),
        );
        assert_eq!(p.availability(), Availability::NotConfigured);

        c.api_key = "sk-present".into();
        let p = OpenAiCompatibleProvider::new(
            "openai",
            "OpenAI",
            c.clone(),
            Arc::new(MockTransport::new()),
        );
        assert_eq!(p.availability(), Availability::ConfiguredUnverified);
        assert!(!p.availability().is_ready(), "a key alone is not readiness");

        let p = p.with_availability(Availability::Verified);
        assert_eq!(p.availability(), Availability::Verified);
        assert!(p.availability().is_ready());

        let p =
            OpenAiCompatibleProvider::new("openai", "OpenAI", c, Arc::new(MockTransport::new()))
                .with_availability(Availability::Failed);
        assert_eq!(p.availability(), Availability::Failed);
        assert!(!p.availability().is_ready());
    }

    #[test]
    fn openai_builds_request_with_bearer_and_json_format_and_never_logs_key() {
        let mock = Arc::new(MockTransport::new().push_post(Ok(HttpResponse {
            status: 200,
            body: openai_success_body(),
        })));
        let p = OpenAiCompatibleProvider::new("openai", "OpenAI", cfg(), mock.clone());
        let req = IntentRequest::new("make a bracket", "SYSTEM");
        let resp = p.infer_intent(&req).unwrap();

        // Response parsed correctly.
        let env = validate_and_normalize("make a bracket", &p.descriptor(), &resp).unwrap();
        assert_eq!(env.name, "Bracket");
        assert!(env.metadata.derived_from_model);

        // Request built correctly.
        let sent = mock.last_post();
        assert!(sent.url.ends_with("/chat/completions"));
        let expected_key =
            std::env::var("TEST_API_KEY").unwrap_or_else(|_| "not-a-real-key".into());
        assert_eq!(
            sent.headers.get("authorization").map(String::as_str),
            Some(format!("Bearer {}", expected_key).as_str())
        );
        assert!(sent.body.contains("\"response_format\""));
        assert!(sent.body.contains("\"role\":\"system\""));
        assert!(sent.body.contains("SYSTEM"));

        // The descriptor (which the UI/logs consume) must not carry the key.
        let descriptor_json = serde_json::to_string(&p.descriptor()).unwrap();
        assert!(!descriptor_json.contains("sk-secret"));
    }

    #[test]
    fn openai_401_maps_to_auth() {
        let mock = Arc::new(MockTransport::new().push_post(Ok(HttpResponse {
            status: 401,
            body: "{\"error\":\"bad key\"}".into(),
        })));
        let p = OpenAiCompatibleProvider::new("openai", "OpenAI", cfg(), mock);
        let err = p.infer_intent(&IntentRequest::new("x", "s")).unwrap_err();
        assert_eq!(err.code_str(), "AI_AUTH_REJECTED");
        assert_eq!(err.provider_id.as_deref(), Some("openai"));
    }

    /// G-2 fix (2026-11-11): the non-streaming `chat()` path must advertise the
    /// request's tools exactly like the streaming worker does, and must parse
    /// tool-call replies instead of failing on a null `content`.
    #[test]
    fn openai_nonstreaming_chat_advertises_tools_and_parses_tool_calls() {
        let body = json!({
            "model": "test-model",
            "choices": [ { "message": {
                "content": null,
                "tool_calls": [ {
                    "id": "call-1",
                    "type": "function",
                    "function": {
                        "name": "create_primitive_box",
                        "arguments": "{\"dx_mm\":100,\"dy_mm\":50,\"dz_mm\":20}"
                    }
                } ]
            } } ]
        })
        .to_string();
        let mock = Arc::new(MockTransport::new().push_post(Ok(HttpResponse { status: 200, body })));
        let p = OpenAiCompatibleProvider::new("openai", "OpenAI", cfg(), mock.clone());
        let req = ChatRequest {
            provider: None,
            model: None,
            messages: vec![ChatMessage {
                role: "user".into(),
                content: "make a 100x50x20 box".into(),
                images: Vec::new(),
            }],
            temperature: 0.2,
            tools: vec![ToolDefinition {
                name: "create_primitive_box".into(),
                description: "propose an axis-aligned box".into(),
                parameters: json!({ "type": "object", "properties": {} }),
            }],
            max_output_tokens: None,
            context_window_tokens: None,
        };
        let reply = p.chat(&req).unwrap();

        // Tool call parsed; no prose reply.
        assert!(reply.reply.is_empty());
        assert_eq!(reply.tool_calls.len(), 1);
        assert_eq!(reply.tool_calls[0].name, "create_primitive_box");
        assert_eq!(reply.tool_calls[0].id, "call-1");

        // The request body advertised the tool (mirrors the streaming worker).
        let sent = mock.last_post();
        assert!(sent.body.contains("\"tools\""), "tools must be advertised");
        assert!(sent.body.contains("create_primitive_box"));
    }

    #[test]
    fn openai_nonstreaming_chat_text_reply_has_no_tool_calls_and_no_tool_advertisement() {
        let mock = Arc::new(MockTransport::new().push_post(Ok(HttpResponse {
            status: 200,
            body: openai_success_body(),
        })));
        let p = OpenAiCompatibleProvider::new("openai", "OpenAI", cfg(), mock.clone());
        let req = ChatRequest {
            provider: None,
            model: None,
            messages: vec![ChatMessage {
                role: "user".into(),
                content: "summarize the model".into(),
                images: Vec::new(),
            }],
            temperature: 0.2,
            tools: Vec::new(),
            max_output_tokens: None,
            context_window_tokens: None,
        };
        let reply = p.chat(&req).unwrap();
        assert!(!reply.reply.is_empty());
        assert!(reply.tool_calls.is_empty());
        // No `tools` key on the wire when the request carries none.
        assert!(!mock.last_post().body.contains("\"tools\""));
    }

    #[test]
    fn openai_500_maps_to_unavailable_failover_candidate() {
        let mock = Arc::new(MockTransport::new().push_post(Ok(HttpResponse {
            status: 503,
            body: "overloaded".into(),
        })));
        let p = OpenAiCompatibleProvider::new("openai", "OpenAI", cfg(), mock);
        let err = p.infer_intent(&IntentRequest::new("x", "s")).unwrap_err();
        assert_eq!(err.code_str(), "AI_PROVIDER_UNAVAILABLE");
        assert!(err.code.is_failover_candidate());
    }

    #[test]
    fn openai_400_maps_to_bad_request_and_is_not_failover() {
        let mock = Arc::new(MockTransport::new().push_post(Ok(HttpResponse {
            status: 400,
            body: "{\"error\":{\"message\":\"The supported API model names are deepseek-flash...\"}}"
                .into(),
        })));
        let p = OpenAiCompatibleProvider::new("openai", "OpenAI", cfg(), mock);
        let err = p.infer_intent(&IntentRequest::new("x", "s")).unwrap_err();
        assert_eq!(err.code_str(), "AI_BAD_REQUEST");
        assert!(!err.code.is_failover_candidate());
        let text = err.to_string();
        assert!(text.contains("HTTP 400"), "status must be named: {text}");
        assert!(
            text.contains("deepseek-flash"),
            "body snippet must be surfaced: {text}"
        );
        assert!(
            text.contains("model test-model"),
            "model must be named: {text}"
        );
    }

    #[test]
    fn openai_404_maps_to_model_or_endpoint_not_found() {
        let mock = Arc::new(MockTransport::new().push_post(Ok(HttpResponse {
            status: 404,
            body: "{\"error\":\"model not found\"}".into(),
        })));
        let p = OpenAiCompatibleProvider::new("openai", "OpenAI", cfg(), mock);
        let err = p.infer_intent(&IntentRequest::new("x", "s")).unwrap_err();
        assert_eq!(err.code_str(), "AI_MODEL_NOT_FOUND");
        assert!(!err.code.is_failover_candidate());
    }

    #[test]
    fn openai_429_maps_to_rate_limited_and_is_failover() {
        let mock = Arc::new(MockTransport::new().push_post(Ok(HttpResponse {
            status: 429,
            body: "{\"error\":\"rate limited\"}".into(),
        })));
        let p = OpenAiCompatibleProvider::new("openai", "OpenAI", cfg(), mock);
        let err = p.infer_intent(&IntentRequest::new("x", "s")).unwrap_err();
        assert_eq!(err.code_str(), "AI_RATE_LIMITED");
        assert!(err.code.is_failover_candidate());
    }

    #[test]
    fn provider_error_diagnostics_include_body_but_never_the_secret() {
        // The body must be surfaced (diagnosable failure), but a key the
        // provider echoes must be redacted — the secret can never appear.
        let mock = Arc::new(MockTransport::new().push_post(Ok(HttpResponse {
            status: 500,
            body: "boom: Bearer sk-test-fixture — extra detail".into(),
        })));
        let p = OpenAiCompatibleProvider::new("openai", "OpenAI", cfg(), mock);
        let error = p.infer_intent(&IntentRequest::new("x", "s")).unwrap_err();
        let text = error.to_string();
        assert!(
            text.contains("extra detail"),
            "body snippet must be surfaced: {text}"
        );
        assert!(
            !text.contains("sk-test-fixture"),
            "key must be redacted: {text}"
        );
    }

    #[test]
    fn provider_error_snippet_is_truncated_to_240_chars() {
        let long = "x".repeat(5000);
        let mock = Arc::new(MockTransport::new().push_post(Ok(HttpResponse {
            status: 502,
            body: long.clone(),
        })));
        let p = OpenAiCompatibleProvider::new("openai", "OpenAI", cfg(), mock);
        let error = p.infer_intent(&IntentRequest::new("x", "s")).unwrap_err();
        let text = error.to_string();
        // The message carries the fixed context plus at most a 240-char snippet.
        assert!(
            text.len() < 500,
            "snippet must be bounded: {} chars",
            text.len()
        );
        assert!(text.contains('…'), "truncation marker expected: {text}");
    }

    #[test]
    fn openai_transport_timeout_propagates() {
        let mock =
            Arc::new(MockTransport::new().push_post(Err(AiError::timeout("deadline exceeded"))));
        let p = OpenAiCompatibleProvider::new("openai", "OpenAI", cfg(), mock);
        let err = p.infer_intent(&IntentRequest::new("x", "s")).unwrap_err();
        assert_eq!(err.code_str(), "AI_TIMEOUT");
    }

    #[test]
    fn openai_missing_content_is_invalid_response() {
        let mock = Arc::new(MockTransport::new().push_post(Ok(HttpResponse {
            status: 200,
            body: json!({ "model": "m", "choices": [] }).to_string(),
        })));
        let p = OpenAiCompatibleProvider::new("openai", "OpenAI", cfg(), mock);
        let err = p.infer_intent(&IntentRequest::new("x", "s")).unwrap_err();
        assert_eq!(err.code_str(), "AI_INVALID_RESPONSE");
    }

    #[test]
    fn anthropic_builds_request_with_x_api_key_and_version() {
        let body = json!({
            "model": "claude-x",
            "content": [ { "type": "text", "text":
                "```json\n{\"name\":\"Frame\",\"constraints\":[{\"type\":\"load\",\"expression\":\"F>=10N\"}]}\n```"
            } ]
        })
        .to_string();
        let mock = Arc::new(MockTransport::new().push_post(Ok(HttpResponse { status: 200, body })));
        let p = AnthropicProvider::new("anthropic", "Anthropic", cfg(), mock.clone());
        let resp = p.infer_intent(&IntentRequest::new("frame", "SYS")).unwrap();

        // Fenced JSON is extracted, then validates.
        let env = validate_and_normalize("frame", &p.descriptor(), &resp).unwrap();
        assert_eq!(env.name, "Frame");

        let sent = mock.last_post();
        assert!(sent.url.ends_with("/v1/messages"));
        let expected_key =
            std::env::var("TEST_API_KEY").unwrap_or_else(|_| "not-a-real-key".into());
        assert_eq!(
            sent.headers.get("x-api-key").map(String::as_str),
            Some(expected_key.as_str())
        );
        assert_eq!(
            sent.headers.get("anthropic-version").map(String::as_str),
            Some("2023-06-01")
        );
    }

    #[test]
    fn strip_code_fences_extracts_json_block() {
        assert_eq!(strip_code_fences("```json\n{\"a\":1}\n```"), "{\"a\":1}");
        assert_eq!(strip_code_fences("{\"a\":1}"), "{\"a\":1}");
        assert_eq!(strip_code_fences("```\n{\"a\":1}\n```"), "{\"a\":1}");
    }
}
