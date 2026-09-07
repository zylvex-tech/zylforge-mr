// useAiViewportBridge — closes the loop from Socratic gate to live viewport.
//
// Pipeline (each arrow is a real, verifiable step):
//   goal text ──▶ ghost preview (proposal, non-authoritative)
//            └──▶ gate_evaluate decision (kernel, deterministic)
//                     ACCEPT / REQUIRES_HUMAN_APPROVAL
//                        └──▶ plan_geometry_operation (kernel mints HMAC token)
//                                └──▶ execute_geometry_operation (token verified,
//                                     OCCT runs in the ISOLATED worker)
//                                        └──▶ confirmed mesh + ProvenanceRecord
//
// Honesty rules:
//   * The ghost is a preview of the REQUEST TEXT, drawn translucent and labelled
//     "not yet built". Its dimensions are parsed with the same rules as the
//     kernel planner, but the kernel's parse is authoritative on execution.
//   * A goal that is not an unambiguous box request produces NO ghost — the
//     kernel supports exactly one primitive today and we do not fake others.
//   * Nothing reaches the viewport's confirmed slot without a token-verified
//     native execution.

import { useCallback, useEffect } from "react";
import { useGateStore } from "./gateStore";
import { parseGhostBoxDimensions } from "../../utils/meshConverters";
import { useViewportStore, viewportActions } from "../../store/useViewportStore";
import {
  executeApprovedGeometry,
  planGeometry,
  planModellingOperation,
  provenanceFromExecution,
} from "../../services/ipcGeometryService";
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

/**
 * Execute an approved goal through the native chain and push the measured
 * result into the viewport with its provenance.
 */
export async function executeApprovedGoal(goal: string): Promise<BridgeRunOutcome> {
  viewportActions.markExecuting();
  try {
    const plan = await planGeometry(goal);
    const result = await executeApprovedGeometry(plan);
    viewportActions.confirm(result.shape, provenanceFromExecution(result));
    // Keep the shared shape slot in sync so other surfaces (XR, workbench
    // inspector) show the same real geometry.
    publishLoadedShape(result.shape);
    return { ok: true, volumeMm3: result.shape.volume_mm3, executionMs: result.executionMs };
  } catch (error) {
    const stage = error instanceof GeometryPipelineError ? error.stage : "execute";
    const message = error instanceof Error ? error.message : String(error);
    viewportActions.fail(message);
    return { ok: false, stage, error: message };
  }
}

/**
 * Execute a typed modelling operation (extrude/boolean/fillet/chamfer) through
 * plan_modelling_operation → execute_geometry_operation. The kernel validates
 * the operation shape and mints the HMAC token; the approval boundary is
 * identical to the NL path.
 */
export async function executeModellingOp(operation: Record<string, unknown>): Promise<BridgeRunOutcome> {
  viewportActions.markExecuting();
  try {
    const plan = await planModellingOperation(operation);
    const result = await executeApprovedGeometry(plan);
    viewportActions.confirm(result.shape, provenanceFromExecution(result));
    publishLoadedShape(result.shape);
    return { ok: true, volumeMm3: result.shape.volume_mm3, executionMs: result.executionMs };
  } catch (error) {
    const stage = error instanceof GeometryPipelineError ? error.stage : "execute";
    const message = error instanceof Error ? error.message : String(error);
    viewportActions.fail(message);
    return { ok: false, stage, error: message };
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
  const preview = useCallback((goal: string) => previewGoal(goal, null), []);
  const clearPreview = useCallback(() => viewportActions.clearProposal(), []);

  return { execute, executeModelling, preview, clearPreview, status };
}
