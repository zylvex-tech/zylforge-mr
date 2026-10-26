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
  // D1.5 / SKETCH-013: a PROJECTED reference line. It owns its own points
  // (fresh ids), but its geometry is DERIVED from `sourceId` by the kernel on
  // every solve - four always-on projection equations pin its endpoints onto
  // the source edge's. The stored coordinates are only the last solved
  // snapshot; the relation (doc.projections) is the truth.
  | { id: string; type: "projected_line"; p1: string; p2: string; sourceId: string }
  | { id: string; type: "arc"; center: string; start: string; end: string; clockwise: boolean }
  | { id: string; type: "circle"; center: string; radius: number }
  | { id: string; type: "spline"; controlPoints: string[] }
  // SKETCH-007: axis-aligned ellipse. The CENTRE is a solver point
  // (coincident / distance / concentric apply to it); the semi-axes are
  // numeric entity parameters — they are reported as unsupported-by-solver
  // with that exact reason, never silently claimed as constrained.
  | { id: string; type: "ellipse"; center: string; aMm: number; bMm: number };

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
  | { type: "symmetric"; p1: string; p2: string; axisSegmentId: string }
  // ── Wave D1.4 closure (SKETCH-021): pattern instance linkage ──────────────
  // Created BY THE KERNEL when a pattern is applied, one per corresponding
  // point pair of every instance, and replayed into this document through the
  // id maps. They are ordinary solver constraints afterwards: editing the seed
  // propagates to the instances on the next solve, and a deletion cascade
  // removes them. `pattern_rotation` carries RADIANS on the wire but degrees
  // here, like `angle`.
  | { type: "pattern_offset"; p1: string; p2: string; dx: number; dy: number }
  | {
      type: "pattern_rotation";
      p1: string;
      p2: string;
      cx: number;
      cy: number;
      angleRad: number;
    };

/** D1.5: an associative projection relation in CANVAS id space. */
export type SketchProjectionRelation = {
  projectedId: string;
  sourceId: string;
};

export type SketchDocument = {
  points: SketchPoint[];
  segments: SketchSegment[];
  constraints: SketchConstraint[];
  /** D1.5 / SKETCH-013: associative projection relations (reference lines
   *  derived from source lines by the kernel solver). */
  projections?: SketchProjectionRelation[];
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
  | "slot"
  | "polygon"
  | "ellipse"
  | "dimension"
  | "trim"
  | "extend"
  // ── Wave D1.4 closure: the kernel editing primitives become tools ─────────
  | "split"
  | "offset"
  | "mirror"
  | "fillet"
  | "chamfer"
  | "stretch"
  | "project";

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
  /**
   * D1.5: which principal datums are drawn on the canvas. Display ONLY —
   * the projections are exact (an axis is the line through the sketch origin
   * along its direction; a datum plane intersects the sketch plane in the
   * line through the origin along the projection of its normal), but they
   * never touch the document or the kernel.
   */
  visibleDatums?: ReadonlySet<string>;
};

// ---- Helpers ---------------------------------------------------------------

