import { useState } from "react";
import {
  circleProfile,
  edgesAtZ,
  rectangleProfile,
  validateModellingOperation,
  type BooleanKind,
  type EdgeSetValue,
  type ModellingOperation,
} from "../../domain/modelling";

// Modelling panel — authors the four parametric operations the kernel implements.
//
// The approval gate is the point of this component. There is no path from an
// authored form straight to geometry: the user must PLAN (the kernel binds the
// parameters and mints a token), read the kernel's own summary of what will be
// built, and then APPROVE. The summary shown is the kernel's string, never one the
// renderer composed — so what the user approves is what the kernel will do.
//
// Validation runs locally first, purely so an impossible request fails instantly
// instead of after a round trip. The kernel validates again and its answer wins.

export type InvokeFn = <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;

type OperationKind = ModellingOperation["op"];

type PlanState =
  | { phase: "authoring" }
  | { phase: "planning" }
  | { phase: "planned"; planJson: string; summary: string; provenance: string }
  | { phase: "building" }
  | { phase: "built"; volumeMm3: number; watertight: boolean }
  | { phase: "failed"; message: string };

const OPERATIONS: { id: OperationKind; label: string; hint: string }[] = [
  { id: "extrude_profile", label: "Extrude", hint: "Push a closed profile along a direction." },
  { id: "boolean_active", label: "Boolean", hint: "Cut, join, or intersect with another body." },
  { id: "fillet_active", label: "Fillet", hint: "Round selected edges." },
  { id: "chamfer_active", label: "Chamfer", hint: "Bevel selected edges." },
];

/** Read the kernel's plan JSON defensively; a malformed plan is never approved. */
function readPlan(raw: string): { summary: string; provenance: string } {
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object") throw new Error("the kernel returned no plan");
  const plan = parsed as Record<string, unknown>;
  if (typeof plan.summary !== "string" || plan.summary.trim() === "") {
    throw new Error("the plan carries no summary to approve");
  }
  if (!plan.approval_token) {
    throw new Error("the plan carries no approval token; it cannot be executed");
  }
  return {
    summary: plan.summary,
    provenance: typeof plan.provenance === "string" ? plan.provenance : "",
  };
}

function readBuilt(raw: string): { volumeMm3: number; watertight: boolean } {
  const parsed: unknown = JSON.parse(raw);
  const shape = (parsed ?? {}) as Record<string, unknown>;
  return {
    volumeMm3: typeof shape.volume_mm3 === "number" ? shape.volume_mm3 : Number.NaN,
    watertight: shape.is_watertight === true,
  };
}

function errorText(reason: unknown): string {
  return reason instanceof Error ? reason.message : String(reason);
}

