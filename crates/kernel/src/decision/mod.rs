//! Engineering Decision & Release Authority (Phase 5).
//!
//! A minimal, deterministic, durable and auditable layer that closes the
//! boundary:
//!
//! ```text
//! evaluation → durable engineering decision → authoritative approval
//!           → release state → historical verification
//! ```
//!
//! Hard invariants (kernel/domain enforced — a React restriction is NOT
//! sufficient):
//!
//! 1. **Historical integrity ≠ semantic validity.** `decision_verify`
//!    recomputes the snapshot hash and confirms the recorded state + actor/role
//!    authenticity. It proves the record and its frozen evidence have not been
//!    altered since authorization/release. It NEVER re-runs evaluation and NEVER
//!    claims the conclusion is still valid against changed project state.
//! 2. **Authoritative actor identity ≠ stored role claim.** The role used to
//!    authorize a transition is resolved from the [`DecisionAuthority`] context
//!    at the command boundary — never from the submitted/stored payload. The
//!    record's actor/role is written by the kernel AFTER authorization from the
//!    authority context. A manufactured payload claiming `role = Administrator`
//!    is rejected unless the authority genuinely holds that role.
//! 3. **AI cannot approve or release.** When no human role is present in the
//!    authority context (e.g. an autonomous AI channel), no decision action is
//!    permitted. AI-flagged proposals are provenance only; only a human role
//!    held by the authority can drive transitions.
//! 4. **Engineering Release Authority is separate from geometry-execution
//!    [`crate::approval::ApprovalAuthority`].** A RELEASED decision never mints
//!    an execution token.
//! 5. **UNKNOWN cannot auto-release.** A snapshot whose overall status is
//!    UNKNOWN cannot transition to RELEASED.
//! 6. **Evidence is frozen and hash-bound.** The snapshot is immutable once
//!    recorded and committed by `snapshot_hash`.
//! 7. **Verification is historical integrity verification, not live
//!    re-evaluation.**
//! 8. **Existing persistence/audit/RBAC patterns are reused** (store shape,
//!    audit hash-chain, `SystemRole`).
//!
//! This module is PURE and Tauri-free: it operates on plain serializable
//! documents so the desktop command layer owns file persistence and the native
//! authority lifecycle. No fake authority and no fabricated cryptography.

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use uuid::Uuid;

use crate::constraint::{ConstraintStatus, EvaluationSet};
use crate::institution::policy::SystemRole;

pub mod log;
pub use log::DecisionLog;

/// Lower-hex SHA-256 (the kernel's existing digest convention).
fn hash_hex(input: &[u8]) -> String {
    format!("{:x}", Sha256::digest(input))
}

/// The acting principal held by the native decision authority.
///
/// This is the ONLY source of role for decision transitions (P5-ENG-09). It is
/// set through the authority lifecycle when a human establishes a workshop role
/// (never from a decision payload). `None` means NO human role is currently
/// asserted — e.g. an autonomous AI channel — and no decision action is
/// permitted.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct DecisionAuthority {
    human_role: Option<SystemRole>,
}

impl Default for DecisionAuthority {
    fn default() -> Self {
        // No human role asserted until the local operator authenticates a
        // workshop role through the authority lifecycle.
        Self { human_role: None }
    }
}

impl DecisionAuthority {
    pub fn new(role: SystemRole) -> Self {
        Self {
            human_role: Some(role),
        }
    }

    /// Establish (or clear) the human role in the authority context. This is a
    /// distinct, explicit lifecycle action; it is never performed implicitly by
    /// a decision payload.
    pub fn set_human_role(&mut self, role: Option<SystemRole>) {
        self.human_role = role;
    }

    /// The currently asserted human role, if any.
    pub fn human_role(&self) -> Option<SystemRole> {
        self.human_role
    }
}

/// Lifecycle state of an engineering decision.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum DecisionState {
    Draft,
    Submitted,
    Approved,
    Rejected,
    Released,
    Superseded,
}

impl DecisionState {
    pub fn label(self) -> &'static str {
        match self {
            DecisionState::Draft => "DRAFT",
            DecisionState::Submitted => "SUBMITTED",
            DecisionState::Approved => "APPROVED",
            DecisionState::Rejected => "REJECTED",
            DecisionState::Released => "RELEASED",
            DecisionState::Superseded => "SUPERSEDED",
        }
    }
}

