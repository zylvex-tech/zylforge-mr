/**
 * Wave D1.2 / SKETCH-042 — constraint inference tests.
 *
 * The property under test throughout: a constraint is proposed because a
 * MEASUREMENT said so, and every proposal carries the number it was based on.
 * A test that only checked "a rectangle produced four horizontal constraints"
 * would pass against the hard-coded implementation this wave removed, so most
 * of these deliberately feed the rules geometry that is NOT what the constraint
 * claims and assert that nothing is proposed.
 */

import { describe, expect, it } from "vitest";
import type { SketchDocument, SketchSegment } from "../components/engineering/SketchCanvas";
import { addCornerRectangleWithEvidence } from "../components/engineering/SketchCanvas";
import {
  DEFAULT_INFERENCE_TOLERANCE_MM,
  DIMENSION_DUPLICATE_EPS,
  INFERENCE_DEGENERATE_EPS,
  inferCollinear,
  inferConcentric,
  inferConstraints,
  inferDocument,
  inferMidpoint,
  inferOrientation,
  inferParallel,
  inferSymmetric,
  measureLengthMm,
} from "./sketchInference";

function doc(
  points: Array<[string, number, number]>,
  segments: SketchSegment[],
  constraints: SketchDocument["constraints"] = [],
): SketchDocument {
  return {
    points: points.map(([id, x, y]) => ({ id, x, y, fixed: false })),
    segments,
    constraints,
    metadata: {
      created: "2026-10-04T00:00:00.000Z",
      modified: "2026-10-04T00:00:00.000Z",
      units: "mm",
      gridSize: 10,
    },
  };
}

const line = (id: string, p1: string, p2: string): SketchSegment => ({ id, type: "line", p1, p2 });

describe("SKETCH-042 — orientation inference", () => {
  it("infers horizontal from a measured zero y-difference, and reports the measurement", () => {
    const d = doc([["a", 0, 25], ["b", 50, 25]], [line("s", "a", "b")]);
    const outcome = inferOrientation(d, "s");

    expect(outcome.inferred.map((i) => i.constraint)).toEqual([{ type: "horizontal", segmentId: "s" }]);
    expect(outcome.inferred[0]!.evidence.measured).toBe(0);
    expect(outcome.inferred[0]!.evidence.tolerance).toBe(DEFAULT_INFERENCE_TOLERANCE_MM);
    expect(outcome.inferred[0]!.evidence.unit).toBe("mm");
    // The evidence must be able to explain ITSELF: which entities, compared how.
    expect(outcome.inferred[0]!.evidence.basis).toContain("|y(b) − y(a)|");
    expect(outcome.inferred[0]!.evidence.entities).toEqual(["s", "a", "b"]);
  });

  it("infers vertical from a measured zero x-difference", () => {
    const d = doc([["a", 30, 0], ["b", 30, 60]], [line("s", "a", "b")]);
    expect(inferOrientation(d, "s").inferred.map((i) => i.constraint)).toEqual([
      { type: "vertical", segmentId: "s" },
    ]);
  });

  it("proposes NOTHING for a skewed edge, and declares both declines with their measurements", () => {
    // 10 mm of rise over 50 mm of run. Not axis-aligned, and the old hard-coded
    // rectangle path would have claimed horizontal regardless.
    const d = doc([["a", 0, 0], ["b", 50, 10]], [line("s", "a", "b")]);
    const outcome = inferOrientation(d, "s");

    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined).toHaveLength(2);
    expect(outcome.declined.map((x) => x.constraintType).sort()).toEqual(["horizontal", "vertical"]);
    for (const decline of outcome.declined) {
      expect(decline.reason).toMatch(/exceeds the .* tolerance/);
    }
  });

  it("honours the tolerance: 5 µm off horizontal is declined at 1 µm, accepted at 10 µm", () => {
    const skewed = doc([["a", 0, 0], ["b", 50, 0.005]], [line("s", "a", "b")]);

    // 5 µm of rise, default tolerance 1 µm → outside it.
    expect(inferOrientation(skewed, "s").inferred).toHaveLength(0);
    // Same geometry, caller-supplied 10 µm tolerance → inside it. Proves the
    // constant is a real input to the decision rather than decoration.
    expect(inferOrientation(skewed, "s", 1e-2).inferred).toHaveLength(1);
    // 0.5 nm is inside even the tightest tolerance used here.
    const near = doc([["a", 0, 0], ["b", 50, 5e-10]], [line("s", "a", "b")]);
    expect(inferOrientation(near, "s").inferred).toHaveLength(1);
  });

  it("declines a zero-length segment: it has no direction to measure", () => {
    const d = doc([["a", 7, 7], ["b", 7, 7]], [line("s", "a", "b")]);
    const outcome = inferOrientation(d, "s");
    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined[0]!.reason).toContain("zero length");
  });

  it("declines a non-line segment: a circle has no direction", () => {
    const d = doc([["c", 0, 0]], [{ id: "circ", type: "circle", center: "c", radius: 5 }]);
    const outcome = inferOrientation(d, "circ");
    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined[0]!.reason).toContain("is a circle");
  });

  it("declines a spline rather than inventing a direction for it", () => {
    const d = doc([["a", 0, 0], ["b", 10, 0]], [{ id: "sp", type: "spline", controlPoints: ["a", "b"] }]);
    const outcome = inferOrientation(d, "sp");
    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined[0]!.reason).toContain("is a spline");
  });

  it("declines to re-propose a constraint the document already holds", () => {
    const d = doc([["a", 0, 0], ["b", 50, 0]], [line("s", "a", "b")], [
      { type: "horizontal", segmentId: "s" },
    ]);
    const outcome = inferOrientation(d, "s");
    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined[0]!.reason).toContain("already constrains");
  });
});

