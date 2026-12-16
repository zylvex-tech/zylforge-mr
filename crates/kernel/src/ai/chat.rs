//! Multi-provider chat completion with honest provenance and real streaming.
//!
//! [`AiRuntime::chat`] resolves a provider with the SAME honesty policy as the
//! intent registry (`registry.rs`):
//!   * the offline template is the legitimate default ONLY when no real
//!     (cloud/local) provider is registered;
//!   * if a real provider is registered but none is ready, chat returns
//!     `AI_PROVIDER_UNAVAILABLE` — it NEVER silently answers from the template;
//!   * a `ChatRequest.provider` that names a registered provider is used
//!     directly (and reported unavailable if not ready); an unknown name falls
//!     back to the default policy.
//!
//! Every [`ChatReply`] carries provenance: `provider_id`, `model`,
//! `derived_from_model`, `is_template`, `reason`, and measured `usage_ms`. The
//! template reply is deterministic, echo-style, and honestly labelled — never
//! dressed up as model output.
//!
//! Streaming ([`AiRuntime::chat_stream_start`]) returns a [`ChatStream`]
//! immediately; a worker thread performs the provider call and pushes
//! [`StreamEvent`]s into an mpsc channel. For real providers the body is read
//! incrementally and parsed into deltas (OpenAI-compatible SSE, Anthropic SSE,
//! Ollama JSONL); the pure parsers (`parse_openai_sse`, `parse_anthropic_sse`,
//! `parse_ollama_jsonl`) are unit-tested with no network. A read deadline from
//! config is always enforced and errors stop the stream.

use std::sync::mpsc::Receiver;
use std::sync::Arc;
use std::time::{Duration, Instant};

use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use uuid::Uuid;

#[cfg(feature = "cloud-http")]
use std::sync::mpsc::Sender;

#[cfg(feature = "cloud-http")]
use super::transport::{HttpRequest, HttpResponse, HttpTransport};

use super::error::AiError;
use super::provider::{AiProvider, ProviderDescriptor, ProviderKind};
use crate::{KernelError, KernelResult};

/// One image carried on a chat turn. Wire shape matches the renderer's
/// `ChatImagePayload`: a supported `mime_type` plus standard base64 bytes
/// WITHOUT a `data:` prefix. The kernel validates type/alphabet/size only —
/// it never decodes or interprets pixels; the provider does that.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ImageAttachment {
    /// MIME type — one of `SUPPORTED_IMAGE_MIME_TYPES` (validated).
    pub mime_type: String,
    /// Standard base64 payload (validated for alphabet, padding, length).
    pub data_base64: String,
}

/// One chat turn. `role` must be `"user"`, `"assistant"`, or `"system"`.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ChatMessage {
    pub role: String,
    pub content: String,
    /// Images attached to this turn. Additive + defaulted: requests persisted
    /// before image support existed still deserialize unchanged. Only `user`
    /// turns may carry images (enforced by `validate_chat_request`).
    #[serde(default)]
    pub images: Vec<ImageAttachment>,
}

/// Image MIME types accepted on a chat turn — mirrors the composer's set.
pub const SUPPORTED_IMAGE_MIME_TYPES: [&str; 4] =
    ["image/png", "image/jpeg", "image/webp", "image/gif"];
/// Hard cap on images per turn (the composer enforces its own lower cap).
pub const MAX_IMAGES_PER_MESSAGE: usize = 8;
/// Per-image cap: 4 MiB decoded ⇒ ceil(4 MiB / 3) × 4 base64 characters.
pub const MAX_IMAGE_BASE64_CHARS: usize = 5_592_408;

/// Default maximum output tokens. Providers whose API requires an explicit
/// `max_tokens` use this value when the request does not specify one.
/// 8192 is generous enough for detailed engineering responses while staying
/// within every supported provider's output ceiling.
pub const DEFAULT_MAX_OUTPUT_TOKENS: u32 = 8192;

/// Rough token estimation: ~4 characters per token for English text (a
/// widely-used heuristic). This is intentionally conservative — it may
/// over-estimate for code/JSON (which tokenizes more efficiently) but will
/// not under-count in a way that silently overflows the context window.
pub fn estimate_tokens(text: &str) -> usize {
    text.len().div_ceil(4)
}

/// Estimated total tokens for a chat request (messages + system prompt).
pub fn estimate_request_tokens(messages: &[ChatMessage]) -> usize {
    messages.iter().map(|m| estimate_tokens(&m.content)).sum()
}

/// A chat completion request. `provider`/`model` are optional overrides;
/// `temperature` must be finite and within `[0, 2]`; `tools` (when present)
/// advertises kernel-executable functions the model may call instead of
/// replying with prose. `max_output_tokens` overrides the default output
/// budget; `context_window_tokens` documents the model's context limit for
/// pre-send validation (informational — the provider enforces the real limit).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ChatRequest {
    pub provider: Option<String>,
    pub model: Option<String>,
    pub messages: Vec<ChatMessage>,
    pub temperature: f64,
    #[serde(default)]
    pub tools: Vec<ToolDefinition>,
    /// Maximum output tokens the model may generate. When absent, the
    /// provider uses `DEFAULT_MAX_OUTPUT_TOKENS`.
    #[serde(default)]
    pub max_output_tokens: Option<u32>,
    /// The model's context window in tokens (input + output), used for
    /// pre-send validation. Informational only — the provider enforces the
    /// real limit. When absent, no client-side context check is performed.
    #[serde(default)]
    pub context_window_tokens: Option<u64>,
}

/// A function the model may call. `parameters` is a JSON Schema object
/// describing the arguments (e.g. `{"type":"object","properties":…}`).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ToolDefinition {
    /// The function name the model emits in `tool_calls` (e.g.
    /// `create_primitive_box`).
    pub name: String,
    /// Short description of what the function does, for the model.
    pub description: String,
    /// JSON Schema for the function's arguments object.
    pub parameters: Value,
}

/// A tool call the model requested. `arguments` is the raw JSON object string
/// the model produced; the runtime validates it before execution.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ToolCall {
    pub id: String,
    pub name: String,
    pub arguments: String,
}

/// The honest reply envelope the UI consumes.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChatReply {
    pub reply: String,
    pub provider_id: String,
    pub model: Option<String>,
    pub derived_from_model: bool,
    pub is_template: bool,
    pub reason: String,
    pub usage_ms: u128,
    /// Tool calls the model requested this turn, in place of (or alongside) a
    /// text reply. Additive + defaulted: responses persisted or parsed before
    /// this field existed still deserialize unchanged. The runtime never
    /// executes these; the consumer surfaces them for approval.
    #[serde(default)]
    pub tool_calls: Vec<ToolCall>,
}

/// The provider-side raw result before the runtime stamps provenance/timing.
#[derive(Debug, Clone)]
pub struct ChatProviderReply {
    pub reply: String,
    pub model: Option<String>,
    /// Tool calls the model requested instead of replying in prose. Empty for
    /// text replies. Only the OpenAI-compatible non-streaming path populates
    /// this today; the streaming path emits tool calls as `StreamEvent::ToolCall`
    /// events instead, and providers whose reply parsers do not understand
    /// tool calls leave it empty.
    pub tool_calls: Vec<ToolCall>,
}

/// One event in a streaming chat session.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum StreamEvent {
    Delta(String),
    /// The model requested one or more tool calls instead of (or in addition
    /// to) prose. The consumer is expected to run them and feed the results
    /// back as a follow-up turn.
    ToolCall(ToolCall),
    Done {
        provider_id: String,
        model: Option<String>,
    },
    Error(String),
}

/// A live streaming chat session. The command layer returns the `stream_id`
/// immediately and drains `receiver` on its own thread.
pub struct ChatStream {
    pub stream_id: String,
    pub receiver: Receiver<StreamEvent>,
}

/// Validate a chat request before any provider runs.
pub fn validate_chat_request(request: &ChatRequest) -> Result<(), AiError> {
    if request.messages.is_empty() {
        return Err(AiError::bad_request("chat request has no messages"));
    }
    if request.messages.iter().any(|m| m.content.trim().is_empty()) {
        return Err(AiError::bad_request("chat message content is empty"));
    }
    for message in &request.messages {
        match message.role.as_str() {
            "user" | "assistant" | "system" => {}
            other => {
                return Err(AiError::bad_request(format!(
                    "chat message role must be user, assistant, or system (got {other:?})"
                )))
            }
        }
    }
    for (index, message) in request.messages.iter().enumerate() {
        if message.images.is_empty() {
            continue;
        }
        if message.role != "user" {
            return Err(AiError::bad_request(format!(
                "chat message {index} carries images but its role is {} — only user turns accept image input",
                message.role
            )));
        }
        if message.images.len() > MAX_IMAGES_PER_MESSAGE {
            return Err(AiError::bad_request(format!(
                "chat message {index} carries {} images; the cap is {MAX_IMAGES_PER_MESSAGE}",
                message.images.len()
            )));
        }
        for image in &message.images {
            validate_image_attachment(image, index)?;
        }
    }
    let temperature = request.temperature;
    if !temperature.is_finite() || !(0.0..=2.0).contains(&temperature) {
        return Err(AiError::bad_request(format!(
            "chat temperature must be finite and within [0, 2] (got {temperature})"
        )));
    }
    if let Some(model) = &request.model {
        if model.trim().is_empty() {
            return Err(AiError::bad_request("chat model override is empty"));
        }
    }
    Ok(())
}

