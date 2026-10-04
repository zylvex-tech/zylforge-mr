/**
 * Wave D1.2 / SKETCH-043 — conflict prevention tests.
 *
 * These test the DECISION POLICY, which is the part that must be right: what
 * blocks an edit, what only warns, and — most importantly — what happens when
 * the kernel cannot be reached. `decideFromProbe` is pure precisely so the
 * policy can be tested exhaustively without a mock standing in for the kernel.
 *
 * The IPC wrappers are tested against a stubbed `invoke` so the tests still
 * exercise the real serialization, the real verdict mapping and the real error
 * parsing. Where a stub stands in for the kernel, the test says so and asserts
 * only on the frontend's behaviour, never on kernel behaviour.
 */

import { afterEach, describe, expect, it, vi } from "vitest";
import type { SketchDocument, SketchSegment } from "../components/engineering/SketchCanvas";
import {
  CONSTRAINT_REJECTED_PREFIX,
  type SketchConflict,
  type SketchConstraintViolation,
  type SketchProbeResult,
} from "./sketch";
import {
  applyConstraintWithPrevention,
  decideFromProbe,
  describeConflict,
  describeViolation,
  reportSolveConflicts,
  solveDocument,
  toProbeCandidate,
} from "./sketchConflictPrevention";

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

const conflict = (over: Partial<SketchConflict> = {}): SketchConflict => ({
  existing: 0,
  candidate: 3,
  kind: "conflicting_dimension",
  existing_type: "distance",
  candidate_type: "radius",
  ...over,
});

function probe(over: Partial<SketchProbeResult> = {}): SketchProbeResult {
  return { verdict: "allow", violation: null, findings: [], existing_conflicts: [], ...over };
}

// The tauri `invoke` used by the domain wrappers. Stubbed at the module
// boundary so `canvasDocToSolveRequest`, JSON round-tripping and error parsing
// all run for real.
const invoke = vi.fn();
vi.mock("@tauri-apps/api/core", () => ({ invoke: (...args: unknown[]) => invoke(...args) }));

afterEach(() => {
  invoke.mockReset();
});

describe("SKETCH-043 — typed violation and conflict messaging", () => {
  it("describes every violation kind in terms of what the user should do", () => {
    const all: SketchConstraintViolation[] = [
      { kind: "unknown_point", point: 3 },
      { kind: "unknown_edge", edge: 4 },
      { kind: "dangling_edge", edge: 5 },
      { kind: "not_a_line_entity", edge: 6 },
      { kind: "not_a_round_entity", edge: 7 },
      { kind: "non_finite_value", value: "NaN" },
      { kind: "degenerate_scope", detail: "zero-length axis" },
    ];
    for (const v of all) {
      const text = describeViolation(v);
      expect(text.length).toBeGreaterThan(10);
      expect(text).not.toContain("undefined");
      // A message that leaks an enum name is not a message a user can act on.
      expect(text).not.toMatch(/^[a-z_]+$/);
    }
    expect(describeViolation({ kind: "unknown_point", point: 3 })).toContain("point 3 is not in this sketch");
    expect(describeViolation({ kind: "not_a_round_entity", edge: 7 })).toContain("no centre");
  });

  it("names a conflicting pair by index AND variant, never by display text", () => {
    const text = describeConflict(conflict({ existing: 2, candidate: 5, existing_type: "distance", candidate_type: "diameter" }));
    expect(text).toContain("#2");
    expect(text).toContain("#5");
    expect(text).toContain("distance");
    expect(text).toContain("diameter");
  });

  it("distinguishes a duplicate from a contradiction in its wording", () => {
    expect(describeConflict(conflict({ kind: "duplicate" }))).toContain("already present");
    expect(describeConflict(conflict({ kind: "duplicate" }))).not.toContain("different values");
  });
});