// Wave D2 / Vertical A tool defaults. The kernel authors the corresponding
// constraints (Radius for the slot rims, inscribe Distances + EqualLength
// chords for the polygon), so both stay editable dimensions after creation —
// these constants are only the AUTHORING defaults.
const SLOT_DEFAULT_RADIUS_MM = 10;
const POLYGON_DEFAULT_SIDES = 6;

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
      case "ellipse": {
        const center = pointMap.get(seg.center);
        if (center) {
          parts.push(
            `  <ellipse cx="${center.x}" cy="${center.y}" rx="${seg.aMm}" ry="${seg.bMm}" />`,
          );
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
  visibleDatums,
}: SketchCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [doc, setDoc] = useState<SketchDocument>(initialDocument ?? emptyDocument());
  const [tool, setTool] = useState<SketchTool>("select");
  const [drawing, setDrawing] = useState<{ startX: number; startY: number } | null>(null);
  const [hoverPoint, setHoverPoint] = useState<string | null>(null);
  /**
   * Wave D1.4 closure: the selection is a SET of entity ids (points and
   * segments). A plain click selects one entity (and clears the rest);
   * ctrl/shift+click toggles into the set. The transform/pattern actions and
   * the delete button operate on the whole set.
   */
  const [selectedEntities, setSelectedEntities] = useState<string[]>([]);
  // The working picks of a two-stage tool (mirror: entities then axis line;
  // fillet/chamfer: first line then second line). Cleared on tool change and
  // Escape.
  const [toolPicks, setToolPicks] = useState<string[]>([]);
  // The stretch tool's window-selection rectangle (drag 1) and the enclosed
  // point set awaiting the displacement drag (gesture 2).
  const [stretchWindow, setStretchWindow] = useState<
    { x0: number; y0: number; x1: number; y1: number } | null
  >(null);
  const [stretchSet, setStretchSet] = useState<string[]>([]);
  const [stretchOrigin, setStretchOrigin] = useState<{ x: number; y: number } | null>(null);

  /** Clear the per-tool working state (tool switch / Escape). */
  const resetToolState = useCallback(() => {
    setToolPicks([]);
    setStretchWindow(null);
    setStretchSet([]);
    setStretchOrigin(null);
  }, []);

  const switchTool = useCallback(
    (t: SketchTool) => {
      setTool(t);
      resetToolState();
    },
    [resetToolState],
  );

  // Tool parameters. Defaults chosen so a single click executes something
  // sensible; every value is an explicit input the user can change.
  const [paramDx, setParamDx] = useState(10);
  const [paramDy, setParamDy] = useState(0);
  const [paramAngle, setParamAngle] = useState(15);
  const [paramFactor, setParamFactor] = useState(1.25);
  const [paramCount, setParamCount] = useState(3);
  const [paramOffset, setParamOffset] = useState(5);
  const [paramFillet, setParamFillet] = useState(5);
  const [paramChamfer, setParamChamfer] = useState(5);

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

  /**
   * Wave D1.4 closure: delete EVERY selected entity as ONE undo transaction.
   * The kernel decides each cascade; a refusal is reported and skipped, never
   * silently swallowed, and what the kernel accepted is what the document
   * shows.
   */
  const handleDeleteSelected = useCallback(async () => {
    if (selectedEntities.length === 0) return;
    if (!onEditRequest) {
      setEditMessage("kernel editing is unavailable (no edit bridge wired)");
      return;
    }
    undoStackRef.current.beforeMutation(doc, `delete ${selectedEntities.length} selected`);
    let current = doc;
    const failures: string[] = [];
    let deleted = 0;
    for (const id of selectedEntities) {
      const isPoint = current.points.some((p) => p.id === id);
      const result = await onEditRequest(current, {
        op: "delete_entity",
        entity: { kind: isPoint ? "point" : "edge", id },
      });
      if (result.ok) {
        current = result.doc;
        deleted++;
      } else {
        failures.push(`${id}: ${result.message}`);
      }
    }
    if (deleted > 0) {
      setDoc(current);
      setDiagnostics(evaluateDiagnostics(current));
    } else {
      // Nothing the kernel accepted: not a transaction after all.
      undoStackRef.current.undo(doc);
    }
    if (failures.length > 0) {
      setEditMessage(
        `${failures.length} of ${selectedEntities.length} deletions were refused — ${failures.join("; ")}`,
      );
    } else {
      setEditMessage(null);
    }
    setSelectedEntities([]);
    syncUndoStatus();
  }, [selectedEntities, doc, onEditRequest, syncUndoStatus]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        void handleDeleteSelected();
      } else if (e.key === "Escape") {
        // Escape abandons the in-progress tool gesture. A half-picked mirror
        // selection or a stretch window is intent nobody committed.
        resetToolState();
      } else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))) {
        e.preventDefault();
        handleRedo();
      }
    },
    [handleDeleteSelected, handleUndo, handleRedo, resetToolState]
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
      // The element is flex-stretched (and may resize with the window, the AI
      // sidebar, or toolbar wrapping), while the MODEL lives in buffer pixels
      // — the space the 2d context draws in. Map display px -> buffer px so
      // pointer interactions always agree with the rendered geometry no
      // matter the element's on-screen size. (Root cause of the D1.4
      // manual-gate selection failure: raw display px were stored as model
      // coordinates, so any change of the element's rect after drawing
      // silently desynchronised stored geometry from its visible position —
      // clicks on a visible segment missed it.)
      const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
      const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
      let x = (e.clientX - rect.left) * scaleX;
      let y = (e.clientY - rect.top) * scaleY;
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
          // ONE undo transaction per creation gesture (D1.4 plan §7).
          undoStackRef.current.beforeMutation(doc, "add point");
          syncUndoStatus();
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
        case "slot":
        case "polygon":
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
            // canvas only nominates the OTHER segment. The nominee is the
            // nearest OTHER line to the click — never the hit itself and never
            // "the first line in the document" (that fallback could nominate a
            // PARALLEL line, which the kernel rightly refuses as
            // NoIntersection — found by the runtime journey).
            let otherId: string | null = null;
            let otherDist = Number.POSITIVE_INFINITY;
            for (const s of doc.segments) {
              if (s.id === hit.segment.id || s.type !== "line") continue;
              const a = doc.points.find((p) => p.id === s.p1);
              const b = doc.points.find((p) => p.id === s.p2);
              if (!a || !b) continue;
              const mx = (a.x + b.x) / 2;
              const my = (a.y + b.y) / 2;
              const d = Math.hypot(mx - x, my - y);
              if (d < otherDist) {
                otherDist = d;
                otherId = s.id;
              }
            }
            if (otherId) {
              void runEdit(
                { op: "extend_to_intersection", segmentId: hit.segment.id, otherId },
                "extend",
              );
            }
          }
          break;
        }
        case "split": {
          // SKETCH-016: click a line; the kernel splits it at the projected
          // parameter. The parameter is clamped inside so the click can never
          // produce a degenerate zero-length half.
          const hit = findNearestSegment(doc, x, y);
          if (!hit || hit.distance >= 20) break;
          if (hit.segment.type !== "line") {
            setEditMessage("split applies to line segments — click a line");
            break;
          }
          const a = doc.points.find((p) => p.id === (hit.segment as { p1: string }).p1);
          const b = doc.points.find((p) => p.id === (hit.segment as { p2: string }).p2);
          if (!a || !b) break;
          const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
          if (len2 < 1e-12) {
            setEditMessage("split refused: the segment has zero length");
            break;
          }
          const t = Math.min(0.995, Math.max(0.005,
            ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / len2));
          void runEdit({ op: "split_line", segmentId: hit.segment.id, t }, "split");
          break;
        }
        case "mirror": {
          // SKETCH-018: stage 1 — clicks accumulate the entities to reflect;
          // stage 2 — click a LINE to use as the axis. The kernel reflects
          // COPIES across the infinite axis line.
          const hit = findNearestSegment(doc, x, y);
          const picked = toolPicks;
          if (picked.length === 0) {
            if (hit && hit.distance < 20) {
              setToolPicks([hit.segment.id]);
              setEditMessage(
                `mirror: ${picked.length + 1} entity picked — now click the AXIS (a line segment)`,
              );
            }
            break;
          }
          // Stage 2: the axis.
          if (!hit || hit.distance >= 20) break;
          if (hit.segment.type !== "line") {
            setEditMessage("the mirror axis must be a line segment — click a line");
            break;
          }
          if (picked.includes(hit.segment.id)) {
            setEditMessage("the axis cannot be one of the mirrored entities — pick another line");
            break;
          }
          void runEdit(
            { op: "mirror_entities", segmentIds: picked, axisId: hit.segment.id },
            "mirror",
          ).then(() => resetToolState());
          break;
        }
        case "fillet":
        case "chamfer": {
          // SKETCH-020: two clicks on the two lines that share the corner. The
          // kernel refuses shared-with-other-geometry, pinned, or oversized
          // corners with typed evidence.
          const hit = findNearestSegment(doc, x, y);
          if (!hit || hit.distance >= 20) break;
          if (hit.segment.type !== "line") {
            setEditMessage(`${tool} applies to line segments — click a line`);
            break;
          }
          if (toolPicks.length === 0) {
            setToolPicks([hit.segment.id]);
            setEditMessage(`${tool}: first line picked — now click the second line of the corner`);
            break;
          }
          const [first] = toolPicks;
          if (first === hit.segment.id) {
            setEditMessage(`${tool}: pick a DIFFERENT line — both edges of the corner are needed`);
            break;
          }
          if (tool === "fillet") {
            void runEdit(
              { op: "fillet_corner", edgeAId: first, edgeBId: hit.segment.id, radius: paramFillet },
              "fillet",
            ).then(() => resetToolState());
          } else {
            void runEdit(
              {
                op: "chamfer_corner",
                edgeAId: first,
                edgeBId: hit.segment.id,
                first: paramChamfer,
                second: paramChamfer,
              },
              "chamfer",
            ).then(() => resetToolState());
          }
          break;
        }
        case "stretch": {
          // SKETCH-019 stretch semantics, in two gestures: drag 1 draws the
          // selection window (enclosed POINTS are the stretch set); drag 2
          // displaces them. Edges crossing the window boundary stretch because
          // only their enclosed endpoint moves; the committed geometry is the
          // kernel's translate + solve (a constrained point is pulled back).
          if (stretchSet.length === 0) {
            setStretchWindow({ x0: x, y0: y, x1: x, y1: y });
          } else {
            setStretchOrigin({ x, y });
          }
          break;
        }
        case "project": {
          // D1.5 / SKETCH-013: click a LINE to create a PROJECTED REFERENCE of
          // it. The projected line owns fresh points (a snapshot of the source's
          // current coordinates) plus a doc-level relation; from now on the
          // KERNEL derives its geometry from the source on every solve - an
          // upstream edit propagates, and deleting the source invalidates the
          // relation truthfully at the next solve. Projecting a projected line
          // is refused here (one hop from the true source, like the carry).
          const hit = findNearestSegment(doc, x, y);
          if (!hit || hit.distance >= 20) break;
          if (hit.segment.type !== "line") {
            setEditMessage("project applies to LINE segments - click a source line");
            break;
          }
          const src = hit.segment;
          const a = doc.points.find((p) => p.id === src.p1);
          const b = doc.points.find((p) => p.id === src.p2);
          if (!a || !b) break;
          const p1Id = newId();
          const p2Id = newId();
          const segId = newId();
          undoStackRef.current.beforeMutation(doc, "project line");
          syncUndoStatus();
          updateDoc((prev) => ({
            ...prev,
            points: [
              ...prev.points,
              { id: p1Id, x: a.x, y: a.y, fixed: false },
              { id: p2Id, x: b.x, y: b.y, fixed: false },
            ],
            segments: [
              ...prev.segments,
              { id: segId, type: "projected_line", p1: p1Id, p2: p2Id, sourceId: src.id },
            ],
            projections: [
              ...(prev.projections ?? []),
              { projectedId: segId, sourceId: src.id },
            ],
          }));
          setEditMessage(
            `projected reference created from ${src.id} - it is derived by the kernel and follows its source on every solve`,
          );
          break;
        }
        case "select": {
          // Multi-select: a plain click replaces the selection; ctrl/shift
          // toggles the clicked entity inside it. Dragging a point opens the
          // ONE undo transaction for the whole gesture.
          const additive = e.ctrlKey || e.shiftKey || e.metaKey;
          let nearest: string | null = null;
          let minDist = 15;
          for (const p of doc.points) {
            const d = Math.sqrt((p.x - x) ** 2 + (p.y - y) ** 2);
            if (d < minDist) {
              minDist = d;
              nearest = p.id;
            }
          }
          if (nearest) {
            setSelectedEntities((prev) =>
              additive
                ? prev.includes(nearest!)
                  ? prev.filter((id) => id !== nearest)
                  : [...prev, nearest!]
                : [nearest!],
            );
            // ONE undo transaction per drag gesture: snapshot at gesture
            // start, not per pointer-move event (D1.4 plan §7).
            undoStackRef.current.beforeMutation(doc, "move point");
            syncUndoStatus();
            setDragPoint(nearest);
          } else {
            const seg = findNearestSegment(doc, x, y);
            const segId = seg && seg.distance < 20 ? seg.segment.id : null;
            setSelectedEntities((prev) =>
              segId === null
                ? []
                : additive
                  ? prev.includes(segId)
                    ? prev.filter((id) => id !== segId)
                    : [...prev, segId]
                  : [segId],
            );
          }
          break;
        }
      }
    },
    [tool, getCanvasCoords, updateDoc, doc, runEdit, syncUndoStatus, toolPicks, stretchSet, paramFillet, paramChamfer, resetToolState]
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
      // Stretch gesture 1 complete: the window closes and the enclosed POINT
      // set is fixed. Gesture 2 (displacement) starts on the next mousedown.
      if (tool === "stretch" && stretchWindow) {
        const x0 = Math.min(stretchWindow.x0, x);
        const x1 = Math.max(stretchWindow.x0, x);
        const y0 = Math.min(stretchWindow.y0, y);
        const y1 = Math.max(stretchWindow.y0, y);
        const enclosed = doc.points
          .filter((p) => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1)
          .map((p) => p.id);
        setStretchWindow(null);
        if (enclosed.length === 0) {
          setEditMessage("stretch: the window enclosed no points — drag again");
          return;
        }
        setStretchSet(enclosed);
        setEditMessage(
          `stretch: ${enclosed.length} point(s) in the window — now drag to displace them`,
        );
        return;
      }
      // Stretch gesture 2 complete: commit the displacement through the
      // kernel (translate + carry + solve). ONE undo transaction.
      if (tool === "stretch" && stretchOrigin && stretchSet.length > 0) {
        const dx = x - stretchOrigin.x;
        const dy = y - stretchOrigin.y;
        setStretchOrigin(null);
        setStretchSet([]);
        if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9) return;
        void runEdit(
          { op: "translate_points", pointIds: stretchSet, dx, dy },
          `stretch ${stretchSet.length} point(s)`,
        );
        return;
      }
      if (!drawing) return;

      switch (tool) {
        case "line": {
          undoStackRef.current.beforeMutation(doc, "draw line");
          syncUndoStatus();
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
          undoStackRef.current.beforeMutation(doc, "draw rectangle");
          syncUndoStatus();
          updateDoc((prev) =>
            addCornerRectangle(prev, drawing.startX, drawing.startY, x, y),
          );
          break;
        }
        case "circle": {
          const r = Math.sqrt((x - drawing.startX) ** 2 + (y - drawing.startY) ** 2);
          if (r < 1e-6) break;
          undoStackRef.current.beforeMutation(doc, "draw circle");
          syncUndoStatus();
          const centerId = newId();
          const segId = newId();
          updateDoc((prev) => ({
            ...prev,
            points: [...prev.points, { id: centerId, x: drawing.startX, y: drawing.startY, fixed: false }],
            segments: [...prev.segments, { id: segId, type: "circle", center: centerId, radius: r }],
          }));
          break;
        }
        case "ellipse": {
          // SKETCH-007: the drag rectangle defines both semi-axes — the
          // x-extent is the semi-major, the y-extent the semi-minor. A drag
          // that collapses either axis is not an ellipse and is refused.
          const a = Math.abs(x - drawing.startX);
          const b = Math.abs(y - drawing.startY);
          if (a < 1e-6 || b < 1e-6) break;
          undoStackRef.current.beforeMutation(doc, "draw ellipse");
          syncUndoStatus();
          const centerId = newId();
          const segId = newId();
          updateDoc((prev) => ({
            ...prev,
            points: [...prev.points, { id: centerId, x: drawing.startX, y: drawing.startY, fixed: false }],
            segments: [...prev.segments, { id: segId, type: "ellipse", center: centerId, aMm: a, bMm: b }],
          }));
          break;
        }
        case "slot": {
          // Wave D2 / SKETCH-008: the drag defines the two ARC CENTRES; the
          // rim radius starts at the tool default and is edited like any
          // dimension through the two Radius constraints the kernel authored.
          // The creation goes through the kernel edit path (create_slot), so
          // the committed loop — shared tangent points, four tangencies, two
          // matched radii — is kernel-authored and re-solved, never a local
          // drawing.
          const dx = x - drawing.startX;
          const dy = y - drawing.startY;
          if (Math.hypot(dx, dy) < 1e-6) break;
          void runEdit(
            {
              op: "create_slot",
              x1: drawing.startX,
              y1: drawing.startY,
              x2: x,
              y2: y,
              r: SLOT_DEFAULT_RADIUS_MM,
            },
            "draw slot",
          );
          break;
        }
        case "polygon": {
          // Wave D2 / SKETCH-005: click-drag from the centre to the
          // circumradius. Sides start at the tool default (a hexagon — the
          // registry's acceptance shape); the inscribe distances and equal
          // chords the kernel authored are editable constraints.
          const r = Math.sqrt((x - drawing.startX) ** 2 + (y - drawing.startY) ** 2);
          if (r < 1e-6) break;
          void runEdit(
            {
              op: "create_polygon",
              cx: drawing.startX,
              cy: drawing.startY,
              r,
              sides: POLYGON_DEFAULT_SIDES,
            },
            "draw polygon",
          );
          break;
        }
      }

      setDrawing(null);
    },
    [drawing, tool, getCanvasCoords, updateDoc, dragPoint, doc, runEdit, syncUndoStatus, stretchWindow, stretchOrigin, stretchSet]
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

    // D1.5 datum overlays, drawn under the geometry. Truthful projections for
    // the XY sketch view: X axis and XZ-plane intersection -> horizontal line
    // through the origin; Y axis and YZ-plane intersection -> vertical line;
    // Z axis and origin -> an origin marker; the XY plane is the canvas itself.
    const drawDatumOverlay = (id: string): void => {
      ctx.save();
      if (id === "datum-axis-x" || id === "datum-plane-xz") {
        ctx.strokeStyle = id === "datum-plane-xz" ? "#3a5a8a" : "#8a6a2a";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(width, 0);
        ctx.stroke();
      } else if (id === "datum-axis-y" || id === "datum-plane-yz") {
        ctx.strokeStyle = id === "datum-plane-yz" ? "#3a5a8a" : "#8a6a2a";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, height);
        ctx.stroke();
      } else if (id === "datum-axis-z" || id === "datum-origin") {
        ctx.fillStyle = "#8a6a2a";
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };
    if (visibleDatums?.has("datum-plane-xz")) drawDatumOverlay("datum-plane-xz");
    if (visibleDatums?.has("datum-plane-yz")) drawDatumOverlay("datum-plane-yz");
    if (visibleDatums?.has("datum-axis-x")) drawDatumOverlay("datum-axis-x");
    if (visibleDatums?.has("datum-axis-y")) drawDatumOverlay("datum-axis-y");
    if (visibleDatums?.has("datum-axis-z")) drawDatumOverlay("datum-axis-z");
    if (visibleDatums?.has("datum-origin")) drawDatumOverlay("datum-origin");

    const pointMap = new Map<string, SketchPoint>();
    for (const p of doc.points) pointMap.set(p.id, p);

    // Stretch window preview (gesture 1): dashed teal rectangle.
    if (stretchWindow) {
      ctx.strokeStyle = "#00d4c880";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(
        Math.min(stretchWindow.x0, stretchWindow.x1),
        Math.min(stretchWindow.y0, stretchWindow.y1),
        Math.abs(stretchWindow.x1 - stretchWindow.x0),
        Math.abs(stretchWindow.y1 - stretchWindow.y0),
      );
      ctx.setLineDash([]);
    }

    // Segments
    for (const seg of doc.segments) {
      const isSel = selectedEntities.includes(seg.id) || toolPicks.includes(seg.id);
      const isProjected = seg.type === "projected_line";
      ctx.strokeStyle = isSel ? "#00d4c8" : isProjected ? "#f0a030" : "#e0e0e0";
      ctx.lineWidth = isSel ? 2.5 : 1.5;
      if (isProjected) ctx.setLineDash([6, 4]);
      switch (seg.type) {
        case "line":
        case "projected_line": {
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

    ctx.setLineDash([]);

    // Points
    ctx.lineWidth = 1;
    for (const p of doc.points) {
      const isSelected = selectedEntities.includes(p.id) || toolPicks.includes(p.id) || stretchSet.includes(p.id);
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
  }, [doc, width, height, gridSize, selectedEntities, toolPicks, stretchWindow, stretchSet, hoverPoint, drawing, tool, visibleDatums]);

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

  // ---- Wave D1.4 closure: selection actions --------------------------------
  //
  // The transform and pattern primitives act on the CURRENT selection. Each
  // action is one `runEdit` call — one undo transaction, one kernel round trip,
  // fresh solve evidence. An invalid selection is refused HERE with a message
  // and never reaches the kernel as an empty or unrepresentable op.

  /** Points of the selection (unique): a point is itself; a line contributes
   * its endpoints; a circle its centre; an arc its centre/start/end. */
  const selectionPointIds = useCallback(
    (ids: string[]): string[] => {
      const out: string[] = [];
      const push = (id: string) => {
        if (!out.includes(id)) out.push(id);
      };
      for (const id of ids) {
        const pt = doc.points.find((p) => p.id === id);
        if (pt) {
          push(id);
          continue;
        }
        const seg = doc.segments.find((s) => s.id === id);
        if (!seg) continue;
        if (seg.type === "line") {
          push(seg.p1);
          push(seg.p2);
        } else if (seg.type === "circle") {
          push(seg.center);
        } else if (seg.type === "arc") {
          push(seg.center);
          push(seg.start);
          push(seg.end);
        }
      }
      return out;
    },
    [doc],
  );

  /** Centroid of the selection's points, or null when the selection is empty. */
  const selectionCentroid = useCallback(
    (ids: string[]): { x: number; y: number } | null => {
      const pts = selectionPointIds(ids)
        .map((id) => doc.points.find((p) => p.id === id))
        .filter((p): p is SketchPoint => p !== undefined);
      if (pts.length === 0) return null;
      return {
        x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
        y: pts.reduce((s, p) => s + p.y, 0) / pts.length,
      };
    },
    [doc, selectionPointIds],
  );

  /** Selected LINE ids (offset requires lines). */
  const selectedLineIds = useCallback(
    (ids: string[]): string[] =>
      ids
        .map((id) => doc.segments.find((s) => s.id === id))
        .filter((s): s is Extract<SketchSegment, { type: "line" }> => s?.type === "line")
        .map((s) => s.id),
    [doc],
  );

  const runSelectionAction = useCallback(
    (op: import("../../domain/sketchEdit").SketchEditOp, description: string) => {
      void runEdit(op, description);
    },
    [runEdit],
  );

  const handleCopy = useCallback(() => {
    if (selectedEntities.length === 0) {
      setEditMessage("copy: select the entities to copy first");
      return;
    }
    runSelectionAction(
      { op: "copy_entities", segmentIds: selectedEntities, dx: paramDx, dy: paramDy },
      "copy selection",
    );
  }, [selectedEntities, paramDx, paramDy, runSelectionAction]);

  const handleRotate = useCallback(() => {
    const pts = selectionPointIds(selectedEntities);
    const c = selectionCentroid(selectedEntities);
    if (pts.length === 0 || !c) {
      setEditMessage("rotate: select entities first — the selection has no points to rotate");
      return;
    }
    runSelectionAction(
      { op: "rotate_points", pointIds: pts, cx: c.x, cy: c.y, angleDeg: paramAngle },
      `rotate ${pts.length} point(s)`,
    );
  }, [selectedEntities, paramAngle, selectionPointIds, selectionCentroid, runSelectionAction]);

  const handleScale = useCallback(() => {
    const pts = selectionPointIds(selectedEntities);
    const c = selectionCentroid(selectedEntities);
    if (pts.length === 0 || !c) {
      setEditMessage("scale: select entities first — the selection has no points to scale");
      return;
    }
    runSelectionAction(
      { op: "scale_points", pointIds: pts, cx: c.x, cy: c.y, factor: paramFactor },
      `scale ${pts.length} point(s)`,
    );
  }, [selectedEntities, paramFactor, selectionPointIds, selectionCentroid, runSelectionAction]);

  const handleOffset = useCallback(() => {
    const lines = selectedLineIds(selectedEntities);
    if (lines.length === 0) {
      setEditMessage("offset: select one or more LINE segments first (circles/arcs refuse — an offset of a round entity is a radius edit)");
      return;
    }
    runSelectionAction(
      { op: "offset_lines", segmentIds: lines, distance: paramOffset },
      `offset ${lines.length} line(s)`,
    );
  }, [selectedEntities, paramOffset, selectedLineIds, runSelectionAction]);

  const handlePatternLinear = useCallback(() => {
    if (selectedEntities.length === 0) {
      setEditMessage("linear pattern: select the seed entities first");
      return;
    }
    runSelectionAction(
      {
        op: "pattern_linear",
        segmentIds: selectedEntities,
        count: paramCount,
        dx: paramDx,
        dy: paramDy,
      },
      `linear pattern ×${paramCount}`,
    );
  }, [selectedEntities, paramCount, paramDx, paramDy, runSelectionAction]);

  const handlePatternCircular = useCallback(() => {
    const c = selectionCentroid(selectedEntities);
    if (selectedEntities.length === 0 || !c) {
      setEditMessage("circular pattern: select the seed entities first");
      return;
    }
    runSelectionAction(
      {
        op: "pattern_circular",
        segmentIds: selectedEntities,
        count: paramCount,
        cx: c.x,
        cy: c.y,
        angleDeg: paramAngle,
      },
      `circular pattern ×${paramCount}`,
    );
  }, [selectedEntities, paramCount, paramAngle, selectionCentroid, runSelectionAction]);

  // ---- Toolbar ---------------------------------------------------------------

  const tools: { id: SketchTool; label: string; icon: string }[] = [
    { id: "select", label: "Select", icon: "⊹" },
    { id: "point", label: "Point", icon: "•" },
    { id: "line", label: "Line", icon: "╲" },
    { id: "rectangle", label: "Rectangle", icon: "Rect" },
    { id: "arc", label: "Arc", icon: "◠" },
    { id: "circle", label: "Circle", icon: "○" },
    { id: "spline", label: "Spline", icon: "∿" },
    { id: "ellipse", label: "Ellipse", icon: "⬬" },
    // Wave D2 / Vertical A: kernel-authored entity primitives.
    { id: "slot", label: "Slot", icon: "▮" },
    { id: "polygon", label: "Polygon", icon: "⬡" },
    { id: "dimension", label: "Dim", icon: "↔" },
    { id: "trim", label: "Trim", icon: "✂" },
    { id: "extend", label: "Extend", icon: "⟶" },
    // Wave D1.4 closure: the kernel editing primitives, as tools.
    { id: "split", label: "Split", icon: "⟊" },
    { id: "mirror", label: "Mirror", icon: "⇋" },
    { id: "fillet", label: "Fillet", icon: "⌒" },
    { id: "chamfer", label: "Chamfer", icon: "∠" },
    { id: "stretch", label: "Stretch", icon: "⤢" },
    { id: "project", label: "Project", icon: "⇲" },
  ];

  const inputStyle: React.CSSProperties = {
    width: 52,
    padding: "2px 4px",
    background: "#0d1520",
    color: "#aabccb",
    border: "1px solid #2a3a4a",
    borderRadius: 3,
    fontSize: 11,
    fontFamily: "monospace",
  };
  const actionStyle = (enabled: boolean): React.CSSProperties => ({
    padding: "3px 8px",
    background: "#1a2332",
    color: enabled ? "#4a9eff" : "#445566",
    border: "1px solid #2a3a4a",
    borderRadius: 4,
    cursor: enabled ? "pointer" : "default",
    fontSize: 11,
    fontFamily: "monospace",
  });
  const hasSelection = selectedEntities.length > 0;

  return (
    <div
      style={{ display: "flex", flexDirection: "column", gap: 8 }}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      data-testid="sketch-canvas-root"
    >
      {/* Sticky control surface: the tool row and the selection actions row
          stay visible no matter how far the (tall) sketch page is scrolled.
          D1.4 manual-gate blocker: on a short window the route content is
          taller than the shell, and the toolbar scrolled above the fold with
          no way back — the creation controls existed but were unreachable. */}
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          background: "#0a0f14",
          display: "flex",
          flexDirection: "column",
          gap: 4,
        }}
        data-testid="sketch-control-surface"
      >
      {/* Toolbar */}
      <div style={{ display: "flex", gap: 4, padding: "4px 0", flexWrap: "wrap" }}>
        {tools.map((t) => (
          <button
            key={t.id}
            onClick={() => switchTool(t.id)}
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
          onClick={() => void handleDeleteSelected()}
          disabled={selectedEntities.length === 0}
          data-testid="sketch-delete"
          title="Delete selected (Del)"
          style={{
            padding: "4px 8px",
            background: "#1a2332",
            color: selectedEntities.length > 0 ? "#ff6b6b" : "#445566",
            border: "1px solid #2a3a4a",
            borderRadius: 4,
            cursor: selectedEntities.length > 0 ? "pointer" : "default",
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

      {/* Wave D1.4 closure: actions on the selection. Each button is one kernel
          edit (one undo transaction, fresh solve). A disabled-looking click on
          an empty selection is answered with a truthful message, never a silent
          no-op. */}
      <div
        style={{
          display: "flex",
          gap: 6,
          alignItems: "center",
          flexWrap: "wrap",
          padding: "2px 0",
        }}
        data-testid="sketch-actions-row"
      >
        <span style={{ fontSize: 10, color: "#667788", fontFamily: "monospace" }}>
          SELECTION ACTIONS (dx, dy, Δ°, ×k, n, d):
        </span>
        <label style={{ fontSize: 10, color: "#667788", fontFamily: "monospace" }}>dx</label>
        <input type="number" value={paramDx} onChange={(e) => setParamDx(Number(e.target.value))} style={inputStyle} data-testid="param-dx" />
        <label style={{ fontSize: 10, color: "#667788", fontFamily: "monospace" }}>dy</label>
        <input type="number" value={paramDy} onChange={(e) => setParamDy(Number(e.target.value))} style={inputStyle} data-testid="param-dy" />
        <label style={{ fontSize: 10, color: "#667788", fontFamily: "monospace" }}>angle°</label>
        <input type="number" value={paramAngle} onChange={(e) => setParamAngle(Number(e.target.value))} style={inputStyle} data-testid="param-angle" />
        <label style={{ fontSize: 10, color: "#667788", fontFamily: "monospace" }}>factor</label>
        <input type="number" step="0.05" value={paramFactor} onChange={(e) => setParamFactor(Number(e.target.value))} style={inputStyle} data-testid="param-factor" />
        <label style={{ fontSize: 10, color: "#667788", fontFamily: "monospace" }}>count</label>
        <input type="number" min={2} value={paramCount} onChange={(e) => setParamCount(Math.max(2, Number(e.target.value)))} style={inputStyle} data-testid="param-count" />
        <label style={{ fontSize: 10, color: "#667788", fontFamily: "monospace" }}>dist</label>
        <input type="number" step="0.5" value={paramOffset} onChange={(e) => setParamOffset(Number(e.target.value))} style={inputStyle} data-testid="param-offset" />
        <label style={{ fontSize: 10, color: "#667788", fontFamily: "monospace" }}>fillet R</label>
        <input type="number" step="0.5" min={0.1} value={paramFillet} onChange={(e) => setParamFillet(Number(e.target.value))} style={inputStyle} data-testid="param-fillet" title="Fillet radius (mm)" />
        <label style={{ fontSize: 10, color: "#667788", fontFamily: "monospace" }}>chamfer d</label>
        <input type="number" step="0.5" min={0.1} value={paramChamfer} onChange={(e) => setParamChamfer(Number(e.target.value))} style={inputStyle} data-testid="param-chamfer" title="Chamfer setback on both edges (mm)" />
        <button onClick={handleCopy} style={actionStyle(hasSelection)} title="Copy the selection by (dx, dy) — copies are unconstrained geometry" data-testid="action-copy">
          Copy
        </button>
        <button onClick={handleRotate} style={actionStyle(hasSelection)} title="Rotate the selection's points about its centroid by angle°" data-testid="action-rotate">
          Rotate
        </button>
        <button onClick={handleScale} style={actionStyle(hasSelection)} title="Scale the selection's points about its centroid by factor" data-testid="action-scale">
          Scale
        </button>
        <button onClick={handleOffset} style={actionStyle(hasSelection)} title="Offset the selected LINES by dist (left normal of the first line) — each offset is linked to its source by a Parallel constraint" data-testid="action-offset">
          Offset
        </button>
        <button onClick={handlePatternLinear} style={actionStyle(hasSelection)} title="Linear pattern of the selection: count instances at (dx, dy) steps, every instance point LINKED to its seed" data-testid="action-pattern-linear">
          Lin Pattern
        </button>
        <button onClick={handlePatternCircular} style={actionStyle(hasSelection)} title="Circular pattern of the selection: count instances about the selection centroid at angle° steps, every instance point LINKED to its seed" data-testid="action-pattern-circular">
          Circ Pattern
        </button>
      </div>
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
          // Stretch gesture 1 in flight: grow the window preview.
          if (tool === "stretch" && stretchWindow && stretchSet.length === 0 && !stretchOrigin) {
            setStretchWindow((w) => (w ? { ...w, x1: x, y1: y } : w));
            return;
          }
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
          // Stretch gesture 2 in flight: local preview of the displacement.
          // The committed geometry is the kernel translate + solve.
          if (tool === "stretch" && stretchOrigin && stretchSet.length > 0) {
            const dx = x - stretchOrigin.x;
            const dy = y - stretchOrigin.y;
            updateDoc((prev) => ({
              ...prev,
              points: prev.points.map((p) =>
                stretchSet.includes(p.id) ? { ...p, x: p.x + dx, y: p.y + dy } : p,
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
        <span data-testid="selection-count">Selected: {selectedEntities.length}</span>
        {toolPicks.length > 0 && <span data-testid="tool-picks">Picked: {toolPicks.length}</span>}
        {stretchSet.length > 0 && (
          <span data-testid="stretch-set">Stretch set: {stretchSet.length}</span>
        )}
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
