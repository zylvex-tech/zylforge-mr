import { describe, expect, it } from "vitest";
import {
  allChecks,
  allCirclesConcentric,
  atLeastNCircles,
  circlesOf,
  evaluateStep,
  initialLessonState,
  minCircleRadius,
  transitionLesson,
  type Lesson,
  type LessonMachineState,
  type SketchDocSnapshot,
} from "./lessonEngine";
import type { SketchDocument } from "../../components/engineering/SketchCanvas";

/** Build a REAL SketchDocument-shaped snapshot with N circles. */
function docWithCircles(
  circles: { cx: number; cy: number; r: number }[],
): SketchDocSnapshot {
  const points: SketchDocSnapshot["points"] = [];
  const segments: SketchDocSnapshot["segments"] = [];
  circles.forEach(({ cx, cy, r }, i) => {
    const id = `c${i}`;
    points.push({ id, x: cx, y: cy });
    segments.push({ id: `s${i}`, type: "circle", center: id, radius: r });
  });
  return { points, segments };
}

/** The engine consumes a structural snapshot; prove the REAL document maps onto it. */
function fromRealDocument(doc: SketchDocument): SketchDocSnapshot {
  const byId = new Map(doc.points.map((p) => [p.id, { id: p.id, x: p.x, y: p.y }]));
  return {
    points: [...byId.values()],
    segments: doc.segments.map((s) => {
      if (s.type === "circle") {
        return { id: s.id, type: "circle", center: s.center, radius: s.radius };
      }
      return { id: s.id, type: s.type };
    }),
  };
}

const firstLesson: Lesson = {
  id: "edu-001-concentric-circles",
  title: "Your First Sketch: Two Concentric Circles",
  description: "Create two circles that share one centre point.",
  objectives: [
    "Understand what a sketch is",
    "Draw circles with the circle tool",
    "Make two circles concentric (same centre)",
  ],
  prerequisites: [],
  estimatedMinutes: 5,
  steps: [
    {
      id: "welcome",
      kind: "explanation",
      title: "Welcome",
      instruction: "Let's create your first engineering sketch.",
      hints: [],
    },
    {
      id: "demo-circle",
      kind: "demonstration",
      title: "Watch: the drawing plane and the circle tool",
      instruction: "The animation shows the drawing plane, the centre point and the circle tool.",
      demonstration: "demo-circle-basics",
      hints: [],
    },
    {
      id: "pick-tool",
      kind: "action",
      title: "Select the Circle tool",
      instruction: "Select the Circle tool from the toolbar.",
      requiresTool: "circle",
      hints: ["The Circle tool icon is a ring — look for ○ in the toolbar."],
      maxAttempts: 3,
    },
    {
      id: "draw-first",
      kind: "action",
      title: "Draw the first circle",
      instruction: "Click to place the centre, then drag outward and release.",
      validate: { sketchCheck: atLeastNCircles(1) },
      hints: ["Click once for the centre, drag outward, release to set the radius."],
    },
    {
      id: "draw-second",
      kind: "action",
      title: "Draw the second circle from the same centre",
      instruction: "Start the second circle at the SAME centre point as the first.",
      validate: {
        sketchCheck: allChecks(atLeastNCircles(2), allCirclesConcentric(0.5), minCircleRadius(1)),
      },
      hints: [
        "Start the second circle exactly where the first one started — same centre.",
        "Concentric means the two centre points coincide (within 0.5 mm).",
      ],
    },
    {
      id: "validate",
      kind: "validation",
      title: "Inspect the result",
      instruction: "Both circles share one centre — that is a concentric pair.",
      validate: {
        sketchCheck: allChecks(atLeastNCircles(2), allCirclesConcentric(0.5)),
      },
      hints: [],
    },
  ],
};

describe("lessonEngine — real-document validation", () => {
  it("reads circles from a REAL SketchDocument via the structural snapshot", () => {
    const doc: SketchDocument = {
      points: [
        { id: "p0", x: 40, y: 40, fixed: false },
        { id: "p1", x: 60, y: 40, fixed: false },
      ],
      segments: [
        { id: "s0", type: "circle", center: "p0", radius: 15 },
        { id: "s1", type: "circle", center: "p1", radius: 30 },
      ],
      constraints: [],
      metadata: {
        created: "2026-10-19T00:00:00.000Z",
        modified: "2026-10-19T00:00:00.000Z",
        units: "mm",
        gridSize: 5,
      },
    };
    const circles = circlesOf(fromRealDocument(doc));
    expect(circles).toHaveLength(2);
    expect(circles[0]).toEqual({ center: [40, 40], radius: 15 });
  });

  it("concentric check passes only when centres coincide within tolerance", () => {
    const concentric = docWithCircles([
      { cx: 40, cy: 40, r: 15 },
      { cx: 40.2, cy: 40, r: 30 },
    ]);
    expect(allCirclesConcentric(0.5)(concentric).pass).toBe(true);

    const apart = docWithCircles([
      { cx: 40, cy: 40, r: 15 },
      { cx: 80, cy: 40, r: 30 },
    ]);
    const result = allCirclesConcentric(0.5)(apart);
    expect(result.pass).toBe(false);
    expect(result.reason).toContain("share the same centre");
  });

  it("min radius check rejects invisible specks with a concrete explanation", () => {
    const speck = docWithCircles([{ cx: 0, cy: 0, r: 0.2 }]);
    const result = minCircleRadius(1)(speck);
    expect(result.pass).toBe(false);
    expect(result.reason).toContain("0.20 mm");
  });
});