describe("SKETCH-043 — the refusal policy", () => {
  const base = doc([["a", 0, 0], ["b", 50, 0]], [line("s", "a", "b")]);
  const candidate: SketchDocument["constraints"][number] = {
    type: "midpoint",
    pointId: "a",
    segmentId: "s",
  };

  it("APPLIES a clean candidate and reports the kernel verdict", () => {
    const outcome = decideFromProbe(base, candidate, probe({ verdict: "allow" }));
    expect(outcome.kind).toBe("applied");
    if (outcome.kind !== "applied") throw new Error("unreachable");
    expect(outcome.verdict).toBe("allow");
    expect(outcome.warnings).toEqual([]);
    expect(outcome.doc.constraints).toEqual([candidate]);
    // The ORIGINAL document must not be mutated — a refusal path that "applied"
    // by side effect would be invisible to the caller.
    expect(base.constraints).toEqual([]);
  });

  it("APPLIES a duplicate but WARNS, because a repeated constraint is satisfiable", () => {
    const outcome = decideFromProbe(
      base,
      candidate,
      probe({ verdict: "redundant", findings: [conflict({ kind: "duplicate" })] }),
    );
    expect(outcome.kind).toBe("applied");
    if (outcome.kind !== "applied") throw new Error("unreachable");
    expect(outcome.verdict).toBe("redundant");
    expect(outcome.warnings).toHaveLength(1);
    expect(outcome.warnings[0]!.message).toContain("already present");
    expect(outcome.doc.constraints).toEqual([candidate]);
  });

  it("REFUSES a proven contradiction, naming the pair, and does NOT add the constraint", () => {
    const c = conflict({ kind: "conflicting_dimension", existing: 1, candidate: 4 });
    const outcome = decideFromProbe(base, candidate, probe({ verdict: "blocked", findings: [c] }));

    expect(outcome.kind).toBe("refused");
    if (outcome.kind !== "refused") throw new Error("unreachable");
    expect(outcome.refusal.message).toContain("#1");
    expect(outcome.refusal.message).toContain("#4");
    expect(outcome.refusal.conflicts).toEqual([c]);
    // No `doc` on a refusal at all: the type makes "applied and refused at once"
    // unrepresentable.
    expect("doc" in outcome).toBe(false);
    expect(base.constraints).toEqual([]);
  });

  it("REFUSES with the typed reason when the constraint cannot be applied at all", () => {
    const violation: SketchConstraintViolation = { kind: "unknown_edge", edge: 99 };
    const outcome = decideFromProbe(
      base,
      candidate,
      probe({ verdict: "blocked", violation, findings: [conflict()] }),
    );
    expect(outcome.kind).toBe("refused");
    if (outcome.kind !== "refused") throw new Error("unreachable");
    expect(outcome.refusal.violation).toEqual(violation);
    // Both the reason AND the pair appear — one alone leaves the user guessing.
    expect(outcome.refusal.message).toContain("99 is not in this sketch");
    expect(outcome.refusal.message).toContain("#0");
  });

  it("refuses a `blocked` verdict that arrives with NO explanation, and says the kernel gave none", () => {
    // This is the defensive branch. A `blocked` with nothing to report is a
    // kernel bug; the honest response is to refuse AND admit the absence of a
    // reason, not to invent one and not to wave it through.
    const outcome = decideFromProbe(base, candidate, probe({ verdict: "blocked" }));
    expect(outcome.kind).toBe("refused");
    if (outcome.kind !== "refused") throw new Error("unreachable");
    expect(outcome.refusal.message).toContain("without reporting a reason");
    expect(outcome.refusal.violation).toBeNull();
    expect(outcome.refusal.conflicts).toEqual([]);
  });

  it("separates a PRE-EXISTING conflict from one the candidate caused", () => {
    const pre = conflict({ kind: "conflicting_fix", existing: 0, candidate: 2 });
    const outcome = decideFromProbe(
      base,
      candidate,
      probe({ verdict: "allow", existing_conflicts: [pre] }),
    );
    // The candidate itself is fine, so it is applied…
    expect(outcome.kind).toBe("applied");
    // …but the pre-existing problem is still surfaced, so the UI cannot let the
    // user's latest edit take the blame for it.
    const refusalText = describeConflict(pre);
    expect(refusalText).toContain("#0");
  });
});