describe("SKETCH-042 — collinear inference", () => {
  it("infers collinear when BOTH endpoints lie on the first segment's infinite line", () => {
    // The two segments do not touch: b(10,0)-c(20,0) and e(70,0)-f(130,0).
    // Collinearity is about the INFINITE line, so the gap must not matter — and
    // measuring only the near endpoint would wrongly pass a segment that departs.
    const d = doc(
      [["a", 0, 0], ["b", 10, 0], ["c", 20, 0], ["e", 70, 0], ["f", 130, 0]],
      [line("s1", "a", "b"), line("s2", "e", "f")],
    );
    const outcome = inferCollinear(d, "s1", "s2");
    expect(outcome.inferred.map((i) => i.constraint)).toEqual([{ type: "collinear", seg1: "s1", seg2: "s2" }]);
    expect(outcome.inferred[0]!.evidence.measured).toBe(0);
    // The basis must name BOTH endpoints, so the evidence shows the two-part test.
    expect(outcome.inferred[0]!.evidence.basis).toContain("worst of");
    expect(outcome.inferred[0]!.evidence.entities).toEqual(expect.arrayContaining(["s1", "s2", "e", "f"]));
  });

  it("declines when only the NEAR endpoint is on the line", () => {
    // b is on the line; c is 8 mm above it. Testing one endpoint would accept this.
    const d = doc(
      [["a", 0, 0], ["b", 10, 0], ["e", 10, 0], ["f", 20, 8]],
      [line("s1", "a", "b"), line("s2", "e", "f")],
    );
    const outcome = inferCollinear(d, "s1", "s2");
    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined[0]!.reason).toContain("worst endpoint");
    expect(outcome.declined[0]!.reason).toContain("8.000");
  });

  it("reports the WORST endpoint, not the average", () => {
    // b is 0 mm off, c is 4 mm off. An average would read 2 mm; the evidence must
    // name 4 mm, because that is the actual failure.
    const d = doc(
      [["a", 0, 0], ["b", 10, 0], ["e", 10, 0], ["f", 20, 4]],
      [line("s1", "a", "b"), line("s2", "e", "f")],
    );
    const outcome = inferCollinear(d, "s1", "s2");
    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined[0]!.reason).toContain("4.000e+0");
  });

  it("works with a VERTICAL reference segment", () => {
    const d = doc(
      [["a", 40, 0], ["b", 40, 10], ["e", 40, 60], ["f", 40, 90]],
      [line("s1", "a", "b"), line("s2", "e", "f")],
    );
    expect(inferCollinear(d, "s1", "s2").inferred).toHaveLength(1);
  });

  it("declines collinearity with a circle — only line segments have a direction", () => {
    const d = doc([["a", 0, 0], ["b", 10, 0], ["c", 5, 5]], [
      line("s1", "a", "b"),
      { id: "circ", type: "circle", center: "c", radius: 5 },
    ]);
    expect(inferCollinear(d, "s1", "circ").inferred).toEqual([]);
    expect(inferCollinear(d, "circ", "s1").inferred).toEqual([]);
    expect(inferCollinear(d, "s1", "circ").declined[0]!.reason).toContain("is a circle");
  });

  it("declines when the reference segment has zero length", () => {
    const d = doc(
      [["a", 5, 5], ["b", 5, 5], ["e", 0, 0], ["f", 10, 0]],
      [line("s1", "a", "b"), line("s2", "e", "f")],
    );
    const outcome = inferCollinear(d, "s1", "s2");
    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined[0]!.reason).toContain("zero length");
  });
});

