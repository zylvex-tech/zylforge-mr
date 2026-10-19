// ZylForge Learning Studio — lesson engine core (Wave: Education overhaul, Stage 2).
//
// A lesson is DATA: ordered steps with optional narration/caption references,
// required student actions, validation rules, hints and completion criteria.
// The state machine below drives progression; validation functions receive an
// injected context (the REAL SketchDocument for sketch lessons) so lesson
// completion is decided by actual application state, never by the lesson
// declaring itself successful.
//
// HARD BOUNDARY: this engine never mutates geometry. Student actions go
// through the existing canvas tools / kernel edit bridge; the engine only
// READS the document to validate.

export type LessonStepKind =
  | "explanation"
  | "demonstration"
  | "action"
  | "validation";

export type LessonStep = {
  id: string;
  kind: LessonStepKind;
  title: string;
  /** Always-visible instruction text; doubles as the caption/transcript. */
  instruction: string;
  /** Optional narration script (spoken via speechSynthesis when enabled). */
  narration?: string;
  /** Optional procedural-demonstration reference (e.g. an SVG demo id). */
  demonstration?: string;
  /** For action steps: the canvas tool the learner must have selected. */
  requiresTool?: string;
  /** For action/validation steps: what the engine checks. */
  validate?: LessonValidation;
  /** Route into the real engineering workspace for this step (rendered as a link). */
  workbenchHref?: string;
  hints: string[];
  /** Maximum attempts before hints are surfaced automatically. */
  maxAttempts?: number;
};

/** Checks over the real sketch document. All functions are pure. */
export type SketchCheck = (doc: SketchDocSnapshot) => CheckResult;

export type CheckResult = { pass: boolean; reason?: string };

/** Minimal structural snapshot of the canvas document (decoupled import). */
export type SketchDocSnapshot = {
  points: { id: string; x: number; y: number }[];
  segments: { id: string; type: string; center?: string; radius?: number }[];
};

export type LessonValidation =
  | { tool: string } // selected-tool check
  | { sketchCheck: SketchCheck };

export type Lesson = {
  id: string;
  title: string;
  description: string;
  objectives: string[];
  prerequisites: string[];
  estimatedMinutes: number;
  steps: LessonStep[];
};

// ---------------------------------------------------------------------------
// State machine
// ---------------------------------------------------------------------------

export type LessonPhase =
  | "READY"
  | "INTRODUCTION"
  | "DEMONSTRATING"
  | "AWAITING_STUDENT_ACTION"
  | "VALIDATING"
  | "CORRECT"
  | "INCORRECT"
  | "HINT_AVAILABLE"
  | "COMPLETED";

export type LessonEvent =
  | { type: "START" }
  | { type: "BEGIN_STEP"; index: number }
  | { type: "SHOW_DEMONSTRATION" }
  | { type: "AWAIT_ACTION" }
  | { type: "SUBMIT"; doc: SketchDocSnapshot; selectedTool?: string }
  | { type: "REQUEST_HINT" }
  | { type: "RETRY" }
  | { type: "ADVANCE" }
  | { type: "COMPLETE" }
  | { type: "PAUSE" }
  | { type: "RESUME" }
  | { type: "REPLAY_STEP" }
  | { type: "EXIT" }
  | { type: "RESET" };

export type LessonAttempt = {
  index: number;
  pass: boolean;
  reason?: string;
};

export type LessonMachineState = {
  phase: LessonPhase;
  stepIndex: number;
  attempts: number;
  history: LessonAttempt[];
  hintShown: boolean;
  completed: boolean;
  /** Set while the learner (or narration) paused the lesson. */
  paused: boolean;
  /** Exit records where the learner stopped, without discarding progress. */
  exited: boolean;
  lastReason?: string;
};

export const initialLessonState: LessonMachineState = {
  phase: "READY",
  stepIndex: 0,
  attempts: 0,
  history: [],
  hintShown: false,
  completed: false,
  paused: false,
  exited: false,
};

/** Total ordered steps of a lesson. */
export function lessonSteps(lesson: Lesson): LessonStep[] {
  return lesson.steps;
}

