import { useEffect } from "react";
import { Link } from "react-router-dom";
import { LEARNING_MODULES, type LearningModule } from "../../domain/learningModules";
import {
  BADGE_LABELS,
  summarizeCompletion,
  useEducationProgress,
} from "../../domain/education/progressStore";

// The education landing hub: a real library of interactive learning modules.
// Each card links to the module player at /app/education/modules/:id and shows
// the learner's real, persisted completion state.

export function moduleIcon(module: LearningModule): string {
  switch (module.id) {
    case "cad-sketching-primitives":
      return "📐";
    case "step-import-inspection":
      return "📦";
    case "dimensioning-gdt":
      return "📏";
    case "materials-selection":
      return "🧪";
    case "machining-feeds-speeds":
      return "⚙️";
    default:
      return "🌊";
  }
}

export function ModuleGrid() {
  const completedModuleIds = useEducationProgress((s) => s.completedModuleIds);
  return (
    <div className="module-library">
      {LEARNING_MODULES.map((module) => {
        const completed = completedModuleIds.includes(module.id);
        const hasHandsOn = module.steps.some((s) => s.kernelTask);
        return (
          <Link
            key={module.id}
            to={`/app/education/modules/${module.id}`}
            className={`module-card${completed ? " is-complete" : ""}`}
          >
            <span className="module-card-icon" aria-hidden="true">{moduleIcon(module)}</span>
            <h3 className="module-card-title">
              {module.title}
              {completed && <span className="module-card-check" title="Completed">✓</span>}
            </h3>
            <p className="module-card-desc">{module.description}</p>
            <div className="module-card-meta">
              <span className={`module-tag level-${module.level}`}>{module.level}</span>
              <span className="module-tag">{module.steps.length} steps</span>
              <span className="module-tag">{module.quiz.length} quiz</span>
              {hasHandsOn && <span className="module-tag module-tag-handson">hands-on</span>}
              <span className="module-tag">{module.minutes} min</span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

function ModuleLibrary() {
  const hydrated = useEducationProgress((s) => s.hydrated);
  const hydrate = useEducationProgress((s) => s.hydrate);
  const completedModuleIds = useEducationProgress((s) => s.completedModuleIds);
  const badges = useEducationProgress((s) => s.badges);

  useEffect(() => {
    if (!hydrated) void hydrate();
  }, [hydrated, hydrate]);

  const summary = summarizeCompletion(
    LEARNING_MODULES.map((m) => m.id),
    completedModuleIds,
  );
  const earnedBadges = badges.filter((b) => BADGE_LABELS[b]);

  return (
    <div className="screen">
      <header className="screen-head">
        <div className="screen-head-title">
          <span className="screen-icon" aria-hidden="true">🎓</span>
          <div>
            <h1 className="screen-title">Education</h1>
            <p className="screen-domain">Interactive engineering modules · local-first</p>
          </div>
        </div>
        <span className="connection-badge connected">
          <span className="dot" />
          {summary.completed}/{summary.total} modules completed
        </span>
      </header>

      <p className="screen-intro">
        Real, interactive learning material: numbered steps, worked examples with real numbers,
        self-check quizzes, and — on hands-on steps — a kernel-backed exercise that builds or loads
        real geometry in the live viewport and only advances when the OCCT kernel's own measurement
        matches. Every module runs locally and your progress is saved on this device.
      </p>

      {earnedBadges.length > 0 && (
        <div className="module-badges" aria-label="Earned competency badges">
          {earnedBadges.map((badge) => (
            <span key={badge} className="module-badge" title="Earned from real, recorded achievement">
              🏅 {BADGE_LABELS[badge]}
            </span>
          ))}
        </div>
      )}

      <ModuleGrid />
    </div>
  );
}

export default ModuleLibrary;
