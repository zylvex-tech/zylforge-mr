/**
 * Sketch constraint inference — Wave D1.2 / SKETCH-042.
 *
 * Decides which constraints the ACTUAL geometry of a document already implies,
 * from measurement rather than from a flag.
 *
 * WHY THIS IS A SEPARATE MODULE
 *
 * The distinction this file exists to enforce: a rectangle is not "complete"
 * because a boolean says so, it is complete because its four edges MEASURE
 * horizontal and vertical and its two spanning edges MEASURE 50 mm and 30 mm.
 * Every decision below therefore reports three things — the measured quantity,
 * the tolerance it was compared against, and a statement of what was compared to
 * what — so a caller (or a test, or a user) can disagree with a decision on the
 * evidence instead of having to trust it.
 *
 * NOTHING HERE MUTATES GEOMETRY. An inferred constraint is a proposal; making it
 * true is the solver's job, over IPC, in the kernel. This module computes
 * no DOF and reaches no verdict about whole-sketch health — those are D1.3
 * (SKETCH-039/040) and are deliberately absent rather than approximated.
 *
 * Every rule is built ONLY on constraints the kernel actually implements
 * (lines, circles, arcs). Nothing infers anything about a spline: SKETCH-009
 * (Spline) is unbuilt, so a spline-dependent inference would be a claim the
 * kernel cannot honour. Splines are declined with that reason attached.
 */

import type {
  SketchConstraint,
  SketchDocument,
  SketchPoint,
  SketchSegment,
} from "../components/engineering/SketchCanvas";

// ---- Tolerance ------------------------------------------------------------

/**
 * Default geometric tolerance for inference, in the document's own unit (mm for
 * canvas-authored documents).
 *
 * 1 micron is a conventional CAD geometric tolerance: tight enough that a
 * genuinely non-horizontal edge is not silently straightened, loose enough to
 * absorb floating-point noise from a grid-snap or a mouse position. It is a
 * NAMED, OVERRIDABLE constant rather than a literal buried in each rule, because
 * a tolerance you cannot see is a tolerance you cannot argue with.
 */
export const DEFAULT_INFERENCE_TOLERANCE_MM = 1e-3;

/**
 * Below this the segment has no measurable direction, so "is it horizontal?"
 * has no answer. Mirrors the D1.1 arc degeneracy threshold so "degenerate" means
 * one thing across the sketch stack rather than one thing per module.
 */
export const INFERENCE_DEGENERATE_EPS = 1e-12;

/** Absolute tolerance on every measurement. No relative component: sketch
 *  coordinates are small millimetre values, so a relative term would only add a
 *  second, undocumented source of scale-dependent behaviour. */
export type InferenceTolerance = number;

// ---- Evidence -------------------------------------------------------------

/**
 * Stable variant name for an inferred constraint. Deliberately the CANVAS
 * variant name, which is also the kernel variant name for all of these, so the
 * evidence, the document and the solver request all speak the same word.
 */
export type InferredConstraintType =
  | "horizontal"
  | "vertical"
  | "collinear"
  | "parallel"
  | "concentric"
  | "midpoint"
  | "symmetric"
  | "distance";

/**
 * The complete justification for one inferred constraint. A proposal with no
 * evidence is not an inference, it is an assertion — so this is not optional.
 */
export type InferenceEvidence = {
  /** Which constraint is being proposed. */
  constraintType: InferredConstraintType;
  /**
   * The quantity actually measured, in the document's unit. For `parallel` this
   * is the angle between the two edges in DEGREES, so the evidence says how far
   * from parallel it is; for everything else it is a length deviation in mm.
   */
  measured: number;
  /** The tolerance `measured` was compared against. */
  tolerance: number;
  /** The unit `measured` is expressed in. */
  unit: "mm" | "deg";
  /** A statement of WHAT was measured AGAINST WHAT, naming the entities by id. */
  basis: string;
  /** Entities the measurement used, so the evidence is traceable. */
  entities: string[];
};

export type InferredConstraint = {
  constraint: SketchConstraint;
  evidence: InferenceEvidence;
};

/**
 * A candidate that was considered and NOT proposed, with the reason.
 *
 * Declines are as important as proposals: a rule that silently skips a case is
 * indistinguishable from a rule that does not exist, so every skip is recorded.
 */
export type DeclinedInference = {
  constraintType: InferredConstraintType | "dimension";
  reason: string;
  /** Entities that were considered. */
  entities: string[];
};

export type InferenceOutcome = {
  /** Constraints the geometry supports, each with its evidence. */
  inferred: InferredConstraint[];
  /** Candidates deliberately not proposed, each with a reason. */
  declined: DeclinedInference[];
  /** The tolerance every measurement in this outcome was judged against. */
  tolerance: InferenceTolerance;
};

// ---- Geometry primitives --------------------------------------------------

type Vec = { x: number; y: number };

function resolve(doc: SketchDocument, id: string): SketchPoint | undefined {
  return doc.points.find((p) => p.id === id);
}

