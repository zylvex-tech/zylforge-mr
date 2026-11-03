//! Provider registry, selection policy, and failover.
//!
//! Selection rules (the honest core of the master directive):
//!   * The offline template is the legitimate default ONLY when no cloud/local
//!     provider is configured. Once a real provider is registered, the template
//!     is never a silent fallback that hides that provider's failure.
//!   * Among ready real providers, requests fail over in priority order (the
//!     user's `preferred_provider` first, then registration order). Every
//!     attempt is recorded in a [`SelectionTrace`] and logged.
//!   * If real providers are configured but none are ready, we return
//!     `AI_PROVIDER_UNAVAILABLE` — we do NOT quietly answer from the template.
//!   * If ready providers are all attempted and all fail, we return the last
//!     typed error (`AI_TIMEOUT`, `AI_AUTH_REJECTED`, …) — never a canned answer.

use std::sync::Arc;

use serde::Serialize;

use super::error::AiError;
use super::intent::{validate_and_normalize, IntentEnvelope, PromptBuilder};
use super::provider::{AiProvider, ProviderDescriptor, ProviderKind, ProviderStatus};

/// One provider attempt (or skip) during resolution — the audit trail.
#[derive(Debug, Clone, Serialize)]
pub struct AttemptRecord {
    pub provider_id: String,
    pub kind: ProviderKind,
    pub availability: String,
    /// `"selected"`, `"skipped_not_ready"`, or a stable error code string.
    pub outcome: String,
}

/// The full record of how a resolution chose (or failed to choose) a provider.
#[derive(Debug, Clone, Default, Serialize)]
pub struct SelectionTrace {
    pub attempts: Vec<AttemptRecord>,
    pub selected_provider: Option<String>,
    pub reason: String,
}

#[derive(Default)]
pub struct ProviderRegistry {
    providers: Vec<Arc<dyn AiProvider>>,
}

impl ProviderRegistry {
    pub fn new() -> Self {
        Self {
            providers: Vec::new(),
        }
    }

    /// Register a provider. Registration order is the failover priority order
    /// (after any explicit `preferred_provider`).
    pub fn register(&mut self, provider: Arc<dyn AiProvider>) {
        log::info!(
            "[ai] registered provider {} ({})",
            provider.descriptor().id,
            provider.descriptor().kind.label()
        );
        self.providers.push(provider);
    }

    /// Register a provider, replacing any existing provider with the same id.
    /// Used for runtime re-configuration (e.g. the user updates the endpoint,
    /// model, or credential from Settings): the latest configuration wins and
    /// stale providers of the same id never linger.
    pub fn register_or_replace(&mut self, provider: Arc<dyn AiProvider>) {
        let id = provider.descriptor().id.clone();
        self.providers.retain(|p| p.descriptor().id != id);
        log::info!(
            "[ai] re-registered provider {} ({})",
            id,
            provider.descriptor().kind.label()
        );
        self.providers.push(provider);
    }

    pub fn descriptors(&self) -> Vec<ProviderDescriptor> {
        self.providers.iter().map(|p| p.descriptor()).collect()
    }

    /// Live status (descriptor + probed availability) for every provider — the
    /// shape the UI consumes. Note: for local providers this performs the probe.
    pub fn statuses(&self) -> Vec<ProviderStatus> {
        self.providers
            .iter()
            .map(|p| ProviderStatus {
                descriptor: p.descriptor(),
                availability: p.availability(),
            })
            .collect()
    }

    /// Look up a registered provider by id (for chat completion dispatch).
    pub fn provider_by_id(&self, id: &str) -> Option<Arc<dyn AiProvider>> {
        self.providers
            .iter()
            .find(|p| p.descriptor().id == id)
            .cloned()
    }

    pub fn is_empty(&self) -> bool {
        self.providers.is_empty()
    }

    fn log_trace(&self, trace: &SelectionTrace) {
        let summary: Vec<String> = trace
            .attempts
            .iter()
            .map(|a| format!("{}:{}", a.provider_id, a.outcome))
            .collect();
        log::info!(
            "[ai] selection trace: [{}] selected={:?} reason=\"{}\"",
            summary.join(", "),
            trace.selected_provider,
            trace.reason
        );
    }

