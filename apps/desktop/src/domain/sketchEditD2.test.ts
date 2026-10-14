import { afterEach, describe, expect, it, vi } from "vitest";
import { editSketch, type SketchEditOutcome } from "./sketchEdit";
import type { SketchDocument } from "../components/engineering/SketchCanvas";

/**
 * Wave D2 / Vertical A — entity creation as kernel edit ops. The canvas
 * Slot/Polygon tools emit create_slot / create_polygon; these tests prove the
 * wire payload carries the coordinates verbatim and that the replay
 * materializes the kernel-authored stadium/polygon — INCLUDING the dimension
 * constraints (Radius / Distance), which are what keep the shape a slot or a
 * regular polygon on every future solve submission.
 */
const invoke = vi.fn();
vi.mock("@tauri-apps/api/core", () => ({ invoke: (...args: unknown[]) => invoke(...args) }));

afterEach(() => {
  invoke.mockReset();
});

const meta = () => ({
  created: "2026-10-11T00:00:00.000Z",
  modified: "2026-10-11T00:00:00.000Z",
  units: "mm" as const,
  gridSize: 5,
});

function emptyDoc(): SketchDocument {
  return { points: [], segments: [], constraints: [], metadata: meta() };
}

function solveOutput(points: { id: number; x: number; y: number }[]) {
  return {
    converged: true,
    iterations: 3,
    max_residual: 1e-12,
    dof: 4,
    status: { status: "under_constrained" as const, dof: 4 },
    rank: 8,
    redundant_rows: 0,
    unsatisfied_constraints: [] as number[],
    points,
    conflicts: [] as never[],
  };
}