function segmentById(doc: SketchDocument, id: string): SketchSegment | undefined {
  return doc.segments.find((s) => s.id === id);
}

/** A round entity the kernel can resolve a centre for: circle or arc. */
function isRound(seg: SketchSegment): seg is Extract<SketchSegment, { type: "circle" | "arc" }> {
  return seg.type === "circle" || seg.type === "arc";
}

function isLine(seg: SketchSegment): seg is Extract<SketchSegment, { type: "line" }> {
  return seg.type === "line";
}

/** The centre point of a round entity, or undefined if it is not resolvable. */
function centreOf(doc: SketchDocument, seg: SketchSegment): SketchPoint | undefined {
  if (!isRound(seg)) return undefined;
  return resolve(doc, seg.center);
}

/** A line's two endpoints, or undefined if either is missing. */
function endpointsOf(
  doc: SketchDocument,
  seg: SketchSegment,
): { a: SketchPoint; b: SketchPoint } | undefined {
  if (!isLine(seg)) return undefined;
  const a = resolve(doc, seg.p1);
  const b = resolve(doc, seg.p2);
  if (!a || !b) return undefined;
  return { a, b };
}

/**
 * SIGNED perpendicular distance from `p` to the INFINITE line through `a` and
 * `b`.
 *
 * Signed, not absolute, and the sign is what makes the collinearity test
 * well-behaved: an `abs()` would put a kink exactly at zero distance, where a
 * later numeric refinement of the sketch would have least gradient to work with.
 * The magnitude is the same either way for the tolerance comparison.
 */
function signedDistanceToInfiniteLine(p: SketchPoint, a: SketchPoint, b: SketchPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len <= INFERENCE_DEGENERATE_EPS) return Number.NaN;
  // 2D cross product (b-a) x (p-a), divided by |b-a|.
  return (dx * (p.y - a.y) - dy * (p.x - a.x)) / len;
}

/** Distance from `p` to the projection of `p` onto the infinite line a-b, i.e. how far along the axis `p` sits. */
function coordinateAlongLine(p: SketchPoint, a: SketchPoint, b: SketchPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len <= INFERENCE_DEGENERATE_EPS) return Number.NaN;
  return ((p.x - a.x) * dx + (p.y - a.y) * dy) / len;
}

/** Angle between two edges in degrees, in [0, 180]. */
function angleBetweenDeg(u: Vec, v: Vec): number {
  const lu = Math.hypot(u.x, u.y);
  const lv = Math.hypot(v.x, v.y);
  if (lu <= INFERENCE_DEGENERATE_EPS || lv <= INFERENCE_DEGENERATE_EPS) return Number.NaN;
  const dot = (u.x * v.x + u.y * v.y) / (lu * lv);
  // Guard against a dot marginally outside [-1, 1] from rounding, which would
  // make acos return NaN for a perfectly ordinary pair of edges.
  const clamped = Math.min(1, Math.max(-1, dot));
  return (Math.acos(clamped) * 180) / Math.PI;
}

function edgeVector(seg: SketchSegment, doc: SketchDocument): Vec | undefined {
  const ends = endpointsOf(doc, seg);
  if (!ends) return undefined;
  return { x: ends.b.x - ends.a.x, y: ends.b.y - ends.a.y };
}

// ---- Existing-constraint awareness ----------------------------------------

/**
 * Does the document already constrain this relationship?
 *
 * Inference must not re-propose what is already there: doing so would
 * manufacture `Duplicate` findings at the conflict probe and, more importantly,
 * would pad the document with constraints that add nothing. Every skip is
 * declared so the count of "already constrained" is visible rather than implied.
 */
function alreadyConstrained(doc: SketchDocument, proposed: SketchConstraint): boolean {
  return doc.constraints.some((c) => sameConstraintShape(c, proposed));
}

/**
 * Two dimension values closer than this are the SAME dimension.
 *
 * Mirrors the kernel's `DIMENSION_VALUE_EPS` on purpose. If the frontend treated
 * two radii 5e-10 apart as different while the kernel treats them as a duplicate,
 * inference would happily propose a constraint that the kernel immediately
 * reports as redundant — the frontend would be manufacturing the very warning it
 * is meant to avoid.
 */
export const DIMENSION_DUPLICATE_EPS = 1e-9;

