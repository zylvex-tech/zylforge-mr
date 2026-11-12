// Deterministic geometry-operation flow (frontend half of Group 3 §14–§17).
//
// Pipeline position:
//   user request → `plan_geometry_operation` (KERNEL DETERMINES) →
//   **user APPROVES here** → `execute_geometry_operation` → real geometry.
//
// This module is pure and side-effect-free. It owns two responsibilities:
//   1. Defensive parsing of the backend `OperationPlan` JSON, mirroring the
//      strictness of `parseShapeResult` / `parseProjectOpenResult` — a malformed
//      or unexpected payload throws rather than flowing on as a fake plan.
//   2. A small state machine that ENFORCES the approval gate: geometry can only
//      be built by an explicit `approve` action taken from a `planned` state.
//      There is no transition from a raw request straight to "building", so no
//      kernel geometry is ever produced without the user first seeing, and
//      approving, the concrete operation. The Tauri `invoke` calls live in the
//      component; this file never touches IPC, the DOM, or the network.

/// The kernel-executable operations this build supports, mirroring the Rust
/// `PlannedOperation` serde tagged enum. The deterministic planner produces
/// `create_box`, `create_cylinder`, and `translate_active` (the approval UI
/// renders each; the backend executes all three).
export type PlannedOperation =
  | { op: "create_box"; dx_mm: number; dy_mm: number; dz_mm: number }
  | { op: "create_cylinder"; r_mm: number; h_mm: number }
  | { op: "translate_active"; dx_mm: number; dy_mm: number; dz_mm: number };

export type ApprovalToken = {
  plan_id: string;
  source_intent_hash: string;
  geometry_params_hash: string;
  timestamp: number;
  expiration: number;
  signature: string;
};

/// A planned operation plus the provenance the approval UI displays, matching
/// the Rust `OperationPlan` DTO. `approval_token` is null for a freshly planned
/// proposal (Stage A): the kernel has resolved and validated it, but no human
/// approval exists yet. Only `approve_operation_plan` (Stage B) returns a plan
/// carrying an execution token.
export type OperationPlan = {
  plan_id: string;
  operation: PlannedOperation;
  summary: string;
  provenance: string;
  request: string;
  source_intent_hash: string;
  geometry_params_hash: string;
  approval_token: ApprovalToken | null;
};

