import { useCallback, useEffect, useState } from "react";
import {
  availableActions,
  decisionAdvisoryStatus,
  decisionRoleStatus,
  decisionSessionStatus,
  decisionStateLabel,
  listDecisions,
  setDecisionRole,
  transitionDecision,
  verifyDecisionLog,
  type DecisionActionName,
  type DecisionAdvisoryStatus,
  type DecisionRoleStatus,
  type DecisionSessionStatus,
  type EngineeringDecision,
} from "../../domain/decisionService";
import { SYSTEM_ROLES, roleLabel, type SystemRole } from "../../domain/institution/governance";
import { isTauriRuntime } from "../../domain/ai/runtime";

// Engineering Decision Workspace — the Phase 5 engineer-facing surface for the
// durable decision/release authority.
//
// Real authority only. This screen:
//   - reports the CURRENT AUTHORITY-CONTEXT ROLE (set through the native
//     authority lifecycle; a stored/recorded role is never treated as live
//     authority — P5-DOC-08);
//   - lists recorded decisions from the real durable store;
//   - offers the state transitions the kernel permits for each decision's
//     current state (the kernel re-enforces every transition — the UI never
//     is the security boundary);
//   - runs HISTORICAL INTEGRITY verification with the mandated wording: it
//     proves records are unaltered, NOT that conclusions are still valid.

const ACTION_LABEL: Record<DecisionActionName, string> = {
  submit: "Submit",
  approve: "Approve",
  reject: "Reject",
  release: "Release",
  supersede: "Supersede",
};