/** Structural equality on the canvas constraint shape — the same discipline the kernel applies to `SketchConstraint`. */
function sameConstraintShape(a: SketchConstraint, b: SketchConstraint): boolean {
  if (a.type !== b.type) return false;
  switch (a.type) {
    case "horizontal":
    case "vertical":
      return a.segmentId === (b as typeof a).segmentId;
    case "distance":
      return (
        a.p1 === (b as typeof a).p1 &&
        a.p2 === (b as typeof a).p2 &&
        Math.abs(a.distanceMm - (b as typeof a).distanceMm) <= DIMENSION_DUPLICATE_EPS
      );
    case "radius":
      return (
        a.segmentId === (b as typeof a).segmentId &&
        Math.abs(a.radiusMm - (b as typeof a).radiusMm) <= DIMENSION_DUPLICATE_EPS
      );
    case "diameter":
      return (
        a.segmentId === (b as typeof a).segmentId &&
        Math.abs(a.diameterMm - (b as typeof a).diameterMm) <= DIMENSION_DUPLICATE_EPS
      );
    case "coincident":
      // Point pairs are unordered for coincidence AND for symmetry: reflecting
      // A about a line to get B is the same statement as reflecting B to get A.
      // Comparing them in stored order would let inference propose a constraint
      // the document already holds, purely because the user listed the two points
      // the other way round.
      return (
        (a.p1 === (b as typeof a).p1 && a.p2 === (b as typeof a).p2) ||
        (a.p1 === (b as typeof a).p2 && a.p2 === (b as typeof a).p1)
      );
    case "symmetric":
      // The axis is part of the identity — symmetry about a different line is a
      // different constraint, and leaving it out would let inference re-propose a
      // symmetry that already exists about another axis. The point pair is
      // unordered, as above.
      return (
        a.axisSegmentId === (b as typeof a).axisSegmentId &&
        ((a.p1 === (b as typeof a).p1 && a.p2 === (b as typeof a).p2) ||
          (a.p1 === (b as typeof a).p2 && a.p2 === (b as typeof a).p1))
      );
    case "tangent":
    case "parallel":
    case "perpendicular":
    case "angle":
    case "concentric":
    case "collinear":
    case "equal_length":
      return a.seg1 === (b as typeof a).seg1 && a.seg2 === (b as typeof a).seg2;
    case "fix_point":
      return a.pointId === (b as typeof a).pointId;
    case "midpoint":
      return a.pointId === (b as typeof a).pointId && a.segmentId === (b as typeof a).segmentId;
    case "pattern_offset": {
      // Kernel-created pattern linkage is never INFERRED, so duplicate
      // suppression is moot for it — but the identity comparison must still be
      // exact rather than an accidental always-false: both endpoints plus the
      // transform constants define the link.
      const a2 = a as typeof a;
      const b2 = b as typeof a;
      return (
        ((a2.p1 === b2.p1 && a2.p2 === b2.p2) || (a2.p1 === b2.p2 && a2.p2 === b2.p1)) &&
        a2.dx === b2.dx &&
        a2.dy === b2.dy
      );
    }
    case "pattern_rotation": {
      const a2 = a as typeof a;
      const b2 = b as typeof a;
      return (
        ((a2.p1 === b2.p1 && a2.p2 === b2.p2) || (a2.p1 === b2.p2 && a2.p2 === b2.p1)) &&
        a2.cx === b2.cx &&
        a2.cy === b2.cy &&
        a2.angleRad === b2.angleRad
      );
    }
    default: {
      // Compile-time exhaustiveness: adding a canvas constraint variant without
      // teaching this function about it becomes a type error, not a silent
      // always-false that would quietly break duplicate suppression.
      const never: never = a;
      void never;
      return false;
    }
  }
}

// ---- The rules ------------------------------------------------------------

/**
 * Which orientation, if any, one line measurably has.
 *
 * Proposes horizontal OR vertical, never both: a segment cannot meaningfully be
 * both, and a zero-length segment has no direction to measure at all, so it is
 * declined rather than assigned an arbitrary orientation.
 */
export function inferOrientation(
  doc: SketchDocument,
  segmentId: string,
  tolerance: InferenceTolerance = DEFAULT_INFERENCE_TOLERANCE_MM,
): InferenceOutcome {
  const seg = segmentById(doc, segmentId);
  if (!seg) {
    return { inferred: [], declined: [{ constraintType: "horizontal", reason: `no segment ${segmentId}`, entities: [segmentId] }], tolerance };
  }
  if (!isLine(seg)) {
    return {
      inferred: [],
      declined: [
        {
          constraintType: "horizontal",
          reason: `segment ${segmentId} is a ${seg.type}, which has no direction; horizontal/vertical apply to line segments only`,
          entities: [segmentId],
        },
      ],
      tolerance,
    };
  }
  const ends = endpointsOf(doc, seg);
  if (!ends) {
    return {
      inferred: [],
      declined: [{ constraintType: "horizontal", reason: `segment ${segmentId} references a point that is not in the document`, entities: [segmentId] }],
      tolerance,
    };
  }
  const { a, b } = ends;
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length <= INFERENCE_DEGENERATE_EPS) {
    return {
      inferred: [],
      declined: [
        {
          constraintType: "horizontal",
          reason: `segment ${segmentId} has zero length, so it has no direction to measure`,
          entities: [segmentId],
        },
      ],
      tolerance,
    };
  }

  const dy = Math.abs(b.y - a.y);
  const dx = Math.abs(b.x - a.x);
  const candidates: Array<{ type: InferredConstraintType; measured: number }> = [
    { type: "horizontal", measured: dy },
    { type: "vertical", measured: dx },
  ];

  const inferred: InferredConstraint[] = [];
  const declined: DeclinedInference[] = [];
  for (const cand of candidates) {
    if (cand.measured > tolerance) {
      declined.push({
        constraintType: cand.type,
        reason: `measured ${cand.measured.toExponential(3)} mm exceeds the ${tolerance} mm tolerance`,
        entities: [segmentId],
      });
      continue;
    }
    const constraint: SketchConstraint =
      cand.type === "horizontal"
        ? { type: "horizontal", segmentId }
        : { type: "vertical", segmentId };
    if (alreadyConstrained(doc, constraint)) {
      declined.push({
        constraintType: cand.type,
        reason: `the document already constrains ${segmentId} ${cand.type}`,
        entities: [segmentId],
      });
      continue;
    }
    inferred.push({
      constraint,
      evidence: {
        constraintType: cand.type,
        measured: cand.measured,
        tolerance,
        unit: "mm",
        basis:
          cand.type === "horizontal"
            ? `|y(${b.id}) − y(${a.id})| across segment ${segmentId}`
            : `|x(${b.id}) − x(${a.id})| across segment ${segmentId}`,
        entities: [segmentId, a.id, b.id],
      },
    });
  }
  return { inferred, declined, tolerance };
}