/** Transition the machine. Unknown events in a phase are no-ops (idempotent). */
export function transitionLesson(
  state: LessonMachineState,
  lesson: Lesson,
  event: LessonEvent,
): LessonMachineState {
  const step = lesson.steps[state.stepIndex];
  switch (event.type) {
    case "START":
      if (state.phase !== "READY") return state;
      return { ...state, phase: "INTRODUCTION", stepIndex: 0 };
    case "BEGIN_STEP":
      if (event.index < 0 || event.index >= lesson.steps.length) return state;
      return {
        ...state,
        phase:
          lesson.steps[event.index].kind === "action" ||
          lesson.steps[event.index].kind === "validation"
            ? "AWAITING_STUDENT_ACTION"
            : lesson.steps[event.index].kind === "demonstration"
              ? "DEMONSTRATING"
              : "INTRODUCTION",
        stepIndex: event.index,
        attempts: 0,
        hintShown: false,
        lastReason: undefined,
      };
    case "SHOW_DEMONSTRATION":
      return state.phase === "DEMONSTRATING" || state.phase === "AWAITING_STUDENT_ACTION"
        ? { ...state, phase: "DEMONSTRATING" }
        : state;
    case "AWAIT_ACTION":
      if (!step || step.kind !== "action") return state;
      return { ...state, phase: "AWAITING_STUDENT_ACTION" };
    case "SUBMIT": {
      // Submissions are accepted while awaiting the action AND after a failed
      // attempt: the learner fixes the document and checks again — that loop
      // is the core retry experience, so no forced RETRY event in between.
      const submittable =
        !state.paused &&
        !state.exited &&
        (state.phase === "AWAITING_STUDENT_ACTION" ||
          state.phase === "INCORRECT" ||
          state.phase === "HINT_AVAILABLE");
      if (!submittable || !step) return state;
      const result = evaluateStep(step, event.doc, event.selectedTool);
      const attempts = state.attempts + 1;
      if (result.pass) {
        return {
          ...state,
          phase: "CORRECT",
          attempts,
          history: [...state.history, { index: state.stepIndex, pass: true }],
          lastReason: undefined,
        };
      }
      // Hints surface after the first failed attempt by default (the
      // directive: a mistake gets an explanation and another try); a step may
      // raise maxAttempts to make learners struggle a little longer.
      const hintAvailable =
        step.hints.length > 0 && attempts >= Math.max(1, step.maxAttempts ?? 1);
      return {
        ...state,
        phase: hintAvailable ? "HINT_AVAILABLE" : "INCORRECT",
        attempts,
        history: [
          ...state.history,
          { index: state.stepIndex, pass: false, reason: result.reason },
        ],
        lastReason: result.reason,
      };
    }
    case "REQUEST_HINT":
      if (!step || step.hints.length === 0) return state;
      return { ...state, phase: "HINT_AVAILABLE", hintShown: true };
    case "RETRY":
      if (state.phase !== "INCORRECT" && state.phase !== "HINT_AVAILABLE") return state;
      return { ...state, phase: "AWAITING_STUDENT_ACTION", lastReason: undefined };
    case "ADVANCE": {
      // CORRECT: a validated step moves on. INTRODUCTION / DEMONSTRATING:
      // explanation and demonstration steps carry no completion criteria —
      // the learner's explicit Continue advances them (never a timer).
      const advanceable =
        state.phase === "CORRECT" ||
        state.phase === "INTRODUCTION" ||
        state.phase === "DEMONSTRATING";
      if (!advanceable || state.paused) return state;
      const next = state.stepIndex + 1;
      if (next >= lesson.steps.length) {
        return { ...state, phase: "COMPLETED", completed: true };
      }
      return transitionLesson(
        { ...state, phase: "CORRECT" },
        lesson,
        { type: "BEGIN_STEP", index: next },
      );
    }
    case "COMPLETE":
      return { ...state, phase: "COMPLETED", completed: true };
    case "PAUSE":
      if (state.paused || state.completed) return state;
      return { ...state, paused: true };
    case "RESUME":
      if (!state.paused) return state;
      return { ...state, paused: false };
    case "REPLAY_STEP":
      // Replay re-enters the CURRENT step from its beginning: attempts and
      // history are preserved (a replay is not an attempt), hints reset.
      return {
        ...state,
        paused: false,
        phase: lesson.steps[state.stepIndex]?.kind === "demonstration"
          ? "DEMONSTRATING"
          : "AWAITING_STUDENT_ACTION",
        hintShown: false,
        lastReason: undefined,
      };
    case "EXIT":
      // Exit records where the learner stopped. Progress (history, stepIndex)
      // is preserved so the Studio can offer resume; nothing is discarded.
      if (state.completed) return state;
      return { ...state, exited: true, paused: false };
    case "RESET":
      return { ...initialLessonState };
    default:
      return state;
  }
}

