/**
 * Constraint conflict prevention — Wave D1.2 / SKETCH-043.
 *
 * The layer that decides whether a constraint may be added to a document, and
 * what the user is told when it may not.
 *
 * THE FOUR THINGS THIS MODULE REFUSES TO DO
 *
 * 1. Fabricate a conflict. Every conflict reported here came back from the
 *    kernel's `probe_sketch_constraint`. If no probe ran, no conflict is claimed.
 * 2. Silently discard a constraint. A refused constraint returns its reason in
 *    the outcome; the caller cannot mistake refusal for success, because
 *    `outcome.kind` is not `"applied"`.
 * 3. Report success after a kernel rejection. An IPC failure is its own outcome
 *    kind (`"indeterminate"`), never folded into `"applied"`. This is the
 *    failure mode that turns a broken backend into a lie in the UI.
 * 4. Depend on DOF. Nothing here reads `dof`, `under_constrained`, or any
 *    whole-sketch health judgement. Over- and under-constraint classification is
 *    D1.3 (SKETCH-039/040); gating an edit on a value this wave cannot compute
 *    honestly would block valid work for a fabricated reason.
 *
 * The kernel reports only what it can PROVE from the constraints themselves, so
 * a `blocked` verdict is reproducible on any machine and worth obeying. It is
 * not a claim that everything else in the sketch is fine.
 */

import type { SketchConstraint, SketchDocument } from "../components/engineering/SketchCanvas";
import {
  canvasDocToSolveRequest,
  parseConstraintRejection,
  probeSketchConstraint,
  solveSketch,
  type SketchConflict,
  type SketchConstraintViolation,
  type SketchProbeResult,
  type SketchSolverConstraint,
} from "./sketch";

// ---- Violation messaging --------------------------------------------------

/**
 * A plain-language reason for a typed violation.
 *
 * Written so the message tells the user what to DO, not what the enum is called.
 * Every branch is exhaustive, so a new violation kind becomes a compile error
 * here rather than an "unknown problem" shown to a user at the worst moment.
 */
export function describeViolation(v: SketchConstraintViolation): string {
  switch (v.kind) {
    case "unknown_point":
      return `point ${v.point} is not in this sketch, so this constraint cannot be applied to it`;
    case "unknown_edge":
      return `entity ${v.edge} is not in this sketch, so this constraint cannot be applied to it`;
    case "dangling_edge":
      return `line ${v.edge} is missing one of its endpoints, so its direction is unknown`;
    case "not_a_line_entity":
      return `entity ${v.edge} is not a straight line, so it cannot carry a collinearity or symmetry axis`;
    case "not_a_round_entity":
      return `entity ${v.edge} is not a circle or arc, so it has no centre to make concentric with another`;
    case "non_finite_value":
      return `the value ${v.value} is not a finite number, so it cannot be used as a dimension`;
    case "degenerate_scope":
      return `this constraint would be meaningless here: ${v.detail}`;
    default: {
      const never: never = v;
      void never;
      return "the kernel reported a rejection this build does not understand";
    }
  }
}

/**
 * Name a conflicting pair in one line.
 *
 * By INDEX and by stable variant name, never by display text: indices are what
 * the document actually holds, and a label like "the first dimension" is wrong
 * the moment the constraint list is reordered.
 */
export function describeConflict(c: SketchConflict): string {
  switch (c.kind) {
    case "duplicate":
      return `constraint #${c.existing} (${c.existing_type}) is already present — this would only repeat it`;
    case "conflicting_fix":
      return `constraint #${c.existing} (${c.existing_type}) and #${c.candidate} (${c.candidate_type}) fix the same point at different coordinates`;
    case "conflicting_dimension":
      return `constraint #${c.existing} (${c.existing_type}) and #${c.candidate} (${c.candidate_type}) give the same measurement two different values`;
    case "conflicting_orientation":
      return `constraint #${c.existing} (${c.existing_type}) and #${c.candidate} (${c.candidate_type}) demand mutually exclusive orientations`;
    default: {
      const never: never = c.kind;
      void never;
      return `constraints #${c.existing} and #${c.candidate} relate in a way this build does not understand`;
    }
  }
}

