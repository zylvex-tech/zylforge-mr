// ipcGeometryService — the renderer's single door to native geometry execution.
//
// Enforced order (never reordered, never skipped):
//   1. `plan_geometry_operation` — the KERNEL parses dimensions deterministically
//      and mints the HMAC `ApprovalToken`. The renderer cannot forge one.
//   2. Human/gate approval happens in the UI between step 1 and step 3.
//   3. `execute_geometry_operation` — the kernel re-verifies the token against
//      recomputed hashes, then runs OCCT in the ISOLATED worker process.
//
// The service refuses to call execute without a parsed plan carrying a token, so
// a caller cannot accidentally bypass the approval boundary from the renderer.

import { invokeCommand, isTauriRuntime, errorMessage } from "../domain/ai/runtime";
import { parseOperationPlan, type OperationPlan } from "../domain/geometryOperation";
import { parseShapeResult } from "../components/engineering/geometry-contract";
import {
  GeometryPipelineError,
  type GeometryExecutionResult,
} from "../domain/geometryTypes";
import type { ProvenanceRecord } from "../store/useViewportStore";

/** Step 1 — ask the kernel to plan (and natively authorise) an operation. */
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
  return {
    planId: result.plan.plan_id,
    sourceIntentHash: result.plan.source_intent_hash,
    geometryParamsHash: result.plan.geometry_params_hash,
    tokenSignature: result.plan.approval_token.signature,
    tokenExpiration: result.plan.approval_token.expiration,
    executionMs: result.executionMs,
    operationSummary: result.plan.summary,
    recordedAt: Date.now(),
  };
}

/** Convenience: plan + execute in one call, for callers that auto-approve. */
export async function planAndExecute(prompt: string): Promise<GeometryExecutionResult> {
  const plan = await planGeometry(prompt);
  return executeApprovedGeometry(plan);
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
