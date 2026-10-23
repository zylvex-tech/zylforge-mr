// quickPartsParametric — parametric schemas and recipe builders.
//
// Every recipe is a function of its dimensions. The UI binds inputs to these
// params and calls the builder to regenerate the recipe, then passes it to
// the existing `buildQuickPart` runner. No new runner code is needed — only
// the parametric schemas.
//
// Why parameterize: the user wants to edit a plate's width, a tube's
// length, or a flange's bore radius before clicking "Build". The parametric
// layer is a thin wrapper that maps UI inputs → recipe steps.

import type { ModellingOperation, Point3, ProfileValue } from "./modelling";
import { circleProfile, rectangleProfile, validateModellingOperation } from "./modelling";
import { QuickPartRecipe } from "./quickParts";

// Re-export QuickPartRecipe for downstream consumers
export type { QuickPartRecipe };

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

// ── Drilled Plate ─────────────────────────────────────────────────────────────

export interface DrilledPlateParams {
  plateW: number;  // 120
  plateH: number;  // 80
  plateT: number;  // 12
  hole1X: number;  // 30
  hole1Y: number;  // 40
  hole1R: number;  // 10
  hole2X: number;  // 90
  hole2Y: number;  // 40
  hole2R: number;  // 10
}

export function buildDrilledPlate(p: DrilledPlateParams): QuickPartRecipe {
  return {
    id: "drilled-plate",
    name: `Drilled Plate (${p.plateW}×${p.plateH}×${p.plateT}, Ø${p.hole1R}×${p.hole2R})`,
    description: `Plate with two Ø${p.hole1R} holes at (${p.hole1X},${p.hole1Y}) and (${p.hole2X},${p.hole2Y})`,
    steps: [
      {
        feature: "plate",
        operation: { op: "extrude_profile", profile: rectangleProfile(p.plateW, p.plateH), vector_mm: [0, 0, p.plateT] },
      },
      { feature: "hole-a", operation: throughHole(p.hole1X, p.hole1Y, p.plateT, p.hole1R) },
      { feature: "hole-b", operation: throughHole(p.hole2X, p.hole2Y, p.plateT, p.hole2R) },
    ],
  };
}

// ── Bearing Block ─────────────────────────────────────────────────────────────

export interface BearingBlockParams {
  blockW: number;  // 80
  blockH: number;  // 50
  blockT: number;  // 40
  boreX: number;   // 40
  boreY: number;   // 25
  boreR: number;   // 12
}

export function buildBearingBlock(p: BearingBlockParams): QuickPartRecipe {
  return {
    id: "bearing-block",
    name: `Bearing Block (${p.blockW}×${p.blockH}×${p.blockT}, Ø${p.boreR} bore)`,
    description: `Block with a Ø${p.boreR} through bore at (${p.boreX},${p.boreY})`,
    steps: [
      {
        feature: "block",
        operation: { op: "extrude_profile", profile: rectangleProfile(p.blockW, p.blockH), vector_mm: [0, 0, p.blockT] },
      },
      { feature: "bore", operation: throughHole(p.boreX, p.boreY, p.blockT, p.boreR) },
    ],
  };
}

// ── Flange ───────────────────────────────────────────────────────────────────

export interface FlangeParams {
  baseR: number;    // 40
  hubR: number;     // 15
  hubH: number;     // 30
  boreR: number;    // 8
}

export function buildFlange(p: FlangeParams): QuickPartRecipe {
  return {
    id: "flange",
    name: `Flange (Ø${p.baseR} base, Ø${p.hubR} hub, Ø${p.boreR} bore)`,
    description: `Ø${p.baseR} base plate, Ø${p.hubR} raised hub, Ø${p.boreR} centre bore`,
    steps: [
      {
        feature: "plate",
        operation: { op: "extrude_profile", profile: circleProfile(p.baseR), vector_mm: [0, 0, p.baseR * 0.2] },
      },
      {
        feature: "hub",
        operation: { op: "extrude_profile", profile: circleProfile(p.hubR, [0, 0, p.baseR * 0.2]), vector_mm: [0, 0, p.hubH] },
      },
      { feature: "join", operation: unionWith("plate") },
      { feature: "bore", operation: throughHole(0, 0, p.baseR * 0.2 + p.hubH, p.boreR) },
    ],
  };
}

// ── Stepped Shaft ─────────────────────────────────────────────────────────────

export interface SteppedShaftParams {
  shaftL: number;   // 100
  shaftR: number;   // 10
  collarStart: number;  // 30
  collarR: number;  // 15
}