describe("SKETCH-042 — parallel inference", () => {
  it("infers parallel for two measurably parallel oblique segments", () => {
    const d = doc(
      [["a", 0, 0], ["b", 50, 25], ["e", 0, 60], ["f", 50, 85]],
      [line("s1", "a", "b"), line("s2", "e", "f")],
    );
    const outcome = inferParallel(d, "s1", "s2");
    expect(outcome.inferred.map((i) => i.constraint)).toEqual([{ type: "parallel", seg1: "s1", seg2: "s2" }]);
    expect(outcome.inferred[0]!.evidence.measured).toBeCloseTo(0, 6);
    expect(outcome.inferred[0]!.evidence.unit).toBe("deg");
  });

  it("treats an ANTI-parallel pair as parallel — 180° deviation is 0° acute", () => {
    const d = doc(
      [["a", 0, 0], ["b", 50, 25], ["e", 50, 85], ["f", 0, 60]],
      [line("s1", "a", "b"), line("s2", "e", "f")],
    );
    expect(inferParallel(d, "s1", "s2").inferred).toHaveLength(1);
  });

  it("declines when either segment is ALREADY axis-aligned, because parallel would restate it", () => {
    // s1 is horizontal. "s2 parallel s1" and "s2 horizontal" are the same claim, and
    // the second is what a reader — and a later edit — expects to see.
    const d = doc(
      [["a", 0, 0], ["b", 50, 0], ["e", 0, 60], ["f", 50, 60]],
      [line("s1", "a", "b"), line("s2", "e", "f")],
    );
    const outcome = inferParallel(d, "s1", "s2");
    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined[0]!.reason).toContain("axis-aligned");
    // …and the recommendation must actually be available: infer orientation on
    // the OTHER segment instead.
    expect(inferOrientation(d, "s2").inferred.map((i) => i.constraint)).toEqual([
      { type: "horizontal", segmentId: "s2" },
    ]);
  });

  it("declines when the two segments are also COLLINEAR — collinearity is the stronger claim", () => {
    const d = doc(
      [["a", 0, 0], ["b", 10, 10], ["e", 30, 30], ["f", 60, 60]],
      [line("s1", "a", "b"), line("s2", "e", "f")],
    );
    const outcome = inferParallel(d, "s1", "s2");
    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined[0]!.reason).toContain("collinear");
    expect(inferCollinear(d, "s1", "s2").inferred).toHaveLength(1);
  });

  it("declines a visibly divergent pair and states the angle in the reason", () => {
    const d = doc(
      [["a", 0, 0], ["b", 50, 0], ["e", 0, 60], ["f", 50, 80]],
      [line("s1", "a", "b"), line("s2", "e", "f")],
    );
    // s1 is axis-aligned, so the axis-aligned decline fires first. Use two
    // oblique segments to actually exercise the angular test.
    const oblique = doc(
      [["a", 0, 0], ["b", 50, 10], ["e", 0, 60], ["f", 50, 100]],
      [line("s1", "a", "b"), line("s2", "e", "f")],
    );
    expect(inferParallel(d, "s1", "s2").inferred).toEqual([]);
    const outcome = inferParallel(oblique, "s1", "s2");
    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined[0]!.reason).toContain("° deviation");
  });
});

