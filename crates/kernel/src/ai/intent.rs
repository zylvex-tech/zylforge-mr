//! The NL → structured → validated → normalized intent pipeline.
//!
//! Flow: user prompt + versioned system prompt → provider → raw JSON →
//! [`validate_and_normalize`] → [`IntentEnvelope`] (the wire contract) →
//! [`IntentEnvelope::to_engineering_intent`] → the authoritative
//! [`crate::eim::EngineeringIntent`] the planner consumes.
//!
//! Kernel-authority boundary: the model only ever supplies `name`,
//! `requirements`, and `constraints`. The kernel — not the model — stamps
//! provenance, confidence, phase, and forces every constraint `validated:false`.
//! A model cannot mark its own output validated or claim to be a template when
//! it is not; those fields are synthesized here from the provider's identity.

use serde::{Deserialize, Serialize};

use crate::eim::{Constraint, ConstraintType, EngineeringIntent, Priority, Requirement};

use super::error::AiError;
use super::provider::{IntentRequest, ProviderDescriptor, ProviderKind, ProviderResponse};

/// The versioned engineering system prompt, compiled in from a reviewable file.
pub const ENGINEERING_SYSTEM_PROMPT: &str = include_str!("prompts/engineering_system.md");

/// Semantic version of the system-prompt contract. Bump when the .md changes
/// behaviourally.
pub const SYSTEM_PROMPT_VERSION: &str = "1.0.0";

/// Builds provider requests by attaching the versioned system prompt.
pub struct PromptBuilder;

impl PromptBuilder {
    pub fn build(user_prompt: &str) -> Result<IntentRequest, AiError> {
        let trimmed = user_prompt.trim();
        if trimmed.is_empty() {
            return Err(AiError::bad_request("prompt is empty"));
        }
        Ok(IntentRequest::new(trimmed, ENGINEERING_SYSTEM_PROMPT))
    }
}

/// How much trust the *presentation* layer may place in this output. Stage B
/// output is always a suggestion — nothing here is kernel-verified yet.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum TrustLevel {
    #[serde(rename = "AI_SUGGESTION")]
    AiSuggestion,
    #[serde(rename = "AI_PLAN")]
    AiPlan,
    #[serde(rename = "KERNEL_VERIFIED")]
    KernelVerified,
    #[serde(rename = "EXECUTION_COMPLETE")]
    ExecutionComplete,
}

// ---------------------------------------------------------------------------
// Model-facing schema — the ONLY thing a provider is trusted to supply.
// Unknown fields are ignored (serde default), so the template's richer JSON and
// a bare model JSON both parse.
// ---------------------------------------------------------------------------

#[derive(Debug, Deserialize)]
struct ModelIntent {
    #[serde(default)]
    name: String,
    #[serde(default)]
    requirements: Vec<ModelRequirement>,
    #[serde(default)]
    constraints: Vec<ModelConstraint>,
}

#[derive(Debug, Deserialize)]
struct ModelRequirement {
    #[serde(default)]
    id: Option<String>,
    #[serde(default)]
    description: String,
    #[serde(default)]
    priority: String,
    #[serde(default)]
    value: Option<f64>,
    #[serde(default)]
    unit: Option<String>,
}

#[derive(Debug, Deserialize)]
struct ModelConstraint {
    #[serde(rename = "type", default)]
    constraint_type: String,
    #[serde(default)]
    expression: String,
    // Deliberately parsed but IGNORED — the kernel forces `validated:false`.
    #[serde(default)]
    #[allow(dead_code)]
    validated: Option<bool>,
}

