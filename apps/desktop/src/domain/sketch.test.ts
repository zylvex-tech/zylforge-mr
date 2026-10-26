import { describe, expect, it } from "vitest";
import {
  canvasDocToSolveRequest,
  kernelConflictSummary,
  kernelStatusLabel,
  kernelStatusDetail,
  parseConstraintRejection,
  CONSTRAINT_REJECTED_PREFIX,
  SketchSolveRequest,
  SketchSolverConstraint,
  type KernelSketchDiagnostics,
} from "./sketch";
import { addCornerRectangle, type SketchDocument } from "../components/engineering/SketchCanvas";

function meta() {
  return {
    created: new Date().toISOString(),
    modified: new Date().toISOString(),
    units: "mm" as const,
    gridSize: 10,
  };
}

// ── Wave D1.1: arc entities ───────────────────────────────────────────────

describe("D1.1 arc conversion", () => {
  /**
   * A quarter arc centred on the origin, radius 10: start (10,0), end (0,10).
   * Typed as the real `SketchDocument` so `tsc` checks these fixtures rather
   * than letting an empty `constraints` literal widen to `never[]`.
   */
  function quarterArcDoc(clockwise: boolean): SketchDocument {
    return {
      points: [
        { id: "c", x: 0, y: 0, fixed: false },
        { id: "s", x: 10, y: 0, fixed: false },
        { id: "e", x: 0, y: 10, fixed: false },
      ],
      segments: [
        { id: "a1", type: "arc", center: "c", start: "s", end: "e", clockwise },
      ],
      constraints: [],
      metadata: meta(),
    };
  }

  it("maps canvas clockwise to kernel ccw at the conversion boundary", () => {
    // The canvas arc type keeps `clockwise`; the kernel arc uses `ccw`. The
    // inversion happens at exactly one place, and it is tested both ways.
    const ccwArc = canvasDocToSolveRequest(quarterArcDoc(false) as any).request.arcs[0];
    expect(ccwArc.ccw).toBe(true);
    const cwArc = canvasDocToSolveRequest(quarterArcDoc(true) as any).request.arcs[0];
    expect(cwArc.ccw).toBe(false);
  });

  it("converts the sweep sense two ways — canvas -> kernel and back", () => {
    for (const clockwise of [false, true]) {
      const arc = canvasDocToSolveRequest(quarterArcDoc(clockwise) as any).request.arcs[0]!;
      // Kernel ccw -> canvas clockwise is the same inversion; round-tripping
      // must be lossless, or a reopened document could flip a major arc to minor.
      expect(!arc.ccw).toBe(clockwise);
    }
  });

  it("carries NO radius on the canvas arc type or the kernel arc", () => {
    // The radius is derived as |start - center|; a stored radius would be a
    // second source of truth that could contradict the endpoints. Assert the
    // ABSENCE of the key so a future "just add radius" cannot slip in.
    const canvasArc = quarterArcDoc(false).segments[0] as Record<string, unknown>;
    expect(canvasArc).not.toHaveProperty("radius");
    const kernelArc = canvasDocToSolveRequest(quarterArcDoc(false) as any).request.arcs[0]!;
    expect(kernelArc).not.toHaveProperty("radius");
    expect(Object.keys(kernelArc).sort()).toEqual(["ccw", "center", "end", "id", "start"]);
  });

  it("expressions a Radius dimension as a constraint on the derived arc radius", () => {
    // The Appendix A acceptance condition: radius 6 is a GEOMETRIC condition
    // against the derived radius, not a field on the arc.
    const doc = quarterArcDoc(false);
    doc.constraints = [{ type: "radius", segmentId: "a1", radiusMm: 6 }];
    const { request } = canvasDocToSolveRequest(doc as any);
    expect(request.constraints).toEqual([{ Radius: [0, 6] }]);
    // ...and the arc it binds to carries no radius of its own.
    expect(request.arcs[0]).not.toHaveProperty("radius");
  });

  it("binds tangent and radius dimensions on an arc to the arc's own EdgeId", () => {
    const doc = {
      points: [
        { id: "c", x: 0, y: 0, fixed: false },
        { id: "s", x: 10, y: 0, fixed: false },
        { id: "e", x: 0, y: 10, fixed: false },
        { id: "l1", x: -20, y: 0, fixed: false },
        { id: "l2", x: 20, y: 0, fixed: false },
      ],
      segments: [
        { id: "ln", type: "line", p1: "l1", p2: "l2" },
        { id: "a1", type: "arc", center: "c", start: "s", end: "e", clockwise: false },
      ],
      constraints: [
        { type: "tangent", seg1: "ln", seg2: "a1" },
        { type: "radius", segmentId: "a1", radiusMm: 20 },
      ],
      metadata: meta(),
    };
    const { request, unsupported } = canvasDocToSolveRequest(doc as any);
    expect(unsupported).toEqual([]);
    const lineId = request.edges[0]!.id;
    const arcId = request.arcs[0]!.id;
    // The two kinds must NOT collide, or the tangent would bind to the wrong
    // entity entirely — lines, circles and arcs share one EdgeId namespace.
    expect(arcId).not.toBe(lineId);
    expect(request.constraints).toContainEqual({ Tangent: [lineId, arcId] });
    expect(request.constraints).toContainEqual({ Radius: [arcId, 20] });
  });

  it("assigns unique EdgeIds across lines, circles and arcs in one sketch", () => {
    // Pre-D1 lines and circles used SEPARATE counters starting at 0, so a line
    // and a circle could both claim EdgeId(0) and silently mis-bind a
    // constraint. D1.1 makes all three kinds share one namespace.
    const doc = {
      points: [
        { id: "p0", x: 0, y: 0, fixed: false },
        { id: "p1", x: 10, y: 0, fixed: false },
        { id: "p2", x: 10, y: 10, fixed: false },
        { id: "p3", x: 0, y: 10, fixed: false },
        { id: "p4", x: 50, y: 50, fixed: false },
        { id: "p5", x: 60, y: 50, fixed: false },
        { id: "p6", x: 60, y: 60, fixed: false },
      ],
      segments: [
        { id: "s1", type: "line", p1: "p0", p2: "p1" },
        { id: "s2", type: "line", p1: "p1", p2: "p2" },
        { id: "c1", type: "circle", center: "p4", radius: 5 },
        { id: "a1", type: "arc", center: "p5", start: "p4", end: "p6", clockwise: false },
      ],
      constraints: [],
      metadata: meta(),
    };
    const { request, unsupported } = canvasDocToSolveRequest(doc as any);
    expect(unsupported).toEqual([]);
    const ids = [
      ...request.edges.map((e) => e.id),
      ...request.circles.map((c) => c.id),
      ...request.arcs.map((a) => a.id),
    ];
    expect(ids).toHaveLength(4);
    expect(new Set(ids).size).toBe(4);
  });

  it("always sends an arcs array, even when the sketch has no arcs", () => {
    const doc = {
      points: [{ id: "p0", x: 0, y: 0, fixed: false }],
      segments: [{ id: "s1", type: "line", p1: "p0", p2: "p0" }],
      constraints: [],
      metadata: meta(),
    };
    const { request } = canvasDocToSolveRequest(doc as any);
    expect(request.arcs).toEqual([]);
  });

  it("round-trips an arc through serialize -> reopen with geometry and sweep intact", () => {
    const original = quarterArcDoc(false);
    const { request } = canvasDocToSolveRequest(original as any);
    // The kernel payload must survive JSON serialization (this is the exact
    // shape the IPC bridge stringifies and sends).
    const wire = JSON.parse(JSON.stringify(request));
    expect(wire.arcs).toHaveLength(1);
    expect(wire.arcs[0].ccw).toBe(true);
    // Reopening the document and reconverting reproduces the identical arc —
    // geometry AND sweep sense — so a major arc cannot flip to minor on reload.
    const reopened = JSON.parse(JSON.stringify(original)) as typeof original;
    const { request: after } = canvasDocToSolveRequest(reopened as any);
    expect(after.arcs).toEqual(request.arcs);
    expect(after.points.map((p) => [p.x, p.y])).toEqual(
      request.points.map((p) => [p.x, p.y]),
    );
  });
});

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
  // D1.1 superseded "arcs are unsupported". The honesty guarantee is unchanged
  // but retargeted: a VALID arc now participates in the solve, and an arc the
  // kernel cannot represent — a degenerate one — is still reported rather than
  // silently dropped.
  it("converts a valid arc into a real kernel arc instead of excluding it", () => {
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
    expect(unsupported).toEqual([]);
    // The arc is a first-class kernel entity, not an omission.
    expect(request.arcs).toEqual([
      { id: 1, center: 0, start: 1, end: 2, ccw: true },
    ]);
    expect(request.edges).toHaveLength(1);
  });

  it("refuses an arc with coincident endpoints instead of silently ignoring it", () => {
    // start and end are the SAME point: the sweep is undetermined (a full
    // circle or a zero sweep are incompatible readings). This must be a typed
    // refusal, never a silent drop and never a reinterpreted full circle.
    const doc = {
      points: [
        { id: "p1", x: 0, y: 0, fixed: false },
        { id: "p2", x: 10, y: 0, fixed: false },
      ],
      segments: [
        { id: "s1", type: "line", p1: "p1", p2: "p2" },
        { id: "a1", type: "arc", center: "p1", start: "p2", end: "p2", clockwise: false },
      ],
      constraints: [],
      metadata: meta(),
    };
    const { request, unsupported } = canvasDocToSolveRequest(doc as any);
    expect(unsupported).toEqual([
      {
        id: "a1",
        type: "arc",
        reasonCode: "degenerate",
        reason: expect.stringContaining("coincident start and end"),
      },
    ]);
    expect(request.arcs).toHaveLength(0);
    expect(request.edges).toHaveLength(1);
  });

  it("refuses an arc whose endpoints are distinct ids but coincident in space", () => {
    // Different point ids, same coordinates: geometrically this is the same
    // zero-sweep ambiguity and must be refused on geometry, not on id equality.
    const doc = {
      points: [
        { id: "p1", x: 0, y: 0, fixed: false },
        { id: "p2", x: 10, y: 0, fixed: false },
        { id: "p3", x: 10, y: 0, fixed: false },
      ],
      segments: [
        { id: "a1", type: "arc", center: "p1", start: "p2", end: "p3", clockwise: true },
      ],
      constraints: [],
      metadata: meta(),
    };
    const { request, unsupported } = canvasDocToSolveRequest(doc as any);
    expect(unsupported).toHaveLength(1);
    expect(unsupported[0].reasonCode).toBe("degenerate");
    expect(request.arcs).toHaveLength(0);
  });

  it("refuses an arc collapsed onto its centre, which derives radius 0", () => {
    const doc = {
      points: [
        { id: "p1", x: 0, y: 0, fixed: false },
        { id: "p2", x: 0, y: 0, fixed: false },
        { id: "p3", x: 5, y: 5, fixed: false },
      ],
      segments: [
        { id: "a1", type: "arc", center: "p1", start: "p2", end: "p3", clockwise: true },
      ],
      constraints: [],
      metadata: meta(),
    };
    const { request, unsupported } = canvasDocToSolveRequest(doc as any);
    expect(unsupported).toHaveLength(1);
    expect(unsupported[0].reasonCode).toBe("degenerate");
    expect(unsupported[0].reason).toContain("radius 0");
    expect(request.arcs).toHaveLength(0);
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
    expect(unsupported[0].reasonCode).toBe("unsupported");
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

  it("reports no unsupported entities for a lines-circles-and-arcs sketch", () => {
    const doc = {
      points: [
        { id: "p1", x: 0, y: 0, fixed: false },
        { id: "p2", x: 10, y: 0, fixed: false },
        { id: "p3", x: 10, y: 10, fixed: false },
      ],
      segments: [
        { id: "s1", type: "line", p1: "p1", p2: "p2" },
        { id: "c1", type: "circle", center: "p3", radius: 4 },
        { id: "a1", type: "arc", center: "p3", start: "p1", end: "p2", clockwise: true },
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

// ── Wave D1.2: the four new constraints + conflict evidence ───────────────

describe("D1.2 constraint conversion", () => {
  /**
   * Two concentric circles sharing a centre, plus two collinear segments, a
   * midpoint and a symmetry axis. Every D1.2 constraint resolves to a real
   * kernel id in one document, so one fixture can prove the whole mapping and
   * the shared EdgeId counter at the same time.
   */
  function d12Doc(): SketchDocument {
    return {
      points: [
        { id: "c1", x: 0, y: 0, fixed: false },
        { id: "c2", x: 0, y: 0, fixed: false },
        { id: "a1", x: 0, y: 0, fixed: false },
        { id: "a2", x: 10, y: 0, fixed: false },
        { id: "b1", x: 30, y: 0, fixed: false },
        { id: "b2", x: 40, y: 0, fixed: false },
        { id: "mid", x: 5, y: 0, fixed: false },
        { id: "axis1", x: 0, y: -50, fixed: false },
        { id: "axis2", x: 100, y: -50, fixed: false },
        { id: "s1", x: 60, y: 10, fixed: false },
        { id: "s2", x: 60, y: -10, fixed: false },
      ],
      segments: [
        { id: "outer", type: "circle", center: "c1", radius: 20 },
        { id: "inner", type: "circle", center: "c2", radius: 5 },
        { id: "segA", type: "line", p1: "a1", p2: "a2" },
        { id: "segB", type: "line", p1: "b1", p2: "b2" },
        { id: "axis", type: "line", p1: "axis1", p2: "axis2" },
      ],
      constraints: [
        { type: "concentric", seg1: "outer", seg2: "inner" },
        { type: "collinear", seg1: "segA", seg2: "segB" },
        { type: "midpoint", pointId: "mid", segmentId: "segA" },
        { type: "symmetric", p1: "s1", p2: "s2", axisSegmentId: "axis" },
      ],
      metadata: meta(),
    };
  }

  it("converts all four D1.2 constraints into their kernel shapes", () => {
    const { request } = canvasDocToSolveRequest(d12Doc());
    // ONE shared EdgeId counter across circles and lines: outer=0, inner=1,
    // segA=2, segB=3, axis=4. A per-kind counter would restart at 0 and bind
    // Concentric to the wrong entities.
    expect(request.constraints).toContainEqual({ Concentric: [0, 1] });
    expect(request.constraints).toContainEqual({ Collinear: [2, 3] });
    expect(request.constraints).toContainEqual({ Midpoint: [6, 2] });
    expect(request.constraints).toContainEqual({ Symmetric: [9, 10, 4] });
  });

  it("publishes the id maps the conflict probe reuses", () => {
    const { pointIds, edgeIds } = canvasDocToSolveRequest(d12Doc());
    expect(pointIds.get("s1")).toBe(9);
    expect(edgeIds.get("outer")).toBe(0);
    expect(edgeIds.get("axis")).toBe(4);
  });

  it("omits a D1.2 constraint whose entity is absent rather than sending a dangling id", () => {
    const d = d12Doc();
    d.constraints.push({ type: "midpoint", pointId: "ghost", segmentId: "segA" });
    const { request } = canvasDocToSolveRequest(d);
    // Six constraints sent, not seven: the unresolvable one is not represented
    // at all. It is NOT sent as a dangling reference, which would be a silent
    // lie about what the solver checked — the probe is where that gets reported.
    expect(request.constraints).toHaveLength(4);
    expect(request.constraints).not.toContainEqual({ Midpoint: [99, 2] });
  });

  it("round-trips every D1.2 constraint through JSON unchanged", () => {
    const { request } = canvasDocToSolveRequest(d12Doc());
    const back = JSON.parse(JSON.stringify(request)) as typeof request;
    expect(back.constraints).toEqual(request.constraints);
  });

  it("keeps D1.1 arc ccw mapping intact alongside a D1.2 concentric constraint", () => {
    // The D1.1 regression this wave must not break: `canvas.clockwise == !kernel.ccw`,
    // and an arc is a round entity the kernel can make concentric with a circle.
    const d: SketchDocument = {
      points: [
        { id: "c1", x: 0, y: 0, fixed: false },
        { id: "c2", x: 0, y: 0, fixed: false },
        { id: "as", x: 15, y: 0, fixed: false },
        { id: "ae", x: 0, y: 15, fixed: false },
      ],
      segments: [
        { id: "circ", type: "circle", center: "c1", radius: 10 },
        { id: "arc", type: "arc", center: "c2", start: "as", end: "ae", clockwise: false },
      ],
      constraints: [{ type: "concentric", seg1: "circ", seg2: "arc" }],
      metadata: meta(),
    };
    const { request } = canvasDocToSolveRequest(d);
    expect(request.arcs).toHaveLength(1);
    // Point ids follow document order: c1=0, c2=1, as=2, ae=3.
    expect(request.arcs[0]).toMatchObject({ id: 1, center: 1, start: 2, end: 3, ccw: true });
    // The arc occupies the shared EdgeId namespace, so Concentric spans
    // circle 0 and arc 1.
    expect(request.constraints).toContainEqual({ Concentric: [0, 1] });

    // …and clockwise inverts it.
    const cw = canvasDocToSolveRequest({
      ...d,
      segments: [
        d.segments[0]!,
        { id: "arc", type: "arc", center: "c2", start: "as", end: "ae", clockwise: true },
      ],
    });
    expect(cw.request.arcs[0]!.ccw).toBe(false);
  });

  it("reads a typed constraint rejection but never mistraps another error", () => {
    const rejection = parseConstraintRejection(
      `${CONSTRAINT_REJECTED_PREFIX}${JSON.stringify({
        constraint_index: 2,
        constraint_type: "concentric",
        violation: { kind: "not_a_round_entity", edge: 7 },
      })}`,
    );
    expect(rejection).toEqual({
      constraint_index: 2,
      constraint_type: "concentric",
      violation: { kind: "not_a_round_entity", edge: 7 },
    });

    // Anything else stays opaque. Reporting an unrelated failure as a constraint
    // problem would send the user hunting for a mistake they did not make.
    expect(parseConstraintRejection("disk on fire")).toBeNull();
    expect(parseConstraintRejection("")).toBeNull();
    expect(parseConstraintRejection(`${CONSTRAINT_REJECTED_PREFIX}{broken`)).toBeNull();
    // Parses as JSON but is not a rejection — the discriminating fields are required.
    expect(parseConstraintRejection(`${CONSTRAINT_REJECTED_PREFIX}{"a":1}`)).toBeNull();
    expect(
      parseConstraintRejection(`${CONSTRAINT_REJECTED_PREFIX}{"constraint_index":0,"constraint_type":"x"}`),
    ).toBeNull();
  });
});

describe("D1.2 conflict evidence on the kernel diagnostics", () => {
  const base = {
    converged: false,
    dof: 0,
    status: { status: "conflicting" } as const,
    iterations: 12,
    max_residual: 4.2,
    unsupported: [],
  };

  it("names the first conflicting pair by index and variant", () => {
    const summary = kernelConflictSummary({
      ...base,
      conflicts: [
        { existing: 0, candidate: 3, kind: "conflicting_dimension", existing_type: "distance", candidate_type: "radius" },
      ],
    });
    expect(summary).toContain("#0 distance");
    expect(summary).toContain("#3 radius");
    expect(summary).toContain("1 conflicting constraint pair(s)");
  });

  it("separates duplicates from contradictions", () => {
    const summary = kernelConflictSummary({
      ...base,
      conflicts: [
        { existing: 0, candidate: 1, kind: "duplicate", existing_type: "midpoint", candidate_type: "midpoint" },
        { existing: 2, candidate: 4, kind: "conflicting_fix", existing_type: "fix_point", candidate_type: "fix_point" },
      ],
    });
    expect(summary).toContain("1 conflicting");
    expect(summary).toContain("1 redundant duplicate");
  });

  it("returns null for no conflicts and for NO EVIDENCE, so a caller can tell them apart", () => {
    expect(kernelConflictSummary({ ...base, conflicts: [] })).toBeNull();
    // Absent field means the backend reported nothing, which is not "found
    // nothing" — the distinction a caller must be able to make.
    expect(kernelConflictSummary(base)).toBeNull();
  });
});

// ── Wave D1.3: status taxonomy, set-level evidence, indeterminate rules ────

describe("D1.3 solver status rendering", () => {
  const base: KernelSketchDiagnostics = {
    converged: true,
    dof: 0,
    status: { status: "fully_constrained" },
    iterations: 3,
    max_residual: 1e-12,
    unsupported: [],
  };

  it("labels solver failure as its own state, never as over-constrained or conflicting", () => {
    // SOLVER FAILURE ≠ OVER-CONSTRAINED, at the rendering layer.
    expect(
      kernelStatusLabel({
        ...base,
        converged: false,
        status: { status: "non_converged" },
      }),
    ).toBe("SOLVER DID NOT CONVERGE");
  });

  it("labels indeterminate as no-verdict, never as a health claim", () => {
    // NO EVIDENCE ≠ FULLY CONSTRAINED, at the rendering layer.
    expect(
      kernelStatusLabel({
        ...base,
        converged: false,
        status: { status: "indeterminate" },
      }),
    ).toBe("INDETERMINATE — NO KERNEL VERDICT");
  });

  it("renders an UNRECOGNISED status as indeterminate rather than inventing a verdict", () => {
    // A future/pre-D1.3 backend could send a status this build does not know.
    // The switch must fall through to indeterminate, not to a default verdict.
    const alien = {
      ...base,
      converged: false,
      status: { status: "something_from_the_future" },
    } as unknown as KernelSketchDiagnostics;
    expect(kernelStatusLabel(alien)).toBe("INDETERMINATE — NO KERNEL VERDICT");
  });

  it("never renders the residual sentinel as a number", () => {
    // -1.0 is the documented NOT-COMPUTABLE marker for a non-finite residual;
    // a number is exactly the verdict the kernel refused to give.
    const detail = kernelStatusDetail({
      ...base,
      converged: false,
      iterations: 7,
      max_residual: -1.0,
      status: { status: "indeterminate" },
    });
    expect(detail).toBe("no verdict possible: the residual is not computable");
    expect(detail).not.toContain("-1");
  });

  it("renders set-level evidence only when no pairwise cause exists", () => {
    // SKETCH-041 remainder: unsatisfied constraints with an EMPTY pairwise
    // list means the inconsistency involves the set. The detail must name the
    // set and refuse to blame a pair.
    const setLevel: KernelSketchDiagnostics = {
      ...base,
      converged: false,
      status: { status: "conflicting" },
      unsatisfied_constraints: [0, 1, 2],
      conflicts: [],
    };
    expect(kernelStatusDetail(setLevel)).toContain("jointly unsatisfied: #0, #1, #2");
    expect(kernelStatusDetail(setLevel)).toContain("no pairwise cause");

    // With a pairwise cause, the set line would double-blame: it must not
    // render — the pairwise summary already names the pair.
    const pairwise: KernelSketchDiagnostics = {
      ...setLevel,
      conflicts: [
        {
          existing: 0,
          candidate: 1,
          kind: "conflicting_dimension",
          existing_type: "distance",
          candidate_type: "distance",
        },
      ],
    };
    expect(kernelStatusDetail(pairwise)).not.toContain("jointly unsatisfied");
  });

  it("renders redundancy evidence without ever calling it a conflict", () => {
    // REDUNDANT ≠ CONFLICTING, at the rendering layer.
    const redundant: KernelSketchDiagnostics = {
      ...base,
      redundant_rows: 2,
      conflicts: [
        {
          existing: 0,
          candidate: 3,
          kind: "duplicate",
          existing_type: "edge_horizontal",
          candidate_type: "edge_horizontal",
        },
      ],
    };
    const detail = kernelStatusDetail(redundant);
    expect(detail).toContain("2 redundant constraint row(s)");
    expect(kernelStatusLabel(redundant)).toBe("FULLY CONSTRAINED");
  });

  it("says nothing about redundancy or sets when there is no evidence", () => {
    // Absent fields are pre-D1.3 payloads: absence is NO EVIDENCE, and the
    // detail must not print zeros that look like findings.
    const detail = kernelStatusDetail(base);
    expect(detail).not.toContain("redundant");
    expect(detail).not.toContain("jointly unsatisfied");
  });
});

// ── SKETCH-007: the ellipse's solver boundary is stated, not hidden ─────────

describe("canvasDocToSolveRequest — ellipse entities", () => {
  it("participates the centre point but marks the axes unconstrained", () => {
    const doc = {
      points: [
        { id: "p-c", x: 10, y: 10, fixed: false },
        { id: "p1", x: 0, y: 0, fixed: false },
        { id: "p2", x: 20, y: 0, fixed: false },
      ],
      segments: [
        { id: "s-e", type: "ellipse", center: "p-c", aMm: 8, bMm: 4 },
        { id: "s-l", type: "line", p1: "p1", p2: "p2" },
      ],
      constraints: [],
    } as any;
    const { request, unsupported } = canvasDocToSolveRequest(doc);
    // The centre point IS in the solve request (coincident/distance apply).
    expect(request.points.some((p: any) => p.x === 10 && p.y === 10)).toBe(true);
    // And the ellipse is reported with the exact boundary.
    const entry = unsupported.find((u: any) => u.type === "ellipse");
    expect(entry).toBeTruthy();
    expect(entry?.reasonCode).toBe("axes_unconstrained");
    expect(entry?.reason).toContain("semi-major");
  });
});
