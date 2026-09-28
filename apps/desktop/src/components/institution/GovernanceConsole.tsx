import { useEffect, useState } from "react";
import {
  actionLabel,
  auditVerificationLabel,
  CLEARANCE_MATRIX,
  roleLabel,
  SYSTEM_ROLES,
  useGovernance,
  type ActionType,
  type SafetyPolicy,
} from "../../domain/institution/governance";

// Governance console — the interactive workshop RBAC + audit surface.
//
// Every verdict shown here comes from the kernel (`institution_authorize`), and
// the audit chain's integrity badge reflects the kernel's own SHA-256
// verification (`institution_audit_verify`). Nothing here decides authorization
// or fabricates a hash in the renderer; it configures inputs and displays real
// native results. In a browser preview it degrades to an honest disabled state.

const ACTIONS: ActionType[] = [
  "cad_operation",
  "step_export",
  "g_code_generation",
  "material_override",
  "socratic_approval",
  "policy_edit",
];

function shortHash(hash: string): string {
  return hash.length <= 12 ? hash : `${hash.slice(0, 12)}…`;
}

export default function GovernanceConsole() {
  const {
    hydrate,
    hydrated,
    activeRole,
    setActiveRole,
    policy,
    records,
    integrity,
    verification,
    lastDecision,
    lastError,
    savePolicy,
    authorize,
    record,
    verify,
  } = useGovernance();

  useEffect(() => {
    if (!hydrated) void hydrate();
  }, [hydrated, hydrate]);

  // Editable safety-policy draft, synced from the store.
  const [draft, setDraft] = useState<SafetyPolicy>(policy);
  const [materialsText, setMaterialsText] = useState(policy.restricted_materials.join(", "));
  useEffect(() => {
    setDraft(policy);
    setMaterialsText(policy.restricted_materials.join(", "));
  }, [policy]);

  // Authorization tester inputs.
  const [action, setAction] = useState<ActionType>("step_export");
  const [material, setMaterial] = useState("");
  const [rpm, setRpm] = useState("");
  const [feed, setFeed] = useState("");
  const [approval, setApproval] = useState(false);

  function buildRequest() {
    return {
      action,
      material: material.trim() ? material.trim() : null,
      spindle_rpm: rpm.trim() ? Number(rpm) : null,
      feed_rate_mm_min: feed.trim() ? Number(feed) : null,
      has_socratic_approval: approval,
    };
  }

  function onSavePolicy(): void {
    const restricted_materials = materialsText
      .split(",")
      .map((m) => m.trim())
      .filter((m) => m.length > 0);
    void savePolicy({ ...draft, restricted_materials });
  }

  return (
    <section className="screen-section governance-console">
      <div className="section-block-head">
        <h2 className="section-title">Workshop Governance</h2>
        <span
          className={`connection-badge ${integrity === "verified" ? "connected" : "not-connected"}`}
          title={
            integrity === "verified"
              ? "Cryptographic integrity of the audit chain, verified by the kernel."
              : integrity === "broken"
                ? "The kernel found an integrity or signature failure in the audit chain."
                : integrity === "empty"
                  ? "No records yet — there is nothing to verify."
                  : "The chain could not be cryptographically verified (no signing key, or no count to check)."
          }
        >
          <span className="dot" />
          {integrity === "verified"
            ? "Audit chain verified"
            : integrity === "broken"
              ? "Audit chain TAMPERED"
              : integrity === "empty"
                ? "No audit records yet"
                : "Audit chain unverified"}
        </span>
      </div>

      {/* The badge alone cannot distinguish "structurally intact" from
          "cryptographically signed". Spell out which guarantee actually holds —
          an unsigned-but-consistent chain must not read as fully verified. */}
      {verification && (
        <p className="governance-note" data-testid="audit-verification-detail">
          {auditVerificationLabel(verification)}
        </p>
      )}

      {lastError && (
        <p className="verification-result wrong" role="alert">
          {lastError}
        </p>
      )}

      {/* Active clearance */}
      <div className="governance-block">
        <h3 className="governance-block-title">Active clearance</h3>
        <div className="governance-role-switch" role="group" aria-label="Active workshop role">
          {SYSTEM_ROLES.map((role) => (
            <button
              key={role}
              type="button"
              className={`cluster-chip${activeRole === role ? " active" : ""}`}
              onClick={() => setActiveRole(role)}
            >
              {roleLabel(role)}
            </button>
          ))}
        </div>
      </div>

      {/* Clearance matrix (descriptive; the kernel is authoritative) */}
      <div className="governance-block">
        <h3 className="governance-block-title">Clearance matrix</h3>
        <table className="governance-matrix">
          <thead>
            <tr>
              <th>Action</th>
              <th>Operator</th>
              <th>Engineer</th>
              <th>Administrator</th>
            </tr>
          </thead>
          <tbody>
            {CLEARANCE_MATRIX.map((row) => (
              <tr key={row.action}>
                <td>{actionLabel(row.action)}</td>
                <td>{row.operator}</td>
                <td>{row.engineer}</td>
                <td>{row.administrator}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Safety policy editor */}
      <div className="governance-block">
        <h3 className="governance-block-title">Workshop safety policy</h3>
        <div className="governance-form">
          <label className="governance-field">
            Max spindle (rpm)
            <input
              type="number"
              value={draft.max_spindle_rpm}
              onChange={(e) => setDraft({ ...draft, max_spindle_rpm: Number(e.target.value) })}
            />
          </label>
          <label className="governance-field">
            Max feed (mm/min)
            <input
              type="number"
              value={draft.max_feed_rate_mm_min}
              onChange={(e) => setDraft({ ...draft, max_feed_rate_mm_min: Number(e.target.value) })}
            />
          </label>
          <label className="governance-field governance-field-wide">
            Restricted materials (comma-separated)
            <input
              type="text"
              value={materialsText}
              onChange={(e) => setMaterialsText(e.target.value)}
              placeholder="Titanium-Gr5, Inconel-718"
            />
          </label>
          <label className="governance-check">
            <input
              type="checkbox"
              checked={draft.require_socratic_approval_for_exports}
              onChange={(e) =>
                setDraft({ ...draft, require_socratic_approval_for_exports: e.target.checked })
              }
            />
            Require Socratic approval for Operator exports / G-code
          </label>
        </div>
        <button type="button" className="btn primary" onClick={onSavePolicy}>
          Save policy
        </button>
        <p className="governance-note">
          Only an Administrator may edit policy in the kernel; saving here persists the configuration
          that authorization checks read.
        </p>
      </div>

      {/* Authorization tester */}
      <div className="governance-block">
        <h3 className="governance-block-title">Authorize an action</h3>
        <div className="governance-form">
          <label className="governance-field">
            Action
            <select value={action} onChange={(e) => setAction(e.target.value as ActionType)}>
              {ACTIONS.map((a) => (
                <option key={a} value={a}>
                  {actionLabel(a)}
                </option>
              ))}
            </select>
          </label>
          <label className="governance-field">
            Material
            <input type="text" value={material} onChange={(e) => setMaterial(e.target.value)} placeholder="optional" />
          </label>
          <label className="governance-field">
            Spindle rpm
            <input type="number" value={rpm} onChange={(e) => setRpm(e.target.value)} placeholder="optional" />
          </label>
          <label className="governance-field">
            Feed mm/min
            <input type="number" value={feed} onChange={(e) => setFeed(e.target.value)} placeholder="optional" />
          </label>
          <label className="governance-check">
            <input type="checkbox" checked={approval} onChange={(e) => setApproval(e.target.checked)} />
            Socratic approval present
          </label>
        </div>
        <div className="governance-actions">
          <button type="button" className="btn primary" onClick={() => void authorize(buildRequest())}>
            Check authorization
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => void record("workshop-user", action, JSON.stringify(buildRequest()))}
            title="Append this action to the tamper-evident audit chain"
          >
            Log to audit chain
          </button>
        </div>
        {lastDecision && (
          <p className={`verification-result ${lastDecision.allowed ? "correct" : "wrong"}`}>
            {lastDecision.allowed
              ? `✓ ${roleLabel(activeRole)} is authorized for ${actionLabel(lastDecision.request.action)}.`
              : `✗ Denied (${lastDecision.violation?.code ?? "DENIED"}): ${lastDecision.violation?.message ?? ""}`}
          </p>
        )}
      </div>

      {/* Audit log explorer */}
      <div className="governance-block">
        <div className="section-block-head">
          <h3 className="governance-block-title">Provenance audit log</h3>
          <button type="button" className="btn ghost" onClick={() => void verify()}>
            Verify chain
          </button>
        </div>
        {records.length === 0 ? (
          <p className="governance-note">
            No governed actions recorded yet. Every CAD operation, export, material override, and AI
            approval can be appended to the SHA-256 chain above.
          </p>
        ) : (
          <table className="governance-matrix governance-audit">
            <thead>
              <tr>
                <th>#</th>
                <th>Action</th>
                <th>Role</th>
                <th>User</th>
                <th>Entry hash</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td>{r.action}</td>
                  <td>{r.role}</td>
                  <td>{r.user_id}</td>
                  <td className="governance-hash" title={r.entry_hash}>
                    {shortHash(r.entry_hash)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
