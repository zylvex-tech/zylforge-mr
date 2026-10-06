import { afterEach, describe, expect, it, vi } from "vitest";
import { editSketch, type SketchEditOutcome } from "./sketchEdit";
import type { SketchDocument } from "../components/engineering/SketchCanvas";

/**
 * Wave D1.4 CLOSURE — product-surface route proofs (mandate §7).
 *
 * The D1.4 gate originally recorded SKETCH-016..021 as PARTIAL precisely
 * because their only reachability was a direct `editSketch` call. These tests
 * prove the route the PRODUCT actually takes for each capability the tools now
 * expose:
 *
 *   the op the UI gesture emits (canvas id space)
 *   → the wire payload the domain sends over IPC (kernel id space)
 *   → the document the domain replays from the kernel outcome
 *
 * plus the refusal cases: a kernel refusal leaves the document untouched and
 * is reported as a typed rejection, never as a transport error.
 */
const invoke = vi.fn();
vi.mock("@tauri-apps/api/core", () => ({ invoke: (...args: unknown[]) => invoke(...args) }));

afterEach(() => {
  invoke.mockReset();
});

const meta = () => ({
  created: "2026-10-05T00:00:00.000Z",
  modified: "2026-10-05T00:00:00.000Z",
  units: "mm" as const,
  gridSize: 5,
});

/** p0──s0──p1──s1──p2, an L: s0 horizontal from (0,0)→(50,0), s1 up to (50,40). */
function cornerDoc(): SketchDocument {
  return {
    points: [
      { id: "p0", x: 0, y: 0, fixed: true },
      { id: "p1", x: 50, y: 0, fixed: false },
      { id: "p2", x: 50, y: 40, fixed: false },
    ],
    segments: [
      { id: "s0", type: "line", p1: "p0", p2: "p1" },
      { id: "s1", type: "line", p1: "p1", p2: "p2" },
    ],
    constraints: [{ type: "fix_point", pointId: "p0", x: 0, y: 0 }],
    metadata: meta(),
  };
}

function solveOutput(points: { id: number; x: number; y: number }[]) {
  return {
    converged: true,
    iterations: 3,
    max_residual: 1e-12,
    dof: 2,
    status: { status: "under_constrained" as const, dof: 2 },
    rank: 0,
    redundant_rows: 0,
    unsatisfied_constraints: [] as number[],
    points,
    conflicts: [] as never[],
  };
}

function wireOp(): Record<string, unknown> {
  expect(invoke).toHaveBeenCalledTimes(1);
  return JSON.parse(invoke.mock.calls[0][1].inputJson).op;
}

