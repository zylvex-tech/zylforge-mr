/**
 * Wave D1.4 / SKETCH-014..021: the domain bridge for kernel-owned sketch
 * editing.
 *
 * ARCHITECTURE (per the D1.4 plan §3): the kernel decides EVERYTHING about an
 * edit — whether it is possible, what a deletion cascades to, which
 * constraints an operation drops or creates, where a rebound lands. This
 * module is a transport and a replay layer only:
 *
 *   canvas doc → bridge maps → kernel op (kernel ids)
 *   → IPC `sketch_edit` → typed outcome + fresh solve
 *   → the SAME transformation replayed onto the canvas document via the maps
 *
 * The kernel's business logic is never duplicated here: every change applied
 * to the document is enumerated by the kernel outcome. A refused edit leaves
 * the document untouched and surfaces the typed reason.
 */
import { invoke } from "@tauri-apps/api/core";
import {
  canvasDocToSolveRequest,
  type SketchSolveResult,
  type UnsupportedSketchEntity,
} from "./sketch";
import type {
  SketchConstraint,
  SketchDocument,
} from "../components/engineering/SketchCanvas";

/** The entity an edit targets, in CANVAS id space. */
export type EditEntityRef = { kind: "point" | "edge"; id: string };

/** Editing operations, in CANVAS id space (mapped to kernel ids on the wire). */
export type SketchEditOp =
  | { op: "delete_entity"; entity: EditEntityRef }
  | { op: "move_point"; pointId: string; x: number; y: number }
  | { op: "move_line_endpoint"; segmentId: string; end: "start" | "end"; x: number; y: number }
  | { op: "extend_to_intersection"; segmentId: string; otherId: string }
  | { op: "split_line"; segmentId: string; t: number }
  | { op: "offset_lines"; segmentIds: string[]; distance: number }
  | { op: "mirror_entities"; segmentIds: string[]; axisId: string }
  | { op: "copy_entities"; segmentIds: string[]; dx: number; dy: number }
  | { op: "translate_points"; pointIds: string[]; dx: number; dy: number }
  | { op: "rotate_points"; pointIds: string[]; cx: number; cy: number; angleDeg: number }
  | { op: "scale_points"; pointIds: string[]; cx: number; cy: number; factor: number }
  | { op: "pattern_linear"; segmentIds: string[]; count: number; dx: number; dy: number }
  | { op: "pattern_circular"; segmentIds: string[]; count: number; cx: number; cy: number; angleDeg: number }
  | { op: "fillet_corner"; edgeAId: string; edgeBId: string; radius: number }
  | { op: "chamfer_corner"; edgeAId: string; edgeBId: string; first: number; second: number }
  // ── Wave D2 / Vertical A: entity creation as kernel primitives ──────────
  /** SKETCH-008: a stadium slot between two arc centres with rim radius r. */
  | { op: "create_slot"; x1: number; y1: number; x2: number; y2: number; r: number }
  /** SKETCH-005: a regular n-gon inscribed in the circle (cx, cy, r). */
  | { op: "create_polygon"; cx: number; cy: number; r: number; sides: number };

/** The kernel's created-edge shape (mirrors `CreatedEdge`). */
export type WireCreatedEdge =
  | { kind: "line"; edge: number; start: number; end: number }
  | { kind: "circle"; edge: number; center: number; rim: number }
  | { kind: "arc"; edge: number; center: number; start: number; end: number; ccw: boolean };

/** The kernel's edit outcome (mirrors `SketchEditOutput`). */
export type SketchEditOutcome = {
  deletion?: {
    removed_points: number[];
    removed_edges: number[];
    removed_constraints: number[];
  } | null;
  creation?: {
    new_points: number[];
    created: WireCreatedEdge[];
    created_constraints: Record<string, unknown>[];
    dropped_constraints: number[];
    rebound_edges: { edge: number; from_point: number; to_point: number }[];
    /**
     * SKETCH-021 closure: SEED→INSTANCE point correspondence of a copy
     * (kernel ids), sent by the pattern primitives. The linkage itself
     * travels as created_constraints (PatternOffset/PatternRotation), so this
     * is evidence/rounding for callers that want it.
     */
    point_correspondence?: [number, number][];
  } | null;
  solve: SketchSolveResult;
};

/** A typed kernel refusal (mirrors `SketchEditRejection`). */
export type SketchEditRejection = { op: string; error: Record<string, unknown> };

