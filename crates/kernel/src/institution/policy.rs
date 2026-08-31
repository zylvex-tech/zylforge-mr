//! Workshop governance policy — role-based access control for machine-shop
//! safety. This is a deterministic, native evaluator: the same inputs always
//! yield the same decision, and every denial is a typed, machine-readable
//! reason (never a silent block). It enforces feeds/speeds ceilings, restricted
//! materials, and Socratic-approval requirements for outputs that drive real
//! machinery.
//!
//! `SystemRole` (Operator / Engineer / Administrator) is the WORKSHOP clearance
//! axis, distinct from the application's education `UserRole`. Keeping them
//! separate is deliberate: shop-floor authority is not the same as a learning
//! persona.

use serde::{Deserialize, Serialize};

/// Workshop clearance level. Ordered by authority: Operator < Engineer <
/// Administrator.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum SystemRole {
    Operator,
    Engineer,
    Administrator,
}

impl SystemRole {
    pub fn label(self) -> &'static str {
        match self {
            SystemRole::Operator => "Operator",
            SystemRole::Engineer => "Engineer",
            SystemRole::Administrator => "Administrator",
        }
    }
}

/// A governed action a user may attempt.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ActionType {
    CadOperation,
    StepExport,
    GCodeGeneration,
    MaterialOverride,
    SocraticApproval,
    PolicyEdit,
}

/// The workshop safety envelope. All limits are inclusive maxima.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SafetyPolicy {
    pub max_spindle_rpm: u32,
    pub max_feed_rate_mm_min: u32,
    /// Materials that only Engineers/Administrators may specify.
    pub restricted_materials: Vec<String>,
    /// When true, Operators must present a Socratic approval token (or Engineer
    /// sign-off) to export STEP or generate G-code.
    pub require_socratic_approval_for_exports: bool,
}

impl Default for SafetyPolicy {
    fn default() -> Self {
        Self {
            max_spindle_rpm: 12_000,
            max_feed_rate_mm_min: 5_000,
            restricted_materials: vec!["Titanium-Gr5".into(), "Inconel-718".into()],
            require_socratic_approval_for_exports: true,
        }
    }
}

/// A concrete action request. Optional fields are only relevant to some
/// actions (e.g. spindle RPM for G-code generation).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ActionRequest {
    pub action: ActionType,
    #[serde(default)]
    pub material: Option<String>,
    #[serde(default)]
    pub spindle_rpm: Option<u32>,
    #[serde(default)]
    pub feed_rate_mm_min: Option<u32>,
    /// A Socratic approval token / Engineer sign-off accompanies this request.
    #[serde(default)]
    pub has_socratic_approval: bool,
}

impl ActionRequest {
    pub fn new(action: ActionType) -> Self {
        Self {
            action,
            material: None,
            spindle_rpm: None,
            feed_rate_mm_min: None,
            has_socratic_approval: false,
        }
    }
}

/// A typed, machine-readable denial. `code` is stable for UI logic; `message`
/// is the human-facing explanation.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PolicyViolation {
    pub code: String,
    pub message: String,
}

impl PolicyViolation {
    fn new(code: &str, message: impl Into<String>) -> Self {
        Self {
            code: code.to_string(),
            message: message.into(),
        }
    }
}

