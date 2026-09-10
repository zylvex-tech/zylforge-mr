//! Durable engineering-decision log (Phase 5 persistence model).
//!
//! A [`DecisionLog`] holds every recorded [`EngineeringDecision`] plus a
//! tamper-evident [`AuditChain`] (the existing `institution::audit` linked
//! hash-chain — reused, not re-implemented). Every state transition appends an
//! audit record whose payload commits the decision id + action, so the decision
//! *history* is replayable and its integrity independently verifiable.
//!
//! Semantics (locked in the Phase 5 scope refinement):
//! - A decision's frozen evidence (`snapshot_hash`) is immutable once recorded.
//! - The current `state` on a decision is advanced only through a logged
//!   transition (never an in-place silent edit).
//! - `decision_verify` is HISTORICAL INTEGRITY ONLY: it verifies the audit
//!   chain, each decision's frozen snapshot hash, and that each decision's
//!   current state is consistent with its last logged transition. It never
//!   re-runs evaluation and never claims the conclusion is still valid against
//!   changed project state.
//!
//! This module is PURE (no file I/O): the desktop command layer persists the
//! serialized log document atomically using the existing store pattern.

use serde::{Deserialize, Serialize};

use super::{
    apply_transition, verify_decision, DecisionAction, DecisionAuthority, DecisionProjectContext,
    DecisionSnapshot, EngineeringDecision, TransitionOutcome,
};
use crate::institution::audit::{AuditChain, AuditRecord};

pub const DECISION_STORE_SCHEMA_VERSION: u64 = 1;

/// The persisted engineering-decision log document.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct DecisionLog {
    pub schema_version: u64,
    pub decisions: Vec<EngineeringDecision>,
    /// Tamper-evident history of every decision transition (reused hash chain).
    pub audit: AuditChain,
}

impl Default for DecisionLog {
    fn default() -> Self {
        Self {
            schema_version: DECISION_STORE_SCHEMA_VERSION,
            decisions: Vec::new(),
            audit: AuditChain::new(),
        }
    }
}

impl DecisionLog {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn find(&self, id: &str) -> Option<&EngineeringDecision> {
        self.decisions.iter().find(|d| d.id == id)
    }

    /// Record a NEW decision (DRAFT) from a snapshot and log the creation.
    ///
    /// The role comes from `authority` (never the snapshot/payload). Returns the
    /// recorded decision and its audit record.
    pub fn record_draft(
        &mut self,
        snapshot: DecisionSnapshot,
        authority: &DecisionAuthority,
        now: u64,
    ) -> Result<(EngineeringDecision, AuditRecord), String> {
        self.record_draft_impl(snapshot, authority, now, None)
    }

    /// Record a NEW decision (DRAFT) with Phase 7 project/revision envelope
    /// context. The context is provenance metadata attached to the envelope
    /// (never the frozen snapshot); it adds no transition power and does not
    /// change the audit payload (`decision:<id>:<state>`).
    pub fn record_draft_with_context(
        &mut self,
        snapshot: DecisionSnapshot,
        authority: &DecisionAuthority,
        now: u64,
        context: Option<&DecisionProjectContext>,
    ) -> Result<(EngineeringDecision, AuditRecord), String> {
        self.record_draft_impl(snapshot, authority, now, context)
    }

    fn record_draft_impl(
        &mut self,
        snapshot: DecisionSnapshot,
        authority: &DecisionAuthority,
        now: u64,
        context: Option<&DecisionProjectContext>,
    ) -> Result<(EngineeringDecision, AuditRecord), String> {
        let decision = match context {
            Some(context) => {
                EngineeringDecision::draft(snapshot, authority, now)?.with_project_context(context)
            }
            None => EngineeringDecision::draft(snapshot, authority, now)?,
        };
        // Log the creation as an audit entry: payload commits subject + state.
        let payload = format!("decision:{}:{}", decision.id, decision.state.label());
        let audit = self.audit.append(
            "local-operator",
            decision.actor_role.as_str(),
            "decision:record",
            payload.as_bytes(),
            now,
        );
        self.decisions.push(decision.clone());
        Ok((decision, audit))
    }

