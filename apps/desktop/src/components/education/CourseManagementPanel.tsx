import { useEffect, useState } from "react";
import { LEARNING_MODULES } from "../../domain/learningModules";
import { STUDIO_LESSONS } from "../../domain/learn/lessonCatalog";
import {
  BADGE_LABELS,
  summarizeCompletion,
  useEducationProgress,
  type AuthoredCourse,
} from "../../domain/education/progressStore";

// Course Management — EDU-008. A course is a named set of selected learning
// modules authored on this device (local-first, persisted through the same
// native education store as learner progress). The progress shown per course
// and in the overview is computed from that persisted progress — on a single
// device that is this device's record, never an invented class-wide figure.

function CourseManagementPanel() {
  const hydrated = useEducationProgress((s) => s.hydrated);
  const hydrate = useEducationProgress((s) => s.hydrate);
  const courses = useEducationProgress((s) => s.courses);
  const completedModuleIds = useEducationProgress((s) => s.completedModuleIds);
  const badges = useEducationProgress((s) => s.badges);
  const createCourse = useEducationProgress((s) => s.createCourse);
  const updateCourse = useEducationProgress((s) => s.updateCourse);
  const deleteCourse = useEducationProgress((s) => s.deleteCourse);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [moduleIds, setModuleIds] = useState<string[]>([]);
  const [editing, setEditing] = useState<AuthoredCourse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) void hydrate();
  }, [hydrated, hydrate]);

  function resetForm(): void {
    setName("");
    setDescription("");
    setModuleIds([]);
    setEditing(null);
    setError(null);
  }

  function toggleModule(moduleId: string): void {
    setModuleIds((current) =>
      current.includes(moduleId)
        ? current.filter((id) => id !== moduleId)
        : [...current, moduleId],
    );
  }

  function onSubmit(event: React.FormEvent): void {
    event.preventDefault();
    try {
      if (editing) {
        updateCourse(editing.id, { name, description, moduleIds });
      } else {
        createCourse({ name, description, moduleIds });
      }
      resetForm();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }

  function startEdit(course: AuthoredCourse): void {
    setEditing(course);
    setName(course.name);
    setDescription(course.description);
    setModuleIds(course.moduleIds);
    setError(null);
  }

  const earnedBadges = badges.filter((badge) => BADGE_LABELS[badge]);
  const overall = summarizeCompletion(
    LEARNING_MODULES.map((m) => m.id),
    completedModuleIds,
  );
  const overallPercent =
    overall.total > 0 ? Math.round((overall.completed / overall.total) * 100) : 0;

  return (
    <div className="progress-detail" aria-label="Course management">
      <section className="screen-section">
        <h2 className="section-title">{editing ? "Edit course" : "Create a course"}</h2>
        <form className="education-form" onSubmit={onSubmit}>
          <label className="field-label" htmlFor="course-name">
            Course name
          </label>
          <input
            id="course-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Intro to Mechanical Design"
          />

          <label className="field-label" htmlFor="course-description">
            Description
          </label>
          <input
            id="course-description"
            type="text"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="What this course covers"
          />

          <span className="field-label">
            Learning modules ({moduleIds.length} selected)
          </span>
          <div className="course-module-picker" role="group" aria-label="Select learning modules">
            {LEARNING_MODULES.map((module) => (
              <label key={module.id} className="course-module-option">
                <input
                  type="checkbox"
                  checked={moduleIds.includes(module.id)}
                  onChange={() => toggleModule(module.id)}
                />
                {module.title}
              </label>
            ))}
          </div>

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}

          <div className="form-actions">
            {editing ? (
              <button type="button" className="btn ghost" onClick={resetForm}>
                Cancel edit
              </button>
            ) : null}
            <button type="submit" className="btn primary">
              {editing ? "Save course" : "Create course"}
            </button>
          </div>
        </form>
      </section>

      <section className="screen-section">
        <h2 className="section-title">Progress overview</h2>
        <p className="screen-domain" aria-label="Overall completion">
          {overallPercent}% complete · {overall.completed}/{overall.total} modules ·{" "}
          {earnedBadges.length} badges earned (this device&apos;s recorded progress)
        </p>
        {/* Learning Studio lessons (education overhaul): the stable assignment
            targets. Lecturers reference these IDs when directing students to a
            lesson; students open the lesson from the Education landing and
            their validation/completion progress is recorded per lesson id. */}
        <div className="studio-lesson-assignments" aria-label="Learning Studio lessons available for assignment">
          <span className="field-label">Learning Studio lessons (assignable by ID)</span>
          <ul className="studio-lesson-list">
            {STUDIO_LESSONS.map((lesson) => (
              <li key={lesson.id} className="studio-lesson-row">
                <span className="studio-lesson-title">{lesson.title}</span>
                <code className="studio-lesson-id">{lesson.id}</code>
                <span className="studio-lesson-meta">~{lesson.estimatedMinutes} min</span>
              </li>
            ))}
          </ul>
        </div>
        {courses.length === 0 ? (
          <div className="empty-state">
            <strong>No courses yet</strong>
            <span>
              Create a course above and it appears here with live completion computed from
              recorded module progress.
            </span>
          </div>
        ) : (
          <div className="course-list" aria-label="Created courses">
            {courses.map((course) => {
              const completion = summarizeCompletion(course.moduleIds, completedModuleIds);
              const percent =
                completion.total > 0
                  ? Math.round((completion.completed / completion.total) * 100)
                  : 0;
              return (
                <article key={course.id} className="course-card" aria-label={`Course: ${course.name}`}>
                  <div className="course-card-head">
                    <h3 className="course-card-title">{course.name}</h3>
                    <div className="course-card-actions">
                      <button
                        type="button"
                        className="btn ghost"
                        onClick={() => startEdit(course)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn ghost"
                        onClick={() => deleteCourse(course.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  {course.description ? (
                    <p className="course-card-desc">{course.description}</p>
                  ) : null}
                  <div className="learn-progress-bar" aria-hidden="true">
                    <div className="learn-progress-fill" style={{ width: `${percent}%` }} />
                  </div>
                  <span className="learn-progress-text">
                    {completion.completed}/{completion.total} modules complete ({percent}%)
                  </span>
                  <div className="course-module-chips">
                    {course.moduleIds.length === 0 ? (
                      <span className="module-tag">No modules selected</span>
                    ) : (
                      course.moduleIds.map((moduleId) => {
                        const module = LEARNING_MODULES.find((m) => m.id === moduleId);
                        const done = completedModuleIds.includes(moduleId);
                        return (
                          <span
                            key={moduleId}
                            className={`module-tag${done ? " module-tag-done" : ""}`}
                          >
                            {done ? "✓ " : ""}
                            {module?.title ?? moduleId}
                          </span>
                        );
                      })
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <div className="screen-footnote">
        Courses are stored in this device&apos;s local-first education store — no hosted
        backend is involved. Completion percentages are computed from recorded module
        progress, never estimated. Student enrollment remains planned (no cross-device
        roster backend exists yet).
      </div>
    </div>
  );
}

export default CourseManagementPanel;
