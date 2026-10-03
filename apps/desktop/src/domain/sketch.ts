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
  | { Diameter: [SketchEdgeId, number] };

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
  max_iterations?: number;
  tolerance?: number;
};

/** Solver-state classification from the kernel's Jacobian-rank diagnostics. */
export type SketchSolverStatus =
  | { status: "fully_constrained" }
  | { status: "under_constrained"; dof: number }
  | { status: "over_constrained" }
  | { status: "conflicting" };

/** Result from the kernel sketch solver. */
export type SketchSolveResult = {
  converged: boolean;
  iterations: number;
  max_residual: number;
  /** Remaining degrees of freedom at the solution — Jacobian rank evidence, not constraint counting. */
  dof: number;
  status: SketchSolverStatus;
  /** Updated point positions after solving (same order as input). */
  points: SketchSolverPoint[];
};

/**
 * A canvas entity the kernel solver could not represent. The conversion bridge
 * reports these explicitly instead of silently dropping them, so a sketch
 * containing geometry the kernel cannot handle can never be presented as fully
 * kernel-verified merely because the supported subset solved.
 */
export type UnsupportedSketchEntity = {
  id: string;
  type: "arc" | "spline";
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
  reasonCode?: "unsupported" | "degenerate";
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
};

/**
 * The display label for kernel evidence. Unsupported geometry demotes the
 * verdict: a solve over a subset is not a verification of the whole sketch.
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
  }
}

/** One-line plain summary for the status bar, from real IPC evidence only. */
export function kernelStatusDetail(kd: KernelSketchDiagnostics): string {
  const verdict = kd.converged
    ? `converged in ${kd.iterations} iterations (residual ${kd.max_residual.toExponential(2)})`
    : `did not converge after ${kd.iterations} iterations (residual ${kd.max_residual.toExponential(2)})`;
  const unsupported = kd.unsupported.length > 0
    ? `; ${kd.unsupported.length} unsupported entity(ies) excluded from the solve`
    : "";
  return `${verdict}${unsupported}`;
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
): { request: SketchSolveRequest; unsupported: UnsupportedSketchEntity[] } {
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
    if (seg.type === "line") {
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
    }
  }

  const constraints: SketchSolverConstraint[] = [];
  for (const c of doc.constraints) {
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
    }
  }

  return { request: { points, edges, circles, arcs, constraints }, unsupported };
}
