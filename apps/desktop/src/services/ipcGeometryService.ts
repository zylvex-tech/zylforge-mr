// ipcGeometryService — the renderer's single door to native geometry execution.
//
// Enforced order (never reordered, never skipped):
//   1. `plan_geometry_operation` / `plan_modelling_operation` — the KERNEL
//      resolves and validates the operation. The returned plan carries NO
//      execution authorization; it is registered natively as Pending.
//   2. `approve_operation_plan` / `reject_operation_plan` — the HUMAN decision
//      at the native boundary. Approval issues the HMAC execution token for the
//      exact plan; rejection is terminal.
//   3. `execute_geometry_operation` — the native ledger validates the human
//      decision, atomically consumes the authorization, then runs OCCT in the
//      ISOLATED worker process.
//
// The service refuses to call execute without a parsed, natively approved plan
// carrying a token, so a caller cannot accidentally bypass the approval
// boundary from the renderer.

import { invokeCommand, isTauriRuntime, errorMessage } from "../domain/ai/runtime";
import { parseOperationPlan, type OperationPlan } from "../domain/geometryOperation";
import { parseShapeResult } from "../components/engineering/geometry-contract";
import {
  GeometryPipelineError,
  type GeometryExecutionResult,
} from "../domain/geometryTypes";
import type { ProvenanceRecord } from "../store/useViewportStore";

/** Step 1 — ask the kernel to plan an operation. No authorization is issued. */
export async function planGeometry(prompt: string): Promise<OperationPlan> {
  if (!isTauriRuntime()) {
    throw new GeometryPipelineError("unavailable", "Geometry planning requires the ZylForge desktop app.");
  }
  let raw: string;
  try {
    raw = await invokeCommand<string>("plan_geometry_operation", { prompt });
  } catch (error) {
    throw new GeometryPipelineError("plan", errorMessage(error));
  }
  try {
    return parseOperationPlan(raw);
  } catch {
    throw new GeometryPipelineError("plan", "The kernel returned a plan this build cannot verify.");
  }
}

/**
 * Step 2a — the HUMAN APPROVAL decision, executed natively. Only a pending,
 * unexpired, unchanged plan can be approved; the returned plan carries the
 * execution token bound to it. The renderer cannot manufacture this state.
 */
export async function approveOperationPlan(planId: string): Promise<OperationPlan> {
  if (!isTauriRuntime()) {
    throw new GeometryPipelineError("unavailable", "Approval requires the ZylForge desktop app.");
  }
  let raw: string;
  try {
    raw = await invokeCommand<string>("approve_operation_plan", { planId });
  } catch (error) {
    throw new GeometryPipelineError("approve", errorMessage(error));
  }
  let approved: OperationPlan;
  try {
    approved = parseOperationPlan(raw);
  } catch {
    throw new GeometryPipelineError("approve", "Native approval returned an unverifiable plan.");
  }
  if (!approved.approval_token?.signature) {
    throw new GeometryPipelineError("approve", "Native approval returned no execution authorization.");
  }
  return approved;
}

/**
 * Step 2b — the HUMAN REJECTION decision. Terminal at the native boundary: the
 * plan can never be approved or executed afterwards.
 */
export async function rejectOperationPlan(planId: string): Promise<void> {
  if (!isTauriRuntime()) {
    throw new GeometryPipelineError("unavailable", "Rejection requires the ZylForge desktop app.");
  }
  try {
    await invokeCommand<string>("reject_operation_plan", { planId });
  } catch (error) {
    throw new GeometryPipelineError("reject", errorMessage(error));
  }
}

/**
 * Step 3 — execute an APPROVED plan. The approved payload is sent back verbatim
 * (plan id, request, operation, token) so the kernel can bind the token to the
 * exact operation it signed.
 */
export async function executeApprovedGeometry(plan: OperationPlan): Promise<GeometryExecutionResult> {
  if (!isTauriRuntime()) {
    throw new GeometryPipelineError("unavailable", "Geometry execution requires the ZylForge desktop app.");
  }
  if (!plan.approval_token?.signature) {
    // Defensive: parseOperationPlan already guarantees this.
    throw new GeometryPipelineError("execute", "Refusing to execute: the plan carries no native approval token.");
  }

  const approved = {
    plan_id: plan.plan_id,
    request: plan.request,
    operation: plan.operation,
    approval_token: plan.approval_token,
  };

  const startedAt = performance.now();
  let raw: string;
  try {
    raw = await invokeCommand<string>("execute_geometry_operation", { approved });
  } catch (error) {
    throw new GeometryPipelineError("execute", errorMessage(error));
  }
  const executionMs = Math.round(performance.now() - startedAt);

  try {
    return { shape: parseShapeResult(raw), plan, executionMs };
  } catch {
    throw new GeometryPipelineError("execute", "The worker returned geometry this build cannot verify.");
  }
}

/** Build the immutable provenance record shown over the viewport. */
export function provenanceFromExecution(result: GeometryExecutionResult): ProvenanceRecord {
  const token = result.plan.approval_token;
  if (!token) {
    throw new GeometryPipelineError(
      "execute",
      "Refusing to report provenance: the executed plan carries no native authorization.",
    );
  }
  return {
    planId: result.plan.plan_id,
    sourceIntentHash: result.plan.source_intent_hash,
    geometryParamsHash: result.plan.geometry_params_hash,
    tokenSignature: token.signature,
    tokenExpiration: token.expiration,
    executionMs: result.executionMs,
    operationSummary: result.plan.summary,
    recordedAt: Date.now(),
  };
}

/**
 * Convenience for an explicit human-initiated action (e.g. "run this lesson
 * task"): plan → native approval → execute. It is NEVER called automatically
 * after planning; every caller is a user gesture that constitutes the decision.
 */
export async function planAndExecute(prompt: string): Promise<GeometryExecutionResult> {
  const plan = await planGeometry(prompt);
  const approved = await approveOperationPlan(plan.plan_id);
  return executeApprovedGeometry(approved);
}

/** Step 1b — plan a typed modelling operation (extrude/boolean/fillet/chamfer). */
export async function planModellingOperation(operation: Record<string, unknown>): Promise<OperationPlan> {
  if (!isTauriRuntime()) {
    throw new GeometryPipelineError("unavailable", "Modelling requires the ZylForge desktop app.");
  }
  let raw: string;
  try {
    raw = await invokeCommand<string>("plan_modelling_operation", { operation });
  } catch (error) {
    throw new GeometryPipelineError("plan", errorMessage(error));
  }
  try {
    return parseOperationPlan(raw);
  } catch {
    throw new GeometryPipelineError("plan", "The kernel returned a plan this build cannot verify.");
  }
}

/** Load the bundled sample solid through the real kernel (guarded). */
export async function loadSampleShape() {
  if (!isTauriRuntime()) {
    throw new GeometryPipelineError("unavailable", "Loading the sample requires the ZylForge desktop app.");
  }
  try {
    const raw = await invokeCommand<string>("load_sample_model");
    return parseShapeResult(raw);
  } catch (error) {
    throw new GeometryPipelineError("execute", errorMessage(error));
  }
}
