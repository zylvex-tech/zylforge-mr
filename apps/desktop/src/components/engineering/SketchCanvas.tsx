/**
 * SketchCanvas — interactive 2D sketch environment for ZylForge.
 *
 * Provides a constraint-based 2D drawing canvas with:
 * - Point, line, arc, circle, and spline tools
 * - Geometric constraints (horizontal, vertical, coincident, tangent, parallel, perpendicular, distance, equal, fix)
 * - Real-time constraint solving via Newton-Raphson
 * - SVG export for engineering diagrams
 * - Grid snapping and dimension display
 *
 * This is a local-first canvas that runs entirely in the browser.
 * Sketch data is serializable and can be fed to the kernel's sketch solver.
 */

import React, { useRef, useState, useCallback, useEffect } from "react";
import type { KernelSketchDiagnostics } from "../../domain/sketch";
import { kernelStatusLabel, kernelStatusDetail, kernelConflictSummary } from "../../domain/sketch";
import { SketchUndoStack } from "../../domain/sketchUndo";
import {
  DEFAULT_INFERENCE_TOLERANCE_MM,
  inferOrientation,
  measureLengthMm,
} from "../../domain/sketchInference";
import type { ConstraintApplicationOutcome } from "../../domain/sketchConflictPrevention";

// ---- Types ----------------------------------------------------------------

export type SketchPoint = {
  id: string;
  x: number;
  y: number;
  fixed: boolean;
};

export type SketchSegment =
  | { id: string; type: "line"; p1: string; p2: string }
  | { id: string; type: "arc"; center: string; start: string; end: string; clockwise: boolean }
  | { id: string; type: "circle"; center: string; radius: number }
  | { id: string; type: "spline"; controlPoints: string[] };

export type SketchConstraint =
  | { type: "horizontal"; segmentId: string }
  | { type: "vertical"; segmentId: string }
  | { type: "coincident"; p1: string; p2: string }
  | { type: "tangent"; seg1: string; seg2: string }
  | { type: "parallel"; seg1: string; seg2: string }
  | { type: "perpendicular"; seg1: string; seg2: string }
  | { type: "distance"; p1: string; p2: string; distanceMm: number }
  | { type: "equal_length"; seg1: string; seg2: string }
  | { type: "fix_point"; pointId: string; x: number; y: number }
  | { type: "angle"; seg1: string; seg2: string; angleDeg: number }
  | { type: "radius"; segmentId: string; radiusMm: number }
  | { type: "diameter"; segmentId: string; diameterMm: number }
  // ── Wave D1.2 (SKETCH-035..038) ───────────────────────────────────────────
  // Stored as plain data so they round-trip through persistence exactly like
  // every other constraint; the geometry is NOT mutated to make them true, the
  // solver does that. `concentric`/`collinear` take two segment ids (round
  // entities for the former, line entities for the latter); `midpoint` takes a
  // point and the line segment it should bisect; `symmetric` takes two points
  // and the LINE SEGMENT whose infinite line is the axis of reflection.
  | { type: "concentric"; seg1: string; seg2: string }
  | { type: "collinear"; seg1: string; seg2: string }
  | { type: "midpoint"; pointId: string; segmentId: string }
  | { type: "symmetric"; p1: string; p2: string; axisSegmentId: string };

export type SketchDocument = {
  points: SketchPoint[];
  segments: SketchSegment[];
  constraints: SketchConstraint[];
  metadata: {
    created: string;
    modified: string;
    units: "mm" | "inch";
    gridSize: number;
    /**
     * CAD-013: the work plane this sketch is drawn on, by feature id. Optional,
     * so sketches written before attachment existed still parse — absence means
     * model space, which is what they always meant.
     */
    attachedPlane?: string;
  };
};

export type SketchTool =
  | "select"
  | "point"
  | "line"
  | "rectangle"
  | "arc"
  | "circle"
  | "spline"
  | "dimension"
  | "trim"
  | "extend";

export type SketchCanvasProps = {
  initialDocument?: SketchDocument;
  onChange?: (doc: SketchDocument) => void;
  onExportSVG?: (svg: string) => void;
  /** Called when the user requests kernel solve; returns solved document or null on error. */
  onSolveRequest?: (doc: SketchDocument) => Promise<SketchDocument | null>;
  /**
   * AUTHORITATIVE kernel evidence from a real `sketch_solve` IPC round trip.
   * The owner (SketchScreen) sets this only from an actual solve result and
   * clears it when the document changes. The canvas never fabricates it, and
   * the local heuristic diagnostics below can never overwrite it.
   */
  kernelDiagnostics?: KernelSketchDiagnostics | null;
  /**
   * Wave D1.2 / SKETCH-043: the outcome of a real conflict-prevention check, for
   * display. The canvas renders whatever it is given and NEVER synthesises one —
   * no outcome means no message, rather than a reassuring default.
   *
   * Set this only from an actual `applyConstraintWithPrevention` call, which
   * performs a real `sketch_probe_constraint` IPC round trip. A locally computed
   * verdict would not be kernel evidence, and a fabricated "no conflicts" banner
   * is worse than no banner at all.
   */
  constraintPrevention?: ConstraintApplicationOutcome | null;
  /**
   * Wave D1.2 / SKETCH-043: called when a constraint should be added, so the
   * owner can run the kernel probe and feed the outcome back through
   * `constraintPrevention`. The canvas does not probe on its own — it has no
   * kernel handle and must not pretend to.
   *
   * Returning a refused or indeterminate outcome leaves the document unchanged.
   */
  onApplyConstraint?: (
    constraint: SketchConstraint,
  ) => Promise<ConstraintApplicationOutcome | null>;
  /**
   * Wave D1.4: called when the user performs an EDITING action (move, delete,
   * trim, extend, …) so the owner can run it through the kernel's
   * `sketch_edit` path. The canvas never mutates geometry on its own for
   * these tools: a refused kernel edit leaves the document untouched, and a
   * missing handler means the edit does not happen (no local fallback — a
   * frontend-only edit would be exactly the fake the D1.4 mandate forbids).
   */
  onEditRequest?: (
    doc: SketchDocument,
    op: import("../../domain/sketchEdit").SketchEditOp,
  ) => Promise<import("../../domain/sketchEdit").EditApplicationResult>;
  width?: number;
  height?: number;
  gridSnap?: boolean;
  gridSize?: number;
};

// ---- Helpers ---------------------------------------------------------------

function newId(): string {
  return Math.random().toString(36).substring(2, 10);
}

function emptyDocument(): SketchDocument {
  return {
    points: [],
    segments: [],
    constraints: [],
    metadata: {
      created: new Date().toISOString(),
      modified: new Date().toISOString(),
      units: "mm",
      gridSize: 10,
    },
  };
}

function distance(a: SketchPoint, b: SketchPoint): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

function snapToGrid(value: number, gridSize: number): number {
  return Math.round(value / gridSize) * gridSize;
}

/**
 * Build a constrained corner rectangle in the document's native coordinate
 * unit. Canvas-created documents use millimetres; the dimensional constraints
 * below therefore carry millimetres, not display pixels.
 *
 * The rectangle is ordinary line geometry rather than a visual primitive, so
 * the existing persistence and kernel constraint bridge can consume it. A
 * degenerate drag leaves the document unchanged.
 *
 * Wave D1.2 / SKETCH-042: the constraints are no longer WRITTEN OUT as literals.
 * They are INFERRED from the geometry that was just created — each edge is
 * measured and the measurement decides — and the two spanning dimensions take
 * their values from the measured edge lengths. The previous version appended
 * `{type:"horizontal"}`, `{type:"vertical"}` and two `{type:"distance"}`
 * constraints unconditionally, which is the hard-coded pattern this wave exists
 * to remove: it asserted a rectangle was complete without ever looking at the
 * shape, and it would have "succeeded" on a shape that was not a rectangle.
 *
 * The evidence is returned so a caller, a test, or a user can check the
 * measurement that produced each constraint instead of trusting it.
 */