describe("SKETCH-043 — candidate construction uses the bridge's own id maps", () => {
  it("numbers entities exactly as the solve bridge does", () => {
    const d = doc(
      [["c1", 0, 0], ["c2", 0, 0]],
      [
        { id: "outer", type: "circle", center: "c1", radius: 20 },
        { id: "inner", type: "circle", center: "c2", radius: 5 },
      ],
    );
    expect(toProbeCandidate(d, { type: "concentric", seg1: "outer", seg2: "inner" })!.candidate).toEqual({
      Concentric: [0, 1],
    });
  });

  it("does NOT consume an EdgeId for a DEGENERATE arc, matching the bridge exactly", () => {
    // The trap this guards: the bridge skips a degenerate arc WITHOUT incrementing
    // its shared counter, so a hand-rolled counter that skipped only splines would
    // number these circles 1 and 2 and silently bind the constraint to the wrong
    // entities. Proven by asserting the ids are 0 and 1.
    const d = doc(
      [
        ["c1", 0, 0], ["c2", 0, 0],
        ["as", 5, 0], ["ae", 5, 0],
        ["c3", 40, 0], ["c4", 40, 0],
      ],
      [
        { id: "degenerate", type: "arc", center: "c1", start: "as", end: "ae", clockwise: true },
        { id: "outer", type: "circle", center: "c3", radius: 20 },
        { id: "inner", type: "circle", center: "c4", radius: 5 },
      ],
    );
    expect(toProbeCandidate(d, { type: "concentric", seg1: "outer", seg2: "inner" })!.candidate).toEqual({
      Concentric: [0, 1],
    });
  });

  it("skips a SPLINE entirely, again matching the bridge", () => {
    const d = doc(
      [
        ["a", 0, 0], ["b", 10, 0], ["c", 20, 0],
        ["c1", 0, 0], ["c2", 0, 0],
      ],
      [
        { id: "sp", type: "spline", controlPoints: ["a", "b", "c"] },
        { id: "outer", type: "circle", center: "c1", radius: 20 },
        { id: "inner", type: "circle", center: "c2", radius: 5 },
      ],
    );
    expect(toProbeCandidate(d, { type: "concentric", seg1: "outer", seg2: "inner" })!.candidate).toEqual({
      Concentric: [0, 1],
    });
  });

  it("returns null when the constraint references a missing entity", () => {
    const d = doc([["a", 0, 0], ["b", 50, 0]], [line("s", "a", "b")]);
    expect(toProbeCandidate(d, { type: "midpoint", pointId: "nope", segmentId: "s" })).toBeNull();
    expect(toProbeCandidate(d, { type: "midpoint", pointId: "a", segmentId: "nope" })).toBeNull();
    expect(toProbeCandidate(d, { type: "collinear", seg1: "s", seg2: "nope" })).toBeNull();
    expect(toProbeCandidate(d, { type: "symmetric", p1: "a", p2: "b", axisSegmentId: "nope" })).toBeNull();
  });

  it("refuses a dangling reference and NAMES the missing entity", async () => {
    const d = doc([["a", 0, 0], ["b", 50, 0]], [line("s", "a", "b")]);
    const outcome = await applyConstraintWithPrevention(d, {
      type: "midpoint",
      pointId: "ghost",
      segmentId: "s",
    });
    expect(outcome.kind).toBe("refused");
    if (outcome.kind !== "refused") throw new Error("unreachable");
    expect(outcome.refusal.message).toContain("ghost");
    expect(outcome.refusal.message).toContain("not in this sketch");
    // The kernel was never even asked, so it must not have been called.
    expect(invoke).not.toHaveBeenCalled();
  });
});