export type EditApplicationResult =
  | {
      ok: true;
      doc: SketchDocument;
      outcome: SketchEditOutcome;
      /** Entities the bridge excluded from the kernel representation (splines etc.). */
      unsupported: UnsupportedSketchEntity[];
    }
  | {
      ok: false;
      op: string;
      error: Record<string, unknown> | null;
      message: string;
      /** Present when the refusal is because the target is not kernel-representable. */
      unsupported?: UnsupportedSketchEntity[];
    };

/** Unique canvas id for kernel-created entities (same shape as the canvas'). */
function freshId(): string {
  return Math.random().toString(36).substring(2, 10);
}

/** True when the wire error carries the typed edit-rejection marker. */
export function parseEditRejection(message: string): SketchEditRejection | null {
  const prefix = "SKETCH_EDIT_REJECTED:";
  const json = message.startsWith(prefix) ? message.slice(prefix.length) : null;
  if (json === null) return null;
  try {
    return JSON.parse(json) as SketchEditRejection;
  } catch {
    return null;
  }
}

/**
 * Translate a canvas-id op into the kernel-id wire op using the bridge's own
 * maps. `undefined` means the op names an entity the kernel does not
 * represent (a spline, or geometry the bridge skipped) — the caller must
 * refuse rather than guess.
 */
function toWireOp(
  op: SketchEditOp,
  pointIds: Map<string, number>,
  edgeIds: Map<string, number>,
): Record<string, unknown> | null {
  const p = (id: string): number | undefined => pointIds.get(id);
  const e = (id: string): number | undefined => edgeIds.get(id);
  switch (op.op) {
    case "delete_entity":
      return op.entity.kind === "point"
        ? p(op.entity.id) !== undefined
          ? { op: "delete_entity", entity: { point: p(op.entity.id) } }
          : null
        : e(op.entity.id) !== undefined
          ? { op: "delete_entity", entity: { edge: e(op.entity.id) } }
          : null;
    case "move_point":
      return p(op.pointId) !== undefined
        ? { op: "move_point", point: p(op.pointId), x: op.x, y: op.y }
        : null;
    case "move_line_endpoint":
      return e(op.segmentId) !== undefined
        ? { op: "move_line_endpoint", edge: e(op.segmentId), end: op.end, x: op.x, y: op.y }
        : null;
    case "extend_to_intersection":
      return e(op.segmentId) !== undefined && e(op.otherId) !== undefined
        ? { op: "extend_to_intersection", edge: e(op.segmentId), other: e(op.otherId) }
        : null;
    case "split_line":
      return e(op.segmentId) !== undefined
        ? { op: "split_line", edge: e(op.segmentId), t: op.t }
        : null;
    case "offset_lines":
    case "copy_entities": {
      const ids = op.segmentIds.map(e);
      return ids.every((v) => v !== undefined)
        ? op.op === "offset_lines"
          ? { op: op.op, edges: ids, distance: (op as { distance: number }).distance }
          : { op: op.op, edges: ids, dx: (op as { dx: number }).dx, dy: (op as { dy: number }).dy }
        : null;
    }
    case "mirror_entities":
      return op.segmentIds.every((id) => e(id) !== undefined) && e(op.axisId) !== undefined
        ? { op: "mirror_entities", edges: op.segmentIds.map(e), axis: e(op.axisId) }
        : null;
    case "translate_points":
      return op.pointIds.every((id) => p(id) !== undefined)
        ? { op: "translate_points", points: op.pointIds.map(p), dx: op.dx, dy: op.dy }
        : null;
    case "rotate_points":
      return op.pointIds.every((id) => p(id) !== undefined)
        ? { op: "rotate_points", points: op.pointIds.map(p), cx: op.cx, cy: op.cy, angle_deg: op.angleDeg }
        : null;
    case "scale_points":
      return op.pointIds.every((id) => p(id) !== undefined)
        ? { op: "scale_points", points: op.pointIds.map(p), cx: op.cx, cy: op.cy, factor: op.factor }
        : null;
    case "pattern_linear":
      return op.segmentIds.every((id) => e(id) !== undefined)
        ? { op: "pattern_linear", edges: op.segmentIds.map(e), count: op.count, dx: op.dx, dy: op.dy }
        : null;
    case "pattern_circular":
      return op.segmentIds.every((id) => e(id) !== undefined)
        ? { op: "pattern_circular", edges: op.segmentIds.map(e), count: op.count, cx: op.cx, cy: op.cy, angle_deg: op.angleDeg }
        : null;
    case "fillet_corner":
      return e(op.edgeAId) !== undefined && e(op.edgeBId) !== undefined
        ? { op: "fillet_corner", edge_a: e(op.edgeAId), edge_b: e(op.edgeBId), radius: op.radius }
        : null;
    case "chamfer_corner":
      return e(op.edgeAId) !== undefined && e(op.edgeBId) !== undefined
        ? { op: "chamfer_corner", edge_a: e(op.edgeAId), edge_b: e(op.edgeBId), first: op.first, second: op.second }
        : null;
    // Entity creation names coordinates only — no id mapping needed; the
    // numeric gate is the kernel's typed refusal (NonFiniteCoordinate etc.).
    case "create_slot":
      return Number.isFinite(op.x1) && Number.isFinite(op.y1) && Number.isFinite(op.x2)
        && Number.isFinite(op.y2) && Number.isFinite(op.r)
        ? { op: "create_slot", x1: op.x1, y1: op.y1, x2: op.x2, y2: op.y2, r: op.r }
        : null;
    case "create_polygon":
      return Number.isFinite(op.cx) && Number.isFinite(op.cy) && Number.isFinite(op.r)
        && Number.isInteger(op.sides) && op.sides >= 3
        ? { op: "create_polygon", cx: op.cx, cy: op.cy, r: op.r, sides: op.sides }
        : null;
  }
}