// ---- Decisions ------------------------------------------------------------

/** Why a constraint was refused. */
export type ConstraintRefusal = {
  /** The constraint that was NOT applied. */
  constraint: SketchConstraint;
  /** Typed reason from the kernel, when the constraint could not be applied at all. */
  violation: SketchConstraintViolation | null;
  /** Provable contradictions with existing constraints. */
  conflicts: SketchConflict[];
  /** Contradictions already in the document, not caused by this edit. */
  preExistingConflicts: SketchConflict[];
  /** Human-readable summary, built only from the fields above. */
  message: string;
};

/** A warning that does not block: the constraint is applicable, just pointless. */
export type ConstraintWarning = {
  constraint: SketchConstraint;
  conflicts: SketchConflict[];
  message: string;
};

export type ConstraintApplicationOutcome =
  | {
      kind: "applied";
      /** The document WITH the constraint added. Never returned for a refusal. */
      doc: SketchDocument;
      /** The kernel verdict that permitted it, kept for audit. */
      verdict: "allow" | "redundant";
      warnings: ConstraintWarning[];
    }
  | { kind: "refused"; refusal: ConstraintRefusal }
  | {
      /**
       * The probe could not be completed. Distinct from both `applied` and
       * `refused` on purpose: a failed probe means the kernel gave NO evidence,
       * so the honest outcome is "do not know", and this is the only branch that
       * says so. Collapsing it into `applied` would be the exact
       * report-success-after-rejection failure this module exists to prevent.
       */
      kind: "indeterminate";
      constraint: SketchConstraint;
      message: string;
    };

/**
 * Turn a kernel probe verdict into a decision, WITHOUT touching IPC.
 *
 * Pure and separately testable on purpose: the policy ("a proven contradiction
 * blocks; a duplicate only warns") is the part worth testing exhaustively, and
 * testing it through a mocked IPC call would test the mock instead.
 *
 * `probe` must be a real kernel verdict. Passing a hand-written object here is
 * the caller's responsibility; there is no way to distinguish a real one from a
 * fabricated one in-process, which is why {@link applyConstraintWithPrevention}
 * is the entry point callers should use.
 */
export function decideFromProbe(
  doc: SketchDocument,
  constraint: SketchConstraint,
  probe: SketchProbeResult,
): ConstraintApplicationOutcome {
  const contradictions = probe.findings.filter((f) => f.kind !== "duplicate");
  const duplicates = probe.findings.filter((f) => f.kind === "duplicate");

  if (probe.verdict === "blocked") {
    const parts: string[] = [];
    if (probe.violation) parts.push(describeViolation(probe.violation));
    for (const c of contradictions) parts.push(describeConflict(c));
    return {
      kind: "refused",
      refusal: {
        constraint,
        violation: probe.violation,
        conflicts: contradictions,
        preExistingConflicts: probe.existing_conflicts,
        message:
          parts.length > 0
            ? `Not applied: ${parts.join("; ")}.`
            : // A `blocked` verdict with nothing to say is a kernel bug, not a
              // silent pass. Say so rather than inventing a reason or allowing it.
              "Not applied: the kernel refused this constraint without reporting a reason, so nothing was changed.",
      },
    };
  }

  const warnings: ConstraintWarning[] = duplicates.map((d) => ({
    constraint,
    conflicts: [d],
    message: `Applied, but ${describeConflict(d)}.`,
  }));

  return {
    kind: "applied",
    doc: { ...doc, constraints: [...doc.constraints, constraint] },
    verdict: probe.verdict,
    warnings,
  };
}

/**
 * Convert a canvas constraint into the solver shape the kernel probe expects.
 *
 * Returns `null` when the constraint references entities that are not in this
 * document. That is NOT a pass: `applyConstraintWithPrevention` turns a `null`
 * into a refusal naming the missing entity, because "I could not even build a
 * request" must never be reported as "the kernel found nothing wrong".
 */
