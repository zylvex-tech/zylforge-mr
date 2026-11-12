//! AI provider management, chat, streaming, and transcription commands.

use std::sync::Arc;
use tauri::{AppHandle, Emitter, State};

use zylforge_kernel::ai::provider::AiProvider;
use zylforge_kernel::ai::provider::{Availability, ProviderKind, ProviderStatus};

use crate::commands::startup::SttState;
use crate::AppState;

// ---------------------------------------------------------------------------
// Capability report
// ---------------------------------------------------------------------------

pub fn ai_capability_report(statuses: &[ProviderStatus], stt: &SttState) -> serde_json::Value {
    let providers = statuses
        .iter()
        .map(|status| {
            serde_json::json!({
                "id": status.descriptor.id,
                "name": status.descriptor.name,
                "kind": status.descriptor.kind.label(),
                "model_derived": status.descriptor.kind.is_model_derived(),
                "availability": status.availability.as_str(),
                "ready": status.availability.is_ready(),
                "model": status.descriptor.model,
                "offline": status.descriptor.capabilities.offline,
                "requires_auth": status.descriptor.capabilities.requires_auth,
            })
        })
        .collect::<Vec<_>>();

    let model_ready = statuses
        .iter()
        .find(|s| s.descriptor.kind.is_model_derived() && s.availability.is_ready());
    let model_registered = statuses
        .iter()
        .any(|s| s.descriptor.kind.is_model_derived());
    let template_ready = statuses
        .iter()
        .find(|s| !s.descriptor.kind.is_model_derived() && s.availability.is_ready());

    let (available, model_backed, effective_id, reason): (
        bool,
        bool,
        Option<&str>,
        Option<String>,
    ) = if let Some(m) = model_ready {
        (true, true, Some(m.descriptor.id.as_str()), None)
    } else if !model_registered {
        match template_ready {
            Some(t) => (
                true,
                false,
                Some(t.descriptor.id.as_str()),
                Some(
                    "Intent comes from the deterministic offline template, not a language \
                         model. Configure a model provider (e.g. a local Ollama server) for \
                         model-derived intent."
                        .to_string(),
                ),
            ),
            None => (
                false,
                false,
                None,
                Some("No AI provider is ready.".to_string()),
            ),
        }
    } else {
        (
            false,
            false,
            None,
            Some(
                "A model AI provider is configured but not reachable right now, so intent \
                     parsing is unavailable (nl_to_intent returns AI_PROVIDER_UNAVAILABLE). The \
                     offline template is never a silent fallback."
                    .to_string(),
            ),
        )
    };
    serde_json::json!({
        "text_intent": {
            "available": available,
            "model_backed": model_backed,
            "effective_provider_id": effective_id,
            "reason": reason,
            "providers": providers,
        },
        "speech_to_text": {
            "available": stt.available(),
            "status": if stt.status.is_empty() {
                "not_configured".to_string()
            } else {
                stt.status.clone()
            },
            "reason": if stt.reason.is_empty() {
                match stt.status.as_str() {
                    "verified" => "Speech-to-text is configured and verified.".to_string(),
                    "configured" => "Speech-to-text is configured but not yet verified.".to_string(),
                    "failed" => "Speech-to-text verification failed.".to_string(),
                    _ => "No speech-to-text provider is configured, so spoken prompts cannot be transcribed. Type your request instead.".to_string(),
                }
            } else {
                stt.reason.clone()
            },
            "model": if stt.model.is_empty() { serde_json::Value::Null } else { serde_json::json!(stt.model) },
            "endpoint": if stt.endpoint.is_empty() { serde_json::Value::Null } else { serde_json::json!(stt.endpoint) },
        },
        "realtime_voice": {
            "available": false,
            "status": "not_configured",
            "reason": "Realtime voice sessions need a streaming voice provider; none is available in this build.",
        },
    })
}

// ---------------------------------------------------------------------------
// Tauri commands
// ---------------------------------------------------------------------------

