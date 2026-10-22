// quickParts — one-click parametric part builders for the workbench.
//
// A Quick Part is a RECIPE: an ordered list of kernel modelling operations,
// each authored as a real feature in the session model (HumanAuthored — the
// user chose to build this part), then replayed feature-attributed by the
// kernel's own regeneration pipeline. Nothing here bypasses the kernel:
// every operation is kernel-validated at authoring time and kernel-planned
// at replay time, and a step that cannot build fails the whole chain with
// the kernel's own error.
//
// Why author→regenerate rather than per-step execution: cut, boolean, hole
// and pattern operations resolve their target/tool bodies by FEATURE
// identity in the geometry document. Only the replay path
// (regenerate_native_model → regenerate_model → execute_feature_with_document)
// attributes produced bodies to their features, so a chained cut can only
// find its target after the features are recorded and the model replayed.
// The replay is the same proven path a saved project takes on reopen.
//
// The undo_snapshot frame taken before the first step makes the whole part
// ONE undo unit: undo removes the part, redo restores it. A failure rolls
// the session back to that frame, so a half-built part is never left behind.

import type { ModellingOperation, Point3, ProfileValue } from "./modelling";
import { circleProfile, rectangleProfile, validateModellingOperation } from "./modelling";
import { parseShapeResult, type ShapeResult } from "../components/engineering/geometry-contract";

export type InvokeFn = <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;

/** One authored feature. `feature` is recipe-local; later steps may reference it. */
export interface QuickPartStep {
  feature: string;
  operation: ModellingOperation;
}

export interface QuickPartRecipe {
  id: string;
  name: string;
  description: string;
  steps: QuickPartStep[];
}

const TWO_PI = Math.PI * 2;

/** Polygon profile through arbitrary 3D model-space points. */
function polygonProfile(points: Point3[]): ProfileValue {
  return { profile: "polygon", points_mm: points };
}

/** Revolve a rectangle (in the XY plane, z=0) around the X axis. */
function revolveRectAroundX(x0: number, x1: number, y0: number, y1: number): ModellingOperation {
  return {
    op: "revolve_active",
    profile: polygonProfile([
      [x0, y0, 0],
      [x1, y0, 0],
      [x1, y1, 0],
      [x0, y1, 0],
    ]),
    axis_origin: [0, 0, 0],
    axis_direction: [1, 0, 0],
    angle_rad: TWO_PI,
  };
}

/** A through hole drilled from the top face at (x, y) down -Z. */
function throughHole(x: number, y: number, topZ: number, radiusMm: number): ModellingOperation {
  return {
    op: "hole_active",
    position: [x, y, topZ],
    direction: [0, 0, -1],
    radius_mm: radiusMm,
    depth_mm: topZ,
    through_all: true,
  };
}

function unionWith(toolFeature: string): ModellingOperation {
  return { op: "boolean_active", kind: "union", tool_feature: toolFeature };
}

/**
 * The built-in catalogue. Every recipe uses only kernel-implemented
 * operations, authored in dependency order (a cut/boolean always comes after
 * the feature it names).
 */