function isFinitePositive(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/// Per-operation validation mirroring the kernel's own dimension guards: box
/// and cylinder parameters must be finite and positive; a translation vector
/// may carry negative components but must be finite and non-degenerate.
function validateOperation(op: unknown): PlannedOperation {
  const o = op as Partial<PlannedOperation> & { op?: string };
  if (!o || typeof o !== "object") throw new Error();
  if (o.op === "create_box") {
    if (!isFinitePositive(o.dx_mm) || !isFinitePositive(o.dy_mm) || !isFinitePositive(o.dz_mm)) {
      throw new Error();
    }
    return { op: "create_box", dx_mm: o.dx_mm, dy_mm: o.dy_mm, dz_mm: o.dz_mm };
  }
  if (o.op === "create_cylinder") {
    if (!isFinitePositive(o.r_mm) || !isFinitePositive(o.h_mm)) throw new Error();
    return { op: "create_cylinder", r_mm: o.r_mm, h_mm: o.h_mm };
  }
  if (o.op === "translate_active") {
    if (
      !isFiniteNumber(o.dx_mm) ||
      !isFiniteNumber(o.dy_mm) ||
      !isFiniteNumber(o.dz_mm) ||
      Math.hypot(o.dx_mm, o.dy_mm, o.dz_mm) < 1e-9
    ) {
      throw new Error();
    }
    return { op: "translate_active", dx_mm: o.dx_mm, dy_mm: o.dy_mm, dz_mm: o.dz_mm };
  }
  throw new Error();
}

/// Parse and validate the backend plan JSON. Throws `invalid plan response` on
/// anything unexpected so a bad payload can never be presented as a real plan
/// (the dimensions especially must be finite and positive — the same contract
/// the kernel enforces before it will build anything).
export function parseOperationPlan(raw: string): OperationPlan {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") throw new Error();
    const item = value as Partial<OperationPlan> & { operation?: unknown };
    const operation = validateOperation(item.operation);
    // Stage A plans carry no token (`null`/absent). If a token IS present it
    // must be fully bound to the plan — a mismatched token is never accepted.
    const token = item.approval_token as Partial<ApprovalToken> | null | undefined;
    if (
      typeof item.summary !== "string" ||
      typeof item.provenance !== "string" ||
      typeof item.request !== "string" ||
      typeof item.plan_id !== "string" ||
      item.plan_id.length === 0 ||
      typeof item.source_intent_hash !== "string" ||
      !/^[0-9a-f]{64}$/.test(item.source_intent_hash) ||
      typeof item.geometry_params_hash !== "string" ||
      !/^[0-9a-f]{64}$/.test(item.geometry_params_hash)
    ) {
      throw new Error();
    }
    if (token !== null && token !== undefined) {
      if (
        typeof token.plan_id !== "string" ||
        token.plan_id !== item.plan_id ||
        typeof token.source_intent_hash !== "string" ||
        token.source_intent_hash !== item.source_intent_hash ||
        typeof token.geometry_params_hash !== "string" ||
        token.geometry_params_hash !== item.geometry_params_hash ||
        typeof token.timestamp !== "number" ||
        !Number.isSafeInteger(token.timestamp) ||
        typeof token.expiration !== "number" ||
        !Number.isSafeInteger(token.expiration) ||
        token.expiration <= token.timestamp ||
        typeof token.signature !== "string" ||
        !/^[0-9a-f]{64}$/.test(token.signature)
      ) {
        throw new Error();
      }
    }
    return {
      plan_id: item.plan_id,
      operation,
      summary: item.summary,
      provenance: item.provenance,
      request: item.request,
      source_intent_hash: item.source_intent_hash,
      geometry_params_hash: item.geometry_params_hash,
      approval_token: token
        ? {
            plan_id: token.plan_id as string,
            source_intent_hash: token.source_intent_hash as string,
            geometry_params_hash: token.geometry_params_hash as string,
            timestamp: token.timestamp as number,
            expiration: token.expiration as number,
            signature: token.signature as string,
          }
        : null,
    };
  } catch {
    throw new Error("invalid plan response");
  }
}

/// A deterministic, safe download filename for an exported operation, e.g.
/// `box_100x50x20mm.step` or `cylinder_r50_h200mm.step`. Non-integer
/// millimetres keep one decimal, sanitized so the value never introduces a
/// path separator or unusual character.
export function operationStepFilename(op: PlannedOperation): string {
  const n = (v: number): string => (Number.isInteger(v) ? String(v) : v.toFixed(1)).replace(".", "_");
  switch (op.op) {
    case "create_box":
      return `box_${n(op.dx_mm)}x${n(op.dy_mm)}x${n(op.dz_mm)}mm.step`;
    case "create_cylinder":
      return `cylinder_r${n(op.r_mm)}_h${n(op.h_mm)}mm.step`;
    case "translate_active":
      return `translated_${n(op.dx_mm)}_${n(op.dy_mm)}_${n(op.dz_mm)}mm.step`;
  }
}

// ---------------------------------------------------------------------------
// Approval state machine
// ---------------------------------------------------------------------------

export type OperationState =
  | { status: "idle" }
  | { status: "planning" }
  | { status: "planned"; plan: OperationPlan }
  | { status: "planFailed"; error: string }
  | { status: "building"; plan: OperationPlan }
  | { status: "built"; plan: OperationPlan }
  | { status: "buildFailed"; plan: OperationPlan; error: string };

export type OperationAction =
  | { type: "planRequested" }
  | { type: "planSucceeded"; plan: OperationPlan }
  | { type: "planFailed"; error: string }
  | { type: "approved" }
  | { type: "authorized"; plan: OperationPlan }
  | { type: "buildSucceeded" }
  | { type: "buildFailed"; error: string }
  | { type: "reset" };

export const initialOperationState: OperationState = { status: "idle" };