/**
 * Whether two line segments measurably lie on the same infinite line.
 *
 * Measures BOTH endpoints of the second segment against the first segment's
 * infinite line, and proposes only when BOTH are within tolerance. Testing one
 * endpoint would let a segment that departs the line at its far end pass.
 */
export function inferCollinear(
  doc: SketchDocument,
  seg1: string,
  seg2: string,
  tolerance: InferenceTolerance = DEFAULT_INFERENCE_TOLERANCE_MM,
): InferenceOutcome {
  const s1 = segmentById(doc, seg1);
  const s2 = segmentById(doc, seg2);
  const decline = (reason: string): InferenceOutcome => ({
    inferred: [],
    declined: [{ constraintType: "collinear", reason, entities: [seg1, seg2] }],
    tolerance,
  });

  if (!s1 || !s2) return decline(`no such segment: ${!s1 ? seg1 : seg2}`);
  for (const [label, seg] of [["first", s1], ["second", s2]] as const) {
    if (!isLine(seg)) {
      return decline(
        `the ${label} segment ${seg.id} is a ${seg.type}; collinearity applies to line segments only`,
      );
    }
  }
  const e1 = endpointsOf(doc, s1);
  const e2 = endpointsOf(doc, s2);
  if (!e1) return decline(`segment ${seg1} references a point that is not in the document`);
  if (!e2) return decline(`segment ${seg2} references a point that is not in the document`);

  const dStart = signedDistanceToInfiniteLine(e2.a, e1.a, e1.b);
  const dEnd = signedDistanceToInfiniteLine(e2.b, e1.a, e1.b);
  if (!Number.isFinite(dStart) || !Number.isFinite(dEnd)) {
    return decline(`segment ${seg1} has zero length, so it does not define a line`);
  }
  // The worst of the two, so the reported number is the actual worst offender.
  const measured = Math.max(Math.abs(dStart), Math.abs(dEnd));

  if (measured > tolerance) {
    return {
      inferred: [],
      declined: [
        {
          constraintType: "collinear",
          reason: `worst endpoint deviates ${measured.toExponential(3)} mm from the infinite line through ${seg1}, exceeding the ${tolerance} mm tolerance`,
          entities: [seg1, seg2, e2.a.id, e2.b.id],
        },
      ],
      tolerance,
    };
  }

  const constraint: SketchConstraint = { type: "collinear", seg1, seg2 };
  if (alreadyConstrained(doc, constraint)) {
    return {
      inferred: [],
      declined: [{ constraintType: "collinear", reason: `the document already constrains ${seg1} collinear ${seg2}`, entities: [seg1, seg2] }],
      tolerance,
    };
  }
  return {
    inferred: [
      {
        constraint,
        evidence: {
          constraintType: "collinear",
          measured,
          tolerance,
          unit: "mm",
          basis: `worst of |signed distance| from ${e2.a.id} (${Math.abs(dStart).toExponential(3)} mm) and ${e2.b.id} (${Math.abs(dEnd).toExponential(3)} mm) to the infinite line through ${seg1}`,
          entities: [seg1, seg2, e2.a.id, e2.b.id, e1.a.id, e1.b.id],
        },
      },
    ],
    declined: [],
    tolerance,
  };
}

/**
 * Whether two line segments are measurably parallel.
 *
 * DECLINED WHEN EITHER IS ALREADY HORIZONTAL OR VERTICAL, and this is the most
 * opinionated rule in the file, so the reasoning is recorded rather than left
 * implicit: if segment A is measurably horizontal, then "A parallel B" and "B
 * horizontal" are two spellings of the same statement, and the second is both
 * simpler to read and what a user re-dragging the sketch would expect to see.
 * Emitting both pads the document with a constraint that adds no independent
 * information and will later look like a redundancy. Independence is the point:
 * each inferred constraint must be able to fail on its own.
 */