    /// Apply a logged state transition to an existing decision.
    ///
    /// Returns the updated decision and its audit record. The audit payload
    /// commits `decision:<id>:<action>`, so replay is exact.
    pub fn transition(
        &mut self,
        decision_id: &str,
        action: DecisionAction,
        authority: &DecisionAuthority,
        now: u64,
        superseded_by: Option<String>,
    ) -> Result<(EngineeringDecision, AuditRecord), TransitionOutcome> {
        let index = self
            .decisions
            .iter()
            .position(|d| d.id == decision_id)
            .ok_or_else(|| super::denied("DECISION_NOT_FOUND", "decision id not found"))?;
        let current = &self.decisions[index];
        let updated = apply_transition(current, action, authority, now, superseded_by)?;
        // Log every transition.
        let payload = format!(
            "decision:{}:{}:{:?}",
            updated.id,
            updated.state.label(),
            action
        );
        let audit = self.audit.append(
            "local-operator",
            updated.actor_role.as_str(),
            "decision:transition",
            payload.as_bytes(),
            now,
        );
        self.decisions[index] = updated.clone();
        Ok((updated, audit))
    }

    /// The decisions in their current state (for listing).
    pub fn list(&self) -> &[EngineeringDecision] {
        &self.decisions
    }

    /// HISTORICAL integrity verification (P5-ENG-08):
    ///
    /// 1. the audit chain verifies (no deleted/reordered/edited transition);
    /// 2. every decision's frozen snapshot hash is intact;
    /// 3. every decision's current state equals the state established by its
    ///    **latest** logged transition (not merely any historical transition):
    ///    a silent rewind to an earlier state that was once reached is detected
    ///    because the latest logged transition still names the later state.
    ///    A decision with no logged transition must still be DRAFT.
    ///
    /// This is integrity only — it never re-evaluates and never claims the
    /// conclusion is still valid against changed project state.
    pub fn verify_integrity(&self) -> Result<(), String> {
        if !self.audit.verify_integrity() {
            return Err("decision audit chain integrity check failed".to_string());
        }
        for decision in &self.decisions {
            verify_decision(decision)?;
        }
        // State-consistency against the LATEST transition per decision.
        for decision in &self.decisions {
            match self.latest_transition_state(&decision.id) {
                None => {
                    if decision.state != super::DecisionState::Draft {
                        return Err(format!(
                            "decision {} has no logged transition but its state is {:?}",
                            decision.id, decision.state
                        ));
                    }
                }
                Some((latest_state, _action)) => {
                    if decision.state.label() != latest_state {
                        return Err(format!(
                            "decision {} current state {:?} does not match its latest logged transition ({latest_state})",
                            decision.id, decision.state
                        ));
                    }
                }
            }
        }
        Ok(())
    }

    /// The state (and action) established by the **latest** `decision:transition`
    /// audit record for `id`, derived from the verified audit chain. Returns
    /// `None` when no transition was ever logged for that decision.
    ///
    /// Records are stored in append order with monotonically increasing ids, so
    /// scanning in reverse finds the latest. A record is matched to a decision by
    /// recomputing the exact payload hash `decision:<id>:<state>:<action>`.
    pub fn latest_transition_state(&self, id: &str) -> Option<(&'static str, &'static str)> {
        // (payload_string, state_label, action_debug_name) — the exact payload
        // format written by `transition()`.
        let candidates: [(&str, &'static str, &'static str); 5] = [
            ("SUBMITTED", "SUBMITTED", "Submit"),
            ("APPROVED", "APPROVED", "Approve"),
            ("REJECTED", "REJECTED", "Reject"),
            ("RELEASED", "RELEASED", "Release"),
            ("SUPERSEDED", "SUPERSEDED", "Supersede"),
        ];
        for record in self.audit.records.iter().rev() {
            if record.action != "decision:transition" {
                continue;
            }
            for (state_label, state, action) in candidates {
                let payload = format!("decision:{id}:{state_label}:{action}");
                if record.payload_hash
                    == crate::institution::audit::payload_hash_of(payload.as_bytes())
                {
                    return Some((state, action));
                }
            }
        }
        None
    }
}