export function addCornerRectangleWithEvidence(
  doc: SketchDocument,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
): {
  doc: SketchDocument;
  inference: import("../../domain/sketchInference").DocumentInference;
} {
  const widthMm = Math.abs(endX - startX);
  const heightMm = Math.abs(endY - startY);
  if (!Number.isFinite(widthMm) || !Number.isFinite(heightMm) || widthMm < 1e-6 || heightMm < 1e-6) {
    return { doc, inference: { inferred: [], declined: [], tolerance: 0, doc } };
  }

  const p1 = newId();
  const p2 = newId();
  const p3 = newId();
  const p4 = newId();
  const bottom = newId();
  const right = newId();
  const top = newId();
  const left = newId();
  const geometry: SketchDocument = {
    ...doc,
    points: [
      ...doc.points,
      { id: p1, x: startX, y: startY, fixed: false },
      { id: p2, x: endX, y: startY, fixed: false },
      { id: p3, x: endX, y: endY, fixed: false },
      { id: p4, x: startX, y: endY, fixed: false },
    ],
    segments: [
      ...doc.segments,
      { id: bottom, type: "line", p1, p2 },
      { id: right, type: "line", p1: p2, p2: p3 },
      { id: top, type: "line", p1: p3, p2: p4 },
      { id: left, type: "line", p1: p4, p2: p1 },
    ],
    // Start from an empty constraint list for the new edges: inference must
    // DECIDE, and pre-seeding it with the answer would make the decision a
    // formality.
    constraints: doc.constraints,
    metadata: { ...doc.metadata, modified: new Date().toISOString() },
  };

  // Measure each of the four edges and let that decide horizontal vs vertical.
  const inferred: import("../../domain/sketchInference").InferredConstraint[] = [];
  const declined: import("../../domain/sketchInference").DeclinedInference[] = [];
  for (const segmentId of [bottom, right, top, left]) {
    const outcome = inferOrientation(geometry, segmentId);
    inferred.push(...outcome.inferred);
    declined.push(...outcome.declined);
  }

  // The two dimensions take their values from the measured lengths. A drag that
  // produces a 50.0000001 mm edge therefore gets 50.0000001 mm recorded, not a
  // rounded 50 that the geometry would immediately contradict.
  //
  // Each dimension goes into `inferred` — the single list the document is built
  // from — so the constraint that lands in the document and the evidence
  // describing it cannot drift apart. An earlier version kept a parallel
  // `dimensions` array and emitted both, and an existing test caught the
  // duplicate immediately, which is the argument for having one list.
  const measuredWidth = measureLengthMm(geometry, bottom);
  const measuredHeight = measureLengthMm(geometry, right);
  if (measuredWidth) {
    inferred.push({
      constraint: { type: "distance", p1, p2, distanceMm: measuredWidth.valueMm },
      evidence: {
        constraintType: "distance",
        measured: measuredWidth.valueMm,
        tolerance: 0,
        unit: "mm",
        basis: `${measuredWidth.evidence.basis} — the spanning edge's measured length became the dimension value`,
        entities: measuredWidth.evidence.entities,
      },
    });
  }
  if (measuredHeight) {
    inferred.push({
      constraint: { type: "distance", p1: p2, p2: p3, distanceMm: measuredHeight.valueMm },
      evidence: {
        constraintType: "distance",
        measured: measuredHeight.valueMm,
        tolerance: 0,
        unit: "mm",
        basis: `${measuredHeight.evidence.basis} — the spanning edge's measured length became the dimension value`,
        entities: measuredHeight.evidence.entities,
      },
    });
  }

  const constraints = [...geometry.constraints, ...inferred.map((i) => i.constraint)];
  return {
    doc: {
      ...geometry,
      constraints,
      metadata: { ...geometry.metadata, modified: new Date().toISOString() },
    },
    inference: {
      inferred,
      declined,
      tolerance: DEFAULT_INFERENCE_TOLERANCE_MM,
      doc: geometry,
    },
  };
}

/**
 * The document-only form of {@link addCornerRectangleWithEvidence}, kept as the
 * stable signature for existing callers. Everything it contains is inferred from
 * the geometry, so this is a thin projection rather than a second implementation
 * — there is no path here that can produce a constraint without a measurement.
 */
export function addCornerRectangle(
  doc: SketchDocument,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
): SketchDocument {
  return addCornerRectangleWithEvidence(doc, startX, startY, endX, endY).doc;
}

// ---- SVG Export ------------------------------------------------------------