export function inferParallel(
  doc: SketchDocument,
  seg1: string,
  seg2: string,
  tolerance: InferenceTolerance = DEFAULT_INFERENCE_TOLERANCE_MM,
): InferenceOutcome {
  const s1 = segmentById(doc, seg1);
  const s2 = segmentById(doc, seg2);
  const decline = (reason: string, type: InferredConstraintType = "parallel"): InferenceOutcome => ({
    inferred: [],
    declined: [{ constraintType: type, reason, entities: [seg1, seg2] }],
    tolerance,
  });

  if (!s1 || !s2) return decline(`no such segment: ${!s1 ? seg1 : seg2}`);
  for (const [label, seg] of [["first", s1], ["second", s2]] as const) {
    if (!isLine(seg)) {
      return decline(
        `the ${label} segment ${seg.id} is a ${seg.type}; parallelism applies to line segments only`,
      );
    }
  }
  for (const seg of [s1, s2]) {
    const orientation = inferOrientation(doc, seg.id, tolerance);
    const axisAligned = orientation.inferred.some(
      (i) => i.evidence.constraintType === "horizontal" || i.evidence.constraintType === "vertical",
    ) || orientation.declined.some((d) => d.constraintType === "horizontal" && d.reason.includes("already constrains"));
    if (axisAligned) {
      return decline(
        `segment ${seg.id} is already measurably axis-aligned, so "parallel to it" restates that as a weaker duplicate; infer the axis constraint on ${seg1 === seg.id ? seg2 : seg1} instead`,
      );
    }
  }

  const u = edgeVector(s1, doc);
  const v = edgeVector(s2, doc);
  if (!u || !v) return decline("a segment references a point that is not in the document");
  const angle = angleBetweenDeg(u, v);
  if (!Number.isFinite(angle)) return decline("a segment has zero length, so it has no direction to compare");

  // Collinear segments are also parallel. Collinearity is the stronger statement,
  // so proposing parallel would be proposing a weaker duplicate of it.
  const collinear = inferCollinear(doc, seg1, seg2, tolerance);
  if (collinear.inferred.length > 0) {
    return decline(
      `the two segments are also collinear (worst endpoint deviation ${collinear.inferred[0]!.evidence.measured.toExponential(3)} mm), and collinearity is the stronger statement`,
    );
  }

  // Parallel means the acute angle is 0, i.e. the measured angle is 0 or 180.
  const acute = Math.min(angle, 180 - angle);
  // The tolerance is a LENGTH, so convert it to the equivalent angular
  // deviation at the segments' length rather than inventing a second, hidden
  // angular tolerance. An angle-only test would accept two 1 mm-long edges that
  // differ by a degree, which is not "parallel" in any useful sense.
  const len1 = Math.hypot(u.x, u.y);
  const len2 = Math.hypot(v.x, v.y);
  const referenceLength = Math.min(len1, len2);
  const angleToleranceMm = tolerance;
  const measuredAsLength = acute * ((Math.PI / 180) * referenceLength);
  if (measuredAsLength > angleToleranceMm) {
    return {
      inferred: [],
      declined: [
        {
          constraintType: "parallel",
          reason: `measured ${acute.toFixed(4)}° deviation, which is ${measuredAsLength.toExponential(3)} mm of lateral drift over the shorter ${referenceLength.toFixed(3)} mm segment — exceeds the ${tolerance} mm tolerance`,
          entities: [seg1, seg2],
        },
      ],
      tolerance,
    };
  }

  const constraint: SketchConstraint = { type: "parallel", seg1, seg2 };
  if (alreadyConstrained(doc, constraint)) {
    return decline(`the document already constrains ${seg1} parallel ${seg2}`);
  }
  return {
    inferred: [
      {
        constraint,
        evidence: {
          constraintType: "parallel",
          measured: acute,
          tolerance,
          unit: "deg",
          basis: `acute angle between segments ${seg1} and ${seg2}; ${acute.toFixed(6)}° is ${measuredAsLength.toExponential(3)} mm of lateral drift over the shorter segment (${referenceLength.toFixed(3)} mm), within the ${tolerance} mm tolerance`,
          entities: [seg1, seg2],
        },
      },
    ],
    declined: [],
    tolerance,
  };
}

/**
 * Whether two round entities measurably share a centre.
 *
 * Accepts any round pairing the kernel supports — circle/circle, arc/arc,
 * circle/arc — because the kernel resolves all three through one lookup. Radius
 * is deliberately NOT part of this measurement: concentric is about position
 * alone, and a radius difference is a separate (and separately reportable)
 * matter handled by the `radius` dimension, not smuggled in here.
 */
