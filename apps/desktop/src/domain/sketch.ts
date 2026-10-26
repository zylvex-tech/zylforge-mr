// Sketch domain — the frontend half of the 2D constraint solver.
//
// Provides TypeScript types that mirror the kernel's `sketch` module and the
// IPC wrapper for solving constraints natively. The kernel solver uses
// Newton-Raphson with Levenberg-Marquardt damping for robust convergence.

import { invoke } from "@tauri-apps/api/core";

export type SketchPointId = number;
export type SketchEdgeId = number;

/**
 * Wave D1.1: below this centre-to-endpoint distance an arc cannot define a
 * sweep and is treated as degenerate. Matches the kernel's `ARC_DEGENERATE_EPS`,
 * so the frontend and the solver agree on what "degenerate" means rather than
 * each applying its own tolerance.
 */
export const ARC_DEGENERATE_EPS = 1e-12;

/** A 2D point in the sketch, matching the Rust `SketchPoint` struct. */
export type SketchSolverPoint = {
  id: SketchPointId;
  x: number;
  y: number;
};

/** A line segment between two points, matching the Rust `SketchEdge` struct. */
export type SketchSolverEdge = {
  id: SketchEdgeId;
  start: SketchPointId;
  end: SketchPointId;
};

/** A circle defined by center point and a point on the circumference, matching Rust `SketchCircle`. */
export type SketchSolverCircle = {
  id: SketchEdgeId;
  center: SketchPointId;
  rim_point: SketchPointId;
};

/**
 * A circular arc, matching Rust `SketchArc` (Wave D1.1).
 *
 * Deliberately has NO `radius` field, mirroring the kernel: the radius is
 * derived as `|start − center|` so geometry and dimension can never disagree.
 * A `Radius` constraint on an arc is a geometric acceptance condition against
 * that derived value, not a stored field. See `SketchSolverConstraint.Radius`.
 *
 * `ccw` is the sweep sense. For DISTINCT endpoints it alone determines the
 * directed sweep, so a major (>180°) arc needs no extra persisted field.
 */
export type SketchSolverArc = {
  id: SketchEdgeId;
  center: SketchPointId;
  start: SketchPointId;
  end: SketchPointId;
  ccw: boolean;
};

/** Geometric constraints matching the Rust `SketchConstraint` enum. */
export type SketchSolverConstraint =
  | { Horizontal: SketchPointId }
  | { Vertical: SketchPointId }
  | { Coincident: [SketchPointId, SketchPointId] }
  | { Tangent: [SketchEdgeId, SketchEdgeId] }
  | { Parallel: [SketchEdgeId, SketchEdgeId] }
  | { Perpendicular: [SketchEdgeId, SketchEdgeId] }
  | { Distance: [SketchPointId, SketchPointId, number] }
  | { EqualLength: [SketchEdgeId, SketchEdgeId] }
  | { FixPoint: [SketchPointId, number, number] }
  | { EdgeHorizontal: SketchEdgeId }
  | { EdgeVertical: SketchEdgeId }
  | { Angle: [SketchEdgeId, SketchEdgeId, number] }
  | { Radius: [SketchEdgeId, number] }
  | { Diameter: [SketchEdgeId, number] }
  // ── Wave D1.2 ────────────────────────────────────────────────────────────
  // These four are two-equation conditions (two residual rows each), not one.
  // The kernel enforces both; the frontend only has to name them correctly.
  | { Concentric: [SketchEdgeId, SketchEdgeId] }
  | { Collinear: [SketchEdgeId, SketchEdgeId] }
  | { Midpoint: [SketchPointId, SketchEdgeId] }
  | { Symmetric: [SketchPointId, SketchPointId, SketchEdgeId] }
  // ── Wave D1.4 closure (SKETCH-021) ───────────────────────────────────────
  // Pattern instance linkage: rigid transform per corresponding point pair,
  // two residual rows each, created by the kernel's pattern primitives.
  | {
      PatternOffset: { source: SketchPointId; target: SketchPointId; dx: number; dy: number };
    }
  | {
      PatternRotation: {
        source: SketchPointId;
        target: SketchPointId;
        center_x: number;
        center_y: number;
        angle_rad: number;
      };
    };

