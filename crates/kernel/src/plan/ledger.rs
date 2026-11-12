//! Native human-approval ledger for geometry plans.
//!
//! SECURITY BOUNDARY
//! -----------------
//! Planning produces a *proposal*: the kernel has resolved and validated the
//! operation, but no execution authorization exists yet. The ledger is the
//! native record of that proposal and of the human decision about it:
//!
//! ```text
//!   register(plan)                 -> Pending   (no token in the plan)
//!   approve(plan_id)               -> Approved  (token issued, bound to the plan)
//!   reject(plan_id)                -> Rejected  (terminal; token cleared)
//!   authorize_execution(payload)   -> Consumed  (atomic, single-use)
//!   authorize_export(payload)      -> unchanged (export never consumes)
//! ```
//!
//! Why a ledger and not just an HMAC token:
//!   * A valid token proves the *kernel* minted it, not that a *human* approved
//!     the plan. Before this ledger, planning authorized immediately, so a token
//!     alone authorized execution.
//!   * Execution must be single-use and concurrency-safe. Consumption is a
//!     state transition under the caller's mutex, so two simultaneous attempts
//!     cannot both succeed.
//!   * Rejection must be terminal. A cleared/Rejected record cannot authorize.
//!   * Export is a *separate authorized action* over the same approved plan: it
//!     is allowed while the record is Approved or already Consumed and never
//!     consumes the execution authorization, so "execute then export STEP" (the
//!     real desktop workflow) keeps working.
//!
//! Retry semantics: execution authorization is consumed before any geometry is
//! built. If the worker then fails, the same authorization cannot be retried —
//! the operator must re-plan and re-approve. This is deliberate: it removes the
//! race between "may I run?" and "did it run?", at the cost of one extra click
//! on a rare failure path.
//!
//! This module is trusted-kernel infrastructure. The Tauri command layer owns
//! the ledger; kernel tests/examples that exercise the lower-level
//! `authorize_plan`/`execute_with_document` API are internal callers and do not
//! pass through a renderer.

use std::collections::HashMap;
use std::time::{SystemTime, UNIX_EPOCH};

use serde::Serialize;

use crate::approval::{ApprovalAuthority, DEFAULT_APPROVAL_TTL_SECONDS};
use crate::{KernelError, KernelResult};

use super::{ApprovedOperation, OperationPlan};

/// A plan may be reviewed and approved for this long after planning.
pub const DEFAULT_PLAN_TTL_SECONDS: u64 = DEFAULT_APPROVAL_TTL_SECONDS;

/// Lifecycle state of one native plan record.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum PlanState {
    /// Planned and reviewed-pending; executable only after human approval.
    Pending,
    /// A human approved this exact plan; an execution token was issued.
    Approved,
    /// A human rejected this plan. Terminal — it can never be authorized.
    Rejected,
    /// Execution was authorized and consumed. A second execution is a replay.
    Consumed,
}

/// The native record of one plan and its decision.
#[derive(Debug, Clone)]
pub struct PlanRecord {
    /// The exact resolved plan the user was shown (and approved/rejected).
    /// Its `approval_token` is `None` until approval.
    pub plan: OperationPlan,
    pub state: PlanState,
    pub created_at: u64,
    pub expires_at: u64,
    pub approved_at: Option<u64>,
}

/// Mutex-guarded ledger of plans awaiting (or having received) a human decision.
///
/// The ledger is intentionally small and in-process: approvals die with the
/// process, matching the per-process [`ApprovalAuthority`] signing key.
#[derive(Debug)]
pub struct PlanApprovalLedger {
    records: HashMap<String, PlanRecord>,
    ttl_seconds: u64,
}

impl Default for PlanApprovalLedger {
    fn default() -> Self {
        Self::new()
    }
}

impl PlanApprovalLedger {
    pub fn new() -> Self {
        Self::with_ttl(DEFAULT_PLAN_TTL_SECONDS)
    }

