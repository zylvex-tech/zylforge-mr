import { useState, useEffect } from "react";
import {
  circleProfile,
  edgesAtZ,
  rectangleProfile,
  validateModellingOperation,
  type BooleanKind,
  type EdgeSetValue,
  type ModellingOperation,
} from "../../domain/modelling";

// Modelling panel — authors the parametric operations the kernel implements.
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
  { id: "loft_active", label: "Loft", hint: "Blend between two or more cross-section profiles." },
  { id: "sweep_active", label: "Sweep", hint: "Sweep a profile along a spine path." },
  { id: "revolve_active", label: "Revolve", hint: "Revolv a profile around an axis." },
  // Tier 1 modelling operations
  { id: "hole_active", label: "Hole", hint: "Drill a cylindrical hole in the active body." },
  { id: "shell_active", label: "Shell", hint: "Hollow out the active body leaving walls." },
  { id: "rect_pattern_active", label: "Rect Pattern", hint: "Clone the body in a rectangular grid." },
  { id: "circ_pattern_active", label: "Circ Pattern", hint: "Clone the body in a circular pattern." },
  { id: "mirror_active", label: "Mirror", hint: "Mirror the body across a plane." },
  { id: "create_work_plane", label: "Work Plane", hint: "Create a reference work plane (no geometry)." },
  { id: "create_work_axis", label: "Work Axis", hint: "Create a reference work axis (no geometry)." },
  // Tier 2 modelling operations
  { id: "create_sphere", label: "Sphere", hint: "Create a sphere centred at the origin." },
  { id: "create_cone", label: "Cone", hint: "Create a cone along the Z axis." },
  { id: "create_torus", label: "Torus", hint: "Create a torus (ring) centred at the origin." },
  { id: "scale_active", label: "Scale", hint: "Scale the active body uniformly." },
  { id: "rotate_active", label: "Rotate", hint: "Rotate the active body around an axis." },
  { id: "offset_active", label: "Offset", hint: "Offset all faces (grow or shrink)." },
  { id: "sew_active", label: "Sew", hint: "Heal topology gaps in the active body." },
  { id: "clean_active", label: "Clean", hint: "Remove degenerate topology." },
  { id: "draft_angle", label: "Draft", hint: "Taper faces for mold requirements." },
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

  // Capability graph: fetch which operations the current model supports.
  const [availableOps, setAvailableOps] = useState<Set<string> | null>(null);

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

  // Loft
  const [loftSections, setLoftSections] = useState("2");
  const [loftRuled, setLoftRuled] = useState(false);

  // Sweep
  const [sweepSpine, setSweepSpine] = useState("0,0,0;100,0,0");

  // Revolve
  const [revolveAngle, setRevolveAngle] = useState("6.2832"); // 2π = full revolution

  // Hole
  const [holeRadius, setHoleRadius] = useState("5");
  const [holeDepth, setHoleDepth] = useState("20");
  const [holePosX, setHolePosX] = useState("0");
  const [holePosY, setHolePosY] = useState("0");
  const [holePosZ, setHolePosZ] = useState("0");
  const [holeDirX, setHoleDirX] = useState("0");
  const [holeDirY, setHoleDirY] = useState("0");
  const [holeDirZ, setHoleDirZ] = useState("1");

  // Shell
  const [shellThickness, setShellThickness] = useState("2");
  const [shellOpenFaces, setShellOpenFaces] = useState("");

  // Rectangular Pattern
  const [rectDir1X, setRectDir1X] = useState("1");
  const [rectDir1Y, setRectDir1Y] = useState("0");
  const [rectDir1Z, setRectDir1Z] = useState("0");
  const [rectCount1, setRectCount1] = useState("3");
  const [rectSpacing1, setRectSpacing1] = useState("20");
  const [rectDir2X, setRectDir2X] = useState("0");
  const [rectDir2Y, setRectDir2Y] = useState("1");
  const [rectDir2Z, setRectDir2Z] = useState("0");
  const [rectCount2, setRectCount2] = useState("3");
  const [rectSpacing2, setRectSpacing2] = useState("20");

  // Circular Pattern
  const [circAxisOriginX, setCircAxisOriginX] = useState("0");
  const [circAxisOriginY, setCircAxisOriginY] = useState("0");
  const [circAxisOriginZ, setCircAxisOriginZ] = useState("0");
  const [circAxisDirX, setCircAxisDirX] = useState("0");
  const [circAxisDirY, setCircAxisDirY] = useState("0");
  const [circAxisDirZ, setCircAxisDirZ] = useState("1");
  const [circCount, setCircCount] = useState("6");
  const [circAngle, setCircAngle] = useState("6.2832");

  // Mirror
  const [mirrorOriginX, setMirrorOriginX] = useState("0");
  const [mirrorOriginY, setMirrorOriginY] = useState("0");
  const [mirrorOriginZ, setMirrorOriginZ] = useState("0");
  const [mirrorNormalX, setMirrorNormalX] = useState("1");
  const [mirrorNormalY, setMirrorNormalY] = useState("0");
  const [mirrorNormalZ, setMirrorNormalZ] = useState("0");

  // Work Plane
  const [wpOriginX, setWpOriginX] = useState("0");
  const [wpOriginY, setWpOriginY] = useState("0");
  const [wpOriginZ, setWpOriginZ] = useState("0");
  const [wpNormalX, setWpNormalX] = useState("0");
  const [wpNormalY, setWpNormalY] = useState("0");
  const [wpNormalZ, setWpNormalZ] = useState("1");

  // Work Axis
  const [waOriginX, setWaOriginX] = useState("0");
  const [waOriginY, setWaOriginY] = useState("0");
  const [waOriginZ, setWaOriginZ] = useState("0");
  const [waDirX, setWaDirX] = useState("0");
  const [waDirY, setWaDirY] = useState("0");
  const [waDirZ, setWaDirZ] = useState("1");

  // Fetch available operations from the capability graph whenever the model changes.
  useEffect(() => {
    let cancelled = false;
    try {
      const result = invoke<string>("model_available_operations");
      if (result && typeof (result as Promise<string>).then === "function") {
        (result as Promise<string>)
          .then((raw) => {
            if (cancelled) return;
            const names: string[] = JSON.parse(raw);
            // Map kernel names to the OPERATION ids used in this panel.
            const nameToId: Record<string, string> = {
              Extrude: "extrude_profile",
              Boolean: "boolean_active",
              Fillet: "fillet_active",
              Chamfer: "chamfer_active",
              Loft: "loft_active",
              Sweep: "sweep_active",
              Revolve: "revolve_active",
              // Tier 1 modelling operations
              Hole: "hole_active",
              Shell: "shell_active",
              "Rect Pattern": "rect_pattern_active",
              "Circ Pattern": "circ_pattern_active",
              Mirror: "mirror_active",
              "Work Plane": "create_work_plane",
              "Work Axis": "create_work_axis",
            };
            const ids = new Set(names.map((n) => nameToId[n]).filter(Boolean));
            setAvailableOps(ids);
          })
          .catch(() => {
            // If the IPC fails (e.g. preview mode), show all operations.
            if (!cancelled) setAvailableOps(null);
          });
      }
    } catch {
      // If the IPC is not available (e.g. test mock), show all operations.
      if (!cancelled) setAvailableOps(null);
    }
    return () => { cancelled = true; };
  }, [invoke]);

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
      case "loft_active": {
        const sectionCount = Math.max(2, Math.floor(num(loftSections)));
        const sections = Array.from({ length: sectionCount }, () => circleProfile(10));
        return { op: "loft_active", sections, ruled: loftRuled };
      }
      case "sweep_active": {
        const spinePoints = sweepSpine
          .split(";")
          .map((p) => p.split(",").map(Number) as [number, number, number]);
        return {
          op: "sweep_active",
          profile: circleProfile(5),
          spine_points_mm: spinePoints,
        };
      }
      case "revolve_active":
        return {
          op: "revolve_active",
          profile: circleProfile(10),
          axis_origin: [0, 0, 0],
          axis_direction: [0, 0, 1],
          angle_rad: num(revolveAngle),
        };
      // Tier 1 modelling operations
      case "hole_active":
        return {
          op: "hole_active",
          position: [num(holePosX), num(holePosY), num(holePosZ)],
          direction: [num(holeDirX), num(holeDirY), num(holeDirZ)],
          radius_mm: num(holeRadius),
          depth_mm: num(holeDepth),
        };
      case "shell_active":
        return {
          op: "shell_active",
          thickness_mm: num(shellThickness),
          open_face_ids: shellOpenFaces ? shellOpenFaces.split(",").map((s) => Number.parseInt(s.trim(), 10)).filter((n) => !Number.isNaN(n)) : [],
        };
      case "rect_pattern_active":
        return {
          op: "rect_pattern_active",
          direction_1: [num(rectDir1X), num(rectDir1Y), num(rectDir1Z)],
          count_1: Math.floor(num(rectCount1)),
          spacing_1_mm: num(rectSpacing1),
          direction_2: [num(rectDir2X), num(rectDir2Y), num(rectDir2Z)],
          count_2: Math.floor(num(rectCount2)),
          spacing_2_mm: num(rectSpacing2),
        };
      case "circ_pattern_active":
        return {
          op: "circ_pattern_active",
          axis_origin: [num(circAxisOriginX), num(circAxisOriginY), num(circAxisOriginZ)],
          axis_direction: [num(circAxisDirX), num(circAxisDirY), num(circAxisDirZ)],
          count: Math.floor(num(circCount)),
          angle_rad: num(circAngle),
        };
      case "mirror_active":
        return {
          op: "mirror_active",
          plane_origin: [num(mirrorOriginX), num(mirrorOriginY), num(mirrorOriginZ)],
          plane_normal: [num(mirrorNormalX), num(mirrorNormalY), num(mirrorNormalZ)],
        };
      case "create_work_plane":
        return {
          op: "create_work_plane",
          origin: [num(wpOriginX), num(wpOriginY), num(wpOriginZ)],
          normal: [num(wpNormalX), num(wpNormalY), num(wpNormalZ)],
        };
      case "create_work_axis":
        return {
          op: "create_work_axis",
          origin: [num(waOriginX), num(waOriginY), num(waOriginZ)],
          direction: [num(waDirX), num(waDirY), num(waDirZ)],
        };
      // Tier 2 — primitives
      case "create_sphere":
        return { op: "create_sphere", r_mm: num(depth) || 10 };
      case "create_cone":
        return { op: "create_cone", r1_mm: num(width) || 10, r2_mm: num(height) || 5, h_mm: num(depth) || 20 };
      case "create_torus":
        return { op: "create_torus", r_major_mm: num(width) || 20, r_minor_mm: num(height) || 5 };
      // Tier 2 — body-dependent
      case "scale_active":
        return { op: "scale_active", factor: num(depth) || 2 };
      case "rotate_active":
        return {
          op: "rotate_active",
          axis_origin: [0, 0, 0],
          axis_direction: [0, 0, 1],
          angle_rad: num(revolveAngle) || 1.5708,
        };
      case "offset_active":
        return { op: "offset_active", offset_mm: num(blendSize) || 1 };
      case "sew_active":
        return { op: "sew_active", tolerance_mm: num(blendSize) || 0.01 };
      case "clean_active":
        return { op: "clean_active" };
      case "draft_angle":
        return {
          op: "draft_angle",
          face_ids: [],
          angle_rad: num(revolveAngle) || 0.2618,
          pull_direction: [0, 0, -1],
        };
      default:
        return { op: "create_sphere", r_mm: 10 };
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

      // Snapshot current state for undo (Gate 5)
      const opName = (operation as Record<string, unknown>)?.op ?? "unknown";
      try {
        await invoke<string>("undo_snapshot", { description: String(opName) });
      } catch {
        // Non-fatal: if undo snapshot fails, proceed with the operation anyway
      }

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
          {OPERATIONS.filter((op) => availableOps === null || availableOps.has(op.id)).map((op) => (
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

      {kind === "loft_active" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Loft</h3>
          <label>
            Number of sections
            <input
              data-testid="loft-sections"
              value={loftSections}
              onChange={(e) => setLoftSections(e.target.value)}
            />
          </label>
          <label className="modelling-check">
            <input
              type="checkbox"
              data-testid="loft-ruled"
              checked={loftRuled}
              onChange={(e) => setLoftRuled(e.target.checked)}
            />
            Ruled (linear interpolation between sections)
          </label>
          <p className="governance-note">
            A loft blends between cross-section profiles. Use circle-to-square transitions
            for organic shapes.
          </p>
        </div>
      )}

      {kind === "sweep_active" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Sweep</h3>
          <label>
            Spine path (semicolon-separated points, comma-separated coords)
            <input
              data-testid="sweep-spine"
              value={sweepSpine}
              onChange={(e) => setSweepSpine(e.target.value)}
            />
          </label>
          <p className="governance-note">
            A sweep pushes a profile along a spine path. Points are in x,y,z format separated by semicolons.
          </p>
        </div>
      )}

      {kind === "revolve_active" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Revolve</h3>
          <label>
            Angle (radians)
            <input
              data-testid="revolve-angle"
              value={revolveAngle}
              onChange={(e) => setRevolveAngle(e.target.value)}
            />
          </label>
          <p className="governance-note">
            A full revolution is 2π ≈ 6.2832 radians. The axis is fixed at the Z-axis through the origin.
          </p>
        </div>
      )}

      {kind === "hole_active" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Hole</h3>
          <label>
            Position (mm)
            <div className="coord-row">
              <input data-testid="hole-pos-x" value={holePosX} onChange={(e) => setHolePosX(e.target.value)} placeholder="X" />
              <input data-testid="hole-pos-y" value={holePosY} onChange={(e) => setHolePosY(e.target.value)} placeholder="Y" />
              <input data-testid="hole-pos-z" value={holePosZ} onChange={(e) => setHolePosZ(e.target.value)} placeholder="Z" />
            </div>
          </label>
          <label>
            Direction
            <div className="coord-row">
              <input data-testid="hole-dir-x" value={holeDirX} onChange={(e) => setHoleDirX(e.target.value)} placeholder="dx" />
              <input data-testid="hole-dir-y" value={holeDirY} onChange={(e) => setHoleDirY(e.target.value)} placeholder="dy" />
              <input data-testid="hole-dir-z" value={holeDirZ} onChange={(e) => setHoleDirZ(e.target.value)} placeholder="dz" />
            </div>
          </label>
          <label>
            Radius (mm)
            <input data-testid="hole-radius" value={holeRadius} onChange={(e) => setHoleRadius(e.target.value)} />
          </label>
          <label>
            Depth (mm)
            <input data-testid="hole-depth" value={holeDepth} onChange={(e) => setHoleDepth(e.target.value)} />
          </label>
          <p className="governance-note">
            Drill a cylindrical hole at the specified position. The body must already exist.
          </p>
        </div>
      )}

      {kind === "shell_active" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Shell</h3>
          <label>
            Wall thickness (mm)
            <input data-testid="shell-thickness" value={shellThickness} onChange={(e) => setShellThickness(e.target.value)} />
          </label>
          <label>
            Open face IDs (comma-separated)
            <input
              data-testid="shell-open-faces"
              value={shellOpenFaces}
              placeholder="e.g. 1,3"
              onChange={(e) => setShellOpenFaces(e.target.value)}
            />
          </label>
          <p className="governance-note">
            Hollow out the body leaving walls of the specified thickness. Open face IDs are the faces to leave open (removed).
          </p>
        </div>
      )}

      {kind === "rect_pattern_active" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Rectangular Pattern</h3>
          <label>
            Direction 1
            <div className="coord-row">
              <input data-testid="rect-dir1-x" value={rectDir1X} onChange={(e) => setRectDir1X(e.target.value)} placeholder="dx" />
              <input data-testid="rect-dir1-y" value={rectDir1Y} onChange={(e) => setRectDir1Y(e.target.value)} placeholder="dy" />
              <input data-testid="rect-dir1-z" value={rectDir1Z} onChange={(e) => setRectDir1Z(e.target.value)} placeholder="dz" />
            </div>
          </label>
          <label>
            Count 1
            <input data-testid="rect-count1" value={rectCount1} onChange={(e) => setRectCount1(e.target.value)} />
          </label>
          <label>
            Spacing 1 (mm)
            <input data-testid="rect-spacing1" value={rectSpacing1} onChange={(e) => setRectSpacing1(e.target.value)} />
          </label>
          <label>
            Direction 2
            <div className="coord-row">
              <input data-testid="rect-dir2-x" value={rectDir2X} onChange={(e) => setRectDir2X(e.target.value)} placeholder="dx" />
              <input data-testid="rect-dir2-y" value={rectDir2Y} onChange={(e) => setRectDir2Y(e.target.value)} placeholder="dy" />
              <input data-testid="rect-dir2-z" value={rectDir2Z} onChange={(e) => setRectDir2Z(e.target.value)} placeholder="dz" />
            </div>
          </label>
          <label>
            Count 2
            <input data-testid="rect-count2" value={rectCount2} onChange={(e) => setRectCount2(e.target.value)} />
          </label>
          <label>
            Spacing 2 (mm)
            <input data-testid="rect-spacing2" value={rectSpacing2} onChange={(e) => setRectSpacing2(e.target.value)} />
          </label>
          <p className="governance-note">
            Clone the active body in a rectangular grid. The body must already exist.
          </p>
        </div>
      )}

      {kind === "circ_pattern_active" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Circular Pattern</h3>
          <label>
            Axis Origin
            <div className="coord-row">
              <input data-testid="circ-origin-x" value={circAxisOriginX} onChange={(e) => setCircAxisOriginX(e.target.value)} placeholder="X" />
              <input data-testid="circ-origin-y" value={circAxisOriginY} onChange={(e) => setCircAxisOriginY(e.target.value)} placeholder="Y" />
              <input data-testid="circ-origin-z" value={circAxisOriginZ} onChange={(e) => setCircAxisOriginZ(e.target.value)} placeholder="Z" />
            </div>
          </label>
          <label>
            Axis Direction
            <div className="coord-row">
              <input data-testid="circ-dir-x" value={circAxisDirX} onChange={(e) => setCircAxisDirX(e.target.value)} placeholder="dx" />
              <input data-testid="circ-dir-y" value={circAxisDirY} onChange={(e) => setCircAxisDirY(e.target.value)} placeholder="dy" />
              <input data-testid="circ-dir-z" value={circAxisDirZ} onChange={(e) => setCircAxisDirZ(e.target.value)} placeholder="dz" />
            </div>
          </label>
          <label>
            Count
            <input data-testid="circ-count" value={circCount} onChange={(e) => setCircCount(e.target.value)} />
          </label>
          <label>
            Total angle (radians)
            <input data-testid="circ-angle" value={circAngle} onChange={(e) => setCircAngle(e.target.value)} />
          </label>
          <p className="governance-note">
            Clone the active body in a circular pattern around the axis. The body must already exist.
          </p>
        </div>
      )}

      {kind === "mirror_active" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Mirror</h3>
          <label>
            Plane Origin
            <div className="coord-row">
              <input data-testid="mirror-origin-x" value={mirrorOriginX} onChange={(e) => setMirrorOriginX(e.target.value)} placeholder="X" />
              <input data-testid="mirror-origin-y" value={mirrorOriginY} onChange={(e) => setMirrorOriginY(e.target.value)} placeholder="Y" />
              <input data-testid="mirror-origin-z" value={mirrorOriginZ} onChange={(e) => setMirrorOriginZ(e.target.value)} placeholder="Z" />
            </div>
          </label>
          <label>
            Plane Normal
            <div className="coord-row">
              <input data-testid="mirror-normal-x" value={mirrorNormalX} onChange={(e) => setMirrorNormalX(e.target.value)} placeholder="nx" />
              <input data-testid="mirror-normal-y" value={mirrorNormalY} onChange={(e) => setMirrorNormalY(e.target.value)} placeholder="ny" />
              <input data-testid="mirror-normal-z" value={mirrorNormalZ} onChange={(e) => setMirrorNormalZ(e.target.value)} placeholder="nz" />
            </div>
          </label>
          <p className="governance-note">
            Mirror the active body across a plane. The body must already exist.
          </p>
        </div>
      )}

      {kind === "create_work_plane" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Work Plane</h3>
          <label>
            Origin
            <div className="coord-row">
              <input data-testid="wp-origin-x" value={wpOriginX} onChange={(e) => setWpOriginX(e.target.value)} placeholder="X" />
              <input data-testid="wp-origin-y" value={wpOriginY} onChange={(e) => setWpOriginY(e.target.value)} placeholder="Y" />
              <input data-testid="wp-origin-z" value={wpOriginZ} onChange={(e) => setWpOriginZ(e.target.value)} placeholder="Z" />
            </div>
          </label>
          <label>
            Normal
            <div className="coord-row">
              <input data-testid="wp-normal-x" value={wpNormalX} onChange={(e) => setWpNormalX(e.target.value)} placeholder="nx" />
              <input data-testid="wp-normal-y" value={wpNormalY} onChange={(e) => setWpNormalY(e.target.value)} placeholder="ny" />
              <input data-testid="wp-normal-z" value={wpNormalZ} onChange={(e) => setWpNormalZ(e.target.value)} placeholder="nz" />
            </div>
          </label>
          <p className="governance-note">
            Create a reference work plane (no geometry produced). Used as a construction reference.
          </p>
        </div>
      )}

      {kind === "create_work_axis" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Work Axis</h3>
          <label>
            Origin
            <div className="coord-row">
              <input data-testid="wa-origin-x" value={waOriginX} onChange={(e) => setWaOriginX(e.target.value)} placeholder="X" />
              <input data-testid="wa-origin-y" value={waOriginY} onChange={(e) => setWaOriginY(e.target.value)} placeholder="Y" />
              <input data-testid="wa-origin-z" value={waOriginZ} onChange={(e) => setWaOriginZ(e.target.value)} placeholder="Z" />
            </div>
          </label>
          <label>
            Direction
            <div className="coord-row">
              <input data-testid="wa-dir-x" value={waDirX} onChange={(e) => setWaDirX(e.target.value)} placeholder="dx" />
              <input data-testid="wa-dir-y" value={waDirY} onChange={(e) => setWaDirY(e.target.value)} placeholder="dy" />
              <input data-testid="wa-dir-z" value={waDirZ} onChange={(e) => setWaDirZ(e.target.value)} placeholder="dz" />
            </div>
          </label>
          <p className="governance-note">
            Create a reference work axis (no geometry produced). Used as a construction reference.
          </p>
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