describe("SKETCH-042 — concentric inference", () => {
  it("infers concentric for two circles sharing a centre", () => {
    const d = doc([["c1", 25, 25], ["c2", 25, 25]], [
      { id: "big", type: "circle", center: "c1", radius: 20 },
      { id: "small", type: "circle", center: "c2", radius: 8 },
    ]);
    const outcome = inferConcentric(d, "big", "small");
    expect(outcome.inferred.map((i) => i.constraint)).toEqual([
      { type: "concentric", seg1: "big", seg2: "small" },
    ]);
    expect(outcome.inferred[0]!.evidence.measured).toBe(0);
    expect(outcome.inferred[0]!.evidence.basis).toContain("centre distance");
  });

  it("infers concentric across a circle and an ARC — the mixed pairing the kernel supports", () => {
    const d = doc(
      [["c1", 10, 10], ["c2", 10, 10], ["s", 20, 10], ["e", 10, 20]],
      [
        { id: "circ", type: "circle", center: "c1", radius: 10 },
        { id: "arc", type: "arc", center: "c2", start: "s", end: "e", clockwise: false },
      ],
    );
    const outcome = inferConcentric(d, "circ", "arc");
    expect(outcome.inferred).toHaveLength(1);
    expect(outcome.inferred[0]!.evidence.basis).toContain("a circle");
    expect(outcome.inferred[0]!.evidence.basis).toContain("a arc");
  });

  it("measures CENTRES ONLY — a large radius difference must not block concentricity", () => {
    // Concentricity is a statement about position. A radius difference is a
    // separate, separately reportable matter, and folding it in here would make
    // this rule silently depend on a `radius` dimension it does not own.
    const d = doc([["c1", 5, 5], ["c2", 5, 5]], [
      { id: "big", type: "circle", center: "c1", radius: 100 },
      { id: "small", type: "circle", center: "c2", radius: 1 },
    ]);
    expect(inferConcentric(d, "big", "small").inferred).toHaveLength(1);
  });

  it("declines when the centres are measurably apart", () => {
    const d = doc([["c1", 0, 0], ["c2", 3, 4]], [
      { id: "big", type: "circle", center: "c1", radius: 20 },
      { id: "small", type: "circle", center: "c2", radius: 8 },
    ]);
    const outcome = inferConcentric(d, "big", "small");
    expect(outcome.inferred).toEqual([]);
    // 3-4-5 triangle: the reported number must be the real 5 mm, not a component.
    expect(outcome.declined[0]!.reason).toContain("5.000e+0");
  });

  it("declines concentricity with a LINE — a line has no centre", () => {
    const d = doc([["c", 0, 0], ["a", 10, 0], ["b", 20, 0]], [
      { id: "circ", type: "circle", center: "c", radius: 5 },
      line("seg", "a", "b"),
    ]);
    expect(inferConcentric(d, "circ", "seg").inferred).toEqual([]);
    expect(inferConcentric(d, "seg", "circ").inferred).toEqual([]);
    expect(inferConcentric(d, "circ", "seg").declined[0]!.reason).toContain("is a line");
  });

  it("declines a SPLINE and names SKETCH-009, rather than measuring a centre it cannot have", () => {
    const d = doc(
      [["c", 0, 0], ["a", 5, 5], ["b", 10, 0]],
      [
        { id: "circ", type: "circle", center: "c", radius: 5 },
        { id: "sp", type: "spline", controlPoints: ["a", "b"] },
      ],
    );
    const outcome = inferConcentric(d, "circ", "sp");
    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined[0]!.reason).toContain("spline");
    expect(outcome.declined[0]!.reason).toContain("SKETCH-009");
  });

  it("declines an entity being concentric with itself", () => {
    const d = doc([["c", 0, 0]], [{ id: "circ", type: "circle", center: "c", radius: 5 }]);
    const outcome = inferConcentric(d, "circ", "circ");
    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined[0]!.reason).toContain("itself");
  });
});