/// Evaluate a workshop action against the safety policy for a given role.
///
/// Checks, in order (all independent — the first failure is returned):
///   1. Feeds/speeds ceilings on machine-motion actions (apply to every role —
///      a machine limit is a physical limit, not a privilege).
///   2. Restricted materials — Operators may not specify them.
///   3. Export/G-code Socratic-approval requirement for Operators.
///   4. Policy edits — Administrators only.
///
/// Engineers and Administrators are trusted for material selection; the machine
/// ceilings still bind them, because those protect the equipment itself.
pub fn authorize(
    role: SystemRole,
    request: &ActionRequest,
    policy: &SafetyPolicy,
) -> Result<(), PolicyViolation> {
    if matches!(request.action, ActionType::GCodeGeneration) {
        if let Some(rpm) = request.spindle_rpm {
            if rpm > policy.max_spindle_rpm {
                return Err(PolicyViolation::new(
                    "SPINDLE_RPM_EXCEEDED",
                    format!(
                        "Requested spindle speed {rpm} rpm exceeds the workshop limit of {} rpm.",
                        policy.max_spindle_rpm
                    ),
                ));
            }
        }
        if let Some(feed) = request.feed_rate_mm_min {
            if feed > policy.max_feed_rate_mm_min {
                return Err(PolicyViolation::new(
                    "FEED_RATE_EXCEEDED",
                    format!(
                        "Requested feed rate {feed} mm/min exceeds the workshop limit of {} mm/min.",
                        policy.max_feed_rate_mm_min
                    ),
                ));
            }
        }
    }

    if let Some(material) = &request.material {
        let restricted = policy
            .restricted_materials
            .iter()
            .any(|m| m.eq_ignore_ascii_case(material));
        if restricted && role == SystemRole::Operator {
            return Err(PolicyViolation::new(
                "MATERIAL_RESTRICTED",
                format!(
                    "Material '{material}' is restricted; an Engineer or Administrator must authorise it."
                ),
            ));
        }
    }

    if matches!(
        request.action,
        ActionType::StepExport | ActionType::GCodeGeneration
    ) && policy.require_socratic_approval_for_exports
        && role == SystemRole::Operator
        && !request.has_socratic_approval
    {
        return Err(PolicyViolation::new(
            "APPROVAL_REQUIRED",
            "Operators require a Socratic approval token or Engineer sign-off to export STEP or generate G-code.",
        ));
    }

    if matches!(request.action, ActionType::PolicyEdit) && role != SystemRole::Administrator {
        return Err(PolicyViolation::new(
            "POLICY_EDIT_DENIED",
            "Only an Administrator may edit the workshop safety policy.",
        ));
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn gcode(rpm: u32, feed: u32) -> ActionRequest {
        ActionRequest {
            action: ActionType::GCodeGeneration,
            material: None,
            spindle_rpm: Some(rpm),
            feed_rate_mm_min: Some(feed),
            has_socratic_approval: false,
        }
    }

    #[test]
    fn machine_ceilings_bind_every_role_including_administrator() {
        let policy = SafetyPolicy::default();
        for role in [
            SystemRole::Operator,
            SystemRole::Engineer,
            SystemRole::Administrator,
        ] {
            let err = authorize(role, &gcode(20_000, 100), &policy).unwrap_err();
            assert_eq!(err.code, "SPINDLE_RPM_EXCEEDED");
            let err = authorize(role, &gcode(100, 999_999), &policy).unwrap_err();
            assert_eq!(err.code, "FEED_RATE_EXCEEDED");
        }
        // Within limits, an approved engineer request passes.
        let mut ok = gcode(10_000, 3_000);
        ok.has_socratic_approval = true;
        assert!(authorize(SystemRole::Engineer, &ok, &policy).is_ok());
    }

    #[test]
    fn operators_cannot_specify_restricted_materials_but_engineers_can() {
        let policy = SafetyPolicy::default();
        let mut req = ActionRequest::new(ActionType::MaterialOverride);
        req.material = Some("inconel-718".into()); // case-insensitive match
        let err = authorize(SystemRole::Operator, &req, &policy).unwrap_err();
        assert_eq!(err.code, "MATERIAL_RESTRICTED");
        assert!(authorize(SystemRole::Engineer, &req, &policy).is_ok());
        assert!(authorize(SystemRole::Administrator, &req, &policy).is_ok());

        // An unrestricted material is fine for everyone.
        req.material = Some("Aluminum-6061".into());
        assert!(authorize(SystemRole::Operator, &req, &policy).is_ok());
    }

    #[test]
    fn operators_need_socratic_approval_for_exports_and_gcode() {
        let policy = SafetyPolicy::default();
        let export = ActionRequest::new(ActionType::StepExport);
        let err = authorize(SystemRole::Operator, &export, &policy).unwrap_err();
        assert_eq!(err.code, "APPROVAL_REQUIRED");

        let mut approved = ActionRequest::new(ActionType::StepExport);
        approved.has_socratic_approval = true;
        assert!(authorize(SystemRole::Operator, &approved, &policy).is_ok());

        // Engineers export without a per-action token.
        assert!(authorize(SystemRole::Engineer, &export, &policy).is_ok());

        // With the policy relaxed, operators may export freely.
        let relaxed = SafetyPolicy {
            require_socratic_approval_for_exports: false,
            ..SafetyPolicy::default()
        };
        assert!(authorize(SystemRole::Operator, &export, &relaxed).is_ok());
    }

    #[test]
    fn only_administrators_edit_policy() {
        let policy = SafetyPolicy::default();
        let edit = ActionRequest::new(ActionType::PolicyEdit);
        assert_eq!(
            authorize(SystemRole::Operator, &edit, &policy)
                .unwrap_err()
                .code,
            "POLICY_EDIT_DENIED"
        );
        assert_eq!(
            authorize(SystemRole::Engineer, &edit, &policy)
                .unwrap_err()
                .code,
            "POLICY_EDIT_DENIED"
        );
        assert!(authorize(SystemRole::Administrator, &edit, &policy).is_ok());
    }

    #[test]
    fn plain_cad_operations_are_always_allowed() {
        let policy = SafetyPolicy::default();
        let req = ActionRequest::new(ActionType::CadOperation);
        for role in [
            SystemRole::Operator,
            SystemRole::Engineer,
            SystemRole::Administrator,
        ] {
            assert!(authorize(role, &req, &policy).is_ok());
        }
    }
}
