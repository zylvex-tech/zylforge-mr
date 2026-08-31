import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  LEARNING_MODULES,
  checkKernelTask,
  checkQuizAnswer,
  checkVerification,
  type KernelTask,
  type LearningModule,
} from "../../domain/learningModules";
import ThreeViewport from "../viewport/ThreeViewport";
import { viewportActions } from "../../store/useViewportStore";
import {
  loadSampleShape,
  planAndExecute,
  provenanceFromExecution,
} from "../../services/ipcGeometryService";
import { errorMessage, isTauriRuntime } from "../../domain/ai/runtime";
import { BADGE_LABELS, useEducationProgress } from "../../domain/education/progressStore";

// Interactive module player: step-by-step progression with a worked example, a
// self-check quiz, and — for hands-on steps — a KERNEL-BACKED task that runs the
// real OCCT worker in the live viewport. A hands-on step only advances when the
// kernel's own measurement matches the expectation; nothing is faked or typed.
// Completed modules, passed tasks, and earned badges persist natively.

type TaskState = {
  running: boolean;
  result: ReturnType<typeof checkKernelTask> | null;
  error: string | null;
};

const IDLE_TASK: TaskState = { running: false, result: null, error: null };

function ModulePlayer() {
  const { moduleId } = useParams<{ moduleId: string }>();
  const module: LearningModule | undefined = useMemo(
    () => (moduleId ? moduleByIdOrNull(moduleId) : undefined),
    [moduleId],
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [verificationValues, setVerificationValues] = useState<Record<string, string>>({});
  const [taskState, setTaskState] = useState<TaskState>(IDLE_TASK);

  // Persisted learner progress (completed modules, passed tasks, badges).
  const hydrated = useEducationProgress((s) => s.hydrated);
  const hydrate = useEducationProgress((s) => s.hydrate);
  const badges = useEducationProgress((s) => s.badges);
  const markTaskPassed = useEducationProgress((s) => s.markTaskPassed);
  const markModuleCompleted = useEducationProgress((s) => s.markModuleCompleted);
  const hasPassedTask = useEducationProgress((s) => s.hasPassedTask);
  const isModuleCompleted = useEducationProgress((s) => s.isModuleCompleted);

  useEffect(() => {
    if (!hydrated) void hydrate();
  }, [hydrated, hydrate]);

  // A fresh task run per step: reset the transient result when the step changes.
  useEffect(() => setTaskState(IDLE_TASK), [stepIndex, moduleId]);

  if (!module) {
    return (
      <div className="screen">
        <div className="empty-state" style={{ padding: "60px 20px" }}>
          <strong>Module not found</strong>
          <span>The module “{moduleId}” is not in the local catalog.</span>
          <Link to="/app/education" className="primary-cta" style={{ marginTop: 12 }}>← Back to modules</Link>
        </div>
      </div>
    );
  }

  const current = module;
  const activeStep = current.steps[stepIndex];
  const lastStep = stepIndex >= current.steps.length - 1;
  const answeredQuizCount = current.quiz.filter((q) => quizAnswers[q.id] !== undefined).length;
  const correctQuizCount = current.quiz.filter((q) => {
    const selected = quizAnswers[q.id];
    if (selected === undefined) return false;
    return checkQuizAnswer(current.id, q.id, selected)?.correct === true;
  }).length;

  const activeTaskPassed = activeStep.kernelTask ? hasPassedTask(current.id, activeStep.id) : true;
  const taskSteps = current.steps.filter((s) => s.kernelTask);
  const allTasksPassed = taskSteps.every((s) => hasPassedTask(current.id, s.id));
  const moduleComplete = isModuleCompleted(current.id);
  const earnedBadges = badges.filter((b) => BADGE_LABELS[b]);

  function verificationForStep(stepId: string): ReturnType<typeof checkVerification> | null {
    const raw = verificationValues[stepId];
    if (raw === undefined || raw.trim() === "") return null;
    const value = Number(raw);
    if (!Number.isFinite(value)) return null;
    return checkVerification(current.id, stepId, value);
  }

  async function runKernelTask(step: { id: string; kernelTask: KernelTask }): Promise<void> {
    const task = step.kernelTask;
    if (!isTauriRuntime()) {
      setTaskState({
        running: false,
        result: null,
        error:
          "This hands-on task runs the real OCCT kernel — open the ZylForge desktop app to build and measure the geometry.",
      });
      return;
    }
    setTaskState({ running: true, result: null, error: null });
    try {
      let shape;
      if (task.kind === "load-sample") {
        shape = await loadSampleShape();
        viewportActions.confirm(shape, null);
      } else {
        const execution = await planAndExecute(
          `create a ${task.dims.dxMm}x${task.dims.dyMm}x${task.dims.dzMm} box`,
        );
        shape = execution.shape;
        viewportActions.confirm(execution.shape, provenanceFromExecution(execution));
      }
      const result = checkKernelTask(task, shape);
      setTaskState({ running: false, result, error: null });
      if (result.passed) markTaskPassed(current.id, step.id);
    } catch (error) {
      setTaskState({ running: false, result: null, error: errorMessage(error) });
    }
  }

  return (
    <div className="screen">
      <div className="module-player">
        <div className="module-player-head">
          <div>
            <p className="screen-domain">
              <Link to="/app/education" style={{ color: "inherit" }}>Education</Link> · {current.level}
            </p>
            <h2 className="screen-title">{current.title}</h2>
          </div>
          <div className="module-head-status">
            {moduleComplete && <span className="module-tag module-tag-complete">✓ Completed</span>}
            <span className="module-tag">{current.minutes} min</span>
          </div>
        </div>

        {earnedBadges.length > 0 && (
          <div className="module-badges" aria-label="Earned competency badges">
            {earnedBadges.map((badge) => (
              <span key={badge} className="module-badge" title="Earned from real, recorded achievement">
                🏅 {BADGE_LABELS[badge]}
              </span>
            ))}
          </div>
        )}

        <div className="module-step-list">
          {current.steps.map((moduleStep, index) => {
            const verification = verificationForStep(moduleStep.id);
            const taskDone = moduleStep.kernelTask ? hasPassedTask(current.id, moduleStep.id) : false;
            const complete = index < stepIndex || verification?.correct === true || taskDone;
            const active = index === stepIndex;
            return (
              <div
                key={moduleStep.id}
                className={`module-step-item${active ? " active" : ""}${complete ? " complete" : ""}`}
              >
                <button
                  type="button"
                  className="module-step-head"
                  onClick={() => setStepIndex(index)}
                  aria-expanded={active}
                >
                  <span className="module-step-number">{index + 1}</span>
                  <span className="module-step-title">{moduleStep.title}</span>
                  {moduleStep.kernelTask && <span className="module-step-tag">hands-on</span>}
                </button>
                {active && (
                  <div className="module-step-body">
                    <p className="module-concept">{moduleStep.concept}</p>
                    {moduleStep.example && <pre className="module-example">{moduleStep.example}</pre>}

                    {moduleStep.verification && (
                      <div className="module-verification">
                        <span className="module-verification-prompt">Verify: {moduleStep.verification.prompt}</span>
                        <div className="verification-row">
                          <input
                            className="verification-input"
                            type="number"
                            value={verificationValues[moduleStep.id] ?? ""}
                            onChange={(event) =>
                              setVerificationValues((prev) => ({ ...prev, [moduleStep.id]: event.target.value }))
                            }
                            placeholder="your answer"
                            aria-label={`Answer for ${moduleStep.title}`}
                          />
                          <span className="verification-unit">{moduleStep.verification.unit}</span>
                          {verification && (
                            <span className={`verification-result ${verification.correct ? "correct" : "wrong"}`}>
                              {verification.correct ? "✓ Correct" : `✗ Expected ${verification.expected} ${verification.unit} (±${verification.tolerance})`}
                            </span>
                          )}
                        </div>
                        <span className="verification-hint">{moduleStep.verification.hint}</span>
                      </div>
                    )}

                    {moduleStep.kernelTask && (
                      <KernelTaskPanel
                        task={moduleStep.kernelTask}
                        state={taskState}
                        passed={taskDone}
                        onRun={() => void runKernelTask({ id: moduleStep.id, kernelTask: moduleStep.kernelTask! })}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {lastStep && (
          <section className="module-quiz section-block">
            <div className="section-block-head">
              <h3 className="section-block-title">Self-check quiz</h3>
              <span className="module-score">
                {answeredQuizCount}/{current.quiz.length} answered · {correctQuizCount} correct
              </span>
            </div>
            <div className="section-block-body">
              <p className="module-quiz-sub">
                Answer each question to verify your understanding. Feedback is instant.
              </p>
              {current.quiz.map((question) => {
                const selected = quizAnswers[question.id];
                const result = selected !== undefined ? checkQuizAnswer(current.id, question.id, selected) : null;
                return (
                  <div className="quiz-question" key={question.id}>
                    <p className="quiz-question-prompt">{question.prompt}</p>
                    <div className="quiz-options">
                      {question.options.map((option, optionIndex) => {
                        let className = "quiz-option";
                        if (selected !== undefined) {
                          if (optionIndex === question.correctIndex) className += " correct";
                          else if (optionIndex === selected) className += " wrong";
                        }
                        return (
                          <button
                            key={optionIndex}
                            type="button"
                            className={className}
                            disabled={selected !== undefined}
                            onClick={() => setQuizAnswers((prev) => ({ ...prev, [question.id]: optionIndex }))}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                    {result && (
                      <p className="quiz-feedback">
                        <strong className={result.correct ? "correct" : "wrong"}>
                          {result.correct ? "Correct." : "Not quite."}
                        </strong>{" "}
                        {result.explanation}
                      </p>
                    )}
                  </div>
                );
              })}

              {taskSteps.length > 0 && !allTasksPassed && (
                <p className="module-complete-gate">
                  Complete every hands-on task above (verified by the kernel) to finish this module.
                </p>
              )}
              {!moduleComplete ? (
                <button
                  type="button"
                  className="btn primary"
                  disabled={taskSteps.length > 0 && !allTasksPassed}
                  onClick={() => markModuleCompleted(current.id)}
                >
                  Complete module
                </button>
              ) : (
                <p className="module-complete-done">✓ Module completed — progress saved.</p>
              )}
            </div>
          </section>
        )}

        <div className="module-navigation">
          <button
            type="button"
            className="btn"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((index) => Math.max(0, index - 1))}
          >
            ← Previous
          </button>
          <Link to="/app/education" className="btn ghost">Back to modules</Link>
          {!lastStep ? (
            <button
              type="button"
              className="btn primary"
              disabled={!activeTaskPassed}
              title={activeTaskPassed ? undefined : "Complete this hands-on task to continue"}
              onClick={() => setStepIndex((index) => index + 1)}
            >
              Next step →
            </button>
          ) : (
            <button type="button" className="btn primary" onClick={() => setStepIndex(0)}>
              Restart module
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// Hands-on kernel task: an embedded live viewport plus the real run control. The
// step is proven only by the kernel's own measurement (checkKernelTask), never
// by a typed answer.
function KernelTaskPanel({
  task,
  state,
  passed,
  onRun,
}: {
  task: KernelTask;
  state: TaskState;
  passed: boolean;
  onRun: () => void;
}) {
  const runLabel = task.kind === "load-sample" ? "Load sample solid" : "Build the box";
  const metricLabel: Record<string, string> = {
    volume_mm3: "Volume",
    area_mm2: "Surface area",
    face_count: "Faces",
    edge_count: "Edges",
  };
  const unit = task.expect.metric === "volume_mm3" ? " mm³" : task.expect.metric === "area_mm2" ? " mm²" : "";

  return (
    <div className="module-kernel-task">
      <div className="module-kernel-task-head">
        <span className="module-kernel-task-prompt">🛠 {task.prompt}</span>
        {passed && <span className="module-kernel-task-badge">✓ Verified by the kernel</span>}
      </div>

      <div className="module-kernel-viewport">
        <ThreeViewport className="module-viewport" />
      </div>

      <div className="module-kernel-task-controls">
        <button type="button" className="btn primary" onClick={onRun} disabled={state.running}>
          {state.running ? "Running in the OCCT worker…" : runLabel}
        </button>
        <span className="module-kernel-task-expect">
          Kernel must measure {metricLabel[task.expect.metric]} = {task.expect.expected}
          {unit}
          {task.expect.tolerance > 0 ? ` (±${task.expect.tolerance})` : ""}
        </span>
      </div>

      {state.result && (
        <p className={`module-kernel-task-result ${state.result.passed ? "correct" : "wrong"}`}>
          {state.result.passed ? "✓ " : "✗ "}
          Kernel measured {metricLabel[state.result.metric]} = {round(state.result.actual)}
          {unit}
          {state.result.passed
            ? " — matches. Step verified."
            : ` — expected ${state.result.expected}${unit}. Adjust and re-run.`}
        </p>
      )}
      {state.error && (
        <p className="module-kernel-task-result wrong" role="alert">
          {state.error}
        </p>
      )}
      <span className="module-kernel-task-hint">{task.hint}</span>
    </div>
  );
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function moduleByIdOrNull(id: string): LearningModule | undefined {
  return LEARNING_MODULES.find((m) => m.id === id);
}

export default ModulePlayer;