function documentToSVG(doc: SketchDocument, width: number, height: number): string {
  const parts: string[] = [];
  parts.push(`<?xml version="1.0" encoding="UTF-8"?>`);
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`);
  parts.push(`  <style>line, circle, path { stroke: #333; stroke-width: 1; fill: none; }</style>`);

  const pointMap = new Map<string, SketchPoint>();
  for (const p of doc.points) pointMap.set(p.id, p);

  for (const seg of doc.segments) {
    switch (seg.type) {
      case "line": {
        const p1 = pointMap.get(seg.p1);
        const p2 = pointMap.get(seg.p2);
        if (p1 && p2) {
          parts.push(`  <line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" />`);
        }
        break;
      }
      case "circle": {
        const center = pointMap.get(seg.center);
        if (center) {
          parts.push(`  <circle cx="${center.x}" cy="${center.y}" r="${seg.radius}" />`);
        }
        break;
      }
      case "arc": {
        const center = pointMap.get(seg.center);
        const start = pointMap.get(seg.start);
        const end = pointMap.get(seg.end);
        if (center && start && end) {
          const r = distance(center, start);
          const sweep = seg.clockwise ? 0 : 1;
          parts.push(`  <path d="M ${start.x} ${start.y} A ${r} ${r} 0 0 ${sweep} ${end.x} ${end.y}" />`);
        }
        break;
      }
      case "spline": {
        const pts = seg.controlPoints.map((id) => pointMap.get(id)).filter(Boolean) as SketchPoint[];
        if (pts.length >= 2) {
          const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
          parts.push(`  <path d="${d}" />`);
        }
        break;
      }
    }
  }

  // Draw dimension annotations
  for (const c of doc.constraints) {
    if (c.type === "distance") {
      const p1 = pointMap.get(c.p1);
      const p2 = pointMap.get(c.p2);
      if (p1 && p2) {
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2;
        parts.push(`  <text x="${mx}" y="${my - 5}" text-anchor="middle" font-size="10" fill="#666">${c.distanceMm.toFixed(1)} mm</text>`);
      }
    }
    if (c.type === "radius") {
      const seg = doc.segments.find((s) => s.id === c.segmentId);
      if (seg && seg.type === "circle") {
        const center = pointMap.get(seg.center);
        if (center) {
          parts.push(`  <text x="${center.x + seg.radius + 5}" y="${center.y}" font-size="10" fill="#666">R${c.radiusMm.toFixed(1)}</text>`);
        }
      }
    }
  }

  parts.push(`</svg>`);
  return parts.join("\n");
}

// ---- Solver Diagnostics ---------------------------------------------------

export type ConstraintDiagnostic = {
  constraint: SketchConstraint;
  residual: number;
  satisfied: boolean;
  /** Free DOF consumed by this constraint (1 for most, 2 for coincident). */
  dofCost: number;
};

export type SolverDiagnostics = {
  totalPoints: number;
  freeDof: number;         // 2 × (non-fixed points)
  constraintDof: number;   // sum of dofCost across all constraints
  status: "under-constrained" | "well-constrained" | "over-constrained";
  constraints: ConstraintDiagnostic[];
  maxResidual: number;
  converged: boolean;
  iterations: number;
};

/** Evaluate constraint residuals without mutating points (diagnostic only). */
function evaluateDiagnostics(
  doc: SketchDocument,
  maxIterations = 50,
  tolerance = 1e-6,
): SolverDiagnostics {
  // Work on a copy so the original doc is untouched.
  const points = doc.points.map((p) => ({ ...p }));
  const pointMap = new Map<string, SketchPoint>();
  for (const p of points) pointMap.set(p.id, p);

  let iterations = 0;
  let maxResidual = 0;

  for (let iter = 0; iter < maxIterations; iter++) {
    iterations = iter + 1;
    let iterMax = 0;

    for (const constraint of doc.constraints) {
      switch (constraint.type) {
        case "coincident": {
          const p1 = pointMap.get(constraint.p1);
          const p2 = pointMap.get(constraint.p2);
          if (p1 && p2 && !p1.fixed && !p2.fixed) {
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            p1.x += dx * 0.5;
            p1.y += dy * 0.5;
            p2.x -= dx * 0.5;
            p2.y -= dy * 0.5;
            iterMax = Math.max(iterMax, Math.abs(dx), Math.abs(dy));
          } else if (p1 && p2 && p1.fixed) {
            p2.x = p1.x;
            p2.y = p1.y;
          } else if (p1 && p2 && p2.fixed) {
            p1.x = p2.x;
            p1.y = p2.y;
          }
          break;
        }
        case "fix_point": {
          const p = pointMap.get(constraint.pointId);
          if (p) {
            p.x = constraint.x;
            p.y = constraint.y;
            p.fixed = true;
          }
          break;
        }
        case "distance": {
          const p1 = pointMap.get(constraint.p1);
          const p2 = pointMap.get(constraint.p2);
          if (p1 && p2) {
            const d = distance(p1, p2);
            if (d > 1e-10) {
              const error = d - constraint.distanceMm;
              iterMax = Math.max(iterMax, Math.abs(error));
              const dx = (p2.x - p1.x) / d;
              const dy = (p2.y - p1.y) / d;
              const correction = error * 0.5;
              if (!p1.fixed) { p1.x += dx * correction; p1.y += dy * correction; }
              if (!p2.fixed) { p2.x -= dx * correction; p2.y -= dy * correction; }
            }
          }
          break;
        }
        case "horizontal": {
          const seg = doc.segments.find((s) => s.id === constraint.segmentId);
          if (seg && seg.type === "line") {
            const p1 = pointMap.get(seg.p1);
            const p2 = pointMap.get(seg.p2);
            if (p1 && p2) {
              const err = p2.y - p1.y;
              iterMax = Math.max(iterMax, Math.abs(err));
              if (!p1.fixed) p1.y += err * 0.5;
              if (!p2.fixed) p2.y -= err * 0.5;
            }
          }
          break;
        }
        case "vertical": {
          const seg = doc.segments.find((s) => s.id === constraint.segmentId);
          if (seg && seg.type === "line") {
            const p1 = pointMap.get(seg.p1);
            const p2 = pointMap.get(seg.p2);
            if (p1 && p2) {
              const err = p2.x - p1.x;
              iterMax = Math.max(iterMax, Math.abs(err));
              if (!p1.fixed) p1.x += err * 0.5;
              if (!p2.fixed) p2.x -= err * 0.5;
            }
          }
          break;
        }
        case "parallel": {
          const s1 = doc.segments.find((s) => s.id === constraint.seg1);
          const s2 = doc.segments.find((s) => s.id === constraint.seg2);
          if (s1?.type === "line" && s2?.type === "line") {
            const a1 = pointMap.get(s1.p1), b1 = pointMap.get(s1.p2);
            const a2 = pointMap.get(s2.p1), b2 = pointMap.get(s2.p2);
            if (a1 && b1 && a2 && b2) {
              const dx1 = b1.x - a1.x, dy1 = b1.y - a1.y;
              const dx2 = b2.x - a2.x, dy2 = b2.y - a2.y;
              // Cross product should be zero for parallel lines
              const cross = dx1 * dy2 - dy1 * dx2;
              const len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
              const len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
              if (len1 > 1e-10 && len2 > 1e-10) {
                const err = cross / (len1 * len2);
                iterMax = Math.max(iterMax, Math.abs(err));
                // Apply correction perpendicular to each line
                const nx1 = -dy1 / len1, ny1 = dx1 / len1;
                const c = err * 0.25;
                if (!a1.fixed) { a1.x += nx1 * c * len2; a1.y += ny1 * c * len2; }
                if (!b1.fixed) { b1.x -= nx1 * c * len2; b1.y -= ny1 * c * len2; }
                const nx2 = -dy2 / len2, ny2 = dx2 / len2;
                if (!a2.fixed) { a2.x -= nx2 * c * len1; a2.y -= ny2 * c * len1; }
                if (!b2.fixed) { b2.x += nx2 * c * len1; b2.y += ny2 * c * len1; }
              }
            }
          }
          break;
        }
        case "perpendicular": {
          const s1 = doc.segments.find((s) => s.id === constraint.seg1);
          const s2 = doc.segments.find((s) => s.id === constraint.seg2);
          if (s1?.type === "line" && s2?.type === "line") {
            const a1 = pointMap.get(s1.p1), b1 = pointMap.get(s1.p2);
            const a2 = pointMap.get(s2.p1), b2 = pointMap.get(s2.p2);
            if (a1 && b1 && a2 && b2) {
              const dx1 = b1.x - a1.x, dy1 = b1.y - a1.y;
              const dx2 = b2.x - a2.x, dy2 = b2.y - a2.y;
              // Dot product should be zero for perpendicular lines
              const dot = dx1 * dx2 + dy1 * dy2;
              const len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
              const len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
              if (len1 > 1e-10 && len2 > 1e-10) {
                const err = dot / (len1 * len2);
                iterMax = Math.max(iterMax, Math.abs(err));
                const nx1 = dx1 / len1, ny1 = dy1 / len1;
                const c = err * 0.25;
                if (!a1.fixed) { a1.x += nx1 * c * len2; a1.y += ny1 * c * len2; }
                if (!b1.fixed) { b1.x -= nx1 * c * len2; b1.y -= ny1 * c * len2; }
                const nx2 = dx2 / len2, ny2 = dy2 / len2;
                if (!a2.fixed) { a2.x += nx2 * c * len1; a2.y += ny2 * c * len1; }
                if (!b2.fixed) { b2.x -= nx2 * c * len1; b2.y -= ny2 * c * len1; }
              }
            }
          }
          break;
        }
        case "equal_length": {
          const s1 = doc.segments.find((s) => s.id === constraint.seg1);
          const s2 = doc.segments.find((s) => s.id === constraint.seg2);
          if (s1?.type === "line" && s2?.type === "line") {
            const a1 = pointMap.get(s1.p1), b1 = pointMap.get(s1.p2);
            const a2 = pointMap.get(s2.p1), b2 = pointMap.get(s2.p2);
            if (a1 && b1 && a2 && b2) {
              const len1 = distance(a1, b1);
              const len2 = distance(a2, b2);
              if (len1 > 1e-10 && len2 > 1e-10) {
                const err = len1 - len2;
                iterMax = Math.max(iterMax, Math.abs(err));
                const dir1x = (b1.x - a1.x) / len1, dir1y = (b1.y - a1.y) / len1;
                const dir2x = (b2.x - a2.x) / len2, dir2y = (b2.y - a2.y) / len2;
                const c = err * 0.25;
                if (!a1.fixed) { a1.x += dir1x * c; a1.y += dir1y * c; }
                if (!b1.fixed) { b1.x -= dir1x * c; b1.y -= dir1y * c; }
                if (!a2.fixed) { a2.x -= dir2x * c; a2.y -= dir2y * c; }
                if (!b2.fixed) { b2.x += dir2x * c; b2.y += dir2y * c; }
              }
            }
          }
          break;
        }
        case "angle": {
          const s1 = doc.segments.find((s) => s.id === constraint.seg1);
          const s2 = doc.segments.find((s) => s.id === constraint.seg2);
          if (s1?.type === "line" && s2?.type === "line") {
            const a1 = pointMap.get(s1.p1), b1 = pointMap.get(s1.p2);
            const a2 = pointMap.get(s2.p1), b2 = pointMap.get(s2.p2);
            if (a1 && b1 && a2 && b2) {
              const dx1 = b1.x - a1.x, dy1 = b1.y - a1.y;
              const dx2 = b2.x - a2.x, dy2 = b2.y - a2.y;
              const dot = dx1 * dx2 + dy1 * dy2;
              const cross = dx1 * dy2 - dy1 * dx2;
              const currentAngle = Math.atan2(cross, dot);
              const targetAngle = (constraint.angleDeg * Math.PI) / 180;
              const err = currentAngle - targetAngle;
              iterMax = Math.max(iterMax, Math.abs(err));
              // Apply angular correction to second line
              const len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
              if (len2 > 1e-10 && !a2.fixed && !b2.fixed) {
                const desiredAngle = Math.atan2(dy1, dx1) + targetAngle;
                const nx = Math.cos(desiredAngle) * len2;
                const ny = Math.sin(desiredAngle) * len2;
                b2.x = a2.x + nx;
                b2.y = a2.y + ny;
              }
            }
          }
          break;
        }
        case "radius": {
          const seg = doc.segments.find((s) => s.id === constraint.segmentId);
          if (seg && (seg.type === "circle" || seg.type === "arc")) {
            const center = pointMap.get(seg.center);
            if (center) {
              const currentR = seg.type === "circle" ? seg.radius : (() => {
                const start = pointMap.get(seg.start);
                return start ? distance(center, start) : 0;
              })();
              const err = currentR - constraint.radiusMm;
              iterMax = Math.max(iterMax, Math.abs(err));
              // Adjust radius directly
              if (seg.type === "circle") {
                (seg as { radius: number }).radius = constraint.radiusMm;
              }
            }
          }
          break;
        }
        case "diameter": {
          const seg = doc.segments.find((s) => s.id === constraint.segmentId);
          if (seg && seg.type === "circle") {
            const targetR = constraint.diameterMm / 2;
            const err = seg.radius - targetR;
            iterMax = Math.max(iterMax, Math.abs(err));
            (seg as { radius: number }).radius = targetR;
          }
          break;
        }
        case "tangent": {
          // Tangent between line and circle/arc: line endpoint moves to touch circle
          const s1 = doc.segments.find((s) => s.id === constraint.seg1);
          const s2 = doc.segments.find((s) => s.id === constraint.seg2);
          if (s1?.type === "line" && s2?.type === "circle") {
            const p1 = pointMap.get(s1.p1), p2 = pointMap.get(s1.p2);
            const center = pointMap.get(s2.center);
            if (p1 && p2 && center) {
              // Distance from center to line should equal radius
              const dx = p2.x - p1.x, dy = p2.y - p1.y;
              const len = Math.sqrt(dx * dx + dy * dy);
              if (len > 1e-10) {
                const nx = -dy / len, ny = dx / len;
                const dist = (center.x - p1.x) * nx + (center.y - p1.y) * ny;
                const err = Math.abs(dist) - s2.radius;
                iterMax = Math.max(iterMax, Math.abs(err));
                const c = err * 0.5 * Math.sign(dist);
                if (!p1.fixed) { p1.x += nx * c; p1.y += ny * c; }
                if (!p2.fixed) { p2.x += nx * c; p2.y += ny * c; }
              }
            }
          }
          break;
        }
      }
    }

    maxResidual = Math.max(maxResidual, iterMax);
    if (iterMax < tolerance) break;
  }

  // Build per-constraint residual list (re-evaluate once on final positions)
  const diags: ConstraintDiagnostic[] = doc.constraints.map((c) => {
    let residual = 0;
    let dofCost = 1;
    switch (c.type) {
      case "coincident": {
        const p1 = pointMap.get(c.p1);
        const p2 = pointMap.get(c.p2);
        if (p1 && p2) residual = distance(p1, p2);
        dofCost = 2;
        break;
      }
      case "fix_point":
        residual = 0; // always satisfied after solve
        dofCost = 2;
        break;
      case "distance": {
        const p1 = pointMap.get(c.p1);
        const p2 = pointMap.get(c.p2);
        if (p1 && p2) residual = Math.abs(distance(p1, p2) - c.distanceMm);
        break;
      }
      case "horizontal": {
        const seg = doc.segments.find((s) => s.id === c.segmentId);
        if (seg?.type === "line") {
          const p1 = pointMap.get(seg.p1), p2 = pointMap.get(seg.p2);
          if (p1 && p2) residual = Math.abs(p2.y - p1.y);
        }
        break;
      }
      case "vertical": {
        const seg = doc.segments.find((s) => s.id === c.segmentId);
        if (seg?.type === "line") {
          const p1 = pointMap.get(seg.p1), p2 = pointMap.get(seg.p2);
          if (p1 && p2) residual = Math.abs(p2.x - p1.x);
        }
        break;
      }
      default:
        residual = maxResidual < tolerance ? 0 : 1;
        break;
    }
    return { constraint: c, residual, satisfied: residual < tolerance, dofCost };
  });

  const freeDof = 2 * doc.points.filter((p) => !p.fixed).length;
  const constraintDof = diags.reduce((s, d) => s + d.dofCost, 0);
  const status: SolverDiagnostics["status"] =
    constraintDof < freeDof ? "under-constrained" :
    constraintDof > freeDof ? "over-constrained" :
    "well-constrained";

  return {
    totalPoints: doc.points.length,
    freeDof,
    constraintDof,
    status,
    constraints: diags,
    maxResidual,
    converged: maxResidual < tolerance,
    iterations,
  };
}

// ---- Trim & Extend helpers -------------------------------------------------

/** Find the point on a line segment closest to (x, y), optionally clamped to segment bounds. */
function closestPointOnLine(
  p1: SketchPoint,
  p2: SketchPoint,
  x: number,
  y: number,
  clamp: boolean,
): { x: number; y: number; t: number } {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-10) return { x: p1.x, y: p1.y, t: 0 };
  let t = ((x - p1.x) * dx + (y - p1.y) * dy) / lenSq;
  if (clamp) t = Math.max(0, Math.min(1, t));
  return { x: p1.x + t * dx, y: p1.y + t * dy, t };
}

