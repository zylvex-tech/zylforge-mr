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

/// The only kernel-executable operation this build supports, matching the Rust
/// `PlannedOperation` serde tagged enum (`{"op":"create_box","dx_mm":…}`).
export type PlannedOperation = {
  op: "create_box";
  dx_mm: number;
  dy_mm: number;
  dz_mm: number;
};

export type ApprovalToken = {
  plan_id: string;
  source_intent_hash: string;
  geometry_params_hash: string;
  timestamp: number;
  expiration: number;
  signature: string;
};

/// A planned operation plus the provenance the approval UI displays, matching
/// the Rust `OperationPlan` DTO returned by `plan_geometry_operation`.
export type OperationPlan = {
  plan_id: string;
  operation: PlannedOperation;
  summary: string;
  provenance: string;
  request: string;
  source_intent_hash: string;
  geometry_params_hash: string;
  approval_token: ApprovalToken;
};

function isFinitePositive(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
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
    const op = item.operation as Partial<PlannedOperation> | undefined;
    const token = item.approval_token as Partial<ApprovalToken> | undefined;
    if (
      !op ||
      typeof op !== "object" ||
      op.op !== "create_box" ||
      !isFinitePositive(op.dx_mm) ||
      !isFinitePositive(op.dy_mm) ||
      !isFinitePositive(op.dz_mm) ||
      typeof item.summary !== "string" ||
      typeof item.provenance !== "string" ||
      typeof item.request !== "string" ||
      typeof item.plan_id !== "string" ||
      item.plan_id.length === 0 ||
      typeof item.source_intent_hash !== "string" ||
      !/^[0-9a-f]{64}$/.test(item.source_intent_hash) ||
      typeof item.geometry_params_hash !== "string" ||
      !/^[0-9a-f]{64}$/.test(item.geometry_params_hash) ||
      !token ||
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
    return {
      plan_id: item.plan_id,
      operation: { op: "create_box", dx_mm: op.dx_mm, dy_mm: op.dy_mm, dz_mm: op.dz_mm },
      summary: item.summary,
      provenance: item.provenance,
      request: item.request,
      source_intent_hash: item.source_intent_hash,
      geometry_params_hash: item.geometry_params_hash,
      approval_token: {
        plan_id: token.plan_id,
        source_intent_hash: token.source_intent_hash,
        geometry_params_hash: token.geometry_params_hash,
        timestamp: token.timestamp,
        expiration: token.expiration,
        signature: token.signature,
      },
    };
  } catch {
    throw new Error("invalid plan response");
  }
}

/// A deterministic, safe download filename for an exported operation, e.g.
/// `box_100x50x20mm.step`. Non-integer millimetres keep one decimal, sanitized
/// so the value never introduces a path separator or unusual character.
export function operationStepFilename(op: PlannedOperation): string {
  const n = (v: number): string => (Number.isInteger(v) ? String(v) : v.toFixed(1)).replace(".", "_");
  return `box_${n(op.dx_mm)}x${n(op.dy_mm)}x${n(op.dz_mm)}mm.step`;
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