/** Evaluate one step's validation against the real document snapshot. */
export function evaluateStep(
  step: LessonStep,
  doc: SketchDocSnapshot | undefined,
  selectedTool?: string,
): CheckResult {
  // A required-tool step validates the SELECTION even without a sketch check:
  // the lesson verifies the learner actually chose the named tool.
  if ("tool" in (step.validate ?? {}) || step.requiresTool) {
    const expected =
      "tool" in (step.validate ?? {})
        ? (step.validate as { tool: string }).tool
        : step.requiresTool;
    const pass = selectedTool === expected;
    return {
      pass,
      reason: pass ? undefined : `Select the ${expected} tool first.`,
    };
  }
  if (!step.validate) return { pass: true };
  if (!doc) return { pass: false, reason: "No sketch document is open." };
  return (step.validate as { sketchCheck: SketchCheck }).sketchCheck(doc);
}

// ---------------------------------------------------------------------------
// Sketch checks (pure functions over the real document)
// ---------------------------------------------------------------------------

export function circlesOf(doc: SketchDocSnapshot): { center: [number, number]; radius: number }[] {
  const byId = new Map(doc.points.map((p) => [p.id, p]));
  const out: { center: [number, number]; radius: number }[] = [];
  for (const seg of doc.segments) {
    if (seg.type !== "circle" || seg.radius === undefined) continue;
    const c = seg.center ? byId.get(seg.center) : undefined;
    if (!c) continue;
    out.push({ center: [c.x, c.y], radius: seg.radius });
  }
  return out;
}

export function atLeastNCircles(n: number): SketchCheck {
  return (doc) => {
    const circles = circlesOf(doc);
    return circles.length >= n
      ? { pass: true }
      : { pass: false, reason: `Expected at least ${n} circle${n === 1 ? "" : "s"}, found ${circles.length}.` };
  };
}

/** All circles share one centre within `tolMm`. */
export function allCirclesConcentric(tolMm: number): SketchCheck {
  return (doc) => {
    const circles = circlesOf(doc);
    if (circles.length < 2) {
      return { pass: false, reason: "Concentric needs two circles sharing one centre." };
    }
    const [first, ...rest] = circles;
    for (const c of rest) {
      const d = Math.hypot(c.center[0] - first.center[0], c.center[1] - first.center[1]);
      if (d > tolMm) {
        return {
          pass: false,
          reason: `Two circles are ${d.toFixed(2)} mm apart at their centres — concentric circles share the same centre (tolerance ${tolMm} mm).`,
        };
      }
    }
    return { pass: true };
  };
}

/** Every circle radius is at least `minMm` (avoids invisible specks). */
export function minCircleRadius(minMm: number): SketchCheck {
  return (doc) => {
    for (const c of circlesOf(doc)) {
      if (c.radius < minMm) {
        return {
          pass: false,
          reason: `A circle is only ${c.radius.toFixed(2)} mm across — draw circles at least ${minMm} mm in radius.`,
        };
      }
    }
    return { pass: true };
  };
}

/** Compose checks: all must pass; the first failure's reason wins. */
export function allChecks(...checks: SketchCheck[]): SketchCheck {
  return (doc) => {
    for (const check of checks) {
      const r = check(doc);
      if (!r.pass) return r;
    }
    return { pass: true };
  };
}


// ---------------------------------------------------------------------------
// Lesson context adapter (Safeguard 1: engine decoupled from any editor)
// ---------------------------------------------------------------------------
//
// The real sketch workspace provides this read-only contract. The engine and
// every lesson validate against THIS interface — never against a concrete
// editor class — so future lessons can teach modelling, simulation or
// manufacturing by supplying a different context, without engine changes.

export interface LessonContext {
  /** The tool the learner currently has selected in the real workspace. */
  getActiveTool(): string | null;
  /** A read-only snapshot of the real sketch document, or null when none is open. */
  getSketchSnapshot(): SketchDocSnapshot | null;
}

/** Submit the current step using a context adapter (convenience for hosts). */
export function submitFromContext(
  state: LessonMachineState,
  lesson: Lesson,
  context: LessonContext,
): LessonMachineState {
  const snapshot = context.getSketchSnapshot();
  if (snapshot === null) {
    // No open document: still run the step so tool-selection steps can pass
    // and geometry steps fail with the honest "no sketch document" reason.
    return transitionLesson(state, lesson, { type: "SUBMIT", doc: { points: [], segments: [] } });
  }
  return transitionLesson(state, lesson, {
    type: "SUBMIT",
    doc: snapshot,
    selectedTool: context.getActiveTool() ?? undefined,
  });
}