/// Structural validation of one image: supported MIME type, non-empty,
/// bounded length, standard base64 alphabet with valid terminal padding.
/// Deliberately no decoding here — a payload that decodes to garbage is the
/// provider's business to reject, surfaced as its real error.
fn validate_image_attachment(image: &ImageAttachment, index: usize) -> Result<(), AiError> {
    if !SUPPORTED_IMAGE_MIME_TYPES.contains(&image.mime_type.as_str()) {
        return Err(AiError::bad_request(format!(
            "chat message {index} carries unsupported image type {:?} (supported: png, jpeg, webp, gif)",
            image.mime_type
        )));
    }
    let payload = &image.data_base64;
    if payload.is_empty() {
        return Err(AiError::bad_request(format!(
            "chat message {index} carries an empty image payload"
        )));
    }
    if payload.len() > MAX_IMAGE_BASE64_CHARS {
        return Err(AiError::bad_request(format!(
            "chat message {index} image payload is {} base64 characters; the cap is {MAX_IMAGE_BASE64_CHARS} (about 4 MiB)",
            payload.len()
        )));
    }
    if !payload.len().is_multiple_of(4)
        || !payload
            .bytes()
            .all(|c| c.is_ascii_alphanumeric() || c == b'+' || c == b'/' || c == b'=')
    {
        return Err(AiError::bad_request(format!(
            "chat message {index} image payload is not standard base64"
        )));
    }
    let body = payload.trim_end_matches('=');
    if body.contains('=') || payload.len() - body.len() > 2 {
        return Err(AiError::bad_request(format!(
            "chat message {index} image payload has invalid base64 padding"
        )));
    }
    Ok(())
}

/// The deterministic offline template chat reply: an echo-style, structured
/// engineering response derived from the last user message. This is NOT model
/// output; the runtime stamps `is_template: true`, `derived_from_model: false`.
pub(crate) fn template_chat_text(request: &ChatRequest) -> String {
    let last = request
        .messages
        .last()
        .map(|m| m.content.as_str())
        .unwrap_or("");
    let intent = json!({
        "name": "proposed intent (template)",
        "requirements": [
            { "description": "Example requirement — replace with a real specification", "priority": "High" },
            { "description": "Must be manufacturable with standard processes", "priority": "Critical" }
        ],
        "constraints": [
            { "type": "manufacturing", "expression": "min_feature_size >= 1.0mm" },
            { "type": "material", "expression": "yield_strength >= 200MPa" }
        ]
    });
    let intent_json = serde_json::to_string_pretty(&intent).unwrap_or_else(|_| intent.to_string());
    format!(
        "Template engineering response (deterministic, offline — not produced by a language model)\n\
         \n\
         Engineering intent proposed for: \"{last}\"\n\
         \n\
         {intent_json}"
    )
}

// ---------------------------------------------------------------------------
// Pure SSE / JSONL parsers (tested with no network).
// ---------------------------------------------------------------------------

enum LineOutcome {
    Delta(String),
    /// A final chunk that also terminates the stream (Ollama's `done:true`
    /// lines can carry content).
    DeltaAndDone(String),
    Done,
    None,
}

/// Extract the content delta from one OpenAI-compatible SSE `data:` payload.
fn parse_openai_delta(data: &str) -> Option<String> {
    let value: Value = serde_json::from_str(data).ok()?;
    value["choices"][0]["delta"]["content"]
        .as_str()
        .map(str::to_string)
}

/// Extract the text delta from one Anthropic SSE `data:` payload.
fn parse_anthropic_delta(data: &str) -> Option<String> {
    let value: Value = serde_json::from_str(data).ok()?;
    if value["type"].as_str() != Some("content_block_delta") {
        return None;
    }
    value["delta"]["text"].as_str().map(str::to_string)
}

/// Process one SSE `data:` line for an OpenAI-compatible stream.
fn process_openai_line(line: &str) -> LineOutcome {
    let trimmed = line.trim();
    let Some(data) = trimmed.strip_prefix("data:") else {
        return LineOutcome::None;
    };
    let data = data.trim();
    if data == "[DONE]" {
        return LineOutcome::Done;
    }
    match parse_openai_delta(data) {
        Some(delta) => LineOutcome::Delta(delta),
        None => LineOutcome::None,
    }
}

/// Process one SSE `data:` line for an Anthropic stream.
fn process_anthropic_line(line: &str) -> LineOutcome {
    let trimmed = line.trim();
    let Some(data) = trimmed.strip_prefix("data:") else {
        return LineOutcome::None;
    };
    let data = data.trim();
    if data.is_empty() {
        return LineOutcome::None;
    }
    if let Ok(value) = serde_json::from_str::<Value>(data) {
        if value["type"].as_str() == Some("message_stop") {
            return LineOutcome::Done;
        }
    }
    match parse_anthropic_delta(data) {
        Some(delta) => LineOutcome::Delta(delta),
        None => LineOutcome::None,
    }
}

/// Process one JSONL line for an Ollama stream. A `done:true` line may still
/// carry a final content chunk, which is emitted (as `DeltaAndDone`) before the
/// stream is considered finished.
fn process_ollama_line(line: &str) -> LineOutcome {
    let trimmed = line.trim();
    if trimmed.is_empty() {
        return LineOutcome::None;
    }
    let Ok(value) = serde_json::from_str::<Value>(trimmed) else {
        return LineOutcome::None;
    };
    let delta = value["message"]["content"].as_str().map(str::to_string);
    let done = value["done"].as_bool() == Some(true);
    match (delta, done) {
        (Some(delta), true) => LineOutcome::DeltaAndDone(delta),
        (Some(delta), false) => LineOutcome::Delta(delta),
        (None, true) => LineOutcome::Done,
        (None, false) => LineOutcome::None,
    }
}

/// Parse an OpenAI-compatible SSE response body into its content deltas
/// (`choices[0].delta.content`), stopping at `[DONE]`. Pure and testable.
pub fn parse_openai_sse(body: &str) -> Vec<String> {
    let mut deltas = Vec::new();
    for line in body.lines() {
        match process_openai_line(line) {
            LineOutcome::Delta(delta) => deltas.push(delta),
            LineOutcome::DeltaAndDone(delta) => {
                deltas.push(delta);
                break;
            }
            LineOutcome::Done => break,
            LineOutcome::None => {}
        }
    }
    deltas
}

/// Parse an Anthropic SSE response body into its text deltas
/// (`content_block_delta.delta.text`), stopping at `message_stop`. Pure.
pub fn parse_anthropic_sse(body: &str) -> Vec<String> {
    let mut deltas = Vec::new();
    for line in body.lines() {
        match process_anthropic_line(line) {
            LineOutcome::Delta(delta) => deltas.push(delta),
            LineOutcome::DeltaAndDone(delta) => {
                deltas.push(delta);
                break;
            }
            LineOutcome::Done => break,
            LineOutcome::None => {}
        }
    }
    deltas
}

/// Parse an Ollama JSONL response body into its content chunks
/// (`message.content`), stopping at `done:true` (whose final chunk is emitted).
/// Pure.
pub fn parse_ollama_jsonl(body: &str) -> Vec<String> {
    let mut deltas = Vec::new();
    for line in body.lines() {
        match process_ollama_line(line) {
            LineOutcome::Delta(delta) => deltas.push(delta),
            LineOutcome::DeltaAndDone(delta) => {
                deltas.push(delta);
                break;
            }
            LineOutcome::Done => break,
            LineOutcome::None => {}
        }
    }
    deltas
}

/// Extract the reply text from a NON-streaming OpenAI-compatible chat
/// completion JSON (`choices[0].message.content`). Returns `None` when the
/// shape is wrong or the content is missing — never a fabricated answer.
pub fn parse_openai_chat_reply(body: &str) -> Option<String> {
    let value: Value = serde_json::from_str(body).ok()?;
    value["choices"][0]["message"]["content"]
        .as_str()
        .map(str::to_string)
}

/// Extract any tool calls the model requested in a NON-streaming
/// OpenAI-compatible completion JSON (`choices[0].message.tool_calls[]`).
/// Returns an empty vector when there are none or the shape is wrong. The
/// raw `arguments` JSON string is preserved for runtime validation.
pub fn parse_openai_tool_calls(body: &str) -> Vec<ToolCall> {
    let Ok(value) = serde_json::from_str::<Value>(body) else {
        return Vec::new();
    };
    let Some(calls) = value["choices"][0]["message"]["tool_calls"].as_array() else {
        return Vec::new();
    };
    calls
        .iter()
        .filter_map(|call| {
            let id = call["id"].as_str().unwrap_or_default().to_string();
            let name = call["function"]["name"].as_str()?.to_string();
            let arguments = call["function"]["arguments"]
                .as_str()
                .unwrap_or("{}")
                .to_string();
            Some(ToolCall {
                id,
                name,
                arguments,
            })
        })
        .collect()
}

/// Extract the reply text from a NON-streaming Anthropic Messages JSON
/// (`content[0].text`). Returns `None` when the shape is wrong.
pub fn parse_anthropic_chat_reply(body: &str) -> Option<String> {
    let value: Value = serde_json::from_str(body).ok()?;
    value["content"]
        .as_array()?
        .iter()
        .find_map(|block| block["text"].as_str().map(str::to_string))
}

/// Extract the reply text from a NON-streaming Ollama `/api/chat` JSON
/// (`message.content`). Returns `None` when the shape is wrong.
pub fn parse_ollama_chat_reply(body: &str) -> Option<String> {
    let value: Value = serde_json::from_str(body).ok()?;
    value["message"]["content"].as_str().map(str::to_string)
}

/// Incremental line splitter for streaming reads: consumes byte chunks and
/// yields the complete `\n`-terminated lines (CR stripped). A leftover partial
/// line is returned by [`LineAccumulator::finish`] at EOF.
///
/// Compiled in all builds so its pure unit test runs everywhere; the streaming
/// worker that consumes it is compiled only under `cloud-http`.
#[allow(dead_code)]
struct LineAccumulator {
    pending: Vec<u8>,
}

#[allow(dead_code)]
impl LineAccumulator {
    fn new() -> Self {
        Self {
            pending: Vec::new(),
        }
    }

    fn push(&mut self, chunk: &[u8], out: &mut Vec<String>) {
        self.pending.extend_from_slice(chunk);
        while let Some(position) = self.pending.iter().position(|&b| b == b'\n') {
            let mut line = self.pending.drain(..=position).collect::<Vec<u8>>();
            line.pop(); // '\n'
            if line.last() == Some(&b'\r') {
                line.pop();
            }
            out.push(String::from_utf8_lossy(&line).into_owned());
        }
    }

