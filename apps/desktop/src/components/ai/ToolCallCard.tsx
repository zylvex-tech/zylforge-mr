// ToolCallCard - the approval surface for AI tool-call proposals.
//
// TWO-STAGE NATIVE LIFECYCLE:
//   Stage A (mount): the tool call is turned into a concrete kernel plan via
//     `plan_modelling_operation` / `plan_geometry_operation`. The native layer
//     registers the proposal as Pending and returns NO execution token. Nothing
//     is built by planning.
//   Stage B (buttons): Approve calls `approve_operation_plan` (the native human
//     decision, which issues the token for exactly this plan) and only then
//     executes it; Reject calls `reject_operation_plan` (terminal).
//
// The card never invents an approval state: every label is driven by the result
// of a native command. Unsupported or unplannable tool calls are shown honestly
// instead of silently disappearing, and one card is rendered per tool call.

import { useEffect, useRef, useState } from "react";
import { useAiViewportBridge } from "../../domain/ai/useAiViewportBridge";
import type { OperationPlan } from "../../domain/geometryOperation";
import { planGeometry } from "../../services/ipcGeometryService";

import "./AiEngineer.css";

// ---------------------------------------------------------------------------
// Tool-call argument readers (display + plan request construction)
// ---------------------------------------------------------------------------

type ToolCall = { name: string; arguments: string };

function parseBoxGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const dx = typeof parsed.dx_mm === "number" ? parsed.dx_mm : NaN;
    const dy = typeof parsed.dy_mm === "number" ? parsed.dy_mm : NaN;
    const dz = typeof parsed.dz_mm === "number" ? parsed.dz_mm : NaN;
    if (Number.isFinite(dx) && Number.isFinite(dy) && Number.isFinite(dz)) {
      return `create a ${dx} x ${dy} x ${dz} mm box`;
    }
    return null;
  } catch {
    return null;
  }
}

function parseCylinderGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const r = typeof parsed.r_mm === "number" ? parsed.r_mm : NaN;
    const h = typeof parsed.h_mm === "number" ? parsed.h_mm : NaN;
    if (Number.isFinite(r) && Number.isFinite(h)) {
      return `create a cylinder with radius ${r} mm and height ${h} mm`;
    }
    return null;
  } catch {
    return null;
  }
}

function parseTranslateGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const dx = typeof parsed.dx_mm === "number" ? parsed.dx_mm : NaN;
    const dy = typeof parsed.dy_mm === "number" ? parsed.dy_mm : NaN;
    const dz = typeof parsed.dz_mm === "number" ? parsed.dz_mm : NaN;
    if (Number.isFinite(dx) && Number.isFinite(dy) && Number.isFinite(dz)) {
      return `translate the active body by ${dx}, ${dy}, ${dz} mm`;
    }
    return null;
  } catch {
    return null;
  }
}

/** Names of tool calls that route through `plan_modelling_operation`. The tool
 *  name IS the kernel's `op` serde tag for every member of this set. */
const MODELLING_TOOL_NAMES = new Set([
  "extrude_profile", "boolean_active", "fillet_active", "chamfer_active",
  "loft_active", "sweep_active", "revolve_active", "revolve_cut",
  "hole_active", "shell_active", "rect_pattern_active", "circ_pattern_active", "mirror_active",
  "create_work_plane", "create_work_axis",
  "create_sphere", "create_cone", "create_torus",
  "scale_active", "rotate_active", "offset_active", "sew_active", "clean_active", "draft_angle",
]);

/** A human-readable goal for the NL primitive tools; null for anything the
 *  native planner cannot represent as a plain-language goal. */