    /// Build a ledger with an explicit review window (seconds).
    pub fn with_ttl(ttl_seconds: u64) -> Self {
        assert!(
            ttl_seconds > 0 && ttl_seconds <= crate::approval::MAX_APPROVAL_TTL_SECONDS,
            "plan review window must be between 1 and MAX_APPROVAL_TTL_SECONDS"
        );
        Self {
            records: HashMap::new(),
            ttl_seconds,
        }
    }

    /// Register a freshly planned operation. The plan MUST NOT already carry an
    /// approval token — planning never authorizes.
    pub fn register(&mut self, plan: OperationPlan) -> KernelResult<()> {
        let now = unix_now()?;
        self.register_at(plan, now)
    }

    pub(crate) fn register_at(&mut self, plan: OperationPlan, now: u64) -> KernelResult<()> {
        if plan.approval_token.is_some() {
            return Err(denied(
                "PLAN_ALREADY_AUTHORIZED: a planned proposal must not carry an approval token",
            ));
        }
        self.prune_stale(now);
        if self.records.contains_key(&plan.plan_id) {
            return Err(denied(
                "PLAN_ALREADY_REGISTERED: this plan id is already tracked",
            ));
        }
        verify_plan_integrity(&plan)?;
        let expires_at = now
            .checked_add(self.ttl_seconds)
            .ok_or_else(|| denied("PLAN_EXPIRY_OVERFLOW: plan expiry overflowed"))?;
        self.records.insert(
            plan.plan_id.clone(),
            PlanRecord {
                plan,
                state: PlanState::Pending,
                created_at: now,
                expires_at,
                approved_at: None,
            },
        );
        Ok(())
    }

    /// Human approval: transition Pending → Approved and issue the execution
    /// token, bound to this exact plan.
    pub fn approve(
        &mut self,
        plan_id: &str,
        authority: &ApprovalAuthority,
    ) -> KernelResult<OperationPlan> {
        let now = unix_now()?;
        self.approve_at(plan_id, authority, now)
    }

    pub(crate) fn approve_at(
        &mut self,
        plan_id: &str,
        authority: &ApprovalAuthority,
        now: u64,
    ) -> KernelResult<OperationPlan> {
        let record = self
            .records
            .get(plan_id)
            .ok_or_else(|| denied("PLAN_NOT_FOUND: no pending plan with that id"))?;
        if now >= record.expires_at {
            return Err(denied(
                "PLAN_EXPIRED: the review window for this plan has closed; plan it again",
            ));
        }
        match record.state {
            PlanState::Pending => {}
            PlanState::Approved => {
                return Err(denied(
                    "PLAN_ALREADY_APPROVED: this plan has already been approved",
                ))
            }
            PlanState::Rejected => {
                return Err(denied(
                    "PLAN_REJECTED: a rejected plan can never be approved",
                ))
            }
            PlanState::Consumed => {
                return Err(denied(
                    "PLAN_ALREADY_EXECUTED: this plan's execution authorization was already used",
                ))
            }
        }
        verify_plan_integrity(&record.plan)?;

        // Issue against the stored snapshot — never against renderer claims.
        let mut approved = record.plan.clone();
        super::authorize_plan(&mut approved, authority)?;

        let record = self
            .records
            .get_mut(plan_id)
            .expect("record exists: looked up above under the same &mut self");
        record.plan = approved.clone();
        record.state = PlanState::Approved;
        record.approved_at = Some(now);
        Ok(approved)
    }

    /// Human rejection: terminal. Clears any authorization already attached.
    pub fn reject(&mut self, plan_id: &str) -> KernelResult<PlanState> {
        let now = unix_now()?;
        self.reject_at(plan_id, now)
    }