export function inferConcentric(
  doc: SketchDocument,
  seg1: string,
  seg2: string,
  tolerance: InferenceTolerance = DEFAULT_INFERENCE_TOLERANCE_MM,
): InferenceOutcome {
  const s1 = segmentById(doc, seg1);
  const s2 = segmentById(doc, seg2);
  const decline = (reason: string): InferenceOutcome => ({
    inferred: [],
    declined: [{ constraintType: "concentric", reason, entities: [seg1, seg2] }],
    tolerance,
  });

  if (!s1 || !s2) return decline(`no such segment: ${!s1 ? seg1 : seg2}`);
  for (const [label, seg] of [["first", s1], ["second", s2]] as const) {
    if (seg.type === "spline") {
      return decline(
        `the ${label} segment ${seg.id} is a spline, which the kernel cannot represent (SKETCH-009 Spline is unbuilt), so no centre can be measured for it`,
      );
    }
    if (!isRound(seg)) {
      return decline(
        `the ${label} segment ${seg.id} is a ${seg.type}; concentricity applies to round entities (circle or arc) only`,
      );
    }
  }
  if (seg1 === seg2) return decline("a round entity cannot be concentric with itself");

  const c1 = centreOf(doc, s1);
  const c2 = centreOf(doc, s2);
  if (!c1) return decline(`the centre of ${seg1} is not in the document`);
  if (!c2) return decline(`the centre of ${seg2} is not in the document`);

  const measured = Math.hypot(c1.x - c2.x, c1.y - c2.y);
  if (!Number.isFinite(measured)) {
    return decline("a centre resolved to a non-finite coordinate, so no centre distance can be measured");
  }
  if (measured > tolerance) {
    return {
      inferred: [],
      declined: [
        {
          constraintType: "concentric",
          reason: `centres ${c1.id} and ${c2.id} are ${measured.toExponential(3)} mm apart, exceeding the ${tolerance} mm tolerance`,
          entities: [seg1, seg2, c1.id, c2.id],
        },
      ],
      tolerance,
    };
  }

  const constraint: SketchConstraint = { type: "concentric", seg1, seg2 };
  if (alreadyConstrained(doc, constraint)) {
    return decline(`the document already constrains ${seg1} concentric ${seg2}`);
  }
  return {
    inferred: [
      {
        constraint,
        evidence: {
          constraintType: "concentric",
          measured,
          tolerance,
          unit: "mm",
          basis: `centre distance between ${c1.id} (of ${seg1}, a ${s1.type}) and ${c2.id} (of ${seg2}, a ${s2.type})`,
          entities: [seg1, seg2, c1.id, c2.id],
        },
      },
    ],
    declined: [],
    tolerance,
  };
}

/**
 * Whether a point measurably sits at a line segment's midpoint.
 *
 * Measured as the distance from the point to the computed midpoint, NOT to the
 * segment: a point lying anywhere along a line that happens to be near the
 * midpoint is not a midpoint constraint, and testing the segment would accept it.
 */
export function inferMidpoint(
  doc: SketchDocument,
  pointId: string,
  segmentId: string,
  tolerance: InferenceTolerance = DEFAULT_INFERENCE_TOLERANCE_MM,
): InferenceOutcome {
  const p = resolve(doc, pointId);
  const seg = segmentById(doc, segmentId);
  const decline = (reason: string): InferenceOutcome => ({
    inferred: [],
    declined: [{ constraintType: "midpoint", reason, entities: [pointId, segmentId] }],
    tolerance,
  });

  if (!p) return decline(`no point ${pointId}`);
  if (!seg) return decline(`no segment ${segmentId}`);
  if (!isLine(seg)) {
    return decline(`segment ${segmentId} is a ${seg.type}; a midpoint is defined only for a line segment`);
  }
  const ends = endpointsOf(doc, seg);
  if (!ends) return decline(`segment ${segmentId} references a point that is not in the document`);

  const midX = (ends.a.x + ends.b.x) / 2;
  const midY = (ends.a.y + ends.b.y) / 2;
  const measured = Math.hypot(p.x - midX, p.y - midY);
  if (!Number.isFinite(measured)) {
    return decline(`point ${pointId} or the segment midpoint resolved to a non-finite coordinate`);
  }
  if (measured > tolerance) {
    return {
      inferred: [],
      declined: [
        {
          constraintType: "midpoint",
          reason: `point ${pointId} is ${measured.toExponential(3)} mm from the midpoint of ${segmentId}, exceeding the ${tolerance} mm tolerance`,
          entities: [pointId, segmentId, ends.a.id, ends.b.id],
        },
      ],
      tolerance,
    };
  }

  const constraint: SketchConstraint = { type: "midpoint", pointId, segmentId };
  if (alreadyConstrained(doc, constraint)) {
    return decline(`the document already constrains ${pointId} at the midpoint of ${segmentId}`);
  }
  return {
    inferred: [
      {
        constraint,
        evidence: {
          constraintType: "midpoint",
          measured,
          tolerance,
          unit: "mm",
          basis: `distance from ${pointId} to the midpoint of ${segmentId}, i.e. ((${ends.a.id} + ${ends.b.id}) / 2)`,
          entities: [pointId, segmentId, ends.a.id, ends.b.id],
        },
      },
    ],
    declined: [],
    tolerance,
  };
}