describe("SKETCH-042 — midpoint inference", () => {
  it("infers a midpoint from the measured distance to the segment's midpoint", () => {
    const d = doc([["a", 0, 0], ["b", 40, 20], ["m", 20, 10]], [line("s", "a", "b")]);
    const outcome = inferMidpoint(d, "m", "s");
    expect(outcome.inferred.map((i) => i.constraint)).toEqual([
      { type: "midpoint", pointId: "m", segmentId: "s" },
    ]);
    expect(outcome.inferred[0]!.evidence.measured).toBe(0);
    expect(outcome.inferred[0]!.evidence.basis).toContain("(a + b) / 2");
  });

  it("is INVARIANT to the segment's endpoint order", () => {
    const forward = doc([["a", 0, 0], ["b", 40, 20], ["m", 20, 10]], [line("s", "a", "b")]);
    const reversed = doc([["a", 0, 0], ["b", 40, 20], ["m", 20, 10]], [line("s", "b", "a")]);
    expect(inferMidpoint(forward, "m", "s").inferred[0]!.evidence.measured).toBe(
      inferMidpoint(reversed, "m", "s").inferred[0]!.evidence.measured,
    );
    expect(inferMidpoint(reversed, "m", "s").inferred).toHaveLength(1);
  });

  it("declines a point merely ON the segment but away from its midpoint", () => {
    // The classic false positive: a point lying on the line is not a midpoint.
    const d = doc([["a", 0, 0], ["b", 40, 0], ["p", 5, 0]], [line("s", "a", "b")]);
    const outcome = inferMidpoint(d, "p", "s");
    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined[0]!.reason).toContain("1.500e+1");
  });

  it("declines a midpoint of a non-line segment", () => {
    const d = doc(
      [["a", 0, 0], ["b", 10, 0], ["m", 5, 0]],
      [{ id: "arc", type: "arc", center: "a", start: "b", end: "m", clockwise: true }],
    );
    const outcome = inferMidpoint(d, "m", "arc");
    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined[0]!.reason).toContain("only for a line segment");
  });
});

describe("SKETCH-042 — symmetric inference", () => {
  // Axis: y = x, from (0,0) to (100,100).
  const axis = line("axis", "o", "far");
  const diagonal = (extra: Array<[string, number, number]>) =>
    doc([["o", 0, 0], ["far", 100, 100], ...extra], [axis], []);

  it("infers symmetry about a DIAGONAL axis for a genuine reflected pair", () => {
    const d = diagonal([
      ["p", 50, 20],
      ["q", 20, 50],
    ]);
    const outcome = inferSymmetric(d, "p", "q", "axis");
    expect(outcome.inferred.map((i) => i.constraint)).toEqual([
      { type: "symmetric", p1: "p", p2: "q", axisSegmentId: "axis" },
    ]);
    expect(outcome.inferred[0]!.evidence.measured).toBeCloseTo(0, 9);
    // Both halves of the test must appear in the evidence.
    expect(outcome.inferred[0]!.evidence.basis).toContain("equal and opposite");
    expect(outcome.inferred[0]!.evidence.basis).toContain("must be equal");
  });

  it("infers symmetry about an AXIS-ALIGNED axis", () => {
    const d = doc(
      [["o", 0, 20], ["far", 60, 20], ["p", 10, 5], ["q", 10, 35]],
      [line("axis", "o", "far")],
    );
    expect(inferSymmetric(d, "p", "q", "axis").inferred).toHaveLength(1);
  });

  it("declines a pair that merely CROSSES the axis — equal along-coordinate is required too", () => {
    // Both points sit ON y = x, so the across-axis test passes trivially. Only the
    // along-axis test rejects them. Testing just the offsets would call this
    // symmetric, which is the specific mistake this case exists to prevent.
    const d = diagonal([
      ["p", 10, 10],
      ["q", 90, 90],
    ]);
    const outcome = inferSymmetric(d, "p", "q", "axis");
    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined[0]!.reason).toContain("along the axis");
  });

  it("declines a pair whose offsets are not equal and opposite, and names the across deviation", () => {
    // Equal along-coordinates (x + y = 70 for both) but unequal offsets, so the
    // ACROSS part is the sole reason for refusal — which is what proves that part
    // of the test is load-bearing.
    const d = diagonal([
      ["p", 10, 60],
      ["q", 30, 40],
    ]);
    const outcome = inferSymmetric(d, "p", "q", "axis");
    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined[0]!.reason).toContain("not equal and opposite");
    // …and the along part genuinely passed, so the message is not just noise.
    expect(outcome.declined[0]!.reason).not.toContain("along the axis");
  });

  it("declines a point as a reflection of ITSELF", () => {
    const d = diagonal([["p", 50, 50]]);
    const outcome = inferSymmetric(d, "p", "p", "axis");
    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined[0]!.reason).toContain("reflection of itself");
  });

  it("declines a zero-length axis and points at the MIRROR capability that is not built", () => {
    // A point-about-a-POINT centre of symmetry is a different constraint entirely,
    // and SKETCH-018 Mirror is D1.4. Saying so is more useful than "invalid".
    const d = doc(
      [["a", 5, 5], ["b", 5, 5], ["p", 0, 0], ["q", 10, 10]],
      [line("axis", "a", "b")],
    );
    expect(inferSymmetric(d, "p", "q", "axis").declined[0]!.reason).toContain("zero length");

    const circ = doc([["c", 0, 0], ["p", 5, 5], ["q", -5, -5]], [
      { id: "circ", type: "circle", center: "c", radius: 5 },
    ]);
    const outcome = inferSymmetric(circ, "p", "q", "circ");
    expect(outcome.inferred).toEqual([]);
    expect(outcome.declined[0]!.reason).toContain("SKETCH-018");
  });

  it("suppresses a reversed point pair but NOT a different axis", () => {
    // Two properties of the duplicate check, in one case, because they pull in
    // opposite directions and a single assertion could not tell them apart:
    //   the point PAIR is unordered — reflecting A to B equals reflecting B to A;
    //   the AXIS is ordered — symmetry about a different line is a different
    //   constraint, so it must not be suppressed as a repeat of the first.
    const d = doc(
      [
        ["o1", 0, 20], ["f1", 60, 20],
        ["o2", 30, 0], ["f2", 30, 60],
        ["p", 10, 5], ["q", 10, 35],
      ],
      [line("axis1", "o1", "f1"), line("axis2", "o2", "f2")],
      [{ type: "symmetric", p1: "p", p2: "q", axisSegmentId: "axis1" }],
    );

    const reversed = inferSymmetric(d, "q", "p", "axis1");
    expect(reversed.inferred).toEqual([]);
    expect(reversed.declined[0]!.reason).toContain("already constrains");

    // About the vertical axis the SAME two points are not symmetric at all — both
    // sit 20 mm to one side of x = 30 — so it must be declined on GEOMETRY, with a
    // reason that is explicitly not "already constrains". That is what proves the
    // axis participates in the constraint's identity.
    const otherAxis = inferSymmetric(d, "p", "q", "axis2");
    expect(otherAxis.inferred).toEqual([]);
    expect(otherAxis.declined[0]!.reason).toContain("not equal and opposite");
    expect(otherAxis.declined[0]!.reason).not.toContain("already constrains");
  });
});