/**
 * Replay the kernel outcome onto the canvas document. Every change here was
 * decided by the kernel; this function only materializes it in canvas id
 * space.
 */
function applyOutcome(
  doc: SketchDocument,
  outcome: SketchEditOutcome,
  pointIds: Map<string, number>,
  edgeIds: Map<string, number>,
  constraintRefs: number[],
): SketchDocument {
  // Inverse maps for EXISTING entities.
  const pointStr = new Map<number, string>([...pointIds].map(([s, k]) => [k, s]));
  const edgeStr = new Map<number, string>([...edgeIds].map(([s, k]) => [k, s]));
  // Fresh canvas ids for kernel-CREATED points, allocated on first touch.
  const createdPointStr = new Map<number, string>();
  const pointFor = (k: number): string =>
    pointStr.get(k) ?? createdPointStr.get(k) ?? (() => {
      const id = freshId();
      createdPointStr.set(k, id);
      return id;
    })();

  let next = doc;

  // 1. Deletions (from the delete_entity cascade).
  const removedPointIds = new Set<string>();
  const removedEdgeIds = new Set<string>();
  if (outcome.deletion) {
    for (const k of outcome.deletion.removed_edges) {
      const s = edgeStr.get(k);
      if (s !== undefined) removedEdgeIds.add(s);
    }
    for (const k of outcome.deletion.removed_points) {
      const s = pointStr.get(k);
      if (s !== undefined) removedPointIds.add(s);
    }
  }

  // 2. Creation: map created kernel ids to fresh canvas ids BEFORE removing
  //    anything, so created constraints can reference them.
  const createdEdgeStr = new Map<number, string>();
  if (outcome.creation) {
    for (const ce of outcome.creation.created) {
      createdEdgeStr.set(ce.edge, freshId());
    }
  }
  const edgeFor = (k: number): string | undefined =>
    createdEdgeStr.get(k) ?? edgeStr.get(k);

  // 3. Constraints dropped by a creation op (e.g. split), by kernel index.
  const droppedCanvas = new Set<number>();
  if (outcome.creation) {
    for (const k of outcome.creation.dropped_constraints) {
      const canvasIdx = constraintRefs[k];
      if (canvasIdx !== undefined) droppedCanvas.add(canvasIdx);
    }
  }
  if (outcome.deletion) {
    for (const k of outcome.deletion.removed_constraints) {
      const canvasIdx = constraintRefs[k];
      if (canvasIdx !== undefined) droppedCanvas.add(canvasIdx);
    }
  }

  // 4. Rebinds: the endpoint referencing from_point now references to_point.
  const rebinds = new Map<string, { from: string; to: string }>();
  if (outcome.creation) {
    for (const r of outcome.creation.rebound_edges) {
      const seg = edgeFor(r.edge);
      const from = pointFor(r.from_point);
      const to = pointFor(r.to_point);
      if (seg !== undefined) rebinds.set(seg, { from, to });
    }
  }

  // 5. Build the next document.
  const solvedCoords = new Map<number, { x: number; y: number }>();
  for (const p of outcome.solve.points) solvedCoords.set(p.id, { x: p.x, y: p.y });

  next = {
    ...next,
    points: next.points
      .filter((pt) => !removedPointIds.has(pt.id))
      .map((pt) => {
        // Existing points take their SOLVED coordinates (kernel evidence).
        const k = pointIds.get(pt.id);
        const c = k !== undefined ? solvedCoords.get(k) : undefined;
        return c ? { ...pt, x: c.x, y: c.y } : pt;
      }),
    segments: next.segments
      .filter((seg) => !removedEdgeIds.has(seg.id))
      .map((seg) => {
        const rebind = rebinds.get(seg.id);
        if (!rebind) return seg;
        if (seg.type === "line") {
          return {
            ...seg,
            p1: seg.p1 === rebind.from ? rebind.to : seg.p1,
            p2: seg.p2 === rebind.from ? rebind.to : seg.p2,
          };
        }
        if (seg.type === "arc") {
          return {
            ...seg,
            center: seg.center === rebind.from ? rebind.to : seg.center,
            start: seg.start === rebind.from ? rebind.to : seg.start,
            end: seg.end === rebind.from ? rebind.to : seg.end,
          };
        }
        if (seg.type === "circle") {
          return { ...seg, center: seg.center === rebind.from ? rebind.to : seg.center };
        }
        return seg;
      }),
    constraints: next.constraints.filter((_, i) => !droppedCanvas.has(i)),
  };

  // D1.5 / SKETCH-013: a deletion that removes a projection PARTICIPANT must
  // cascade the relation and its projected segment too - the kernel knows the
  // geometry, but the doc-level relation list is canvas-side state. Without
  // this the next solve would be (correctly) refused for a dangling relation
  // that nothing on screen explains. The projected segment's points are
  // collected when nothing else references them (they were created fresh for
  // the projection).
  const survivingSegments = next.segments;
  const cascadedRels = (next.projections ?? []).filter(
    (r) => removedEdgeIds.has(r.sourceId) || removedEdgeIds.has(r.projectedId),
  );
  if (cascadedRels.length > 0) {
    const cascadedSegIds = new Set(cascadedRels.map((r) => r.projectedId));
    const cascadedPointIds = new Set<string>();
    for (const seg of survivingSegments) {
      if (cascadedSegIds.has(seg.id) && (seg.type === "line" || seg.type === "projected_line")) {
        cascadedPointIds.add(seg.p1);
        cascadedPointIds.add(seg.p2);
      }
    }
    next = {
      ...next,
      projections: (next.projections ?? []).filter(
        (r) => !removedEdgeIds.has(r.sourceId) && !removedEdgeIds.has(r.projectedId),
      ),
      segments: survivingSegments.filter((seg) => !cascadedSegIds.has(seg.id)),
    };
    // Collect now-orphaned cascade points (referenced by no remaining segment).
    const stillReferenced = new Set<string>();
    for (const seg of next.segments) {
      if (seg.type === "line" || seg.type === "projected_line") {
        stillReferenced.add(seg.p1);
        stillReferenced.add(seg.p2);
      } else if (seg.type === "circle") {
        stillReferenced.add(seg.center);
      } else if (seg.type === "arc") {
        stillReferenced.add(seg.center);
        stillReferenced.add(seg.start);
        stillReferenced.add(seg.end);
      }
    }
    const orphaned = [...cascadedPointIds].filter((id) => !stillReferenced.has(id));
    if (orphaned.length > 0) {
      const orphanSet = new Set(orphaned);
      next = {
        ...next,
        points: next.points.filter((p) => !orphanSet.has(p.id)),
      };
    }
  }

  // 6. Materialize created points + edges.
  if (outcome.creation) {
    const newPoints = [...next.points];
    for (const k of outcome.creation.new_points) {
      const c = solvedCoords.get(k);
      if (c === undefined) continue;
      newPoints.push({ id: pointFor(k), x: c.x, y: c.y, fixed: false });
    }
    next = { ...next, points: newPoints };

    const newSegments = [...next.segments];
    for (const ce of outcome.creation.created) {
      const id = createdEdgeStr.get(ce.edge)!;
      if (ce.kind === "line") {
        newSegments.push({ id, type: "line", p1: pointFor(ce.start), p2: pointFor(ce.end) });
      } else if (ce.kind === "circle") {
        // The canvas circle stores a numeric radius; derive it from the
        // SOLVED centre/rim coordinates (kernel evidence, not recomputed
        // geometry).
        const center = solvedCoords.get(ce.center);
        const rim = solvedCoords.get(ce.rim);
        newSegments.push({
          id,
          type: "circle",
          center: pointFor(ce.center),
          radius:
            center && rim ? Math.hypot(rim.x - center.x, rim.y - center.y) : 0,
        });
      } else {
        newSegments.push({
          id,
          type: "arc",
          center: pointFor(ce.center),
          start: pointFor(ce.start),
          end: pointFor(ce.end),
          // Wire ccw → canvas clockwise is the same inversion as the bridge.
          clockwise: !ce.ccw,
        });
      }
    }
    next = { ...next, segments: newSegments };

    // 7. Created constraints, replayed through the id maps.
    const newConstraints: SketchConstraint[] = [...next.constraints];
    for (const kc of outcome.creation.created_constraints) {
      const canvas = toCanvasConstraint(kc, edgeFor, pointFor);
      if (canvas) newConstraints.push(canvas);
    }
    next = { ...next, constraints: newConstraints };
  }

  return next;
}