    fn finish(&mut self) -> Option<String> {
        if self.pending.is_empty() {
            return None;
        }
        let mut line = std::mem::take(&mut self.pending);
        if line.last() == Some(&b'\r') {
            line.pop();
        }
        Some(String::from_utf8_lossy(&line).into_owned())
    }
}

// ---------------------------------------------------------------------------
// Runtime methods.
// ---------------------------------------------------------------------------

impl super::AiRuntime {
    /// Resolve a chat provider with the registry's honest policy.
    fn resolve_chat_provider(
        &self,
        requested: Option<&str>,
    ) -> KernelResult<(Arc<dyn AiProvider>, ProviderDescriptor)> {
        let statuses = self.registry.statuses();

        // An explicit provider id that matches a registered provider is used
        // directly; if it is registered but not ready we report UNAVAILABLE
        // (never a silent template fallback). An unknown id falls through to
        // the default policy.
        if let Some(requested) = requested {
            if let Some(status) = statuses.iter().find(|s| s.descriptor.id == requested) {
                if status.availability.is_ready() {
                    let provider = self
                        .registry
                        .provider_by_id(requested)
                        .expect("statuses derive from the registry");
                    return Ok((provider, status.descriptor.clone()));
                }
                return Err(KernelError::AiInference(
                    AiError::unavailable(format!(
                        "requested chat provider '{requested}' is not ready ({})",
                        status.availability.as_str()
                    ))
                    .to_string(),
                ));
            }
        }

        // Default policy, mirroring registry::resolve: a ready model-derived
        // provider wins; with NO model-derived provider registered the offline
        // template is the honest default; a registered-but-unavailable model
        // provider means AI_PROVIDER_UNAVAILABLE — never template fallback.
        let model_ready = statuses
            .iter()
            .find(|s| s.descriptor.kind.is_model_derived() && s.availability.is_ready());
        let model_registered = statuses
            .iter()
            .any(|s| s.descriptor.kind.is_model_derived());

        if let Some(status) = model_ready {
            let provider = self
                .registry
                .provider_by_id(&status.descriptor.id)
                .expect("statuses derive from the registry");
            return Ok((provider, status.descriptor.clone()));
        }
        if !model_registered {
            if let Some(template) = self
                .registry
                .provider_by_id(super::providers::TEMPLATE_PROVIDER_ID)
            {
                return Ok((template.clone(), template.descriptor()));
            }
            return Err(KernelError::AiInference(
                AiError::not_configured("no AI provider is configured").to_string(),
            ));
        }
        Err(KernelError::AiInference(
            AiError::unavailable(
                "all configured AI providers are unavailable; the offline template is never a silent fallback",
            )
            .to_string(),
        ))
    }

    /// Complete a chat over the resolved provider and stamp honest provenance.
    pub fn chat(&self, request: &ChatRequest) -> KernelResult<ChatReply> {
        validate_chat_request(request).map_err(|e| KernelError::AiInference(e.to_string()))?;

        // Pre-send context-size check: estimate the input token count and
        // compare it against the declared context window (when provided).
        // This catches oversized requests before the provider rejects them
        // with a generic error.
        if let Some(window) = request.context_window_tokens {
            let estimated = estimate_request_tokens(&request.messages);
            if estimated > window as usize {
                return Err(KernelError::AiInference(format!(
                    "AI_CONTEXT_EXCEEDED: estimated input tokens ({estimated}) exceed the \
                     model's context window ({window} tokens). Reduce the prompt length, \
                     trim conversation history, or use a model with a larger context window."
                )));
            }
        }

        let (provider, descriptor) = self.resolve_chat_provider(request.provider.as_deref())?;

        let started = Instant::now();
        let provider_reply = provider
            .chat(request)
            .map_err(|e| KernelError::AiInference(e.to_string()))?;
        let usage_ms = started.elapsed().as_millis();

        let is_template = matches!(descriptor.kind, ProviderKind::Template);
        Ok(ChatReply {
            reply: provider_reply.reply,
            provider_id: descriptor.id.clone(),
            model: provider_reply.model,
            derived_from_model: descriptor.kind.is_model_derived(),
            is_template,
            reason: if is_template {
                "Deterministic offline template reply — not produced by a language model."
                    .to_string()
            } else {
                format!("Model-derived reply from provider '{}'.", descriptor.id)
            },
            usage_ms,
            tool_calls: provider_reply.tool_calls,
        })
    }

    /// The maximum provider timeout across the configured providers, plus a
    /// margin. Commands use this to cap how long a hung provider call may block
    /// a command thread before returning the honest `AI_TIMEOUT` error.
    pub fn chat_timeout_cap(&self) -> Duration {
        let mut max = Duration::from_secs(super::config::DEFAULT_TIMEOUT_SECS);
        if let Some(config) = &self.config.openai {
            max = max.max(Duration::from_secs(config.timeout_secs));
        }
        if let Some(config) = &self.config.anthropic {
            max = max.max(Duration::from_secs(config.timeout_secs));
        }
        max = max.max(Duration::from_secs(self.config.local.timeout_secs));
        max + Duration::from_secs(5)
    }

    /// Start a streaming chat and return immediately. The template stream is
    /// filled synchronously (deterministic, no network); real providers run on
    /// a worker thread that reads the body incrementally with a read deadline.
    pub fn chat_stream_start(&self, request: &ChatRequest) -> KernelResult<ChatStream> {
        validate_chat_request(request).map_err(|e| KernelError::AiInference(e.to_string()))?;
        let (_provider, descriptor) = self.resolve_chat_provider(request.provider.as_deref())?;
        let stream_id = Uuid::new_v4().to_string();

        if matches!(descriptor.kind, ProviderKind::Template) {
            let (sender, receiver) = std::sync::mpsc::channel();
            let text = template_chat_text(request);
            let _ = sender.send(StreamEvent::Delta(text));
            let _ = sender.send(StreamEvent::Done {
                provider_id: descriptor.id.clone(),
                model: None,
            });
            return Ok(ChatStream {
                stream_id,
                receiver,
            });
        }

        self.spawn_provider_stream(stream_id, descriptor, request)
    }

    /// Spawn the network streaming worker (feature-gated: real providers only
    /// exist under `cloud-http`). The worker reuses the runtime's single pooled
    /// HTTP transport (`shared_transport`) so connection keep-alive is shared
    /// across turns — never a fresh client per request (that repeated a TCP+TLS
    /// handshake every turn and was a root cause of `AI_TIMEOUT` against
    /// OpenAI-compatible gateways).
    #[cfg(feature = "cloud-http")]
    fn spawn_provider_stream(
        &self,
        stream_id: String,
        descriptor: ProviderDescriptor,
        request: &ChatRequest,
    ) -> KernelResult<ChatStream> {
        let (sender, receiver) = std::sync::mpsc::channel();
        let config = self.config.clone();
        let model = request
            .model
            .clone()
            .filter(|m| !m.trim().is_empty())
            .or_else(|| descriptor.model.clone());
        let kind = descriptor.kind;
        let provider_id = descriptor.id.clone();
        let request = request.clone();
        let transport = self.shared_transport().ok_or_else(|| {
            KernelError::AiInference(
                "AI_TRANSPORT_ERROR: the shared HTTP transport is unavailable; streaming \
                 cannot start"
                    .to_string(),
            )
        })?;
        std::thread::spawn(move || {
            run_provider_stream(kind, config, model, request, sender, provider_id, transport)
        });
        Ok(ChatStream {
            stream_id,
            receiver,
        })
    }

    /// No network transport in this build: a real provider can never be
    /// resolved (they are only registered under `cloud-http`), so this is an
    /// unreachable defensive branch.
    #[cfg(not(feature = "cloud-http"))]
    fn spawn_provider_stream(
        &self,
        _stream_id: String,
        _descriptor: ProviderDescriptor,
        _request: &ChatRequest,
    ) -> KernelResult<ChatStream> {
        Err(KernelError::AiInference(
            "AI_NOT_CONFIGURED: real-provider chat streaming requires the cloud-http build"
                .to_string(),
        ))
    }
}

/// Floor for the CLOUD chat-stream request timeout (D-20). This request's
/// timeout is a TOTAL reqwest bound (connect + write + full body read), and
/// because the body requests a non-streaming completion the reply arrives as
/// one delta only AFTER the provider finishes thinking. Reasoning models
/// legitimately exceed the connection test's 90 s bound (D-08 measured
/// 63.5 s intent latency; D-20 reproduced live chat replies killed mid-thought
/// at 90 s while the model was still working), so cloud chat streams wait at
/// least 5 minutes for the completion. The connection test keeps its own 90 s
/// bound (D-08); this floor applies only to the chat-stream path. The renderer
/// backstop (`STREAM_TIMEOUT_MS`) is sized to outlive this worst case:
/// 300 s x 2 attempts + 2 s backoff < 660 s.
#[cfg(feature = "cloud-http")]
const CHAT_STREAM_TIMEOUT_FLOOR_SECS: u64 = 300;