describe("lessonEngine — state machine over the first lesson", () => {
  const docConcentric = docWithCircles([
    { cx: 100, cy: 100, r: 15 },
    { cx: 100.3, cy: 100, r: 30 },
  ]);
  const docOne = docWithCircles([{ cx: 100, cy: 100, r: 15 }]);
  const docWrong = docWithCircles([
    { cx: 100, cy: 100, r: 15 },
    { cx: 180, cy: 100, r: 30 },
  ]);

  function walkTo(stepId: string): LessonMachineState {
    let state = transitionLesson(initialLessonState, firstLesson, { type: "START" });
    const index = firstLesson.steps.findIndex((s) => s.id === stepId);
    state = transitionLesson(state, firstLesson, { type: "BEGIN_STEP", index });
    return state;
  }

  it("walks introduction → demonstration → action by explicit events", () => {
    let state = transitionLesson(initialLessonState, firstLesson, { type: "START" });
    expect(state.phase).toBe("INTRODUCTION");
    state = transitionLesson(state, firstLesson, { type: "BEGIN_STEP", index: 1 });
    expect(state.phase).toBe("DEMONSTRATING");
    state = transitionLesson(state, firstLesson, { type: "BEGIN_STEP", index: 2 });
    expect(state.phase).toBe("AWAITING_STUDENT_ACTION");
  });

  it("tool check: wrong tool is INCORRECT with an actionable reason", () => {
    let state = walkTo("pick-tool");
    state = transitionLesson(state, firstLesson, {
      type: "SUBMIT",
      doc: docOne,
      selectedTool: "line",
    });
    expect(state.phase).toBe("INCORRECT");
    expect(state.lastReason).toContain("circle tool");
    // Retry loops back to awaiting.
    state = transitionLesson(state, firstLesson, { type: "RETRY" });
    expect(state.phase).toBe("AWAITING_STUDENT_ACTION");
  });

  it("first circle: zero circles fails with the count and hints surface immediately", () => {
    let state = walkTo("draw-first");
    // Directive behaviour: a mistake gets an explanation AND another attempt.
    // HINT_AVAILABLE carries both — the reason text and the surfaced hint.
    state = transitionLesson(state, firstLesson, {
      type: "SUBMIT",
      doc: docWithCircles([]),
    });
    expect(state.phase).toBe("HINT_AVAILABLE");
    expect(state.lastReason).toContain("found 0");
    state = transitionLesson(state, firstLesson, { type: "SUBMIT", doc: docOne });
    expect(state.phase).toBe("CORRECT");
  });

  it("second circle: non-concentric submission explains the distance and hints appear", () => {
    let state = walkTo("draw-second");
    state = transitionLesson(state, firstLesson, { type: "SUBMIT", doc: docWrong });
    expect(state.phase).toBe("HINT_AVAILABLE");
    expect(state.lastReason).toContain("share the same centre");
    state = transitionLesson(state, firstLesson, { type: "REQUEST_HINT" });
    expect(state.hintShown).toBe(true);
    // The concentric retry passes.
    state = transitionLesson(state, firstLesson, { type: "SUBMIT", doc: docConcentric });
    expect(state.phase).toBe("CORRECT");
  });

  it("ADVANCE through the last step COMPLETES the lesson", () => {
    let state = walkTo("validate");
    state = transitionLesson(state, firstLesson, { type: "SUBMIT", doc: docConcentric });
    expect(state.phase).toBe("CORRECT");
    state = transitionLesson(state, firstLesson, { type: "ADVANCE" });
    expect(state.phase).toBe("COMPLETED");
    expect(state.completed).toBe(true);
  });

  it("PAUSE blocks submissions; RESUME restores the awaiting phase", () => {
    let state = walkTo("pick-tool");
    state = transitionLesson(state, firstLesson, { type: "PAUSE" });
    expect(state.paused).toBe(true);
    state = transitionLesson(state, firstLesson, {
      type: "SUBMIT",
      doc: docOne,
      selectedTool: "circle",
    });
    // Paused: the submission is ignored, not silently advanced.
    expect(state.attempts).toBe(0);
    state = transitionLesson(state, firstLesson, { type: "RESUME" });
    expect(state.paused).toBe(false);
    state = transitionLesson(state, firstLesson, {
      type: "SUBMIT",
      doc: docOne,
      selectedTool: "circle",
    });
    expect(state.phase).toBe("CORRECT");
  });

  it("REPLAY_STEP re-enters the current step without counting an attempt", () => {
    let state = walkTo("pick-tool");
    state = transitionLesson(state, firstLesson, { type: "SUBMIT", doc: docOne, selectedTool: "circle" });
    expect(state.phase).toBe("CORRECT");
    const historyBefore = state.history.length;
    state = transitionLesson(state, firstLesson, { type: "REPLAY_STEP" });
    expect(state.history.length).toBe(historyBefore);
    expect(state.attempts).toBe(1); // unchanged — a replay is not an attempt
  });

  it("EXIT preserves step and history; RESUME semantics still apply after reopen", () => {
    let state = walkTo("pick-tool");
    state = transitionLesson(state, firstLesson, { type: "EXIT" });
    expect(state.exited).toBe(true);
    expect(state.stepIndex).toBe(2); // pick-tool index, preserved
    expect(state.history.length).toBe(0); // nothing was submitted before exit
    // Reopening (a fresh mount restoring the persisted state) continues.
    state = { ...state, exited: false };
    state = transitionLesson(state, firstLesson, {
      type: "SUBMIT",
      doc: docOne,
      selectedTool: "circle",
    });
    expect(state.phase).toBe("CORRECT");
  });

  it("evaluateStep guards: a validation step without a document fails honestly", () => {
    const step = firstLesson.steps.find((s) => s.id === "draw-second")!;
    const result = evaluateStep(step, undefined);
    expect(result.pass).toBe(false);
    expect(result.reason).toContain("No sketch document is open");
  });
});