/// Pure transition function. The critical invariant it guarantees:
///   * `approved` advances to `building` ONLY from `planned` — from any other
///     state it is a no-op. Combined with the fact that no other action reaches
///     `building`, this proves geometry is never built without the user having
///     approved a concrete, already-shown plan.
///   * While `planning` or `building`, a new `planRequested` is ignored, so an
///     in-flight kernel call cannot be interrupted or double-fired.
export function operationReducer(state: OperationState, action: OperationAction): OperationState {
  switch (action.type) {
    case "planRequested":
      // Ignore while a plan or build is already in flight.
      if (state.status === "planning" || state.status === "building") return state;
      return { status: "planning" };
    case "planSucceeded":
      if (state.status !== "planning") return state;
      return { status: "planned", plan: action.plan };
    case "planFailed":
      if (state.status !== "planning") return state;
      return { status: "planFailed", error: action.error };
    case "approved":
      // THE approval gate: only a plan the user has been shown can be built.
      if (state.status !== "planned") return state;
      return { status: "building", plan: state.plan };
    case "authorized":
      // Native approval has confirmed and signed the exact plan; replace the
      // proposal with the authorized plan so execution and export use the token.
      if (state.status !== "building") return state;
      return { status: "building", plan: action.plan };
    case "buildSucceeded":
      if (state.status !== "building") return state;
      return { status: "built", plan: state.plan };
    case "buildFailed":
      if (state.status !== "building") return state;
      return { status: "buildFailed", plan: state.plan, error: action.error };
    case "reset":
      return initialOperationState;
    default:
      return state;
  }
}

/// The plan currently in play — the one whose summary and provenance the UI
/// should keep showing. Present from the moment a plan is produced through
/// building, built, and a build failure (so the user always sees what was, or
/// is being, acted on). Null only while idle, planning, or after a plan failure.
export function currentPlan(state: OperationState): OperationPlan | null {
  switch (state.status) {
    case "planned":
    case "building":
    case "built":
    case "buildFailed":
      return state.plan;
    default:
      return null;
  }
}

/// A plan the user may now approve (present only when awaiting approval). The
/// UI shows "Approve & build" enabled exactly when this is non-null.
export function planAwaitingApproval(state: OperationState): OperationPlan | null {
  return state.status === "planned" ? state.plan : null;
}

/// The operation that has been approved and should be sent to the kernel for
/// execution (present only in the `building` state).
export function approvedOperation(state: OperationState): OperationPlan | null {
  return state.status === "building" ? state.plan : null;
}

/// A plan whose parameters are known and exportable to STEP — available whenever
/// a concrete plan exists, regardless of whether it has been built yet.
export function exportableOperation(state: OperationState): OperationPlan | null {
  return state.status === "built" ? state.plan : null;
}

/// True while a kernel call is in flight; the UI disables inputs to prevent
/// double submission.
export function isOperationBusy(state: OperationState): boolean {
  return state.status === "planning" || state.status === "building";
}

// ---------------------------------------------------------------------------
// Multi-body STEP import
// ---------------------------------------------------------------------------

import type { ShapeResult } from "../components/engineering/geometry-contract";

/** A single body returned by the multi-body STEP import. */
export type MultiBodyEntry = {
  index: number;
  shape: ShapeResult;
};

/**
 * Load a STEP file that may contain multiple solids. Each solid becomes a
 * separate body in the geometry document. Returns the array of bodies.
 *
 * The backend also populates `GeometryDocument.bodies` so subsequent modelling
 * operations can target a specific body by index.
 */
export async function loadStepMultiFile(
  invokeFn: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>,
  path: string,
): Promise<MultiBodyEntry[]> {
  const raw = await invokeFn<string>("load_step_multi_file", { path });
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error("load_step_multi_file returned non-array");
  }
  return parsed.map((entry, i) => {
    if (!entry || typeof entry !== "object" || typeof entry.index !== "number") {
      throw new Error(`invalid multi-body entry at index ${i}`);
    }
    // The shape field is already the ShapeResult JSON object.
    return { index: entry.index as number, shape: entry.shape as ShapeResult };
  });
}