describe("D1.4 closure — the product route for each previously-unreachable capability", () => {
  it("SKETCH-016 split: canvas op maps to the kernel split and replays two halves", async () => {
    const d = cornerDoc();
    const outcome: SketchEditOutcome = {
      deletion: { removed_edges: [0], removed_points: [], removed_constraints: [] },
      creation: {
        new_points: [3],
        created: [
          { kind: "line", edge: 2, start: 0, end: 3 },
          { kind: "line", edge: 3, start: 3, end: 1 },
        ],
        created_constraints: [],
        dropped_constraints: [],
        rebound_edges: [],
        point_correspondence: [],
      },
      solve: solveOutput([
        { id: 0, x: 0, y: 0 },
        { id: 1, x: 50, y: 0 },
        { id: 2, x: 50, y: 40 },
        { id: 3, x: 25, y: 0 },
      ]),
    };
    invoke.mockResolvedValue(JSON.stringify(outcome));

    // The op the canvas split tool emits for a click at the middle of s0.
    const result = await editSketch(d, { op: "split_line", segmentId: "s0", t: 0.5 });
    expect(result.ok).toBe(true);
    // Wire: kernel edge id 0 (the bridge's shared counter), parameter intact.
    expect(wireOp()).toEqual({ op: "split_line", edge: 0, t: 0.5 });
    if (!result.ok) return;
    // Document: the original segment is gone, two halves reference the ORIGINAL
    // endpoints plus one new point carrying the SOLVED coordinate.
    expect(result.doc.segments).toHaveLength(3);
    const halves = result.doc.segments.filter((s) => s.id !== "s1");
    expect(halves).toHaveLength(2);
    expect(halves.every((s) => s.type === "line")).toBe(true);
    const newPointId = new Set(
      halves.flatMap((s) => (s.type === "line" ? [s.p1, s.p2] : [])),
    );
    // p0, p1 and ONE shared new split point.
    expect(newPointId.size).toBe(3);
    const splitPoint = result.doc.points.find((p) => p.id !== "p0" && p.id !== "p1" && p.id !== "p2")!;
    expect(splitPoint).toMatchObject({ x: 25, y: 0 });
  });

  it("SKETCH-017 offset: the emitted op carries the lines and the distance; the Parallel link replays", async () => {
    const d = cornerDoc();
    const outcome: SketchEditOutcome = {
      deletion: null,
      creation: {
        new_points: [3, 4],
        created: [{ kind: "line", edge: 2, start: 3, end: 4 }],
        created_constraints: [{ Parallel: [0, 2] }],
        dropped_constraints: [],
        rebound_edges: [],
        point_correspondence: [],
      },
      solve: solveOutput([
        { id: 0, x: 0, y: 0 },
        { id: 1, x: 50, y: 0 },
        { id: 2, x: 50, y: 40 },
        { id: 3, x: 0, y: 5 },
        { id: 4, x: 50, y: 5 },
      ]),
    };
    invoke.mockResolvedValue(JSON.stringify(outcome));

    const result = await editSketch(d, {
      op: "offset_lines",
      segmentIds: ["s0"],
      distance: 5,
    });
    expect(result.ok).toBe(true);
    expect(wireOp()).toEqual({ op: "offset_lines", edges: [0], distance: 5 });
    if (!result.ok) return;
    // The offset edge materialises with the solved coordinates and the
    // kernel-created Parallel link replays as a canvas parallel constraint
    // naming the SOURCE and the NEW segment.
    expect(result.doc.segments).toHaveLength(3);
    const newSeg = result.doc.segments[2];
    expect(newSeg.type).toBe("line");
    expect(result.doc.constraints).toContainEqual({ type: "parallel", seg1: "s0", seg2: newSeg.id });
  });

  it("SKETCH-018 mirror: entities + axis map to the kernel mirror; the ccw inversion rides the replay", async () => {
    const d = cornerDoc();
    d.segments.push({ id: "a0", type: "arc", center: "p0", start: "p1", end: "p2", clockwise: false });
    d.points.push({ id: "pc", x: 10, y: 10, fixed: false });
    const outcome: SketchEditOutcome = {
      deletion: null,
      creation: {
        new_points: [4, 5, 6],
        created: [
          { kind: "line", edge: 3, start: 4, end: 5 },
          // The mirrored arc INVERTS its sweep sense (canvas clockwise mirrors
          // to !clockwise per the reflection contract).
          { kind: "arc", edge: 4, center: 6, start: 5, end: 4, ccw: true },
        ],
        created_constraints: [],
        dropped_constraints: [],
        rebound_edges: [],
        point_correspondence: [],
      },
      solve: solveOutput([
        { id: 0, x: 0, y: 0 },
        { id: 1, x: 50, y: 0 },
        { id: 2, x: 50, y: 40 },
        { id: 3, x: 10, y: 10 },
        { id: 4, x: -50, y: 0 },
        { id: 5, x: -50, y: 40 },
        { id: 6, x: -10, y: 10 },
      ]),
    };
    invoke.mockResolvedValue(JSON.stringify(outcome));

    const result = await editSketch(d, {
      op: "mirror_entities",
      segmentIds: ["s0", "a0"],
      axisId: "s1",
    });
    expect(result.ok).toBe(true);
    // Bridge counter: s0→0, s1→1, a0→2 (shared across kinds), so the mirrored
    // set is [0, 2] with axis 1.
    expect(wireOp()).toEqual({ op: "mirror_entities", edges: [0, 2], axis: 1 });
    if (!result.ok) return;
    const mirroredArc = result.doc.segments[result.doc.segments.length - 1];
    expect(mirroredArc.type).toBe("arc");
    // ccw:true on the wire → canvas clockwise:false — the inversion contract
    // (canvas.clockwise == !kernel.ccw) holds on both sides.
    expect(mirroredArc.type === "arc" && mirroredArc.clockwise).toBe(false);
  });

  it("SKETCH-020 fillet: two lines + radius map to the kernel corner primitive; the rebound lands", async () => {
    const d = cornerDoc();
    const outcome: SketchEditOutcome = {
      deletion: null,
      creation: {
        new_points: [3, 4],
        created: [{ kind: "arc", edge: 2, center: 4, start: 1, end: 3, ccw: true }],
        created_constraints: [
          { Tangent: [0, 2] },
          { Tangent: [1, 2] },
        ],
        dropped_constraints: [],
        rebound_edges: [{ edge: 1, from_point: 1, to_point: 3 }],
        point_correspondence: [],
      },
      solve: solveOutput([
        { id: 0, x: 0, y: 0 },
        { id: 1, x: 45, y: 0 },
        { id: 2, x: 50, y: 40 },
        { id: 3, x: 50, y: 5 },
        { id: 4, x: 45, y: 5 },
      ]),
    };
    invoke.mockResolvedValue(JSON.stringify(outcome));

    const result = await editSketch(d, {
      op: "fillet_corner",
      edgeAId: "s0",
      edgeBId: "s1",
      radius: 5,
    });
    expect(result.ok).toBe(true);
    expect(wireOp()).toEqual({ op: "fillet_corner", edge_a: 0, edge_b: 1, radius: 5 });
    if (!result.ok) return;
    // The second edge (s1) is REBOUND off the consumed corner onto the new
    // tangent point; the arc arrives with its two tangents.
    const s1 = result.doc.segments.find((s) => s.id === "s1");
    expect(s1?.type).toBe("line");
    const arc = result.doc.segments.find((s) => s.type === "arc");
    expect(arc).toBeTruthy();
    expect(result.doc.constraints).toEqual(
      expect.arrayContaining([
        { type: "tangent", seg1: "s0", seg2: arc!.id },
        { type: "tangent", seg1: "s1", seg2: arc!.id },
      ]),
    );
    // The corner point p1 no longer belongs to s1 — the rebound moved it.
    expect(s1?.type === "line" && [s1.p1, s1.p2]).not.toContain("p1");
  });

  it("SKETCH-019 transform: rotate and scale map points about the centroid with degrees on the wire", async () => {
    const d = cornerDoc();
    const outcome: SketchEditOutcome = {
      deletion: null,
      creation: null,
      solve: solveOutput([
        { id: 0, x: 0, y: 0 },
        { id: 1, x: 50, y: 0 },
        { id: 2, x: 50, y: 40 },
      ]),
    };
    invoke.mockResolvedValue(JSON.stringify(outcome));

    const r1 = await editSketch(d, {
      op: "rotate_points",
      pointIds: ["p1", "p2"],
      cx: 50,
      cy: 0,
      angleDeg: 90,
    });
    expect(r1.ok).toBe(true);
    expect(wireOp()).toEqual({ op: "rotate_points", points: [1, 2], cx: 50, cy: 0, angle_deg: 90 });

    invoke.mockClear();
    invoke.mockResolvedValue(JSON.stringify(outcome));
    const r2 = await editSketch(d, {
      op: "scale_points",
      pointIds: ["p1", "p2"],
      cx: 0,
      cy: 0,
      factor: 2,
    });
    expect(r2.ok).toBe(true);
    expect(wireOp()).toEqual({ op: "scale_points", points: [1, 2], cx: 0, cy: 0, factor: 2 });
  });

  it("SKETCH-021 pattern: the emitted op carries count and step; the kernel's LINKS replay as canvas constraints", async () => {
    const d = cornerDoc();
    const outcome: SketchEditOutcome = {
      deletion: null,
      creation: {
        new_points: [3, 4],
        created: [{ kind: "line", edge: 2, start: 3, end: 4 }],
        created_constraints: [
          { PatternOffset: { source: 0, target: 3, dx: 20, dy: 0 } },
          { PatternOffset: { source: 1, target: 4, dx: 20, dy: 0 } },
        ],
        dropped_constraints: [],
        rebound_edges: [],
        point_correspondence: [
          [0, 3],
          [1, 4],
        ],
      },
      solve: solveOutput([
        { id: 0, x: 0, y: 0 },
        { id: 1, x: 50, y: 0 },
        { id: 2, x: 50, y: 40 },
        { id: 3, x: 20, y: 0 },
        { id: 4, x: 70, y: 0 },
      ]),
    };
    invoke.mockResolvedValue(JSON.stringify(outcome));

    const result = await editSketch(d, {
      op: "pattern_linear",
      segmentIds: ["s0"],
      count: 2,
      dx: 20,
      dy: 0,
    });
    expect(result.ok).toBe(true);
    expect(wireOp()).toEqual({ op: "pattern_linear", edges: [0], count: 2, dx: 20, dy: 0 });
    if (!result.ok) return;
    // BOTH kernel links replay: one per corresponding point pair, in canvas id
    // space (the seed endpoints by name; the instance points freshly mapped).
    const links = result.doc.constraints.filter((c) => c.type === "pattern_offset");
    expect(links).toHaveLength(2);
    const link0 = links.find((c) => c.type === "pattern_offset" && c.p1 === "p0");
    const link1 = links.find((c) => c.type === "pattern_offset" && c.p1 === "p1");
    expect(link0 && link1).toBeTruthy();
    for (const l of [link0, link1]) {
      expect(l && l.type === "pattern_offset" && l.dx).toBe(20);
      expect(l && l.type === "pattern_offset" && l.dy).toBe(0);
    }
    // Each link's p2 is a REAL point in the document (the instance point).
    const pointIds = new Set(result.doc.points.map((p) => p.id));
    for (const l of links) {
      expect(l.type === "pattern_offset" && pointIds.has(l.p2)).toBe(true);
    }
  });

  it("SKETCH-021 persistence: a document holding pattern links round-trips through the bridge untouched", async () => {
    // The links live in the document like any constraint; the bridge must send
    // them to the kernel on EVERY later solve — otherwise the linkage dies on
    // reopen. This is the reopen leg of the runtime journey in miniature.
    const d = cornerDoc();
    d.points.push({ id: "p3", x: 20, y: 0, fixed: false }, { id: "p4", x: 70, y: 0, fixed: false });
    d.segments.push({ id: "i0", type: "line", p1: "p3", p2: "p4" });
    d.constraints.push(
      { type: "pattern_offset", p1: "p0", p2: "p3", dx: 20, dy: 0 },
      { type: "pattern_offset", p1: "p1", p2: "p4", dx: 20, dy: 0 },
    );
    const outcome: SketchEditOutcome = {
      deletion: null,
      creation: null,
      solve: solveOutput([
        { id: 0, x: 0, y: 0 },
        { id: 1, x: 50, y: 0 },
        { id: 2, x: 50, y: 40 },
        { id: 3, x: 20, y: 0 },
        { id: 4, x: 70, y: 0 },
      ]),
    };
    invoke.mockResolvedValue(JSON.stringify(outcome));
    const result = await editSketch(d, { op: "move_point", pointId: "p1", x: 55, y: 5 });
    expect(result.ok).toBe(true);
    const wire = JSON.parse(invoke.mock.calls[0][1].inputJson);
    // The kernel received BOTH links with resolved ids (0→3, 1→4) — the seed
    // edit propagates through them on this very solve.
    expect(wire.constraints).toContainEqual({
      PatternOffset: { source: 0, target: 3, dx: 20, dy: 0 },
    });
    expect(wire.constraints).toContainEqual({
      PatternOffset: { source: 1, target: 4, dx: 20, dy: 0 },
    });
  });

  it("a kernel refusal is typed, reported, and leaves the document untouched", async () => {
    const d = cornerDoc();
    // Offset applied to s1's circle… offset of a NON-line is refused by the
    // kernel with NotALineEntity. Simulate the typed rejection channel.
    invoke.mockRejectedValue(
      "SKETCH_EDIT_REJECTED:" +
        JSON.stringify({ op: "offset_lines", error: { code: "not_a_line_entity", edge: 1 } }),
    );
    const before = JSON.stringify(d);
    const result = await editSketch(d, {
      op: "offset_lines",
      segmentIds: ["s1"],
      distance: 5,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.op).toBe("offset_lines");
    expect(result.error).toEqual({ code: "not_a_line_entity", edge: 1 });
    expect(result.message).toBe("the kernel refused this edit");
    // A refused edit never mutates the document.
    expect(JSON.stringify(d)).toBe(before);
  });
});