    pub(crate) fn reject_at(&mut self, plan_id: &str, now: u64) -> KernelResult<PlanState> {
        let record = self
            .records
            .get_mut(plan_id)
            .ok_or_else(|| denied("PLAN_NOT_FOUND: no pending plan with that id"))?;
        match record.state {
            PlanState::Pending | PlanState::Approved => {
                if now >= record.expires_at {
                    return Err(denied(
                        "PLAN_EXPIRED: the review window for this plan has closed",
                    ));
                }
                record.state = PlanState::Rejected;
                record.plan.approval_token = None;
                Ok(PlanState::Rejected)
            }
            PlanState::Rejected => Err(denied("PLAN_ALREADY_REJECTED: rejection is terminal")),
            PlanState::Consumed => Err(denied(
                "PLAN_ALREADY_EXECUTED: an executed plan cannot be rejected",
            )),
        }
    }

    /// Authorize execution of the exact approved plan, consuming the
    /// authorization atomically. Callers must hold the ledger mutex across this
    /// call and the subsequent execution decision.
    pub fn authorize_execution(
        &mut self,
        approved: &ApprovedOperation,
        authority: &ApprovalAuthority,
    ) -> KernelResult<()> {
        let now = unix_now()?;
        self.authorize_execution_at(approved, authority, now)
    }

    pub(crate) fn authorize_execution_at(
        &mut self,
        approved: &ApprovedOperation,
        authority: &ApprovalAuthority,
        now: u64,
    ) -> KernelResult<()> {
        let record = self
            .records
            .get_mut(&approved.plan_id)
            .ok_or_else(|| denied("PLAN_NOT_FOUND: no native plan matches this payload"))?;
        match record.state {
            PlanState::Pending => {
                return Err(denied(
                    "PLAN_NOT_APPROVED: this proposal has not been approved by a human",
                ))
            }
            PlanState::Rejected => {
                return Err(denied(
                    "PLAN_REJECTED: a rejected plan can never be executed",
                ))
            }
            PlanState::Consumed => {
                return Err(denied(
                    "PLAN_ALREADY_EXECUTED: this execution authorization was already used (replay refused)",
                ))
            }
            PlanState::Approved => {}
        }
        if now >= record.expires_at {
            return Err(denied(
                "PLAN_EXPIRED: the approval window for this plan has closed",
            ));
        }
        verify_payload_matches(record, approved, authority)?;
        record.state = PlanState::Consumed;
        Ok(())
    }

    /// Authorize exporting the approved plan's geometry. This is a separate
    /// action scope: it is valid while the plan is Approved OR already Consumed,
    /// and it never consumes the execution authorization.
    pub fn authorize_export(
        &mut self,
        approved: &ApprovedOperation,
        authority: &ApprovalAuthority,
    ) -> KernelResult<()> {
        let now = unix_now()?;
        self.authorize_export_at(approved, authority, now)
    }

    pub(crate) fn authorize_export_at(
        &mut self,
        approved: &ApprovedOperation,
        authority: &ApprovalAuthority,
        now: u64,
    ) -> KernelResult<()> {
        let record = self
            .records
            .get(&approved.plan_id)
            .ok_or_else(|| denied("PLAN_NOT_FOUND: no native plan matches this payload"))?;
        match record.state {
            PlanState::Pending => {
                return Err(denied(
                    "PLAN_NOT_APPROVED: export requires an approved plan",
                ))
            }
            PlanState::Rejected => {
                return Err(denied("PLAN_REJECTED: a rejected plan cannot be exported"))
            }
            PlanState::Approved | PlanState::Consumed => {}
        }
        if now >= record.expires_at {
            return Err(denied(
                "PLAN_EXPIRED: the approval window for this plan has closed",
            ));
        }
        verify_payload_matches(record, approved, authority)
    }

    /// Current state of a tracked plan, if any.
    pub fn status(&self, plan_id: &str) -> Option<PlanState> {
        self.records.get(plan_id).map(|record| record.state)
    }

    /// Number of tracked plans (diagnostics).
    pub fn len(&self) -> usize {
        self.records.len()
    }

    pub fn is_empty(&self) -> bool {
        self.records.is_empty()
    }