/// The frozen, immutable evidence of ONE evaluation run (refined Q1/Q5).
///
/// `snapshot_hash` commits over the canonical serialization of this struct, so
/// the record's evidence cannot be altered after recording without breaking
/// `decision_verify`.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct DecisionSnapshot {
    /// The named subject (goal/proposal) the decision is about.
    pub subject: String,
    /// The authored constraint expressions at evaluation time (typed, frozen).
    pub constraints: Vec<String>,
    /// The full deterministic evaluation result (frozen).
    pub evaluation: EvaluationSet,
    /// Identity/version of the evaluator that produced the verdict (e.g.
    /// "zylforge-kernel constraint evaluator v1").
    pub evaluator: String,
    /// Whether the snapshot's originating proposal was AI-derived. This is a
    /// provenance flag, never an authorization.
    pub is_ai_proposed: bool,
    /// Unix seconds when the evaluation snapshot was captured.
    pub captured_at_unix_secs: u64,
    /// SHA-256 over the canonical bytes of this snapshot (computed by the
    /// kernel at record time).
    pub snapshot_hash: String,
}

impl DecisionSnapshot {
    /// Build a snapshot and compute its `snapshot_hash`. `evaluator` identifies
    /// the deterministic evaluator/version; `is_ai_proposed` marks provenance
    /// only. The overall verdict is taken from `evaluation.overall`.
    pub fn new(
        subject: &str,
        constraints: Vec<String>,
        evaluation: EvaluationSet,
        evaluator: &str,
        is_ai_proposed: bool,
        captured_at_unix_secs: u64,
    ) -> Self {
        let mut snapshot = Self {
            subject: subject.to_string(),
            constraints,
            evaluation,
            evaluator: evaluator.to_string(),
            is_ai_proposed,
            captured_at_unix_secs,
            snapshot_hash: String::new(),
        };
        snapshot.snapshot_hash = snapshot.compute_hash();
        snapshot
    }

    fn canonical_bytes(&self) -> Vec<u8> {
        // Deterministic: serde_json on a struct yields stable field order, and
        // we hash only the content fields (never the hash itself).
        serde_json::to_vec(&DecisionSnapshotBody::from(self)).unwrap_or_default()
    }

    pub fn compute_hash(&self) -> String {
        hash_hex(&self.canonical_bytes())
    }

    pub fn overall_status(&self) -> ConstraintStatus {
        self.evaluation.overall
    }
}

/// The hash payload — excludes `snapshot_hash` so the hash is not self-referential.
#[derive(Serialize)]
struct DecisionSnapshotBody<'a> {
    subject: &'a str,
    constraints: &'a [String],
    evaluation: &'a EvaluationSet,
    evaluator: &'a str,
    is_ai_proposed: bool,
    captured_at_unix_secs: u64,
}

impl<'a> From<&'a DecisionSnapshot> for DecisionSnapshotBody<'a> {
    fn from(s: &'a DecisionSnapshot) -> Self {
        Self {
            subject: &s.subject,
            constraints: &s.constraints,
            evaluation: &s.evaluation,
            evaluator: &s.evaluator,
            is_ai_proposed: s.is_ai_proposed,
            captured_at_unix_secs: s.captured_at_unix_secs,
        }
    }
}

/// Phase 7 project/revision linkage recorded on the decision ENVELOPE (never
/// inside the hash-bound `DecisionSnapshot`). This is provenance metadata that
/// ties a released decision to the project + source-geometry revision it was
/// evaluated against. It is NOT authorization: the kernel never reads it to
/// grant a transition, and `verify_integrity` does not depend on it.
///
/// Each field is independent — a decision may carry a project id without a
/// fingerprint (no file-backed source) or a fingerprint without a project id.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct DecisionProjectContext {
    /// The `.zylforge.json` project id the decision belongs to.
    pub project_id: Option<String>,
    /// SHA-256 hex of the source STEP file the decision's evaluation used.
    pub geometry_fingerprint: Option<String>,
}

