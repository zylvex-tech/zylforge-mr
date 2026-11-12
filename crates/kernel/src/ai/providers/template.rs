//! The deterministic offline template provider.
//!
//! This is NOT a language model. It expands a fixed, honestly-labelled template
//! around the user's prompt so the offline application still has a concrete
//! intent to present. `validate_and_normalize` stamps `is_template: true`,
//! `derived_from_model: false`, and `confidence: null` from this provider's
//! [`ProviderKind::Template`] identity — the template cannot dress itself up as
//! model output.
//!
//! Per the master directive, the template is the legitimate default ONLY when no
//! real (cloud/local) provider is configured. It is never a silent failover that
//! masks a configured provider's failure — the registry enforces that.

use serde_json::json;

use crate::ai::chat::{ChatProviderReply, ChatRequest};
use crate::ai::error::AiError;
use crate::ai::provider::{
    AiProvider, Availability, IntentRequest, ProviderCapabilities, ProviderDescriptor,
    ProviderKind, ProviderResponse,
};

pub const TEMPLATE_PROVIDER_ID: &str = "template-offline";

pub struct TemplateProvider;

impl TemplateProvider {
    pub fn new() -> Self {
        Self
    }
}

impl Default for TemplateProvider {
    fn default() -> Self {
        Self::new()
    }
}

impl AiProvider for TemplateProvider {
    fn descriptor(&self) -> ProviderDescriptor {
        ProviderDescriptor {
            id: TEMPLATE_PROVIDER_ID.to_string(),
            name: "Offline Template (not a language model)".to_string(),
            kind: ProviderKind::Template,
            capabilities: ProviderCapabilities {
                structured_output: true,
                streaming: false,
                offline: true,
                requires_auth: false,
            },
            model: None,
            endpoint: None,
        }
    }

    fn availability(&self) -> Availability {
        // Deterministic and local — always ready.
        Availability::Verified
    }

    fn infer_intent(&self, request: &IntentRequest) -> Result<ProviderResponse, AiError> {
        log::debug!("[template-offline] expanding deterministic intent template");

        // Model-facing fields only. The kernel stamps provenance/confidence.
        let raw = json!({
            "name": format!("{} (template)", request.prompt.chars().take(30).collect::<String>()),
            "requirements": [
                {
                    "id": "req-001",
                    "description": "Example requirement — replace with a real specification",
                    "priority": "High"
                },
                {
                    "id": "req-002",
                    "description": "Example requirement — must be manufacturable with standard processes",
                    "priority": "Critical"
                }
            ],
            "constraints": [
                { "type": "manufacturing", "expression": "min_feature_size >= 1.0mm" },
                { "type": "material", "expression": "yield_strength >= 200MPa" }
            ]
        });

        Ok(ProviderResponse {
            raw_json: raw.to_string(),
            model: None,
            reported_confidence: None,
        })
    }

    fn chat(&self, request: &ChatRequest) -> Result<ChatProviderReply, AiError> {
        Ok(ChatProviderReply {
            reply: crate::ai::chat::template_chat_text(request),
            model: None,
            // The deterministic template never calls tools.
            tool_calls: Vec::new(),
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::ai::intent::{validate_and_normalize, TrustLevel};

    #[test]
    fn template_is_ready_and_offline() {
        let p = TemplateProvider::new();
        assert!(p.availability().is_ready());
        assert!(p.descriptor().capabilities.offline);
        assert!(!p.descriptor().kind.is_model_derived());
    }

    #[test]
    fn template_output_is_honestly_flagged_after_normalization() {
        let p = TemplateProvider::new();
        let req = IntentRequest::new("design a drone frame for 3kg payload", "sys");
        let resp = p.infer_intent(&req).unwrap();
        let env = validate_and_normalize(&req.prompt, &p.descriptor(), &resp).unwrap();

        assert!(env.metadata.is_template);
        assert!(!env.metadata.derived_from_model);
        assert!(env.metadata.confidence.is_none());
        assert_eq!(env.metadata.phase, "0a_template");
        assert_eq!(env.prompt_echo, "design a drone frame for 3kg payload");
        assert_eq!(env.trust_level, TrustLevel::AiSuggestion);
        assert_eq!(env.requirements.len(), 2);
        assert_eq!(env.constraints.len(), 2);
        assert!(env.constraints.iter().all(|c| !c.validated));
    }
}