function DecisionWorkspaceScreen() {
  const [preview, setPreview] = useState(!isTauriRuntime());
  const [roleStatus, setRoleStatus] = useState<DecisionRoleStatus>({ role: "checking…" });
  const [session, setSession] = useState<DecisionSessionStatus | null>(null);
  const [decisions, setDecisions] = useState<EngineeringDecision[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [verify, setVerify] = useState<{ verified: boolean; reason?: string; decisions: number } | null>(null);
  const [verifyBusy, setVerifyBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!isTauriRuntime()) return;
    try {
      const [role, sessionStatus, list] = await Promise.all([
        decisionRoleStatus(),
        decisionSessionStatus(),
        listDecisions(),
      ]);
      setRoleStatus(role);
      setSession(sessionStatus);
      setDecisions(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    setPreview(!isTauriRuntime());
    if (isTauriRuntime()) void refresh();
  }, [refresh]);

  const establishRole = async (role: string) => {
    setBusy(true);
    setError(null);
    try {
      await setDecisionRole(role);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const act = async (decision: EngineeringDecision, action: DecisionActionName) => {
    setBusy(true);
    setError(null);
    try {
      await transitionDecision(decision.id, action);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const runVerify = async () => {
    setVerifyBusy(true);
    setError(null);
    try {
      const result = await verifyDecisionLog();
      setVerify(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setVerifyBusy(false);
    }
  };

  const overall = (d: EngineeringDecision) => d.snapshot.evaluation.overall;
  const statusCls = (state: EngineeringDecision["state"]) =>
    state === "RELEASED" ? "status-satisfied" : state === "REJECTED" || state === "SUPERSEDED" ? "status-violated" : "status-unknown";

  /** Advisory badge text/class for a decision vs the current session source. */
  const advisory = (d: EngineeringDecision): DecisionAdvisoryStatus =>
    decisionAdvisoryStatus(d, session?.geometry_fingerprint ?? null);
  const advisoryLabel: Record<DecisionAdvisoryStatus, string> = {
    CURRENT: "matches current source revision",
    STALE: "source revision changed since this decision",
    UNKNOWN: "source revision not scoped",
  };
  const advisoryCls: Record<DecisionAdvisoryStatus, string> = {
    CURRENT: "decision-advisory-current",
    STALE: "decision-advisory-stale",
    UNKNOWN: "decision-advisory-unknown",
  };

  return (
    <div className="screen">
      <header className="screen-head">
        <div className="screen-head-title">
          <span className="screen-icon" aria-hidden="true">🔏</span>
          <div>
            <h1 className="screen-title">Engineering Decisions &amp; Release</h1>
            <p className="screen-domain">Durable decision · authoritative approval · release · historical verification</p>
          </div>
        </div>
        <span className={`connection-badge ${preview ? "warn" : "connected"}`}>
          <span className="dot" />
          {preview ? "browser preview — kernel unavailable" : "kernel connected"}
        </span>
      </header>

      {preview && (
        <section className="section-block section-block-warn">
          <div className="section-block-head">
            <h2 className="section-block-title">Kernel not available in this preview</h2>
          </div>
          <div className="section-block-body">
            <p>
              Decision and release authority runs in the ZylForge desktop kernel. In this browser
              preview nothing is simulated.
            </p>
          </div>
        </section>
      )}

      <div className="eval-layout">
        <section className="section-block">
          <div className="section-block-head">
            <h2 className="section-block-title">Authority context</h2>
          </div>
          <div className="section-block-body">
            <p className="screen-intro">
              The acting workshop role is held by the native decision authority. A role recorded on
              a decision is an audit fact about a validated transition — it is not a live credential.
              Live authority is only established here, in the authority context.
            </p>
            <div className="decision-role-line">
              <span className="decision-role-current">
                Current role: <strong>{roleStatus.role}</strong>
              </span>
              {SYSTEM_ROLES.map((role: SystemRole) => (
                <button
                  key={role}
                  type="button"
                  className="eval-add-btn"
                  disabled={busy || preview}
                  onClick={() => establishRole(role)}
                >
                  Act as {roleLabel(role)}
                </button>
              ))}
            </div>
            {error && <p className="eval-error" role="alert">{error}</p>}
          </div>
        </section>

        <section className="section-block">
          <div className="section-block-head">
            <h2 className="section-block-title">Recorded decisions</h2>
          </div>
          <div className="section-block-body">
            <p className="screen-intro">
              Each decision is a frozen, hash-bound record. The source-revision badge below is an
              advisory comparison against the <strong>current</strong> loaded source — it never
              mutates the decision and never stands in for the integrity check in the verification
              block.
            </p>
            {decisions.length === 0 ? (
              <p className="eval-empty">
                No recorded decisions yet. Record an evaluation as a decision from the Constraint
                Evaluation workspace, then return here to approve/release it.
              </p>
            ) : (
              <ul className="decision-list">
                {decisions.map((d) => (
                  <li key={d.id} className="decision-item">
                    <div className="decision-head">
                      <code className="decision-subject">{d.snapshot.subject}</code>
                      <span className={`eval-status ${statusCls(d.state)}`}>
                        {decisionStateLabel(d.state)}
                      </span>
                    </div>
                    <div className="decision-meta">
                      <span>{d.snapshot.constraints.join(" · ") || "no constraints"}</span>
                      <span>
                        overall {overall(d)} · actor {d.actor_role} ·{" "}
                        {d.snapshot.is_ai_proposed ? "AI-proposed" : "human-submitted"}
                      </span>
                      {d.superseded_by && <span>superseded by {d.superseded_by}</span>}
                    </div>
                    <div className="decision-meta">
                      {d.project_id && <span>project {d.project_id}</span>}
                      <span className={`decision-advisory ${advisoryCls[advisory(d)]}`}>
                        {advisoryLabel[advisory(d)]}
                      </span>
                    </div>
                    <div className="decision-actions">
                      {availableActions(d.state).map((action) => (
                        <button
                          key={action}
                          type="button"
                          className="eval-add-btn"
                          disabled={busy || preview}
                          onClick={() => act(d, action)}
                        >
                          {ACTION_LABEL[action]}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="section-block">
          <div className="section-block-head">
            <h2 className="section-block-title">Historical verification</h2>
          </div>
          <div className="section-block-body">
            <p className="screen-intro">
              <code>decision_verify</code> proves that recorded decisions and their frozen evidence
              have not been altered since authorization/release. It does <strong>not</strong> prove
              that the original engineering conclusion remains valid against changed project state.
            </p>
            <button type="button" className="eval-add-btn" disabled={preview || verifyBusy} onClick={runVerify}>
              {verifyBusy ? "Verifying…" : "Verify decision log"}
            </button>
            {verify && (
              <p className={`decision-verify ${verify.verified ? "decision-verify-ok" : "decision-verify-fail"}`}>
                {verify.verified
                  ? `Verified: ${verify.decisions} recorded decision(s) are intact (integrity only).`
                  : `Not verified: ${verify.reason ?? "integrity check failed"}`}
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default DecisionWorkspaceScreen;