export function toProbeCandidate(
  doc: SketchDocument,
  constraint: SketchConstraint,
): { candidate: SketchSolverConstraint; request: ReturnType<typeof canvasDocToSolveRequest>["request"] } | null {
  // The id maps come from the bridge's OWN walk. Re-deriving them here would be
  // a second source of truth for the same numbering, and it would be wrong: the
  // bridge skips splines entirely and skips degenerate arcs WITHOUT consuming an
  // EdgeId, so a hand-rolled counter silently shifts every subsequent entity as
  // soon as a sketch contains one — and the symptom would be a constraint
  // quietly bound to the wrong circle.
  const { request, pointIds, edgeIds } = canvasDocToSolveRequest(doc);

  const needPoint = (id: string): number | null => pointIds.get(id) ?? null;
  const needEdge = (id: string): number | null => edgeIds.get(id) ?? null;

  switch (constraint.type) {
    case "concentric":
    case "collinear": {
      const a = needEdge(constraint.seg1);
      const b = needEdge(constraint.seg2);
      if (a === null || b === null) return null;
      return {
        candidate: constraint.type === "concentric" ? { Concentric: [a, b] } : { Collinear: [a, b] },
        request,
      };
    }
    case "midpoint": {
      const p = needPoint(constraint.pointId);
      const e = needEdge(constraint.segmentId);
      if (p === null || e === null) return null;
      return { candidate: { Midpoint: [p, e] }, request };
    }
    case "symmetric": {
      const p1 = needPoint(constraint.p1);
      const p2 = needPoint(constraint.p2);
      const axis = needEdge(constraint.axisSegmentId);
      if (p1 === null || p2 === null || axis === null) return null;
      return { candidate: { Symmetric: [p1, p2, axis] }, request };
    }
    default:
      return null;
  }
}

/** Why a constraint could not even be turned into a kernel request. */
function unbuildableRefusal(doc: SketchDocument, constraint: SketchConstraint): ConstraintApplicationOutcome {
  const missing: string[] = [];
  const ids: string[] = [];
  switch (constraint.type) {
    case "concentric":
    case "collinear":
      ids.push(constraint.seg1, constraint.seg2);
      break;
    case "midpoint":
      ids.push(constraint.pointId, constraint.segmentId);
      break;
    case "symmetric":
      ids.push(constraint.p1, constraint.p2, constraint.axisSegmentId);
      break;
    default:
      ids.push("");
  }
  const present = new Set([...doc.points.map((p) => p.id), ...doc.segments.map((s) => s.id)]);
  for (const id of ids) {
    if (id && !present.has(id)) missing.push(id);
  }
  const named = missing.length > 0 ? missing.join(", ") : "its referenced entities";
  return {
    kind: "refused",
    refusal: {
      constraint,
      violation: null,
      conflicts: [],
      preExistingConflicts: [],
      message: `Not applied: ${named} ${missing.length === 1 ? "is" : "are"} not in this sketch, so the constraint could not be submitted to the kernel at all.`,
    },
  };
}

/**
 * The real path: probe the kernel, then decide.
 *
 * This is the function a UI calls. It performs a genuine IPC round trip to
 * `sketch_probe_constraint`; there is no local fallback that could produce a
 * verdict, because a locally-computed verdict would not be kernel evidence and
 * the whole point is that it is.
 */
export async function applyConstraintWithPrevention(
  doc: SketchDocument,
  constraint: SketchConstraint,
): Promise<ConstraintApplicationOutcome> {
  const built = toProbeCandidate(doc, constraint);
  if (!built) {
    // Only the four D1.2 constraints have a probe path here; anything else is
    // reported as not-appliable rather than quietly passed through unprobed.
    if (
      constraint.type === "concentric" ||
      constraint.type === "collinear" ||
      constraint.type === "midpoint" ||
      constraint.type === "symmetric"
    ) {
      return unbuildableRefusal(doc, constraint);
    }
    return {
      kind: "indeterminate",
      constraint,
      message:
        "Not applied: this constraint has no conflict-prevention path in this build, so no kernel verdict was obtained and nothing was changed.",
    };
  }

  let probe: SketchProbeResult;
  try {
    probe = await probeSketchConstraint({ ...built.request, candidate: built.candidate });
  } catch (error) {
    // A failed probe is NOT an allow and NOT a refusal. Report that we do not
    // know, and change nothing.
    const message = error instanceof Error ? error.message : String(error);
    const typed = parseConstraintRejection(message);
    return {
      kind: "indeterminate",
      constraint,
      message: typed
        ? `Not applied: the kernel rejected the probe request — ${describeViolation(typed.violation)}.`
        : `Not applied: the conflict probe could not reach the kernel, so there is no evidence to act on and nothing was changed.`,
    };
  }

  return decideFromProbe(doc, constraint, probe);
}

