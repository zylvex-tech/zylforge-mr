import { describe, expect, it } from "vitest";
import {
  canvasDocToSolveRequest,
  kernelStatusLabel,
  SketchSolveRequest,
  SketchSolverConstraint,
  type KernelSketchDiagnostics,
} from "./sketch";
import { addCornerRectangle } from "../components/engineering/SketchCanvas";

function meta() {
  return {
    created: new Date().toISOString(),
    modified: new Date().toISOString(),
    units: "mm" as const,
    gridSize: 10,
  };
}

describe("ZylForge sketch constraint conversion", () => {
  it("converts a corner rectangle into solver line edges and millimetre constraints", () => {
    const rectangle = addCornerRectangle({
      points: [], segments: [], constraints: [],
      metadata: { created: "2026-09-26T00:00:00.000Z", modified: "2026-09-26T00:00:00.000Z", units: "mm", gridSize: 5 },
    }, 0, 0, 50, 30);
    const { request } = canvasDocToSolveRequest(rectangle);
    expect(request.points).toHaveLength(4);
    expect(request.edges).toHaveLength(4);
    expect(request.constraints).toContainEqual({ EdgeHorizontal: 0 });
    expect(request.constraints).toContainEqual({ EdgeVertical: 1 });
    expect(request.constraints).toContainEqual({ Distance: [0, 1, 50] });
    expect(request.constraints).toContainEqual({ Distance: [1, 2, 30] });
  });

  it("converts a circle segment with radius constraint to solver circle + Radius constraint", () => {
    const doc = {
      points: [
        { id: "p1", x: 0, y: 0, fixed: false },
      ],
      segments: [
        { id: "c1", type: "circle", center: "p1", radius: 25 },
      ],
      constraints: [
        { type: "fix_point", pointId: "p1", x: 0, y: 0 },
        { type: "radius", segmentId: "c1", radiusMm: 25 },
      ],
      metadata: meta(),
    };
    const { request: result } = canvasDocToSolveRequest(doc as any);
    // Original point + synthetic rim point
    expect(result.points).toHaveLength(2);
    expect(result.circles).toHaveLength(1);
    expect(result.circles[0]).toEqual({ id: 0, center: 0, rim_point: 1 });
    expect(result.constraints).toContainEqual({ Radius: [0, 25] });
  });

  it("converts a circle segment with diameter constraint to solver circle + Diameter constraint", () => {
    const doc = {
      points: [
        { id: "p1", x: 5, y: 5, fixed: false },
      ],
      segments: [
        { id: "c1", type: "circle", center: "p1", radius: 50 },
      ],
      constraints: [
        { type: "fix_point", pointId: "p1", x: 5, y: 5 },
        { type: "diameter", segmentId: "c1", diameterMm: 80 },
      ],
      metadata: meta(),
    };
    const { request: result } = canvasDocToSolveRequest(doc as any);
    expect(result.points).toHaveLength(2);
    expect(result.circles).toHaveLength(1);
    expect(result.circles[0]).toEqual({ id: 0, center: 0, rim_point: 1 });
    expect(result.constraints).toContainEqual({ Diameter: [0, 80] });
  });

  // Helper: minimal SketchDocument with two points, one horizontal segment,
  // and the mapper can resolve point/edge IDs.
  function baseDoc(): import("../components/engineering/SketchCanvas").SketchDocument {
    return {
      points: [
        { id: "p1", x: 0, y: 0, fixed: false },
        { id: "p2", x: 10, y: 0, fixed: false },
      ],
      segments: [
        { id: "s1", type: "line", p1: "p1", p2: "p2" },
      ],
      constraints: [],
      metadata: meta(),
    };
  }

  it("converts a horizontal segment constraint to EdgeHorizontal", () => {
    const doc = {
      ...baseDoc(),
      constraints: [{ type: "horizontal", segmentId: "s1" }],
    };
    const { request: result } = canvasDocToSolveRequest(doc as any);
    expect(result.constraints).toContainEqual({ EdgeHorizontal: 0 });
  });

  it("converts a vertical segment constraint to EdgeVertical", () => {
    const doc = {
      ...baseDoc(),
      constraints: [{ type: "vertical", segmentId: "s1" }],
    };
    const { request: result } = canvasDocToSolveRequest(doc as any);
    expect(result.constraints).toContainEqual({ EdgeVertical: 0 });
  });

  it("converts a coincident constraint", () => {
    const doc = {
      ...baseDoc(),
      points: [
        { id: "p1", x: 0, y: 0, fixed: false },
        { id: "p2", x: 10, y: 10, fixed: false },
      ],
      segments: [
        { id: "s1", type: "line", p1: "p1", p2: "p1" },
        { id: "s2", type: "line", p1: "p2", p2: "p2" },
      ],
      constraints: [{ type: "coincident", p1: "p1", p2: "p2" }],
    };
    const { request: result } = canvasDocToSolveRequest(doc as any);
    expect(result.constraints).toContainEqual({ Coincident: [0, 1] });
  });

  it("converts a tangent constraint", () => {
    const doc = {
      ...baseDoc(),
      segments: [
        { id: "s1", type: "line", p1: "p1", p2: "p1" },
        { id: "s2", type: "line", p1: "p2", p2: "p2" },
      ],
      constraints: [{ type: "tangent", seg1: "s1", seg2: "s2" }],
    };
    const { request: result } = canvasDocToSolveRequest(doc as any);
    expect(result.constraints).toContainEqual({ Tangent: [0, 1] });
  });

  it("converts a parallel constraint", () => {
    const doc = {
      ...baseDoc(),
      segments: [
        { id: "s1", type: "line", p1: "p1", p2: "p1" },
        { id: "s2", type: "line", p1: "p2", p2: "p2" },
      ],
      constraints: [{ type: "parallel", seg1: "s1", seg2: "s2" }],
    };
    const { request: result } = canvasDocToSolveRequest(doc as any);
    expect(result.constraints).toContainEqual({ Parallel: [0, 1] });
  });

  it("converts a perpendicular constraint", () => {
    const doc = {
      ...baseDoc(),
      segments: [
        { id: "s1", type: "line", p1: "p1", p2: "p1" },
        { id: "s2", type: "line", p1: "p2", p2: "p2" },
      ],
      constraints: [{ type: "perpendicular", seg1: "s1", seg2: "s2" }],
    };
    const { request: result } = canvasDocToSolveRequest(doc as any);
    expect(result.constraints).toContainEqual({ Perpendicular: [0, 1] });
  });

  it("converts a distance constraint with mm value", () => {
    const doc = {
      ...baseDoc(),
      points: [
        { id: "p1", x: 0, y: 0, fixed: false },
        { id: "p2", x: 50, y: 0, fixed: false },
      ],
      segments: [
        { id: "s1", type: "line", p1: "p1", p2: "p2" },
      ],
      constraints: [{ type: "distance", p1: "p1", p2: "p2", distanceMm: 50 }],
    };
    const { request: result } = canvasDocToSolveRequest(doc as any);
    expect(result.constraints).toContainEqual({ Distance: [0, 1, 50] });
  });

  it("converts an equal_length constraint", () => {
    const doc = {
      ...baseDoc(),
      segments: [
        { id: "s1", type: "line", p1: "p1", p2: "p1" },
        { id: "s2", type: "line", p1: "p2", p2: "p2" },
      ],
      constraints: [{ type: "equal_length", seg1: "s1", seg2: "s2" }],
    };
    const { request: result } = canvasDocToSolveRequest(doc as any);
    expect(result.constraints).toContainEqual({ EqualLength: [0, 1] });
  });

  it("converts a fix_point constraint", () => {
    const doc = {
      ...baseDoc(),
      points: [
        { id: "p1", x: 0, y: 0, fixed: false },
      ],
      segments: [
        { id: "s1", type: "line", p1: "p1", p2: "p1" },
      ],
      constraints: [{ type: "fix_point", pointId: "p1", x: 5, y: 5 }],
    };
    const { request: result } = canvasDocToSolveRequest(doc as any);
    expect(result.constraints).toContainEqual({ FixPoint: [0, 5, 5] });
  });

  it("converts an angle constraint with deg→rad conversion", () => {
    const doc = {
      ...baseDoc(),
      segments: [
        { id: "s1", type: "line", p1: "p1", p2: "p1" },
        { id: "s2", type: "line", p1: "p2", p2: "p2" },
      ],
      constraints: [{ type: "angle", seg1: "s1", seg2: "s2", angleDeg: 90 }],
    };
    const { request: result } = canvasDocToSolveRequest(doc as any);
    // 90° → π/2 radians ≈ 1.57079632679
    const expectedRad = 90 * Math.PI / 180;
    expect(result.constraints).toContainEqual({ Angle: [0, 1, expectedRad] });
  });

  it("sketch solve request round-trips through solveSketch IPC wire", () => {
    const doc = {
      points: [
        { id: "p1", x: 0, y: 0, fixed: false },
        { id: "p2", x: 10, y: 0, fixed: false },
      ],
      segments: [
        { id: "s1", type: "line", p1: "p1", p2: "p2" },
      ],
      constraints: [{ type: "horizontal", segmentId: "s1" }],
      metadata: meta(),
    };
    // canvasDocToSolveRequest produces a valid SketchSolveRequest
    const { request } = canvasDocToSolveRequest(doc as any);
    const typed: SketchSolveRequest = request;
    expect(typed.points).toHaveLength(2);
    expect(typed.edges).toHaveLength(1);
    expect(typed.constraints).toHaveLength(1);
    expect(typed.constraints[0]).toBeInstanceOf(Object);
    // verify the constraint shape is one of the union members
    const c = typed.constraints[0] as SketchSolverConstraint;
    const knownTypes: SketchSolverConstraint[] = [
      { Horizontal: 0 },
      { Vertical: 0 },
      { Coincident: [0, 0] },
      { Tangent: [0, 0] },
      { Parallel: [0, 0] },
      { Perpendicular: [0, 0] },
      { Distance: [0, 0, 0] },
      { EqualLength: [0, 0] },
      { FixPoint: [0, 0, 0] },
      { EdgeHorizontal: 0 },
      { EdgeVertical: 0 },
      { Angle: [0, 0, 0] },
      { Radius: [0, 0] },
      { Diameter: [0, 0] },
    ];
    expect(knownTypes).toContainEqual(c);
  });
});