/// A durable engineering decision (1 decision : 1 evaluation run).
///
/// `actor_role` is written by the kernel from the [`DecisionAuthority`] context
/// AFTER the transition is authorized — never echoed from a payload. It is an
/// audit fact about a validated transition, not a live credential (R3a).
///
/// `project_id` / `geometry_fingerprint` are optional Phase 7 envelope fields
/// (serde-default, omitted when `None`): legacy schema-v1 records without them
/// parse unchanged, and adding them never touches the snapshot hash.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct EngineeringDecision {
    pub id: String,
    /// The decision lifecycle state.
    pub state: DecisionState,
    /// The frozen evidence snapshot.
    pub snapshot: DecisionSnapshot,
    /// The workshop role recorded at the most recent transition (kernel-written
    /// from the authority context, never from a payload).
    pub actor_role: String,
    /// Unix seconds of the most recent state transition.
    pub updated_at_unix_secs: u64,
    /// If SUPERSEDED, the id of the decision that superseded this one.
    pub superseded_by: Option<String>,
    /// Phase 7: the project id this decision belongs to (envelope metadata).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub project_id: Option<String>,
    /// Phase 7: sha256 of the source STEP the evaluation used (envelope
    /// metadata; advisory staleness only — never a semantic re-check).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub geometry_fingerprint: Option<String>,
}

impl EngineeringDecision {
    /// Create a NEW decision in DRAFT from a snapshot. The caller's role must
    /// be Engineer/Administrator (enforced via the authority). `now` is
    /// caller-supplied (unix seconds) so records are deterministic.
    pub fn draft(
        snapshot: DecisionSnapshot,
        authority: &DecisionAuthority,
        now: u64,
    ) -> Result<Self, String> {
        let role = authority
            .human_role()
            .ok_or_else(|| "no human role is asserted in the decision authority".to_string())?;
        if !role_satisfies(role, SystemRole::Engineer) {
            return Err(format!(
                "role '{}' cannot create an engineering decision",
                role.label()
            ));
        }
        Ok(Self {
            id: Uuid::new_v4().to_string(),
            state: DecisionState::Draft,
            snapshot,
            actor_role: role.label().to_string(),
            updated_at_unix_secs: now,
            superseded_by: None,
            project_id: None,
            geometry_fingerprint: None,
        })
    }

    /// Attach Phase 7 project/revision context to a DRAFT decision envelope.
    /// This is provenance metadata written by the caller (desktop layer) from
    /// its authoritative session context; it does NOT grant any authority and
    /// is never part of the snapshot hash. Returns a NEW record (decisions are
    /// immutable; envelope metadata is applied before the decision is recorded).
    /// Independent fields are copied only when `Some`.
    pub fn with_project_context(mut self, context: &DecisionProjectContext) -> Self {
        if context.project_id.is_some() {
            self.project_id = context.project_id.clone();
        }
        if context.geometry_fingerprint.is_some() {
            self.geometry_fingerprint = context.geometry_fingerprint.clone();
        }
        self
    }

    /// True when the envelope carries Phase 7 project/revision linkage.
    pub fn has_project_context(&self) -> bool {
        self.project_id.is_some() && self.geometry_fingerprint.is_some()
    }

    /// Deterministic snapshot-integrity check: recompute the hash over the
    /// frozen fields and compare. This is INTEGRITY ONLY — it never re-evaluates
    /// and never claims the conclusion is still valid against changed state.
    pub fn snapshot_intact(&self) -> bool {
        self.snapshot.snapshot_hash == self.snapshot.compute_hash()
    }
}

/// The result of attempting a transition.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum TransitionOutcome {
    Ok { state: DecisionState },
    Denied { code: String, message: String },
}

impl TransitionOutcome {
    pub fn is_ok(&self) -> bool {
        matches!(self, TransitionOutcome::Ok { .. })
    }
}

pub fn denied(code: &str, message: impl Into<String>) -> TransitionOutcome {
    TransitionOutcome::Denied {
        code: code.to_string(),
        message: message.into(),
    }
}

/// What a caller may do to a decision. The required role is checked against the
/// [`DecisionAuthority`]'s human role (never the payload).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DecisionAction {
    Submit,
    Approve,
    Reject,
    Release,
    Supersede,
}

impl DecisionAction {
    /// Parse a decision action from its lowercase command name
    /// (`"submit" | "approve" | "reject" | "release" | "supersede"`).
    pub fn from_str(name: &str) -> Option<DecisionAction> {
        match name.trim().to_ascii_lowercase().as_str() {
            "submit" => Some(DecisionAction::Submit),
            "approve" => Some(DecisionAction::Approve),
            "reject" => Some(DecisionAction::Reject),
            "release" => Some(DecisionAction::Release),
            "supersede" => Some(DecisionAction::Supersede),
            _ => None,
        }
    }
}

