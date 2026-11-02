// ZylForge Learning Studio (Slices 2–5) — the interactive lesson workspace.
//
// A Studio instance runs ONE lesson against the REAL sketch document exposed
// by SketchContext: the learner works in the actual Sketch workbench (linked
// from each action step), and the Studio validates their live document through
// the LessonContext adapter. The engine never mutates geometry; narration and
// demonstrations are enhancements that never gate progression.

import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useOptionalSketch } from "../../contexts/SketchContext";
import {
  circlesOf,
  initialLessonState,
  submitFromContext,
  transitionLesson,
  type Lesson,
  type LessonMachineState,
} from "../../domain/learn/lessonEngine";
import { useNarration } from "../../domain/learn/useNarration";
import { useLessonProgress } from "../../domain/learn/lessonProgress";
import LessonBadge from "./LessonBadge";
import { ConcentricCircleDemo } from "./ConcentricCircleDemo";
import { ExtrudeDemo } from "./ExtrudeDemo";
import { BooleanDemo } from "./BooleanDemo";
import { RevolveDemo } from "./RevolveDemo";

const PHASE_LABEL: Record<string, string> = {
  READY: "Ready",
  INTRODUCTION: "Explanation",
  DEMONSTRATING: "Demonstration",
  AWAITING_STUDENT_ACTION: "Your turn",
  VALIDATING: "Checking",
  CORRECT: "Correct",
  INCORRECT: "Not yet",
  HINT_AVAILABLE: "Hint available",
  COMPLETED: "Completed",
};

