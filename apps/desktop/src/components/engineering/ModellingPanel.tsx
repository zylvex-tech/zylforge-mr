import { useState, useEffect, useMemo } from "react";
import { DATUM_PLANES, isDatumPlaneId } from "../../domain/datums";
import { useSketch } from "../../contexts/SketchContext";
import { deriveFaceFrame } from "../../domain/facePlane";
import { useViewportStore } from "../../store/useViewportStore";
import type { ShapeResult } from "./geometry-contract";
import ForgeLoader from "./ForgeLoader";
import OpIcon from "./OpIcon";
import AirfoilWorkbench from "./AirfoilWorkbench";
import {
  notifyEngineeringStateChanged,
  useProjectStatusStore,
} from "../../domain/projectStatus";
import {
  availableOpSet,
  circleProfile,
  edgesAtZ,
  rectangleProfile,
  sketchToProfile,
  validateModellingOperation,
  type BooleanKind,
  type EdgeSetValue,
  type ModellingOperation,
  type Point3,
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
  /**
   * CAD-013: reference geometry was approved and RECORDED, and nothing was
   * executed — a work plane or axis produces no body by design, so this phase
   * deliberately reports no volume. Reporting one would be inventing a
   * measurement the kernel never took.
   */
  | { phase: "reference"; opName: string }
  | { phase: "failed"; message: string };

export const OPERATIONS: { id: OperationKind; label: string; hint: string }[] = [  { id: "create_box", label: "Box", hint: "Axis-aligned box from the origin (dx, dy, dz mm)." },
  { id: "create_cylinder", label: "Cylinder", hint: "Cylinder on the Z axis (radius x height mm)." },
  { id: "extrude_profile", label: "Extrude", hint: "Push a closed profile along a direction." },
  { id: "boolean_active", label: "Boolean", hint: "Cut, join, or intersect with another body." },
  { id: "cut_extrude", label: "Cut Extrude", hint: "Extrude a profile and subtract it from one named body." },
  { id: "fillet_active", label: "Fillet", hint: "Round selected edges." },
  { id: "chamfer_active", label: "Chamfer", hint: "Bevel selected edges." },
  { id: "loft_active", label: "Loft", hint: "Blend between two or more cross-section profiles." },
  { id: "sweep_active", label: "Sweep", hint: "Sweep a profile along a spine path." },
  { id: "sweep_spline", label: "Sweep Spline", hint: "Sweep a profile along a smooth B-spline curve through the spine points." },
  { id: "offset_face", label: "Offset Face", hint: "Push/pull every planar face on a named plane along its outward normal." },
  { id: "bspline_solid", label: "Spline Tube", hint: "Watertight B-spline tube through a u-by-v grid of points." },
  { id: "revolve_active", label: "Revolve", hint: "Revolve a profile around an axis." },
  { id: "revolve_cut", label: "Revolve Cut", hint: "Revolve a profile and subtract it from one named body." },
  // Wave D2 / Vertical B
  { id: "create_wedge", label: "Wedge", hint: "Create a right-triangle wedge primitive (legs dx/dy, extruded dz)." },
  { id: "create_naca_airfoil", label: "Airfoil", hint: "NACA 4-digit airfoil section extruded into a wing segment (thickness, camber, chord, span)." },
  { id: "create_naca5_digit_airfoil", label: "Airfoil 5", hint: "NACA five-digit standard-camber section with a published camber station." },
  { id: "create_wing", label: "Wing", hint: "Two-station wing: root and tip sections lofted along the span." },
  { id: "extrude_imported_airfoil", label: "Import .dat", hint: "Parse a Selig/Lednicer airfoil file and extrude its section." },
  { id: "sweep_cut", label: "Sweep Cut", hint: "Sweep a profile along a spine and subtract it from one named body." },
  { id: "loft_cut", label: "Loft Cut", hint: "Loft between cross-sections and subtract it from one named body." },
  // Wave D2 / Vertical C
  { id: "rib_active", label: "Rib", hint: "Extrude a thin profile and union it with the target body (reinforcement)." },
  { id: "web_active", label: "Web", hint: "Add a network of thin ribs to the target body." },
  { id: "helical_thread", label: "Thread", hint: "Add a helical thread ridge representation to a cylindrical body." },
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
  // Wave D2 / Vertical E
  { id: "split_body", label: "Split Body", hint: "Split one named body into two pieces with a plane (D2-E)." },
  { id: "path_pattern_active", label: "Path Pattern", hint: "Pattern one named body along a 3D path (D2-F, translated copies unioned)." },
];

/**
 * Labelled rail groups (Master Prompt C, Step 6): the 38 operations presented
 * in SolidWorks-class groups instead of one flat strip. `operationGroups` has
 * a drift test in Step3Indicators.test.tsx asserting every OPERATIONS id
 * appears in exactly one group and no group names an unknown op.
 */
export const OPERATION_GROUPS: Array<{ group: string; ops: OperationKind[] }> = [
  {
    group: "Create",
    ops: ["create_box", "create_cylinder", "create_sphere", "create_cone", "create_torus", "create_wedge"],
  },
  {
    group: "Sketch-driven",
    ops: [
      "extrude_profile",
      "cut_extrude",
      "revolve_active",
      "revolve_cut",
      "sweep_active",
      "sweep_spline",
      "sweep_cut",
      "loft_active",
      "loft_cut",
      "bspline_solid",
    ],
  },
  {
    group: "Modify",
    ops: [
      "boolean_active",
      "fillet_active",
      "chamfer_active",
      "offset_face",
      "offset_active",
      "scale_active",
      "rotate_active",
      "shell_active",
      "draft_angle",
    ],
  },
  {
    group: "Feature",
    ops: ["hole_active", "helical_thread", "rib_active", "web_active", "split_body", "sew_active", "clean_active"],
  },
  {
    group: "Pattern",
    ops: ["rect_pattern_active", "circ_pattern_active", "path_pattern_active", "mirror_active"],
  },
  {
    group: "Reference",
    ops: ["create_work_plane", "create_work_axis"],
  },
  {
    group: "Aerospace",
    ops: ["create_naca_airfoil", "create_naca5_digit_airfoil", "create_wing", "extrude_imported_airfoil"],
  },
];

/** Read the kernel's plan JSON defensively; a malformed plan is never approved.
 *
 *  STAGE A: a freshly planned proposal carries NO approval token — planning must
 *  not authorize anything. The token appears only on the plan returned by the
 *  native `approve_operation_plan` command, which the approve handler checks
 *  separately before execution. */
function readPlan(raw: string): { summary: string; provenance: string } {
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object") throw new Error("the kernel returned no plan");
  const plan = parsed as Record<string, unknown>;
  if (typeof plan.plan_id !== "string" || plan.plan_id.trim() === "") {
    throw new Error("the plan carries no identity to approve");
  }
  if (typeof plan.summary !== "string" || plan.summary.trim() === "") {
    throw new Error("the plan carries no summary to approve");
  }
  if (!plan.operation || typeof plan.operation !== "object") {
    throw new Error("the plan carries no operation to approve");
  }
  // A token, if one is present (e.g. an already-approved plan re-rendered),
  // must belong to THIS plan — a mismatched token is never accepted.
  const token = plan.approval_token as Record<string, unknown> | null | undefined;
  if (token != null && token.plan_id !== plan.plan_id) {
    throw new Error("the plan's approval token belongs to a different plan");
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

/** Millimetres for a read-only derivation readout — no phantom precision. */
function fmtMm(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}

/** One persisted work plane, as the panel needs it to offer a choice. */
type WorkPlaneEntry = {
  id: string;
  origin: Point3;
  /** Unit normal — normalised here because an offset is measured along it. */
  normal: Point3;
};

function normalizeVector(v: Point3): Point3 {
  const length = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  if (!Number.isFinite(length) || length < 1e-12) return [0, 0, 1];
  return [v[0] / length, v[1] / length, v[2] / length];
}

/**
 * Read the work planes out of the kernel's own v3 document.
 *
 * The renderer never invents a plane: the origin and normal offered here are
 * the PERSISTED roles, which is exactly what the kernel re-derives from on
 * regeneration — so an offset computed from them matches what the kernel will
 * verify rather than merely agreeing by chance.
 */
function parseWorkPlanes(raw: string): WorkPlaneEntry[] {
  const parsed: unknown = JSON.parse(raw);
  const doc = (parsed ?? {}) as { features?: unknown };
  if (!Array.isArray(doc.features)) return [];

  const literal = (parameters: Record<string, unknown>, name: string): number | undefined => {
    const binding = parameters[name] as { type?: unknown; number?: unknown } | undefined;
    if (!binding || binding.type !== "literal" || typeof binding.number !== "number") {
      return undefined;
    }
    return binding.number;
  };

  const planes: WorkPlaneEntry[] = [];
  for (const candidate of doc.features) {
    const feature = (candidate ?? {}) as Record<string, unknown>;
    const kind = (feature.kind ?? {}) as { kind?: unknown };
    if (kind.kind !== "work_plane" || typeof feature.id !== "string") continue;
    const parameters = (feature.parameters ?? {}) as Record<string, unknown>;
    planes.push({
      id: feature.id,
      origin: [
        literal(parameters, "origin_x") ?? 0,
        literal(parameters, "origin_y") ?? 0,
        literal(parameters, "origin_z") ?? 0,
      ],
      normal: normalizeVector([
        literal(parameters, "normal_x") ?? 0,
        literal(parameters, "normal_y") ?? 0,
        literal(parameters, "normal_z") ?? 1,
      ]),
    });
  }
  return planes;
}

export type ThreadPreviewParams = { radiusMm: number; pitchMm: number; heightMm: number };

export default function ModellingPanel({ invoke, viewportShape, onThreadPreview }: { invoke: InvokeFn; viewportShape?: ShapeResult | null; onThreadPreview?: (params: ThreadPreviewParams | null) => void }) {
  const [kind, setKind] = useState<OperationKind>("extrude_profile");
  const [state, setState] = useState<PlanState>({ phase: "authoring" });

  // Capability graph: fetch which operations the current model supports.
  const [availableOps, setAvailableOps] = useState<Set<OperationKind> | null>(null);
  // Bumped after every successful build: availability changes the moment
  // geometry enters the model, so the capability fetch re-runs on this epoch
  // (a fetch keyed on [invoke] alone goes stale after the first build).
  const [capabilityEpoch, setCapabilityEpoch] = useState(0);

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
  const [profileShape, setProfileShape] = useState<"rectangle" | "circle" | "sketch">("rectangle");
  const [width, setWidth] = useState("100");
  const [height, setHeight] = useState("60");
  const [radius, setRadius] = useState("10");
  const [depth, setDepth] = useState("10");

  const { currentSketch, setCurrentSketch } = useSketch();
  // Sketch → profile conversion runs during render (validation below is
  // render-time), so it must report problems rather than throw. Non-sketch
  // profile shapes have no conversion and therefore no sketch problems.
  const sketchConversion = profileShape === "sketch" ? sketchToProfile(currentSketch) : null;
  const sketchProblems = sketchConversion && !sketchConversion.ok ? sketchConversion.problems : [];

  // Boolean
  const [booleanKind, setBooleanKind] = useState<BooleanKind>("subtract");
  const [toolFeature, setToolFeature] = useState("");
  const [cutTargetFeature, setCutTargetFeature] = useState("");
  const [revolveCutTarget, setRevolveCutTarget] = useState("");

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

  // Wave D2 / Vertical B
  const [wedgeDx, setWedgeDx] = useState("80");
  const [wedgeDy, setWedgeDy] = useState("40");
  const [wedgeDz, setWedgeDz] = useState("30");
  // Aerospace (AERO-004): NACA four-digit wing section.
  const [airfoilThickness, setAirfoilThickness] = useState("12");
  const [airfoilCamber, setAirfoilCamber] = useState("0");
  const [airfoilCamberPos, setAirfoilCamberPos] = useState("40");
  const [airfoilChord, setAirfoilChord] = useState("150");
  const [airfoilSpan, setAirfoilSpan] = useState("600");
  const [airfoilPoints, setAirfoilPoints] = useState("60");
  const [aero5Lift, setAero5Lift] = useState("0.3");
  const [aero5CamberPos, setAero5CamberPos] = useState("15");
  const [aero5Thickness, setAero5Thickness] = useState("12");
  const [aero5Chord, setAero5Chord] = useState("150");
  const [aero5Span, setAero5Span] = useState("600");
  const [aero5Points, setAero5Points] = useState("60");
  const [wingRootThickness, setWingRootThickness] = useState("12");
  const [wingRootCamber, setWingRootCamber] = useState("2");
  const [wingRootCamberPos, setWingRootCamberPos] = useState("40");
  const [wingRootChord, setWingRootChord] = useState("300");
  const [wingTipThickness, setWingTipThickness] = useState("9");
  const [wingTipCamber, setWingTipCamber] = useState("0");
  const [wingTipCamberPos, setWingTipCamberPos] = useState("40");
  const [wingTipChord, setWingTipChord] = useState("180");
  const [wingSpan, setWingSpan] = useState("900");
  const [wingPoints, setWingPoints] = useState("60");
  const [wingRuled, setWingRuled] = useState(true);
  const [importedAirfoilPoints, setImportedAirfoilPoints] = useState<Point3[]>([]);
  const [importedAirfoilSpan, setImportedAirfoilSpan] = useState("600");
  const [datText, setDatText] = useState("");
  const [datChord, setDatChord] = useState("150");
  const [datStatus, setDatStatus] = useState<string | null>(null);
  const [datError, setDatError] = useState<string | null>(null);
  const [sweepCutTarget, setSweepCutTarget] = useState("");
  const [sweepCutSpine, setSweepCutSpine] = useState("20,5,10;20,5,30;60,5,30");
  const [sweepCutRadius, setSweepCutRadius] = useState("4");
  const [loftCutTarget, setLoftCutTarget] = useState("");
  const [loftCutR1, setLoftCutR1] = useState("6");
  const [loftCutR2, setLoftCutR2] = useState("3");
  const [loftCutRuled, setLoftCutRuled] = useState(true);
  const [ribTarget, setRibTarget] = useState("");
  const [ribThickness, setRibThickness] = useState("5");
  const [ribDirection, setRibDirection] = useState("0,0,1");
  const [threadTarget, setThreadTarget] = useState("");
  const [threadRadius, setThreadRadius] = useState("12");
  const [threadPitch, setThreadPitch] = useState("2");
  const [threadHeight, setThreadHeight] = useState("20");
  const [threadRidge, setThreadRidge] = useState("0.6");
  const [offPlanePoint, setOffPlanePoint] = useState("0, 0, 20");
  const [offNormal, setOffNormal] = useState("0, 0, 1");
  const [offDistance, setOffDistance] = useState("5");
  const [tubeU, setTubeU] = useState("4");
  const [tubeV, setTubeV] = useState("12");
  const [tubePeriodic, setTubePeriodic] = useState(true);
  const [tubeGrid, setTubeGrid] = useState("");

  // Wave I-2: while the Thread tool is configured, report its parameters so the
  // workbench can draw the kernel-exact helix preview over the viewport. The
  // preview shows only COMPLETELY parsed positive values — never a guess.
  useEffect(() => {
    if (kind !== "helical_thread" || !onThreadPreview) return;
    const r = Number.parseFloat(threadRadius);
    const p = Number.parseFloat(threadPitch);
    const h = Number.parseFloat(threadHeight);
    if (Number.isFinite(r) && r > 0 && Number.isFinite(p) && p > 0 && Number.isFinite(h) && h > 0) {
      onThreadPreview({ radiusMm: r, pitchMm: p, heightMm: h });
    } else {
      onThreadPreview(null);
    }
    return () => onThreadPreview(null);
  }, [kind, threadRadius, threadPitch, threadHeight, onThreadPreview]);
  const [webTarget, setWebTarget] = useState("");
  const [webCount, setWebCount] = useState("2");
  const [webThickness, setWebThickness] = useState("5");
  const [webDirection, setWebDirection] = useState("0,0,1");

  // Hole
  const [holeRadius, setHoleRadius] = useState("5");
  const [holeDepth, setHoleDepth] = useState("20");
  const [holeThroughAll, setHoleThroughAll] = useState(false);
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
  // CAD-013: when set, the mirror resolves its plane from this work plane.
  const [mirrorPlane, setMirrorPlane] = useState("");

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

  // Split Body (D2-E): the plane is origin + normal; piece_a is the
  // positive-normal side of the target, piece_b the negative side.
  const [splitTarget, setSplitTarget] = useState("");
  const [splitOriginX, setSplitOriginX] = useState("0");
  const [splitOriginY, setSplitOriginY] = useState("0");
  const [splitOriginZ, setSplitOriginZ] = useState("10");
  const [splitNormalX, setSplitNormalX] = useState("0");
  const [splitNormalY, setSplitNormalY] = useState("0");
  const [splitNormalZ, setSplitNormalZ] = useState("1");

  // Path Pattern (D2-F): one point per line "x, y, z"; point 0 is the
  // original position.
  const [pathTarget, setPathTarget] = useState("");
  const [pathPoints, setPathPoints] = useState("0, 0, 0\n100, 0, 0\n200, 0, 0");

  // CAD-013 — work-plane attachment and offset planes.
  //
  // The plane list is fetched LAZILY, on the first focus/pointerdown of a
  // select that shows it — never on mount. Mount-time IPC would both cost a
  // round trip the user did not ask for and race the capability fetch above;
  // a plane list is only needed at the moment someone reaches for it.
  const [workPlanes, setWorkPlanes] = useState<WorkPlaneEntry[] | null>(null);
  const [sketchPlane, setSketchPlane] = useState("");
  const [wpMode, setWpMode] = useState<"free" | "offset">("free");
  const [wpSupport, setWpSupport] = useState("");
  const [wpOffset, setWpOffset] = useState("10");

  const loadWorkPlanes = (force = false): void => {
    if (!force && workPlanes !== null) return; // already resolved, including a failed lookup
    try {
      const result = invoke<string>("submission_model_document");
      if (result && typeof (result as Promise<string>).then === "function") {
        (result as Promise<string>)
          .then((raw) => {
            try {
              setWorkPlanes(parseWorkPlanes(raw));
            } catch {
              setWorkPlanes([]);
            }
          })
          .catch(() => setWorkPlanes([]));
      } else {
        setWorkPlanes([]);
      }
    } catch {
      setWorkPlanes([]);
    }
  };

  // The panel mirrors the sketch's own attachment, so a sketch reopened from a
  // project comes back already naming its plane. Local state keeps the select
  // responsive; the sketch document is what persists.
  const attachedPlane = currentSketch?.metadata?.attachedPlane ?? "";
  useEffect(() => {
    setSketchPlane(attachedPlane);
  }, [attachedPlane]);

  const chooseSketchPlane = (planeId: string): void => {
    setSketchPlane(planeId);
    if (!currentSketch) return;
    const metadata = { ...currentSketch.metadata };
    if (planeId) metadata.attachedPlane = planeId;
    else delete metadata.attachedPlane;
    setCurrentSketch({ ...currentSketch, metadata });
  };

  // Sketch-on-face: when the viewport has a face selected and the panel holds
  // the mesh it came from, derive that face's plane frame. The frame is only
  // offered — the kernel still derives and verifies the plane at plan time;
  // the renderer never asserts a position the mesh cannot support.
  const viewportSelection = useViewportStore((s) => s.selection);
  const facePlane = useMemo<{ faceId: string; origin: Point3; normal: Point3 } | { faceId: string; error: string } | null>(() => {
    if (!viewportShape || !viewportSelection || viewportSelection.kind !== "face") return null;
    const numeric = Number(viewportSelection.id);
    if (!Number.isFinite(numeric)) return null;
    try {
      const frame = deriveFaceFrame(viewportShape, numeric);
      return { faceId: viewportSelection.id, origin: frame.origin, normal: frame.z };
    } catch (reason) {
      return { faceId: viewportSelection.id, error: reason instanceof Error ? reason.message : String(reason) };
    }
  }, [viewportShape, viewportSelection]);

  const [facePlaneBusy, setFacePlaneBusy] = useState(false);
  const [facePlaneMessage, setFacePlaneMessage] = useState<string | null>(null);

  // The whole point is that the plane enters the model through the same
  // gated pipeline as any other feature: planned by the kernel, recorded by
  // authoring, and only then selected as the sketch's support. Nothing here
  // writes geometry directly.
  async function sketchOnFace(): Promise<void> {
    if (!facePlane || "error" in facePlane || facePlaneBusy) return;
    setFacePlaneBusy(true);
    setFacePlaneMessage(null);
    try {
      const operation: ModellingOperation = {
        op: "create_work_plane",
        origin: facePlane.origin,
        normal: facePlane.normal,
      };
      await invoke<string>("plan_modelling_operation", { operation });
      const featureId = `face-plane-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      await invoke<string>("author_model_feature", {
        request: {
          feature_id: featureId,
          operation,
          ai_proposed: false,
          student_modified: true,
        },
      });
      // The plane list is cached after its first fetch; force a refetch so the
      // freshly recorded plane is listed, then attach the sketch to it.
      loadWorkPlanes(true);
      chooseSketchPlane(featureId);
      setCapabilityEpoch((epoch) => epoch + 1);
      setFacePlaneMessage(
        `Plane ${featureId} recorded on face ${facePlane.faceId}. Sketch on it, then Extrude or Cut Extrude with this plane selected — the profile is resolved onto the face.`,
      );
    } catch (reason) {
      setFacePlaneMessage(`Could not record the face plane: ${errorText(reason)}`);
    } finally {
      setFacePlaneBusy(false);
    }
  }

  // Fetch available operations from the capability graph whenever the model
  // changes OR a build completes (capabilityEpoch). Name→id mapping is the
  // domain's single 26-name table (availableOpSet) — a local partial copy is
  // exactly how kernel operations went missing from this panel (D-07).
  useEffect(() => {
    let cancelled = false;
    try {
      const result = invoke<string>("model_available_operations");
      if (result && typeof (result as Promise<string>).then === "function") {
        (result as Promise<string>)
          .then((raw) => {
            if (cancelled) return;
            const names: unknown = JSON.parse(raw);
            if (!Array.isArray(names)) {
              throw new Error("model_available_operations did not return a name list");
            }
            setAvailableOps(availableOpSet(names as string[]));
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
  }, [invoke, capabilityEpoch]);

  const num = (value: string): number => {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : Number.NaN;
  };

  // AERO-004: the parsed polygon comes from the kernel's `.dat` parser; the
  // panel only stores it. Planning maps it to a normal polygon extrusion.
  async function parseImportedDat(): Promise<void> {
    setDatError(null);
    setDatStatus(null);
    try {
      const raw = await invoke<string>("airfoil_import_dat", {
        content: datText,
        chordMm: num(datChord),
      });
      const parsed = JSON.parse(raw) as {
        points_mm: Point3[];
        section_area_mm2: number;
        checks: { warnings: string[] };
      };
      setImportedAirfoilPoints(parsed.points_mm);
      setDatStatus(
        `Parsed ${parsed.points_mm.length} points · area ${parsed.section_area_mm2.toFixed(1)} mm²` +
          (parsed.checks.warnings.length > 0 ? ` · ${parsed.checks.warnings.join("; ")}` : ""),
      );
    } catch (reason) {
      setImportedAirfoilPoints([]);
      setDatError(reason instanceof Error ? reason.message : String(reason));
    }
  }

  const edges = (): EdgeSetValue =>
    selection === "all" ? { edges: "all" } : edgesAtZ(num(planeZ));

  // An offset plane's origin and normal are OUTPUTS of its definition, not
  // inputs the user types — that is what makes it re-derivable. The kernel
  // computes origin = support.origin + support.normal × offset and verifies it;
  // this computes the same thing the same way, and the free-form fields are
  // hidden in offset mode so the two can never disagree in the UI.
  const wpDerived = useMemo(() => {
    const offset = num(wpOffset);
    const safeOffset = Number.isFinite(offset) ? offset : 0;
    // D1.5: the support may be a PRINCIPAL DATUM plane - its normal comes
    // from the same constants the kernel derives its frame from.
    const datumNormal = isDatumPlaneId(wpSupport)
      ? DATUM_PLANES.find((d) => d.id === wpSupport)?.normal
      : undefined;
    const support = (workPlanes ?? []).find((p) => p.id === wpSupport);
    if (datumNormal && !support) {
      return {
        origin: [
          datumNormal[0] * safeOffset,
          datumNormal[1] * safeOffset,
          datumNormal[2] * safeOffset,
        ] as Point3,
        normal: datumNormal,
      };
    }
    if (!support) {
      return { origin: [0, 0, safeOffset] as Point3, normal: [0, 0, 1] as Point3 };
    }
    return {
      origin: [
        support.origin[0] + support.normal[0] * safeOffset,
        support.origin[1] + support.normal[1] * safeOffset,
        support.origin[2] + support.normal[2] * safeOffset,
      ] as Point3,
      normal: support.normal,
    };
  }, [wpOffset, wpSupport, workPlanes]);

  const operation = (): ModellingOperation => {
    switch (kind) {
      case "extrude_profile":
        return {
          op: "extrude_profile",
          profile:
            profileShape === "rectangle"
              ? rectangleProfile(num(width), num(height))
              : profileShape === "circle"
              ? circleProfile(num(radius))
              : sketchConversion && sketchConversion.ok
              ? sketchConversion.profile
              // Invalid sketch: fall back to the (valid, never-planned — Plan is
              // disabled by sketchProblems) rectangle so the depth field still validates.
              : rectangleProfile(num(width), num(height)),
          vector_mm: [0, 0, num(depth)],
          // CAD-013: name the plane only when one is chosen, so every operation
          // written before it serialises exactly as it always did.
          ...(sketchPlane ? { plane_feature: sketchPlane } : {}),
        };
      case "boolean_active":
        return { op: "boolean_active", kind: booleanKind, tool_feature: toolFeature };
      case "cut_extrude":
        return {
          op: "cut_extrude",
          target_feature: cutTargetFeature,
          profile:
            profileShape === "rectangle"
              ? rectangleProfile(num(width), num(height))
              : profileShape === "circle"
              ? circleProfile(num(radius))
              : sketchConversion && sketchConversion.ok
              ? sketchConversion.profile
              : rectangleProfile(num(width), num(height)),
          vector_mm: [0, 0, num(depth)],
          // CAD-013: a cut drawn on a plane cuts along that plane's normal.
          ...(sketchPlane ? { plane_feature: sketchPlane } : {}),
        };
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
      case "sweep_spline": {
        const spinePoints = sweepSpine
          .split(";")
          .map((p) => p.split(",").map(Number) as [number, number, number]);
        return {
          op: "sweep_spline",
          profile: circleProfile(5),
          spine_points_mm: spinePoints,
        };
      }
      case "offset_face": {
        const point = offPlanePoint
          .split(",")
          .map(Number) as [number, number, number];
        const normal = offNormal
          .split(",")
          .map(Number) as [number, number, number];
        return {
          op: "offset_face",
          plane_point_mm: point,
          plane_normal_mm: normal,
          tol_mm: 0.01,
          distance_mm: num(offDistance),
        };
      }
      case "bspline_solid": {
        const u = num(tubeU);
        const v = num(tubeV);
        if (tubeGrid.trim()) {
          // Explicit grid: semicolon-separated points, row-major (i*v + j).
          const points = tubeGrid
            .split(";")
            .map((p) => p.split(",").map(Number) as [number, number, number]);
          return {
            op: "bspline_solid",
            u,
            v,
            u_periodic: tubePeriodic,
            points_mm: points,
          };
        }
        // Default demo grid: a smooth wavy tube (u along the axis, v around).
        const points: [number, number, number][] = [];
        for (let i = 0; i < u; i++) {
          for (let j = 0; j < v; j++) {
            const t = (i / Math.max(1, u - 1)) * 90;
            const wave = Math.sin((i / Math.max(1, u - 1)) * Math.PI * 2) * 8;
            const ang = (j / v) * Math.PI * 2;
            points.push([t, wave + Math.cos(ang) * 6, Math.sin(ang) * 6]);
          }
        }
        return {
          op: "bspline_solid",
          u,
          v,
          u_periodic: tubePeriodic,
          points_mm: points,
        };
      }
      case "create_wedge":
        return {
          op: "create_wedge",
          dx_mm: num(wedgeDx),
          dy_mm: num(wedgeDy),
          dz_mm: num(wedgeDz),
        };
      case "create_naca_airfoil":
        return {
          op: "create_naca_airfoil",
          thickness_pct: num(airfoilThickness),
          camber_pct: num(airfoilCamber),
          camber_position_pct: num(airfoilCamberPos),
          chord_mm: num(airfoilChord),
          span_mm: num(airfoilSpan),
          points_per_surface: Math.round(num(airfoilPoints)),
        };
      case "create_naca5_digit_airfoil":
        return {
          op: "create_naca5_digit_airfoil",
          design_lift_coefficient: num(aero5Lift),
          camber_position_pct: num(aero5CamberPos),
          thickness_pct: num(aero5Thickness),
          chord_mm: num(aero5Chord),
          span_mm: num(aero5Span),
          points_per_surface: Math.round(num(aero5Points)),
        };
      case "create_wing":
        return {
          op: "create_wing",
          root_thickness_pct: num(wingRootThickness),
          root_camber_pct: num(wingRootCamber),
          root_camber_position_pct: num(wingRootCamberPos),
          root_chord_mm: num(wingRootChord),
          tip_thickness_pct: num(wingTipThickness),
          tip_camber_pct: num(wingTipCamber),
          tip_camber_position_pct: num(wingTipCamberPos),
          tip_chord_mm: num(wingTipChord),
          span_mm: num(wingSpan),
          points_per_surface: Math.round(num(wingPoints)),
          ruled: wingRuled,
        };
      case "extrude_imported_airfoil":
        return {
          op: "extrude_profile",
          profile: { profile: "polygon", points_mm: importedAirfoilPoints },
          vector_mm: [0, 0, num(importedAirfoilSpan)],
        };
      case "sweep_cut": {
        const spinePoints = sweepCutSpine
          .split(";")
          .map((p) => p.split(",").map(Number) as [number, number, number]);
        return {
          op: "sweep_cut",
          target_feature: sweepCutTarget,
          profile: circleProfile(num(sweepCutRadius)),
          spine_points_mm: spinePoints,
        };
      }
      case "loft_cut": {
        const count = Math.max(2, Math.floor(num(loftSections)));
        const r1 = num(loftCutR1);
        const r2 = num(loftCutR2);
        const sections = Array.from({ length: count }, (_, i) =>
          circleProfile(r1 + ((r2 - r1) * i) / (count - 1), [50, 30, -5 + 20 * i]),
        );
        return {
          op: "loft_cut",
          target_feature: loftCutTarget,
          sections,
          ruled: loftCutRuled,
        };
      }
      case "rib_active": {
        const vector = ribDirection
          .split(",")
          .map(Number) as [number, number, number];
        return {
          op: "rib_active",
          target_feature: ribTarget,
          profile: rectangleProfile(30, 10),
          vector_mm: [vector[0] * num(ribThickness), vector[1] * num(ribThickness), vector[2] * num(ribThickness)],
        };
      }
      case "helical_thread":
        return {
          op: "helical_thread",
          target_feature: threadTarget,
          radius_mm: num(threadRadius),
          pitch_mm: num(threadPitch),
          height_mm: num(threadHeight),
          ridge_depth_mm: num(threadRidge),
        };
      case "web_active": {
        const vector = webDirection
          .split(",")
          .map(Number) as [number, number, number];
        const count = Math.max(1, Math.floor(num(webCount)));
        const profiles = Array.from({ length: count }, (_, i) =>
          rectangleProfile(30 + 10 * i, 10),
        );
        return {
          op: "web_active",
          target_feature: webTarget,
          profiles,
          vector_mm: [vector[0] * num(webThickness), vector[1] * num(webThickness), vector[2] * num(webThickness)],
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
      case "revolve_cut":
        return {
          op: "revolve_cut",
          target_feature: revolveCutTarget,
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
          ...(holeThroughAll ? { through_all: true } : {}),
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
          // CAD-013: mirroring across a named work plane resolves the plane
          // coordinates from that plane's persisted frame at plan time.
          ...(mirrorPlane ? { plane_feature: mirrorPlane } : {}),
        };
      case "create_work_plane":
        // Offset mode sends a DEFINITION (support + offset) and the origin that
        // follows from it; free mode sends the authored origin and normal.
        // Either way the kernel derives and verifies — the panel never gets to
        // assert a position the definition cannot produce.
        return wpMode === "offset"
          ? {
              op: "create_work_plane",
              origin: wpDerived.origin,
              normal: wpDerived.normal,
              offset_mm: num(wpOffset),
              ...(wpSupport ? { support_plane: wpSupport } : {}),
            }
          : {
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
      case "create_box":
        return {
          op: "create_box",
          dx_mm: num(width) || 10,
          dy_mm: num(height) || 10,
          dz_mm: num(depth) || 10,
        };
      case "create_cylinder":
        return {
          op: "create_cylinder",
          r_mm: num(radius) || 10,
          h_mm: num(depth) || 30,
        };
      case "split_body":
        return {
          op: "split_body",
          target_feature: splitTarget.trim(),
          plane_origin: [num(splitOriginX), num(splitOriginY), num(splitOriginZ)],
          plane_normal: [num(splitNormalX), num(splitNormalY), num(splitNormalZ)],
        };
      case "path_pattern_active": {
        const points = pathPoints
          .split("\n")
          .map((line) => line.trim())
          .filter((line) => line.length > 0)
          .map((line) => line.split(",").map((c) => num(c.trim())));
        return {
          op: "path_pattern_active",
          target_feature: pathTarget.trim(),
          path_points_mm: points as Point3[],
        };
      }
      default:
        return { op: "create_sphere", r_mm: 10 };
    }
  };

  const problems = [...sketchProblems, ...validateModellingOperation(operation())];
  const canPlan = problems.length === 0 && state.phase !== "planning";

  async function plan(): Promise<void> {
    if (problems.length > 0) return; // belt: the Plan button is already disabled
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
      // The proposal the kernel produced, returned verbatim by planning.
      const plan = JSON.parse(planJson) as Record<string, unknown>;

      // STAGE B — the human decision happens NATIVELY: only the native ledger
      // can confirm this exact pending plan and issue its execution token. The
      // renderer's click is the request; the returned plan is the authority.
      const approvedRaw = await invoke<string>("approve_operation_plan", {
        planId: String(plan.plan_id ?? ""),
      });
      const approvedPlan = JSON.parse(approvedRaw) as Record<string, unknown>;
      if (!approvedPlan.approval_token) {
        throw new Error("native approval returned no execution authorization");
      }
      const operation = approvedPlan.operation;

      // Snapshot current state for undo (Gate 5). D0: the capture now happens
      // server-side inside execute_geometry_operation (a single capture point
      // for every approved operation), so no client-side undo_snapshot is
      // issued here — a duplicate capture would push two undo frames per op.
      const opName = String((operation as Record<string, unknown>)?.op ?? "unknown");
      // CAD-013: reference geometry approves to a RECORD, not a build. The kernel
      // refuses to execute a work plane or axis — neither produces a body, by
      // design — so executing here would fail a perfectly valid approval, and
      // reporting a volume for one would be a measurement the kernel never took.
      const metadataOnly = opName === "create_work_plane" || opName === "create_work_axis";

      const raw = metadataOnly
        ? null
        : await invoke<string>("execute_geometry_operation", {
            approved: {
              plan_id: approvedPlan.plan_id,
              request: approvedPlan.request,
              operation,
              approval_token: approvedPlan.approval_token,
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

      if (metadataOnly) {
        // The feature is in the model; there is no geometry result to report and
        // none is invented. The next time the model regenerates this plane will
        // be re-derived from the definition the approval covered.
        setState({ phase: "reference", opName });
        setCapabilityEpoch((epoch) => epoch + 1);
        return;
      }

      setState({ phase: "built", ...readBuilt(raw ?? "") });
      // D0: a built feature is an engineering mutation — sync the shell's undo
      // buttons and dirty indicator.
      notifyEngineeringStateChanged();
      void useProjectStatusStore.getState().refresh();
      // Geometry changed → the capability graph changed. Refetch on next render
      // so newly-unlocked operations (e.g. Boolean needs two bodies) appear
      // without a reload.
      setCapabilityEpoch((epoch) => epoch + 1);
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
        <div className="modelling-op-groups">
          {OPERATION_GROUPS.map(({ group, ops }) => {
            const visible = ops.filter((id) => {
              const op = OPERATIONS.find((o) => o.id === id);
              if (!op) return false;
              return (
                availableOps === null ||
                availableOps.has(op.id) ||
                (op.id === "sweep_spline" && availableOps.has("sweep_active")) ||
                op.id === "bspline_solid" ||
                // AERO-004: the airfoil is a direct-modelling primitive — it
                // needs no existing body — and it persists as the extrude it
                // actually builds, so the capability graph never names an
                // "Airfoil" feature. Like Spline Tube it stays visible on its
                // own merits rather than pretending the graph asked for it.
                op.id === "create_naca_airfoil" ||
                op.id === "create_naca5_digit_airfoil" ||
                op.id === "create_wing" ||
                op.id === "extrude_imported_airfoil"
              );
            });
            if (visible.length === 0) return null;
            return (
              <div className="modelling-op-group" key={group}>
                <span className="modelling-op-group-label">{group}</span>
                <div className="modelling-op-row">
                  {visible.map((id) => {
                    const op = OPERATIONS.find((o) => o.id === id) as (typeof OPERATIONS)[number];
                    return (
                      <button
                        key={op.id}
                        type="button"
                        data-testid={`op-${op.id}`}
                        className={op.id === kind ? "op-choice selected" : "op-choice"}
                        aria-pressed={op.id === kind}
                        title={op.hint}
                        onClick={() => {
                          setKind(op.id);
                          setState({ phase: "authoring" });
                        }}
                      >
                        <OpIcon id={op.id} />
                        <span>{op.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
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

      {(kind === "extrude_profile" || kind === "cut_extrude") && (
        <div className="governance-block">
          <h3 className="governance-block-title">{kind === "cut_extrude" ? "Cutting Profile" : "Profile"}</h3>
          {kind === "cut_extrude" && (
            <label>
              Target feature
              <input
                data-testid="cut-target-feature"
                value={cutTargetFeature}
                placeholder="f-plate"
                onChange={(e) => setCutTargetFeature(e.target.value)}
              />
            </label>
          )}
          <label>
            Shape
            <select
              data-testid="profile-shape"
              value={profileShape}
              onChange={(e) => setProfileShape(e.target.value as "rectangle" | "circle" | "sketch")}
            >
              <option value="rectangle">Rectangle</option>
              <option value="circle">Circle</option>
              <option value="sketch" disabled={!currentSketch}>
                Sketch Profile
                {!currentSketch && " (create a sketch first)"}
              </option>
            </select>
          </label>
          {/* CAD-013: which plane this profile is drawn on. The options are
              fetched on first use — focus or pointerdown — never on mount. A
              persisted attachment shows its id until that fetch fills the list. */}
          <label>
            Plane
            <select
              data-testid="sketch-plane"
              value={sketchPlane}
              onFocus={() => loadWorkPlanes()}
              onPointerDown={() => loadWorkPlanes()}
              onChange={(e) => chooseSketchPlane(e.target.value)}
            >
              <option value="">Model space (no plane)</option>
              {/* D1.5: principal datum planes are always available supports. */}
              {DATUM_PLANES.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} (datum)
                </option>
              ))}
              {workPlanes === null && sketchPlane && (
                <option value={sketchPlane}>{sketchPlane}</option>
              )}
              {(workPlanes ?? []).map((plane) => (
                <option key={plane.id} value={plane.id}>
                  {plane.id} (origin {plane.origin[0]}, {plane.origin[1]}, {plane.origin[2]})
                </option>
              ))}
            </select>
          </label>
          <p className="governance-note">
            {sketchPlane
              ? "The profile is read on that plane, and the kernel resolves it onto model space when the operation is planned."
              : "Drawn in model space: the profile's own coordinates are the model's."}
          </p>
          {/* Sketch-on-face: offered only when the viewport selection is a face
              the panel can see mesh data for. A non-planar face names the
              reason instead of a button. */}
          {facePlane && !("error" in facePlane) && (
            <div className="face-plane-row">
              <button
                type="button"
                data-testid="sketch-on-face"
                onClick={sketchOnFace}
                disabled={facePlaneBusy}
              >
                {facePlaneBusy
                  ? "Recording face plane…"
                  : `Use Face ${facePlane.faceId} as sketch plane`}
              </button>
              <span className="governance-note">
                origin ({facePlane.origin.map(fmtMm).join(", ")}) · normal ({facePlane.normal.map(fmtMm).join(", ")})
              </span>
            </div>
          )}
          {facePlane && "error" in facePlane && (
            <p className="governance-note" data-testid="face-plane-unavailable">
              Face {facePlane.faceId} cannot host a sketch: {facePlane.error}
            </p>
          )}
          {facePlaneMessage && (
            <p className="governance-note" data-testid="face-plane-status">
              {facePlaneMessage}
            </p>
          )}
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
          ) : profileShape === "circle" ? (
            <label>
              Radius (mm)
              <input data-testid="radius" value={radius} onChange={(e) => setRadius(e.target.value)} />
            </label>
          ) : (
            currentSketch ? (
              <div style={{ fontSize: 12, color: "#8899aa", marginTop: 4 }}>
                Using sketch with {currentSketch.points.length} points, {currentSketch.segments.length} segments, {currentSketch.constraints.length} constraints
              </div>
            ) : (
              <div style={{ fontSize: 12, color: "#ff6b6b", marginTop: 4 }}>
                No sketch available — create one at /app/engineering/sketch
              </div>
            )
          )}
          <label>
            {kind === "cut_extrude" ? "Cut depth (mm)" : "Depth (mm)"}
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
      {kind === "sweep_spline" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Sweep Spline</h3>
          <label>
            Spine points (semicolon-separated, comma-separated coords — the kernel
            interpolates a smooth B-spline through them)
            <input
              data-testid="sweep-spline-spine"
              value={sweepSpine}
              onChange={(e) => setSweepSpine(e.target.value)}
            />
          </label>
          <p className="governance-note">
            D3: the spine is a real 3D B-spline curve built by the kernel (NotAKnot
            end conditions) — not a polyline. Collinear points are refused; use
            Sweep for straight runs. The result is measured and watertight-checked
            like every operation.
          </p>
        </div>
      )}
      {kind === "offset_face" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Offset Face (push/pull)</h3>
          <label>
            Plane point (x, y, z)
            <input
              data-testid="offset-plane-point"
              value={offPlanePoint}
              onChange={(e) => setOffPlanePoint(e.target.value)}
            />
          </label>
          <label>
            Plane normal (x, y, z)
            <input
              data-testid="offset-plane-normal"
              value={offNormal}
              onChange={(e) => setOffNormal(e.target.value)}
            />
          </label>
          <label>
            Distance (mm — positive pushes material out, negative pulls in)
            <input
              data-testid="offset-distance"
              value={offDistance}
              onChange={(e) => setOffDistance(e.target.value)}
            />
          </label>
          <p className="governance-note">
            DIRECT-002: every planar face lying on the named plane moves along its
            outward normal by the signed distance. The selector is the PLANE
            itself — never a topology id — so the operation replays on
            regenerated geometry. The kernel refuses when no planar face lies on
            the plane.
          </p>
        </div>
      )}
      {kind === "bspline_solid" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Spline Tube (B-spline solid)</h3>
          <label>
            Grid U (points along the axis)
            <input
              data-testid="tube-u"
              value={tubeU}
              onChange={(e) => setTubeU(e.target.value)}
            />
          </label>
          <label>
            Grid V (points around, always periodic)
            <input
              data-testid="tube-v"
              value={tubeV}
              onChange={(e) => setTubeV(e.target.value)}
            />
          </label>
          <label>
            Periodic in U (first and last rows coincide)
            <input
              type="checkbox"
              data-testid="tube-periodic"
              checked={tubePeriodic}
              onChange={(e) => setTubePeriodic(e.target.checked)}
            />
          </label>
          <label>
            Custom grid points (optional — semicolon-separated x,y,z, row-major;
            leave empty for the generated wave tube)
            <input
              data-testid="tube-grid"
              value={tubeGrid}
              onChange={(e) => setTubeGrid(e.target.value)}
            />
          </label>
          <p className="governance-note">
            D3 freeform: the kernel interpolates a tensor-product B-spline
            surface through the grid and sews it into a watertight solid —
            measured, exportable, passport-able like every other body.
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

      {kind === "revolve_cut" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Revolve Cut</h3>
          <label>
            Target feature
            <input
              data-testid="revolve-cut-target"
              value={revolveCutTarget}
              placeholder="f-plate"
              onChange={(e) => setRevolveCutTarget(e.target.value)}
            />
          </label>
          <label>
            Angle (radians)
            <input
              data-testid="revolve-angle"
              value={revolveAngle}
              onChange={(e) => setRevolveAngle(e.target.value)}
            />
          </label>
          <p className="governance-note">
            Revolves the profile around the Z-axis through the origin and subtracts the tool from the
            named target body. The cut is refused if the tool does not intersect the target.
          </p>
        </div>
      )}

      {kind === "create_wedge" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Wedge</h3>
          <label>
            Length — X leg (mm)
            <input
              data-testid="wedge-dx"
              value={wedgeDx}
              onChange={(e) => setWedgeDx(e.target.value)}
            />
          </label>
          <label>
            Width — Y leg (mm)
            <input
              data-testid="wedge-dy"
              value={wedgeDy}
              onChange={(e) => setWedgeDy(e.target.value)}
            />
          </label>
          <label>
            Height — Z extrude (mm)
            <input
              data-testid="wedge-dz"
              value={wedgeDz}
              onChange={(e) => setWedgeDz(e.target.value)}
            />
          </label>
          <p className="governance-note">
            Creates a right-triangle wedge anchored at the origin: legs along +X and +Y, extruded
            along +Z. The expected volume is half the bounding box.
          </p>
        </div>
      )}

      {kind === "create_naca_airfoil" && (
        <div className="governance-block">
          <h3 className="governance-block-title">NACA Airfoil Section</h3>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            <button
              type="button"
              style={{ minHeight: 44 }}
              onClick={() => { setAirfoilThickness("12"); setAirfoilCamber("0"); setAirfoilCamberPos("40"); }}
            >
              NACA 0012
            </button>
            <button
              type="button"
              style={{ minHeight: 44 }}
              onClick={() => { setAirfoilThickness("12"); setAirfoilCamber("2"); setAirfoilCamberPos("40"); }}
            >
              NACA 2412
            </button>
            <button
              type="button"
              style={{ minHeight: 44 }}
              onClick={() => { setAirfoilThickness("12"); setAirfoilCamber("4"); setAirfoilCamberPos("40"); }}
            >
              NACA 4412
            </button>
          </div>
          <label>
            Thickness (% of chord)
            <input
              data-testid="airfoil-thickness"
              value={airfoilThickness}
              onChange={(e) => setAirfoilThickness(e.target.value)}
            />
          </label>
          <label>
            Camber (% of chord)
            <input
              data-testid="airfoil-camber"
              value={airfoilCamber}
              onChange={(e) => setAirfoilCamber(e.target.value)}
            />
          </label>
          <label>
            Camber position (% of chord)
            <input
              data-testid="airfoil-camber-position"
              value={airfoilCamberPos}
              onChange={(e) => setAirfoilCamberPos(e.target.value)}
            />
          </label>
          <label>
            Chord (mm)
            <input
              data-testid="airfoil-chord"
              value={airfoilChord}
              onChange={(e) => setAirfoilChord(e.target.value)}
            />
          </label>
          <label>
            Span — Z extrude (mm)
            <input
              data-testid="airfoil-span"
              value={airfoilSpan}
              onChange={(e) => setAirfoilSpan(e.target.value)}
            />
          </label>
          <label>
            Points per surface
            <input
              data-testid="airfoil-points"
              value={airfoilPoints}
              onChange={(e) => setAirfoilPoints(e.target.value)}
            />
          </label>
          <p className="governance-note">
            Generates a NACA four-digit section from the deterministic formula (chord along +X,
            thickness along +Y) and extrudes it along +Z. Parameters outside the four-digit range
            are refused, never clamped.
          </p>
          <AirfoilWorkbench
            invoke={invoke}
            params={{
              family: "4",
              thickness_pct: num(airfoilThickness),
              camber_pct: num(airfoilCamber),
              camber_position_pct: num(airfoilCamberPos),
              design_lift_coefficient: 0.3,
              chord_mm: num(airfoilChord),
              span_mm: num(airfoilSpan),
              points_per_surface: Math.round(num(airfoilPoints)),
            }}
          />
        </div>
      )}

      {kind === "create_naca5_digit_airfoil" && (
        <div className="governance-block">
          <h3 className="governance-block-title">NACA Five-Digit Section</h3>
          <button
            type="button"
            style={{ minHeight: 44 }}
            onClick={() => { setAero5Lift("0.3"); setAero5CamberPos("15"); setAero5Thickness("12"); }}
          >
            NACA 23012
          </button>
          <label>
            Design lift coefficient
            <input data-testid="airfoil5-lift" value={aero5Lift} onChange={(e) => setAero5Lift(e.target.value)} />
          </label>
          <label>
            Camber station (% chord)
            <select
              data-testid="airfoil5-camber-position"
              value={aero5CamberPos}
              onChange={(e) => setAero5CamberPos(e.target.value)}
            >
              {[5, 10, 15, 20, 25].map((p) => (
                <option key={p} value={String(p)}>{p}%</option>
              ))}
            </select>
          </label>
          <label>
            Thickness (% of chord)
            <input data-testid="airfoil5-thickness" value={aero5Thickness} onChange={(e) => setAero5Thickness(e.target.value)} />
          </label>
          <label>
            Chord (mm)
            <input data-testid="airfoil5-chord" value={aero5Chord} onChange={(e) => setAero5Chord(e.target.value)} />
          </label>
          <label>
            Span — Z extrude (mm)
            <input data-testid="airfoil5-span" value={aero5Span} onChange={(e) => setAero5Span(e.target.value)} />
          </label>
          <label>
            Points per surface
            <input data-testid="airfoil5-points" value={aero5Points} onChange={(e) => setAero5Points(e.target.value)} />
          </label>
          <p className="governance-note">
            Standard five-digit camber lines only (Q = 0). Positions are the published 5, 10, 15,
            20 and 25% stations; the reflexed variant is refused rather than approximated.
          </p>
          <AirfoilWorkbench
            invoke={invoke}
            title="Five-digit inspection"
            params={{
              family: "5",
              thickness_pct: num(aero5Thickness),
              camber_pct: 0,
              camber_position_pct: num(aero5CamberPos),
              design_lift_coefficient: num(aero5Lift),
              chord_mm: num(aero5Chord),
              span_mm: num(aero5Span),
              points_per_surface: Math.round(num(aero5Points)),
            }}
          />
        </div>
      )}

      {kind === "create_wing" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Wing — Root &amp; Tip</h3>
          <p className="governance-note">
            Two NACA sections lofted along +Z. The tip section is chord-scaled independently, so a
            tapered wing is a real lofted solid, not a scaled solid.
          </p>
          <h4>Root</h4>
          <label>Thickness (% chord)<input data-testid="wing-root-thickness" value={wingRootThickness} onChange={(e) => setWingRootThickness(e.target.value)} /></label>
          <label>Camber (% chord)<input data-testid="wing-root-camber" value={wingRootCamber} onChange={(e) => setWingRootCamber(e.target.value)} /></label>
          <label>Camber position (% chord)<input data-testid="wing-root-camber-position" value={wingRootCamberPos} onChange={(e) => setWingRootCamberPos(e.target.value)} /></label>
          <label>Chord (mm)<input data-testid="wing-root-chord" value={wingRootChord} onChange={(e) => setWingRootChord(e.target.value)} /></label>
          <h4>Tip</h4>
          <label>Thickness (% chord)<input data-testid="wing-tip-thickness" value={wingTipThickness} onChange={(e) => setWingTipThickness(e.target.value)} /></label>
          <label>Camber (% chord)<input data-testid="wing-tip-camber" value={wingTipCamber} onChange={(e) => setWingTipCamber(e.target.value)} /></label>
          <label>Camber position (% chord)<input data-testid="wing-tip-camber-position" value={wingTipCamberPos} onChange={(e) => setWingTipCamberPos(e.target.value)} /></label>
          <label>Chord (mm)<input data-testid="wing-tip-chord" value={wingTipChord} onChange={(e) => setWingTipChord(e.target.value)} /></label>
          <h4>Span</h4>
          <label>Span — Z (mm)<input data-testid="wing-span" value={wingSpan} onChange={(e) => setWingSpan(e.target.value)} /></label>
          <label>Points per surface<input data-testid="wing-points" value={wingPoints} onChange={(e) => setWingPoints(e.target.value)} /></label>
          <label>
            <input type="checkbox" data-testid="wing-ruled" checked={wingRuled} onChange={(e) => setWingRuled(e.target.checked)} />
            Ruled loft
          </label>
        </div>
      )}

      {kind === "extrude_imported_airfoil" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Import Airfoil .dat</h3>
          <p className="governance-note">
            Paste Selig or Lednicer coordinates. A unit-chord file is scaled to the chord below.
            The parsed section is extruded through the normal profile path, so the kernel stores
            the real extrude it builds.
          </p>
          <label>
            .dat contents
            <textarea
              data-testid="airfoil-dat-text"
              value={datText}
              rows={6}
              placeholder={"NACA 2412\n1.0000 0.0013\n0.9500 0.0080\n..."}
              onChange={(e) => setDatText(e.target.value)}
            />
          </label>
          <label>
            Chord (mm)
            <input data-testid="airfoil-dat-chord" value={datChord} onChange={(e) => setDatChord(e.target.value)} />
          </label>
          <button type="button" onClick={() => void parseImportedDat()}>
            Parse .dat
          </button>
          {datError && (
            <p className="governance-note" role="alert" data-testid="airfoil-dat-error">
              {datError}
            </p>
          )}
          {datStatus && <p className="governance-note" data-testid="airfoil-dat-status">{datStatus}</p>}
          <label>
            Span — Z extrude (mm)
            <input
              data-testid="airfoil-dat-span"
              value={importedAirfoilSpan}
              onChange={(e) => setImportedAirfoilSpan(e.target.value)}
            />
          </label>
        </div>
      )}

      {kind === "sweep_cut" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Sweep Cut</h3>
          <label>
            Target feature
            <input
              data-testid="sweep-cut-target"
              value={sweepCutTarget}
              placeholder="f-plate"
              onChange={(e) => setSweepCutTarget(e.target.value)}
            />
          </label>
          <label>
            Tool radius (mm) — circular profile
            <input
              data-testid="sweep-cut-radius"
              value={sweepCutRadius}
              onChange={(e) => setSweepCutRadius(e.target.value)}
            />
          </label>
          <label>
            Spine points — "x,y,z;x,y,z;…" (at least 2)
            <input
              data-testid="sweep-cut-spine"
              value={sweepCutSpine}
              onChange={(e) => setSweepCutSpine(e.target.value)}
            />
          </label>
          <p className="governance-note">
            Sweeps the circular tool profile along the spine polyline and subtracts it from the
            named target body. The cut is refused if the tool does not intersect the target.
          </p>
        </div>
      )}

      {kind === "loft_cut" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Loft Cut</h3>
          <label>
            Target feature
            <input
              data-testid="loft-cut-target"
              value={loftCutTarget}
              placeholder="f-plate"
              onChange={(e) => setLoftCutTarget(e.target.value)}
            />
          </label>
          <label>
            Section count (≥ 2)
            <input
              data-testid="loft-cut-sections"
              value={loftSections}
              onChange={(e) => setLoftSections(e.target.value)}
            />
          </label>
          <label>
            First section radius (mm)
            <input
              data-testid="loft-cut-r1"
              value={loftCutR1}
              onChange={(e) => setLoftCutR1(e.target.value)}
            />
          </label>
          <label>
            Last section radius (mm)
            <input
              data-testid="loft-cut-r2"
              value={loftCutR2}
              onChange={(e) => setLoftCutR2(e.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              data-testid="loft-cut-ruled"
              checked={loftCutRuled}
              onChange={(e) => setLoftCutRuled(e.target.checked)}
            />{" "}
            Ruled (straight) sections instead of smooth
          </label>
          <p className="governance-note">
            Lofts between the circular cross-sections (interpolating intermediate radii) and
            subtracts the tool from the named target body. Sections run along +Z from z=-5.
          </p>
        </div>
      )}

      {kind === "rib_active" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Rib</h3>
          <label>
            Target feature
            <input
              data-testid="rib-target"
              value={ribTarget}
              placeholder="f-base"
              onChange={(e) => setRibTarget(e.target.value)}
            />
          </label>
          <label>
            Thickness (mm)
            <input
              data-testid="rib-thickness"
              value={ribThickness}
              onChange={(e) => setRibThickness(e.target.value)}
            />
          </label>
          <label>
            Direction (x,y,z)
            <input
              data-testid="rib-direction"
              value={ribDirection}
              onChange={(e) => setRibDirection(e.target.value)}
            />
          </label>
          <p className="governance-note">
            Extrudes a thin profile to the rib thickness and unions it with the named target body.
            The union is refused if the rib does not touch the target.
          </p>
        </div>
      )}

      {kind === "helical_thread" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Helical Thread</h3>
          <label>
            Target feature
            <input
              data-testid="thread-target"
              value={threadTarget}
              placeholder="f-shaft"
              onChange={(e) => setThreadTarget(e.target.value)}
            />
          </label>
          <label>
            Radius (mm)
            <input
              data-testid="thread-radius"
              value={threadRadius}
              onChange={(e) => setThreadRadius(e.target.value)}
            />
          </label>
          <label>
            Pitch (mm)
            <input
              data-testid="thread-pitch"
              value={threadPitch}
              onChange={(e) => setThreadPitch(e.target.value)}
            />
          </label>
          <label>
            Threaded length (mm)
            <input
              data-testid="thread-height"
              value={threadHeight}
              onChange={(e) => setThreadHeight(e.target.value)}
            />
          </label>
          <label>
            Ridge depth (mm)
            <input
              data-testid="thread-ridge"
              value={threadRidge}
              onChange={(e) => setThreadRidge(e.target.value)}
            />
          </label>
          <p className="governance-note">
            Sweeps a triangular ridge along a helical path (12 points per revolution) and unions
            it with the named cylindrical body. This is a thread REPRESENTATION: real swept
            geometry, not a manufactured-thread profile.
          </p>
        </div>
      )}

      {kind === "web_active" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Web</h3>
          <label>
            Target feature
            <input
              data-testid="web-target"
              value={webTarget}
              placeholder="f-base"
              onChange={(e) => setWebTarget(e.target.value)}
            />
          </label>
          <label>
            Rib count
            <input
              data-testid="web-count"
              value={webCount}
              onChange={(e) => setWebCount(e.target.value)}
            />
          </label>
          <label>
            Thickness (mm)
            <input
              data-testid="web-thickness"
              value={webThickness}
              onChange={(e) => setWebThickness(e.target.value)}
            />
          </label>
          <label>
            Direction (x,y,z)
            <input
              data-testid="web-direction"
              value={webDirection}
              onChange={(e) => setWebDirection(e.target.value)}
            />
          </label>
          <p className="governance-note">
            Unions a network of thin rib profiles with the named target body, each extruded to the
            shared thickness.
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
          <label className="governance-check">
            <input
              data-testid="hole-through-all"
              type="checkbox"
              checked={holeThroughAll}
              onChange={(e) => setHoleThroughAll(e.target.checked)}
            />
            Through all
          </label>
          {!holeThroughAll && (
            <label>
              Depth (mm)
              <input data-testid="hole-depth" value={holeDepth} onChange={(e) => setHoleDepth(e.target.value)} />
            </label>
          )}
          <p className="governance-note">
            Drill a cylindrical hole at the specified position along the given direction.
            {holeThroughAll
              ? " Through all: the kernel derives the tool depth from the body itself, so the hole always exits the far side."
              : " The body must already exist."}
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
            Mirror across
            <select
              data-testid="mirror-plane"
              value={mirrorPlane}
              onFocus={() => loadWorkPlanes()}
              onPointerDown={() => loadWorkPlanes()}
              onChange={(e) => setMirrorPlane(e.target.value)}
            >
              <option value="">Explicit plane (below)</option>
              {workPlanes === null && mirrorPlane && <option value={mirrorPlane}>{mirrorPlane}</option>}
              {(workPlanes ?? []).map((plane) => (
                <option key={plane.id} value={plane.id}>
                  {plane.id} (origin {plane.origin[0]}, {plane.origin[1]}, {plane.origin[2]})
                </option>
              ))}
            </select>
          </label>
          {mirrorPlane ? (
            <p className="governance-note">
              The plane coordinates are resolved from work plane {mirrorPlane} when the operation is
              planned, and re-checked against it on every regeneration.
            </p>
          ) : (
            <>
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
            </>
          )}
        </div>
      )}

      {kind === "create_work_plane" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Work Plane</h3>
          <label>
            Definition
            <select
              data-testid="wp-mode"
              value={wpMode}
              onChange={(e) => setWpMode(e.target.value as "free" | "offset")}
            >
              <option value="free">Free plane (origin + normal)</option>
              <option value="offset">Offset from another plane</option>
            </select>
          </label>
          {wpMode === "free" ? (
            <>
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
            </>
          ) : (
            <>
              {/* Options load on focus/pointerdown, never on mount. */}
              <label>
                Measured from
                <select
                  data-testid="wp-support"
                  value={wpSupport}
                  onFocus={() => loadWorkPlanes()}
                  onPointerDown={() => loadWorkPlanes()}
                  onChange={(e) => setWpSupport(e.target.value)}
                >
                  <option value="">Base XY plane</option>
                  {/* D1.5: offset planes may hang from principal datum planes. */}
                  {DATUM_PLANES.filter((d) => d.id !== "datum-plane-xy").map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} (datum)
                    </option>
                  ))}
                  {workPlanes === null && wpSupport && (
                    <option value={wpSupport}>{wpSupport}</option>
                  )}
                  {(workPlanes ?? []).map((plane) => (
                    <option key={plane.id} value={plane.id}>
                      {plane.id}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Offset (mm)
                <input
                  data-testid="wp-offset"
                  value={wpOffset}
                  onChange={(e) => setWpOffset(e.target.value)}
                />
              </label>
            </>
          )}
          <p className="governance-note" data-testid="wp-derived">
            {wpMode === "offset"
              ? `Origin (${fmtMm(wpDerived.origin[0])}, ${fmtMm(wpDerived.origin[1])}, ${fmtMm(
                  wpDerived.origin[2],
                )}) follows from that offset and normal, and the kernel re-derives and re-checks it on every regeneration. `
              : ""}
            Create a reference work plane (no geometry produced). Used as a construction
            reference.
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

      {kind === "split_body" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Split Body</h3>
          <label>
            Target feature
            <input
              data-testid="split-target-feature"
              value={splitTarget}
              placeholder="f-plate"
              onChange={(e) => setSplitTarget(e.target.value)}
            />
          </label>
          <label>
            Plane origin
            <div className="coord-row">
              <input data-testid="split-origin-x" value={splitOriginX} onChange={(e) => setSplitOriginX(e.target.value)} placeholder="X" />
              <input data-testid="split-origin-y" value={splitOriginY} onChange={(e) => setSplitOriginY(e.target.value)} placeholder="Y" />
              <input data-testid="split-origin-z" value={splitOriginZ} onChange={(e) => setSplitOriginZ(e.target.value)} placeholder="Z" />
            </div>
          </label>
          <label>
            Plane normal
            <div className="coord-row">
              <input data-testid="split-normal-x" value={splitNormalX} onChange={(e) => setSplitNormalX(e.target.value)} placeholder="dx" />
              <input data-testid="split-normal-y" value={splitNormalY} onChange={(e) => setSplitNormalY(e.target.value)} placeholder="dy" />
              <input data-testid="split-normal-z" value={splitNormalZ} onChange={(e) => setSplitNormalZ(e.target.value)} placeholder="dz" />
            </div>
          </label>
          <p className="governance-note">
            The body splits into <strong>piece_a</strong> (positive-normal side) and{" "}
            <strong>piece_b</strong> (negative side) — two bodies you can target separately
            (e.g. <code>f-split:piece_a</code>). The kernel verifies volume conservation
            before anything changes; a tangent plane is refused.
          </p>
        </div>
      )}

      {kind === "create_box" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Box</h3>
          <label>
            Width (mm)
            <input data-testid="box-dx" value={width} onChange={(e) => setWidth(e.target.value)} />
          </label>
          <label>
            Depth (mm)
            <input data-testid="box-dy" value={height} onChange={(e) => setHeight(e.target.value)} />
          </label>
          <label>
            Height (mm)
            <input data-testid="box-dz" value={depth} onChange={(e) => setDepth(e.target.value)} />
          </label>
          <p className="governance-note">Axis-aligned box spanning the origin to (dx, dy, dz).</p>
        </div>
      )}

      {kind === "create_cylinder" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Cylinder</h3>
          <label>
            Radius (mm)
            <input data-testid="cyl-r" value={radius} onChange={(e) => setRadius(e.target.value)} />
          </label>
          <label>
            Height (mm)
            <input data-testid="cyl-h" value={depth} onChange={(e) => setDepth(e.target.value)} />
          </label>
          <p className="governance-note">Cylinder on the +Z axis from the origin.</p>
        </div>
      )}

      {kind === "path_pattern_active" && (
        <div className="governance-block">
          <h3 className="governance-block-title">Path Pattern</h3>
          <label>
            Target feature
            <input
              data-testid="path-target-feature"
              value={pathTarget}
              placeholder="f-plate"
              onChange={(e) => setPathTarget(e.target.value)}
            />
          </label>
          <label>
            Path points (one per line: x, y, z — point 1 is the original position)
            <textarea
              data-testid="path-points"
              rows={4}
              value={pathPoints}
              onChange={(e) => setPathPoints(e.target.value)}
            />
          </label>
          <p className="governance-note">
            Each path point adds a translated copy of the target, unioned into one body.
            Copies must <strong>touch or overlap</strong> — disjoint instances are refused by
            the kernel (a pattern must stay one solid). Orientation-following is not applied.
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
        {state.phase === "planning" && <ForgeLoader phase="planning" />}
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

      {state.phase === "building" && (
        <div data-testid="building">
          <ForgeLoader phase="building" />
        </div>
      )}

      {state.phase === "built" && (
        <p className="verification-result right" data-testid="built">
          Built. Measured volume {state.volumeMm3} mm³
          {state.watertight ? ", watertight." : ", NOT watertight — inspect before use."}
        </p>
      )}
      {state.phase === "reference" && (
        <div className="governance-block" data-testid="reference-recorded">
          <p className="verification-result right">
            Reference geometry recorded — no body produced by design.
          </p>
          <p className="governance-note">
            Nothing was executed for {state.opName}: the kernel builds no volume for a
            spatial reference, so none is claimed here. The definition was recorded, and
            it is re-derived from that definition every time the model regenerates.
          </p>
        </div>
      )}
      {state.phase === "failed" && (
        <p className="verification-result wrong" role="alert" data-testid="failure">
          {state.message}
        </p>
      )}
    </section>
  );
}