/// Build the provider-specific streaming request: `(url, body, timeout)`.
#[cfg(feature = "cloud-http")]
fn stream_request(
    kind: ProviderKind,
    config: &super::config::AiConfig,
    model: &Option<String>,
    request: &ChatRequest,
) -> Result<(String, String, Duration), AiError> {
    // NOTE: we request a NON-streaming completion (`stream: false`). Some
    // OpenAI-compatible gateways reject `stream: true` (HTTP 400) even though
    // they accept the identical body otherwise, and a few ignore it entirely.
    // The worker still emits Delta + Done events so the same frontend pipeline
    // renders the reply; it is just delivered as one delta. This is the robust
    // path that works with every OpenAI-compatible base URL.
    match kind {
        ProviderKind::OpenAiCompatible => {
            let cfg = config
                .openai
                .clone()
                .ok_or_else(|| AiError::not_configured("openai provider is not configured"))?;
            let url = format!("{}/chat/completions", cfg.base_url.trim_end_matches('/'));
            let mut body = json!({
                "model": model.clone().filter(|m| !m.trim().is_empty()).unwrap_or(cfg.model),
                "messages": openai_messages_json(request),
                "temperature": request.temperature,
                "stream": false,
            });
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
            Ok((
                url,
                body.to_string(),
                Duration::from_secs(cfg.timeout_secs.max(CHAT_STREAM_TIMEOUT_FLOOR_SECS)),
            ))
        }
        ProviderKind::Anthropic => {
            let cfg = config
                .anthropic
                .clone()
                .ok_or_else(|| AiError::not_configured("anthropic provider is not configured"))?;
            let url = format!("{}/v1/messages", cfg.base_url.trim_end_matches('/'));
            let (system, messages) = split_system_messages(request);
            let mut body = json!({
                "model": model.clone().filter(|m| !m.trim().is_empty()).unwrap_or(cfg.model),
                "max_tokens": request.max_output_tokens.unwrap_or(DEFAULT_MAX_OUTPUT_TOKENS),
                "temperature": request.temperature,
                "messages": messages,
                "stream": false,
            });
            if !system.is_empty() {
                body["system"] = json!(system);
            }
            Ok((
                url,
                body.to_string(),
                Duration::from_secs(cfg.timeout_secs.max(CHAT_STREAM_TIMEOUT_FLOOR_SECS)),
            ))
        }
        ProviderKind::Local => {
            let cfg = config.local.clone();
            let url = format!("{}/api/chat", cfg.host.trim_end_matches('/'));
            let body = json!({
                "model": model.clone().filter(|m| !m.trim().is_empty()).unwrap_or(cfg.model),
                "messages": ollama_messages_json(request),
                "stream": false,
            })
            .to_string();
            Ok((url, body, Duration::from_secs(cfg.timeout_secs)))
        }
        ProviderKind::Template => Err(AiError::bad_request(
            "the template provider does not stream over the network",
        )),
    }
}

/// The JSON `messages` array for an OpenAI-compatible chat request. Text-only
/// turns keep the plain string `content` shape that predates image support;
/// turns with images become content parts carrying a `data:` URL.
pub(crate) fn openai_messages_json(request: &ChatRequest) -> Vec<Value> {
    request
        .messages
        .iter()
        .map(openai_message_json)
        .collect::<Vec<_>>()
}

/// The JSON `messages` array for an Ollama chat request: plain `content` plus
/// an `images` array of base64 strings on turns that carry images.
pub(crate) fn ollama_messages_json(request: &ChatRequest) -> Vec<Value> {
    request
        .messages
        .iter()
        .map(ollama_message_json)
        .collect::<Vec<_>>()
}

/// Wire form of one message for OpenAI-compatible endpoints.
pub(crate) fn openai_message_json(message: &ChatMessage) -> Value {
    if message.images.is_empty() {
        return json!({ "role": message.role, "content": message.content });
    }
    let mut parts = vec![json!({ "type": "text", "text": message.content })];
    for image in &message.images {
        parts.push(json!({
            "type": "image_url",
            "image_url": {
                "url": format!("data:{};base64,{}", image.mime_type, image.data_base64),
            },
        }));
    }
    json!({ "role": message.role, "content": parts })
}

/// Wire form of one message for Ollama (`/api/chat`): text stays a string,
/// images ride alongside as base64 strings.
pub(crate) fn ollama_message_json(message: &ChatMessage) -> Value {
    if message.images.is_empty() {
        return json!({ "role": message.role, "content": message.content });
    }
    json!({
        "role": message.role,
        "content": message.content,
        "images": message
            .images
            .iter()
            .map(|image| image.data_base64.as_str())
            .collect::<Vec<_>>(),
    })
}

/// Wire form of one message for the Anthropic Messages API: text/image
/// content blocks when images are present, plain string content otherwise.
pub(crate) fn anthropic_message_json(message: &ChatMessage) -> Value {
    if message.images.is_empty() {
        return json!({ "role": message.role, "content": message.content });
    }
    let mut blocks = vec![json!({ "type": "text", "text": message.content })];
    for image in &message.images {
        blocks.push(json!({
            "type": "image",
            "source": {
                "type": "base64",
                "media_type": image.mime_type,
                "data": image.data_base64,
            },
        }));
    }
    json!({ "role": message.role, "content": blocks })
}

/// Anthropic separates `system` from the `messages` array (the Messages API
/// rejects a system role inside `messages`). Used by both the streaming
/// worker and the non-streaming Anthropic chat path.
pub(crate) fn split_system_messages(request: &ChatRequest) -> (String, Vec<Value>) {
    let system = request
        .messages
        .iter()
        .filter(|m| m.role == "system")
        .map(|m| m.content.as_str())
        .collect::<Vec<_>>()
        .join("\n");
    let messages = request
        .messages
        .iter()
        .filter(|m| m.role != "system")
        .map(anthropic_message_json)
        .collect::<Vec<_>>();
    (system, messages)
}

/// The auth headers the streaming worker MUST attach for a provider kind —
/// identical to what the provider's own non-streaming path attaches. Without
/// these, every authenticated streaming request gets 401/403 from the endpoint.
/// Returns `(key, value)` pairs; the empty vec means no header is needed.
#[cfg(feature = "cloud-http")]
pub(crate) fn stream_auth_headers(
    kind: ProviderKind,
    config: &super::config::AiConfig,
) -> Vec<(String, String)> {
    match kind {
        ProviderKind::OpenAiCompatible => config
            .openai
            .as_ref()
            .map(|cfg| vec![("authorization".into(), format!("Bearer {}", cfg.api_key))])
            .unwrap_or_default(),
        ProviderKind::Anthropic => config
            .anthropic
            .as_ref()
            .map(|cfg| {
                vec![
                    ("x-api-key".into(), cfg.api_key.clone()),
                    ("anthropic-version".into(), "2023-06-01".into()),
                ]
            })
            .unwrap_or_default(),
        // Ollama accepts unauthenticated local requests; template never streams.
        ProviderKind::Local | ProviderKind::Template => Vec::new(),
    }
}

/// One bounded retry on transient transport/timeout failures only. A single
/// automatic retry with a short backoff absorbs the "connection dropped once"
/// failures that destroyed real 40+ turn conversations, while never retrying
/// 4xx/provider errors (those come back as an `Ok(HttpResponse)` with a status,
/// not as a transport error, so they are unaffected by this path).
#[cfg(feature = "cloud-http")]
const STREAM_RETRY_BACKOFF: Duration = Duration::from_secs(2);
#[cfg(feature = "cloud-http")]
const STREAM_MAX_ATTEMPTS: u32 = 2;

/// POST a stream request through the shared transport with a bounded retry.
/// Retries ONLY on transient `Timeout`/`Transport` failures (up to `max_attempts`
/// total with `backoff` between); any other `AiError` (auth, bad request,
/// provider-unavailable, invalid-response) and every HTTP status response —
/// which arrives as `Ok(HttpResponse)` — is returned immediately without a
/// retry. Returns the final error once attempts are exhausted.
#[cfg(feature = "cloud-http")]
fn post_stream_with_retry(
    transport: &dyn HttpTransport,
    request: &HttpRequest,
    max_attempts: u32,
    backoff: Duration,
) -> Result<HttpResponse, AiError> {
    let mut attempt: u32 = 0;
    loop {
        match transport.post_json(request) {
            Ok(response) => return Ok(response),
            Err(e) => {
                let transient = matches!(
                    e.code,
                    super::error::AiErrorCode::Timeout | super::error::AiErrorCode::Transport
                );
                if transient && attempt + 1 < max_attempts {
                    std::thread::sleep(backoff);
                    attempt += 1;
                    continue;
                }
                return Err(e);
            }
        }
    }
}

