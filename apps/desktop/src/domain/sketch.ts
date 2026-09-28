// Sketch domain — the frontend half of the 2D constraint solver.
//
// Provides TypeScript types that mirror the kernel's `sketch` module and the
// IPC wrapper for solving constraints natively. The kernel solver uses
// Newton-Raphson with Levenberg-Marquardt damping for robust convergence.

import { invoke } from "@tauri-apps/api/core";

export type SketchPointId = number;
export type SketchEdgeId = number;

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
 * A canvas entity the kernel solver cannot represent. The conversion bridge
 * reports these explicitly instead of silently dropping them, so a sketch
 * containing arcs or splines can never be presented as fully kernel-verified
 * merely because the supported subset solved.
 */
export type UnsupportedSketchEntity = {
  id: string;
  type: "arc" | "spline";
  reason: string;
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
 * Entities the kernel cannot represent (arcs, splines) are reported in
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
  let edgeIdx = 0;
  let circleIdx = 0;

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
          id: circleIdx,
          center,
          rim_point: rimPointIdx,
        });
        edgeIdMap.set(seg.id, circleIdx);
        circleIdx++;
      }
    } else if (seg.type === "arc") {
      unsupported.push({
        id: seg.id,
        type: "arc",
        reason: "the kernel solver represents lines and circles only; this arc did not participate in the solve",
      });
    } else if (seg.type === "spline") {
      unsupported.push({
        id: seg.id,
        type: "spline",
        reason: "the kernel solver represents lines and circles only; this spline did not participate in the solve",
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

  return { request: { points, edges, circles, constraints }, unsupported };
}