// ── Wave D1.2 / SKETCH-041: conflict identification ───────────────────────
//
// Everything below mirrors kernel types. It carries NO degrees of freedom and
// makes NO whole-sketch health claim: naming a provable contradiction between
// two specific constraints is the whole of what D1.2 claims, and global
// over/under-constrained classification is D1.3 (SKETCH-039/040).

/**
 * How two constraints relate, when the kernel can PROVE the relation from the
 * constraints themselves. Every value except `duplicate` is a contradiction: no
 * arrangement of points satisfies both at once.
 */
export type SketchConflictKind =
  /** Two `FixPoint` constraints on one point at different coordinates. */
  | "conflicting_fix"
  /**
   * The same measured quantity on the same entities with different values —
   * `Distance`, `Radius`, `Diameter` or `Angle`. Also covers the cross-kind case
   * `Radius(e, r)` against `Diameter(e, d)` where `d !== 2r`, which a
   * same-variant comparison would miss.
   */
  | "conflicting_dimension"
  /** Mutually exclusive orientations: one edge both horizontal and vertical, or one pair both parallel and perpendicular. */
  | "conflicting_orientation"
  /**
   * The identical constraint twice. Satisfiable, just redundant — kept separate
   * so a UI that refuses "any finding" does not block a harmless repeat.
   */
  | "duplicate";

/**
 * A provable relationship between two constraints.
 *
 * `existing` and `candidate` are INDICES into the submitted `constraints` array.
 * Indices rather than a constraint id: the kernel's constraint schema has no id
 * field, and inventing one would be a schema change belonging to another wave.
 * `existingType` / `candidateType` are stable variant names (`"distance"`,
 * `"concentric"`, …) so a caller can label the pair without parsing display text.
 */
export type SketchConflict = {
  existing: number;
  candidate: number;
  kind: SketchConflictKind;
  existing_type: string;
  candidate_type: string;
};

/**
 * Why a constraint cannot be applied at all. Mirrors the kernel's
 * `ConstraintViolation`.
 *
 * A typed union rather than a message string, so a UI can react per cause: a
 * dangling reference is a user-selection problem, whereas `non_finite_value` is
 * an input-parse problem. Neither is "the solver failed".
 */
export type SketchConstraintViolation =
  | { kind: "unknown_point"; point: SketchPointId }
  | { kind: "unknown_edge"; edge: SketchEdgeId }
  /** A line segment that referenced its start or end but the segment itself is not present. */
  | { kind: "dangling_edge"; edge: SketchEdgeId }
  /** Applied to an entity that is not a straight line (e.g. a circle). */
  | { kind: "not_a_line_entity"; edge: SketchEdgeId }
  /** Applied to an entity that is not round (e.g. a line). */
  | { kind: "not_a_round_entity"; edge: SketchEdgeId }
  /** A NaN or infinite value reached the kernel. */
  | { kind: "non_finite_value"; value: string }
  /** The constraint would be trivially satisfied by a degenerate reference (e.g. a zero-length symmetry axis). */
  | { kind: "degenerate_scope"; detail: string };

/** The single action the UI should take for a candidate constraint. */
export type SketchConflictVerdict =
  /** Applicable and provably consistent with everything already present. */
  | "allow"
  /** Applicable and satisfiable, but it repeats something already there. Allowed; worth telling the user. */
  | "redundant"
  /** Must not be applied: it cannot be applied at all, or it provably contradicts an existing constraint. */
  | "blocked";

/** Request for the pre-commit conflict probe (Wave D1.2 / SKETCH-043). */
export type SketchProbeRequest = SketchSolveRequest & {
  /** The constraint the caller intends to add. */
  candidate: SketchSolverConstraint;
};

/** Result of the pre-commit conflict probe. */
export type SketchProbeResult = {
  verdict: SketchConflictVerdict;
  /** Why the constraint cannot be applied at all, when it cannot. */
  violation: SketchConstraintViolation | null;
  /** Relationships between the candidate and existing constraints, including satisfiable duplicates. */
  findings: SketchConflict[];
  /** Provable conflicts already present in the sketch, independent of the candidate. */
  existing_conflicts: SketchConflict[];
};

/**
 * Stable prefix on an IPC error string that carries a TYPED constraint rejection
 * rather than prose. Mirrors the Rust `CONSTRAINT_REJECTED_PREFIX`; the whole
 * IPC error channel is a string, so a structured refusal travels as JSON inside
 * it. Kept in one exported constant so the canvas never hand-writes the token.
 */