/** Kernel constraint → canvas constraint, via the id maps. */
function toCanvasConstraint(
  kc: Record<string, unknown>,
  edgeFor: (k: number) => string | undefined,
  pointFor: (k: number) => string,
): SketchConstraint | null {
  const firstKey = Object.keys(kc)[0];
  if (firstKey === "Parallel" || firstKey === "Tangent" || firstKey === "Perpendicular" || firstKey === "EqualLength") {
    const [a, b] = kc[firstKey] as [number, number];
    const s1 = edgeFor(a);
    const s2 = edgeFor(b);
    if (!s1 || !s2) return null;
    // "EqualLength" lowercases to "equallength"; the canvas type is
    // "equal_length". (Latent until D2: no creation op authored EqualLength
    // before the polygon did.)
    const type = firstKey === "EqualLength" ? "equal_length" : (firstKey.toLowerCase() as "parallel" | "tangent" | "perpendicular");
    return { type, seg1: s1, seg2: s2 };
  }
  // Wave D2 / Vertical A: dimension constraints authored by entity creation
  // (the slot's rim radii, the polygon's inscribe distances) replay like any
  // other created constraint — dropped dimensions would silently de-slot and
  // de-regularize the shape on the next solve submission.
  if (firstKey === "Radius") {
    const v = kc.Radius as [number, number];
    const s1 = edgeFor(v[0]);
    if (!s1) return null;
    return { type: "radius", segmentId: s1, radiusMm: v[1] };
  }
  if (firstKey === "Distance") {
    const v = kc.Distance as [number, number, number];
    return { type: "distance", p1: pointFor(v[0]), p2: pointFor(v[1]), distanceMm: v[2] };
  }
  // ── Wave D1.4 closure (SKETCH-021): pattern linkage replays like any other
  // created constraint — the kernel decided, the document materializes it
  // through the id maps (both link points are created or pre-existing).
  if (firstKey === "PatternOffset") {
    const v = kc.PatternOffset as { source: number; target: number; dx: number; dy: number };
    return { type: "pattern_offset", p1: pointFor(v.source), p2: pointFor(v.target), dx: v.dx, dy: v.dy };
  }
  if (firstKey === "PatternRotation") {
    const v = kc.PatternRotation as {
      source: number;
      target: number;
      center_x: number;
      center_y: number;
      angle_rad: number;
    };
    return {
      type: "pattern_rotation",
      p1: pointFor(v.source),
      p2: pointFor(v.target),
      cx: v.center_x,
      cy: v.center_y,
      angleRad: v.angle_rad,
    };
  }
  return null;
}