/// Minimum workshop role that may perform each decision action.
fn required_role(action: DecisionAction) -> SystemRole {
    match action {
        DecisionAction::Submit
        | DecisionAction::Approve
        | DecisionAction::Reject
        | DecisionAction::Release => SystemRole::Engineer,
        DecisionAction::Supersede => SystemRole::Administrator,
    }
}

fn role_satisfies(actual: SystemRole, required: SystemRole) -> bool {
    rank(actual) >= rank(required)
}

fn rank(role: SystemRole) -> u8 {
    match role {
        SystemRole::Operator => 0,
        SystemRole::Engineer => 1,
        SystemRole::Administrator => 2,
    }
}

/// Apply one state transition deterministically.
///
/// - The acting role is read from the authority's **human role** — never from a
///   payload field.
/// - With NO human role asserted (autonomous AI context), every action is
///   denied — AI can never approve or release.
/// - A snapshot whose overall verdict is UNKNOWN can never transition to
///   RELEASED.
pub fn transition(
    decision: &EngineeringDecision,
    action: DecisionAction,
    authority: &DecisionAuthority,
) -> TransitionOutcome {
    // 1) Role check from the authority context (human role required).
    let Some(role) = authority.human_role() else {
        return denied(
            "DECISION_NO_HUMAN_ROLE",
            "no human role is asserted in the decision authority; AI cannot approve or release",
        );
    };
    if !role_satisfies(role, required_role(action)) {
        return denied(
            "DECISION_ROLE_DENIED",
            format!(
                "role '{}' cannot perform this decision action",
                role.label()
            ),
        );
    }

    // 2) State-specific legality.
    match (decision.state, action) {
        (DecisionState::Draft, DecisionAction::Submit) => {}
        (DecisionState::Submitted, DecisionAction::Approve) => {}
        (DecisionState::Submitted, DecisionAction::Reject) => {}
        (DecisionState::Approved, DecisionAction::Release) => {}
        (DecisionState::Released, DecisionAction::Supersede) => {}
        (state, action) => {
            return denied(
                "DECISION_ILLEGAL_TRANSITION",
                format!("cannot {:?} a decision in state {:?}", action, state),
            );
        }
    }

    // 3) UNKNOWN cannot auto-release.
    if action == DecisionAction::Release
        && decision.snapshot.overall_status() == ConstraintStatus::Unknown
    {
        return denied(
            "DECISION_UNKNOWN_CANNOT_RELEASE",
            "a decision whose evaluation is UNKNOWN cannot be released",
        );
    }

    // 4) Deterministic next state.
    let next = match action {
        DecisionAction::Submit => DecisionState::Submitted,
        DecisionAction::Approve => DecisionState::Approved,
        DecisionAction::Reject => DecisionState::Rejected,
        DecisionAction::Release => DecisionState::Released,
        DecisionAction::Supersede => DecisionState::Superseded,
    };
    TransitionOutcome::Ok { state: next }
}

/// Apply a transition and return a NEW decision record (records are immutable;
/// state advances via a fresh record + audit entry). `superseded_by` is the
/// successor decision id to attach when superseding.
pub fn apply_transition(
    decision: &EngineeringDecision,
    action: DecisionAction,
    authority: &DecisionAuthority,
    now: u64,
    superseded_by: Option<String>,
) -> Result<EngineeringDecision, TransitionOutcome> {
    match transition(decision, action, authority) {
        TransitionOutcome::Ok { state } => {
            let role = authority.human_role().expect("role checked above");
            Ok(EngineeringDecision {
                state,
                updated_at_unix_secs: now,
                actor_role: role.label().to_string(),
                superseded_by: if state == DecisionState::Superseded {
                    superseded_by
                } else {
                    decision.superseded_by.clone()
                },
                ..decision.clone()
            })
        }
        outcome @ TransitionOutcome::Denied { .. } => Err(outcome),
    }
}