export const QUICK_PART_RECIPES: QuickPartRecipe[] = [
  {
    id: "drilled-plate",
    name: "Drilled Plate",
    description: "120×80×12 mm plate, two Ø20 through holes — the classic mounting plate.",
    steps: [
      { feature: "plate", operation: { op: "extrude_profile", profile: rectangleProfile(120, 80), vector_mm: [0, 0, 12] } },
      { feature: "hole-a", operation: throughHole(30, 40, 12, 10) },
      { feature: "hole-b", operation: throughHole(90, 40, 12, 10) },
    ],
  },
  {
    id: "bearing-block",
    name: "Bearing Block",
    description: "80×50×40 mm block with a Ø24 through bore for a standard bearing.",
    steps: [
      { feature: "block", operation: { op: "extrude_profile", profile: rectangleProfile(80, 50), vector_mm: [0, 0, 40] } },
      { feature: "bore", operation: throughHole(40, 25, 40, 12) },
    ],
  },
  {
    id: "flange",
    name: "Flange",
    description: "Ø80 base plate, Ø30 raised hub, Ø16 centre bore — unioned into one body.",
    // Order matters: the bore must run AFTER the union, because a hole drills
    // the ACTIVE body — boring the plate before the join would let the union
    // pick up the un-bored plate and the finished part would lose its bore.
    steps: [
      { feature: "plate", operation: { op: "extrude_profile", profile: circleProfile(40), vector_mm: [0, 0, 8] } },
      { feature: "hub", operation: { op: "extrude_profile", profile: circleProfile(15, [0, 0, 8]), vector_mm: [0, 0, 30] } },
      { feature: "join", operation: unionWith("plate") },
      { feature: "bore", operation: throughHole(0, 0, 38, 8) },
    ],
  },
  {
    id: "stepped-shaft",
    name: "Stepped Shaft",
    description: "Ø20 × 100 mm shaft with a Ø30 collar — two revolves unioned.",
    steps: [
      { feature: "shaft", operation: revolveRectAroundX(0, 100, 0, 10) },
      { feature: "collar", operation: revolveRectAroundX(30, 40, 0, 15) },
      { feature: "join", operation: unionWith("shaft") },
    ],
  },
  {
    id: "corner-bracket",
    name: "Corner Bracket",
    description: "120×50 base, 80 mm upright wall and a triangular gusset — welded-corner style.",
    steps: [
      {
        feature: "base",
        operation: {
          op: "extrude_profile",
          profile: polygonProfile([
            [0, 0, 0],
            [120, 0, 0],
            [120, 50, 0],
            [0, 50, 0],
          ]),
          vector_mm: [0, 0, 6],
        },
      },
      {
        feature: "wall",
        operation: {
          op: "extrude_profile",
          // XZ-plane profile (y=0, standing up in +Z) extruded across +Y —
          // the profile points are [x, y, z]; a z=0 rectangle here would be
          // flat in XY and extruding it along Y gives a degenerate zero-volume
          // prism (the kernel refuses it: OPERATION_DEGENERATE_RESULT).
          profile: polygonProfile([
            [0, 0, 0],
            [6, 0, 0],
            [6, 0, 80],
            [0, 0, 80],
          ]),
          vector_mm: [0, 50, 0],
        },
      },
      {
        feature: "gusset",
        operation: {
          op: "extrude_profile",
          profile: polygonProfile([
            [0, 0, 0],
            [50, 0, 0],
            [0, 0, 50],
          ]),
          vector_mm: [0, 6, 0],
        },
      },
      { feature: "join-base", operation: unionWith("base") },
      { feature: "join-wall", operation: unionWith("wall") },
    ],
  },
  {
    id: "spacer-tube",
    name: "Spacer Tube",
    description: "Ø32 outside, Ø16 bore, 30 mm long — a revolved sleeve in one feature.",
    steps: [{ feature: "tube", operation: revolveRectAroundX(0, 30, 8, 16) }],
  },
];

// ── Structural checks (shared by the tests and the runner's guard) ─────────

/** Cross-references a step's operation makes to earlier features. */
export function stepReferences(step: QuickPartStep): string[] {
  const op = step.operation as Record<string, unknown>;
  if (typeof op.tool_feature === "string") return [op.tool_feature];
  if (typeof op.target_feature === "string") return [op.target_feature];
  return [];
}

/**
 * Rewrite a step's symbolic feature references (`tool_feature` /
 * `target_feature`) into the actual per-run feature ids. The kernel resolves
 * cross-references against REAL feature ids in the session model — a recipe's
 * local names like "plate" never exist there, so a union authored with the
 * raw symbolic name is (correctly) refused with REFERENCE_INVALIDATED.
 */
export function rewriteFeatureRefs(
  operation: ModellingOperation,
  resolve: (feature: string) => string,
): ModellingOperation {
  const op = operation as Record<string, unknown>;
  if (typeof op.tool_feature === "string") {
    return { ...op, tool_feature: resolve(op.tool_feature) } as ModellingOperation;
  }
  if (typeof op.target_feature === "string") {
    return { ...op, target_feature: resolve(op.target_feature) } as ModellingOperation;
  }
  return operation;
}