function toolCallGoal(toolCall: ToolCall): string | null {
  switch (toolCall.name) {
    case "create_primitive_box":
      return parseBoxGoal(toolCall.arguments);
    case "create_primitive_cylinder":
      return parseCylinderGoal(toolCall.arguments);
    case "translate_geometry":
      return parseTranslateGoal(toolCall.arguments);
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Lifecycle state — every transition is driven by a native result
// ---------------------------------------------------------------------------

type CardState =
  | { status: "planning" }
  | { status: "pending"; plan: OperationPlan }
  | { status: "approving"; plan: OperationPlan }
  | { status: "built"; plan: OperationPlan; volume: number; ms: number }
  | { status: "rejected"; plan: OperationPlan }
  | { status: "failed"; plan: OperationPlan | null; stage: string; error: string }
  | { status: "unsupported"; reason: string };

export function ToolCallCard({ toolCall }: { toolCall: ToolCall }) {
  const bridge = useAiViewportBridge();
  const [state, setState] = useState<CardState>({ status: "planning" });
  const plannedOnce = useRef(false);
  // Single-shot decision guard: one card, one decision. A second click (or a
  // double-fired event) can never submit a duplicate approval or rejection —
  // the ref is checked synchronously, before React re-renders with `approving`.
  const decidedRef = useRef(false);
  // The bridge hook returns a fresh object each render; holding it in a ref
  // keeps the mount-time planning effect from re-running (and cancelling
  // itself) whenever this component re-renders.
  const bridgeRef = useRef(bridge);
  bridgeRef.current = bridge;

  const goal = toolCallGoal(toolCall);
  const isModelling = MODELLING_TOOL_NAMES.has(toolCall.name);
  // Stage A: resolve the proposal natively exactly once per card. This issues
  // no authorization and builds nothing.
  useEffect(() => {
    if (plannedOnce.current) return;
    plannedOnce.current = true;
    let cancelled = false;

    async function plan(): Promise<void> {
      if (!isModelling && !goal) {
        if (!cancelled) {
          setState({
            status: "unsupported",
            reason: `This build exposes no native planner for the "${toolCall.name}" tool call, so it cannot be approved or executed. The proposal is shown here in full rather than silently discarded.`,
          });
        }
        return;
      }
      try {
        let plan: OperationPlan;
        if (isModelling) {
          const operation = JSON.parse(toolCall.arguments) as Record<string, unknown>;
          operation.op = toolCall.name;
          plan = await bridgeRef.current.planModelling(operation);
        } else {
          plan = await bridgePlanGoal(goal as string);
        }
        if (!cancelled) setState({ status: "pending", plan });
      } catch (error) {
        if (!cancelled) {
          setState({
            status: "failed",
            plan: null,
            stage: "plan",
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }
    }

    void plan();
    return () => {
      cancelled = true;
    };
  }, [goal, isModelling, toolCall.arguments, toolCall.name]);

  async function approve(): Promise<void> {
    if (decidedRef.current || state.status !== "pending") return; // duplicate guard
    decidedRef.current = true;
    const plan = state.plan;
    setState({ status: "approving", plan });
    const outcome = await bridgeRef.current.approveAndExecute(plan);
    setState(
      outcome.ok
        ? { status: "built", plan, volume: outcome.volumeMm3, ms: outcome.executionMs }
        : { status: "failed", plan, stage: outcome.stage, error: outcome.error },
    );
  }

  async function reject(): Promise<void> {
    if (decidedRef.current || state.status !== "pending") return;
    decidedRef.current = true;
    const plan = state.plan;
    try {
      await bridgeRef.current.reject(plan.plan_id);
      setState({ status: "rejected", plan });
    } catch (error) {
      setState({
        status: "failed",
        plan,
        stage: "reject",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return (
    <div className="aie-tool-call-card" data-testid="tool-call-card">
      <div className="aie-tool-head">
        <span className="aie-tool-badge">Tool call: {toolCall.name}</span>
        <span className="aie-tool-goal">
          {state.status === "pending" || state.status === "approving" || state.status === "built" || state.status === "rejected"
            ? state.plan.summary
            : goal ?? toolCall.name}
        </span>
      </div>
      <p className="aie-tool-args"><code>{toolCall.arguments}</code></p>

      {state.status === "planning" && (
        <p className="aie-tool-pending" data-testid="planning">
          Resolving the proposal in the native kernel — no authorization has been issued.
        </p>
      )}

      {(state.status === "pending" || state.status === "approving") && (
        <div className="aie-tool-plan" data-testid="pending-plan">
          <p className="aie-tool-plan-summary" data-testid="plan-summary">{state.plan.summary}</p>
          <p className="aie-tool-plan-provenance">{state.plan.provenance}</p>
          <p className="aie-tool-plan-id">Plan <code>{state.plan.plan_id}</code> · awaiting your decision</p>
        </div>
      )}

      {state.status === "unsupported" && (
        <p className="aie-tool-failed" data-testid="unsupported">
          Unsupported tool call — {state.reason}
        </p>
      )}

      {state.status === "failed" && (
        <p className="aie-tool-failed" data-testid="failed">
          {state.stage === "plan"
            ? "The kernel could not resolve this proposal"
            : state.stage === "approve"
              ? "Native approval refused"
              : state.stage === "reject"
                ? "Native rejection could not be recorded"
                : "Native execution refused"}
          : {state.error}
        </p>
      )}

      {state.status === "rejected" && (
        <p className="aie-tool-failed" data-testid="rejected">
          Rejected — this proposal is terminal and cannot be executed.
        </p>
      )}

      <div className="aie-tool-actions">
        <button
          type="button"
          className="aie-primary-btn aie-tool-cta"
          data-testid="approve"
          onClick={() => void approve()}
          disabled={state.status !== "pending"}
          title="Native approval of this exact plan, then isolated OCCT execution"
        >
          {state.status === "approving" ? "Approved — building in worker…" : "Approve & build"}
        </button>
        <button
          type="button"
          className="aie-secondary-btn"
          data-testid="reject"
          onClick={() => void reject()}
          disabled={state.status !== "pending"}
          title="Reject this proposal (terminal)"
        >
          Reject
        </button>
      </div>

      {state.status === "built" && (
        <p className="aie-tool-built" data-testid="built">
          Built and measured by the isolated worker: {state.volume.toFixed(2)} mm³ in {state.ms} ms.
        </p>
      )}
    </div>
  );
}

// A small indirection keeps the plan call mockable in component tests without
// exposing the service inside the bridge hook.
async function bridgePlanGoal(goal: string): Promise<OperationPlan> {
  return planGeometry(goal);
}

export default ToolCallCard;