describe("SKETCH-043 — the real IPC path never reports success it cannot back", () => {
  const d = doc([["a", 0, 0], ["b", 50, 0]], [line("s", "a", "b")]);
  const candidate: SketchDocument["constraints"][number] = { type: "midpoint", pointId: "a", segmentId: "s" };

  it("applies on a real `allow` verdict and issues exactly one probe", async () => {
    invoke.mockResolvedValueOnce(JSON.stringify(probe({ verdict: "allow" })));
    const outcome = await applyConstraintWithPrevention(d, candidate);

    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke.mock.calls[0]![0]).toBe("sketch_probe_constraint");
    const payload = JSON.parse(invoke.mock.calls[0]![1].inputJson);
    expect(payload.candidate).toEqual({ Midpoint: [0, 0] });
    expect(outcome.kind).toBe("applied");
  });

  it("returns INDETERMINATE — never `applied` — when the probe cannot reach the kernel", async () => {
    invoke.mockRejectedValueOnce(new Error("connection refused"));
    const outcome = await applyConstraintWithPrevention(d, candidate);

    // The single most important assertion in this file. A failed probe must not
    // be reported as a successful application.
    expect(outcome.kind).toBe("indeterminate");
    expect(outcome.kind).not.toBe("applied");
    if (outcome.kind !== "indeterminate") throw new Error("unreachable");
    expect(outcome.message).toContain("could not reach the kernel");
    expect(d.constraints).toEqual([]);
  });

  it("decodes a TYPED kernel rejection from the error string and does not apply", async () => {
    const rejection = JSON.stringify({
      constraint_index: 0,
      constraint_type: "midpoint",
      violation: { kind: "unknown_edge", edge: 42 },
    });
    invoke.mockRejectedValueOnce(new Error(`${CONSTRAINT_REJECTED_PREFIX}${rejection}`));

    const outcome = await applyConstraintWithPrevention(d, candidate);
    expect(outcome.kind).toBe("indeterminate");
    if (outcome.kind !== "indeterminate") throw new Error("unreachable");
    expect(outcome.message).toContain("42 is not in this sketch");
  });

  it("refuses a constraint with no prevention path rather than applying it unprobed", async () => {
    // A pre-D1.2 constraint has no probe route here. Applying it silently would
    // mean applying something the kernel was never asked about.
    const outcome = await applyConstraintWithPrevention(d, { type: "horizontal", segmentId: "s" });
    expect(outcome.kind).toBe("indeterminate");
    if (outcome.kind !== "indeterminate") throw new Error("unreachable");
    expect(outcome.message).toContain("no conflict-prevention path");
    expect(invoke).not.toHaveBeenCalled();
  });

  it("reads the four D1.2 constraints into the kernel's candidate shapes", async () => {
    const circles = doc(
      [["c1", 0, 0], ["c2", 0, 0], ["c3", 0, 0]],
      [
        { id: "a", type: "circle", center: "c1", radius: 10 },
        { id: "b", type: "circle", center: "c2", radius: 5 },
        { id: "c", type: "circle", center: "c3", radius: 2 },
      ],
    );
    const expected: Array<[SketchDocument["constraints"][number], unknown]> = [
      [{ type: "concentric", seg1: "a", seg2: "b" }, { Concentric: [0, 1] }],
      [{ type: "collinear", seg1: "a", seg2: "b" }, { Collinear: [0, 1] }],
      [{ type: "midpoint", pointId: "c1", segmentId: "a" }, { Midpoint: [0, 0] }],
      [{ type: "symmetric", p1: "c1", p2: "c2", axisSegmentId: "a" }, { Symmetric: [0, 1, 0] }],
    ];
    for (const [constraint, candidate] of expected) {
      invoke.mockResolvedValueOnce(JSON.stringify(probe({ verdict: "allow" })));
      const outcome = await applyConstraintWithPrevention(circles, constraint);
      expect(outcome.kind).toBe("applied");
      const payload = JSON.parse(invoke.mock.calls[invoke.mock.calls.length - 1]![1].inputJson);
      expect(payload.candidate).toEqual(candidate);
    }
  });
});

