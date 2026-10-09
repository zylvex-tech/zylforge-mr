import { afterEach, describe, expect, it, vi } from "vitest";
import { editSketch, type SketchEditOutcome } from "./sketchEdit";
import { canvasDocToSolveRequest } from "./sketch";
import type { SketchDocument } from "../components/engineering/SketchCanvas";

/**
 * D1.5 / SKETCH-013 — the ASSOCIATIVE PROJECTION relation.
 *
 * A projected line is a REFERENCE entity: it owns fresh points, but its
 * geometry is derived from its source by the kernel on every solve (four
 * always-on projection equations). These tests prove the wire contract
 * (relations travel the bridge), the derived geometry (solve output pins the
 * projected points onto the source's SOLVED positions), the truthful
 * invalidation (a dangling relation is a named refusal), and the deletion
 * cascade (removing a participant removes the relation and the projected
 * segment together).
 */
const invoke = vi.fn();
vi.mock("@tauri-apps/api/core", () => ({ invoke: (...args: unknown[]) => invoke(...args) }));

afterEach(() => {
  invoke.mockReset();
});

const meta = () => ({
  created: "2026-10-08T00:00:00.000Z",
  modified: "2026-10-08T00:00:00.000Z",
  units: "mm" as const,
  gridSize: 5,
});

function projectionDoc(): SketchDocument {
  return {
    points: [
      { id: "p0", x: 0, y: 0, fixed: true },
      { id: "p1", x: 10, y: 0, fixed: true },
      { id: "q0", x: 3, y: 7, fixed: false },
      { id: "q1", x: 4, y: 9, fixed: false },
    ],
    segments: [
      { id: "s0", type: "line", p1: "p0", p2: "p1" },
      { id: "s1", type: "projected_line", p1: "q0", p2: "q1", sourceId: "s0" },
    ],
    constraints: [
      { type: "fix_point", pointId: "p0", x: 0, y: 0 },
      { type: "fix_point", pointId: "p1", x: 10, y: 0 },
    ],
    projections: [{ projectedId: "s1", sourceId: "s0" }],
    metadata: meta(),
  };
}

function solvedOutput(points: { id: number; x: number; y: number }[]) {
  return {
    converged: true,
    iterations: 3,
    max_residual: 1e-12,
    dof: 0,
    status: { status: "fully_constrained" as const },
    rank: 0,
    redundant_rows: 0,
    unsatisfied_constraints: [] as number[],
    points,
    conflicts: [] as never[],
  };
}

describe("D1.5 SKETCH-013 — associative projection relations", () => {
  it("the bridge sends the relation with KERNEL ids alongside the edges", () => {
    const { request } = canvasDocToSolveRequest(projectionDoc());
    // Both segments became kernel edges (s0 -> 0, s1 -> 1 in shared counter order).
    expect(request.edges).toHaveLength(2);
    expect(request.projections).toEqual([{ projected: 1, source: 0 }]);
  });

  it("a document WITHOUT relations sends none (pre-D1.5 unchanged)", () => {
    const doc = projectionDoc();
    delete doc.projections;
    const { request } = canvasDocToSolveRequest(doc);
    expect(request.projections).toEqual([]);
  });

  it("solve output derives the projected points onto the source's SOLVED positions", async () => {
    invoke.mockResolvedValue(
      JSON.stringify({
        deletion: null,
        creation: null,
        solve: solvedOutput([
          { id: 0, x: 0, y: 0 },
          { id: 1, x: 10, y: 0 },
          { id: 2, x: 0, y: 0 },
          { id: 3, x: 10, y: 0 },
        ]),
      } satisfies SketchEditOutcome),
    );
    const result = await editSketch(projectionDoc(), {
      op: "move_point",
      pointId: "p1",
      x: 10,
      y: 0,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const q0 = result.doc.points.find((p) => p.id === "q0")!;
    const q1 = result.doc.points.find((p) => p.id === "q1")!;
    expect(q0.x).toBeCloseTo(0, 8);
    expect(q1.x).toBeCloseTo(10, 8);
  });

  it("a kernel projection invalidation is a typed refusal, never a silent rebind", async () => {
    invoke.mockRejectedValue(
      "SKETCH_SOLVE_REJECTED:SKETCH_PROJECTION_INVALIDATED: projection target edge 1 names source edge 0, which does not exist in this sketch",
    );
    const doc = projectionDoc();
    const result = await editSketch(doc, { op: "move_point", pointId: "q0", x: 5, y: 5 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    // The refusal surfaces through the solve-rejection channel with its typed
    // name - the caller sees exactly which relation failed and why.
    expect(result.message).toContain("SKETCH_PROJECTION_INVALIDATED");
    expect(result.message).toContain("edge 0");
  });

  it("deleting the SOURCE cascades the relation and the projected segment together", async () => {
    invoke.mockResolvedValue(
      JSON.stringify({
        deletion: {
          removed_edges: [0],
          removed_points: [0, 1],
          removed_constraints: [0, 1],
        },
        creation: null,
        solve: solvedOutput([]),
      } satisfies SketchEditOutcome),
    );
    const result = await editSketch(projectionDoc(), {
      op: "delete_entity",
      entity: { kind: "edge", id: "s0" },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    // The relation is gone...
    expect(result.doc.projections ?? []).toHaveLength(0);
    // ...the projected segment went with it...
    expect(result.doc.segments.find((s) => s.id === "s1")).toBeUndefined();
    // ...and its now-orphaned points were collected (nothing references them).
    expect(result.doc.points.find((p) => p.id === "q0")).toBeUndefined();
    expect(result.doc.points.find((p) => p.id === "q1")).toBeUndefined();
  });
});