    /// Drop records whose review window closed more than one TTL ago. Expired
    /// records are kept briefly so an expired decision reports `PLAN_EXPIRED`
    /// rather than being mistaken for an unknown plan.
    fn prune_stale(&mut self, now: u64) {
        let horizon = self.ttl_seconds.saturating_mul(2);
        self.records
            .retain(|_, record| now <= record.expires_at.saturating_add(horizon));
    }
}

fn verify_plan_integrity(plan: &OperationPlan) -> KernelResult<()> {
    let expected_source = super::source_intent_hash(plan.request.trim());
    if plan.source_intent_hash != expected_source {
        return Err(denied(
            "PLAN_INTEGRITY_FAILED: source_intent_hash does not match the plan request",
        ));
    }
    let expected_geometry = plan.operation.geometry_params_hash();
    if plan.geometry_params_hash != expected_geometry {
        return Err(denied(
            "PLAN_INTEGRITY_FAILED: geometry_params_hash does not match the plan operation",
        ));
    }
    Ok(())
}

fn verify_payload_matches(
    record: &PlanRecord,
    approved: &ApprovedOperation,
    authority: &ApprovalAuthority,
) -> KernelResult<()> {
    if record.plan.plan_id != approved.plan_id {
        return Err(denied(
            "PLAN_MISMATCH: plan id does not match the approved plan",
        ));
    }
    if record.plan.request != approved.request || record.plan.operation != approved.operation {
        return Err(denied(
            "PLAN_MODIFIED: the payload differs from the plan a human approved",
        ));
    }
    let token = approved
        .approval_token
        .as_ref()
        .ok_or_else(|| denied("APPROVAL_TOKEN_MISSING: the payload carries no approval token"))?;
    let issued =
        record.plan.approval_token.as_ref().ok_or_else(|| {
            denied("PLAN_NOT_APPROVED: no authorization was issued for this plan")
        })?;
    if issued.signature != token.signature
        || issued.timestamp != token.timestamp
        || issued.expiration != token.expiration
    {
        return Err(denied(
            "APPROVAL_TOKEN_MISMATCH: the token is not the one issued for this plan",
        ));
    }
    // Recompute both hashes from the payload and bind the signed claims to
    // them. This is the same fail-closed verification the kernel executor runs.
    let expected_source = super::source_intent_hash(approved.request.trim());
    let expected_geometry = approved.operation.geometry_params_hash();
    authority.verify_for(
        token,
        &approved.plan_id,
        &expected_source,
        &expected_geometry,
    )
}

fn unix_now() -> KernelResult<u64> {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_secs())
        .map_err(|_| denied("PLAN_CLOCK_ERROR: system clock precedes the Unix epoch"))
}