/** Validate a recipe's structure; returns human-readable problems. */
export function validateRecipe(recipe: QuickPartRecipe): string[] {
  const problems: string[] = [];
  if (recipe.steps.length === 0) problems.push(`${recipe.id}: a recipe needs at least one step`);
  const seen = new Set<string>();
  recipe.steps.forEach((step, index) => {
    if (step.feature.trim() === "") problems.push(`${recipe.id} step ${index + 1}: empty feature name`);
    if (seen.has(step.feature)) problems.push(`${recipe.id}: duplicate feature name "${step.feature}"`);
    seen.add(step.feature);
    for (const problem of validateModellingOperation(step.operation)) {
      problems.push(`${recipe.id} step ${index + 1} (${step.feature}): ${problem}`);
    }
    for (const ref of stepReferences(step)) {
      if (!seen.has(ref)) {
        problems.push(
          `${recipe.id} step ${index + 1} (${step.feature}): references "${ref}", which is not an earlier feature`,
        );
      }
    }
  });
  return problems;
}

// ── Runner ─────────────────────────────────────────────────────────────────

export type QuickPartProgress =
  | { phase: "capturing" }
  | { phase: "authoring"; step: number; total: number; feature: string }
  | { phase: "regenerating" }
  | { phase: "done" };

export interface QuickPartResult {
  recipeId: string;
  featureIds: string[];
  shape: ShapeResult;
  volumeMm3: number;
  totalMs: number;
}

export class QuickPartError extends Error {
  readonly step?: string;
  readonly rolledBack: boolean;
  constructor(message: string, options: { step?: string; rolledBack: boolean }) {
    super(message);
    this.name = "QuickPartError";
    this.step = options.step;
    this.rolledBack = options.rolledBack;
  }
}

/**
 * Build a Quick Part end-to-end and return the kernel-measured final shape.
 *
 * Sequence: undo frame → author each feature (kernel validates) → replay the
 * session model (kernel regenerates real geometry, feature-attributed).
 * Any failure rolls the session back to the pre-build frame before the error
 * is rethrown, so a failed build cannot leave a partial part behind.
 */
export async function buildQuickPart(
  invoke: InvokeFn,
  recipe: QuickPartRecipe,
  onProgress?: (progress: QuickPartProgress) => void,
): Promise<QuickPartResult> {
  const started = performance.now();
  // Per-run feature ids: two builds of the same recipe must never collide in
  // the session model (author_feature refuses duplicates).
  const run = `${recipe.id}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const featureIds = recipe.steps.map((step) => `qp-${run}-${step.feature}`);

  const rollback = async (): Promise<void> => {
    try {
      await invoke("undo_operation");
    } catch {
      // Rollback is best-effort: the original failure is the one to report.
    }
  };

  await onProgress?.({ phase: "capturing" });
  try {
    await invoke("undo_snapshot", { description: `Quick Part: ${recipe.name}` });
  } catch (reason) {
    throw new QuickPartError(`could not open an undo frame: ${errorText(reason)}`, { rolledBack: false });
  }

  try {
    // Symbolic → real id resolution: a recipe step names its inputs with the
    // recipe-local feature name; the session model only ever sees the
    // per-run feature ids this run authors.
    const resolveRef = (name: string): string => {
      const index = recipe.steps.findIndex((step) => step.feature === name);
      if (index < 0) {
        throw new QuickPartError(`recipe references unknown feature "${name}"`, { rolledBack: true });
      }
      return featureIds[index];
    };

    for (let index = 0; index < recipe.steps.length; index += 1) {
      const step = recipe.steps[index];
      await onProgress?.({ phase: "authoring", step: index + 1, total: recipe.steps.length, feature: step.feature });
      await invoke("author_model_feature", {
        request: {
          feature_id: featureIds[index],
          operation: rewriteFeatureRefs(step.operation, resolveRef),
          ai_proposed: false,
          student_modified: false,
        },
      });
    }

    await onProgress?.({ phase: "regenerating" });
    const nativeModel = await invoke<string>("submission_model_document");
    const shapeRaw = await invoke<string>("regenerate_native_model", { nativeModel });
    const shape = parseShapeResult(shapeRaw);

    await onProgress?.({ phase: "done" });
    return {
      recipeId: recipe.id,
      featureIds,
      shape,
      volumeMm3: shape.volume_mm3,
      totalMs: Math.round(performance.now() - started),
    };
  } catch (reason) {
    await rollback();
    const stepLabel =
      reason instanceof QuickPartError && reason.step ? ` (${reason.step})` : "";
    throw new QuickPartError(`${errorText(reason)}${stepLabel}`, { rolledBack: true });
  }
}

function errorText(reason: unknown): string {
  return reason instanceof Error ? reason.message : String(reason);
}