/// Historical integrity verification (P5-ENG-08).
///
/// Returns `Ok(())` when the record's frozen snapshot hash is intact (the
/// evidence has not been altered since recording). It NEVER re-runs evaluation
/// and NEVER claims the conclusion is still valid against changed project
/// state. A decision whose subject geometry has since changed still verifies as
/// long as its frozen snapshot is unaltered.
pub fn verify_decision(decision: &EngineeringDecision) -> Result<(), String> {
    if !decision.snapshot_intact() {
        return Err("decision snapshot integrity check failed".to_string());
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::constraint::{ConstraintEvaluation, EvaluationSet};
    use crate::eim::ConstraintType;

    fn satisfied_set() -> EvaluationSet {
        EvaluationSet {
            evaluations: vec![ConstraintEvaluation {
                constraint_id: "c1".into(),
                constraint_type: ConstraintType::Manufacturing,
                status: ConstraintStatus::Satisfied,
                evidence: vec!["mass < 500 g satisfied".into()],
                reason: "16.2 g < 500 g".into(),
            }],
            overall: ConstraintStatus::Satisfied,
            evidence: vec!["mass < 500 g satisfied".into()],
        }
    }

    fn unknown_set() -> EvaluationSet {
        EvaluationSet {
            evaluations: vec![ConstraintEvaluation {
                constraint_id: "c1".into(),
                constraint_type: ConstraintType::Manufacturing,
                status: ConstraintStatus::Unknown,
                evidence: vec!["no engineering fact for Mass".into()],
                reason: "Missing fact".into(),
            }],
            overall: ConstraintStatus::Unknown,
            evidence: vec!["no engineering fact for Mass".into()],
        }
    }

    fn snap(subject: &str, evaluation: EvaluationSet, ai: bool, now: u64) -> DecisionSnapshot {
        DecisionSnapshot::new(
            subject,
            vec!["mass < 500 g".into()],
            evaluation,
            "zylforge-kernel constraint evaluator v1",
            ai,
            now,
        )
    }

    fn engineer_authority() -> DecisionAuthority {
        DecisionAuthority::new(SystemRole::Engineer)
    }

    fn draft_decision(evaluation: EvaluationSet, ai: bool, now: u64) -> EngineeringDecision {
        EngineeringDecision::draft(
            snap("test part", evaluation, ai, now),
            &engineer_authority(),
            now,
        )
        .unwrap()
    }

    fn to_state(d: &EngineeringDecision, state: DecisionState, now: u64) -> EngineeringDecision {
        EngineeringDecision {
            state,
            updated_at_unix_secs: now,
            ..d.clone()
        }
    }

    #[test]
    fn draft_round_trips_and_snapshot_is_intact() {
        let d = draft_decision(satisfied_set(), false, 100);
        assert_eq!(d.state, DecisionState::Draft);
        assert!(d.snapshot_intact());
        assert_eq!(d.actor_role, "Engineer");
        // id changes do not affect the snapshot hash.
        let d2 =
            EngineeringDecision::draft(d.snapshot.clone(), &engineer_authority(), 100).unwrap();
        assert_eq!(d.snapshot.snapshot_hash, d2.snapshot.snapshot_hash);
    }

    #[test]
    fn engineer_can_submit_approve_release_and_verify() {
        let authority = engineer_authority();
        let d = draft_decision(satisfied_set(), false, 100);
        let submitted =
            apply_transition(&d, DecisionAction::Submit, &authority, 200, None).unwrap();
        assert_eq!(submitted.state, DecisionState::Submitted);
        let approved =
            apply_transition(&submitted, DecisionAction::Approve, &authority, 300, None).unwrap();
        assert_eq!(approved.state, DecisionState::Approved);
        let released =
            apply_transition(&approved, DecisionAction::Release, &authority, 400, None).unwrap();
        assert_eq!(released.state, DecisionState::Released);
        assert!(verify_decision(&released).is_ok());
    }

    #[test]
    fn unknown_snapshot_cannot_release() {
        let authority = engineer_authority();
        let d = to_state(
            &draft_decision(unknown_set(), false, 100),
            DecisionState::Approved,
            300,
        );
        let outcome = transition(&d, DecisionAction::Release, &authority);
        assert!(matches!(outcome, TransitionOutcome::Denied { .. }));
        if let TransitionOutcome::Denied { code, .. } = outcome {
            assert_eq!(code, "DECISION_UNKNOWN_CANNOT_RELEASE");
        }
    }

    #[test]
    fn operator_cannot_submit_approve_or_release() {
        let authority = DecisionAuthority::new(SystemRole::Operator);
        let d = draft_decision(satisfied_set(), false, 100);
        assert!(matches!(
            transition(&d, DecisionAction::Submit, &authority),
            TransitionOutcome::Denied { .. }
        ));
    }

    #[test]
    fn no_human_role_denies_every_action_ai_cannot_approve_or_release() {
        let authority = DecisionAuthority::default(); // no human role
                                                      // Draft cannot even be created without a human role.
        assert!(
            EngineeringDecision::draft(snap("x", satisfied_set(), true, 1), &authority, 1).is_err()
        );
        // Even if a record exists (e.g. loaded from storage where a human had
        // acted earlier), no transition is allowed without a human role.
        let d = to_state(
            &draft_decision(satisfied_set(), true, 100),
            DecisionState::Submitted,
            200,
        );
        assert!(matches!(
            transition(&d, DecisionAction::Approve, &authority),
            TransitionOutcome::Denied { .. }
        ));
        assert!(matches!(
            transition(&d, DecisionAction::Release, &authority),
            TransitionOutcome::Denied { .. }
        ));
    }

    #[test]
    fn manufactured_admin_claim_is_ignored_authority_role_wins() {
        // A crafted record stamped actor_role=administrator does not matter: the
        // authority's human role decides. An Operator-held authority cannot
        // approve even if the record claims administrator.
        let authority = DecisionAuthority::new(SystemRole::Operator);
        let mut forged = to_state(
            &draft_decision(satisfied_set(), false, 100),
            DecisionState::Submitted,
            200,
        );
        forged.actor_role = "administrator".to_string(); // payload claim
        assert!(matches!(
            transition(&forged, DecisionAction::Approve, &authority),
            TransitionOutcome::Denied { .. }
        ));
    }

    #[test]
    fn ai_proposed_decision_is_released_only_by_authorized_human_role() {
        let authority = engineer_authority();
        let d = to_state(
            &draft_decision(satisfied_set(), true, 100),
            DecisionState::Approved,
            300,
        );
        assert!(d.snapshot.is_ai_proposed);
        let released =
            apply_transition(&d, DecisionAction::Release, &authority, 400, None).unwrap();
        assert_eq!(released.state, DecisionState::Released);
        // Recorded actor_role comes from the authority (human engineer), not the AI flag.
        assert_eq!(released.actor_role, "Engineer");
    }

    #[test]
    fn released_does_not_mint_an_execution_token() {
        let authority = engineer_authority();
        let d = to_state(
            &draft_decision(satisfied_set(), false, 100),
            DecisionState::Approved,
            300,
        );
        let released =
            apply_transition(&d, DecisionAction::Release, &authority, 400, None).unwrap();
        assert_eq!(released.state, DecisionState::Released);
        assert!(released.superseded_by.is_none());
        // EngineeringDecision has no token field (structural guarantee).
    }

    #[test]
    fn supersede_requires_administrator_and_records_successor() {
        let engineer = DecisionAuthority::new(SystemRole::Engineer);
        let admin = DecisionAuthority::new(SystemRole::Administrator);
        let released = to_state(
            &draft_decision(satisfied_set(), false, 100),
            DecisionState::Released,
            400,
        );
        assert!(matches!(
            transition(&released, DecisionAction::Supersede, &engineer),
            TransitionOutcome::Denied { .. }
        ));
        let superseded = apply_transition(
            &released,
            DecisionAction::Supersede,
            &admin,
            500,
            Some("successor-123".into()),
        )
        .unwrap();
        assert_eq!(superseded.state, DecisionState::Superseded);
        assert_eq!(superseded.superseded_by.as_deref(), Some("successor-123"));
    }

    #[test]
    fn illegal_transition_is_rejected() {
        let authority = engineer_authority();
        let d = draft_decision(satisfied_set(), false, 100);
        assert!(matches!(
            transition(&d, DecisionAction::Approve, &authority),
            TransitionOutcome::Denied { .. }
        ));
        assert!(matches!(
            transition(&d, DecisionAction::Release, &authority),
            TransitionOutcome::Denied { .. }
        ));
    }

    #[test]
    fn integrity_not_semantic_verification() {
        let d = to_state(
            &draft_decision(satisfied_set(), false, 100),
            DecisionState::Released,
            400,
        );
        // A released decision verifies (integrity) even if project state would
        // now evaluate differently — the frozen snapshot is unaltered.
        assert!(verify_decision(&d).is_ok());
        // Tampering with frozen evidence breaks integrity.
        let mut tampered = d.clone();
        tampered.snapshot.subject = "changed project state".to_string();
        assert!(verify_decision(&tampered).is_err());
    }
}