fn denied(message: impl Into<String>) -> KernelError {
    KernelError::UnauthorizedExecution(message.into())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::plan::{ApprovedOperation, OperationPlan, PlannedOperation};
    use std::sync::{Arc, Mutex};

    fn box_plan() -> OperationPlan {
        OperationPlan::for_operation(
            PlannedOperation::CreateBox {
                dx_mm: 100.0,
                dy_mm: 50.0,
                dz_mm: 20.0,
            },
            "create a 100x50x20 box",
        )
    }

    fn approved_payload(plan: &OperationPlan) -> ApprovedOperation {
        ApprovedOperation::from(plan)
    }

    #[test]
    fn planning_registers_unapproved_and_approval_issues_the_only_token() {
        let authority = ApprovalAuthority::generate();
        let mut ledger = PlanApprovalLedger::new();
        let plan = box_plan();
        assert!(plan.approval_token.is_none(), "planning never authorizes");
        ledger.register(plan.clone()).unwrap();
        assert_eq!(ledger.status(&plan.plan_id), Some(PlanState::Pending));

        // Pending payloads are not executable.
        assert!(ledger
            .authorize_execution(&approved_payload(&plan), &authority)
            .is_err());

        let approved = ledger.approve(&plan.plan_id, &authority).unwrap();
        assert!(approved.approval_token.is_some());
        assert_eq!(approved.plan_id, plan.plan_id);
        assert_eq!(approved.operation, plan.operation);
        assert_eq!(approved.geometry_params_hash, plan.geometry_params_hash);
    }

    #[test]
    fn only_a_registered_pending_plan_can_be_approved() {
        let authority = ApprovalAuthority::generate();
        let mut ledger = PlanApprovalLedger::new();
        let plan = box_plan();
        assert!(ledger.approve(&plan.plan_id, &authority).is_err());
        ledger.register(plan.clone()).unwrap();
        assert!(ledger.approve("not-a-plan", &authority).is_err());
        assert!(ledger.approve(&plan.plan_id, &authority).is_ok());
    }

    #[test]
    fn approval_is_deterministic_and_duplicates_are_refused() {
        let authority = ApprovalAuthority::generate();
        let mut ledger = PlanApprovalLedger::new();
        let plan = box_plan();
        ledger.register(plan.clone()).unwrap();
        ledger.approve(&plan.plan_id, &authority).unwrap();
        let error = ledger.approve(&plan.plan_id, &authority).unwrap_err();
        assert!(error.to_string().contains("PLAN_ALREADY_APPROVED"));
    }

    #[test]
    fn rejection_is_terminal_and_rejected_plans_cannot_run_or_export() {
        let authority = ApprovalAuthority::generate();
        let mut ledger = PlanApprovalLedger::new();
        let plan = box_plan();
        ledger.register(plan.clone()).unwrap();
        assert_eq!(ledger.reject(&plan.plan_id).unwrap(), PlanState::Rejected);
        assert!(ledger.approve(&plan.plan_id, &authority).is_err());
        let payload = ApprovedOperation {
            plan_id: plan.plan_id.clone(),
            request: plan.request.clone(),
            operation: plan.operation.clone(),
            // Even a forged token cannot revive a rejected plan.
            approval_token: Some(
                crate::approval::ApprovalToken::issue(
                    b"0123456789abcdef0123456789abcdef",
                    plan.plan_id.clone(),
                    plan.source_intent_hash.clone(),
                    plan.geometry_params_hash.clone(),
                )
                .unwrap(),
            ),
        };
        let error = ledger
            .authorize_execution(&payload, &authority)
            .unwrap_err()
            .to_string();
        assert!(error.contains("PLAN_REJECTED"));
        assert!(ledger.authorize_export(&payload, &authority).is_err());
        assert!(ledger
            .reject(&plan.plan_id)
            .unwrap_err()
            .to_string()
            .contains("PLAN_ALREADY_REJECTED"));
    }

    #[test]
    fn expired_proposals_cannot_be_approved_or_executed() {
        let authority = ApprovalAuthority::generate();
        let mut ledger = PlanApprovalLedger::with_ttl(60);
        let plan = box_plan();
        ledger.register_at(plan.clone(), 1_000).unwrap();

        assert!(ledger
            .approve_at(&plan.plan_id, &authority, 1_060)
            .unwrap_err()
            .to_string()
            .contains("PLAN_EXPIRED"));

        // An approval made just inside the window is still bounded by it.
        let approved = ledger.approve_at(&plan.plan_id, &authority, 1_030).unwrap();
        assert!(ledger
            .authorize_execution_at(&approved_payload(&approved), &authority, 1_060)
            .unwrap_err()
            .to_string()
            .contains("PLAN_EXPIRED"));
    }

    #[test]
    fn modified_payloads_are_refused_even_with_a_valid_token() {
        let authority = ApprovalAuthority::generate();
        let mut ledger = PlanApprovalLedger::new();
        let plan = box_plan();
        ledger.register(plan.clone()).unwrap();
        let approved = ledger.approve(&plan.plan_id, &authority).unwrap();

        let mut modified = approved_payload(&approved);
        modified.operation = PlannedOperation::CreateBox {
            dx_mm: 100.0,
            dy_mm: 50.0,
            dz_mm: 21.0,
        };
        let error = ledger
            .authorize_execution(&modified, &authority)
            .unwrap_err()
            .to_string();
        assert!(error.contains("PLAN_MODIFIED") || error.contains("geometry_params_hash"));

        // The original, unmodified payload is still executable exactly once.
        ledger
            .authorize_execution(&approved_payload(&approved), &authority)
            .unwrap();
    }

    #[test]
    fn execution_authorization_is_single_use_and_export_stays_available() {
        let authority = ApprovalAuthority::generate();
        let mut ledger = PlanApprovalLedger::new();
        let plan = box_plan();
        ledger.register(plan.clone()).unwrap();
        let approved = ledger.approve(&plan.plan_id, &authority).unwrap();
        let payload = approved_payload(&approved);

        ledger.authorize_execution(&payload, &authority).unwrap();
        assert_eq!(ledger.status(&plan.plan_id), Some(PlanState::Consumed));

        let replay = ledger
            .authorize_execution(&payload, &authority)
            .unwrap_err()
            .to_string();
        assert!(replay.contains("PLAN_ALREADY_EXECUTED"));

        // Export is a separate scope: it works before or after consumption and
        // never consumes the execution authorization.
        ledger.authorize_export(&payload, &authority).unwrap();
        ledger.authorize_export(&payload, &authority).unwrap();
    }

    #[test]
    fn pending_plans_cannot_be_exported() {
        let authority = ApprovalAuthority::generate();
        let mut ledger = PlanApprovalLedger::new();
        let plan = box_plan();
        ledger.register(plan.clone()).unwrap();
        assert!(ledger
            .authorize_export(&approved_payload(&plan), &authority)
            .is_err());
    }

    #[test]
    fn concurrent_execution_attempts_cannot_both_succeed() {
        let authority = Arc::new(ApprovalAuthority::generate());
        let mut ledger = PlanApprovalLedger::new();
        let plan = box_plan();
        ledger.register(plan.clone()).unwrap();
        let approved = Arc::new(ledger.approve(&plan.plan_id, &authority).unwrap());
        let ledger = Arc::new(Mutex::new(ledger));

        let mut handles = Vec::new();
        for _ in 0..8 {
            let ledger = Arc::clone(&ledger);
            let authority = Arc::clone(&authority);
            let approved = Arc::clone(&approved);
            handles.push(std::thread::spawn(move || {
                let mut guard = ledger.lock().unwrap();
                guard
                    .authorize_execution(&ApprovedOperation::from(&*approved), &authority)
                    .is_ok()
            }));
        }
        let successes = handles
            .into_iter()
            .map(|handle| handle.join().unwrap())
            .filter(|succeeded| *succeeded)
            .count();
        assert_eq!(successes, 1, "exactly one concurrent execution may win");
    }

    #[test]
    fn token_from_a_different_plan_is_refused() {
        let authority = ApprovalAuthority::generate();
        let mut ledger = PlanApprovalLedger::new();
        let first = box_plan();
        let second = OperationPlan::for_operation(
            PlannedOperation::CreateCylinder {
                r_mm: 10.0,
                h_mm: 30.0,
            },
            "cylinder radius 10 height 30",
        );
        ledger.register(first.clone()).unwrap();
        ledger.register(second.clone()).unwrap();
        let first_approved = ledger.approve(&first.plan_id, &authority).unwrap();

        let mut cross = approved_payload(&second);
        cross.approval_token = first_approved.approval_token.clone();
        assert!(ledger.authorize_execution(&cross, &authority).is_err());
    }

    #[test]
    fn plans_with_a_token_cannot_be_registered_and_integrity_is_checked() {
        let authority = ApprovalAuthority::generate();
        let mut ledger = PlanApprovalLedger::new();
        let mut plan = box_plan();
        crate::plan::authorize_plan(&mut plan, &authority).unwrap();
        assert!(ledger.register(plan).is_err());

        let mut tampered = box_plan();
        tampered.geometry_params_hash = "c".repeat(64);
        assert!(ledger.register(tampered).is_err());
    }
}
