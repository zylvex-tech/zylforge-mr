// ZylForge Learn — learning path view page.
//
// Shows courses and modules within a learning path, with progress.

import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useLearnProgress } from "../../domain/learn/learnProgressStore";
import type { Course, Module } from "../../domain/learn/learnModel";
import {
  ALL_MDF_COURSES,
  ALL_MDF_MODULES,
  ALL_MDF_PATHS,
} from "../../domain/learn/content/mechanicalDesignFoundations";

function LearnPathView() {
  const { pathSlug } = useParams<{ pathSlug: string }>();
  const path = ALL_MDF_PATHS.find((p) => p.slug === pathSlug);

  const hydrated = useLearnProgress((s) => s.hydrated);
  const hydrate = useLearnProgress((s) => s.hydrate);
  const completedLessons = useLearnProgress((s) => s.lessons);

  useEffect(() => {
    if (!hydrated) void hydrate();
  }, [hydrated, hydrate]);

  if (!path) {
    return (
      <div className="learn-error">
        <h1>Learning path not found</h1>
        <p>The requested learning path does not exist.</p>
      </div>
    );
  }

  const courses = path.courseIds
    .map((cid) => ALL_MDF_COURSES.find((c) => c.id === cid))
    .filter((c): c is Course => !!c);

  return (
    <div className="learn-path-view">
      <header className="path-header">
        <Link to="/app/learn" className="path-back-link">← ZylForge Learn</Link>
        <h1 className="path-title">{path.icon} {path.title}</h1>
        <p className="path-description">{path.description}</p>
        <span className="path-meta">~{path.estimatedMinutes} min · {courses.length} courses</span>
      </header>

      <div className="path-courses">
        {courses.map((course) => {
          const modules = course.moduleIds
            .map((mid) => ALL_MDF_MODULES.find((m) => m.id === mid))
            .filter((m): m is Module => !!m);
          const totalLessons = modules.reduce<number>((sum, m) => sum + m.lessonIds.length, 0);
          const completedInCourse = modules.reduce<number>((sum, m) => {
            return sum + m.lessonIds.filter((lid) => completedLessons[lid]?.completed).length;
          }, 0);
          const pct = totalLessons > 0 ? Math.round((completedInCourse / totalLessons) * 100) : 0;

          return (
            <div key={course.id} className="path-course-card">
              <h2 className="course-title">{course.title}</h2>
              <p className="course-description">{course.description}</p>
              <div className="course-progress">
                <div className="learn-progress-bar">
                  <div className="learn-progress-fill" style={{ width: `${pct}%` }} />
                </div>
                <span className="learn-progress-text">{completedInCourse}/{totalLessons} lessons · {pct}%</span>
              </div>
              <div className="course-modules">
                {modules.map((mod) => {
                  if (!mod) return null;
                  return (
                    <div key={mod.id} className="module-card">
                      <h3 className="module-title">{mod.title}</h3>
                      <p className="module-description">{mod.description}</p>
                      <div className="module-lessons">
                        {mod.lessonIds.map((lid) => {
                          const isCompleted = completedLessons[lid]?.completed;
                          return (
                            <Link
                              key={lid}
                              to={`/app/learn/lesson/${lid}`}
                              className={`module-lesson-link ${isCompleted ? "completed" : ""}`}
                            >
                              {isCompleted ? "✓" : "○"} {lid.replace("lesson-", "").replace(/-/g, " ")}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default LearnPathView;