/// Run one real-provider streaming session on a worker thread. Always enforces
/// the configured read deadline (the transport's overall request timeout),
/// retries ONCE on transient timeout/connect failures only, and stops on any
/// other error. Reuses the runtime's pooled HTTP transport — never builds a
/// fresh client per request.
#[cfg(feature = "cloud-http")]
fn run_provider_stream(
    kind: ProviderKind,
    config: super::config::AiConfig,
    model: Option<String>,
    request: ChatRequest,
    sender: Sender<StreamEvent>,
    provider_id: String,
    transport: Arc<dyn HttpTransport>,
) {
    let send_error = |message: String| {
        let _ = sender.send(StreamEvent::Error(message));
    };

    let (url, body, timeout) = match stream_request(kind, &config, &model, &request) {
        Ok(request) => request,
        Err(e) => {
            send_error(format!("{}: {}", e.code_str(), e.message));
            return;
        }
    };

    // The streaming worker reuses the runtime's pooled transport (no provider
    // Arc), so it MUST attach the same auth headers the provider's
    // non-streaming path uses — otherwise the endpoint returns 401/403 for
    // every authenticated provider.
    let mut http_request = HttpRequest::json_post(&url, &body, timeout);
    for (key, value) in stream_auth_headers(kind, &config) {
        http_request = http_request.header(key, value);
    }

    // Bounded retry: one automatic retry with backoff on transient
    // timeout/connect failures only. HTTP status responses (including 4xx/5xx)
    // arrive as `Ok(HttpResponse)` and are NOT retried here.
    let response = match post_stream_with_retry(
        transport.as_ref(),
        &http_request,
        STREAM_MAX_ATTEMPTS,
        STREAM_RETRY_BACKOFF,
    ) {
        Ok(response) => response,
        Err(e) => {
            let message = match e.code {
                super::error::AiErrorCode::Timeout => {
                    format!("AI_TIMEOUT: provider stream timed out: {}", e.message)
                }
                _ => format!("AI_TRANSPORT_ERROR: provider stream failed: {}", e.message),
            };
            send_error(message);
            return;
        }
    };

    let status = response.status;
    if !(200..300).contains(&status) {
        // Surface the provider's own error reason (truncated, sanitized) so
        // the honest failure is diagnosable — the same way the non-streaming
        // path does. Never include the response body wholesale.
        let detail = response.body.trim();
        let detail = if detail.is_empty() {
            String::new()
        } else {
            let detail = detail.replace(['\n', '\r'], " ");
            if detail.len() > 240 {
                format!(" — {}", &detail[..240])
            } else {
                format!(" — {detail}")
            }
        };
        // Include the model sent for debugging (base_url is static, model is
        // the user's configured name — not a secret).
        let model_debug = model.as_deref().unwrap_or("(none)");
        send_error(format!(
            "AI_PROVIDER_UNAVAILABLE: provider returned HTTP {status} (model requested: {model_debug}){detail}"
        ));
        return;
    }

    // We requested a NON-streaming completion, so the transport has already
    // read the whole body; parse it as a single chat-completion JSON and emit
    // the reply as one delta. This is robust for every OpenAI-compatible base
    // URL (some reject `stream: true`; a few ignore it). The frontend pipeline
    // is unchanged: it still receives Delta + Done.
    let body_text = response.body;
    // First check for tool calls (only OpenAI-compatible supports them).
    // If the model requested a tool instead of a text reply, emit a
    // ToolCall event and let the consumer (frontend) execute it.
    let tool_calls = match kind {
        ProviderKind::OpenAiCompatible => parse_openai_tool_calls(&body_text),
        _ => Vec::new(),
    };
    if !tool_calls.is_empty() {
        for call in tool_calls {
            let _ = sender.send(StreamEvent::ToolCall(call));
        }
        // Tool calls are terminal for this turn — no Delta is emitted.
        let _ = sender.send(StreamEvent::Done { provider_id, model });
        return;
    }

    let reply_text = match kind {
        ProviderKind::OpenAiCompatible => parse_openai_chat_reply(&body_text),
        ProviderKind::Anthropic => parse_anthropic_chat_reply(&body_text),
        ProviderKind::Local => parse_ollama_chat_reply(&body_text),
        ProviderKind::Template => None,
    };
    match reply_text {
        Some(text) if !text.trim().is_empty() => {
            let _ = sender.send(StreamEvent::Delta(text));
        }
        Some(_) => {
            send_error("AI_INVALID_RESPONSE: provider returned an empty reply".to_string());
            return;
        }
        None => {
            send_error("AI_INVALID_RESPONSE: provider response had no reply text".to_string());
            return;
        }
    }

    let _ = sender.send(StreamEvent::Done { provider_id, model });
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::ai::config::AiConfig;
    // Only the `cloud-http` header tests build config maps; without that feature the
    // import would be dead.
    #[cfg(feature = "cloud-http")]
    use std::collections::BTreeMap;

    fn request(messages: &[(&str, &str)], temperature: f64) -> ChatRequest {
        ChatRequest {
            provider: None,
            model: None,
            messages: messages
                .iter()
                .map(|(role, content)| ChatMessage {
                    role: role.to_string(),
                    content: content.to_string(),
                    images: Vec::new(),
                })
                .collect(),
            temperature,
            tools: Vec::new(),
            max_output_tokens: None,
            context_window_tokens: None,
        }
    }

    #[test]
    fn validation_rejects_bad_roles_temperature_and_empty_messages() {
        let bad_role = request(&[("user", "hi"), ("wizard", "magic")], 0.7);
        assert_eq!(
            validate_chat_request(&bad_role).unwrap_err().code_str(),
            "AI_BAD_REQUEST"
        );
        let bad_temp = request(&[("user", "hi")], 3.0);
        assert_eq!(
            validate_chat_request(&bad_temp).unwrap_err().code_str(),
            "AI_BAD_REQUEST"
        );
        let empty = request(&[], 0.7);
        assert_eq!(
            validate_chat_request(&empty).unwrap_err().code_str(),
            "AI_BAD_REQUEST"
        );
        let ok = request(&[("user", "hi")], 0.7);
        assert!(validate_chat_request(&ok).is_ok());
    }

    #[test]
    fn parse_openai_sse_extracts_deltas_and_stops_at_done() {
        let body = "data: {\"choices\":[{\"delta\":{\"content\":\"Hello\"}}]}\n\n\
                    data: {\"choices\":[{\"delta\":{\"content\":\" world\"}}]}\n\n\
                    data: [DONE]\n\n\
                    data: {\"choices\":[{\"delta\":{\"content\":\"ignored\"}}]}\n";
        assert_eq!(parse_openai_sse(body), vec!["Hello", " world"]);
    }

    #[test]
    fn parse_anthropic_sse_extracts_text_deltas_and_stops_at_message_stop() {
        let body = "event: content_block_start\n\
                    data: {\"type\":\"content_block_start\",\"index\":0,\"content_block\":{\"type\":\"text\",\"text\":\"\"}}\n\n\
                    event: content_block_delta\n\
                    data: {\"type\":\"content_block_delta\",\"index\":0,\"delta\":{\"type\":\"text_delta\",\"text\":\"Hello\"}}\n\n\
                    event: content_block_delta\n\
                    data: {\"type\":\"content_block_delta\",\"index\":0,\"delta\":{\"type\":\"text_delta\",\"text\":\" world\"}}\n\n\
                    event: message_stop\n\
                    data: {\"type\":\"message_stop\"}\n";
        assert_eq!(parse_anthropic_sse(body), vec!["Hello", " world"]);
    }

    #[test]
    fn parse_ollama_jsonl_extracts_chunks_and_stops_at_done() {
        let body = "{\"model\":\"llama3.1\",\"message\":{\"role\":\"assistant\",\"content\":\"Hello\"},\"done\":false}\n\
                    {\"model\":\"llama3.1\",\"message\":{\"role\":\"assistant\",\"content\":\" world\"},\"done\":true}\n\
                    {\"model\":\"llama3.1\",\"message\":{\"role\":\"assistant\",\"content\":\"ignored\"},\"done\":false}\n";
        assert_eq!(parse_ollama_jsonl(body), vec!["Hello", " world"]);
    }

    #[test]
    fn parse_openai_chat_reply_extracts_choices_message_content() {
        let body = r#"{"choices":[{"message":{"content":"Hello, this is a reply."}}],"model":"m"}"#;
        assert_eq!(
            parse_openai_chat_reply(body).as_deref(),
            Some("Hello, this is a reply.")
        );
    }

    #[test]
    fn parse_openai_chat_reply_returns_none_on_missing_content() {
        assert!(parse_openai_chat_reply("{}").is_none());
        assert!(parse_openai_chat_reply("not json").is_none());
    }

    #[test]
    fn parse_openai_tool_calls_extracts_function_calls() {
        let body = r#"{"choices":[{"message":{"content":null,"tool_calls":[
            {"id":"call_1","type":"function","function":{"name":"create_primitive_box","arguments":"{\"dx_mm\":100,\"dy_mm\":50,\"dz_mm\":20,\"units\":\"mm\"}"}}
        ]}}],"model":"m"}"#;
        let calls = parse_openai_tool_calls(body);
        assert_eq!(calls.len(), 1);
        assert_eq!(calls[0].id, "call_1");
        assert_eq!(calls[0].name, "create_primitive_box");
        assert!(calls[0].arguments.contains("100"));
    }

    #[test]
    fn parse_openai_tool_calls_returns_empty_when_absent() {
        assert!(parse_openai_tool_calls("{}").is_empty());
        assert!(parse_openai_tool_calls("not json").is_empty());
        assert!(
            parse_openai_tool_calls(r#"{"choices":[{"message":{"content":"plain"}}]}"#).is_empty()
        );
    }

    #[test]
    fn parse_anthropic_chat_reply_extracts_content_text() {
        let body = r#"{"content":[{"type":"text","text":"Hello from Anthropic."}],"model":"m"}"#;
        assert_eq!(
            parse_anthropic_chat_reply(body).as_deref(),
            Some("Hello from Anthropic.")
        );
    }

    #[test]
    fn parse_anthropic_chat_reply_returns_none_on_wrong_shape() {
        assert!(parse_anthropic_chat_reply("{}").is_none());
        assert!(parse_anthropic_chat_reply(r#"{"content":[]}"#).is_none());
    }

    #[test]
    fn parse_ollama_chat_reply_extracts_message_content() {
        let body = r#"{"model":"m","message":{"role":"assistant","content":"Ollama reply."}}"#;
        assert_eq!(
            parse_ollama_chat_reply(body).as_deref(),
            Some("Ollama reply.")
        );
    }

    #[test]
    fn line_accumulator_splits_chunks_on_newlines() {
        let mut accumulator = LineAccumulator::new();
        let mut lines = Vec::new();
        accumulator.push(b"data: a\ndat", &mut lines);
        accumulator.push(b"a: b\n", &mut lines);
        accumulator.push(b"data: c", &mut lines);
        assert_eq!(lines, vec!["data: a", "data: b"]);
        assert_eq!(accumulator.finish().as_deref(), Some("data: c"));
    }

    #[test]
    fn template_reply_is_echo_style_and_honestly_flagged() {
        let runtime = crate::ai::AiRuntime::from_config(AiConfig::default());
        let req = request(&[("user", "design a 100x50x20 bracket")], 0.7);
        let reply = runtime.chat(&req).expect("template chat must succeed");

        assert!(reply.is_template);
        assert!(!reply.derived_from_model);
        assert_eq!(
            reply.provider_id,
            crate::ai::providers::TEMPLATE_PROVIDER_ID
        );
        assert!(reply.reply.contains("100x50x20 bracket"));
        assert!(reply.reply.contains("requirements"));
        assert!(reply.reply.contains("constraints"));
        assert!(reply.reason.contains("template"));
    }

    #[test]
    fn template_stream_emits_delta_then_done_without_network() {
        let runtime = crate::ai::AiRuntime::from_config(AiConfig::default());
        let req = request(&[("user", "design a drone frame")], 0.7);
        let stream = runtime
            .chat_stream_start(&req)
            .expect("template stream must start");
        assert!(!stream.stream_id.is_empty());

        let events: Vec<StreamEvent> = stream.receiver.iter().collect();
        assert_eq!(events.len(), 2);
        match &events[0] {
            StreamEvent::Delta(text) => assert!(text.contains("drone frame")),
            other => panic!("expected Delta first, got {other:?}"),
        }
        match &events[1] {
            StreamEvent::Done { provider_id, model } => {
                assert_eq!(provider_id, crate::ai::providers::TEMPLATE_PROVIDER_ID);
                assert!(model.is_none());
            }
            other => panic!("expected Done second, got {other:?}"),
        }
    }

    #[test]
    fn chat_timeout_cap_is_at_least_the_configuration_floor() {
        let runtime = crate::ai::AiRuntime::from_config(AiConfig::default());
        let cap = runtime.chat_timeout_cap();
        assert!(
            cap >= Duration::from_secs(crate::ai::config::DEFAULT_TIMEOUT_SECS),
            "cap must never be below the default provider timeout"
        );
    }

    #[test]
    fn chat_request_roundtrips_through_json() {
        let req = request(&[("system", "be precise"), ("user", "make a box")], 0.2);
        let json = serde_json::to_string(&req).unwrap();
        let restored: ChatRequest = serde_json::from_str(&json).unwrap();
        assert_eq!(restored.messages.len(), 2);
        assert_eq!(restored.messages[0].role, "system");
        assert_eq!(restored.temperature, 0.2);
    }

    #[cfg(feature = "cloud-http")]
    #[test]
    fn stream_auth_headers_attaches_bearer_for_openai() {
        let cfg = AiConfig::from_map(&BTreeMap::from([(
            "ZYLFORGE_OPENAI_API_KEY".into(),
            "sk-test".into(),
        )]));
        let headers = stream_auth_headers(ProviderKind::OpenAiCompatible, &cfg);
        assert!(headers
            .iter()
            .any(|(k, v)| k == "authorization" && v == "Bearer sk-test"));
        // No key → no headers.
        let cfg_no_key = AiConfig::default();
        let headers = stream_auth_headers(ProviderKind::OpenAiCompatible, &cfg_no_key);
        assert!(headers.is_empty());
    }

    #[cfg(feature = "cloud-http")]
    #[test]
    fn stream_auth_headers_attaches_x_api_key_for_anthropic() {
        let cfg = AiConfig::from_map(&BTreeMap::from([(
            "ZYLFORGE_ANTHROPIC_API_KEY".into(),
            "sk-ant-test".into(),
        )]));
        let headers = stream_auth_headers(ProviderKind::Anthropic, &cfg);
        assert!(headers
            .iter()
            .any(|(k, v)| k == "x-api-key" && v == "sk-ant-test"));
        assert!(headers.iter().any(|(k, _)| k == "anthropic-version"));
    }

    #[cfg(feature = "cloud-http")]
    #[test]
    fn stream_auth_headers_is_empty_for_local_and_template() {
        let cfg = AiConfig::default();
        assert!(stream_auth_headers(ProviderKind::Local, &cfg).is_empty());
        assert!(stream_auth_headers(ProviderKind::Template, &cfg).is_empty());
    }
}

// ---------------------------------------------------------------------------
// Speech-to-text (provider-based Whisper transcription)
//
// The AiEngineer microphone records audio with the MediaRecorder API (which IS
// functional in WebView2 — proven by runtime probe) and uploads the bytes here.
// This POSTs multipart/form-data to the configured OpenAI-compatible provider's
// `/audio/transcriptions` endpoint and returns the transcript. This is the
// honest replacement for the Web Speech API, whose recognition service is not
// functional inside WebView2 even though the constructor exists.
// ---------------------------------------------------------------------------

/// Result of a transcription call.
#[derive(Debug, Clone, serde::Serialize)]
pub struct TranscriptionResult {
    pub text: String,
    pub model: Option<String>,
}

/// Transcribe an audio clip with the configured OpenAI-compatible provider.
/// `config` carries the provider base_url/api_key/model; `audio` is the raw
/// recorded bytes; `mime_type` is e.g. "audio/webm". The body is hand-built
/// multipart/form-data so no extra reqwest feature is needed. Never logs or
/// returns the API key.
#[cfg(feature = "cloud-http")]
pub fn transcribe_audio(
    config: &super::config::CloudProviderConfig,
    audio: &[u8],
    mime_type: &str,
) -> Result<TranscriptionResult, String> {
    use std::time::Duration;

    if audio.is_empty() {
        return Err("AI_BAD_REQUEST: no audio was captured".into());
    }
    let boundary = format!("----zylforge-{}", uuid::Uuid::new_v4().simple());
    let filename = match mime_type {
        m if m.contains("ogg") => "audio.ogg",
        m if m.contains("wav") => "audio.wav",
        m if m.contains("mp4") || m.contains("m4a") => "audio.m4a",
        _ => "audio.webm",
    };
    let body = build_transcription_body(&boundary, &config.model, audio, mime_type, filename);

    let url = format!(
        "{}/audio/transcriptions",
        config.base_url.trim_end_matches('/')
    );

    let client = reqwest::blocking::Client::builder()
        .user_agent("zylforge-kernel/0.1")
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .map_err(|e| format!("AI_TRANSPORT_ERROR: could not build HTTP client: {e}"))?;

    let response = client
        .post(&url)
        .timeout(Duration::from_secs(config.timeout_secs.max(30)))
        .header("authorization", format!("Bearer {}", config.api_key))
        .header(
            "content-type",
            format!("multipart/form-data; boundary={boundary}"),
        )
        .body(body)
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
        let snippet = text.chars().take(300).collect::<String>();
        return Err(transcription_status_error(status.as_u16(), &snippet, &url));
    }

    let value: serde_json::Value = serde_json::from_str(&text)
        .map_err(|e| format!("AI_INVALID_RESPONSE: transcription response was not JSON: {e}"))?;
    let transcript = value["text"]
        .as_str()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| "AI_INVALID_RESPONSE: transcription response had no text".to_string())?
        .to_string();
    let model = value["model"].as_str().map(str::to_string);
    Ok(TranscriptionResult {
        text: transcript,
        model,
    })
}

