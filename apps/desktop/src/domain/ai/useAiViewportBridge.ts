// useAiViewportBridge — closes the loop from Socratic gate to live viewport.
//
// Pipeline (each arrow is a real, verifiable step):
//   goal text ──▶ ghost preview (proposal, non-authoritative)
//            └──▶ gate_evaluate decision (kernel, deterministic)
//                     ACCEPT / REQUIRES_HUMAN_APPROVAL
//                        └──▶ plan_geometry_operation (kernel resolves, NO token)
//                                └──▶ approve_operation_plan (HUMAN decision,
//                                     native ledger issues the execution token)
//                                        └──▶ execute_geometry_operation (ledger
//                                             consumes authorization, OCCT runs in
//                                             the ISOLATED worker)
//                                                └──▶ confirmed mesh + ProvenanceRecord
//
// Honesty rules:
//   * The ghost is a preview of the REQUEST TEXT, drawn translucent and labelled
//     "not yet built". Its dimensions are parsed with the same rules as the
//     kernel planner, but the kernel's parse is authoritative on execution.
//   * A goal that is not an unambiguous box request produces NO ghost — the
//     kernel supports exactly one primitive today and we do not fake others.
//   * Nothing reaches the viewport's confirmed slot without a native human
//     approval + token-verified execution. Approval and execution are separate
//     native commands; planning alone never authorizes anything.

import { useCallback, useEffect } from "react";
import { useGateStore } from "./gateStore";
import { parseGhostBoxDimensions } from "../../utils/meshConverters";
import { useViewportStore, viewportActions } from "../../store/useViewportStore";
import {
  approveOperationPlan,
  executeApprovedGeometry,
  planGeometry,
  planModellingOperation,
  provenanceFromExecution,
  rejectOperationPlan,
} from "../../services/ipcGeometryService";
import type { OperationPlan } from "../geometryOperation";
import { GeometryPipelineError } from "../geometryTypes";
import { publishLoadedShape } from "../loadedShapeStore";

export type BridgeRunOutcome =
  | { ok: true; volumeMm3: number; executionMs: number }
  | { ok: false; stage: string; error: string };

/**
 * Preview a goal as a translucent ghost. Returns true when the goal contained
 * an unambiguous box the kernel can actually build.
 */
export function previewGoal(goal: string, decision: string | null): boolean {
  const dims = parseGhostBoxDimensions(goal);
  if (!dims) {
    viewportActions.clearProposal();
    return false;
  }
  viewportActions.propose({
    dxMm: dims.dx,
    dyMm: dims.dy,
    dzMm: dims.dz,
    goal,
    source: "ai-gate",
    decision,
  });
  return true;
}

function bridgeFailure(error: unknown, fallbackStage: string): BridgeRunOutcome {
  const stage = error instanceof GeometryPipelineError ? error.stage : fallbackStage;
  const message = error instanceof Error ? error.message : String(error);
  viewportActions.fail(message);
  return { ok: false, stage, error: message };
}

/** Stage A: plan a typed modelling operation. No authorization is issued. */
export async function planModelling(operation: Record<string, unknown>): Promise<OperationPlan> {
  return planModellingOperation(operation);
}

/**
 * Stages B+C for a plan the user has decided to approve: native approval, then
 * execution of the approved plan, then the measured result into the viewport.
 */
export async function approveAndExecutePlan(plan: OperationPlan): Promise<BridgeRunOutcome> {
  viewportActions.markExecuting();
  try {
    const approved = await approveOperationPlan(plan.plan_id);
    const result = await executeApprovedGeometry(approved);
    viewportActions.confirm(result.shape, provenanceFromExecution(result));
    publishLoadedShape(result.shape);
    return { ok: true, volumeMm3: result.shape.volume_mm3, executionMs: result.executionMs };
  } catch (error) {
    return bridgeFailure(error, "execute");
  }
}