// ---- Post-apply reporting -------------------------------------------------

/**
 * What a solve reported, in terms a user can act on.
 *
 * `status` alone is not actionable — "conflicting" names a condition without
 * naming the constraints responsible. This pairs the verdict with the SPECIFIC
 * pairs the kernel proved, and says plainly when there is no pair evidence
 * rather than implying the sketch is fine.
 */
export type SolveConflictReport = {
  /** True only when the kernel proved at least one contradiction. */
  hasContradiction: boolean;
  /** Provable contradictions, each naming its pair. */
  contradictions: SketchConflict[];
  /** Satisfiable duplicates. */
  duplicates: SketchConflict[];
  /** One-line summary. Never asserts the sketch is sound. */
  summary: string;
};

/**
 * Read the conflict evidence off a solve result.
 *
 * A missing `conflicts` array means the kernel did not report any — which for a
 * pre-D1.2 backend is "no evidence", not "none found". The summary says exactly
 * that rather than claiming a clean result.
 */
export function reportSolveConflicts(
  result: { conflicts?: SketchConflict[] } | null | undefined,
): SolveConflictReport {
  const all = result?.conflicts;
  if (!all) {
    return {
      hasContradiction: false,
      contradictions: [],
      duplicates: [],
      summary: "The kernel reported no conflict evidence for this solve.",
    };
  }
  const contradictions = all.filter((c) => c.kind !== "duplicate");
  const duplicates = all.filter((c) => c.kind === "duplicate");
  if (all.length === 0) {
    return {
      hasContradiction: false,
      contradictions: [],
      duplicates: [],
      summary: "The kernel proved no conflicting constraint pair in this sketch.",
    };
  }
  const parts: string[] = [];
  if (contradictions.length > 0) {
    parts.push(`${contradictions.length} conflicting pair(s): ${describeConflict(contradictions[0]!)}`);
  }
  if (duplicates.length > 0) {
    parts.push(`${duplicates.length} redundant duplicate(s).`);
  }
  return {
    hasContradiction: contradictions.length > 0,
    contradictions,
    duplicates,
    summary: parts.join(" "),
  };
}

/**
 * Solve a document and report the REAL outcome, including a typed kernel refusal.
 *
 * Returns `null` on a kernel rejection rather than a solved document. Callers
 * that treat `null` as "nothing to show" are correct; callers that treat it as
 * "fine" would be reporting success after a rejection, which is forbidden.
 */
export async function solveDocument(
  doc: SketchDocument,
): Promise<{ doc: SketchDocument; report: SolveConflictReport } | { refused: string } | null> {
  const { request, unsupported } = canvasDocToSolveRequest(doc);
  let result;
  try {
    result = await solveSketch(request);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const typed = parseConstraintRejection(message);
    return {
      refused: typed
        ? `The kernel refused ${typed.constraint_type} constraint #${typed.constraint_index}: ${describeViolation(typed.violation)}.`
        : `The kernel could not solve this sketch: ${message}`,
    };
  }
  // Unsupported geometry means the solve covered a SUBSET. Report it in the
  // summary rather than letting the caller believe the whole sketch was checked.
  const report = reportSolveConflicts(result);
  if (unsupported.length > 0) {
    report.summary += ` ${unsupported.length} entity(ies) did not participate in the solve.`;
  }
  const byIndex = new Map(result.points.map((p, i) => [i, p]));
  const points = doc.points.map((p, i) => {
    const solved = byIndex.get(i);
    return solved ? { ...p, x: solved.x, y: solved.y } : p;
  });
  return { doc: { ...doc, points }, report };
}