impl DecisionLog {
    /// True when the audit chain contains a decision:transition record whose
    /// payload hash equals the hash of `decision:<id>:<state>:<action>`.
    pub fn has_logged_transition(&self, id: &str, state_label: &str, action: &str) -> bool {
        let payload = format!("decision:{id}:{state_label}:{action}");
        let payload_hash = crate::institution::audit::payload_hash_of(payload.as_bytes());
        self.audit
            .records
            .iter()
            .any(|r| r.action == "decision:transition" && r.payload_hash == payload_hash)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::constraint::{ConstraintEvaluation, ConstraintStatus, EvaluationSet};
    use crate::decision::{DecisionSnapshot, DecisionState};
    use crate::eim::ConstraintType;
    use crate::institution::policy::SystemRole;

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

    fn snapshot(subject: &str, now: u64) -> DecisionSnapshot {
        DecisionSnapshot::new(
            subject,
            vec!["mass < 500 g".into()],
            satisfied_set(),
            "zylforge-kernel constraint evaluator v1",
            false,
            now,
        )
    }

    #[test]
    fn records_and_lists_a_draft_with_an_audit_entry() {
        let mut log = DecisionLog::new();
        let authority = DecisionAuthority::new(SystemRole::Engineer);
        let (decision, audit) = log
            .record_draft(snapshot("part A", 100), &authority, 100)
            .unwrap();
        assert_eq!(decision.state, DecisionState::Draft);
        assert_eq!(log.list().len(), 1);
        assert_eq!(audit.action, "decision:record");
        assert!(log.verify_integrity().is_ok());
    }

    #[test]
    fn record_draft_with_project_context_carries_envelope_metadata_and_verifies() {
        let mut log = DecisionLog::new();
        let authority = DecisionAuthority::new(SystemRole::Engineer);
        let context = super::DecisionProjectContext {
            project_id: Some("project-1".to_string()),
            geometry_fingerprint: Some("abc123".to_string()),
        };
        let (decision, _) = log
            .record_draft_with_context(snapshot("part A", 100), &authority, 100, Some(&context))
            .unwrap();
        assert_eq!(decision.project_id.as_deref(), Some("project-1"));
        assert_eq!(decision.geometry_fingerprint.as_deref(), Some("abc123"));
        assert!(decision.has_project_context());
        // Envelope context never touches the frozen snapshot hash.
        assert!(decision.snapshot_intact());
        assert!(log.verify_integrity().is_ok());
    }

    #[test]
    fn project_context_survives_transitions_on_the_envelope() {
        let mut log = DecisionLog::new();
        let authority = DecisionAuthority::new(SystemRole::Engineer);
        let context = super::DecisionProjectContext {
            project_id: Some("project-1".to_string()),
            geometry_fingerprint: Some("abc123".to_string()),
        };
        let (draft, _) = log
            .record_draft_with_context(snapshot("part A", 100), &authority, 100, Some(&context))
            .unwrap();
        let (submitted, _) = log
            .transition(&draft.id, DecisionAction::Submit, &authority, 200, None)
            .unwrap();
        let (approved, _) = log
            .transition(
                &submitted.id,
                DecisionAction::Approve,
                &authority,
                300,
                None,
            )
            .unwrap();
        assert_eq!(approved.project_id.as_deref(), Some("project-1"));
        assert_eq!(approved.geometry_fingerprint.as_deref(), Some("abc123"));
        assert!(log.verify_integrity().is_ok());
    }

    #[test]
    fn legacy_record_without_context_fields_parses_and_verifies() {
        // A Phase-5-era document has no project_id/geometry_fingerprint keys.
        // serde(default) must accept it and verify unchanged.
        let mut log = DecisionLog::new();
        let authority = DecisionAuthority::new(SystemRole::Engineer);
        let (decision, _) = log
            .record_draft(snapshot("legacy part", 100), &authority, 100)
            .unwrap();
        assert!(decision.project_id.is_none());
        assert!(decision.geometry_fingerprint.is_none());
        // Serialize and deserialize (as the store does); fields stay None.
        let json = serde_json::to_string(&log).unwrap();
        let restored: DecisionLog = serde_json::from_str(&json).unwrap();
        assert!(restored.verify_integrity().is_ok());
        assert!(restored.list()[0].project_id.is_none());
    }

    #[test]
    fn full_lifecycle_submit_approve_release_is_logged_and_verifies() {
        let mut log = DecisionLog::new();
        let authority = DecisionAuthority::new(SystemRole::Engineer);
        let (draft, _) = log
            .record_draft(snapshot("part A", 100), &authority, 100)
            .unwrap();

        let (submitted, _) = log
            .transition(&draft.id, DecisionAction::Submit, &authority, 200, None)
            .unwrap();
        assert_eq!(submitted.state, DecisionState::Submitted);

        let (approved, _) = log
            .transition(
                &submitted.id,
                DecisionAction::Approve,
                &authority,
                300,
                None,
            )
            .unwrap();
        assert_eq!(approved.state, DecisionState::Approved);

        let (released, _) = log
            .transition(&approved.id, DecisionAction::Release, &authority, 400, None)
            .unwrap();
        assert_eq!(released.state, DecisionState::Released);

        assert!(log.verify_integrity().is_ok());
        // The audit chain holds a record for every transition.
        assert!(log.has_logged_transition(&released.id, "RELEASED", "Release"));
        assert_eq!(
            log.audit
                .records
                .iter()
                .filter(|r| r.action == "decision:transition")
                .count(),
            3
        );
    }

    #[test]
    fn tampering_with_a_decision_state_breaks_verification() {
        let mut log = DecisionLog::new();
        let authority = DecisionAuthority::new(SystemRole::Engineer);
        let (draft, _) = log
            .record_draft(snapshot("part A", 100), &authority, 100)
            .unwrap();
        let (submitted, _) = log
            .transition(&draft.id, DecisionAction::Submit, &authority, 200, None)
            .unwrap();
        assert!(log.verify_integrity().is_ok());

        // A silent state edit (no logged transition) must be detected.
        let mut tampered = log.clone();
        let record = tampered
            .decisions
            .iter_mut()
            .find(|d| d.id == submitted.id)
            .unwrap();
        record.state = DecisionState::Approved; // never logged
        assert!(tampered.verify_integrity().is_err());
    }

    #[test]
    fn historical_rewind_to_an_earlier_reached_state_fails_verification() {
        // Gate 4 defect reproduction: a decision that legitimately reached
        // DRAFT → SUBMITTED → APPROVED → RELEASED must FAIL verification if its
        // persisted state is rewound to SUBMITTED (a state that WAS reached
        // earlier), because the LATEST logged transition is RELEASED.
        let mut log = DecisionLog::new();
        let authority = DecisionAuthority::new(SystemRole::Engineer);
        let (draft, _) = log
            .record_draft(snapshot("part A", 100), &authority, 100)
            .unwrap();
        let (submitted, _) = log
            .transition(&draft.id, DecisionAction::Submit, &authority, 200, None)
            .unwrap();
        let (approved, _) = log
            .transition(
                &submitted.id,
                DecisionAction::Approve,
                &authority,
                300,
                None,
            )
            .unwrap();
        let (released, _) = log
            .transition(&approved.id, DecisionAction::Release, &authority, 400, None)
            .unwrap();
        assert!(log.verify_integrity().is_ok());
        assert_eq!(
            log.latest_transition_state(&released.id),
            Some(("RELEASED", "Release"))
        );

        // Rewind the persisted state to an earlier REACHED state; audit intact.
        let mut tampered = log.clone();
        let record = tampered
            .decisions
            .iter_mut()
            .find(|d| d.id == released.id)
            .unwrap();
        record.state = DecisionState::Submitted; // was RELEASED
        let result = tampered.verify_integrity();
        assert!(
            result.is_err(),
            "historical rewind must fail verification: {result:?}"
        );
    }

    #[test]
    fn rewind_to_draft_after_release_fails_verification() {
        // Rewinding all the way back to DRAFT (no logged transition to DRAFT
        // exists — DRAFT is the initial state) must also fail.
        let mut log = DecisionLog::new();
        let authority = DecisionAuthority::new(SystemRole::Engineer);
        let (draft, _) = log
            .record_draft(snapshot("part A", 100), &authority, 100)
            .unwrap();
        let (submitted, _) = log
            .transition(&draft.id, DecisionAction::Submit, &authority, 200, None)
            .unwrap();
        let (approved, _) = log
            .transition(
                &submitted.id,
                DecisionAction::Approve,
                &authority,
                300,
                None,
            )
            .unwrap();
        let (released, _) = log
            .transition(&approved.id, DecisionAction::Release, &authority, 400, None)
            .unwrap();

        let mut tampered = log.clone();
        let record = tampered
            .decisions
            .iter_mut()
            .find(|d| d.id == released.id)
            .unwrap();
        record.state = DecisionState::Draft;
        assert!(tampered.verify_integrity().is_err());
    }

    #[test]
    fn latest_state_matches_persisted_state_passes() {
        // Control: the genuine current state (RELEASED) equals the latest logged
        // transition (RELEASED) — must pass.
        let mut log = DecisionLog::new();
        let authority = DecisionAuthority::new(SystemRole::Engineer);
        let (draft, _) = log
            .record_draft(snapshot("part A", 100), &authority, 100)
            .unwrap();
        let (submitted, _) = log
            .transition(&draft.id, DecisionAction::Submit, &authority, 200, None)
            .unwrap();
        let (approved, _) = log
            .transition(
                &submitted.id,
                DecisionAction::Approve,
                &authority,
                300,
                None,
            )
            .unwrap();
        let (released, _) = log
            .transition(&approved.id, DecisionAction::Release, &authority, 400, None)
            .unwrap();
        assert!(log.verify_integrity().is_ok());
        assert_eq!(released.state, DecisionState::Released);
    }

    #[test]
    fn audit_chain_tampering_still_fails() {
        let mut log = DecisionLog::new();
        let authority = DecisionAuthority::new(SystemRole::Engineer);
        let (draft, _) = log
            .record_draft(snapshot("part A", 100), &authority, 100)
            .unwrap();
        let (_submitted, _) = log
            .transition(&draft.id, DecisionAction::Submit, &authority, 200, None)
            .unwrap();
        assert!(log.verify_integrity().is_ok());

        // Directly edit an audit record (payload_hash changed without a matching
        // chain update) — the hash chain must reject it.
        let mut tampered = log.clone();
        let record = tampered
            .audit
            .records
            .iter_mut()
            .find(|r| r.action == "decision:transition")
            .unwrap();
        record.payload_hash =
            "0000000000000000000000000000000000000000000000000000000000000000".to_string();
        assert!(tampered.verify_integrity().is_err());
    }

    #[test]
    fn tampering_with_frozen_snapshot_breaks_verification() {
        let mut log = DecisionLog::new();
        let authority = DecisionAuthority::new(SystemRole::Engineer);
        let (draft, _) = log
            .record_draft(snapshot("part A", 100), &authority, 100)
            .unwrap();
        assert!(log.verify_integrity().is_ok());

        let mut tampered = log.clone();
        let record = tampered
            .decisions
            .iter_mut()
            .find(|d| d.id == draft.id)
            .unwrap();
        record.snapshot.subject = "altered".to_string();
        assert!(tampered.verify_integrity().is_err());
    }

    #[test]
    fn unknown_cannot_be_released_through_the_log() {
        let mut log = DecisionLog::new();
        let authority = DecisionAuthority::new(SystemRole::Engineer);
        let set = EvaluationSet {
            evaluations: vec![ConstraintEvaluation {
                constraint_id: "c1".into(),
                constraint_type: ConstraintType::Manufacturing,
                status: ConstraintStatus::Unknown,
                evidence: vec!["no fact".into()],
                reason: "Missing fact".into(),
            }],
            overall: ConstraintStatus::Unknown,
            evidence: vec!["no fact".into()],
        };
        let snap = DecisionSnapshot::new(
            "part U",
            vec!["mass < 500 g".into()],
            set,
            "evaluator v1",
            false,
            100,
        );
        let (draft, _) = log.record_draft(snap, &authority, 100).unwrap();
        let (submitted, _) = log
            .transition(&draft.id, DecisionAction::Submit, &authority, 200, None)
            .unwrap();
        let (approved, _) = log
            .transition(
                &submitted.id,
                DecisionAction::Approve,
                &authority,
                300,
                None,
            )
            .unwrap();
        // Release of an UNKNOWN-evaluated decision is denied.
        let outcome = log.transition(&approved.id, DecisionAction::Release, &authority, 400, None);
        assert!(outcome.is_err());
    }

    #[test]
    fn supersede_is_logged_with_successor() {
        let mut log = DecisionLog::new();
        let admin = DecisionAuthority::new(SystemRole::Administrator);
        let engineer = DecisionAuthority::new(SystemRole::Engineer);
        let (draft, _) = log
            .record_draft(snapshot("part A", 100), &engineer, 100)
            .unwrap();
        let (submitted, _) = log
            .transition(&draft.id, DecisionAction::Submit, &engineer, 200, None)
            .unwrap();
        let (approved, _) = log
            .transition(&submitted.id, DecisionAction::Approve, &engineer, 300, None)
            .unwrap();
        let (released, _) = log
            .transition(&approved.id, DecisionAction::Release, &engineer, 400, None)
            .unwrap();
        let (superseded, _) = log
            .transition(
                &released.id,
                DecisionAction::Supersede,
                &admin,
                500,
                Some("successor-9".into()),
            )
            .unwrap();
        assert_eq!(superseded.state, DecisionState::Superseded);
        assert_eq!(superseded.superseded_by.as_deref(), Some("successor-9"));
        assert!(log.verify_integrity().is_ok());
    }

    #[test]
    fn operator_cannot_record_or_transition() {
        let mut log = DecisionLog::new();
        let operator = DecisionAuthority::new(SystemRole::Operator);
        assert!(log
            .record_draft(snapshot("part A", 100), &operator, 100)
            .is_err());
        // Even with a decision recorded by an engineer earlier, an operator-held
        // authority cannot transition it now.
        let engineer = DecisionAuthority::new(SystemRole::Engineer);
        let (draft, _) = log
            .record_draft(snapshot("part A", 100), &engineer, 100)
            .unwrap();
        let outcome = log.transition(&draft.id, DecisionAction::Submit, &operator, 200, None);
        assert!(outcome.is_err());
    }

    #[test]
    fn log_round_trips_through_json() {
        let mut log = DecisionLog::new();
        let engineer = DecisionAuthority::new(SystemRole::Engineer);
        let (draft, _) = log
            .record_draft(snapshot("part A", 100), &engineer, 100)
            .unwrap();
        let json = serde_json::to_string(&log).unwrap();
        let restored: DecisionLog = serde_json::from_str(&json).unwrap();
        assert_eq!(restored.list().len(), 1);
        assert_eq!(restored.list()[0].id, draft.id);
        assert!(restored.verify_integrity().is_ok());
    }
}