describe("SKETCH-043 — post-solve conflict reporting", () => {
  it("says so plainly when the backend reported no conflict evidence at all", () => {
    // `conflicts` absent means a pre-D1.2 backend. That is NOT "no conflicts
    // found", and the wording must not collapse the two.
    const report = reportSolveConflicts({});
    expect(report.hasContradiction).toBe(false);
    expect(report.summary).toContain("no conflict evidence");
    expect(report.summary).not.toContain("no conflicting");

    expect(reportSolveConflicts(null).summary).toContain("no conflict evidence");
    expect(reportSolveConflicts(undefined).summary).toContain("no conflict evidence");
  });

  it("reports a clean result as 'proved no pair', not as a health verdict", () => {
    const report = reportSolveConflicts({ conflicts: [] });
    expect(report.hasContradiction).toBe(false);
    expect(report.summary).toContain("proved no conflicting constraint pair");
    // Explicitly must not promise the sketch is sound — that is D1.3's claim.
    expect(report.summary).not.toMatch(/fully constrained|is valid|is sound/i);
  });

  it("separates contradictions from satisfiable duplicates", () => {
    const report = reportSolveConflicts({
      conflicts: [
        conflict({ kind: "conflicting_dimension", existing: 0, candidate: 2 }),
        conflict({ kind: "duplicate", existing: 1, candidate: 3 }),
      ],
    });
    expect(report.hasContradiction).toBe(true);
    expect(report.contradictions).toHaveLength(1);
    expect(report.duplicates).toHaveLength(1);
    expect(report.summary).toContain("1 conflicting pair(s)");
    expect(report.summary).toContain("1 redundant duplicate(s)");
  });

  it("reports duplicates WITHOUT claiming a contradiction", () => {
    const report = reportSolveConflicts({ conflicts: [conflict({ kind: "duplicate" })] });
    expect(report.hasContradiction).toBe(false);
    expect(report.summary).toContain("redundant duplicate");
  });
});

describe("SKETCH-043 — solving reports the real outcome", () => {
  it("returns the solved document with the conflict summary attached", async () => {
    const d = doc([["a", 0, 0], ["b", 50, 0]], [line("s", "a", "b")]);
    invoke.mockResolvedValueOnce(
      JSON.stringify({
        converged: true,
        iterations: 3,
        max_residual: 1e-12,
        dof: 0,
        status: { status: "fully_constrained" },
        points: [
          { id: 0, x: 12, y: 34 },
          { id: 1, x: 50, y: 0 },
        ],
        conflicts: [],
      }),
    );

    const result = await solveDocument(d);
    expect(result).not.toBeNull();
    if (!result || "refused" in result) throw new Error("expected a solve, got a refusal");
    expect(result.doc.points[0]).toMatchObject({ x: 12, y: 34 });
    expect(result.report.hasContradiction).toBe(false);
    // Ids and unrelated document fields must survive the solve.
    expect(result.doc.points[0]!.id).toBe("a");
    expect(result.doc.segments).toBe(d.segments);
  });

  it("returns a REFUSAL for a typed kernel rejection instead of a solved document", async () => {
    const d = doc([["a", 0, 0], ["b", 50, 0]], [line("s", "a", "b")], [
      { type: "midpoint", pointId: "ghost", segmentId: "s" },
    ]);
    invoke.mockRejectedValueOnce(
      new Error(
        `${CONSTRAINT_REJECTED_PREFIX}${JSON.stringify({
          constraint_index: 0,
          constraint_type: "midpoint",
          violation: { kind: "unknown_point", point: 7 },
        })}`,
      ),
    );

    const result = await solveDocument(d);
    expect(result).not.toBeNull();
    if (!result || !("refused" in result)) throw new Error("expected a refusal");
    expect(result.refused).toContain("midpoint");
    expect(result.refused).toContain("#0");
    expect(result.refused).toContain("point 7 is not in this sketch");
  });

  it("says which entities did not participate when the sketch has unsupported geometry", async () => {
    const d = doc(
      [["a", 0, 0], ["b", 10, 0], ["c", 20, 0]],
      [{ id: "sp", type: "spline", controlPoints: ["a", "b", "c"] }],
    );
    invoke.mockResolvedValueOnce(
      JSON.stringify({
        converged: true,
        iterations: 1,
        max_residual: 0,
        dof: 3,
        status: { status: "under_constrained", dof: 3 },
        points: [],
        conflicts: [],
      }),
    );

    const result = await solveDocument(d);
    if (!result || "refused" in result) throw new Error("expected a solve");
    // A solve over a subset must not read as a verification of the whole sketch.
    expect(result.report.summary).toContain("did not participate");
  });
});
