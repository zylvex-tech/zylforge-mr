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
  constraints: SketchSolverConstraint[];
  max_iterations?: number;
  tolerance?: number;
};

/** Result from the kernel sketch solver. */
export type SketchSolveResult = {
  converged: boolean;
  iterations: number;
  max_residual: number;
  /** Updated point positions after solving (same order as input). */
  points: SketchSolverPoint[];
};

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
 */
export function canvasDocToSolveRequest(
  doc: import("../components/engineering/SketchCanvas").SketchDocument,
): SketchSolveRequest {
  const pointIdMap = new Map<string, number>();
  const points: SketchSolverPoint[] = doc.points.map((p, i) => {
    pointIdMap.set(p.id, i);
    return { id: i, x: p.x, y: p.y };
  });

  const edgeIdMap = new Map<string, number>();
  const edges: SketchSolverEdge[] = [];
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

  return { points, edges, constraints };
}