export function LessonStudio({ lesson }: { lesson: Lesson }) {
  const sketch = useOptionalSketch();
  const progress = useLessonProgress();
  const [state, setState] = useState<LessonMachineState>(initialLessonState);
  const [narrationEnabled, setNarrationEnabled] = useState(false);
  const [lastAttemptTool, setLastAttemptTool] = useState<string | null>(null);

  const step = useMemo(() => lesson.steps[state.stepIndex], [lesson, state.stepIndex]);

  // Live context: the REAL sketch document from the workbench (via SketchContext).
  const docSnapshot = useMemo(() => {
    if (!sketch?.currentSketch) return null;
    const byId = new Map(
      sketch.currentSketch.points.map((p) => [p.id, { id: p.id, x: p.x, y: p.y }]),
    );
    return {
      points: [...byId.values()],
      segments: sketch.currentSketch.segments.map((s) => {
        if (s.type === "circle") {
          return { id: s.id, type: "circle", center: s.center, radius: s.radius };
        }
        return { id: s.id, type: s.type };
      }),
    };
  }, [sketch?.currentSketch]);

  const activeTool: string | null = lastAttemptTool;
  const context = useMemo(
    () => ({
      getActiveTool: () => activeTool,
      getSketchSnapshot: () => docSnapshot,
    }),
    [activeTool, docSnapshot],
  );

  const narration = useNarration(step?.narration, narrationEnabled);

  // The machine begins at READY; mounting the Studio starts the lesson (an
  // explicit, visible transition — not a hidden timer).
  useEffect(() => {
    setState((s) => transitionLesson(s, lesson, { type: "START" }));
  }, [lesson.id]); // eslint-disable-line react-hooks/exhaustive-deps -- start once per lesson

  // Progress recording (Slice 5): opened / step reached / validation / completion.
  useEffect(() => {
    progress.recordOpened(lesson.id);
  }, [lesson.id]); // eslint-disable-line react-hooks/exhaustive-deps -- record once per mount
  useEffect(() => {
    progress.recordStepReached(lesson.id, state.stepIndex);
  }, [lesson.id, state.stepIndex]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (state.phase === "COMPLETED") progress.recordCompleted(lesson.id);
    else if (state.phase === "CORRECT") progress.recordValidation(lesson.id, true);
    else if (state.phase === "INCORRECT" && state.lastReason)
      progress.recordValidation(lesson.id, false, state.lastReason);
  }, [lesson.id, state.phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const liveCircles = docSnapshot ? circlesOf(docSnapshot).length : 0;

  const check = useCallback(() => {
    setLastAttemptTool(activeTool);
    setState((s) => submitFromContext(s, lesson, context));
  }, [activeTool, context, lesson]);

  if (state.exited) {
    return (
      <div className="lesson-studio" role="region" aria-label="Learning Studio">
        <div className="lesson-panel">
          <h3 className="governance-block-title">Lesson paused — {lesson.title}</h3>
          <p className="governance-note">
            You exited at step {state.stepIndex + 1} of {lesson.steps.length}. Your progress in
            this session is preserved; reopening the studio resumes from here.
          </p>
          <button
            type="button"
            className="btn primary"
            onClick={() => setState((s) => ({ ...s, exited: false, paused: false }))}
          >
            Resume lesson
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="lesson-studio" role="region" aria-label={`Learning Studio: ${lesson.title}`}>
      <header className="lesson-studio-header">
        <div>
          <h3 className="lesson-studio-title">{lesson.title}</h3>
          <p className="lesson-studio-objective">{lesson.objectives.join(" · ")}</p>
        </div>
        <div className="lesson-studio-meta">
          <span
            className={`lesson-phase-badge ${state.paused ? "paused" : ""}`}
            aria-live="polite"
          >
            {state.paused ? "Paused" : PHASE_LABEL[state.phase] ?? state.phase}
          </span>
          <span className="lesson-progress-chip">
            Step {Math.min(state.stepIndex + 1, lesson.steps.length)} / {lesson.steps.length}
          </span>
          <label className="lesson-narration-toggle">
            <input
              type="checkbox"
              checked={narrationEnabled}
              onChange={(e) => {
                setNarrationEnabled(e.target.checked);
                if (!e.target.checked) narration.stop();
              }}
            />{" "}
            Narration {narration.supported ? "" : "(unavailable — text below)"}
          </label>
        </div>
      </header>

      <div className="lesson-studio-progress" role="progressbar"
           aria-valuenow={state.stepIndex + 1} aria-valuemin={1} aria-valuemax={lesson.steps.length}>
        {lesson.steps.map((s, i) => (
          <span
            key={s.id}
            className={`lesson-progress-seg${i < state.stepIndex ? " done" : i === state.stepIndex ? " current" : ""}`}
          />
        ))}
      </div>

      <div className="lesson-studio-body">
        <div className="lesson-instruction-panel" aria-live="polite">
          <span className="lesson-step-kind">{step?.kind ?? ""}</span>
          <h4 className="lesson-step-title">{step?.title}</h4>
          <p className="lesson-step-instruction">{step?.instruction}</p>

          {step?.demonstration === "concentric-circles" && <ConcentricCircleDemo />}
          {step?.demonstration === "extrude-basics" && <ExtrudeDemo />}
          {step?.demonstration === "boolean-cut" && <BooleanDemo />}
          {step?.demonstration === "revolve-basics" && <RevolveDemo />}

          {step?.workbenchHref && (
            <Link className="btn primary lesson-workbench-link" to={step.workbenchHref}>
              Open the Sketch Workbench
            </Link>
          )}

          {/* Explanation / demonstration steps advance on the learner's
              explicit Continue — never a hidden timer. */}
          {(state.phase === "INTRODUCTION" || state.phase === "DEMONSTRATING") && (
            <button
              type="button"
              className="btn primary"
              onClick={() => setState((s) => transitionLesson(s, lesson, { type: "ADVANCE" }))}
            >
              {state.stepIndex + 1 >= lesson.steps.length ? "Complete lesson" : "Continue"}
            </button>
          )}

          {/* Tool-selection steps: the learner confirms which tool they picked
              in the REAL workbench toolbar; the engine then validates the
              selection against the step's requirement. */}
          {state.phase === "AWAITING_STUDENT_ACTION" && step?.requiresTool && (
            <div className="lesson-action-row" role="group" aria-label="Confirm your tool selection">
              <label className="lesson-tool-confirm">
                I selected:{" "}
                <select
                  data-testid="lesson-tool-select"
                  defaultValue=""
                  onChange={(e) => setLastAttemptTool(e.target.value || null)}
                >
                  <option value="">— choose the tool you picked —</option>
                  <option value="circle">Circle</option>
                  <option value="line">Line</option>
                  <option value="rectangle">Rectangle</option>
                  <option value="arc">Arc</option>
                  <option value="select">Select</option>
                </select>
              </label>
              <button type="button" className="btn primary" onClick={check}>
                Check my work
              </button>
            </div>
          )}

          {state.phase === "AWAITING_STUDENT_ACTION" &&
            step?.kind === "action" &&
            !step.validate &&
            !step.workbenchHref &&
            !step.requiresTool && (
              <button type="button" className="btn primary" onClick={check}>
                Check my work
              </button>
            )}

          {(state.phase === "AWAITING_STUDENT_ACTION" ||
            state.phase === "INCORRECT" ||
            state.phase === "HINT_AVAILABLE" ||
            state.phase === "CORRECT") &&
            step?.validate && (
              <div className="lesson-action-row">
                <button type="button" className="btn primary" onClick={check}>
                  {state.phase === "CORRECT" ? "Re-check" : "Check my work"}
                </button>
                <span className="lesson-live-hint" aria-live="polite">
                  {step.requiresTool
                    ? `Watches the real tool selection · sketch circles visible: ${liveCircles}`
                    : `Watches the real sketch · circles visible: ${liveCircles}`}
                </span>
              </div>
            )}

          {(state.phase === "CORRECT" || state.phase === "COMPLETED") && (
            <div className="lesson-feedback pass">
              {state.phase === "COMPLETED"
                ? "Lesson complete. The Engineering Workbench is open for practice."
                : "Correct — continue when ready."}
            </div>
          )}
          {state.phase === "COMPLETED" && (
            <LessonBadge
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              evidence={
                docSnapshot && docSnapshot.segments.length > 0
                  ? {
                      // Geometry-witnessed (T2): the hash binds the CANONICAL
                      // serialization of the kernel-validated sketch state the
                      // learner actually produced — sorted by entity id so the
                      // same document always yields the same badge evidence.
                      kind: "sketch-geometry",
                      points: docSnapshot.points.length,
                      segments: docSnapshot.segments.length,
                      canonical: JSON.stringify({
                        points: [...docSnapshot.points].sort((a, b) => a.id.localeCompare(b.id)),
                        segments: [...docSnapshot.segments].sort((a, b) => a.id.localeCompare(b.id)),
                      }),
                    }
                  : { kind: "lesson-completion" }
              }
            />
          )}
          {state.lastReason && state.phase !== "CORRECT" && state.phase !== "COMPLETED" && (
            <div className="lesson-feedback fail" role="alert">
              {state.lastReason}
            </div>
          )}

          {state.phase === "HINT_AVAILABLE" && step && step.hints.length > 0 && (
            <ul className="lesson-hints" aria-label="Hints">
              {step.hints.slice(0, state.hintShown ? step.hints.length : 1).map((hint) => (
                <li key={hint}>{hint}</li>
              ))}
            </ul>
          )}
          {state.phase === "INCORRECT" && step && step.hints.length > 0 && (
            <button
              type="button"
              className="btn"
              onClick={() => setState((s) => transitionLesson(s, lesson, { type: "REQUEST_HINT" }))}
            >
              Show a hint
            </button>
          )}

          <div className="lesson-studio-controls">
            {state.phase === "DEMONSTRATING" && (
              <button
                type="button"
                className="btn"
                onClick={() => setState((s) => transitionLesson(s, lesson, { type: "REPLAY_STEP" }))}
              >
                Replay demonstration
              </button>
            )}
            {(state.phase === "DEMONSTRATING" ||
              state.phase === "INTRODUCTION" ||
              state.phase === "CORRECT") &&
              step?.narration && (
                <>
                  {narration.status === "speaking" ? (
                    <button type="button" className="btn" onClick={narration.pause}>
                      Pause narration
                    </button>
                  ) : narration.status === "paused" ? (
                    <button type="button" className="btn" onClick={narration.resume}>
                      Resume narration
                    </button>
                  ) : (
                    <button type="button" className="btn" onClick={narration.play}>
                      Play narration
                    </button>
                  )}
                  <button type="button" className="btn" onClick={narration.stop}>
                    Stop narration
                  </button>
                </>
              )}
            {state.phase === "CORRECT" && (
              <button
                type="button"
                className="btn primary"
                onClick={() => setState((s) => transitionLesson(s, lesson, { type: "ADVANCE" }))}
              >
                {state.stepIndex + 1 >= lesson.steps.length ? "Complete lesson" : "Next step"}
              </button>
            )}
            <button
              type="button"
              className="btn"
              onClick={() => setState((s) => transitionLesson(s, lesson, { type: "REPLAY_STEP" }))}
            >
              Replay step
            </button>
            {!state.completed && (
              <button
                type="button"
                className="btn"
                onClick={() => setState((s) => transitionLesson(s, lesson, { type: "EXIT" }))}
              >
                Exit lesson
              </button>
            )}
          </div>
        </div>

        <aside className="lesson-side-panel" aria-label="Lesson progress and steps">
          <ol className="lesson-step-list">
            {lesson.steps.map((s, i) => (
              <li
                key={s.id}
                className={
                  i < state.stepIndex ? "done" : i === state.stepIndex ? "current" : ""
                }
              >
                {i + 1}. {s.title}
              </li>
            ))}
          </ol>
          <div className="lesson-objectives">
            <h5>Objectives</h5>
            <ul>
              {lesson.objectives.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
