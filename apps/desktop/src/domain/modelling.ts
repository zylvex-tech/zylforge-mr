// Modelling operations — the frontend half of the parametric authoring surface.
//
// Pipeline position:
//   authored parameters → `plan_modelling_operation` (KERNEL BINDS) →
//   **user APPROVES** → `execute_geometry_operation` → real measured geometry.
//
// `geometryOperation.ts` covers the natural-language primitive path. This module
// covers the four operations whose parameters cannot be expressed as a sentence: an
// extrusion carries a profile, a blend carries an edge selection, a boolean names
// the feature supplying its tool body.
//
// This file is pure. It builds and validates request payloads and mirrors the
// kernel's own validation so the UI can refuse impossible input before a round
// trip — but the kernel validates again at the native boundary and its answer is
// authoritative. Nothing here mints a hash or a token; those come from Rust.

/** Minimum points for a closed polygon profile — mirrors the kernel constant. */
export const MIN_PROFILE_POINTS = 3;
/** Upper bound on profile complexity — mirrors the kernel constant. */
export const MAX_PROFILE_POINTS = 10_000;

export type Point3 = [number, number, number];

/** A closed planar sketch profile, matching the Rust `ProfileValue` wire shape. */
export type ProfileValue =
  | { profile: "polygon"; points_mm: Point3[] }
  | { profile: "circle"; r_mm: number; normal: Point3 };

/**
 * A durable edge selection, matching the Rust `EdgeSetValue`.
 *
 * There is deliberately no id-based variant: kernel topology ids are transient and
 * must never be persisted as an engineering reference, so an authored selection is
 * always geometric. "Round the top face" is expressed as `at_z`.
 */
export type EdgeSetValue =
  | { edges: "all" }
  | { edges: "at_z"; z_mm: number; tol_mm: number };

export type BooleanKind = "union" | "subtract" | "intersect";

/** The modelling operations, matching the Rust `PlannedOperation` variants. */
export type ModellingOperation =
  | { op: "extrude_profile"; profile: ProfileValue; vector_mm: Point3 }
  | { op: "boolean_active"; kind: BooleanKind; tool_feature: string }
  | { op: "fillet_active"; radius_mm: number; edges: EdgeSetValue }
  | { op: "chamfer_active"; distance_mm: number; edges: EdgeSetValue }
  | { op: "loft_active"; sections: ProfileValue[]; ruled: boolean }
  | { op: "sweep_active"; profile: ProfileValue; spine_points_mm: Point3[] };

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isPoint3(value: unknown): value is Point3 {
  return Array.isArray(value) && value.length === 3 && value.every(isFiniteNumber);
}

/**
 * Validate an authored operation, returning a list of human-readable problems.
 * Empty means "the kernel will accept the shape of this request" — not that the
 * geometry will succeed, which only OCCT can decide.
 */
export function validateModellingOperation(operation: ModellingOperation): string[] {
  const problems: string[] = [];

  switch (operation.op) {
    case "extrude_profile": {
      problems.push(...validateProfile(operation.profile));
      if (!isPoint3(operation.vector_mm)) {
        problems.push("The extrusion direction needs three finite numbers.");
      } else {
        const [x, y, z] = operation.vector_mm;
        const length = Math.sqrt(x * x + y * y + z * z);
        if (length < 0.01) {
          problems.push("The extrusion distance must be at least 0.01 mm.");
        }
      }
      break;
    }
    case "boolean_active": {
      if (operation.tool_feature.trim() === "") {
        problems.push("Choose the feature whose body is used as the cutting tool.");
      }
      break;
    }
    case "fillet_active":
    case "chamfer_active": {
      const size =
        operation.op === "fillet_active" ? operation.radius_mm : operation.distance_mm;
      const label = operation.op === "fillet_active" ? "radius" : "distance";
      if (!isFiniteNumber(size) || size < 0.01) {
        problems.push(`The ${label} must be at least 0.01 mm.`);
      }
      problems.push(...validateEdgeSet(operation.edges));
      break;
    }
    case "loft_active": {
      if (operation.sections.length < 2) {
        problems.push("A loft needs at least 2 cross-sections.");
      }
      for (let i = 0; i < operation.sections.length; i += 1) {
        const sectionProblems = validateProfile(operation.sections[i]);
        for (const p of sectionProblems) {
          problems.push(`Section ${i + 1}: ${p}`);
        }
      }
      break;
    }
    case "sweep_active": {
      problems.push(...validateProfile(operation.profile));
      if (operation.spine_points_mm.length < 2) {
        problems.push("A sweep spine needs at least 2 points.");
      }
      if (!operation.spine_points_mm.every(isPoint3)) {
        problems.push("Every spine point needs three finite coordinates.");
      }
      break;
    }
  }

  return problems;
}