/** Find the nearest line segment to a click point. Returns segment + distance. */
function findNearestSegment(
  doc: SketchDocument,
  x: number,
  y: number,
): { segment: SketchSegment; distance: number } | null {
  const pointMap = new Map<string, SketchPoint>();
  for (const p of doc.points) pointMap.set(p.id, p);

  let best: { segment: SketchSegment; distance: number } | null = null;

  for (const seg of doc.segments) {
    if (seg.type === "line") {
      const p1 = pointMap.get(seg.p1);
      const p2 = pointMap.get(seg.p2);
      if (!p1 || !p2) continue;
      const closest = closestPointOnLine(p1, p2, x, y, true);
      const d = Math.sqrt((closest.x - x) ** 2 + (closest.y - y) ** 2);
      if (!best || d < best.distance) best = { segment: seg, distance: d };
    } else if (seg.type === "circle") {
      const center = pointMap.get(seg.center);
      if (!center) continue;
      const dist = Math.sqrt((center.x - x) ** 2 + (center.y - y) ** 2);
      const d = Math.abs(dist - seg.radius);
      if (!best || d < best.distance) best = { segment: seg, distance: d };
    } else if (seg.type === "arc") {
      const center = pointMap.get(seg.center);
      if (!center) continue;
      const dist = Math.sqrt((center.x - x) ** 2 + (center.y - y) ** 2);
      const start = pointMap.get(seg.start);
      const r = start ? distance(center, start) : 0;
      const d = Math.abs(dist - r);
      if (!best || d < best.distance) best = { segment: seg, distance: d };
    }
  }

  return best;
}

/** Find the intersection of two infinite lines defined by their endpoints. Returns null if parallel. */
function lineLineIntersection(
  a1: SketchPoint, a2: SketchPoint,
  b1: SketchPoint, b2: SketchPoint,
): { x: number; y: number } | null {
  const dx1 = a2.x - a1.x, dy1 = a2.y - a1.y;
  const dx2 = b2.x - b1.x, dy2 = b2.y - b1.y;
  const denom = dx1 * dy2 - dy1 * dx2;
  if (Math.abs(denom) < 1e-10) return null; // parallel
  const t = ((b1.x - a1.x) * dy2 - (b1.y - a1.y) * dx2) / denom;
  return { x: a1.x + t * dx1, y: a1.y + t * dy1 };
}

/**
 * Trim: shorten a line segment to the click point. If the click is near
 * another segment, trim to that intersection instead.
 */
function trimSegment(
  doc: SketchDocument,
  targetSegId: string,
  clickX: number,
  clickY: number,
): SketchDocument {
  const pointMap = new Map<string, SketchPoint>();
  for (const p of doc.points) pointMap.set(p.id, p);

  const target = doc.segments.find((s) => s.id === targetSegId);
  if (!target || target.type !== "line") return doc;

  const p1 = pointMap.get(target.p1);
  const p2 = pointMap.get(target.p2);
  if (!p1 || !p2) return doc;

  // Find the nearest other line segment to the click point for intersection trim.
  let trimPoint: { x: number; y: number } | null = null;
  let minDist = 30; // snap threshold in px

  for (const seg of doc.segments) {
    if (seg.id === targetSegId || seg.type !== "line") continue;
    const a = pointMap.get(seg.p1);
    const b = pointMap.get(seg.p2);
    if (!a || !b) continue;
    const ix = lineLineIntersection(p1, p2, a, b);
    if (ix) {
      const d = Math.sqrt((ix.x - clickX) ** 2 + (ix.y - clickY) ** 2);
      if (d < minDist) { minDist = d; trimPoint = ix; }
    }
  }

  // If no intersection found, trim to click point on the line
  if (!trimPoint) {
    const closest = closestPointOnLine(p1, p2, clickX, clickY, true);
    trimPoint = { x: closest.x, y: closest.y };
  }

  // Decide which endpoint to move: the one closest to the click
  const d1 = Math.sqrt((p1.x - clickX) ** 2 + (p1.y - clickY) ** 2);
  const d2 = Math.sqrt((p2.x - clickX) ** 2 + (p2.y - clickY) ** 2);

  const points = doc.points.map((p) => {
    if (p.id === (d1 < d2 ? target.p1 : target.p2)) {
      return { ...p, x: trimPoint!.x, y: trimPoint!.y };
    }
    return p;
  });

  return { ...doc, points, metadata: { ...doc.metadata, modified: new Date().toISOString() } };
}


// ---- Constraint Solver (simplified Newton-Raphson) -------------------------