/** Stage B: record a terminal human rejection at the native boundary. */
export async function rejectPlan(planId: string): Promise<void> {
  await rejectOperationPlan(planId);
}

/**
 * Execute an approved goal through the native chain and push the measured
 * result into the viewport with its provenance. Called only from an explicit
 * human gesture (e.g. the gate's approve button).
 */
export async function executeApprovedGoal(goal: string): Promise<BridgeRunOutcome> {
  viewportActions.markExecuting();
  try {
    const plan = await planGeometry(goal);
    const approved = await approveOperationPlan(plan.plan_id);
    const result = await executeApprovedGeometry(approved);
    viewportActions.confirm(result.shape, provenanceFromExecution(result));
    // Keep the shared shape slot in sync so other surfaces (XR, workbench
    // inspector) show the same real geometry.
    publishLoadedShape(result.shape);
    return { ok: true, volumeMm3: result.shape.volume_mm3, executionMs: result.executionMs };
  } catch (error) {
    return bridgeFailure(error, "execute");
  }
}

/**
 * Execute a typed modelling operation through plan → native approval → execute.
 * The caller is an explicit approval gesture; the approval is still confirmed
 * and signed natively for the exact plan.
 */
export async function executeModellingOp(operation: Record<string, unknown>): Promise<BridgeRunOutcome> {
  viewportActions.markExecuting();
  try {
    const plan = await planModellingOperation(operation);
    const approved = await approveOperationPlan(plan.plan_id);
    const result = await executeApprovedGeometry(approved);
    viewportActions.confirm(result.shape, provenanceFromExecution(result));
    publishLoadedShape(result.shape);
    return { ok: true, volumeMm3: result.shape.volume_mm3, executionMs: result.executionMs };
  } catch (error) {
    return bridgeFailure(error, "execute");
  }
}

/**
 * React binding: mirrors the gate store into the viewport.
 *   * A new gate result previews its goal as a ghost (with the decision label).
 *   * REJECT clears the ghost — a rejected request must not linger as if valid.
 * Returns an imperative `execute` for the ACCEPT / APPROVE buttons.
 */
export function useAiViewportBridge(): {
  execute: (goal: string) => Promise<BridgeRunOutcome>;
  executeModelling: (operation: Record<string, unknown>) => Promise<BridgeRunOutcome>;
  planModelling: (operation: Record<string, unknown>) => Promise<OperationPlan>;
  approveAndExecute: (plan: OperationPlan) => Promise<BridgeRunOutcome>;
  reject: (planId: string) => Promise<void>;
  preview: (goal: string) => boolean;
  clearPreview: () => void;
  status: ReturnType<typeof useViewportStore.getState>["status"];
} {
  const gateResult = useGateStore((s) => s.lastGateResult);
  const gateGoal = useGateStore((s) => s.lastGateGoal);
  const status = useViewportStore((s) => s.status);

  useEffect(() => {
    if (!gateResult || !gateGoal) return;
    if (gateResult.decision === "REJECT") {
      viewportActions.clearProposal();
      return;
    }
    previewGoal(gateGoal, gateResult.decision);
  }, [gateResult, gateGoal]);

  const execute = useCallback((goal: string) => executeApprovedGoal(goal), []);
  const executeModelling = useCallback((op: Record<string, unknown>) => executeModellingOp(op), []);
  const planModellingCallback = useCallback(
    (op: Record<string, unknown>) => planModelling(op),
    [],
  );
  const approveAndExecute = useCallback(
    (plan: OperationPlan) => approveAndExecutePlan(plan),
    [],
  );
  const reject = useCallback((planId: string) => rejectPlan(planId), []);
  const preview = useCallback((goal: string) => previewGoal(goal, null), []);
  const clearPreview = useCallback(() => viewportActions.clearProposal(), []);

  return {
    execute,
    executeModelling,
    planModelling: planModellingCallback,
    approveAndExecute,
    reject,
    preview,
    clearPreview,
    status,
  };
}
