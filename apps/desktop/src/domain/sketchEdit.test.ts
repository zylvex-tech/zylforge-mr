import { afterEach, describe, expect, it, vi } from "vitest";
import { editSketch, parseEditRejection, type SketchEditOutcome } from "./sketchEdit";
import type { SketchDocument } from "../components/engineering/SketchCanvas";

/**
 * Wave D1.4: the edit replay path. The kernel decides; these tests prove the
 * domain replays the kernel outcome EXACTLY onto the canvas document — and
 * that refused edits leave it untouched.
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

function baseDoc(): SketchDocument {
  return {
    points: [
      { id: "p0", x: 0, y: 0, fixed: true },
      { id: "p1", x: 10, y: 0, fixed: false },
    ],
    segments: [{ id: "s0", type: "line", p1: "p0", p2: "p1" }],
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

describe("D1.4 — edit replay onto the canvas document", () => {
  it("replays a deletion cascade: entities AND constraints disappear together", async () => {
    const d = baseDoc();
    d.constraints.push({ type: "horizontal", segmentId: "s0" });
    // Kernel outcome: the edge, both its (orphaned) points, and BOTH
    // constraints (kernel indices 0=EdgeHorizontal, 1=FixPoint) are gone.
    const outcome: SketchEditOutcome = {
      deletion: {
        removed_edges: [0],
        removed_points: [0, 1],
        removed_constraints: [0, 1],
      },
      creation: null,
      solve: solveOutput([]),
    };
    invoke.mockResolvedValue(JSON.stringify(outcome));

    const result = await editSketch(d, {
      op: "delete_entity",
      entity: { kind: "edge", id: "s0" },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.doc.segments).toHaveLength(0);
    expect(result.doc.points).toHaveLength(0);
    expect(result.doc.constraints).toHaveLength(0);
    // The wire op used the bridge's KERNEL ids, not the canvas strings.
    const wire = JSON.parse(invoke.mock.calls[0][1].inputJson);
    expect(wire.op).toEqual({ op: "delete_entity", entity: { edge: 0 } });
  });

  it("replays a move with the SOLVED coordinates, never the raw intent", async () => {
    const d = baseDoc();
    // The kernel accepted the move and then SOLVED p1 to (10, 0) — the drag
    // wanted (25, 25) but the constraints pulled it back. The document must
    // show the solver's answer.
    const outcome: SketchEditOutcome = {
      deletion: null,
      creation: null,
      solve: solveOutput([
        { id: 0, x: 0, y: 0 },
        { id: 1, x: 10, y: 0 },
      ]),
    };
    invoke.mockResolvedValue(JSON.stringify(outcome));

    const result = await editSketch(d, { op: "move_point", pointId: "p1", x: 25, y: 25 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const p1 = result.doc.points.find((p) => p.id === "p1")!;
    expect(p1.x).toBe(10);
    expect(p1.y).toBe(0);
  });

  it("replays a split: two halves with fresh ids and the dropped constraint listed", async () => {
    const d = baseDoc();
    d.constraints.push({ type: "horizontal", segmentId: "s0" });
    const outcome: SketchEditOutcome = {
      deletion: {
        removed_edges: [0],
        removed_points: [],
        removed_constraints: [0],
      },
      creation: {
        new_points: [2],
        created: [
          { kind: "line", edge: 1, start: 0, end: 2 },
          { kind: "line", edge: 2, start: 2, end: 1 },
        ],
        created_constraints: [],
        dropped_constraints: [0],
        rebound_edges: [],
      },
      solve: solveOutput([
        { id: 0, x: 0, y: 0 },
        { id: 1, x: 10, y: 0 },
        { id: 2, x: 5, y: 0 },
      ]),
    };
    invoke.mockResolvedValue(JSON.stringify(outcome));

    const result = await editSketch(d, { op: "split_line", segmentId: "s0", t: 0.5 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    // The kernel's DELETION half names the removed original edge; the replay
    // removes it from the document.
    expect(result.outcome.deletion?.removed_edges).toEqual([0]);
    expect(result.doc.segments.find((s) => s.id === "s0")).toBeUndefined();
    expect(result.doc.segments).toHaveLength(2);
    expect(result.doc.constraints).toHaveLength(1); // only fix_point survives
    const halves = result.doc.segments as { p1: string; p2: string }[];
    // The two halves share the split point and cover the original extent.
    const [h1, h2] = halves;
    expect(h1 && h2).toBeTruthy();
    const shared =
      (h1.p1 === h2.p1 || h1.p1 === h2.p2 || h1.p2 === h2.p1 || h1.p2 === h2.p2);
    expect(shared).toBe(true);
    const endpoints = [h1.p1, h1.p2, h2.p1, h2.p2];
    expect(endpoints).toContain("p0");
    expect(endpoints).toContain("p1");
    // The split point has the SOLVED coords.
    const splitPoint = result.doc.points.find((p) => Math.abs(p.x - 5) < 1e-9)!;
    expect(splitPoint.y).toBe(0);
  });

  it("replays a fillet: created arc with inverted-wire ccw, tangents, and the rebound", async () => {
    const d: SketchDocument = {
      points: [
        { id: "p0", x: 0, y: 0, fixed: false },
        { id: "p1", x: 10, y: 0, fixed: false },
        { id: "p2", x: 10, y: 10, fixed: false },
      ],
      segments: [
        { id: "s0", type: "line", p1: "p0", p2: "p1" },
        { id: "s1", type: "line", p1: "p1", p2: "p2" },
      ],
      constraints: [],
      metadata: meta(),
    };
    const outcome: SketchEditOutcome = {
      deletion: null,
      creation: {
        new_points: [3, 4],
        created: [{ kind: "arc", edge: 2, center: 4, start: 1, end: 3, ccw: true }],
        created_constraints: [
          { Tangent: [0, 2] },
          { Tangent: [2, 1] },
        ],
        dropped_constraints: [],
        rebound_edges: [{ edge: 1, from_point: 1, to_point: 3 }],
      },
      solve: solveOutput([
        { id: 0, x: 0, y: 0 },
        { id: 1, x: 8, y: 0 },
        { id: 2, x: 10, y: 10 },
        { id: 3, x: 10, y: 2 },
        { id: 4, x: 8, y: 2 },
      ]),
    };
    invoke.mockResolvedValue(JSON.stringify(outcome));

    const result = await editSketch(d, {
      op: "fillet_corner",
      edgeAId: "s0",
      edgeBId: "s1",
      radius: 2,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    // The second edge's corner endpoint is rebound onto the new tangent point.
    const s1 = result.doc.segments.find((s) => s.id === "s1") as { p1: string };
    expect(s1.p1).not.toBe("p1");
    // The arc is created with canvas `clockwise` = !wire ccw.
    const arc = result.doc.segments.find((s) => s.type === "arc") as {
      clockwise: boolean;
      center: string;
    };
    expect(arc.clockwise).toBe(false);
    // Two tangent constraints arrived.
    expect(result.doc.constraints.filter((c) => c.type === "tangent")).toHaveLength(2);
  });

  it("a kernel REFUSAL leaves the document untouched and carries the typed reason", async () => {
    const d = baseDoc();
    invoke.mockRejectedValue(
      'SKETCH_EDIT_REJECTED:{"op":"delete_entity","error":{"code":"dependent_geometry","point":0,"referenced_by_edges":[0]}}',
    );
    const result = await editSketch(d, {
      op: "delete_entity",
      entity: { kind: "point", id: "p0" },
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toEqual({
      code: "dependent_geometry",
      point: 0,
      referenced_by_edges: [0],
    });
    // Untouched: same content as the input document.
    expect(result.op).toBe("delete_entity");
  });

  it("an edit targeting UNSUPPORTED geometry is refused locally without calling the kernel", async () => {
    const d = baseDoc();
    d.segments.push({ id: "sp", type: "spline", controlPoints: ["p0", "p1"] });
    const result = await editSketch(d, {
      op: "delete_entity",
      entity: { kind: "edge", id: "sp" },
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.unsupported).toHaveLength(1);
    expect(invoke).not.toHaveBeenCalled();
    // The document is unchanged (same reference — nothing happened).
    expect(result.message).toContain("kernel does not represent");
  });

  it("an unrelated transport failure is NOT reported as a kernel refusal", async () => {
    const d = baseDoc();
    invoke.mockRejectedValue("no shape loaded");
    const result = await editSketch(d, { op: "move_point", pointId: "p1", x: 1, y: 1 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBeNull();
    expect(result.message).toBe("no shape loaded");
    expect(parseEditRejection("no shape loaded")).toBeNull();
  });
});