#[tauri::command]
pub fn ai_capabilities(state: State<'_, AppState>) -> Result<String, String> {
    let ai = state.ai.lock().map_err(|e| e.to_string())?;
    let stt = state.stt.lock().map_err(|e| e.to_string())?.clone();
    let report = ai_capability_report(&ai.provider_statuses(), &stt);
    serde_json::to_string(&report).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn ai_set_stt_config(
    state: State<'_, AppState>,
    endpoint: String,
    model: String,
) -> Result<String, String> {
    let endpoint = endpoint.trim().to_string();
    let model = model.trim().to_string();
    if !endpoint.is_empty() {
        zylforge_kernel::ai::validate_provider_endpoint(&endpoint, false)?;
    }
    let mut stt = state.stt.lock().map_err(|e| e.to_string())?;
    stt.endpoint = endpoint;
    stt.model = model;
    if stt.endpoint.is_empty() || stt.model.is_empty() {
        stt.status = "not_configured".into();
        stt.reason = "Set an endpoint and model for speech-to-text.".into();
    } else {
        stt.status = "configured".into();
        stt.reason = "Configured but not verified — run a test.".into();
    }
    serde_json::to_string(&*stt).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn ai_probe_stt(state: State<'_, AppState>) -> Result<String, String> {
    let (endpoint, model) = {
        let stt = state.stt.lock().map_err(|e| e.to_string())?;
        (stt.endpoint.clone(), stt.model.clone())
    };
    let mut stt = state.stt.lock().map_err(|e| e.to_string())?;
    if endpoint.is_empty() || model.is_empty() {
        stt.status = "not_configured".into();
        stt.reason = "Set an endpoint and model for speech-to-text first.".into();
        return serde_json::to_string(&*stt).map_err(|e| e.to_string());
    }
    let secret = match crate::credential::read_secret("stt", "default") {
        Ok(Some(s)) if !s.is_empty() => s,
        Ok(_) => {
            stt.status = "configured".into();
            stt.reason = "No STT credential is configured.".into();
            return serde_json::to_string(&*stt).map_err(|e| e.to_string());
        }
        Err(e) => {
            stt.status = "failed".into();
            stt.reason = format!("Native credential storage could not be queried: {e}");
            return serde_json::to_string(&*stt).map_err(|e| e.to_string());
        }
    };
    // Two-part verification: the provider must be reachable (models listed)
    // AND actually expose /audio/transcriptions — DeepSeek and NVIDIA serve
    // /models but 404 the transcription endpoint, which would otherwise pass
    // verification and break the mic on first use.
    match zylforge_kernel::ai::probe_openai_models(&endpoint, &secret, 10) {
        Ok(models) => {
            match zylforge_kernel::ai::probe_transcription_endpoint(&endpoint, &secret, 10) {
                Ok(()) => {
                    stt.status = "verified".into();
                    stt.reason = format!(
                    "Speech-to-text verified — endpoint exposes /audio/transcriptions ({} model(s) advertised).",
                    models.len()
                );
                }
                Err(e) => {
                    stt.status = "failed".into();
                    stt.reason = e;
                }
            }
        }
        Err(e) => {
            stt.status = "failed".into();
            stt.reason = format!("Speech-to-text verification failed: {e}");
        }
    }
    serde_json::to_string(&*stt).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn credential_status(provider: String, profile: String) -> Result<String, String> {
    serde_json::to_string(&crate::credential::status(&provider, &profile))
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn credential_set(provider: String, profile: String, secret: String) -> Result<String, String> {
    let result = crate::credential::set(&provider, &profile, &secret)?;
    serde_json::to_string(&result).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn credential_delete(provider: String, profile: String) -> Result<String, String> {
    let result = crate::credential::delete(&provider, &profile)?;
    serde_json::to_string(&result).map_err(|e| e.to_string())
}

// ---------------------------------------------------------------------------
// Provider connection testing
// ---------------------------------------------------------------------------

#[derive(Debug, serde::Deserialize)]
pub struct ProviderConnectionRequest {
    pub provider: String,
    #[serde(default = "default_profile")]
    pub profile: String,
    pub endpoint: String,
    pub model: String,
    /// The user explicitly enabled a custom endpoint (private/HTTP targets).
    /// Default false: private ranges and cloud metadata addresses are refused.
    #[serde(default)]
    pub allow_private: bool,
}

fn default_profile() -> String {
    "default".into()
}

#[derive(Debug, serde::Serialize)]
struct ProviderConnectionResult {
    provider: String,
    status: String,
    reason: String,
    model: Option<String>,
}

fn safe_connection_result(
    provider: &str,
    status: &str,
    reason: &str,
    model: Option<String>,
) -> Result<String, String> {
    serde_json::to_string(&ProviderConnectionResult {
        provider: provider.into(),
        status: status.into(),
        reason: reason.into(),
        model,
    })
    .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn test_ai_provider_connection(request: ProviderConnectionRequest) -> Result<String, String> {
    zylforge_kernel::ai::validate_provider_endpoint(&request.endpoint, request.allow_private)?;
    if request.provider == "ollama" || request.provider == "local-ollama" {
        let status = zylforge_kernel::ai::probe_ollama(&request.endpoint, &request.model, 3)
            .map_err(|e| e.to_string())?;
        return Ok(serde_json::json!({"provider":"ollama","status":status.availability.as_str(),"reason":match status.availability { Availability::Verified => "Ollama responded and the configured model is available.", Availability::ConfiguredUnverified => "Ollama is configured but not yet verified.", Availability::Failed => "Ollama failed the availability probe.", Availability::NotConfigured => "Ollama responded, but the configured model is not available.", Availability::Unreachable => "Ollama could not be reached.", Availability::Disabled => "Ollama is disabled.", Availability::NotInstalled => "Ollama is not installed.", },"model":status.descriptor.model}).to_string());
    }
    let secret = match crate::credential::read_secret(&request.provider, &request.profile) {
        Ok(Some(secret)) if !secret.is_empty() => secret,
        Ok(_) => {
            return safe_connection_result(
                &request.provider,
                "NOT_CONFIGURED",
                "No native credential is configured.",
                None,
            )
        }
        Err(_) => {
            return safe_connection_result(
                &request.provider,
                "ERROR",
                "Native credential storage could not be queried.",
                None,
            )
        }
    };
    let transport: Arc<dyn zylforge_kernel::ai::transport::HttpTransport> = Arc::new(
        zylforge_kernel::ai::transport::ReqwestTransport::new().map_err(|e| e.to_string())?,
    );
    let cfg = zylforge_kernel::ai::config::CloudProviderConfig {
        api_key: secret,
        base_url: request.endpoint,
        model: request.model,
        // D-08: 10 s failed honest tests of working providers — measured
        // intent latency on the configured reasoning model was 63.5 s. 90 s
        // lets a slow-but-working provider pass its own connection test; a
        // dead provider still fails with its real error, not a fake timeout.
        timeout_secs: 90,
        // D-16: temperature 0.0 intermittently yielded an empty
        // choices[0].message.content on reasoning models (AI_INVALID_RESPONSE:
        // 3 failures reproduced: t-keyswap, t4 attempt-2, t4 attempt-3; the
        // same request passed at t4 attempt-1 and t7 with the same params).
        // 0.7 restores sampling entropy so the model always returns content.
        temperature: 0.7,
    };
    let intent_request = zylforge_kernel::ai::provider::IntentRequest::new(
        "connection test: return a minimal valid engineering intent JSON",
        "Return only a valid engineering intent JSON object.",
    );
    let result = match request.provider.as_str() {
        "openai-compatible" | "openai" => {
            let provider = zylforge_kernel::ai::providers::OpenAiCompatibleProvider::new(
                "openai",
                "OpenAI-compatible",
                cfg,
                transport,
            );
            provider.infer_intent(&intent_request)
        }
        "anthropic-compatible" | "anthropic" => {
            let provider = zylforge_kernel::ai::providers::AnthropicProvider::new(
                "anthropic",
                "Anthropic-compatible",
                cfg,
                transport,
            );
            provider.infer_intent(&intent_request)
        }
        _ => {
            return safe_connection_result(
                &request.provider,
                "ERROR",
                "Unsupported provider type.",
                None,
            )
        }
    };
    match result {
        Ok(response) => safe_connection_result(
            &request.provider,
            "VERIFIED",
            "Provider responded successfully.",
            response.model,
        ),
        Err(error) => {
            let reason = format!("Provider connection test failed: {}", error);
            safe_connection_result(
                &request.provider,
                match error.code {
                    zylforge_kernel::ai::error::AiErrorCode::Auth => "AUTH_REQUIRED",
                    zylforge_kernel::ai::error::AiErrorCode::Timeout
                    | zylforge_kernel::ai::error::AiErrorCode::Transport => "UNREACHABLE",
                    _ => "ERROR",
                },
                &reason,
                None,
            )
        }
    }
}

// ---------------------------------------------------------------------------
// Provider registration
// ---------------------------------------------------------------------------

#[tauri::command]
pub fn ai_register_provider(
    state: State<'_, AppState>,
    request: ProviderConnectionRequest,
) -> Result<String, String> {
    zylforge_kernel::ai::validate_provider_endpoint(&request.endpoint, request.allow_private)?;
    // Local Ollama needs no OS credential: push the Settings-configured
    // endpoint + model into the runtime registry, then honestly probe it so
    // the returned status reflects the configured model (not the built-in
    // default). Without this, a saved Ollama model never reaches the kernel
    // and the capability report shows NOT_CONFIGURED forever.
    if request.provider == "local-ollama" || request.provider == "ollama" {
        let cfg = zylforge_kernel::ai::config::LocalProviderConfig {
            host: request.endpoint.clone(),
            model: request.model.clone(),
            // Match the cloud registration bound (D-08): a cold first load of
            // a locally hosted model can exceed the 30 s default.
            timeout_secs: 90,
        };
        {
            let mut ai = state.ai.lock().map_err(|e| e.to_string())?;
            ai.register_local_provider(cfg);
        }
        let probe = zylforge_kernel::ai::probe_ollama(&request.endpoint, &request.model, 3);
        let (status, reason, model) = match probe {
            Ok(status) => {
                let reason = match status.availability {
                    Availability::Verified => {
                        "Ollama responded and the configured model is available."
                    }
                    Availability::ConfiguredUnverified => {
                        "Ollama is configured but not yet verified."
                    }
                    Availability::Failed => "Ollama failed the availability probe.",
                    Availability::NotConfigured => {
                        "Ollama responded, but the configured model is not available."
                    }
                    Availability::Unreachable => "Ollama could not be reached.",
                    Availability::Disabled => "Ollama is disabled.",
                    Availability::NotInstalled => "Ollama is not installed.",
                };
                (
                    status.availability.as_str().to_string(),
                    reason.to_string(),
                    status.descriptor.model,
                )
            }
            Err(e) => (
                "UNREACHABLE".to_string(),
                format!("Local Ollama registered, but the availability probe failed: {e}"),
                Some(request.model.clone()),
            ),
        };
        return safe_connection_result(&request.provider, &status, &reason, model);
    }
    let (kind, kind_label): (ProviderKind, &str) = match request.provider.as_str() {
        "openai-compatible" | "openai" => (ProviderKind::OpenAiCompatible, "OpenAI-compatible"),
        "anthropic-compatible" | "anthropic" => (ProviderKind::Anthropic, "Anthropic-compatible"),
        _ => {
            return serde_json::to_string(&ProviderConnectionResult {
                provider: request.provider.clone(),
                status: "ERROR".into(),
                reason: "Unsupported provider type for registration.".into(),
                model: None,
            })
            .map_err(|e| e.to_string())
        }
    };

    let secret = match crate::credential::read_secret(&request.provider, &request.profile) {
        Ok(Some(secret)) if !secret.is_empty() => secret,
        Ok(_) => {
            return serde_json::to_string(&ProviderConnectionResult {
                provider: request.provider.clone(),
                status: "NOT_CONFIGURED".into(),
                reason: "No native credential is configured for this provider.".into(),
                model: None,
            })
            .map_err(|e| e.to_string())
        }
        Err(_) => {
            return serde_json::to_string(&ProviderConnectionResult {
                provider: request.provider.clone(),
                status: "ERROR".into(),
                reason: "Native credential storage could not be queried.".into(),
                model: None,
            })
            .map_err(|e| e.to_string())
        }
    };

    // Verify the provider before reporting it ready: an OpenAI-compatible
    // provider is probed via GET /models (10 s); Anthropic has no such catalog
    // and is only marked verified by a successful connection test.
    let probe = if kind == ProviderKind::OpenAiCompatible {
        Some(zylforge_kernel::ai::probe_openai_models(
            &request.endpoint,
            &secret,
            10,
        ))
    } else {
        None
    };
    let (availability, status, reason) = match probe {
        Some(Ok(models)) => (
            Availability::Verified,
            "VERIFIED".to_string(),
            format!(
                "{kind_label} registered and verified ({} model(s) advertised).",
                models.len()
            ),
        ),
        Some(Err(e)) => (
            Availability::Failed,
            "FAILED".to_string(),
            format!("{kind_label} registered but verification failed: {e}"),
        ),
        None => (
            Availability::ConfiguredUnverified,
            "CONFIGURED_UNVERIFIED".to_string(),
            format!("{kind_label} registered but not verified — run the connection test."),
        ),
    };

    let cfg = zylforge_kernel::ai::config::CloudProviderConfig {
        api_key: secret,
        base_url: request.endpoint.clone(),
        model: request.model.clone(),
        // D-08: this timeout is the registered provider's request bound AND
        // feeds chat_timeout_cap() (max provider timeout + 5 s). 30 s killed
        // reasoning-model streams whose first real round trip measured 23.1 s
        // (intermittent deaths); 90 s bounds a hung provider while letting a
        // slow-but-working one finish.
        timeout_secs: 90,
        // D-16: see the connection-test site above — 0.0 intermittently
        // produced empty message.content on reasoning models; 0.7 fixed every
        // reproduced failure without altering the response contract.
        temperature: 0.7,
    };

    {
        let mut ai = state.ai.lock().map_err(|e| e.to_string())?;
        ai.register_cloud_provider(kind, cfg, availability);
    }

    serde_json::to_string(&ProviderConnectionResult {
        provider: request.provider.clone(),
        status,
        reason,
        model: Some(request.model.clone()),
    })
    .map_err(|e| e.to_string())
}

// ---------------------------------------------------------------------------
// Model listing
// ---------------------------------------------------------------------------

/// List the models a configured OpenAI-compatible endpoint advertises, using the
/// stored credential. Used by Settings to validate a typed model id against the
/// provider's real catalog. The secret is read natively and never returned.
#[tauri::command]
pub fn ai_list_models(request: ProviderConnectionRequest) -> Result<String, String> {
    zylforge_kernel::ai::validate_provider_endpoint(&request.endpoint, request.allow_private)?;
    if request.provider == "local-ollama" || request.provider == "ollama" {
        return Err(
            "AI_BAD_REQUEST: model listing is not supported for local Ollama in this build".into(),
        );
    }
    if request.provider != "openai-compatible" && request.provider != "openai" {
        return Err(format!(
            "AI_BAD_REQUEST: model listing is only supported by OpenAI-compatible providers, not {}",
            request.provider
        ));
    }
    let secret = match crate::credential::read_secret(&request.provider, &request.profile) {
        Ok(Some(secret)) if !secret.is_empty() => secret,
        Ok(_) => {
            return Err(
                "AI_NOT_CONFIGURED: no native credential is configured for this provider".into(),
            )
        }
        Err(_) => {
            return Err(
                "AI_CREDENTIAL_ERROR: native credential storage could not be queried".into(),
            )
        }
    };
    let models = zylforge_kernel::ai::probe_openai_models(&request.endpoint, &secret, 10)?;
    serde_json::to_string(&serde_json::json!({ "models": models })).map_err(|e| e.to_string())
}

// ---------------------------------------------------------------------------
// Chat
// ---------------------------------------------------------------------------

#[tauri::command]
pub fn ai_chat_send(
    state: State<'_, AppState>,
    request: serde_json::Value,
) -> Result<String, String> {
    let request: zylforge_kernel::ai::chat::ChatRequest =
        serde_json::from_value(request).map_err(|e| format!("AI_BAD_REQUEST: {e}"))?;

    let cap = {
        let ai = state.ai.lock().map_err(|e| e.to_string())?;
        ai.chat_timeout_cap()
    };

    let ai = state.ai.clone();
    let (sender, receiver) =
        std::sync::mpsc::channel::<Result<zylforge_kernel::ai::chat::ChatReply, String>>();
    std::thread::spawn(move || {
        let result = match ai.lock() {
            Ok(runtime) => runtime.chat(&request).map_err(|e| e.to_string()),
            Err(e) => Err(format!("AI_INTERNAL_ERROR: AI runtime lock poisoned: {e}")),
        };
        let _ = sender.send(result);
    });

    match receiver.recv_timeout(cap) {
        Ok(Ok(reply)) => serde_json::to_string(&reply).map_err(|e| e.to_string()),
        Ok(Err(error)) => Err(error),
        Err(std::sync::mpsc::RecvTimeoutError::Timeout) => {
            Err("AI_TIMEOUT: provider did not respond within the configured timeout".to_string())
        }
        Err(std::sync::mpsc::RecvTimeoutError::Disconnected) => {
            Err("AI_TIMEOUT: provider thread terminated without a result".to_string())
        }
    }
}

#[tauri::command]
pub fn ai_chat_stream_start(
    app: AppHandle,
    state: State<'_, AppState>,
    request: serde_json::Value,
) -> Result<String, String> {
    let request: zylforge_kernel::ai::chat::ChatRequest =
        serde_json::from_value(request).map_err(|e| format!("AI_BAD_REQUEST: {e}"))?;

    let stream = {
        let ai = state.ai.lock().map_err(|e| e.to_string())?;
        ai.chat_stream_start(&request).map_err(|e| e.to_string())?
    };
    let stream_id = stream.stream_id.clone();
    let stream_id_for_events = stream_id.clone();
    let receiver = stream.receiver;

    std::thread::spawn(move || {
        use zylforge_kernel::ai::chat::StreamEvent;
        let mut saw_terminal = false;
        while let Ok(event) = receiver.recv() {
            match event {
                StreamEvent::Delta(delta) => {
                    let _ = app.emit(
                        "ai://stream",
                        serde_json::json!({ "stream_id": stream_id_for_events, "delta": delta }),
                    );
                }
                StreamEvent::ToolCall(call) => {
                    let _ = app.emit(
                        "ai://stream-tool-call",
                        serde_json::json!({
                            "stream_id": stream_id_for_events,
                            "tool_call": call,
                        }),
                    );
                }
                StreamEvent::Done { provider_id, model } => {
                    let _ = app.emit(
                        "ai://stream-done",
                        serde_json::json!({
                            "stream_id": stream_id_for_events,
                            "provider_id": provider_id,
                            "model": model,
                        }),
                    );
                    saw_terminal = true;
                    break;
                }
                StreamEvent::Error(error) => {
                    let _ = app.emit(
                        "ai://stream-error",
                        serde_json::json!({ "stream_id": stream_id_for_events, "error": error }),
                    );
                    saw_terminal = true;
                    break;
                }
            }
        }
        // D-20: if the kernel channel ends WITHOUT a terminal event (worker
        // panic / early drop), tell the renderer now instead of leaving it to
        // wait out the long renderer backstop with a silent conversation.
        if !saw_terminal {
            let _ = app.emit(
                "ai://stream-error",
                serde_json::json!({
                    "stream_id": stream_id_for_events,
                    "error": "AI_TRANSPORT_ERROR: provider stream ended without a result",
                }),
            );
        }
    });

    serde_json::to_string(&serde_json::json!({ "stream_id": stream_id })).map_err(|e| e.to_string())
}

// ---------------------------------------------------------------------------
// Transcription
// ---------------------------------------------------------------------------

#[derive(Debug, serde::Deserialize)]
pub struct TranscribeAudioRequest {
    pub provider: String,
    #[serde(default = "default_profile")]
    pub profile: String,
    pub endpoint: String,
    pub model: String,
    #[serde(default)]
    pub audio: Vec<u8>,
    #[serde(default)]
    pub mime_type: String,
}

#[tauri::command]
pub fn ai_transcribe_audio(request: TranscribeAudioRequest) -> Result<String, String> {
    if !matches!(
        request.provider.as_str(),
        "openai-compatible" | "openai" | "stt"
    ) {
        return Err("AI_BAD_REQUEST: transcription is supported only by OpenAI-compatible providers or the dedicated STT provider".into());
    }
    let secret = match crate::credential::read_secret(&request.provider, &request.profile) {
        Ok(Some(secret)) if !secret.is_empty() => secret,
        Ok(_) => {
            return Err(
                "AI_NOT_CONFIGURED: no native credential is configured for this provider".into(),
            )
        }
        Err(e) => {
            return Err(format!(
                "AI_CREDENTIAL_ERROR: native credential storage could not be queried: {e}"
            ))
        }
    };
    let cfg = zylforge_kernel::ai::config::CloudProviderConfig {
        api_key: secret,
        base_url: request.endpoint,
        model: request.model,
        timeout_secs: 60,
        temperature: 0.0,
    };
    let mime = if request.mime_type.trim().is_empty() {
        "audio/webm"
    } else {
        request.mime_type.trim()
    };
    let result = zylforge_kernel::ai::transcribe_audio(&cfg, &request.audio, mime)
        .map_err(|e| e.to_string())?;
    serde_json::to_string(&result).map_err(|e| e.to_string())
}