export default function ModellingPanel({ invoke }: { invoke: InvokeFn }) {
  const [kind, setKind] = useState<OperationKind>("extrude_profile");
  const [state, setState] = useState<PlanState>({ phase: "authoring" });

  // Provenance capture (N3). The student declares how the parameters came to exist;
  // the KERNEL derives the final origin from the two flags, so wholesale-accepted AI
  // work cannot be labelled human-authored — the UI cannot express that combination.
  const [aiProposed, setAiProposed] = useState(false);
  const [studentModified, setStudentModified] = useState(false);

  // The running tally the integrity evaluation will read, kept from the authoring
  // responses so the panel shows the recorded truth rather than local bookkeeping.
  const [modelSummary, setModelSummary] = useState<{
    total: number;
    human: number;
    aiAccepted: number;
    aiEdited: number;
  } | null>(null);

  // Extrude
  const [profileShape, setProfileShape] = useState<"rectangle" | "circle">("rectangle");
  const [width, setWidth] = useState("100");
  const [height, setHeight] = useState("60");
  const [radius, setRadius] = useState("10");
  const [depth, setDepth] = useState("10");

  // Boolean
  const [booleanKind, setBooleanKind] = useState<BooleanKind>("subtract");
  const [toolFeature, setToolFeature] = useState("");

  // Blend
  const [blendSize, setBlendSize] = useState("2");
  const [selection, setSelection] = useState<"all" | "at_z">("all");
  const [planeZ, setPlaneZ] = useState("10");

  const num = (value: string): number => {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : Number.NaN;
  };

  const edges = (): EdgeSetValue =>
    selection === "all" ? { edges: "all" } : edgesAtZ(num(planeZ));

  const operation = (): ModellingOperation => {
    switch (kind) {
      case "extrude_profile":
        return {
          op: "extrude_profile",
          profile:
            profileShape === "rectangle"
              ? rectangleProfile(num(width), num(height))
              : circleProfile(num(radius)),
          vector_mm: [0, 0, num(depth)],
        };
      case "boolean_active":
        return { op: "boolean_active", kind: booleanKind, tool_feature: toolFeature };
      case "fillet_active":
        return { op: "fillet_active", radius_mm: num(blendSize), edges: edges() };
      case "chamfer_active":
        return { op: "chamfer_active", distance_mm: num(blendSize), edges: edges() };
    }
  };

  const problems = validateModellingOperation(operation());
  const canPlan = problems.length === 0 && state.phase !== "planning";

  async function plan(): Promise<void> {
    setState({ phase: "planning" });
    try {
      const raw = await invoke<string>("plan_modelling_operation", { operation: operation() });
      const { summary, provenance } = readPlan(raw);
      setState({ phase: "planned", planJson: raw, summary, provenance });
    } catch (reason) {
      setState({ phase: "failed", message: errorText(reason) });
    }
  }

  async function approve(planJson: string): Promise<void> {
    setState({ phase: "building" });
    try {
      // The approved payload is the plan the kernel produced, returned verbatim.
      const plan = JSON.parse(planJson) as Record<string, unknown>;
      const operation = plan.operation;
      const raw = await invoke<string>("execute_geometry_operation", {
        approved: {
          plan_id: plan.plan_id,
          request: plan.request,
          operation,
          approval_token: plan.approval_token,
        },
      });

      // The capture point: the feature enters the student model immediately after a
      // successful build, stamped with the kernel-derived origin. A feature that was
      // built but not recorded is a hole in the integrity record, so this happens in
      // the same flow as the build, not as a separate manual step.
      const featureId = `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      try {
        const authoring = await invoke<string>("author_model_feature", {
          request: {
            feature_id: featureId,
            operation,
            ai_proposed: aiProposed,
            student_modified: studentModified,
          },
        });
        const recorded = JSON.parse(authoring) as {
          summary?: { total_features: number; human_authored: number; ai_accepted: number; ai_edited: number };
        };
        if (recorded.summary) {
          setModelSummary({
            total: recorded.summary.total_features,
            human: recorded.summary.human_authored,
            aiAccepted: recorded.summary.ai_accepted,
            aiEdited: recorded.summary.ai_edited,
          });
        }
        // Provenance captured; reset the declaration for the next feature.
        setAiProposed(false);
        setStudentModified(false);
      } catch (reason) {
        // The geometry exists but the integrity record could not capture it. Say so
        // loudly — a silent hole in the record is exactly what this feature prevents.
        setState({
          phase: "failed",
          message: `The feature was built, but recording its authorship failed: ${errorText(reason)}`,
        });
        return;
      }

      setState({ phase: "built", ...readBuilt(raw) });
    } catch (reason) {
      setState({ phase: "failed", message: errorText(reason) });
    }
  }

  return (
    <section className="screen-section modelling-panel">
      <div className="section-block-head">
        <h2 className="section-title">Model a feature</h2>
      </div>

      <div className="governance-block">
        <h3 className="governance-block-title">Operation</h3>
        <div className="modelling-op-row">
          {OPERATIONS.map((op) => (
            <button
              key={op.id}
              type="button"
              data-testid={`op-${op.id}`}
              className={op.id === kind ? "op-choice selected" : "op-choice"}
              aria-pressed={op.id === kind}
              onClick={() => {
                setKind(op.id);
                setState({ phase: "authoring" });
              }}
            >
              {op.label}
            </button>
          ))}
        </div>
        <p className="governance-note">{OPERATIONS.find((o) => o.id === kind)?.hint}</p>
      </div>

      {/* Provenance declaration. Two flags, kernel-derived origin: the UI cannot
          express "human authored" for assistant-proposed parameters. */}
      <div className="governance-block">
        <h3 className="governance-block-title">Authorship</h3>
        <label className="modelling-check">
          <input
            type="checkbox"
            data-testid="ai-proposed"
            checked={aiProposed}
            onChange={(e) => {
              const checked = e.target.checked;
              setAiProposed(checked);
              if (!checked) setStudentModified(false);
            }}
          />
          The assistant proposed these parameters
        </label>
        {aiProposed && (
          <label className="modelling-check">
            <input
              type="checkbox"
              data-testid="student-modified"
              checked={studentModified}
              onChange={(e) => setStudentModified(e.target.checked)}
            />
            I changed at least one of them before accepting
          </label>
        )}
        <p className="governance-note" data-testid="origin-note">
          {!aiProposed
            ? "This will be recorded as student-authored."
            : studentModified
              ? "This will be recorded as: proposed by the assistant, then edited by you."
              : "This will be recorded as: proposed by the assistant and accepted unchanged."}
        </p>
        {modelSummary && (
          <p className="governance-note" data-testid="model-tally">
            Recorded so far: {modelSummary.human} student-authored,{" "}
            {modelSummary.aiAccepted} AI-accepted, {modelSummary.aiEdited} AI-edited —{" "}
            {modelSummary.total} total.
          </p>
        )}
      </div>

      {kind === "extrude_profile" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Profile</h3>
          <label>
            Shape
            <select
              data-testid="profile-shape"
              value={profileShape}
              onChange={(e) => setProfileShape(e.target.value as "rectangle" | "circle")}
            >
              <option value="rectangle">Rectangle</option>
              <option value="circle">Circle</option>
            </select>
          </label>
          {profileShape === "rectangle" ? (
            <>
              <label>
                Width (mm)
                <input data-testid="width" value={width} onChange={(e) => setWidth(e.target.value)} />
              </label>
              <label>
                Height (mm)
                <input
                  data-testid="height"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                />
              </label>
            </>
          ) : (
            <label>
              Radius (mm)
              <input data-testid="radius" value={radius} onChange={(e) => setRadius(e.target.value)} />
            </label>
          )}
          <label>
            Depth (mm)
            <input data-testid="depth" value={depth} onChange={(e) => setDepth(e.target.value)} />
          </label>
        </div>
      )}

      {kind === "boolean_active" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Boolean</h3>
          <label>
            Operation
            <select
              data-testid="boolean-kind"
              value={booleanKind}
              onChange={(e) => setBooleanKind(e.target.value as BooleanKind)}
            >
              <option value="subtract">Cut (subtract)</option>
              <option value="union">Join (union)</option>
              <option value="intersect">Intersect</option>
            </select>
          </label>
          <label>
            Tool feature
            <input
              data-testid="tool-feature"
              value={toolFeature}
              placeholder="f-drill"
              onChange={(e) => setToolFeature(e.target.value)}
            />
          </label>
          <p className="governance-note">
            The tool is named by feature, not by body — so the cut still means the same thing
            after a restart.
          </p>
        </div>
      )}

      {(kind === "fillet_active" || kind === "chamfer_active") && (
        <div className="governance-block">
          <h3 className="governance-block-title">
            {kind === "fillet_active" ? "Fillet" : "Chamfer"}
          </h3>
          <label>
            {kind === "fillet_active" ? "Radius (mm)" : "Distance (mm)"}
            <input
              data-testid="blend-size"
              value={blendSize}
              onChange={(e) => setBlendSize(e.target.value)}
            />
          </label>
          <label>
            Edges
            <select
              data-testid="edge-selection"
              value={selection}
              onChange={(e) => setSelection(e.target.value as "all" | "at_z")}
            >
              <option value="all">Every edge</option>
              <option value="at_z">Edges on a Z plane</option>
            </select>
          </label>
          {selection === "at_z" && (
            <label>
              Plane z (mm)
              <input data-testid="plane-z" value={planeZ} onChange={(e) => setPlaneZ(e.target.value)} />
            </label>
          )}
        </div>
      )}

      {problems.length > 0 && (
        <ul className="verification-result wrong" data-testid="problems">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}

      <div className="governance-block">
        <button type="button" data-testid="plan" disabled={!canPlan} onClick={() => void plan()}>
          {state.phase === "planning" ? "Planning…" : "Plan this feature"}
        </button>
      </div>

      {state.phase === "planned" && (
        <div className="governance-block" data-testid="approval">
          <h3 className="governance-block-title">Approve to build</h3>
          {/* The kernel's own summary — the renderer does not compose this. */}
          <p data-testid="plan-summary">{state.summary}</p>
          {state.provenance && <p className="governance-note">{state.provenance}</p>}
          <button type="button" data-testid="approve" onClick={() => void approve(state.planJson)}>
            Approve and build
          </button>
        </div>
      )}

      {state.phase === "building" && <p data-testid="building">Building in the kernel…</p>}

      {state.phase === "built" && (
        <p className="verification-result right" data-testid="built">
          Built. Measured volume {state.volumeMm3} mm³
          {state.watertight ? ", watertight." : ", NOT watertight — inspect before use."}
        </p>
      )}
      {state.phase === "failed" && (
        <p className="verification-result wrong" role="alert" data-testid="failure">
          {state.message}
        </p>
      )}
    </section>
  );
}