export function buildSteppedShaft(p: SteppedShaftParams): QuickPartRecipe {
  return {
    id: "stepped-shaft",
    name: `Stepped Shaft (Ø${p.shaftR}×${p.shaftL} + Ø${p.collarR} collar at ${p.collarStart})`,
    description: `Ø${p.shaftR}×${p.shaftL} shaft with a Ø${p.collarR} collar at ${p.collarStart}`,
    steps: [
      { feature: "shaft", operation: revolveRectAroundX(0, p.shaftL, 0, p.shaftR) },
      {
        feature: "collar",
        operation: revolveRectAroundX(p.collarStart, p.collarStart + p.shaftR * 2, 0, p.collarR),
      },
      { feature: "join", operation: unionWith("shaft") },
    ],
  };
}

// ── Corner Bracket ───────────────────────────────────────────────────────────

export interface CornerBracketParams {
  baseW: number;    // 120
  baseH: number;    // 50
  baseT: number;    // 6
  wallT: number;    // 6
  wallH: number;    // 80
  wallZ: number;    // 0 (XZ-plane, standing up)
  gussetW: number;  // 50
  gussetH: number;  // 50
  gussetT: number;  // 6
}

export function buildCornerBracket(p: CornerBracketParams): QuickPartRecipe {
  return {
    id: "corner-bracket",
    name: `Corner Bracket (${p.baseW}×${p.baseH} base, ${p.wallH} mm wall)`,
    description: `Base, upright wall and triangular gusset — welded-corner style`,
    steps: [
      {
        feature: "base",
        operation: {
          op: "extrude_profile",
          profile: polygonProfile([
            [0, 0, 0],
            [p.baseW, 0, 0],
            [p.baseW, p.baseH, 0],
            [0, p.baseH, 0],
          ]),
          vector_mm: [0, 0, p.baseT],
        },
      },
      {
        feature: "wall",
        operation: {
          op: "extrude_profile",
          profile: polygonProfile([
            [0, 0, p.wallZ],
            [p.wallT, 0, p.wallZ],
            [p.wallT, 0, p.wallZ + p.wallH],
            [0, 0, p.wallZ + p.wallH],
          ]),
          vector_mm: [0, p.baseH, 0],
        },
      },
      {
        feature: "gusset",
        operation: {
          op: "extrude_profile",
          profile: polygonProfile([
            [0, 0, p.wallZ],
            [p.gussetW, 0, p.wallZ],
            [0, 0, p.wallZ + p.gussetH],
          ]),
          vector_mm: [0, p.wallT, 0],
        },
      },
      { feature: "join-base", operation: unionWith("base") },
      { feature: "join-wall", operation: unionWith("wall") },
    ],
  };
}

// ── Spacer Tube ─────────────────────────────────────────────────────────────

export interface SpacerTubeParams {
  outerR: number;   // 16
  innerR: number;   // 8
  length: number;   // 30
}

export function buildSpacerTube(p: SpacerTubeParams): QuickPartRecipe {
  return {
    id: "spacer-tube",
    name: `Spacer Tube (Ø${p.outerR}/Ø${p.innerR} × ${p.length})`,
    description: `Revolved sleeve with Ø${p.outerR} outside and Ø${p.innerR} bore`,
    steps: [
      {
        feature: "tube",
        operation: revolveRectAroundX(0, p.length, p.innerR, p.outerR),
      },
    ],
  };
}

// ── Parametric Recipe Registry ───────────────────────────────────────────────

export type QuickPartParams =
  | DrilledPlateParams
  | BearingBlockParams
  | FlangeParams
  | SteppedShaftParams
  | CornerBracketParams
  | SpacerTubeParams;

export type QuickPartBuilder = (p: QuickPartParams) => QuickPartRecipe;

export const QUICK_PART_PARAMETRIC: Record<string, QuickPartBuilder> = {
  "drilled-plate": buildDrilledPlate as QuickPartBuilder,
  "bearing-block": buildBearingBlock as QuickPartBuilder,
  flange: buildFlange as QuickPartBuilder,
  "stepped-shaft": buildSteppedShaft as QuickPartBuilder,
  "corner-bracket": buildCornerBracket as QuickPartBuilder,
  "spacer-tube": buildSpacerTube as QuickPartBuilder,
};

/** Validate a parametric recipe's structure; returns human-readable problems. */
export function validateParametricRecipe(recipe: QuickPartRecipe): string[] {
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
  });
  return problems;
}