// ---------------------------------------------------------------------------
// Wire contract — what `nl_to_intent` returns. Superset of the historical
// template shape (backward-compatible) plus server-stamped provenance.
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WireRequirement {
    pub id: String,
    pub description: String,
    pub priority: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub value: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub unit: Option<String>,
    pub origin: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WireConstraint {
    #[serde(rename = "type")]
    pub constraint_type: String,
    pub expression: String,
    pub validated: bool,
    pub origin: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IntentMetadata {
    pub generator: String,
    pub is_template: bool,
    pub derived_from_model: bool,
    pub confidence: Option<f64>,
    pub note: String,
    pub phase: String,
    pub system_prompt_version: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProviderProvenance {
    pub id: String,
    pub name: String,
    pub kind: ProviderKind,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub model: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub endpoint: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IntentEnvelope {
    pub name: String,
    pub prompt_echo: String,
    pub requirements: Vec<WireRequirement>,
    pub constraints: Vec<WireConstraint>,
    pub metadata: IntentMetadata,
    pub provider: ProviderProvenance,
    pub trust_level: TrustLevel,
}

fn normalize_priority(raw: &str) -> Result<(&'static str, Priority), AiError> {
    match raw.trim().to_ascii_lowercase().as_str() {
        "critical" => Ok(("Critical", Priority::Critical)),
        "high" => Ok(("High", Priority::High)),
        "medium" => Ok(("Medium", Priority::Medium)),
        "low" => Ok(("Low", Priority::Low)),
        other => Err(AiError::invalid_response(format!(
            "unknown requirement priority '{other}' (expected Critical|High|Medium|Low)"
        ))),
    }
}

fn normalize_constraint_type(raw: &str) -> Result<(&'static str, ConstraintType), AiError> {
    match raw.trim().to_ascii_lowercase().as_str() {
        "dimensional" => Ok(("dimensional", ConstraintType::Dimensional)),
        "material" => Ok(("material", ConstraintType::Material)),
        "load" => Ok(("load", ConstraintType::Load)),
        "manufacturing" => Ok(("manufacturing", ConstraintType::Manufacturing)),
        "cost" => Ok(("cost", ConstraintType::Cost)),
        "sustainability" => Ok(("sustainability", ConstraintType::Sustainability)),
        other => Err(AiError::invalid_response(format!(
            "unknown constraint type '{other}'"
        ))),
    }
}

/// Validate a provider's raw JSON and normalize it into the wire envelope with
/// kernel-authored provenance. `prompt` is the original user prompt (echoed by
/// the kernel, not trusted from the model).
pub fn validate_and_normalize(
    prompt: &str,
    descriptor: &ProviderDescriptor,
    response: &ProviderResponse,
) -> Result<IntentEnvelope, AiError> {
    let model: ModelIntent = serde_json::from_str(&response.raw_json).map_err(|e| {
        AiError::invalid_response(format!("provider response was not valid intent JSON: {e}"))
            .from_provider(descriptor.id.clone())
    })?;

    let name = model.name.trim();
    if name.is_empty() {
        return Err(AiError::invalid_response("intent is missing a name")
            .from_provider(descriptor.id.clone()));
    }
    if model.requirements.is_empty() && model.constraints.is_empty() {
        return Err(
            AiError::invalid_response("intent has no requirements and no constraints")
                .from_provider(descriptor.id.clone()),
        );
    }

    let is_template = matches!(descriptor.kind, ProviderKind::Template);
    let origin = if is_template {
        "template_example"
    } else {
        "ai_proposed"
    };

    let mut requirements = Vec::with_capacity(model.requirements.len());
    for (idx, req) in model.requirements.iter().enumerate() {
        let description = req.description.trim();
        if description.is_empty() {
            return Err(AiError::invalid_response(format!(
                "requirement {} has no description",
                idx + 1
            ))
            .from_provider(descriptor.id.clone()));
        }
        let (priority_label, _) = normalize_priority(&req.priority)
            .map_err(|e| e.from_provider(descriptor.id.clone()))?;
        requirements.push(WireRequirement {
            id: req
                .id
                .clone()
                .filter(|s| !s.trim().is_empty())
                .unwrap_or_else(|| format!("req-{:03}", idx + 1)),
            description: description.to_string(),
            priority: priority_label.to_string(),
            value: req.value,
            unit: req.unit.clone(),
            origin: origin.to_string(),
        });
    }

    let mut constraints = Vec::with_capacity(model.constraints.len());
    for con in &model.constraints {
        let expression = con.expression.trim();
        if expression.is_empty() {
            return Err(AiError::invalid_response("constraint has no expression")
                .from_provider(descriptor.id.clone()));
        }
        let (type_label, _) = normalize_constraint_type(&con.constraint_type)
            .map_err(|e| e.from_provider(descriptor.id.clone()))?;
        constraints.push(WireConstraint {
            constraint_type: type_label.to_string(),
            expression: expression.to_string(),
            // KERNEL AUTHORITY: a model can never mark its own constraint
            // validated. Only a deterministic subsystem may, and none has run.
            validated: false,
            origin: origin.to_string(),
        });
    }

    let metadata = IntentMetadata {
        generator: descriptor.id.clone(),
        is_template,
        derived_from_model: descriptor.kind.is_model_derived(),
        // Honest confidence: only if the provider genuinely reported one.
        confidence: response.reported_confidence,
        note: if is_template {
            "Template output. Not produced by a language model; no confidence is computed."
                .to_string()
        } else {
            "Model-derived hypothesis. Not verified by the kernel; all constraints require \
             deterministic validation before any engineering claim is made."
                .to_string()
        },
        phase: if is_template {
            "0a_template".to_string()
        } else {
            "b_provider".to_string()
        },
        system_prompt_version: SYSTEM_PROMPT_VERSION.to_string(),
    };

    Ok(IntentEnvelope {
        name: name.to_string(),
        prompt_echo: prompt.to_string(),
        requirements,
        constraints,
        metadata,
        provider: ProviderProvenance {
            id: descriptor.id.clone(),
            name: descriptor.name.clone(),
            kind: descriptor.kind,
            model: response.model.clone().or_else(|| descriptor.model.clone()),
            endpoint: descriptor.endpoint.clone(),
        },
        // Stage B: AI output is always a suggestion until the kernel verifies.
        trust_level: TrustLevel::AiSuggestion,
    })
}

impl IntentEnvelope {
    /// Serialize to the pretty JSON string returned by `nl_to_intent`.
    pub fn to_pretty_json(&self) -> Result<String, AiError> {
        serde_json::to_string_pretty(self)
            .map_err(|e| AiError::invalid_response(format!("could not serialize intent: {e}")))
    }

    /// Convergence: build the authoritative [`EngineeringIntent`] the planner
    /// consumes. Infallible — the envelope has already been validated, so the
    /// priority/type strings are known-good.
    pub fn to_engineering_intent(&self) -> EngineeringIntent {
        let mut intent = EngineeringIntent::new(&self.name);

        for req in &self.requirements {
            let priority = normalize_priority(&req.priority)
                .map(|(_, p)| p)
                .unwrap_or(Priority::Medium);
            intent.requirements.push(Requirement {
                id: req.id.clone(),
                description: req.description.clone(),
                value: req.value,
                unit: req.unit.clone(),
                priority,
            });
        }

        for con in &self.constraints {
            let constraint_type = normalize_constraint_type(&con.constraint_type)
                .map(|(_, t)| t)
                .unwrap_or(ConstraintType::Dimensional);
            intent.constraints.push(Constraint {
                id: format!("con-{}", intent.constraints.len() + 1),
                constraint_type,
                expression: con.expression.clone(),
                validated: false,
            });
        }

        intent
            .metadata
            .insert("provider_id".to_string(), self.provider.id.clone());
        intent.metadata.insert(
            "derived_from_model".to_string(),
            self.metadata.derived_from_model.to_string(),
        );
        intent
            .metadata
            .insert("phase".to_string(), self.metadata.phase.clone());
        intent.metadata.insert(
            "system_prompt_version".to_string(),
            self.metadata.system_prompt_version.clone(),
        );

        intent
    }
}

#[cfg(test)]
mod tests {
    use super::super::provider::ProviderCapabilities;
    use super::*;

    fn descriptor(kind: ProviderKind, id: &str) -> ProviderDescriptor {
        ProviderDescriptor {
            id: id.to_string(),
            name: id.to_string(),
            kind,
            capabilities: ProviderCapabilities {
                structured_output: true,
                streaming: false,
                offline: matches!(kind, ProviderKind::Template),
                requires_auth: matches!(
                    kind,
                    ProviderKind::OpenAiCompatible | ProviderKind::Anthropic
                ),
            },
            model: Some("test-model".into()),
            endpoint: None,
        }
    }

    fn response(raw: &str, confidence: Option<f64>) -> ProviderResponse {
        ProviderResponse {
            raw_json: raw.to_string(),
            model: Some("test-model".into()),
            reported_confidence: confidence,
        }
    }

    #[test]
    fn system_prompt_is_compiled_in_and_states_authority() {
        assert!(ENGINEERING_SYSTEM_PROMPT.len() > 500);
        assert!(ENGINEERING_SYSTEM_PROMPT.contains("Kernel determines"));
        assert!(ENGINEERING_SYSTEM_PROMPT.contains("AI proposes"));
    }

    #[test]
    fn prompt_builder_rejects_empty_prompt() {
        assert_eq!(
            PromptBuilder::build("   ").unwrap_err().code_str(),
            "AI_BAD_REQUEST"
        );
    }

    #[test]
    fn valid_model_json_normalizes_and_marks_model_derived() {
        let raw = r#"{"name":"Bracket","requirements":[{"description":"hold 5kg","priority":"high"}],"constraints":[{"type":"load","expression":"F>=50N"}]}"#;
        let env = validate_and_normalize(
            "make a bracket",
            &descriptor(ProviderKind::OpenAiCompatible, "openai"),
            &response(raw, None),
        )
        .unwrap();

        assert_eq!(env.name, "Bracket");
        assert_eq!(env.prompt_echo, "make a bracket");
        assert_eq!(env.requirements[0].id, "req-001");
        assert_eq!(env.requirements[0].priority, "High"); // canonicalized
        assert!(env.metadata.derived_from_model);
        assert!(!env.metadata.is_template);
        assert_eq!(env.metadata.phase, "b_provider");
        assert!(env.metadata.confidence.is_none()); // no fabricated confidence
        assert_eq!(env.trust_level, TrustLevel::AiSuggestion);
    }

    #[test]
    fn kernel_forces_validated_false_even_if_model_claims_true() {
        // A hostile/hallucinating model claims its constraint is validated and
        // that it is a template. The kernel must override both.
        let raw = r#"{"name":"X","constraints":[{"type":"material","expression":"yield>=200MPa","validated":true}],"metadata":{"is_template":true}}"#;
        let env = validate_and_normalize(
            "p",
            &descriptor(ProviderKind::OpenAiCompatible, "openai"),
            &response(raw, None),
        )
        .unwrap();
        assert!(
            !env.constraints[0].validated,
            "kernel must force validated:false"
        );
        assert!(
            !env.metadata.is_template,
            "kernel decides is_template, not the model"
        );
        assert!(env.metadata.derived_from_model);
    }

    #[test]
    fn malformed_json_is_invalid_response() {
        let err = validate_and_normalize(
            "p",
            &descriptor(ProviderKind::OpenAiCompatible, "openai"),
            &response("this is not json, it is prose", None),
        )
        .unwrap_err();
        assert_eq!(err.code_str(), "AI_INVALID_RESPONSE");
        assert_eq!(err.provider_id.as_deref(), Some("openai"));
    }

    #[test]
    fn empty_intent_is_invalid_response() {
        let err = validate_and_normalize(
            "p",
            &descriptor(ProviderKind::OpenAiCompatible, "openai"),
            &response(r#"{"name":"Empty"}"#, None),
        )
        .unwrap_err();
        assert_eq!(err.code_str(), "AI_INVALID_RESPONSE");
    }

    #[test]
    fn unknown_priority_is_rejected() {
        let raw = r#"{"name":"X","requirements":[{"description":"d","priority":"URGENT"}]}"#;
        let err = validate_and_normalize(
            "p",
            &descriptor(ProviderKind::OpenAiCompatible, "openai"),
            &response(raw, None),
        )
        .unwrap_err();
        assert_eq!(err.code_str(), "AI_INVALID_RESPONSE");
    }

    #[test]
    fn envelope_converges_onto_authoritative_engineering_intent() {
        let raw = r#"{"name":"Frame","requirements":[{"description":"carry 3kg","priority":"Critical","value":3.0,"unit":"kg"}],"constraints":[{"type":"manufacturing","expression":"min_feature>=1mm"}]}"#;
        let env = validate_and_normalize(
            "frame",
            &descriptor(ProviderKind::OpenAiCompatible, "openai"),
            &response(raw, None),
        )
        .unwrap();
        let eim = env.to_engineering_intent();
        assert_eq!(eim.name, "Frame");
        assert_eq!(eim.requirements.len(), 1);
        assert!(matches!(eim.requirements[0].priority, Priority::Critical));
        assert_eq!(eim.requirements[0].value, Some(3.0));
        assert_eq!(eim.constraints.len(), 1);
        assert!(matches!(
            eim.constraints[0].constraint_type,
            ConstraintType::Manufacturing
        ));
        assert!(!eim.constraints[0].validated);
        assert_eq!(
            eim.metadata.get("derived_from_model").map(String::as_str),
            Some("true")
        );
    }
}