/**
 * Whether two points are measurably reflections of one another about a line
 * segment's infinite line.
 *
 * TWO measurements, because symmetry has two independent parts and testing only
 * one of them accepts a pair that merely crosses the axis:
 *
 *   across  — the signed offsets from the axis must be equal and opposite.
 *             A pair lying ON the axis has zero offsets and therefore satisfies
 *             this; it is the ALONG part that rejects it. Getting that backwards
 *             is the classic way to "infer symmetry" on coincident points.
 *   along   — the coordinates along the axis must be equal, or the pair is
 *             offset along the axis and is a translation, not a reflection.
 *
 * The reported measurement is the worse of the two, so the evidence names the
 * actual failure rather than whichever part happened to be computed last.
 */
export function inferSymmetric(
  doc: SketchDocument,
  p1: string,
  p2: string,
  axisSegmentId: string,
  tolerance: InferenceTolerance = DEFAULT_INFERENCE_TOLERANCE_MM,
): InferenceOutcome {
  const a = resolve(doc, p1);
  const b = resolve(doc, p2);
  const axisSeg = segmentById(doc, axisSegmentId);
  const decline = (reason: string): InferenceOutcome => ({
    inferred: [],
    declined: [{ constraintType: "symmetric", reason, entities: [p1, p2, axisSegmentId] }],
    tolerance,
  });

  if (!a) return decline(`no point ${p1}`);
  if (!b) return decline(`no point ${p2}`);
  if (p1 === p2) return decline("a point cannot be a reflection of itself about a line unless it lies on that line, which is a coincidence, not symmetry");
  if (!axisSeg) return decline(`no segment ${axisSegmentId}`);
  if (!isLine(axisSeg)) {
    return decline(`the axis ${axisSegmentId} is a ${axisSeg.type}; symmetry is defined about a LINE, and point-about-point symmetry (a centre) is SKETCH-018 Mirror, which is D1.4 and unbuilt`);
  }
  const ends = endpointsOf(doc, axisSeg);
  if (!ends) return decline(`the axis ${axisSegmentId} references a point that is not in the document`);

  const dA = signedDistanceToInfiniteLine(a, ends.a, ends.b);
  const dB = signedDistanceToInfiniteLine(b, ends.a, ends.b);
  const alongA = coordinateAlongLine(a, ends.a, ends.b);
  const alongB = coordinateAlongLine(b, ends.a, ends.b);
  if (!Number.isFinite(dA) || !Number.isFinite(dB) || !Number.isFinite(alongA) || !Number.isFinite(alongB)) {
    return decline(`the axis ${axisSegmentId} has zero length, so it does not define a line of reflection`);
  }

  const acrossDeviation = Math.abs(dA + dB);
  const alongDeviation = Math.abs(alongA - alongB);
  const measured = Math.max(acrossDeviation, alongDeviation);
  const entities = [p1, p2, axisSegmentId, ends.a.id, ends.b.id];

  if (measured > tolerance) {
    const which =
      acrossDeviation > alongDeviation
        ? `offsets across the axis are ${dA.toFixed(4)} mm and ${dB.toFixed(4)} mm, not equal and opposite (deviation ${acrossDeviation.toExponential(3)} mm)`
        : `coordinates along the axis are ${alongA.toFixed(4)} mm and ${alongB.toFixed(4)} mm, not equal (deviation ${alongDeviation.toExponential(3)} mm)`;
    return {
      inferred: [],
      declined: [{ constraintType: "symmetric", reason: `${which} — exceeds the ${tolerance} mm tolerance`, entities }],
      tolerance,
    };
  }

  const constraint: SketchConstraint = { type: "symmetric", p1, p2, axisSegmentId };
  if (alreadyConstrained(doc, constraint)) {
    return decline(`the document already constrains ${p1} symmetric to ${p2} about ${axisSegmentId}`);
  }
  return {
    inferred: [
      {
        constraint,
        evidence: {
          constraintType: "symmetric",
          measured,
          tolerance,
          unit: "mm",
          basis: `reflection about the infinite line through ${axisSegmentId}: across-axis offsets ${dA.toFixed(6)} / ${dB.toFixed(6)} mm must be equal and opposite (deviation ${acrossDeviation.toExponential(3)} mm) and along-axis coordinates ${alongA.toFixed(6)} / ${alongB.toFixed(6)} mm must be equal (deviation ${alongDeviation.toExponential(3)} mm)`,
          entities,
        },
      },
    ],
    declined: [],
    tolerance,
  };
}

// ---- Composition ----------------------------------------------------------

/** What to infer. Every variant names its entities explicitly — there is no
 *  "just infer everything" mode, because an unnamed scope is an unauditable one. */
export type InferenceScope =
  | { kind: "orientation"; segmentId: string }
  | { kind: "collinear"; seg1: string; seg2: string }
  | { kind: "parallel"; seg1: string; seg2: string }
  | { kind: "concentric"; seg1: string; seg2: string }
  | { kind: "midpoint"; pointId: string; segmentId: string }
  | { kind: "symmetric"; p1: string; p2: string; axisSegmentId: string };