describe("SKETCH-042 — scope dispatch and document-wide inference", () => {
  it("dispatches every scope kind to its rule", () => {
    const d = doc(
      [
        ["a", 0, 0], ["b", 50, 0], ["c", 0, 40],
        ["m", 25, 0], ["p", 10, 10], ["q", 10, -10],
      ],
      [line("h", "a", "b"), line("v", "a", "c")],
    );
    expect(inferConstraints(d, { kind: "orientation", segmentId: "h" }).inferred).toHaveLength(1);
    expect(inferConstraints(d, { kind: "collinear", seg1: "h", seg2: "h" }).inferred).toHaveLength(1);
    expect(inferConstraints(d, { kind: "midpoint", pointId: "m", segmentId: "h" }).inferred).toHaveLength(1);
    // p and q straddle y = 0 at the same x, so they are reflections about h.
    expect(
      inferConstraints(d, { kind: "symmetric", p1: "p", p2: "q", axisSegmentId: "h" }).inferred,
    ).toHaveLength(1);
    // h is horizontal and v is vertical: parallel must decline, and an
    // axis-aligned pair must never reach the concentric rule as if it were round.
    expect(inferConstraints(d, { kind: "parallel", seg1: "h", seg2: "v" }).inferred).toHaveLength(0);
    expect(
      inferConstraints(d, { kind: "concentric", seg1: "h", seg2: "v" }).inferred,
    ).toHaveLength(0);
  });

  it("infers exactly the four orientations plus two dimensions for a real rectangle", () => {
    const { inference } = addCornerRectangleWithEvidence(doc([], []), 0, 0, 50, 30);

    const orientations = inference.inferred.filter(
      (i) => i.evidence.constraintType === "horizontal" || i.evidence.constraintType === "vertical",
    );
    expect(orientations).toHaveLength(4);
    expect(orientations.filter((i) => i.evidence.constraintType === "horizontal")).toHaveLength(2);
    expect(orientations.filter((i) => i.evidence.constraintType === "vertical")).toHaveLength(2);

    const dimensions = inference.inferred.filter((i) => i.evidence.constraintType === "distance");
    expect(dimensions).toHaveLength(2);
    expect(dimensions.map((d) => d.evidence.measured).sort((a, b) => a - b)).toEqual([30, 50]);

    // EVERY proposal carries a measurement within tolerance. A proposal with no
    // evidence would be an assertion, and inference must never assert.
    for (const item of inference.inferred) {
      expect(item.evidence.basis.length).toBeGreaterThan(0);
      expect(item.evidence.entities.length).toBeGreaterThan(0);
      if (item.evidence.constraintType !== "distance") {
        expect(item.evidence.measured).toBeLessThanOrEqual(item.evidence.tolerance);
      }
    }
  });

  it("does not emit spurious midpoints or symmetries for a plain rectangle", () => {
    const { inference } = addCornerRectangleWithEvidence(doc([], []), 0, 0, 50, 30);
    const types = inference.inferred.map((i) => i.evidence.constraintType);
    expect(types.filter((t) => t === "midpoint")).toHaveLength(0);
    expect(types.filter((t) => t === "symmetric")).toHaveLength(0);
  });

  it("infers nothing from a quadrilateral whose edges are ALL irregular", () => {
    // The decisive regression test for SKETCH-042. A hard-coded implementation
    // would still emit four horizontal/vertical constraints here.
    //
    // Every edge is skewed, and no two are parallel — an earlier version of this
    // case used a parallelogram, where `parallel` between opposite sides is
    // CORRECT and the test failed for the wrong reason. No edge is axis-aligned,
    // so the orientation rule must decline all four.
    const d = doc(
      [
        ["a", 0, 0], ["b", 50, 7], ["c", 44, 39], ["e", -5, 28],
      ],
      [line("s1", "a", "b"), line("s2", "b", "c"), line("s3", "c", "e"), line("s4", "e", "a")],
    );
    const outcome = inferDocument(d);
    expect(outcome.inferred).toEqual([]);
    expect(outcome.doc.constraints).toEqual([]);

    // And specifically: no orientation was claimed for any of the four edges.
    const orientations = outcome.declined.filter(
      (x) => x.constraintType === "horizontal" || x.constraintType === "vertical",
    );
    expect(orientations).toHaveLength(8);
    for (const seg of ["s1", "s2", "s3", "s4"]) {
      expect(
        orientations.filter((o) => o.entities.includes(seg)).length,
        `${seg} must have declined both orientations`,
      ).toBe(2);
    }
  });

  it("declines splines explicitly in a document-wide pass", () => {
    const d = doc(
      [["a", 0, 0], ["b", 10, 0], ["c", 20, 0]],
      [{ id: "sp", type: "spline", controlPoints: ["a", "b", "c"] }],
    );
    const outcome = inferDocument(d);
    expect(outcome.inferred).toEqual([]);
    // Two distinct declines mention the spline: orientation ("a spline has no
    // direction") and the document-wide exclusion that names SKETCH-009. Assert
    // on the one that carries the capability reference.
    expect(outcome.declined.some((x) => x.reason.includes("SKETCH-009"))).toBe(true);
  });

  it("returns the document UNCHANGED when nothing is inferred", () => {
    const d = doc([["a", 0, 0], ["b", 50, 7]], [line("s", "a", "b")]);
    expect(inferDocument(d).doc).toBe(d);
  });
});