export const CONSTRAINT_REJECTED_PREFIX = "SKETCH_CONSTRAINT_REJECTED:";

/** A typed constraint rejection decoded from an IPC error string. */
export type SketchConstraintRejection = {
  constraint_index: number;
  constraint_type: string;
  violation: SketchConstraintViolation;
};

/**
 * Decode a typed constraint rejection from an IPC error message.
 *
 * Returns `null` for ANY other error. That asymmetry is deliberate: an unrelated
 * failure must be shown as itself, never reinterpreted as "your constraint is
 * wrong", which would send the user hunting for a problem they do not have.
 */
export function parseConstraintRejection(message: string): SketchConstraintRejection | null {
  if (!message.startsWith(CONSTRAINT_REJECTED_PREFIX)) return null;
  try {
    const parsed = JSON.parse(message.slice(CONSTRAINT_REJECTED_PREFIX.length)) as Partial<SketchConstraintRejection>;
    // Require the discriminating fields: a JSON blob that merely parses is not
    // proof it is a rejection.
    if (
      typeof parsed.constraint_index !== "number" ||
      typeof parsed.constraint_type !== "string" ||
      !parsed.violation ||
      typeof parsed.violation.kind !== "string"
    ) {
      return null;
    }
    return parsed as SketchConstraintRejection;
  } catch {
    return null;
  }
}

/** Input payload for the kernel sketch solver. */
export type SketchSolveRequest = {
  points: SketchSolverPoint[];
  edges: SketchSolverEdge[];
  circles: SketchSolverCircle[];
  /**
   * Wave D1.1 arcs. Always sent (possibly empty) so the wire shape is stable;
   * the Rust side also carries `#[serde(default)]`, so a pre-D1 payload with no
   * `arcs` key still deserializes rather than erroring.
   */
  arcs: SketchSolverArc[];
  constraints: SketchSolverConstraint[];
  /** D1.5 / SKETCH-013: associative projection relations (kernel ids). */
  projections?: { projected: number; source: number }[];
  max_iterations?: number;
  tolerance?: number;
};

/**
 * Solver-state classification from the kernel's Jacobian-rank diagnostics.
 *
 * Wave D1.3 taxonomy — the states are deliberately NOT collapsible:
 * REDUNDANT ≠ CONFLICTING, SOLVER FAILURE ≠ OVER-CONSTRAINED, and
 * NO EVIDENCE ≠ FULLY CONSTRAINED. The kernel owns every verdict here; the
 * frontend only renders it.
 */
export type SketchSolverStatus =
  | { status: "fully_constrained" }
  | { status: "under_constrained"; dof: number }
  | { status: "over_constrained" }
  | { status: "conflicting" }
  /** Iterations exhausted while the solver was still progressing — a solver failure, not a property of the constraints. */
  | { status: "non_converged" }
  /** Non-finite geometry/residuals: no mathematical verdict is possible. */
  | { status: "indeterminate" };

/** Result from the kernel sketch solver. */
export type SketchSolveResult = {
  converged: boolean;
  iterations: number;
  max_residual: number;
  /** Remaining degrees of freedom at the solution — Jacobian rank evidence, not constraint counting. */
  dof: number;
  status: SketchSolverStatus;
  /**
   * Wave D1.3 / SKETCH-039: Jacobian rank over the FREE variables at the exit
   * point. Optional so pre-D1.3 payloads stay typed — absent means no
   * evidence, which is NOT the same as zero.
   */
  rank?: number;
  /**
   * Wave D1.3 / SKETCH-040: dependent-equation count (REDUNDANT evidence).
   * Optional so pre-D1.3 payloads stay typed; absent means no evidence.
   */
  redundant_rows?: number;
  /**
   * Wave D1.3 / SKETCH-041 remainder: authored indices of constraints
   * unsatisfied at the exit point. Optional so pre-D1.3 payloads stay typed;
   * absent means no evidence.
   */
  unsatisfied_constraints?: number[];
  /** Updated point positions after solving (same order as input). */
  points: SketchSolverPoint[];
  /**
   * Wave D1.2 / SKETCH-041: provable conflict/redundancy pairs found in the
   * submitted constraint set. Always populated, not only on failure, so a UI can
   * warn about a redundant dimension before the user meets it elsewhere.
   *
   * NOT a whole-sketch health claim and carries no DOF. A `duplicate` entry is
   * satisfiable; the other kinds are contradictions.
   */
  conflicts: SketchConflict[];
};