/** Dispatch one scope to its rule. The single place that maps a scope to a measurement. */
export function inferConstraints(
  doc: SketchDocument,
  scope: InferenceScope,
  tolerance: InferenceTolerance = DEFAULT_INFERENCE_TOLERANCE_MM,
): InferenceOutcome {
  switch (scope.kind) {
    case "orientation":
      return inferOrientation(doc, scope.segmentId, tolerance);
    case "collinear":
      return inferCollinear(doc, scope.seg1, scope.seg2, tolerance);
    case "parallel":
      return inferParallel(doc, scope.seg1, scope.seg2, tolerance);
    case "concentric":
      return inferConcentric(doc, scope.seg1, scope.seg2, tolerance);
    case "midpoint":
      return inferMidpoint(doc, scope.pointId, scope.segmentId, tolerance);
    case "symmetric":
      return inferSymmetric(doc, scope.p1, scope.p2, scope.axisSegmentId, tolerance);
  }
}

/** The outcome of inferring every applicable rule over a whole document. */
export type DocumentInference = InferenceOutcome & {
  /** The document with every inferred constraint appended. Unchanged if nothing was inferred. */
  doc: SketchDocument;
};

/**
 * Infer every constraint a document's own geometry supports, over every segment,
 * round pair and point/segment combination.
 *
 * Quadratic in segments because PAIRWISE relationships genuinely are pairwise —
 * collinearity and concentricity are properties of two entities, and there is no
 * cheaper honest way to enumerate them. Fine at sketch scale; it would need a
 * spatial index at drawing-assist scale, which is a D1.5 concern.
 *
 * Splines are excluded from round-pair enumeration rather than attempted and
 * failed: SKETCH-009 is unbuilt, so any measurement involving one would be a
 * number the kernel could never act on.
 */
export function inferDocument(
  doc: SketchDocument,
  tolerance: InferenceTolerance = DEFAULT_INFERENCE_TOLERANCE_MM,
): DocumentInference {
  const inferred: InferredConstraint[] = [];
  const declined: DeclinedInference[] = [];
  const collect = (outcome: InferenceOutcome) => {
    inferred.push(...outcome.inferred);
    declined.push(...outcome.declined);
  };

  const lines = doc.segments.filter(isLine);
  const rounds = doc.segments.filter(isRound);

  for (const seg of doc.segments) collect(inferOrientation(doc, seg.id, tolerance));

  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      collect(inferCollinear(doc, lines[i]!.id, lines[j]!.id, tolerance));
      collect(inferParallel(doc, lines[i]!.id, lines[j]!.id, tolerance));
    }
  }

  for (let i = 0; i < rounds.length; i++) {
    for (let j = i + 1; j < rounds.length; j++) {
      collect(inferConcentric(doc, rounds[i]!.id, rounds[j]!.id, tolerance));
    }
  }

  for (const point of doc.points) {
    for (const line of lines) {
      collect(inferMidpoint(doc, point.id, line.id, tolerance));
    }
  }

  // Symmetry over line pairs as axes: for each line, pair up the points that
  // reflect about it. Restricted to unordered point pairs once per axis to keep
  // the work linear in points per axis.
  for (const axis of lines) {
    for (let i = 0; i < doc.points.length; i++) {
      for (let j = i + 1; j < doc.points.length; j++) {
        collect(inferSymmetric(doc, doc.points[i]!.id, doc.points[j]!.id, axis.id, tolerance));
      }
    }
  }

  for (const seg of doc.segments) {
    if (seg.type === "spline") {
      declined.push({
        constraintType: "concentric",
        reason: `spline ${seg.id} was excluded from inference: the kernel cannot represent a spline (SKETCH-009 Spline is unbuilt), so no constraint inferred from one could be enforced`,
        entities: [seg.id],
      });
    }
  }

  return {
    inferred,
    declined,
    tolerance,
    doc: inferred.length
      ? {
          ...doc,
          constraints: [...doc.constraints, ...inferred.map((i) => i.constraint)],
          metadata: { ...doc.metadata, modified: new Date().toISOString() },
        }
      : doc,
  };
}

/**
 * Measure a line segment's length, for a `distance` dimension whose value comes
 * from the geometry rather than from a hard-coded number.
 *
 * Returns `undefined` rather than a guess for a non-line, a missing endpoint, or
 * a non-finite result — a dimension with a fabricated value is worse than no
 * dimension, because it looks authoritative.
 */
export function measureLengthMm(
  doc: SketchDocument,
  segmentId: string,
): { valueMm: number; evidence: Omit<InferenceEvidence, "constraintType" | "tolerance" | "unit"> } | undefined {
  const seg = segmentById(doc, segmentId);
  if (!seg || !isLine(seg)) return undefined;
  const ends = endpointsOf(doc, seg);
  if (!ends) return undefined;
  const valueMm = Math.hypot(ends.b.x - ends.a.x, ends.b.y - ends.a.y);
  if (!Number.isFinite(valueMm)) return undefined;
  return {
    valueMm,
    evidence: {
      measured: valueMm,
      basis: `|${ends.b.id} − ${ends.a.id}| across segment ${segmentId}`,
      entities: [segmentId, ends.a.id, ends.b.id],
    },
  };
}
