import { useEffect, useState } from "react";
import { LEARNING_MODULES } from "../../domain/learningModules";
import { useEducationProgress, type LessonStep } from "../../domain/education/progressStore";

// Lesson Creation — EDU-009. A lesson combines selected learning modules and
// custom note steps into an ordered sequence, authored and stored on this
// device (local-first education store). "Custom steps" here are honest note
// steps: kernel-backed task authoring and assessment rubrics remain planned
// capabilities, labelled as such in the registry.

/** Readable label for a single step in a lesson sequence. */
export function lessonStepLabel(step: LessonStep): string {
  if (step.kind === "note") return step.text;
  const module = LEARNING_MODULES.find((m) => m.id === step.moduleId);
  return module ? `Module: ${module.title}` : `Module: ${step.moduleId}`;
}

function LessonBuilderPanel() {
  const hydrated = useEducationProgress((s) => s.hydrated);
  const hydrate = useEducationProgress((s) => s.hydrate);
  const lessons = useEducationProgress((s) => s.lessons);
  const courses = useEducationProgress((s) => s.courses);
  const createLesson = useEducationProgress((s) => s.createLesson);
  const deleteLesson = useEducationProgress((s) => s.deleteLesson);

  const [title, setTitle] = useState("");
  const [courseId, setCourseId] = useState("");
  const [steps, setSteps] = useState<LessonStep[]>([]);
  const [noteDraft, setNoteDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) void hydrate();
  }, [hydrated, hydrate]);

  function addModuleStep(moduleId: string): void {
    if (!moduleId) return;
    setSteps((current) => [...current, { kind: "module", moduleId }]);
  }

  function addNoteStep(event: React.FormEvent): void {
    event.preventDefault();
    const text = noteDraft.trim();
    if (!text) return;
    setSteps((current) => [...current, { kind: "note", text }]);
    setNoteDraft("");
  }

  function removeStep(index: number): void {
    setSteps((current) => current.filter((_, i) => i !== index));
  }

  function moveStep(index: number, delta: number): void {
    setSteps((current) => {
      const target = index + delta;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function onSubmit(event: React.FormEvent): void {
    event.preventDefault();
    try {
      createLesson({ title, courseId: courseId || null, steps });
      setTitle("");
      setCourseId("");
      setSteps([]);
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }

  return (
    <div className="progress-detail" aria-label="Lesson builder">
      <section className="screen-section">
        <h2 className="section-title">Build a lesson</h2>
        <form className="education-form" onSubmit={onSubmit}>
          <label className="field-label" htmlFor="lesson-title">
            Lesson title
          </label>
          <input
            id="lesson-title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. First solid: box to bracket"
          />

          <label className="field-label" htmlFor="lesson-course">
            Parent course (optional)
          </label>
          <select
            id="lesson-course"
            value={courseId}
            onChange={(event) => setCourseId(event.target.value)}
          >
            <option value="">No course (free-standing lesson)</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.name}
              </option>
            ))}
          </select>

          <label className="field-label" htmlFor="lesson-module-step">
            Add a module step
          </label>
          <select
            id="lesson-module-step"
            value=""
            onChange={(event) => {
              addModuleStep(event.target.value);
              event.target.value = "";
            }}
          >
            <option value="">Choose a learning module…</option>
            {LEARNING_MODULES.map((module) => (
              <option key={module.id} value={module.id}>
                {module.title}
              </option>
            ))}
          </select>

          <label className="field-label" htmlFor="lesson-note-step">
            Add a custom note step
          </label>
          <div className="inline-form">
            <input
              id="lesson-note-step"
              type="text"
              value={noteDraft}
              onChange={(event) => setNoteDraft(event.target.value)}
              placeholder="e.g. Measure the fillet radius and record it"
            />
            <button type="button" className="btn" onClick={addNoteStep}>
              Add note
            </button>
          </div>

          {steps.length === 0 ? (
            <div className="empty-state">
              <strong>No steps yet</strong>
              <span>Add at least one module or note step before creating the lesson.</span>
            </div>
          ) : (
            <ol className="lesson-step-list" aria-label="Lesson steps">
              {steps.map((step, index) => (
                <li key={`${step.kind}-${index}`} className="lesson-step-item">
                  <span className="lesson-step-text">{lessonStepLabel(step)}</span>
                  <span className="lesson-step-actions">
                    <button
                      type="button"
                      className="btn ghost"
                      aria-label={`Move step ${index + 1} up`}
                      disabled={index === 0}
                      onClick={() => moveStep(index, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="btn ghost"
                      aria-label={`Move step ${index + 1} down`}
                      disabled={index === steps.length - 1}
                      onClick={() => moveStep(index, 1)}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="btn ghost"
                      aria-label={`Remove step ${index + 1}`}
                      onClick={() => removeStep(index)}
                    >
                      Remove
                    </button>
                  </span>
                </li>
              ))}
            </ol>
          )}

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}

          <div className="form-actions">
            <button type="submit" className="btn primary" disabled={steps.length === 0}>
              Create lesson
            </button>
          </div>
        </form>
      </section>

      <section className="screen-section">
        <h2 className="section-title">Created lessons</h2>
        {lessons.length === 0 ? (
          <div className="empty-state">
            <strong>No lessons yet</strong>
            <span>Lessons you build above appear here as an ordered step sequence.</span>
          </div>
        ) : (
          <div className="lesson-list" aria-label="Created lessons">
            {lessons.map((lesson) => {
              const parent = courses.find((course) => course.id === lesson.courseId);
              return (
                <article key={lesson.id} className="course-card" aria-label={`Lesson: ${lesson.title}`}>
                  <div className="course-card-head">
                    <h3 className="course-card-title">{lesson.title}</h3>
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() => deleteLesson(lesson.id)}
                    >
                      Delete
                    </button>
                  </div>
                  <p className="course-card-desc">
                    {parent ? `Course: ${parent.name}` : "Free-standing lesson"} ·{" "}
                    {lesson.steps.length} step{lesson.steps.length === 1 ? "" : "s"}
                  </p>
                  <ol className="lesson-step-list" aria-label={`Steps of ${lesson.title}`}>
                    {lesson.steps.map((step, index) => (
                      <li key={`${step.kind}-${index}`} className="lesson-step-item">
                        <span className="lesson-step-text">{lessonStepLabel(step)}</span>
                      </li>
                    ))}
                  </ol>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <div className="screen-footnote">
        Lessons are stored on this device through the local-first education store. Custom
        steps are notes you author; kernel-backed task authoring and assessment rubrics
        remain planned capabilities and are not claimed here.
      </div>
    </div>
  );
}

export default LessonBuilderPanel;