export function validateProfile(profile: ProfileValue): string[] {
  const problems: string[] = [];
  if (profile.profile === "polygon") {
    const points = profile.points_mm;
    if (points.length < MIN_PROFILE_POINTS) {
      problems.push(`A closed profile needs at least ${MIN_PROFILE_POINTS} points.`);
    }
    if (points.length > MAX_PROFILE_POINTS) {
      problems.push(`A profile cannot have more than ${MAX_PROFILE_POINTS} points.`);
    }
    if (!points.every(isPoint3)) {
      problems.push("Every profile point needs three finite coordinates.");
      return problems;
    }
    for (let i = 1; i < points.length; i += 1) {
      if (samePoint(points[i - 1], points[i])) {
        problems.push(`Points ${i} and ${i + 1} are the same; that is a zero-length edge.`);
        break;
      }
    }
    if (points.length >= 2 && samePoint(points[0], points[points.length - 1])) {
      problems.push("The loop closes automatically — do not repeat the first point.");
    }
  } else {
    if (!isFiniteNumber(profile.r_mm) || profile.r_mm < 0.01) {
      problems.push("The circle radius must be at least 0.01 mm.");
    }
    if (!isPoint3(profile.normal)) {
      problems.push("The circle plane normal needs three finite numbers.");
    } else {
      const [x, y, z] = profile.normal;
      if (Math.sqrt(x * x + y * y + z * z) < 1e-9) {
        problems.push("The circle plane normal cannot be a zero vector.");
      }
    }
  }
  return problems;
}

export function validateEdgeSet(edges: EdgeSetValue): string[] {
  if (edges.edges === "all") return [];
  const problems: string[] = [];
  if (!isFiniteNumber(edges.z_mm)) problems.push("The selection plane must be a finite number.");
  if (!isFiniteNumber(edges.tol_mm) || edges.tol_mm <= 0) {
    problems.push("The selection tolerance must be greater than zero.");
  }
  return problems;
}

function samePoint(a: Point3, b: Point3): boolean {
  return (
    Math.abs(a[0] - b[0]) < 1e-9 &&
    Math.abs(a[1] - b[1]) < 1e-9 &&
    Math.abs(a[2] - b[2]) < 1e-9
  );
}

/** A rectangular profile in the XY plane — the most common authored sketch. */
export function rectangleProfile(widthMm: number, heightMm: number): ProfileValue {
  return {
    profile: "polygon",
    points_mm: [
      [0, 0, 0],
      [widthMm, 0, 0],
      [widthMm, heightMm, 0],
      [0, heightMm, 0],
    ],
  };
}

/** A circular profile in the plane whose normal is +Z. */
export function circleProfile(radiusMm: number): ProfileValue {
  return { profile: "circle", r_mm: radiusMm, normal: [0, 0, 1] };
}

/** "The edges lying on this Z plane" — how a top or bottom face is selected. */
export function edgesAtZ(zMm: number, tolMm = 1e-6): EdgeSetValue {
  return { edges: "at_z", z_mm: zMm, tol_mm: tolMm };
}