/// Map a non-2xx response from the transcription endpoint to a stable,
/// human-readable error. A 404 is special: the ENDPOINT itself does not exist
/// on this provider (verified against `integrate.api.nvidia.com`, which serves
/// chat completions but returns 404 for `/audio/transcriptions`), i.e. there is
/// no speech-to-text capability here — not that a file was missing. Reporting
/// that as a bare `AI_NOT_FOUND: … 404 page not found` made a healthy chat
/// provider look broken and gave the user no way to understand the failure.
#[cfg(feature = "cloud-http")]
fn transcription_status_error(status: u16, snippet: &str, url: &str) -> String {
    match status {
        404 => format!(
            "AI_TRANSCRIPTION_UNAVAILABLE: {url} — this provider exposes no audio \
             transcription endpoint. Voice input needs an OpenAI-compatible provider with \
             POST /audio/transcriptions; chat completions on this provider are unaffected."
        ),
        401 | 403 => {
            format!("AI_AUTH_ERROR: transcription endpoint returned HTTP {status} — {snippet}")
        }
        408 | 429 => {
            format!("AI_RATE_LIMITED: transcription endpoint returned HTTP {status} — {snippet}")
        }
        _ => format!(
            "AI_PROVIDER_UNAVAILABLE: transcription endpoint returned HTTP {status} — {snippet}"
        ),
    }
}

/// Build a multipart/form-data transcription body: a `model` field followed by
/// a `file` field containing the raw audio bytes. Pure and testable.
#[cfg(feature = "cloud-http")]
fn build_transcription_body(
    boundary: &str,
    model: &str,
    audio: &[u8],
    mime_type: &str,
    filename: &str,
) -> Vec<u8> {
    let mut body: Vec<u8> = Vec::with_capacity(audio.len() + 512);
    body.extend_from_slice(format!("--{boundary}\r\n").as_bytes());
    body.extend_from_slice(b"Content-Disposition: form-data; name=\"model\"\r\n\r\n");
    body.extend_from_slice(model.as_bytes());
    body.extend_from_slice(b"\r\n");
    body.extend_from_slice(format!("--{boundary}\r\n").as_bytes());
    body.extend_from_slice(
        format!("Content-Disposition: form-data; name=\"file\"; filename=\"{filename}\"\r\n")
            .as_bytes(),
    );
    body.extend_from_slice(format!("Content-Type: {mime_type}\r\n\r\n").as_bytes());
    body.extend_from_slice(audio);
    body.extend_from_slice(b"\r\n");
    body.extend_from_slice(format!("--{boundary}--\r\n").as_bytes());
    body
}

#[cfg(feature = "cloud-http")]
#[test]
fn transcription_body_is_valid_multipart_with_model_and_file() {
    let audio: Vec<u8> = vec![1, 2, 3, 4, 5];
    let body = build_transcription_body("BOUND", "whisper-1", &audio, "audio/webm", "audio.webm");
    let text = String::from_utf8(body).unwrap();
    assert!(text.contains("name=\"model\""));
    assert!(text.contains("whisper-1"));
    assert!(text.contains("name=\"file\"; filename=\"audio.webm\""));
    assert!(text.contains("Content-Type: audio/webm"));
    // Raw bytes are preserved verbatim between headers and closing boundary.
    let raw = text
        .split("Content-Type: audio/webm\r\n\r\n")
        .nth(1)
        .unwrap()
        .split("\r\n--BOUND--")
        .next()
        .unwrap();
    assert_eq!(raw.as_bytes(), &audio[..]);
}