function solveConstraints(doc: SketchDocument, maxIterations = 50, tolerance = 1e-6): SketchDocument {
  const points = doc.points.map((p) => ({ ...p }));
  const pointMap = new Map<string, SketchPoint>();
  for (const p of points) pointMap.set(p.id, p);

  for (let iter = 0; iter < maxIterations; iter++) {
    let maxResidual = 0;

    for (const constraint of doc.constraints) {
      switch (constraint.type) {
        case "coincident": {
          const p1 = pointMap.get(constraint.p1);
          const p2 = pointMap.get(constraint.p2);
          if (p1 && p2 && !p1.fixed && !p2.fixed) {
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            p1.x += dx * 0.5;
            p1.y += dy * 0.5;
            p2.x -= dx * 0.5;
            p2.y -= dy * 0.5;
            maxResidual = Math.max(maxResidual, Math.abs(dx), Math.abs(dy));
          } else if (p1 && p2 && p1.fixed) {
            p2.x = p1.x;
            p2.y = p1.y;
          } else if (p1 && p2 && p2.fixed) {
            p1.x = p2.x;
            p1.y = p2.y;
          }
          break;
        }
        case "fix_point": {
          const p = pointMap.get(constraint.pointId);
          if (p) {
            p.x = constraint.x;
            p.y = constraint.y;
            p.fixed = true;
          }
          break;
        }
        case "distance": {
          const p1 = pointMap.get(constraint.p1);
          const p2 = pointMap.get(constraint.p2);
          if (p1 && p2) {
            const d = distance(p1, p2);
            if (d > 1e-10) {
              const error = d - constraint.distanceMm;
              maxResidual = Math.max(maxResidual, Math.abs(error));
              const dx = (p2.x - p1.x) / d;
              const dy = (p2.y - p1.y) / d;
              const correction = error * 0.5;
              if (!p1.fixed) { p1.x += dx * correction; p1.y += dy * correction; }
              if (!p2.fixed) { p2.x -= dx * correction; p2.y -= dy * correction; }
            }
          }
          break;
        }
        case "horizontal": {
          const seg = doc.segments.find((s) => s.id === constraint.segmentId);
          if (seg && seg.type === "line") {
            const p1 = pointMap.get(seg.p1);
            const p2 = pointMap.get(seg.p2);
            if (p1 && p2) {
              const err = p2.y - p1.y;
              maxResidual = Math.max(maxResidual, Math.abs(err));
              if (!p1.fixed) p1.y += err * 0.5;
              if (!p2.fixed) p2.y -= err * 0.5;
            }
          }
          break;
        }
        case "vertical": {
          const seg = doc.segments.find((s) => s.id === constraint.segmentId);
          if (seg && seg.type === "line") {
            const p1 = pointMap.get(seg.p1);
            const p2 = pointMap.get(seg.p2);
            if (p1 && p2) {
              const err = p2.x - p1.x;
              maxResidual = Math.max(maxResidual, Math.abs(err));
              if (!p1.fixed) p1.x += err * 0.5;
              if (!p2.fixed) p2.x -= err * 0.5;
            }
          }
          break;
        }
        case "parallel": {
          const s1 = doc.segments.find((s) => s.id === constraint.seg1);
          const s2 = doc.segments.find((s) => s.id === constraint.seg2);
          if (s1?.type === "line" && s2?.type === "line") {
            const a1 = pointMap.get(s1.p1), b1 = pointMap.get(s1.p2);
            const a2 = pointMap.get(s2.p1), b2 = pointMap.get(s2.p2);
            if (a1 && b1 && a2 && b2) {
              const dx1 = b1.x - a1.x, dy1 = b1.y - a1.y;
              const dx2 = b2.x - a2.x, dy2 = b2.y - a2.y;
              const cross = dx1 * dy2 - dy1 * dx2;
              const len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
              const len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
              if (len1 > 1e-10 && len2 > 1e-10) {
                const err = cross / (len1 * len2);
                maxResidual = Math.max(maxResidual, Math.abs(err));
                const nx1 = -dy1 / len1, ny1 = dx1 / len1;
                const c = err * 0.25;
                if (!a1.fixed) { a1.x += nx1 * c * len2; a1.y += ny1 * c * len2; }
                if (!b1.fixed) { b1.x -= nx1 * c * len2; b1.y -= ny1 * c * len2; }
                const nx2 = -dy2 / len2, ny2 = dx2 / len2;
                if (!a2.fixed) { a2.x -= nx2 * c * len1; a2.y -= ny2 * c * len1; }
                if (!b2.fixed) { b2.x += nx2 * c * len1; b2.y += ny2 * c * len1; }
              }
            }
          }
          break;
        }
        case "perpendicular": {
          const s1 = doc.segments.find((s) => s.id === constraint.seg1);
          const s2 = doc.segments.find((s) => s.id === constraint.seg2);
          if (s1?.type === "line" && s2?.type === "line") {
            const a1 = pointMap.get(s1.p1), b1 = pointMap.get(s1.p2);
            const a2 = pointMap.get(s2.p1), b2 = pointMap.get(s2.p2);
            if (a1 && b1 && a2 && b2) {
              const dx1 = b1.x - a1.x, dy1 = b1.y - a1.y;
              const dx2 = b2.x - a2.x, dy2 = b2.y - a2.y;
              const dot = dx1 * dx2 + dy1 * dy2;
              const len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
              const len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
              if (len1 > 1e-10 && len2 > 1e-10) {
                const err = dot / (len1 * len2);
                maxResidual = Math.max(maxResidual, Math.abs(err));
                const nx1 = dx1 / len1, ny1 = dy1 / len1;
                const c = err * 0.25;
                if (!a1.fixed) { a1.x += nx1 * c * len2; a1.y += ny1 * c * len2; }
                if (!b1.fixed) { b1.x -= nx1 * c * len2; b1.y -= ny1 * c * len2; }
                const nx2 = dx2 / len2, ny2 = dy2 / len2;
                if (!a2.fixed) { a2.x += nx2 * c * len1; a2.y += ny2 * c * len1; }
                if (!b2.fixed) { b2.x -= nx2 * c * len1; b2.y -= ny2 * c * len1; }
              }
            }
          }
          break;
        }
        case "equal_length": {
          const s1 = doc.segments.find((s) => s.id === constraint.seg1);
          const s2 = doc.segments.find((s) => s.id === constraint.seg2);
          if (s1?.type === "line" && s2?.type === "line") {
            const a1 = pointMap.get(s1.p1), b1 = pointMap.get(s1.p2);
            const a2 = pointMap.get(s2.p1), b2 = pointMap.get(s2.p2);
            if (a1 && b1 && a2 && b2) {
              const len1 = distance(a1, b1);
              const len2 = distance(a2, b2);
              if (len1 > 1e-10 && len2 > 1e-10) {
                const err = len1 - len2;
                maxResidual = Math.max(maxResidual, Math.abs(err));
                const dir1x = (b1.x - a1.x) / len1, dir1y = (b1.y - a1.y) / len1;
                const dir2x = (b2.x - a2.x) / len2, dir2y = (b2.y - a2.y) / len2;
                const c = err * 0.25;
                if (!a1.fixed) { a1.x += dir1x * c; a1.y += dir1y * c; }
                if (!b1.fixed) { b1.x -= dir1x * c; b1.y -= dir1y * c; }
                if (!a2.fixed) { a2.x -= dir2x * c; a2.y -= dir2y * c; }
                if (!b2.fixed) { b2.x += dir2x * c; b2.y += dir2y * c; }
              }
            }
          }
          break;
        }
        case "angle": {
          const s1 = doc.segments.find((s) => s.id === constraint.seg1);
          const s2 = doc.segments.find((s) => s.id === constraint.seg2);
          if (s1?.type === "line" && s2?.type === "line") {
            const a1 = pointMap.get(s1.p1), b1 = pointMap.get(s1.p2);
            const a2 = pointMap.get(s2.p1), b2 = pointMap.get(s2.p2);
            if (a1 && b1 && a2 && b2) {
              const dx1 = b1.x - a1.x, dy1 = b1.y - a1.y;
              const dx2 = b2.x - a2.x, dy2 = b2.y - a2.y;
              const dot = dx1 * dx2 + dy1 * dy2;
              const cross = dx1 * dy2 - dy1 * dx2;
              const currentAngle = Math.atan2(cross, dot);
              const targetAngle = (constraint.angleDeg * Math.PI) / 180;
              const err = currentAngle - targetAngle;
              maxResidual = Math.max(maxResidual, Math.abs(err));
              const len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
              if (len2 > 1e-10 && !a2.fixed && !b2.fixed) {
                const desiredAngle = Math.atan2(dy1, dx1) + targetAngle;
                b2.x = a2.x + Math.cos(desiredAngle) * len2;
                b2.y = a2.y + Math.sin(desiredAngle) * len2;
              }
            }
          }
          break;
        }
        case "radius": {
          const seg = doc.segments.find((s) => s.id === constraint.segmentId);
          if (seg && seg.type === "circle") {
            const err = seg.radius - constraint.radiusMm;
            maxResidual = Math.max(maxResidual, Math.abs(err));
            (seg as { radius: number }).radius = constraint.radiusMm;
          }
          break;
        }
        case "diameter": {
          const seg = doc.segments.find((s) => s.id === constraint.segmentId);
          if (seg && seg.type === "circle") {
            const targetR = constraint.diameterMm / 2;
            const err = seg.radius - targetR;
            maxResidual = Math.max(maxResidual, Math.abs(err));
            (seg as { radius: number }).radius = targetR;
          }
          break;
        }
        case "tangent": {
          const s1 = doc.segments.find((s) => s.id === constraint.seg1);
          const s2 = doc.segments.find((s) => s.id === constraint.seg2);
          if (s1?.type === "line" && s2?.type === "circle") {
            const p1 = pointMap.get(s1.p1), p2 = pointMap.get(s1.p2);
            const center = pointMap.get(s2.center);
            if (p1 && p2 && center) {
              const dx = p2.x - p1.x, dy = p2.y - p1.y;
              const len = Math.sqrt(dx * dx + dy * dy);
              if (len > 1e-10) {
                const nx = -dy / len, ny = dx / len;
                const dist = (center.x - p1.x) * nx + (center.y - p1.y) * ny;
                const err = Math.abs(dist) - s2.radius;
                maxResidual = Math.max(maxResidual, Math.abs(err));
                const c = err * 0.5 * Math.sign(dist);
                if (!p1.fixed) { p1.x += nx * c; p1.y += ny * c; }
                if (!p2.fixed) { p2.x += nx * c; p2.y += ny * c; }
              }
            }
          }
          break;
        }
      }
    }

    if (maxResidual < tolerance) break;
  }

  return {
    ...doc,
    points,
    metadata: { ...doc.metadata, modified: new Date().toISOString() },
  };
}

// ---- React Component -------------------------------------------------------