describe("SKETCH-042 — measurement helpers", () => {
  it("measures a line's length in document units", () => {
    const d = doc([["a", 0, 0], ["b", 30, 40]], [line("s", "a", "b")]);
    const measured = measureLengthMm(d, "s");
    expect(measured!.valueMm).toBe(50);
    expect(measured!.evidence.basis).toContain("|b − a|");
  });

  it("returns undefined rather than a guess for a non-line or a missing endpoint", () => {
    const circ = doc([["c", 0, 0]], [{ id: "circ", type: "circle", center: "c", radius: 5 }]);
    expect(measureLengthMm(circ, "circ")).toBeUndefined();

    const orphan = doc([["a", 0, 0]], [line("s", "a", "missing")]);
    expect(measureLengthMm(orphan, "s")).toBeUndefined();

    expect(measureLengthMm(doc([], []), "nope")).toBeUndefined();
  });

  it("exposes named, documented thresholds rather than burying literals in the rules", () => {
    expect(DEFAULT_INFERENCE_TOLERANCE_MM).toBe(1e-3);
    expect(INFERENCE_DEGENERATE_EPS).toBe(1e-12);
    // Matches the kernel's DIMENSION_VALUE_EPS, so the frontend and the solver
    // agree on when two dimension values are "the same dimension".
    expect(DIMENSION_DUPLICATE_EPS).toBe(1e-9);
  });
});