/**
 * A canvas entity the kernel solver could not represent. The conversion bridge
 * reports these explicitly instead of silently dropping them, so a sketch
 * containing geometry the kernel cannot handle can never be presented as fully
 * kernel-verified merely because the supported subset solved.
 */
export type UnsupportedSketchEntity = {
  id: string;
  type: "arc" | "spline" | "ellipse";
  reason: string;
  /**
   * Why this entity was excluded (Wave D1.1). Optional so pre-D1 callers that
   * construct this type by hand stay valid.
   *
   * - `"unsupported"` — the kernel cannot represent this KIND of entity at all
   *   (currently only splines).
   * - `"degenerate"` — the kernel CAN represent this kind, but THIS instance is
   *   geometrically unrepresentable: an arc with coincident endpoints (the sweep
   *   is undetermined — full circle or zero sweep) or an arc collapsed onto its
   *   centre (derived radius 0). These are refused, never reinterpreted; a full
   *   circle remains a `circle` segment.
   */
  reasonCode?: "unsupported" | "degenerate" | "axes_unconstrained";
};

/**
 * AUTHORITATIVE kernel evidence for a sketch: the result of an actual
 * `sketch_solve` IPC call plus the conversion bridge's unsupported-entity
 * report. The canvas must never fabricate this — no IPC, no kernel evidence.
 * `unsupported.length > 0` demotes the verification label to
 * PARTIAL / UNSUPPORTED KERNEL GEOMETRY even when the kernel subset solved.
 */
export type KernelSketchDiagnostics = {
  converged: boolean;
  dof: number;
  status: SketchSolverStatus;
  iterations: number;
  max_residual: number;
  /** Entities the kernel could not represent; they did NOT participate in the solve. */
  unsupported: UnsupportedSketchEntity[];
  /**
   * Wave D1.2: provable conflict pairs from the kernel. Optional so
   * pre-D1.2 callers that build this type by hand stay valid — a missing field
   * means "no evidence", which is NOT the same as "none found", so consumers
   * must read this through `kernelConflictSummary` rather than assuming.
   */
  conflicts?: SketchConflict[];
  /**
   * Wave D1.3 / SKETCH-039: Jacobian rank over the free variables. Optional;
   * absent means no evidence, which is NOT the same as zero.
   */
  rank?: number;
  /**
   * Wave D1.3 / SKETCH-040: dependent-equation count (redundancy evidence).
   * Optional; absent means no evidence.
   */
  redundant_rows?: number;
  /**
   * Wave D1.3 / SKETCH-041 remainder: authored indices of constraints
   * unsatisfied at the exit point. Optional; absent means no evidence.
   */
  unsatisfied_constraints?: number[];
};

/**
 * One-line summary of provable constraint conflicts, for the status bar.
 *
 * Returns `null` when there is no conflict evidence at all, so a caller can
 * distinguish "the kernel proved nothing" from "the kernel found nothing" and
 * must not print a confident all-clear for the former.
 */
export function kernelConflictSummary(kd: KernelSketchDiagnostics): string | null {
  if (!kd.conflicts) return null;
  const contradictions = kd.conflicts.filter((c) => c.kind !== "duplicate");
  const duplicates = kd.conflicts.length - contradictions.length;
  if (contradictions.length === 0 && duplicates === 0) return null;

  const parts: string[] = [];
  if (contradictions.length > 0) {
    // Name the first pair by index AND variant, so the report identifies a
    // specific constraint pair rather than a count the user cannot act on.
    const first = contradictions[0]!;
    parts.push(
      `${contradictions.length} conflicting constraint pair(s); first: ` +
        `#${first.existing} ${first.existing_type} vs #${first.candidate} ${first.candidate_type}`,
    );
  }
  if (duplicates > 0) {
    parts.push(`${duplicates} redundant duplicate(s)`);
  }
  return parts.join("; ");
}

/**
 * The display label for kernel evidence. Unsupported geometry demotes the
 * verdict: a solve over a subset is not a verification of the whole sketch.
 *
 * Wave D1.3: ANY status the frontend does not recognise falls through to
 * INDETERMINATE. NO EVIDENCE is never rendered as FULLY CONSTRAINED.
 */
