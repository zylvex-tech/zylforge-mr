import { useEffect } from "react";
import { Link } from "react-router-dom";
import { LEARNING_MODULES } from "../../domain/learningModules";
import {
  BADGE_LABELS,
  summarizeCompletion,
  useEducationProgress,
} from "../../domain/education/progressStore";
import { useLessonProgress } from "../../domain/learn/lessonProgress";
import { STUDIO_LESSONS } from "../../domain/learn/lessonCatalog";
import { useLearnProgress } from "../../domain/learn/learnProgressStore";
import { computePathCompletion } from "../../domain/learn/pathProgress";
import {
  ALL_MDF_COURSES,
  ALL_MDF_MODULES,
  ALL_MDF_PATHS,
} from "../../domain/learn/content/mechanicalDesignFoundations";

// My Progress — the real, persisted learning record for Education →
// EDU-003. Every number on this panel is computed from this device's two
// native-backed stores:
//
//   * education progress (modules completed, kernel tasks passed, badges)
//     — persisted via the `education_store_*` Tauri commands;
//   * Learn progress (lesson completion) — the same store ZylForge Learn
//     renders, powering the learning-path percentages here.
//
// Nothing is estimated: an empty store renders empty sections.

/** Human label for a persisted kernel task id (`moduleId:stepId`). */
export function kernelTaskLabel(taskId: string): string {
  const separator = taskId.indexOf(":");
  const moduleId = separator >= 0 ? taskId.slice(0, separator) : taskId;
  const stepId = separator >= 0 ? taskId.slice(separator + 1) : "";
  const module = LEARNING_MODULES.find((m) => m.id === moduleId);
  const moduleName = module?.title ?? moduleId;
  if (!stepId) return moduleName;
  const step = module?.steps.find((s) => s.id === stepId);
  return step ? `${moduleName} · ${step.title}` : `${moduleName} · ${stepId}`;
}

function MyProgressPanel() {
  const hydrated = useEducationProgress((s) => s.hydrated);
  const hydrate = useEducationProgress((s) => s.hydrate);
  const completedModuleIds = useEducationProgress((s) => s.completedModuleIds);
  const passedTaskIds = useEducationProgress((s) => s.passedTaskIds);
  const badges = useEducationProgress((s) => s.badges);

  const learnHydrated = useLearnProgress((s) => s.hydrated);
  const learnHydrate = useLearnProgress((s) => s.hydrate);
  const lessons = useLearnProgress((s) => s.lessons);

  useEffect(() => {
    if (!hydrated) void hydrate();
  }, [hydrated, hydrate]);
  useEffect(() => {
    if (!learnHydrated) void learnHydrate();
  }, [learnHydrated, learnHydrate]);

  const summary = summarizeCompletion(
    LEARNING_MODULES.map((m) => m.id),
    completedModuleIds,
  );
  const completedModules = LEARNING_MODULES.filter((m) => completedModuleIds.includes(m.id));
  const earnedBadges = badges.filter((b) => BADGE_LABELS[b]);

  return (
    <div className="progress-detail" aria-label="Detailed learning progress">
      <section className="screen-section">
        <h2 className="section-title">Module progress</h2>
        <p className="screen-domain">
          {summary.completed}/{summary.total} modules completed · persisted on this device
        </p>
        {completedModules.length === 0 ? (
          <div className="empty-state">
            <strong>No modules completed yet</strong>
            <span>Finish a module in the Module Library and it appears here.</span>
          </div>
        ) : (
          <div className="module-badges" aria-label="Completed modules">
            {completedModules.map((m) => (
              <span key={m.id} className="module-badge">
                ✓ {m.title}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="screen-section">
        <h2 className="section-title">Kernel task history</h2>
        {passedTaskIds.length === 0 ? (
          <div className="empty-state">
            <strong>No kernel-backed tasks passed yet</strong>
            <span>
              Hands-on steps pass only when the OCCT kernel&apos;s measurement matches — open a
              module&apos;s workbench step to record one.
            </span>
          </div>
        ) : (
          <ul className="progress-task-list" aria-label="Passed kernel-backed tasks">
            {passedTaskIds.map((taskId) => (
              <li key={taskId}>{kernelTaskLabel(taskId)}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="screen-section">
        <h2 className="section-title">Competency badges</h2>
        {earnedBadges.length === 0 ? (
          <div className="empty-state">
            <strong>No badges earned yet</strong>
            <span>Badges derive only from recorded achievement — never granted for free.</span>
          </div>
        ) : (
          <div className="module-badges" aria-label="Earned competency badges">
            {earnedBadges.map((badge) => (
              <span key={badge} className="module-badge">
                🏅 {BADGE_LABELS[badge]}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="screen-section">
        <h2 className="section-title">Learning path progress</h2>
        <div className="learn-paths-grid" aria-label="Learning paths">
          {ALL_MDF_PATHS.map((path) => {
            const completion = computePathCompletion(path, ALL_MDF_COURSES, ALL_MDF_MODULES, {
              lessons,
            });
            return (
              <Link
                key={path.id}
                to={`/app/learn/path/${path.slug}`}
                className="learn-path-card"
                aria-label={`Learning path: ${path.title}`}
              >
                <span className="learn-path-icon" aria-hidden="true">
                  {path.icon}
                </span>
                <span className="learn-path-title">{path.title}</span>
                <div className="learn-path-progress">
                  <div className="learn-progress-bar">
                    <div
                      className="learn-progress-fill"
                      style={{ width: `${completion.percent}%` }}
                    />
                  </div>
                  <span className="learn-progress-text">
                    {completion.percent}% complete · {completion.completed}/{completion.total}{" "}
                    lessons
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="screen-section" aria-label="Learning Studio progress">
        <h2 className="section-title">Learning Studio lessons</h2>
        {STUDIO_LESSONS.length === 0 ? (
          <p className="screen-domain">No Studio lessons are registered yet.</p>
        ) : (
          <div className="studio-progress-list">
            {STUDIO_LESSONS.map((lesson) => {
              const record = useLessonProgress((s2) => s2.byLessonId[lesson.id]);
              if (!record?.opened) {
                return (
                  <p key={lesson.id} className="screen-domain">
                    {lesson.title} — not started
                  </p>
                );
              }
              return (
                <div key={lesson.id} className="studio-progress-row">
                  <strong>{lesson.title}</strong>
                  <span className="studio-progress-chips">
                    <span className="studio-chip">opened</span>
                    {record.stepReached > 0 && (
                      <span className="studio-chip">reached step {record.stepReached + 1}</span>
                    )}
                    {record.validationPassed && <span className="studio-chip pass">validation passed</span>}
                    {record.completed && <span className="studio-chip pass">completed</span>}
                  </span>
                  {record.lastReason && !record.completed && (
                    <span className="studio-progress-reason">last check: {record.lastReason}</span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="screen-footnote">
        Progress is read from this device&apos;s persisted education and Learn stores. Percentages
        are computed from completed lessons — never estimates.
      </div>
    </div>
  );
}

export default MyProgressPanel;