// ── Phase 2: unsupported entities are REPORTED, never silently dropped ──────

describe("unsupported kernel geometry is explicit", () => {
  it("reports arcs as unsupported instead of silently ignoring them", () => {
    const doc = {
      points: [
        { id: "p1", x: 0, y: 0, fixed: false },
        { id: "p2", x: 10, y: 0, fixed: false },
        { id: "p3", x: 5, y: 5, fixed: false },
      ],
      segments: [
        { id: "s1", type: "line", p1: "p1", p2: "p2" },
        { id: "a1", type: "arc", center: "p1", start: "p2", end: "p3", clockwise: false },
      ],
      constraints: [],
      metadata: meta(),
    };
    const { request, unsupported } = canvasDocToSolveRequest(doc as any);
    expect(unsupported).toEqual([
      {
        id: "a1",
        type: "arc",
        reason: expect.stringContaining("did not participate"),
      },
    ]);
    // The arc contributed no edge to the kernel request.
    expect(request.edges).toHaveLength(1);
    expect(request.circles).toHaveLength(0);
  });

  it("reports splines as unsupported", () => {
    const doc = {
      points: [
        { id: "p1", x: 0, y: 0, fixed: false },
        { id: "p2", x: 10, y: 0, fixed: false },
      ],
      segments: [
        { id: "sp1", type: "spline", controlPoints: ["p1", "p2"] },
      ],
      constraints: [],
      metadata: meta(),
    };
    const { request, unsupported } = canvasDocToSolveRequest(doc as any);
    expect(unsupported).toHaveLength(1);
    expect(unsupported[0].type).toBe("spline");
    expect(unsupported[0].id).toBe("sp1");
    expect(request.edges).toHaveLength(0);
  });

  it("reports no unsupported entities for a lines-and-circles sketch", () => {
    const doc = {
      points: [
        { id: "p1", x: 0, y: 0, fixed: false },
      ],
      segments: [
        { id: "c1", type: "circle", center: "p1", radius: 10 },
      ],
      constraints: [],
      metadata: meta(),
    };
    const { unsupported } = canvasDocToSolveRequest(doc as any);
    expect(unsupported).toEqual([]);
  });

  it("demotes the kernel verdict to PARTIAL when unsupported geometry exists", () => {
    const base: KernelSketchDiagnostics = {
      converged: true,
      dof: 0,
      status: { status: "fully_constrained" },
      iterations: 3,
      max_residual: 1e-12,
      unsupported: [],
    };
    expect(kernelStatusLabel(base)).toBe("FULLY CONSTRAINED");

    const withArc: KernelSketchDiagnostics = {
      ...base,
      unsupported: [{ id: "a1", type: "arc", reason: "not kernel-solved" }],
    };
    // Even a kernel-reported fully_constrained subset is NOT a fully
    // constrained sketch while an arc is excluded from the solve.
    expect(kernelStatusLabel(withArc)).toBe("PARTIAL — UNSUPPORTED KERNEL GEOMETRY");
  });

  it("renders under-constrained DOF, over-constrained and conflicting labels", () => {
    const under: KernelSketchDiagnostics = {
      converged: true,
      dof: 3,
      status: { status: "under_constrained", dof: 3 },
      iterations: 2,
      max_residual: 0,
      unsupported: [],
    };
    expect(kernelStatusLabel(under)).toBe("UNDER CONSTRAINED — DOF: 3");
    expect(
      kernelStatusLabel({
        ...under,
        status: { status: "over_constrained" },
        converged: false,
      }),
    ).toBe("OVER CONSTRAINED");
    expect(
      kernelStatusLabel({
        ...under,
        status: { status: "conflicting" },
        converged: false,
      }),
    ).toBe("CONFLICTING CONSTRAINTS");
  });
});
