// LessonPicker — the Learning Studio's lesson catalog (Wave I-2.1).
//
// Lists every STUDIO_LESSON from the catalog with its real, locally-persisted
// progress (opened / in-progress / completed) and links into the per-lesson
// route. Prerequisites are shown honestly — a lesson with an unmet
// prerequisite is still openable (the studio teaches what it needs), but the
// dependency is visible instead of hidden.

import { useEffect } from "react";
import { Link } from "react-router-dom";
import { STUDIO_LESSONS } from "../../domain/learn/lessonCatalog";
import { useLessonProgress } from "../../domain/learn/lessonProgress";

function progressLabel(completed: boolean, opened: boolean, stepReached: number): string {
  if (completed) return "Completed";
  if (opened) return `In progress — step ${stepReached + 1}`;
  return "Not started";
}

export function LessonPicker() {
  const progress = useLessonProgress();
  const hydrated = progress.hydrated;
  const hydrate = progress.hydrate;

  useEffect(() => {
    if (!hydrated) hydrate();
  }, [hydrated, hydrate]);

  return (
    <ul className="lesson-picker" aria-label="Studio lessons">
      {STUDIO_LESSONS.map((lesson, index) => {
        const p = progress.byLessonId[lesson.id];
        const completed = p?.completed ?? false;
        return (
          <li key={lesson.id} className={`lesson-picker-card${completed ? " done" : ""}`}>
            <div className="lesson-picker-main">
              <span className="lesson-picker-index">{index + 1}</span>
              <div>
                <h3 className="lesson-picker-title">
                  <Link to={`/app/education/lesson/${lesson.id}`}>{lesson.title}</Link>
                </h3>
                <p className="lesson-picker-desc">{lesson.description}</p>
                <p className="lesson-picker-meta">
                  {lesson.estimatedMinutes} min · {lesson.steps.length} steps ·{" "}
                  {progressLabel(completed, p?.opened ?? false, p?.stepReached ?? 0)}
                  {lesson.prerequisites.length > 0 && (
                    <> · after: {lesson.prerequisites.join(", ")}</>
                  )}
                </p>
              </div>
            </div>
            <Link className="btn primary lesson-picker-open" to={`/app/education/lesson/${lesson.id}`}>
              {completed ? "Replay" : p?.opened ? "Resume" : "Start"}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default LessonPicker;
