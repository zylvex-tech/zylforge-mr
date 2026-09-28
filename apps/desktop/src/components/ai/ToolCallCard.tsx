// ToolCallCard - the approval surface for AI tool-call proposals.
//
// Extracted from AiEngineer.tsx so BOTH conversation surfaces render it:
// the AI Engineer route and the Engineering Copilot sidebar
// (AIContextSidebar). The proposal text promises "approve it below" - this
// card IS the "below": plan -> native HMAC approval token -> isolated OCCT
// worker -> measured geometry in the viewport. At auto-mode level 0
// (Manual, the default) every tool call must surface here as a proposal;
// rendering the proposal text without this card showed an approval
// promise with nothing to approve (reproduced in the field).

import { useState } from "react";
import { useAiViewportBridge } from "../../domain/ai/useAiViewportBridge";

import "./AiEngineer.css";

// ---------------------------------------------------------------------------
// Tool-call card — renders when the model requested a kernel-executable tool.
// ---------------------------------------------------------------------------

type ToolCallCardProps = {
  toolCall: { name: string; arguments: string };
};

/** Parse `create_primitive_box` arguments into a human-readable goal string
 *  the existing `bridge.execute` pipeline can consume. */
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

/** Parse `create_primitive_cylinder` arguments into a goal string. */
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

/** Parse `translate_geometry` arguments into a goal string. */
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

/** Parse `extrude_profile` arguments into a goal string. */
function parseExtrudeGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const vec = parsed.vector_mm;
    if (!Array.isArray(vec) || vec.length !== 3) return null;
    const profile = parsed.profile as Record<string, unknown> | undefined;
    if (!profile) return null;
    const kind = profile.profile === "circle" ? `circle r=${profile.r_mm}mm` : "polygon";
    return `extrude ${kind} along (${vec[0]}, ${vec[1]}, ${vec[2]}) mm`;
  } catch {
    return null;
  }
}

/** Parse `boolean_active` arguments into a goal string. */
function parseBooleanGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const kind = typeof parsed.kind === "string" ? parsed.kind : null;
    const tool = typeof parsed.tool_feature === "string" ? parsed.tool_feature : null;
    if (kind && tool) return `${kind} boolean with tool "${tool}"`;
    return null;
  } catch {
    return null;
  }
}

/** Parse `fillet_active` arguments into a goal string. */
function parseFilletGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const r = typeof parsed.radius_mm === "number" ? parsed.radius_mm : NaN;
    if (!Number.isFinite(r)) return null;
    const edges = parsed.edges as Record<string, unknown> | undefined;
    const edgeDesc = edges?.edges === "all" ? "all edges" : `edges at z=${edges?.z_mm}mm`;
    return `fillet ${edgeDesc} with ${r} mm radius`;
  } catch {
    return null;
  }
}

/** Parse `chamfer_active` arguments into a goal string. */
function parseChamferGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const d = typeof parsed.distance_mm === "number" ? parsed.distance_mm : NaN;
    if (!Number.isFinite(d)) return null;
    const edges = parsed.edges as Record<string, unknown> | undefined;
    const edgeDesc = edges?.edges === "all" ? "all edges" : `edges at z=${edges?.z_mm}mm`;
    return `chamfer ${edgeDesc} with ${d} mm distance`;
  } catch {
    return null;
  }
}

/** Parse `loft_active` arguments into a goal string. */
function parseLoftGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const sections = parsed.sections;
    if (!Array.isArray(sections) || sections.length < 2) return null;
    const mode = parsed.ruled === true ? "ruled" : "smooth";
    return `loft ${sections.length} sections (${mode} blending)`;
  } catch {
    return null;
  }
}

/** Parse `sweep_active` arguments into a goal string. */
function parseSweepGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const profile = parsed.profile as Record<string, unknown> | undefined;
    if (!profile) return null;
    const kind = profile.profile === "circle" ? `circle r=${profile.r_mm}mm` : "polygon";
    const spine = parsed.spine_points_mm;
    if (!Array.isArray(spine) || spine.length < 2) return null;
    return `sweep ${kind} along ${spine.length}-point spine`;
  } catch {
    return null;
  }
}

/** Parse `revolve_active` arguments into a goal string. */
function parseRevolveGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const profile = parsed.profile as Record<string, unknown> | undefined;
    if (!profile) return null;
    const kind = profile.profile === "circle" ? `circle r=${profile.r_mm}mm` : "polygon";
    const angle = typeof parsed.angle_rad === "number" ? parsed.angle_rad : 0;
    const degrees = Math.round((angle * 180) / Math.PI);
    return `revolve ${kind} ${degrees}°`;
  } catch {
    return null;
  }
}