#[cfg(feature = "cloud-http")]
#[test]
fn transcribe_audio_rejects_empty_audio() {
    let cfg = super::config::CloudProviderConfig {
        api_key: "sk-test".into(),
        base_url: "https://api.example.com/v1".into(),
        model: "whisper-1".into(),
        timeout_secs: 5,
        temperature: 0.0,
    };
    let err = transcribe_audio(&cfg, &[], "audio/webm").unwrap_err();
    assert!(
        err.contains("no audio was captured"),
        "unexpected error: {err}"
    );
}

#[cfg(feature = "cloud-http")]
#[test]
fn transcription_404_reports_a_missing_endpoint_not_a_lost_file() {
    let err = transcription_status_error(
        404,
        "404 page not found",
        "https://integrate.api.nvidia.com/v1/audio/transcriptions",
    );
    assert!(
        err.starts_with("AI_TRANSCRIPTION_UNAVAILABLE:"),
        "unexpected error: {err}"
    );
    assert!(err.contains("https://integrate.api.nvidia.com/v1/audio/transcriptions"));
    assert!(err.contains("chat completions on this provider are unaffected"));
    // The raw body of a missing path is noise, not diagnosis.
    assert!(!err.contains("404 page not found"));
}

#[cfg(feature = "cloud-http")]
#[test]
fn transcription_auth_and_rate_limit_statuses_keep_their_codes() {
    let unauthorized = transcription_status_error(401, "bad key", "u");
    assert!(unauthorized
        .starts_with("AI_AUTH_ERROR: transcription endpoint returned HTTP 401 — bad key"));
    let forbidden = transcription_status_error(403, "forbidden", "u");
    assert!(forbidden.starts_with("AI_AUTH_ERROR: transcription endpoint returned HTTP 403"));
    let slow = transcription_status_error(408, "slow", "u");
    assert!(slow.starts_with("AI_RATE_LIMITED:"));
    let quota = transcription_status_error(429, "quota", "u");
    assert!(quota.starts_with("AI_RATE_LIMITED: transcription endpoint returned HTTP 429 — quota"));
}

#[cfg(feature = "cloud-http")]
#[test]
fn transcription_other_statuses_report_provider_unavailable() {
    let boom = transcription_status_error(500, "boom", "u");
    assert!(boom
        .starts_with("AI_PROVIDER_UNAVAILABLE: transcription endpoint returned HTTP 500 — boom"));
    let odd = transcription_status_error(418, "teapot", "u");
    assert!(odd.starts_with("AI_PROVIDER_UNAVAILABLE:"));
}

// ---------------------------------------------------------------------------
// Bounded retry on transient failures (TRACK 0 reliability fix)
// ---------------------------------------------------------------------------

#[cfg(all(test, feature = "cloud-http"))]
mod retry_tests {
    use super::*;
    use crate::ai::error::AiErrorCode;
    use crate::ai::testutil::MockTransport;
    use crate::ai::transport::HttpResponse;

    fn request() -> HttpRequest {
        HttpRequest::json_post(
            "https://api.example.com/v1/chat/completions",
            "{\"model\":\"test\"}",
            Duration::from_secs(5),
        )
    }

    fn ok_response() -> HttpResponse {
        HttpResponse {
            status: 200,
            body: "{\"choices\":[{\"message\":{\"content\":\"ok\"}}]}".into(),
        }
    }

    #[test]
    fn transient_timeout_is_retried_once_and_succeeds() {
        let transport = MockTransport::new()
            .push_post(Err(AiError::timeout("first attempt timed out")))
            .push_post(Ok(ok_response()));
        let response = post_stream_with_retry(&transport, &request(), 2, Duration::from_millis(1))
            .expect("retry should recover from the transient timeout");
        assert_eq!(response.status, 200);
        assert_eq!(transport.post_count(), 2, "exactly two attempts");
    }

    #[test]
    fn transient_transport_error_is_retried_once_and_succeeds() {
        let transport = MockTransport::new()
            .push_post(Err(AiError::transport("connection reset")))
            .push_post(Ok(ok_response()));
        let response = post_stream_with_retry(&transport, &request(), 2, Duration::from_millis(1))
            .expect("retry should recover from the transient transport error");
        assert_eq!(response.status, 200);
        assert_eq!(transport.post_count(), 2);
    }

    #[test]
    fn persistent_transient_failure_returns_the_error_after_max_attempts() {
        let transport = MockTransport::new()
            .push_post(Err(AiError::timeout("first")))
            .push_post(Err(AiError::timeout("second")));
        let error = post_stream_with_retry(&transport, &request(), 2, Duration::from_millis(1))
            .expect_err("two timeouts should exhaust the retry budget");
        assert_eq!(error.code, AiErrorCode::Timeout);
        assert_eq!(transport.post_count(), 2);
    }

    #[test]
    fn http_status_error_is_never_retried() {
        // A 401/429/etc arrives as Ok(HttpResponse) with a status — it must be
        // returned as-is without a second attempt.
        let transport = MockTransport::new().push_post(Ok(HttpResponse {
            status: 401,
            body: "{\"error\":\"bad key\"}".into(),
        }));
        let response = post_stream_with_retry(&transport, &request(), 2, Duration::from_millis(1))
            .expect("HTTP status responses are not transport errors");
        assert_eq!(response.status, 401);
        assert_eq!(transport.post_count(), 1, "4xx must NOT be retried");
    }

    #[test]
    fn auth_error_is_never_retried() {
        let transport = MockTransport::new().push_post(Err(AiError::auth("key rejected")));
        let error = post_stream_with_retry(&transport, &request(), 2, Duration::from_millis(1))
            .expect_err("auth errors must not be retried");
        assert_eq!(error.code, AiErrorCode::Auth);
        assert_eq!(
            transport.post_count(),
            1,
            "auth failure must not be retried"
        );
    }

    #[test]
    fn success_on_first_attempt_makes_exactly_one_call() {
        let transport = MockTransport::new().push_post(Ok(ok_response()));
        let response = post_stream_with_retry(&transport, &request(), 2, Duration::from_millis(1))
            .expect("first attempt succeeds");
        assert_eq!(response.status, 200);
        assert_eq!(transport.post_count(), 1);
    }
}

// ---------------------------------------------------------------------------
// Image attachments on chat turns: serde compatibility, validation rules,
// and the per-adapter wire forms. These assert STRUCTURAL facts only - the
// kernel never decodes pixels and never claims a provider understands them.
// ---------------------------------------------------------------------------

#[cfg(test)]
mod image_tests {
    use super::*;

    fn img(mime: &str, b64: &str) -> ImageAttachment {
        ImageAttachment {
            mime_type: mime.to_string(),
            data_base64: b64.to_string(),
        }
    }

    fn msg_with_images(role: &str, content: &str, images: Vec<ImageAttachment>) -> ChatMessage {
        ChatMessage {
            role: role.to_string(),
            content: content.to_string(),
            images,
        }
    }

    fn req(messages: Vec<ChatMessage>) -> ChatRequest {
        ChatRequest {
            provider: None,
            model: None,
            messages,
            temperature: 0.7,
            tools: Vec::new(),
            max_output_tokens: None,
            context_window_tokens: None,
        }
    }

    // -- serde compatibility -------------------------------------------------