export function kernelStatusLabel(kd: KernelSketchDiagnostics): string {
  if (kd.unsupported.length > 0) {
    return "PARTIAL — UNSUPPORTED KERNEL GEOMETRY";
  }
  switch (kd.status.status) {
    case "fully_constrained":
      return "FULLY CONSTRAINED";
    case "under_constrained":
      return `UNDER CONSTRAINED — DOF: ${kd.status.dof}`;
    case "over_constrained":
      return "OVER CONSTRAINED";
    case "conflicting":
      return "CONFLICTING CONSTRAINTS";
    case "non_converged":
      return "SOLVER DID NOT CONVERGE";
    case "indeterminate":
      return "INDETERMINATE — NO KERNEL VERDICT";
    default:
      // An unrecognised status is missing evidence by definition. Rendering
      // it as anything affirmative would fabricate a verdict the kernel
      // never gave.
      return "INDETERMINATE — NO KERNEL VERDICT";
  }
}

/** One-line plain summary for the status bar, from real IPC evidence only. */
export function kernelStatusDetail(kd: KernelSketchDiagnostics): string {
  // -1.0 is the documented NOT-COMPUTABLE sentinel for a non-finite residual
  // (an `indeterminate` solve); JSON cannot carry NaN.
  const verdict = !kd.converged && kd.status.status === "indeterminate"
    ? "no verdict possible: the residual is not computable"
    : kd.converged
      ? `converged in ${kd.iterations} iterations (residual ${kd.max_residual.toExponential(2)})`
      : `did not converge after ${kd.iterations} iterations (residual ${kd.max_residual.toExponential(2)})`;
  const unsupported = kd.unsupported.length > 0
    ? `; ${kd.unsupported.length} unsupported entity(ies) excluded from the solve`
    : "";
  // Set-level evidence (Wave D1.3 / SKETCH-041 remainder): unsatisfied
  // constraints with NO pairwise cause means the inconsistency involves the
  // set. Never rendered as a health claim, and never as a single guilty pair.
  const pairwise = kd.conflicts
    ? kd.conflicts.filter((c) => c.kind !== "duplicate")
    : undefined;
  const setLevel =
    kd.unsatisfied_constraints && kd.unsatisfied_constraints.length > 0 && pairwise && pairwise.length === 0
      ? `; jointly unsatisfied: ${kd.unsatisfied_constraints.map((i) => `#${i}`).join(", ")} (no pairwise cause)`
      : "";
  const redundancy =
    kd.redundant_rows && kd.redundant_rows > 0
      ? `; ${kd.redundant_rows} redundant constraint row(s)`
      : "";
  return `${verdict}${unsupported}${redundancy}${setLevel}`;
}

/**
 * Solve a 2D sketch constraint system on the kernel's Newton-Raphson solver.
 *
 * This is the single IPC bridge for sketch solving; the canvas and any other
 * surface should call this rather than invoking `sketch_solve` directly, so the
 * wire contract lives in one place.
 */
export async function solveSketch(request: SketchSolveRequest): Promise<SketchSolveResult> {
  const resultJson = await invoke<string>("sketch_solve", {
    inputJson: JSON.stringify(request),
  });
  return JSON.parse(resultJson) as SketchSolveResult;
}

/**
 * Wave D1.2 / SKETCH-043: ask the kernel whether a candidate constraint may be
 * added, BEFORE it is added.
 *
 * Runs no solve and computes no DOF. The verdict comes from the constraints
 * themselves, so it is reproducible evidence rather than a numeric artefact of
 * wherever the geometry currently sits — which is what makes it safe to gate an
 * edit on. Callers must treat `blocked` as a refusal and `redundant` as a
 * warning; neither is a substitute for solving.
 */
export async function probeSketchConstraint(
  request: SketchProbeRequest,
): Promise<SketchProbeResult> {
  const resultJson = await invoke<string>("sketch_probe_constraint", {
    inputJson: JSON.stringify(request),
  });
  return JSON.parse(resultJson) as SketchProbeResult;
}

/**
 * Convert the interactive SketchCanvas document to a kernel-compatible
 * solve request. This bridges the canvas's string-keyed entities to the
 * kernel's numeric PointId/EdgeId scheme.
 *
 * Entities the kernel cannot represent (splines), and round entities that are
 * geometrically unrepresentable (a degenerate arc), are reported in
 * `unsupported` rather than silently omitted: a solve that excludes geometry
 * must say so, or the resulting status would overstate what was verified.
 */
