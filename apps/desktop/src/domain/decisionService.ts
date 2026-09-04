// decisionService.ts — the renderer's typed mirror of the Phase 5
// Engineering Decision & Release Authority contract
// (crates/kernel/src/decision + the desktop decision_* Tauri commands).
//
// The kernel is authoritative: roles are resolved from the native decision
// authority context (never a submitted payload), transitions are state-machine
// checked, every transition is appended to the tamper-evident audit chain, and
// verify is HISTORICAL INTEGRITY ONLY — never a claim of current semantic
// validity. The renderer only invokes commands and renders the returned
// records/outcomes; it never computes, forges, or releases anything itself.

import { invokeCommand, type InvokeFn } from "./ai/runtime";
import type { EvaluationSet } from "./constraintService";

/** Mirrors decision::DecisionState. */
export type DecisionState =
  | "DRAFT"
  | "SUBMITTED"
  | "APPROVED"
  | "REJECTED"
  | "RELEASED"
  | "SUPERSEDED";

/** Mirrors decision::DecisionAction (command names). */
export type DecisionActionName = "submit" | "approve" | "reject" | "release" | "supersede";

/** Mirrors decision::DecisionSnapshot. */
export type DecisionSnapshot = {
  subject: string;
  constraints: string[];
  evaluation: EvaluationSet;
  evaluator: string;
  is_ai_proposed: boolean;
  captured_at_unix_secs: number;
  snapshot_hash: string;
};

/** Mirrors decision::EngineeringDecision. */
export type EngineeringDecision = {
  id: string;
  state: DecisionState;
  snapshot: DecisionSnapshot;
  actor_role: string;
  updated_at_unix_secs: number;
  superseded_by: string | null;
  /** Phase 7: project id the decision belongs to (absent for legacy decisions). */
  project_id?: string | null;
  /** Phase 7: sha256 of the source STEP the evaluation used (absent when unscoped). */
  geometry_fingerprint?: string | null;
};

/**
 * Phase 7 advisory staleness of a decision relative to the CURRENT session
 * source revision. This is PRESENTATION ONLY: it never mutates the decision and
 * never changes what `decision_verify` means (cryptographic/historical
 * integrity). `CURRENT` = the decision's recorded fingerprint equals the current
 * session fingerprint; `STALE` = the recorded fingerprint differs (source
 * changed since the decision); `UNKNOWN` = either side has no fingerprint.
 */
export type DecisionAdvisoryStatus = "CURRENT" | "STALE" | "UNKNOWN";

export function decisionAdvisoryStatus(
  decision: EngineeringDecision,
  currentFingerprint: string | null,
): DecisionAdvisoryStatus {
  const recorded = decision.geometry_fingerprint ?? null;
  if (recorded === null || currentFingerprint === null) return "UNKNOWN";
  return recorded === currentFingerprint ? "CURRENT" : "STALE";
}

/** Mirrors decision::TransitionOutcome (kernel denial is typed, not thrown away). */
export type TransitionOutcome =
  | { state: DecisionState }
  | { code: string; message: string };

export type DecisionRoleStatus = { role: string };

/** Defensive parse of an EngineeringDecision JSON string (or object). */
export function parseDecision(raw: string | EngineeringDecision): EngineeringDecision {
  const value: EngineeringDecision =
    typeof raw === "string" ? (JSON.parse(raw) as EngineeringDecision) : raw;
  if (typeof value.id !== "string" || typeof value.state !== "string") {
    throw new Error("kernel returned a decision this build cannot parse");
  }
  return value;
}

/** Defensive parse of a decision list (JSON string or array). */
export function parseDecisionList(raw: string | EngineeringDecision[]): EngineeringDecision[] {
  const list = typeof raw === "string" ? (JSON.parse(raw) as EngineeringDecision[]) : raw;
  return Array.isArray(list) ? list : [];
}

/** Defensive parse of the verify response. */
export function parseVerifyResponse(
  raw: string | { verified: boolean; reason?: string; decisions?: number },
): { verified: boolean; reason?: string; decisions: number } {
  const value =
    typeof raw === "string" ? (JSON.parse(raw) as { verified?: boolean; reason?: string; decisions?: number }) : raw;
  return { verified: value.verified === true, reason: value.reason, decisions: value.decisions ?? 0 };
}

/** Set the current human role on the native decision authority context. */
export async function setDecisionRole(
  role: string,
  invokeFn: InvokeFn = invokeCommand,
): Promise<DecisionRoleStatus> {
  const raw = await invokeFn<string>("decision_role_set", { role });
  return JSON.parse(raw) as DecisionRoleStatus;
}