/** Names of tool calls that route through plan_modelling_operation (typed ops). */
const MODELLING_TOOL_NAMES = new Set([
  "extrude_profile", "boolean_active", "fillet_active", "chamfer_active",
  "loft_active", "sweep_active", "revolve_active", "revolve_cut",
  // Tier 1
  "hole_active", "shell_active", "rect_pattern_active", "circ_pattern_active", "mirror_active",
  "create_work_plane", "create_work_axis",
  // Tier 2
  "create_sphere", "create_cone", "create_torus",
  "scale_active", "rotate_active", "offset_active", "sew_active", "clean_active", "draft_angle",
]);

/** Parse `revolve_cut` arguments into a goal string. */
function parseRevolveCutGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const profile = parsed.profile as Record<string, unknown> | undefined;
    const target = parsed.target_feature;
    if (!profile || typeof target !== "string") return null;
    const kind = profile.profile === "circle" ? `circle r=${profile.r_mm}mm` : "polygon";
    const angle = typeof parsed.angle_rad === "number" ? parsed.angle_rad : 0;
    const degrees = Math.round((angle * 180) / Math.PI);
    return `revolve-cut ${kind} through ${target} ${degrees}°`;
  } catch {
    return null;
  }
}

function toolCallGoal(toolCall: { name: string; arguments: string }): string | null {
  switch (toolCall.name) {
    case "create_primitive_box":
      return parseBoxGoal(toolCall.arguments);
    case "create_primitive_cylinder":
      return parseCylinderGoal(toolCall.arguments);
    case "translate_geometry":
      return parseTranslateGoal(toolCall.arguments);
    case "extrude_profile":
      return parseExtrudeGoal(toolCall.arguments);
    case "boolean_active":
      return parseBooleanGoal(toolCall.arguments);
    case "fillet_active":
      return parseFilletGoal(toolCall.arguments);
    case "chamfer_active":
      return parseChamferGoal(toolCall.arguments);
    case "loft_active":
      return parseLoftGoal(toolCall.arguments);
    case "sweep_active":
      return parseSweepGoal(toolCall.arguments);
    case "revolve_active":
      return parseRevolveGoal(toolCall.arguments);
    case "revolve_cut":
      return parseRevolveCutGoal(toolCall.arguments);
    default:
      return null;
  }
}

export function ToolCallCard({ toolCall }: ToolCallCardProps) {
  const bridge = useAiViewportBridge();
  const [buildState, setBuildState] = useState<
    { status: "idle" } | { status: "building" } | { status: "built"; volume: number; ms: number } | { status: "failed"; error: string }
  >({ status: "idle" });

  const goal = toolCallGoal(toolCall);
  if (!goal) return null; // unsupported tool call — render nothing
  const goalStr: string = goal; // narrowed for the closure

  async function buildInViewport(): Promise<void> {
    setBuildState({ status: "building" });
    let outcome;
    if (MODELLING_TOOL_NAMES.has(toolCall.name)) {
      // Typed modelling op — route through plan_modelling_operation. The tool
      // name IS the kernel's `op` serde tag for every member of this set, so
      // the arguments' own tag is used verbatim. (The old ternary chain here
      // dispatched every Tier 1/2 tool as `revolve_active` with mismatched
      // arguments — a real dispatch defect this line replaces.)
      try {
        const operation = JSON.parse(toolCall.arguments) as Record<string, unknown>;
        operation.op = toolCall.name;
        outcome = await bridge.executeModelling(operation);
      } catch {
        outcome = { ok: false as const, stage: "parse", error: "Failed to parse tool call arguments." };
      }
    } else {
      // NL primitive path (box/cylinder/translate)
      outcome = await bridge.execute(goalStr);
    }
    setBuildState(
      outcome.ok
        ? { status: "built", volume: outcome.volumeMm3, ms: outcome.executionMs }
        : { status: "failed", error: outcome.error },
    );
  }

  return (
    <div className="aie-tool-call-card">
      <div className="aie-tool-head">
        <span className="aie-tool-badge">Tool call: {toolCall.name}</span>
        <span className="aie-tool-goal">{goal}</span>
      </div>
      <p className="aie-tool-args"><code>{toolCall.arguments}</code></p>
      <div className="aie-tool-actions">
        <button
          type="button"
          className="aie-primary-btn aie-tool-cta"
          onClick={() => void buildInViewport()}
          disabled={buildState.status === "building"}
          title="Plan → native approval token → isolated OCCT worker → 3D viewport"
        >
          {buildState.status === "building" ? "Building in worker…" : "Build in 3D viewport"}
        </button>
      </div>
      {buildState.status === "built" && (
        <p className="aie-tool-built">
          Built and measured by the isolated worker: {buildState.volume.toFixed(2)} mm³ in {buildState.ms} ms.
        </p>
      )}
      {buildState.status === "failed" && (
        <p className="aie-tool-failed">Native execution refused: {buildState.error}</p>
      )}
    </div>
  );
}

export default ToolCallCard;