describe("D2 Vertical A — slot and polygon creation through the kernel", () => {
  it("create_slot: coordinates travel verbatim and the stadium replays with its radii", async () => {
    // Kernel ids: the empty doc allocates 10..15 (c1,c2,pa,pb,pc,pd) and
    // edges 2..5 (arc_left, top, arc_right, bottom) — mirroring the kernel's
    // id allocation from an empty solver.
    const ids = { c1: 10, c2: 11, pa: 12, pb: 13, pc: 14, pd: 15 };
    invoke.mockImplementation(async (_cmd: string, args: { inputJson: string }) => {
      const input = JSON.parse(args.inputJson) as { op: Record<string, unknown> };
      expect(input.op).toEqual({ op: "create_slot", x1: 0, y1: 0, x2: 20, y2: 0, r: 5 });
      const solved = [
        { id: ids.c1, x: 0, y: 0 },
        { id: ids.c2, x: 20, y: 0 },
        { id: ids.pa, x: 0, y: 5 },
        { id: ids.pb, x: 20, y: 5 },
        { id: ids.pc, x: 20, y: -5 },
        { id: ids.pd, x: 0, y: -5 },
      ];
      const outcome: SketchEditOutcome = {
        deletion: null,
        creation: {
          new_points: [ids.c1, ids.c2, ids.pa, ids.pb, ids.pc, ids.pd],
          created: [
            { kind: "arc", edge: 2, center: ids.c1, start: ids.pd, end: ids.pa, ccw: true },
            { kind: "line", edge: 3, start: ids.pa, end: ids.pb },
            { kind: "arc", edge: 4, center: ids.c2, start: ids.pb, end: ids.pc, ccw: true },
            { kind: "line", edge: 5, start: ids.pc, end: ids.pd },
          ],
          created_constraints: [
            { Tangent: [3, 2] },
            { Tangent: [3, 4] },
            { Tangent: [5, 2] },
            { Tangent: [5, 4] },
            { Radius: [2, 5] },
            { Radius: [4, 5] },
          ],
          dropped_constraints: [],
          rebound_edges: [],
        },
        solve: solveOutput(solved),
      };
      return JSON.stringify(outcome);
    });

    const result = await editSketch(emptyDoc(), {
      op: "create_slot",
      x1: 0,
      y1: 0,
      x2: 20,
      y2: 0,
      r: 5,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const d = result.doc;
    expect(d.points).toHaveLength(6);
    const arcs = d.segments.filter((s) => s.type === "arc");
    const lines = d.segments.filter((s) => s.type === "line");
    expect(arcs).toHaveLength(2);
    expect(lines).toHaveLength(2);
    // Wire ccw → canvas clockwise is the bridge inversion.
    expect(arcs.every((s) => s.type === "arc" && s.clockwise === false)).toBe(true);
    // The tangencies AND the radii replay — dropped radii would de-slot the
    // shape on the next solve submission.
    expect(d.constraints.filter((c) => c.type === "tangent")).toHaveLength(4);
    const radii = d.constraints.filter((c) => c.type === "radius");
    expect(radii).toHaveLength(2);
    expect(radii.every((c) => c.type === "radius" && c.radiusMm === 5)).toBe(true);
  });

  it("create_polygon: the hexagon replays with inscriptions and equal chords", async () => {
    invoke.mockImplementation(async (_cmd: string, args: { inputJson: string }) => {
      const input = JSON.parse(args.inputJson) as { op: Record<string, unknown> };
      expect(input.op).toEqual({ op: "create_polygon", cx: 0, cy: 0, r: 10, sides: 6 });
      // Centre 10, vertices 11..16, edges 2..7. The authored hexagon with the
      // first vertex at the top.
      const solved = [
        { id: 10, x: 0, y: 0 },
        { id: 11, x: 0, y: 10 },
        { id: 12, x: 8.660254037844387, y: 5 },
        { id: 13, x: 8.660254037844386, y: -5 },
        { id: 14, x: 0, y: -10 },
        { id: 15, x: -8.660254037844386, y: -5 },
        { id: 16, x: -8.660254037844387, y: 5 },
      ];
      const outcome: SketchEditOutcome = {
        deletion: null,
        creation: {
          new_points: [10, 11, 12, 13, 14, 15, 16],
          created: [
            { kind: "line", edge: 2, start: 11, end: 12 },
            { kind: "line", edge: 3, start: 12, end: 13 },
            { kind: "line", edge: 4, start: 13, end: 14 },
            { kind: "line", edge: 5, start: 14, end: 15 },
            { kind: "line", edge: 6, start: 15, end: 16 },
            { kind: "line", edge: 7, start: 16, end: 11 },
          ],
          created_constraints: [
            { Distance: [10, 11, 10] },
            { Distance: [10, 12, 10] },
            { Distance: [10, 13, 10] },
            { Distance: [10, 14, 10] },
            { Distance: [10, 15, 10] },
            { Distance: [10, 16, 10] },
            { EqualLength: [2, 3] },
            { EqualLength: [2, 4] },
            { EqualLength: [2, 5] },
            { EqualLength: [2, 6] },
            { EqualLength: [2, 7] },
          ],
          dropped_constraints: [],
          rebound_edges: [],
        },
        solve: solveOutput(solved),
      };
      return JSON.stringify(outcome);
    });

    const result = await editSketch(emptyDoc(), {
      op: "create_polygon",
      cx: 0,
      cy: 0,
      r: 10,
      sides: 6,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const d = result.doc;
    expect(d.points).toHaveLength(7);
    expect(d.segments.filter((s) => s.type === "line")).toHaveLength(6);
    const inscriptions = d.constraints.filter((c) => c.type === "distance");
    expect(inscriptions).toHaveLength(6);
    expect(
      inscriptions.every((c) => c.type === "distance" && c.distanceMm === 10),
    ).toBe(true);
    expect(d.constraints.filter((c) => c.type === "equal_length")).toHaveLength(5);
  });

  it("create_slot refuses non-finite coordinates BEFORE reaching the kernel", async () => {
    const result = await editSketch(emptyDoc(), {
      op: "create_slot",
      x1: 0,
      y1: 0,
      x2: Number.NaN,
      y2: 0,
      r: 5,
    });
    expect(result.ok).toBe(false);
    expect(invoke).not.toHaveBeenCalled();
    if (result.ok) throw new Error("expected refusal");
    expect(result.message).toContain("refused");
  });
});