/**
 * Apply one editing operation through the kernel. The returned document is
 * NEW; the refused path returns the original document untouched with the
 * typed reason.
 */
export async function editSketch(
  doc: SketchDocument,
  op: SketchEditOp,
): Promise<EditApplicationResult> {
  const { request, unsupported, pointIds, edgeIds, constraintRefs } =
    canvasDocToSolveRequest(doc);
  const wire = toWireOp(op, pointIds, edgeIds);
  if (wire === null) {
    // The op names an entity the kernel cannot represent. Refusing is the
    // truthful answer: the kernel must not be asked to mutate what it never
    // had, and a local mutation would be a frontend-only fake edit.
    return {
      ok: false,
      op: op.op,
      error: null,
      message:
        "this edit targets an entity the kernel does not represent (unsupported or degenerate geometry); it was refused rather than applied locally",
      unsupported,
    };
  }
  try {
    const resultJson = await invoke<string>("sketch_edit", {
      inputJson: JSON.stringify({ ...request, op: wire }),
    });
    const outcome = JSON.parse(resultJson) as SketchEditOutcome;
    return {
      ok: true,
      doc: applyOutcome(doc, outcome, pointIds, edgeIds, constraintRefs),
      outcome,
      unsupported,
    };
  } catch (e) {
    const message = typeof e === "string" ? e : String(e);
    const rejection = parseEditRejection(message);
    if (rejection) {
      return { ok: false, op: rejection.op, error: rejection.error, message: "the kernel refused this edit" };
    }
    return { ok: false, op: op.op, error: null, message };
  }
}