export function canvasDocToSolveRequest(
  doc: import("../components/engineering/SketchCanvas").SketchDocument,
): {
  request: SketchSolveRequest;
  unsupported: UnsupportedSketchEntity[];
  /**
   * Wave D1.2: canvas id → kernel id maps, as built by THIS walk.
   *
   * Exposed so a caller that needs to name a kernel constraint — the SKETCH-043
   * probe, which must submit a candidate in the kernel's id space — cannot be
   * tempted to re-derive the numbering. Re-deriving it is not merely duplicated
   * work: the counters skip SPLINES entirely and skip DEGENERATE arcs without
   * consuming an id, so a second implementation silently disagrees with this one
   * the moment a sketch contains either, and the disagreement shows up as a
   * constraint bound to the wrong entity.
   */
  pointIds: Map<string, SketchPointId>;
  edgeIds: Map<string, SketchEdgeId>;
  /**
   * Wave D1.4: canvas constraint index per kernel constraint index, aligned
   * with `request.constraints`. See the return-value note below.
   */
  constraintRefs: number[];
} {
  const unsupported: UnsupportedSketchEntity[] = [];
  const pointIdMap = new Map<string, number>();
  const points: SketchSolverPoint[] = doc.points.map((p, i) => {
    pointIdMap.set(p.id, i);
    return { id: i, x: p.x, y: p.y };
  });

  const edgeIdMap = new Map<string, number>();
  const edges: SketchSolverEdge[] = [];
  const circles: SketchSolverCircle[] = [];
  const arcs: SketchSolverArc[] = [];
  /**
   * ONE shared counter across lines, circles and arcs. These three kinds all
   * occupy the kernel's single `EdgeId` namespace (the kernel resolves `Radius`,
   * `Tangent` and `InternalTangent` against circles and arcs through one
   * lookup), so separate per-kind counters would let a line and a circle both
   * claim `EdgeId(0)` and silently bind a constraint to the wrong entity.
   */
  let edgeIdx = 0;

  for (const seg of doc.segments) {
    if (seg.type === "line" || seg.type === "projected_line") {
      const start = pointIdMap.get(seg.p1);
      const end = pointIdMap.get(seg.p2);
      if (start !== undefined && end !== undefined) {
        edges.push({ id: edgeIdx, start, end });
        edgeIdMap.set(seg.id, edgeIdx);
        edgeIdx++;
      }
    } else if (seg.type === "circle") {
      const center = pointIdMap.get(seg.center);
      if (center !== undefined) {
        // For circles, the rim point is implicit — we use the same point
        // index as a placeholder; the kernel uses the radius constraint
        // to compute the actual rim position. We still need a distinct
        // rim point ID for the kernel's SketchCircle struct.
        // Create a synthetic rim point at the radius distance along +X axis.
        const rimPointIdx = points.length;
        points.push({
          id: rimPointIdx,
          x: doc.points[center].x + seg.radius,
          y: doc.points[center].y,
        });
        circles.push({
          id: edgeIdx,
          center,
          rim_point: rimPointIdx,
        });
        edgeIdMap.set(seg.id, edgeIdx);
        edgeIdx++;
      }
    } else if (seg.type === "arc") {
      const center = pointIdMap.get(seg.center);
      const start = pointIdMap.get(seg.start);
      const end = pointIdMap.get(seg.end);
      if (center === undefined || start === undefined || end === undefined) {
        unsupported.push({
          id: seg.id,
          type: "arc",
          reasonCode: "degenerate",
          reason:
            "this arc references a point that is not in the sketch, so its centre and sweep are unknown; it did not participate in the solve",
        });
        continue;
      }
      // Refuse a degenerate arc rather than reinterpret it. `start == end`
      // leaves the sweep undetermined (full circle, or zero sweep — two
      // incompatible readings of the same data), and a start coincident with
      // the centre derives radius 0. A full circle belongs to a `circle`
      // segment; silently accepting either case would let a sketch claim kernel
      // verification for geometry the solver never actually represented.
      const c = doc.points[center]!;
      const s = doc.points[start]!;
      const e = doc.points[end]!;
      const coincident = Math.hypot(s.x - e.x, s.y - e.y) <= ARC_DEGENERATE_EPS;
      if (coincident) {
        unsupported.push({
          id: seg.id,
          type: "arc",
          reasonCode: "degenerate",
          reason:
            "this arc has coincident start and end points, which leaves its sweep undetermined (a full circle or a zero sweep are incompatible readings); it was refused rather than reinterpreted — use a circle segment for a full circle",
        });
        continue;
      }
      if (Math.hypot(s.x - c.x, s.y - c.y) <= ARC_DEGENERATE_EPS) {
        unsupported.push({
          id: seg.id,
          type: "arc",
          reasonCode: "degenerate",
          reason:
            "this arc's start point is coincident with its centre, which derives radius 0; it was refused rather than reinterpreted",
        });
        continue;
      }
      // The canvas arc type is unchanged by D1.1 (`clockwise`), so the mapping
      // to the kernel's `ccw` lives here at a single tested boundary.
      arcs.push({
        id: edgeIdx,
        center,
        start,
        end,
        ccw: !seg.clockwise,
      });
      edgeIdMap.set(seg.id, edgeIdx);
      edgeIdx++;
    } else if (seg.type === "spline") {
      unsupported.push({
        id: seg.id,
        type: "spline",
        reasonCode: "unsupported",
        reason:
          "the kernel solver represents lines, circles and arcs only; this spline did not participate in the solve",
      });
    } else if (seg.type === "ellipse") {
      // SKETCH-007: the ellipse's CENTRE is an ordinary solver point and
      // fully participates; its semi-axes are numeric entity parameters the
      // solver does not constrain. That boundary is stated, not hidden —
      // a solve verdict never claims the axes were verified.
      unsupported.push({
        id: seg.id,
        type: "ellipse",
        reasonCode: "axes_unconstrained",
        reason:
          "the ellipse centre participates in the solve as a point; its semi-major and semi-minor axes are numeric parameters the solver does not constrain",
      });
    }
  }

  const constraints: SketchSolverConstraint[] = [];
  const constraintRefs: number[] = [];
  let constraintIdx = 0;
  for (const c of doc.constraints) {
    const before = constraints.length;
    switch (c.type) {
      case "horizontal": {
        const eId = edgeIdMap.get(c.segmentId);
        if (eId !== undefined) constraints.push({ EdgeHorizontal: eId });
        break;
      }
      case "vertical": {
        const eId = edgeIdMap.get(c.segmentId);
        if (eId !== undefined) constraints.push({ EdgeVertical: eId });
        break;
      }
      case "coincident": {
        const p1 = pointIdMap.get(c.p1);
        const p2 = pointIdMap.get(c.p2);
        if (p1 !== undefined && p2 !== undefined) constraints.push({ Coincident: [p1, p2] });
        break;
      }
      case "tangent": {
        const e1 = edgeIdMap.get(c.seg1);
        const e2 = edgeIdMap.get(c.seg2);
        if (e1 !== undefined && e2 !== undefined) constraints.push({ Tangent: [e1, e2] });
        break;
      }
      case "parallel": {
        const e1 = edgeIdMap.get(c.seg1);
        const e2 = edgeIdMap.get(c.seg2);
        if (e1 !== undefined && e2 !== undefined) constraints.push({ Parallel: [e1, e2] });
        break;
      }
      case "perpendicular": {
        const e1 = edgeIdMap.get(c.seg1);
        const e2 = edgeIdMap.get(c.seg2);
        if (e1 !== undefined && e2 !== undefined) constraints.push({ Perpendicular: [e1, e2] });
        break;
      }
      case "distance": {
        const p1 = pointIdMap.get(c.p1);
        const p2 = pointIdMap.get(c.p2);
        if (p1 !== undefined && p2 !== undefined)
          constraints.push({ Distance: [p1, p2, c.distanceMm] });
        break;
      }
      case "equal_length": {
        const e1 = edgeIdMap.get(c.seg1);
        const e2 = edgeIdMap.get(c.seg2);
        if (e1 !== undefined && e2 !== undefined) constraints.push({ EqualLength: [e1, e2] });
        break;
      }
      case "fix_point": {
        const pId = pointIdMap.get(c.pointId);
        if (pId !== undefined) constraints.push({ FixPoint: [pId, c.x, c.y] });
        break;
      }
      case "angle": {
        const e1 = edgeIdMap.get(c.seg1);
        const e2 = edgeIdMap.get(c.seg2);
        if (e1 !== undefined && e2 !== undefined)
          constraints.push({ Angle: [e1, e2, (c.angleDeg * Math.PI) / 180] });
        break;
      }
      case "radius": {
        const eId = edgeIdMap.get(c.segmentId);
        if (eId !== undefined) constraints.push({ Radius: [eId, c.radiusMm] });
        break;
      }
      case "diameter": {
        const eId = edgeIdMap.get(c.segmentId);
        if (eId !== undefined) constraints.push({ Diameter: [eId, c.diameterMm] });
        break;
      }
      // ── Wave D1.2 ──────────────────────────────────────────────────────────
      // Same lookup discipline as the variants above: an unresolvable id means
      // the entity is not in this solve, so the constraint is not sent. It is
      // NOT sent as a dangling reference either — that would be a silent lie
      // about what the solver checked. `probeSketchConstraint` is where a
      // dangling reference gets reported.
      case "concentric": {
        const e1 = edgeIdMap.get(c.seg1);
        const e2 = edgeIdMap.get(c.seg2);
        if (e1 !== undefined && e2 !== undefined) constraints.push({ Concentric: [e1, e2] });
        break;
      }
      case "collinear": {
        const e1 = edgeIdMap.get(c.seg1);
        const e2 = edgeIdMap.get(c.seg2);
        if (e1 !== undefined && e2 !== undefined) constraints.push({ Collinear: [e1, e2] });
        break;
      }
      case "midpoint": {
        const pId = pointIdMap.get(c.pointId);
        const eId = edgeIdMap.get(c.segmentId);
        if (pId !== undefined && eId !== undefined) constraints.push({ Midpoint: [pId, eId] });
        break;
      }
      case "symmetric": {
        const p1 = pointIdMap.get(c.p1);
        const p2 = pointIdMap.get(c.p2);
        const axis = edgeIdMap.get(c.axisSegmentId);
        if (p1 !== undefined && p2 !== undefined && axis !== undefined)
          constraints.push({ Symmetric: [p1, p2, axis] });
        break;
      }
      // ── Wave D1.4 closure (SKETCH-021) ────────────────────────────────────
      // Pattern linkage created by the kernel and persisted in the document.
      // Both points must resolve; a link whose seed or instance is missing is
      // not sent (same no-dangling-reference discipline as every variant
      // above).
      case "pattern_offset": {
        const p1 = pointIdMap.get(c.p1);
        const p2 = pointIdMap.get(c.p2);
        if (p1 !== undefined && p2 !== undefined)
          constraints.push({ PatternOffset: { source: p1, target: p2, dx: c.dx, dy: c.dy } });
        break;
      }
      case "pattern_rotation": {
        const p1 = pointIdMap.get(c.p1);
        const p2 = pointIdMap.get(c.p2);
        if (p1 !== undefined && p2 !== undefined)
          constraints.push({
            PatternRotation: {
              source: p1,
              target: p2,
              center_x: c.cx,
              center_y: c.cy,
              angle_rad: c.angleRad,
            },
          });
        break;
      }
    }
    if (constraints.length > before) {
      constraintRefs.push(constraintIdx);
    }
    constraintIdx++;
  }

  // D1.5 / SKETCH-013: associative projection relations, mapped through the
  // same id maps as everything else. A relation whose endpoints did not
  // resolve is not sent (same no-dangling-reference discipline).
  const projections: { projected: number; source: number }[] = [];
  for (const rel of doc.projections ?? []) {
    const projected = edgeIdMap.get(rel.projectedId);
    const source = edgeIdMap.get(rel.sourceId);
    if (projected !== undefined && source !== undefined) {
      projections.push({ projected, source });
    }
  }

  return {
    request: { points, edges, circles, arcs, constraints, projections },
    unsupported,
    pointIds: pointIdMap,
    edgeIds: edgeIdMap,
    /**
     * Wave D1.4: canvas constraint index per KERNEL constraint, aligned with
     * `request.constraints` (kernel index → canvas index). Constraints whose
     * targets did not resolve are skipped by the bridge, so the two index
     * spaces diverge — this map is the only truthful path between a kernel
     * constraint index (e.g. a deletion cascade's `removed_constraints`) and
     * the canvas constraint it names.
     */
    constraintRefs: constraintRefs,
  };
}