/** Report the current authority-context role (read-only, honest state). */
export async function decisionRoleStatus(
  invokeFn: InvokeFn = invokeCommand,
): Promise<DecisionRoleStatus> {
  const raw = await invokeFn<string>("decision_role_status");
  return JSON.parse(raw) as DecisionRoleStatus;
}

/** Mirrors the Phase 7 session context returned by `decision_session_status`. */
export type DecisionSessionStatus = {
  project_id: string | null;
  geometry_fingerprint: string | null;
};

/**
 * Read the current Phase 7 session context (project id + natively computed
 * source fingerprint). Used ONLY to derive the ADVISORY CURRENT/STALE badge for
 * decisions — the badge never mutates a decision and never stands in for
 * `decision_verify` (cryptographic/historical integrity).
 */
export async function decisionSessionStatus(
  invokeFn: InvokeFn = invokeCommand,
): Promise<DecisionSessionStatus> {
  const raw = await invokeFn<string>("decision_session_status");
  return JSON.parse(raw) as DecisionSessionStatus;
}

/** Clear the authority context role (no decisions can be recorded until re-set). */
export async function clearDecisionRole(
  invokeFn: InvokeFn = invokeCommand,
): Promise<DecisionRoleStatus> {
  const raw = await invokeFn<string>("decision_role_clear");
  return JSON.parse(raw) as DecisionRoleStatus;
}

/**
 * Record a NEW decision (DRAFT) from a frozen evaluation snapshot. The snapshot
 * is hash-bound by the kernel at record time. `subject` is the named
 * goal/proposal; `constraints` are the authored expressions; `isAiProposed`
 * marks provenance only (never an authorization).
 */
export async function recordDecision(
  subject: string,
  constraints: string[],
  evaluation: EvaluationSet,
  isAiProposed: boolean,
  invokeFn: InvokeFn = invokeCommand,
): Promise<EngineeringDecision> {
  const raw = await invokeFn<string>("decision_record", {
    request: {
      subject,
      constraints,
      evaluation,
      is_ai_proposed: isAiProposed,
      evaluator: "zylforge-kernel constraint evaluator v1",
    },
  });
  return parseDecision(raw);
}

/**
 * Apply a logged state transition. Returns either the updated decision
 * (parsed) or throws with the kernel's typed denial message. Callers must
 * render a denial honestly — never treat it as success.
 */
export async function transitionDecision(
  decisionId: string,
  action: DecisionActionName,
  supersededBy: string | null = null,
  invokeFn: InvokeFn = invokeCommand,
): Promise<EngineeringDecision> {
  const raw = await invokeFn<string>("decision_transition", {
    decisionId,
    action,
    supersededBy,
  });
  const parsed: unknown = JSON.parse(raw);
  // The kernel returns either an EngineeringDecision or a TransitionOutcome
  // denial. Distinguish by the presence of a decision id.
  if (parsed && typeof parsed === "object" && "code" in (parsed as Record<string, unknown>)) {
    const denial = parsed as { code: string; message: string };
    throw new Error(`${denial.code}: ${denial.message}`);
  }
  return parseDecision(parsed as EngineeringDecision);
}

/** List all recorded decisions (current state). */
export async function listDecisions(
  invokeFn: InvokeFn = invokeCommand,
): Promise<EngineeringDecision[]> {
  const raw = await invokeFn<string>("decision_list");
  return parseDecisionList(raw);
}

/**
 * Historical integrity verification (P5-ENG-08). The returned `verified` means
 * the recorded decisions + frozen evidence have not been altered since
 * authorization/release. It NEVER means the conclusion is still valid against
 * changed project state — the UI must never present it that way.
 */
export async function verifyDecisionLog(
  invokeFn: InvokeFn = invokeCommand,
): Promise<{ verified: boolean; reason?: string; decisions: number }> {
  const raw = await invokeFn<string>("decision_verify");
  return parseVerifyResponse(raw);
}

/** Human label for a decision state (SCREAMING_SNAKE_CASE kernel state). */
export function decisionStateLabel(state: DecisionState): string {
  switch (state) {
    case "DRAFT":
      return "DRAFT";
    case "SUBMITTED":
      return "SUBMITTED";
    case "APPROVED":
      return "APPROVED";
    case "REJECTED":
      return "REJECTED";
    case "RELEASED":
      return "RELEASED";
    case "SUPERSEDED":
      return "SUPERSEDED";
    default:
      return state;
  }
}

/** Which transitions the UI may offer for a state (the kernel still enforces). */
export function availableActions(state: DecisionState): DecisionActionName[] {
  switch (state) {
    case "DRAFT":
      return ["submit"];
    case "SUBMITTED":
      return ["approve", "reject"];
    case "APPROVED":
      return ["release"];
    case "RELEASED":
      return ["supersede"];
    default:
      return [];
  }
}