    fn run_single(
        &self,
        idx: usize,
        prompt: &str,
        request: &super::provider::IntentRequest,
        descriptor: &ProviderDescriptor,
        reason: &str,
        mut trace: SelectionTrace,
    ) -> Result<(IntentEnvelope, SelectionTrace), AiError> {
        log::info!(
            "[ai] attempting provider {} ({})",
            descriptor.id,
            descriptor.kind.label()
        );
        match self.providers[idx]
            .infer_intent(request)
            .and_then(|resp| validate_and_normalize(prompt, descriptor, &resp))
        {
            Ok(env) => {
                trace.attempts.push(AttemptRecord {
                    provider_id: descriptor.id.clone(),
                    kind: descriptor.kind,
                    availability: "READY".into(),
                    outcome: "selected".into(),
                });
                trace.selected_provider = Some(descriptor.id.clone());
                trace.reason = reason.to_string();
                self.log_trace(&trace);
                Ok((env, trace))
            }
            Err(e) => {
                log::warn!("[ai] provider {} failed: {}", descriptor.id, e);
                trace.attempts.push(AttemptRecord {
                    provider_id: descriptor.id.clone(),
                    kind: descriptor.kind,
                    availability: "READY".into(),
                    outcome: e.code_str().into(),
                });
                trace.reason = format!("provider {} failed: {}", descriptor.id, e.code_str());
                self.log_trace(&trace);
                Err(e)
            }
        }
    }

