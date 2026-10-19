import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useExperience } from "../../contexts/ExperienceContext";
import { LEARNING_MODULES } from "../../domain/learningModules";
import { ModuleGrid } from "../../components/education/ModuleLibrary";
import { LessonStudio } from "../../components/education/LessonStudio";
import { FIRST_LESSON } from "../../domain/learn/lessons/firstConcentricCircles";
import {
  BADGE_LABELS,
  summarizeCompletion,
  useEducationProgress,
} from "../../domain/education/progressStore";

// ZylForge Education landing (/app/education) — a real learning hub built from
// the local learningModules catalog: interactive modules with steps, worked
// examples, quizzes, and verification exercises. The live OCCT workbench stays
// one click away for the hands-on 3D step.

function LearningExperience() {
  const { experience } = useExperience();
  const level = experience.mode;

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
    <div className="learning-experience">
      <header className="learning-hero">
        <div>
          <h1 className="screen-title">Education</h1>
          <p className="screen-domain">Interactive engineering modules · local-first</p>
        </div>
        <div className="learning-hero-meta">
          <span className="connection-badge connected">
            <span className="dot" />
            {summary.completed}/{summary.total} modules completed
          </span>
          <span className="cc-chip" title="Experience mode shapes presentation, never authorization.">
            Presentation: {level}
          </span>
        </div>
      </header>

      {earnedBadges.length > 0 && (
        <div className="module-badges" aria-label="Earned competency badges">
          {earnedBadges.map((badge) => (
            <span key={badge} className="module-badge" title="Earned from real, recorded achievement">
              🏅 {BADGE_LABELS[badge]}
            </span>
          ))}
        </div>
      )}

      <p className="screen-intro">
        Real, interactive learning material — not a Help subsection. Each module has numbered
        steps, a worked example with real numbers, a self-check quiz with answer keys, and a
        verification exercise that checks your computed answer. Everything runs locally.
      </p>

      <section className="screen-section" aria-label="Learning Studio">
        <h2 className="section-title">Learning Studio</h2>
        <p className="screen-domain">
          Guided interactive lessons validated against your real sketch — your work in the Sketch
          workbench is checked live here.
        </p>
        <LessonStudio lesson={FIRST_LESSON} />
      </section>

      <section className="screen-section">
        <h2 className="section-title">Module library</h2>
        <ModuleGrid />
      </section>

      <section className="section-block" style={{ marginTop: 16 }}>
        <div className="section-block-head">
          <h2 className="section-block-title">Hands-on 3D step</h2>
          <span className="status-pill ok">live</span>
        </div>
        <div className="section-block-body">
          <p className="screen-domain" style={{ marginBottom: 8 }}>
            The 3D model step uses the same OCCT workbench as the Engineering Command Center.
          </p>
          <Link to="/app/engineering/workbench" className="primary-cta">
            Open the live workbench →
          </Link>
        </div>
      </section>
    </div>
  );
}

export default LearningExperience;