export function SketchCanvas({
  initialDocument,
  onChange,
  onExportSVG,
  onSolveRequest,
  kernelDiagnostics,
  constraintPrevention,
  onApplyConstraint,
  onEditRequest,
  width = 800,
  height = 600,
  gridSnap = true,
  gridSize = 10,
}: SketchCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [doc, setDoc] = useState<SketchDocument>(initialDocument ?? emptyDocument());
  const [tool, setTool] = useState<SketchTool>("select");
  const [drawing, setDrawing] = useState<{ startX: number; startY: number } | null>(null);
  const [hoverPoint, setHoverPoint] = useState<string | null>(null);
  const [selectedEntity, setSelectedEntity] = useState<string | null>(null);

  // ── Wave D1.4: kernel-owned editing + sketch undo ──────────────────────
  // The undo stack is the D0 two-stack pattern (domain/sketchUndo.ts) over
  // THE document — a separate stack from D0's geometry undo (R4). Diagnostics
  // are never snapshotted: a restored document is a NEW object, so the
  // owner's evidence-invalidation clears stale D1.3 diagnostics.
  const undoStackRef = useRef(new SketchUndoStack<SketchDocument>(50));
  const [undoStatus, setUndoStatus] = useState(
    () => ({ canUndo: false, canRedo: false, undoDepth: 0, redoDepth: 0 })
  );
  // The kernel edit message (refusals), rendered under the toolbar. No
  // message means nothing happened — never a reassuring default.
  const [editMessage, setEditMessage] = useState<string | null>(null);
  // An in-flight drag of a point. The drag's LIVE preview mutates the local
  // document (explicitly heuristic, like the local diagnostics preview); the
  // FINAL position goes through the kernel edit path on mouse-up, so the
  // committed geometry is always the solver's answer, never the raw intent.
  const [dragPoint, setDragPoint] = useState<string | null>(null);

  const syncUndoStatus = useCallback(() => {
    setUndoStatus(undoStackRef.current.status());
  }, []);

  /**
   * Run one kernel edit as ONE undo transaction: snapshot before, apply the
   * kernel outcome after. A refused edit leaves the document unchanged and
   * surfaces the typed reason.
   */
  const runEdit = useCallback(
    async (op: import("../../domain/sketchEdit").SketchEditOp, description: string, snapshot = true) => {
      if (!onEditRequest) {
        setEditMessage("kernel editing is unavailable (no edit bridge wired)");
        return;
      }
      if (snapshot) {
        undoStackRef.current.beforeMutation(doc, description);
      }
      const result = await onEditRequest(doc, op);
      if (result.ok) {
        setEditMessage(null);
        setDoc(result.doc);
        setDiagnostics(evaluateDiagnostics(result.doc));
      } else {
        // Undo the snapshot: a refused edit is NOT a transaction.
        undoStackRef.current.undo(doc);
        setEditMessage(
          result.message +
            (result.error ? ` — ${JSON.stringify(result.error)}` : ""),
        );
      }
      syncUndoStatus();
    },
    [doc, onEditRequest, syncUndoStatus]
  );

  const handleUndo = useCallback(() => {
    const r = undoStackRef.current.undo(doc);
    if (!r) return;
    setDoc(r.doc);
    setDiagnostics(evaluateDiagnostics(r.doc));
    setUndoStatus(undoStackRef.current.status());
  }, [doc]);

  const handleRedo = useCallback(() => {
    const r = undoStackRef.current.redo(doc);
    if (!r) return;
    setDoc(r.doc);
    setDiagnostics(evaluateDiagnostics(r.doc));
    setUndoStatus(undoStackRef.current.status());
  }, [doc]);

  const handleDeleteSelected = useCallback(() => {
    if (!selectedEntity) return;
    const isPoint = doc.points.some((p) => p.id === selectedEntity);
    void runEdit(
      { op: "delete_entity", entity: { kind: isPoint ? "point" : "edge", id: selectedEntity } },
      "delete selected",
    );
    setSelectedEntity(null);
  }, [selectedEntity, doc.points, runEdit]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        handleDeleteSelected();
      } else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))) {
        e.preventDefault();
        handleRedo();
      }
    },
    [handleDeleteSelected, handleUndo, handleRedo]
  );
  const [diagnostics, setDiagnostics] = useState<SolverDiagnostics | null>(null);
  // Keep persistence notifications outside React's state-updater callback.
  // The callback can be evaluated during a render; updating SketchContext from
  // there causes a cross-component render update warning and is not reliable
  // under concurrent rendering.
  const lastEmittedDocument = useRef<SketchDocument>(doc);
  /**
   * Wave D1.2 / SKETCH-043: the probe-gated constraint applier, published so a
   * constraint tool inside the canvas cannot reach the document any other way.
   * A ref rather than state because the tools need the CURRENT applier during a
   * gesture, not a value captured at render.
   */
  const sketchConstraintApplier = useRef<
    ((constraint: SketchConstraint) => Promise<ConstraintApplicationOutcome | null>) | null
  >(null);

  useEffect(() => {
    if (lastEmittedDocument.current !== doc) {
      lastEmittedDocument.current = doc;
      onChange?.(doc);
    }
  }, [doc, onChange]);

  const getCanvasCoords = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>): { x: number; y: number } => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      let x = e.clientX - rect.left;
      let y = e.clientY - rect.top;
      if (gridSnap) {
        x = snapToGrid(x, gridSize);
        y = snapToGrid(y, gridSize);
      }
      return { x, y };
    },
    [gridSnap, gridSize]
  );

  const updateDoc = useCallback(
    (updater: (prev: SketchDocument) => SketchDocument) => {
      setDoc((prev) => updater(prev));
    },
    []
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const { x, y } = getCanvasCoords(e);

      switch (tool) {
        case "point": {
          const id = newId();
          updateDoc((prev) => ({
            ...prev,
            points: [...prev.points, { id, x, y, fixed: false }],
          }));
          break;
        }
        case "line":
        case "rectangle":
        case "arc":
        case "circle":
        case "dimension": {
          setDrawing({ startX: x, startY: y });
          break;
        }
        case "trim": {
          const hit = findNearestSegment(doc, x, y);
          if (hit && hit.distance < 20 && hit.segment.type === "line") {
            // SKETCH-014: the TARGET is chosen with the existing canvas
            // selection helpers (UI-side); the MUTATION goes through the
            // kernel edit path (move_line_endpoint), so the committed
            // geometry is kernel-validated and re-solved.
            const mutated = trimSegment(doc, hit.segment.id, x, y);
            const seg = doc.segments.find((s) => s.id === hit.segment.id);
            if (seg && seg.type === "line") {
              const b1 = doc.points.find((p) => p.id === seg.p1)!;
              const b2 = doc.points.find((p) => p.id === seg.p2)!;
              const a1 = mutated.points.find((p) => p.id === seg.p1)!;
              const a2 = mutated.points.find((p) => p.id === seg.p2)!;
              const movedEnd =
                Math.hypot(a1.x - b1.x, a1.y - b1.y) > 1e-9
                  ? { end: "start" as const, x: a1.x, y: a1.y }
                  : Math.hypot(a2.x - b2.x, a2.y - b2.y) > 1e-9
                    ? { end: "end" as const, x: a2.x, y: a2.y }
                    : null;
              if (movedEnd) {
                void runEdit(
                  { op: "move_line_endpoint", segmentId: hit.segment.id, ...movedEnd },
                  "trim",
                );
              }
            }
          }
          break;
        }
        case "extend": {
          const hit = findNearestSegment(doc, x, y);
          if (hit && hit.distance < 20 && hit.segment.type === "line") {
            // SKETCH-015: the kernel computes the intersection itself; the
            // canvas only nominates the OTHER segment (nearest to the click).
            const other = findNearestSegment(
              doc,
              x,
              y,
            );
            const otherId =
              other && other.segment.id !== hit.segment.id && other.segment.type === "line"
                ? other.segment.id
                : doc.segments.find((s) => s.id !== hit.segment.id && s.type === "line")?.id;
            if (otherId) {
              void runEdit(
                { op: "extend_to_intersection", segmentId: hit.segment.id, otherId },
                "extend",
              );
            }
          }
          break;
        }
        case "select": {
          // Find nearest point
          let nearest: string | null = null;
          let minDist = 15;
          for (const p of doc.points) {
            const d = Math.sqrt((p.x - x) ** 2 + (p.y - y) ** 2);
            if (d < minDist) {
              minDist = d;
              nearest = p.id;
            }
          }
          setSelectedEntity(nearest);
          if (nearest) {
            // ONE undo transaction per drag gesture: snapshot at gesture
            // start, not per pointer-move event (D1.4 plan §7).
            undoStackRef.current.beforeMutation(doc, "move point");
            syncUndoStatus();
            setDragPoint(nearest);
          } else {
            const seg = findNearestSegment(doc, x, y);
            setSelectedEntity(seg && seg.distance < 20 ? seg.segment.id : null);
          }
          break;
        }
      }
    },
    [tool, getCanvasCoords, updateDoc, doc.points]
  );

  const handleMouseUp = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const { x, y } = getCanvasCoords(e);
      // Wave D1.4: finalize a point drag through the KERNEL edit path. The
      // live preview during the move was local; the committed position is
      // the kernel-validated, re-solved geometry. The undo transaction was
      // already opened at drag start — no second snapshot.
      if (dragPoint) {
        const p = doc.points.find((pt) => pt.id === dragPoint);
        setDragPoint(null);
        if (p) {
          void runEdit(
            { op: "move_point", pointId: dragPoint, x: p.x, y: p.y },
            "move point",
            false,
          );
        }
        return;
      }
      if (!drawing) return;

      switch (tool) {
        case "line": {
          const p1Id = newId();
          const p2Id = newId();
          const segId = newId();
          updateDoc((prev) => ({
            ...prev,
            points: [
              ...prev.points,
              { id: p1Id, x: drawing.startX, y: drawing.startY, fixed: false },
              { id: p2Id, x, y, fixed: false },
            ],
            segments: [...prev.segments, { id: segId, type: "line", p1: p1Id, p2: p2Id }],
          }));
          break;
        }
        case "rectangle": {
          updateDoc((prev) =>
            addCornerRectangle(prev, drawing.startX, drawing.startY, x, y),
          );
          break;
        }
        case "circle": {
          const centerId = newId();
          const r = Math.sqrt((x - drawing.startX) ** 2 + (y - drawing.startY) ** 2);
          const segId = newId();
          updateDoc((prev) => ({
            ...prev,
            points: [...prev.points, { id: centerId, x: drawing.startX, y: drawing.startY, fixed: false }],
            segments: [...prev.segments, { id: segId, type: "circle", center: centerId, radius: r }],
          }));
          break;
        }
      }

      setDrawing(null);
    },
    [drawing, tool, getCanvasCoords, updateDoc, dragPoint, doc.points, runEdit]
  );

  // ---- Render ---------------------------------------------------------------

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    // Grid
    ctx.strokeStyle = "#1a2332";
    ctx.lineWidth = 0.5;
    for (let x = 0; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const pointMap = new Map<string, SketchPoint>();
    for (const p of doc.points) pointMap.set(p.id, p);

    // Segments
    ctx.strokeStyle = "#e0e0e0";
    ctx.lineWidth = 1.5;
    for (const seg of doc.segments) {
      switch (seg.type) {
        case "line": {
          const p1 = pointMap.get(seg.p1);
          const p2 = pointMap.get(seg.p2);
          if (p1 && p2) {
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
          break;
        }
        case "circle": {
          const center = pointMap.get(seg.center);
          if (center) {
            ctx.beginPath();
            ctx.arc(center.x, center.y, seg.radius, 0, Math.PI * 2);
            ctx.stroke();
          }
          break;
        }
        case "arc": {
          const center = pointMap.get(seg.center);
          const start = pointMap.get(seg.start);
          const end = pointMap.get(seg.end);
          if (center && start && end) {
            const r = distance(center, start);
            const startAngle = Math.atan2(start.y - center.y, start.x - center.x);
            const endAngle = Math.atan2(end.y - center.y, end.x - center.x);
            ctx.beginPath();
            ctx.arc(center.x, center.y, r, startAngle, endAngle, seg.clockwise);
            ctx.stroke();
          }
          break;
        }
      }
    }

    // Points
    for (const p of doc.points) {
      const isSelected = selectedEntity === p.id;
      const isHover = hoverPoint === p.id;
      ctx.fillStyle = isSelected ? "#00d4c8" : isHover ? "#4a9eff" : "#8899aa";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.fixed ? 5 : 3, 0, Math.PI * 2);
      ctx.fill();

      if (p.fixed) {
        ctx.strokeStyle = "#00d4c8";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x - 7, p.y - 7);
        ctx.lineTo(p.x + 7, p.y - 7);
        ctx.lineTo(p.x + 7, p.y + 7);
        ctx.stroke();
      }
    }

    // Dimension annotations
    ctx.font = "10px monospace";
    ctx.fillStyle = "#667788";
    for (const c of doc.constraints) {
      if (c.type === "distance") {
        const p1 = pointMap.get(c.p1);
        const p2 = pointMap.get(c.p2);
        if (p1 && p2) {
          const mx = (p1.x + p2.x) / 2;
          const my = (p1.y + p2.y) / 2;
          ctx.fillText(`${c.distanceMm.toFixed(1)} mm`, mx + 5, my - 5);
        }
      }
    }

    // Drawing preview
    if (drawing) {
      ctx.strokeStyle = "#00d4c880";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      if (tool === "line") {
        // Will be drawn on mouse move
      }
      ctx.setLineDash([]);
    }
  }, [doc, width, height, gridSize, selectedEntity, hoverPoint, drawing, tool]);

  // ---- Export ----------------------------------------------------------------

  const handleExportSVG = useCallback(() => {
    const svg = documentToSVG(doc, width, height);
    onExportSVG?.(svg);
  }, [doc, width, height, onExportSVG]);

  const handleSolve = useCallback(async () => {
    if (onSolveRequest) {
      const solved = await onSolveRequest(doc);
      if (solved) {
        setDoc(solved);
        setDiagnostics(evaluateDiagnostics(solved));
      }
    } else {
      updateDoc((prev) => {
        const solved = solveConstraints(prev);
        setDiagnostics(evaluateDiagnostics(solved));
        return solved;
      });
    }
  }, [doc, onSolveRequest, updateDoc]);

  /**
   * Wave D1.2 / SKETCH-043: add a constraint ONLY if the kernel says it may be
   * added.
   *
   * The document is mutated in the `applied` branch and NOWHERE ELSE. A refused
   * or indeterminate outcome leaves the document byte-identical, so there is no
   * path here that discards a constraint quietly or records one the kernel
   * rejected — the caller sees the outcome and the canvas shows it, and the
   * sketch never claims to hold something it does not.
   */
  const applyConstraint = useCallback(
    async (constraint: SketchConstraint): Promise<ConstraintApplicationOutcome | null> => {
      if (!onApplyConstraint) {
        // No probe path configured. Say so rather than applying unprobed: an
        // unprobed constraint is not a safe one, it is an unexamined one.
        return {
          kind: "indeterminate",
          constraint,
          message:
            "Not applied: no conflict-prevention handler is configured, so the kernel was never asked and nothing was changed.",
        };
      }
      const outcome = await onApplyConstraint(constraint);
      if (outcome?.kind === "applied") {
        updateDoc((prev) => ({
          ...prev,
          constraints: [...prev.constraints, constraint],
          metadata: { ...prev.metadata, modified: new Date().toISOString() },
        }));
      }
      return outcome;
    },
    [onApplyConstraint, updateDoc],
  );

  // Exposed for the constraint tools and for owner surfaces that drive an
  // application through the kernel probe rather than editing the document
  // directly. A direct `doc.constraints.push` bypasses the probe entirely, which
  // is precisely the path SKETCH-043 closes.
  useEffect(() => {
    sketchConstraintApplier.current = applyConstraint;
  }, [applyConstraint]);

  // ---- Toolbar ---------------------------------------------------------------

  const tools: { id: SketchTool; label: string; icon: string }[] = [
    { id: "rectangle", label: "Rectangle", icon: "Rect" },
    { id: "select", label: "Select", icon: "⊹" },
    { id: "point", label: "Point", icon: "•" },
    { id: "line", label: "Line", icon: "╲" },
    { id: "arc", label: "Arc", icon: "◠" },
    { id: "circle", label: "Circle", icon: "○" },
    { id: "spline", label: "Spline", icon: "∿" },
    { id: "dimension", label: "Dim", icon: "↔" },
    { id: "trim", label: "Trim", icon: "✂" },
    { id: "extend", label: "Extend", icon: "⟶" },
  ];

  return (
    <div
      style={{ display: "flex", flexDirection: "column", gap: 8 }}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      data-testid="sketch-canvas-root"
    >
      {/* Toolbar */}
      <div style={{ display: "flex", gap: 4, padding: "4px 0" }}>
        {tools.map((t) => (
          <button
            key={t.id}
            onClick={() => setTool(t.id)}
            title={t.label}
            style={{
              padding: "4px 8px",
              background: tool === t.id ? "#00d4c8" : "#1a2332",
              color: tool === t.id ? "#0a0f14" : "#8899aa",
              border: "1px solid #2a3a4a",
              borderRadius: 4,
              cursor: "pointer",
              fontSize: 12,
              fontFamily: "monospace",
            }}
          >
            {t.icon} {t.label}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        {/* Wave D1.4: sketch undo/redo. Disabled at the stack ends — a
            disabled button is honest; an always-enabled one that does nothing
            is not. */}
        <button
          onClick={handleUndo}
          disabled={!undoStatus.canUndo}
          data-testid="sketch-undo"
          title="Undo (Ctrl+Z)"
          style={{
            padding: "4px 8px",
            background: "#1a2332",
            color: undoStatus.canUndo ? "#4a9eff" : "#445566",
            border: "1px solid #2a3a4a",
            borderRadius: 4,
            cursor: undoStatus.canUndo ? "pointer" : "default",
            fontSize: 12,
            fontFamily: "monospace",
          }}
        >
          ↺ Undo
        </button>
        <button
          onClick={handleRedo}
          disabled={!undoStatus.canRedo}
          data-testid="sketch-redo"
          title="Redo (Ctrl+Y)"
          style={{
            padding: "4px 8px",
            background: "#1a2332",
            color: undoStatus.canRedo ? "#4a9eff" : "#445566",
            border: "1px solid #2a3a4a",
            borderRadius: 4,
            cursor: undoStatus.canRedo ? "pointer" : "default",
            fontSize: 12,
            fontFamily: "monospace",
          }}
        >
          ↻ Redo
        </button>
        <button
          onClick={handleDeleteSelected}
          disabled={!selectedEntity}
          data-testid="sketch-delete"
          title="Delete selected (Del)"
          style={{
            padding: "4px 8px",
            background: "#1a2332",
            color: selectedEntity ? "#ff6b6b" : "#445566",
            border: "1px solid #2a3a4a",
            borderRadius: 4,
            cursor: selectedEntity ? "pointer" : "default",
            fontSize: 12,
            fontFamily: "monospace",
          }}
        >
          ✕ Del
        </button>
        <button
          onClick={handleSolve}
          style={{
            padding: "4px 12px",
            background: "#1a2332",
            color: "#00d4c8",
            border: "1px solid #00d4c840",
            borderRadius: 4,
            cursor: "pointer",
            fontSize: 12,
            fontFamily: "monospace",
          }}
        >
          Solve
        </button>
        <button
          onClick={handleExportSVG}
          style={{
            padding: "4px 12px",
            background: "#1a2332",
            color: "#4a9eff",
            border: "1px solid #4a9eff40",
            borderRadius: 4,
            cursor: "pointer",
            fontSize: 12,
            fontFamily: "monospace",
          }}
        >
          Export SVG
        </button>
      </div>

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseMove={(e) => {
          const { x, y } = getCanvasCoords(e);
          // Wave D1.4: live DRAG PREVIEW of a point move. Local and heuristic
          // by design — the committed position comes from the kernel on
          // mouse-up (handleMouseUp → runEdit → sketch_edit → solve).
          if (dragPoint) {
            updateDoc((prev) => ({
              ...prev,
              points: prev.points.map((p) =>
                p.id === dragPoint ? { ...p, x, y } : p,
              ),
            }));
            return;
          }
          let nearest: string | null = null;
          let minDist = 15;
          for (const p of doc.points) {
            const d = Math.sqrt((p.x - x) ** 2 + (p.y - y) ** 2);
            if (d < minDist) {
              minDist = d;
              nearest = p.id;
            }
          }
          setHoverPoint(nearest);
        }}
        style={{
          background: "#0a0f14",
          border: "1px solid #2a3a4a",
          borderRadius: 4,
          cursor: tool === "select" ? "default" : "crosshair",
        }}
      />

      {/* Status bar */}
      <div
        style={{
          display: "flex",
          gap: 16,
          fontSize: 11,
          fontFamily: "monospace",
          color: "#667788",
          padding: "2px 0",
        }}
      >
        <span>Points: {doc.points.length}</span>
        <span>Segments: {doc.segments.length}</span>
        <span>Constraints: {doc.constraints.length}</span>
        <span>Tool: {tool}</span>
        {selectedEntity && <span>Selected: {selectedEntity}</span>}
      </div>

      {/* Wave D1.4: kernel edit feedback. Rendered ONLY when the kernel (or
          the missing edit bridge) refused or failed — never a default
          "everything is fine" line. */}
      {editMessage && (
        <div
          data-testid="sketch-edit-message"
          style={{ fontSize: 11, fontFamily: "monospace", color: "#f0a030" }}
        >
          ⚠ {editMessage}
        </div>
      )}

      {/* Wave D1.2 / SKETCH-043 — CONFLICT PREVENTION.
          Rendered only from a real `applyConstraintWithPrevention` outcome, which
          is a real `sketch_probe_constraint` IPC round trip. There is no local
          fallback and no default: with no outcome there is no banner, because a
          reassuring "no conflicts" that nobody checked is the one failure mode
          this feature must not have.

          Three visually distinct states, matching the three outcome kinds. In
          particular `indeterminate` is styled as a WARNING, never as success —
          the probe failed, which means the kernel gave no evidence, and that is
          not the same as the kernel finding nothing. */}
      {constraintPrevention && (
        <div
          data-testid="constraint-prevention"
          data-outcome={constraintPrevention.kind}
          style={{
            padding: 8,
            background: "#0d1520",
            border: `1px solid ${
              constraintPrevention.kind === "applied"
                ? "#00d4c880"
                : constraintPrevention.kind === "refused"
                  ? "#ff6b6b80"
                  : "#f0a03080"
            }`,
            borderRadius: 4,
            fontSize: 11,
            fontFamily: "monospace",
            color: "#aabccb",
            marginBottom: 4,
          }}
        >
          <div
            data-testid="constraint-prevention-message"
            style={{
              fontWeight: "bold",
              color:
                constraintPrevention.kind === "applied"
                  ? "#00d4c8"
                  : constraintPrevention.kind === "refused"
                    ? "#ff6b6b"
                    : "#f0a030",
            }}
          >
            {constraintPrevention.kind === "applied"
              ? "Constraint applied."
              : constraintPrevention.kind === "refused"
                ? "Constraint refused."
                : "Constraint not applied — no kernel verdict."}
          </div>

          {constraintPrevention.kind === "refused" && (
            <div data-testid="constraint-prevention-refusal">
              {constraintPrevention.refusal.message}
              {constraintPrevention.refusal.preExistingConflicts.length > 0 && (
                <div style={{ color: "#f0a030" }}>
                  ⚠ This sketch already contained{" "}
                  {constraintPrevention.refusal.preExistingConflicts.length} conflict(s) before
                  this edit:{" "}
                  {constraintPrevention.refusal.preExistingConflicts
                    .map(
                      (c) =>
                        `#${c.existing} ${c.existing_type} vs #${c.candidate} ${c.candidate_type} (${c.kind})`,
                    )
                    .join("; ")}
                </div>
              )}
            </div>
          )}

          {constraintPrevention.kind === "indeterminate" && (
            <div data-testid="constraint-prevention-indeterminate">
              {constraintPrevention.message}
            </div>
          )}

          {constraintPrevention.kind === "applied" &&
            constraintPrevention.warnings.map((w, i) => (
              <div key={i} data-testid="constraint-prevention-warning" style={{ color: "#f0a030" }}>
                ⚠ {w.message}
              </div>
            ))}

          {constraintPrevention.kind === "applied" && constraintPrevention.verdict === "redundant" && (
            <div data-testid="constraint-prevention-verdict" style={{ color: "#8899aa" }}>
              Kernel verdict: redundant (applicable, but repeats an existing constraint).
            </div>
          )}
        </div>
      )}

      {/* AUTHORITATIVE kernel evidence — present ONLY when a real
          sketch_solve IPC round trip has run for the current document. The
          owner clears it on edits and on failure; the canvas never invents
          it. Unsupported geometry (arcs/splines) demotes the verdict to
          PARTIAL because the kernel never saw those entities. */}
      {kernelDiagnostics && (
        <div
          data-testid="kernel-diagnostics"
          style={{
            padding: 8,
            background: "#0d1520",
            border: `1px solid ${kernelDiagnostics.converged ? "#00d4c880" : "#ff6b6b80"}`,
            borderRadius: 4,
            fontSize: 11,
            fontFamily: "monospace",
            color: "#aabccb",
            marginBottom: 4,
          }}
        >
          <div style={{ display: "flex", gap: 16, marginBottom: 4, alignItems: "baseline" }}>
            <span
              data-testid="kernel-status-label"
              style={{
                color: kernelDiagnostics.converged && kernelDiagnostics.unsupported.length === 0 ? "#00d4c8" : "#ff6b6b",
                fontWeight: "bold",
              }}
            >
              {kernelStatusLabel(kernelDiagnostics)}
            </span>
            <span data-testid="kernel-status-detail">{kernelStatusDetail(kernelDiagnostics)}</span>
          </div>
          {/* Wave D1.2 / SKETCH-041: the kernel's PROVEN conflict pairs, named by
              index and variant. `kernelConflictSummary` returns null when there is
              no evidence at all, which renders nothing here — the absence of this
              line means "the kernel reported no conflicts", NOT "the sketch is
              sound". Whole-sketch classification is D1.3 and is deliberately not
              implied by the absence of a warning here. */}
          {kernelConflictSummary(kernelDiagnostics) && (
            <div data-testid="kernel-conflict-summary" style={{ color: "#ff6b6b" }}>
              ⚠ {kernelConflictSummary(kernelDiagnostics)}
            </div>
          )}
          {kernelDiagnostics.unsupported.length > 0 && (
            <div data-testid="kernel-unsupported-list" style={{ color: "#f0a030" }}>
              {kernelDiagnostics.unsupported.map((u) => (
                <div key={u.id}>
                  ⚠ {u.type} {u.id}: {u.reason}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* LOCAL PREVIEW — heuristic, computed in the browser, NOT kernel
          evidence. Kept for immediate interactive feedback only; it can never
          overwrite or impersonate the authoritative block above. */}
      {diagnostics && (
        <div
          style={{
            padding: 8,
            background: "#111a24",
            border: `1px solid ${diagnostics.status === "well-constrained" ? "#00d4c840" : diagnostics.status === "over-constrained" ? "#ff6b6b40" : "#f0a03040"}`,
            borderRadius: 4,
            fontSize: 11,
            fontFamily: "monospace",
            color: "#8899aa",
            maxHeight: 200,
            overflow: "auto",
          }}
        >
          <div style={{ display: "flex", gap: 16, marginBottom: 4 }}>
            <span style={{
              color: diagnostics.status === "well-constrained" ? "#00d4c8" : diagnostics.status === "over-constrained" ? "#ff6b6b" : "#f0a030",
              fontWeight: "bold",
            }}>
              {diagnostics.status === "well-constrained" ? "✓ Well-Constrained (local preview)" :
               diagnostics.status === "over-constrained" ? "✗ Over-Constrained (local preview)" :
               "△ Under-Constrained (local preview)"}
            </span>
            <span>DOF: {diagnostics.freeDof} free / {diagnostics.constraintDof} constrained</span>
            <span>Iterations: {diagnostics.iterations}</span>
            <span>Max Residual: {diagnostics.maxResidual.toExponential(2)}</span>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 4 }}>
            <thead>
              <tr style={{ color: "#667788", textAlign: "left" }}>
                <th style={{ padding: "2px 8px 2px 0" }}>Constraint</th>
                <th style={{ padding: "2px 8px" }}>Residual</th>
                <th style={{ padding: "2px 8px" }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {diagnostics.constraints.map((d, i) => (
                <tr key={i}>
                  <td style={{ padding: "1px 8px 1px 0" }}>{d.constraint.type}</td>
                  <td style={{ padding: "1px 8px" }}>{d.residual.toExponential(2)}</td>
                  <td style={{ padding: "1px 8px", color: d.satisfied ? "#00d4c8" : "#ff6b6b" }}>
                    {d.satisfied ? "✓" : "✗"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default SketchCanvas;