    /// Resolve a prompt to a validated [`IntentEnvelope`], applying the selection
    /// policy and failover described in the module docs.
    pub fn resolve(
        &self,
        prompt: &str,
        preferred: Option<&str>,
    ) -> Result<(IntentEnvelope, SelectionTrace), AiError> {
        let request = PromptBuilder::build(prompt)?;
        let mut trace = SelectionTrace::default();

        // Snapshot descriptor + availability once (local availability probes the
        // network, so we don't want to do it twice).
        let snapshot: Vec<(ProviderDescriptor, super::provider::Availability)> = self
            .providers
            .iter()
            .map(|p| (p.descriptor(), p.availability()))
            .collect();

        let template_idx = snapshot
            .iter()
            .position(|(d, _)| matches!(d.kind, ProviderKind::Template));

        let mut real_idxs: Vec<usize> = (0..snapshot.len())
            .filter(|&i| !matches!(snapshot[i].0.kind, ProviderKind::Template))
            .collect();

        // Explicit preference bumps a real provider to the front (stable).
        if let Some(pref) = preferred {
            real_idxs.sort_by_key(|&i| usize::from(snapshot[i].0.id != pref));
        }

        // Honest opt-in: the user may explicitly select the offline template.
        if let (Some(pref), Some(t)) = (preferred, template_idx) {
            if snapshot[t].0.id == pref {
                return self.run_single(
                    t,
                    prompt,
                    &request,
                    &snapshot[t].0,
                    "explicitly selected offline template",
                    trace,
                );
            }
        }

        // No real provider configured → the template is the legitimate default.
        if real_idxs.is_empty() {
            if let Some(t) = template_idx {
                return self.run_single(
                    t,
                    prompt,
                    &request,
                    &snapshot[t].0,
                    "no cloud/local provider configured; using offline template",
                    trace,
                );
            }
            return Err(AiError::not_configured("no AI provider is configured"));
        }

        // Record not-ready real providers for observability.
        for &i in &real_idxs {
            if !snapshot[i].1.is_ready() {
                let (d, a) = &snapshot[i];
                log::info!("[ai] {} not ready ({}); skipping", d.id, a.as_str());
                trace.attempts.push(AttemptRecord {
                    provider_id: d.id.clone(),
                    kind: d.kind,
                    availability: a.as_str().into(),
                    outcome: "skipped_not_ready".into(),
                });
            }
        }

        let ready: Vec<usize> = real_idxs
            .iter()
            .copied()
            .filter(|&i| snapshot[i].1.is_ready())
            .collect();

        // Real providers configured but none ready: report unavailable. Do NOT
        // silently answer from the template — that would mask the real failure.
        if ready.is_empty() {
            let summary: Vec<String> = real_idxs
                .iter()
                .map(|&i| format!("{}={}", snapshot[i].0.id, snapshot[i].1.as_str()))
                .collect();
            trace.reason = "all configured providers unavailable".into();
            self.log_trace(&trace);
            return Err(AiError::unavailable(format!(
                "no configured AI provider is available ({})",
                summary.join(", ")
            )));
        }

        // Failover across ready real providers, in priority order.
        let mut last_err: Option<AiError> = None;
        for &i in &ready {
            let descriptor = &snapshot[i].0;
            log::info!(
                "[ai] attempting provider {} ({})",
                descriptor.id,
                descriptor.kind.label()
            );
            match self.providers[i]
                .infer_intent(&request)
                .and_then(|resp| validate_and_normalize(prompt, descriptor, &resp))
            {
                Ok(env) => {
                    trace.attempts.push(AttemptRecord {
                        provider_id: descriptor.id.clone(),
                        kind: descriptor.kind,
                        availability: "READY".into(),
                        outcome: "selected".into(),
                    });
                    trace.selected_provider = Some(descriptor.id.clone());
                    trace.reason = format!("provider {} produced a valid intent", descriptor.id);
                    self.log_trace(&trace);
                    return Ok((env, trace));
                }
                Err(e) => {
                    log::warn!("[ai] provider {} failed: {}", descriptor.id, e);
                    let candidate = e.code.is_failover_candidate();
                    trace.attempts.push(AttemptRecord {
                        provider_id: descriptor.id.clone(),
                        kind: descriptor.kind,
                        availability: "READY".into(),
                        outcome: e.code_str().into(),
                    });
                    last_err = Some(e);
                    if !candidate {
                        break;
                    }
                }
            }
        }

        let err =
            last_err.unwrap_or_else(|| AiError::unavailable("no ready provider produced a result"));
        trace.reason = format!("all ready providers failed; last error {}", err.code_str());
        self.log_trace(&trace);
        Err(err)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::ai::config::CloudProviderConfig;
    use crate::ai::providers::{
        AnthropicProvider, OpenAiCompatibleProvider, TemplateProvider, TEMPLATE_PROVIDER_ID,
    };
    use crate::ai::testutil::MockTransport;
    use crate::ai::transport::HttpResponse;
    use serde_json::json;

    fn cloud_cfg(model: &str) -> CloudProviderConfig {
        CloudProviderConfig {
            api_key: "sk-test".into(),
            base_url: "https://api.example.com/v1".into(),
            model: model.into(),
            timeout_secs: 5,
            temperature: 0.2,
        }
    }

    fn openai_ok_body(name: &str) -> String {
        let content = json!({
            "name": name,
            "requirements": [ { "description": "do a thing", "priority": "High" } ]
        })
        .to_string();
        json!({ "model": "m", "choices": [ { "message": { "content": content } } ] }).to_string()
    }

    fn openai_provider(id: &str, mock: Arc<MockTransport>) -> Arc<dyn AiProvider> {
        Arc::new(
            OpenAiCompatibleProvider::new(id, id, cloud_cfg("m"), mock)
                .with_availability(crate::ai::provider::Availability::Verified),
        )
    }

    #[test]
    fn empty_prompt_is_bad_request() {
        let mut reg = ProviderRegistry::new();
        reg.register(Arc::new(TemplateProvider::new()));
        let err = reg.resolve("   ", None).unwrap_err();
        assert_eq!(err.code_str(), "AI_BAD_REQUEST");
    }

    #[test]
    fn template_is_default_when_no_real_provider_configured() {
        let mut reg = ProviderRegistry::new();
        reg.register(Arc::new(TemplateProvider::new()));
        let (env, trace) = reg.resolve("design a bracket", None).unwrap();
        assert_eq!(
            trace.selected_provider.as_deref(),
            Some(TEMPLATE_PROVIDER_ID)
        );
        assert!(env.metadata.is_template);
        assert!(!env.metadata.derived_from_model);
        assert!(trace.reason.contains("offline template"));
    }

    #[test]
    fn ready_cloud_provider_is_selected_over_template() {
        let mock = Arc::new(MockTransport::new().push_post(Ok(HttpResponse {
            status: 200,
            body: openai_ok_body("Bracket"),
        })));
        let mut reg = ProviderRegistry::new();
        reg.register(Arc::new(TemplateProvider::new()));
        reg.register(openai_provider("openai", mock));

        let (env, trace) = reg.resolve("design a bracket", None).unwrap();
        assert_eq!(trace.selected_provider.as_deref(), Some("openai"));
        assert!(env.metadata.derived_from_model);
        assert!(!env.metadata.is_template);
    }

    #[test]
    fn failover_moves_to_next_real_provider_and_never_uses_template() {
        // First real provider 503s; second succeeds. Template must NOT be used.
        let failing = Arc::new(MockTransport::new().push_post(Ok(HttpResponse {
            status: 503,
            body: "overloaded".into(),
        })));
        let working = Arc::new(MockTransport::new().push_post(Ok(HttpResponse {
            status: 200,
            body: openai_ok_body("Frame"),
        })));

        let mut reg = ProviderRegistry::new();
        reg.register(Arc::new(TemplateProvider::new()));
        reg.register(openai_provider("primary", failing));
        reg.register(openai_provider("secondary", working));

        let (env, trace) = reg.resolve("design a frame", None).unwrap();
        assert_eq!(trace.selected_provider.as_deref(), Some("secondary"));
        assert_eq!(env.name, "Frame");
        assert!(env.metadata.derived_from_model);

        // The trace shows the primary failed, then the secondary was selected.
        let primary = trace
            .attempts
            .iter()
            .find(|a| a.provider_id == "primary")
            .unwrap();
        assert_eq!(primary.outcome, "AI_PROVIDER_UNAVAILABLE");
        assert!(trace
            .attempts
            .iter()
            .any(|a| a.provider_id == "secondary" && a.outcome == "selected"));
        // Template never appears as selected.
        assert_ne!(
            trace.selected_provider.as_deref(),
            Some(TEMPLATE_PROVIDER_ID)
        );
    }

    #[test]
    fn configured_but_unavailable_real_provider_does_not_fall_back_to_template() {
        // A cloud provider with a blank key is NotConfigured (not ready). Even
        // though the template is registered, resolution must report UNAVAILABLE
        // rather than silently answering from the template.
        let mut blank = cloud_cfg("m");
        blank.api_key = String::new();
        let unavailable: Arc<dyn AiProvider> = Arc::new(OpenAiCompatibleProvider::new(
            "openai",
            "openai",
            blank,
            Arc::new(MockTransport::new()),
        ));

        let mut reg = ProviderRegistry::new();
        reg.register(Arc::new(TemplateProvider::new()));
        reg.register(unavailable);

        let err = reg.resolve("design a bracket", None).unwrap_err();
        assert_eq!(err.code_str(), "AI_PROVIDER_UNAVAILABLE");
    }

    #[test]
    fn all_ready_providers_failing_returns_typed_error_not_template() {
        let a = Arc::new(MockTransport::new().push_post(Err(AiError::timeout("t"))));
        let b = Arc::new(MockTransport::new().push_post(Err(AiError::timeout("t"))));
        let mut reg = ProviderRegistry::new();
        reg.register(Arc::new(TemplateProvider::new()));
        reg.register(openai_provider("a", a));
        reg.register(openai_provider("b", b));

        let err = reg.resolve("design a bracket", None).unwrap_err();
        assert_eq!(err.code_str(), "AI_TIMEOUT");
    }

    #[test]
    fn preferred_provider_is_tried_first() {
        // Register anthropic first, openai second, but prefer openai.
        let anthropic_mock = Arc::new(
            MockTransport::new().push_post(Ok(HttpResponse {
                status: 200,
                body: json!({ "model": "m", "content": [ { "type": "text", "text":
                openai_ok_body_content("FromAnthropic") } ] })
                .to_string(),
            })),
        );
        let openai_mock = Arc::new(MockTransport::new().push_post(Ok(HttpResponse {
            status: 200,
            body: openai_ok_body("FromOpenAI"),
        })));

        let mut reg = ProviderRegistry::new();
        reg.register(Arc::new(
            AnthropicProvider::new("anthropic", "anthropic", cloud_cfg("m"), anthropic_mock)
                .with_availability(crate::ai::provider::Availability::Verified),
        ));
        reg.register(openai_provider("openai", openai_mock));

        let (env, trace) = reg.resolve("x", Some("openai")).unwrap();
        assert_eq!(trace.selected_provider.as_deref(), Some("openai"));
        assert_eq!(env.name, "FromOpenAI");
    }

    #[test]
    fn register_or_replace_replaces_the_same_id_and_keeps_others() {
        let a_mock = Arc::new(MockTransport::new().push_post(Ok(HttpResponse {
            status: 200,
            body: openai_ok_body("FromFirst"),
        })));
        let b_mock = Arc::new(MockTransport::new().push_post(Ok(HttpResponse {
            status: 200,
            body: openai_ok_body("FromReplacement"),
        })));
        let c_mock = Arc::new(MockTransport::new().push_post(Ok(HttpResponse {
            status: 200,
            body: openai_ok_body("FromOther"),
        })));

        let mut reg = ProviderRegistry::new();
        reg.register(Arc::new(TemplateProvider::new()));
        reg.register(openai_provider("openai", a_mock));
        reg.register(openai_provider("other", c_mock));
        assert!(reg.provider_by_id("openai").is_some());

        // Re-register the same id: the old provider must be replaced, not
        // duplicated (this is the runtime re-configuration path the shell uses
        // when the user updates endpoint/model/credential in Settings).
        reg.register_or_replace(openai_provider("openai", b_mock));

        let ids = reg
            .statuses()
            .iter()
            .map(|s| s.descriptor.id.clone())
            .collect::<Vec<_>>();
        assert_eq!(
            ids.iter().filter(|id| *id == "openai").count(),
            1,
            "no duplicate ids"
        );
        assert_eq!(
            ids.iter().filter(|id| *id == "other").count(),
            1,
            "other provider kept"
        );

        let (env, trace) = reg.resolve("x", Some("openai")).unwrap();
        assert_eq!(trace.selected_provider.as_deref(), Some("openai"));
        assert_eq!(env.name, "FromReplacement");
    }

    // Helper: the inner content string an Anthropic text block would carry.
    fn openai_ok_body_content(name: &str) -> String {
        json!({
            "name": name,
            "requirements": [ { "description": "do a thing", "priority": "High" } ]
        })
        .to_string()
    }
}