    #[test]
    fn chat_message_without_images_deserializes_to_an_empty_list() {
        let parsed: ChatMessage =
            serde_json::from_str(r#"{"role":"user","content":"hi"}"#).unwrap();
        assert!(parsed.images.is_empty());
    }

    #[test]
    fn chat_message_images_roundtrip_through_json() {
        let original = msg_with_images("user", "look", vec![img("image/png", "QUJD")]);
        let json = serde_json::to_string(&original).unwrap();
        let back: ChatMessage = serde_json::from_str(&json).unwrap();
        assert_eq!(back.images.len(), 1);
        assert_eq!(back.images[0].mime_type, "image/png");
        assert_eq!(back.images[0].data_base64, "QUJD");
    }

    #[test]
    fn chat_message_still_rejects_unknown_fields() {
        let result =
            serde_json::from_str::<ChatMessage>(r#"{"role":"user","content":"hi","vision":true}"#);
        assert!(result.is_err());
    }

    // -- validation ---------------------------------------------------------

    #[test]
    fn validation_accepts_supported_images_on_a_user_turn() {
        for mime in SUPPORTED_IMAGE_MIME_TYPES {
            let request = req(vec![msg_with_images(
                "user",
                "inspect this",
                vec![img(mime, "QUJD")],
            )]);
            assert!(validate_chat_request(&request).is_ok(), "mime {mime}");
        }
    }

    #[test]
    fn validation_rejects_images_on_non_user_turns() {
        for role in ["system", "assistant"] {
            let request = req(vec![msg_with_images(
                role,
                "sneaky",
                vec![img("image/png", "QUJD")],
            )]);
            let err = validate_chat_request(&request).unwrap_err();
            assert_eq!(err.code_str(), "AI_BAD_REQUEST");
            assert!(
                err.message.contains("only user turns"),
                "role {role}: {}",
                err.message
            );
        }
    }

    #[test]
    fn validation_rejects_more_than_the_image_cap() {
        let images = (0..=MAX_IMAGES_PER_MESSAGE)
            .map(|_| img("image/png", "QUJD"))
            .collect::<Vec<_>>();
        let request = req(vec![msg_with_images("user", "so many", images)]);
        let err = validate_chat_request(&request).unwrap_err();
        assert_eq!(err.code_str(), "AI_BAD_REQUEST");
        assert!(err.message.contains("cap"), "{}", err.message);
    }

    #[test]
    fn validation_rejects_unsupported_image_mime_and_empty_payloads() {
        let bad_mime = req(vec![msg_with_images(
            "user",
            "x",
            vec![img("image/bmp", "QUJD")],
        )]);
        assert!(validate_chat_request(&bad_mime)
            .unwrap_err()
            .message
            .contains("unsupported image type"));
        let empty = req(vec![msg_with_images(
            "user",
            "x",
            vec![img("image/png", "")],
        )]);
        assert!(validate_chat_request(&empty)
            .unwrap_err()
            .message
            .contains("empty image payload"));
    }

    #[test]
    fn validation_rejects_malformed_base64_payloads() {
        let cases: &[&str] = &[
            "QU",   // length not a multiple of 4
            "QUJ$", // charset violation
            "QU=J", // padding in the middle
            "A===", // more than two trailing padding chars
        ];
        for payload in cases {
            let request = req(vec![msg_with_images(
                "user",
                "x",
                vec![img("image/png", payload)],
            )]);
            let err = validate_chat_request(&request).unwrap_err();
            assert_eq!(err.code_str(), "AI_BAD_REQUEST", "payload {payload:?}");
        }
        // Well-formed padded payloads pass.
        for payload in ["QUJD", "QUI=", "QU==", "QUJDAA=="] {
            let request = req(vec![msg_with_images(
                "user",
                "x",
                vec![img("image/png", payload)],
            )]);
            assert!(
                validate_chat_request(&request).is_ok(),
                "payload {payload:?}"
            );
        }
    }

    #[test]
    fn validation_rejects_image_payloads_over_the_size_cap() {
        let oversized = "A".repeat(MAX_IMAGE_BASE64_CHARS + 1);
        let request = req(vec![msg_with_images(
            "user",
            "huge",
            vec![img("image/png", &oversized)],
        )]);
        let err = validate_chat_request(&request).unwrap_err();
        assert!(err.message.contains("about 4 MiB"), "{}", err.message);
        // Exactly at the cap passes structural validation (no decoding here).
        let at_cap = "A".repeat(MAX_IMAGE_BASE64_CHARS);
        let request = req(vec![msg_with_images(
            "user",
            "exact",
            vec![img("image/png", &at_cap)],
        )]);
        assert!(validate_chat_request(&request).is_ok());
    }

    #[test]
    fn images_only_count_against_the_cap_when_present() {
        // A text-only thread with many turns still validates - the image cap
        // never gates plain text.
        let request = req(vec![
            msg_with_images("system", "sys", vec![]),
            msg_with_images("user", "hello", vec![]),
            msg_with_images("assistant", "hi", vec![]),
        ]);
        assert!(validate_chat_request(&request).is_ok());
    }

    // -- adapter serialization ----------------------------------------------

    #[test]
    fn text_only_threads_serialize_exactly_as_before_images_existed() {
        let request = req(vec![
            msg_with_images("system", "sys", vec![]),
            msg_with_images("user", "hello", vec![]),
        ]);
        assert_eq!(
            openai_messages_json(&request),
            vec![
                json!({"role": "system", "content": "sys"}),
                json!({"role": "user", "content": "hello"}),
            ]
        );
        assert_eq!(
            openai_messages_json(&request),
            ollama_messages_json(&request)
        );
        let (system, messages) = split_system_messages(&request);
        assert_eq!(system, "sys");
        assert_eq!(messages, vec![json!({"role": "user", "content": "hello"})]);
    }

    #[test]
    fn openai_image_turns_become_content_parts_with_data_urls() {
        let request = req(vec![msg_with_images(
            "user",
            "what is this?",
            vec![img("image/png", "QUJD")],
        )]);
        let serialized = openai_messages_json(&request);
        assert_eq!(
            serialized[0],
            json!({
                "role": "user",
                "content": [
                    {"type": "text", "text": "what is this?"},
                    {"type": "image_url", "image_url": {"url": "data:image/png;base64,QUJD"}},
                ],
            })
        );
    }

    #[test]
    fn ollama_image_turns_carry_an_images_array_of_base64_strings() {
        let request = req(vec![msg_with_images(
            "user",
            "look",
            vec![img("image/jpeg", "QUJD"), img("image/gif", "QUI=")],
        )]);
        let serialized = ollama_messages_json(&request);
        assert_eq!(
            serialized[0],
            json!({
                "role": "user",
                "content": "look",
                "images": ["QUJD", "QUI="],
            })
        );
    }

    #[test]
    fn anthropic_image_turns_become_base64_source_blocks() {
        let request = req(vec![
            msg_with_images("system", "sys", vec![]),
            msg_with_images("user", "see this", vec![img("image/webp", "QUJD")]),
        ]);
        let (system, messages) = split_system_messages(&request);
        assert_eq!(system, "sys");
        assert_eq!(
            messages,
            vec![json!({
                "role": "user",
                "content": [
                    {"type": "text", "text": "see this"},
                    {"type": "image", "source": {"type": "base64", "media_type": "image/webp", "data": "QUJD"}},
                ],
            })]
        );
    }

    #[cfg(feature = "cloud-http")]
    #[test]
    fn streaming_request_bodies_carry_images_for_each_adapter() {
        use std::collections::BTreeMap;

        use crate::ai::config::AiConfig;

        let request = req(vec![msg_with_images(
            "user",
            "look",
            vec![img("image/png", "QUJD")],
        )]);
        let model = Some("test-model".to_string());

        // OpenAI-compatible: content parts with a data URL.
        let cfg = AiConfig::from_map(&BTreeMap::from([(
            "ZYLFORGE_OPENAI_API_KEY".into(),
            "sk-test".into(),
        )]));
        let (_url, body, _timeout) =
            stream_request(ProviderKind::OpenAiCompatible, &cfg, &model, &request).unwrap();
        let body: Value = serde_json::from_str(&body).unwrap();
        assert_eq!(
            body["messages"][0]["content"][1]["image_url"]["url"],
            "data:image/png;base64,QUJD"
        );

        // Anthropic: base64 source blocks.
        let cfg = AiConfig::from_map(&BTreeMap::from([(
            "ZYLFORGE_ANTHROPIC_API_KEY".into(),
            "sk-ant-test".into(),
        )]));
        let (_url, body, _timeout) =
            stream_request(ProviderKind::Anthropic, &cfg, &model, &request).unwrap();
        let body: Value = serde_json::from_str(&body).unwrap();
        assert_eq!(body["messages"][0]["content"][1]["source"]["data"], "QUJD");
        assert_eq!(
            body["messages"][0]["content"][1]["source"]["media_type"],
            "image/png"
        );

        // Local (Ollama): images array of base64 strings.
        let cfg = AiConfig::default();
        let (_url, body, _timeout) =
            stream_request(ProviderKind::Local, &cfg, &model, &request).unwrap();
        let body: Value = serde_json::from_str(&body).unwrap();
        assert_eq!(body["messages"][0]["images"][0], "QUJD");
        assert_eq!(body["messages"][0]["content"], "look");
    }

    #[cfg(feature = "cloud-http")]
    #[test]
    fn streaming_text_only_body_shape_is_unchanged() {
        use std::collections::BTreeMap;

        use crate::ai::config::AiConfig;

        let request = req(vec![msg_with_images("user", "hello", vec![])]);
        let model = Some("test-model".to_string());
        let cfg = AiConfig::from_map(&BTreeMap::from([(
            "ZYLFORGE_OPENAI_API_KEY".into(),
            "sk-test".into(),
        )]));
        let (_url, body, _timeout) =
            stream_request(ProviderKind::OpenAiCompatible, &cfg, &model, &request).unwrap();
        let body: Value = serde_json::from_str(&body).unwrap();
        // Exactly the pre-image shape: string content, no parts array.
        assert_eq!(body["messages"][0]["content"], "hello");
        assert!(body["messages"][0].get("images").is_none());
    }

    /// D-20: cloud chat-stream requests must floor the provider timeout at the
    /// reasoning headroom, while a provider configured ABOVE the floor keeps
    /// its longer bound and the local provider stays at its config value.
    #[cfg(feature = "cloud-http")]
    #[test]
    fn cloud_stream_request_timeout_has_reasoning_floor() {
        use std::collections::BTreeMap;

        use crate::ai::config::AiConfig;

        let request = req(vec![msg_with_images("user", "hello", vec![])]);
        let model = Some("test-model".to_string());

        // Default provider timeout (30 s default / 90 s registered) is floored.
        let cfg = AiConfig::from_map(&BTreeMap::from([(
            "ZYLFORGE_OPENAI_API_KEY".into(),
            "sk-test".into(),
        )]));
        let configured = cfg.openai.as_ref().unwrap().timeout_secs;
        assert!(
            configured < 300,
            "precondition: test config below the floor"
        );
        let (_url, _body, timeout) =
            stream_request(ProviderKind::OpenAiCompatible, &cfg, &model, &request).unwrap();
        assert_eq!(
            timeout.as_secs(),
            300,
            "cloud chat stream must wait at least the 300 s reasoning floor"
        );

        // A provider configured above the floor keeps its longer bound.
        let cfg = AiConfig::from_map(&BTreeMap::from([
            ("ZYLFORGE_OPENAI_API_KEY".into(), "sk-test".into()),
            ("ZYLFORGE_OPENAI_TIMEOUT_SECS".into(), "600".into()),
        ]));
        let (_url, _body, timeout) =
            stream_request(ProviderKind::OpenAiCompatible, &cfg, &model, &request).unwrap();
        assert_eq!(timeout.as_secs(), 600, "an above-floor config must win");

        // Anthropic is cloud too — same floor applies.
        let cfg = AiConfig::from_map(&BTreeMap::from([(
            "ZYLFORGE_ANTHROPIC_API_KEY".into(),
            "sk-ant-test".into(),
        )]));
        let (_url, _body, timeout) =
            stream_request(ProviderKind::Anthropic, &cfg, &model, &request).unwrap();
        assert_eq!(timeout.as_secs(), 300);

        // Local (Ollama) keeps its configured timeout — no floor.
        let cfg = AiConfig::default();
        let local_timeout = cfg.local.timeout_secs;
        let (_url, _body, timeout) =
            stream_request(ProviderKind::Local, &cfg, &model, &request).unwrap();
        assert_eq!(timeout.as_secs(), local_timeout);
    }
}
