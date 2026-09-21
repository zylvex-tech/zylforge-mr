// ZylForge Learn — main learning dashboard.
//
// Replaces the bare module grid with a proper learning hub:
// Continue Learning, Learning Paths, Skills, Recent Activity, ZylMind Tutor.
// Empty states are intentional — no fake activity.

import { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useLearnProgress } from "../../domain/learn/learnProgressStore";
import {
  ALL_MDF_COURSES,
  ALL_MDF_MODULES,
  ALL_MDF_PATHS,
} from "../../domain/learn/content/mechanicalDesignFoundations";

function progressPercent(completed: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((completed / total) * 100);
}

function LearnHome() {
  const hydrated = useLearnProgress((s) => s.hydrated);
  const hydrate = useLearnProgress((s) => s.hydrate);
  const completedLessons = useLearnProgress((s) => s.lessons);
  const skills = useLearnProgress((s) => s.skills);

  useEffect(() => {
    if (!hydrated) void hydrate();
  }, [hydrated, hydrate]);

  const totalLessons = ALL_MDF_MODULES.reduce<number>((sum, m) => sum + m.lessonIds.length, 0);
  const completedCount = Object.values(completedLessons).filter((p) => p.completed).length;

  // Find the most recently started lesson for "Continue Learning".
  const continueLesson = useMemo(() => {
    const entries = Object.entries(completedLessons);
    if (entries.length === 0) return null;
    // Find the most recently completed lesson that has a next lesson.
    const sorted = entries
      .filter(([, p]) => p.completedAt)
      .sort((a, b) => (b[1].completedAt ?? "").localeCompare(a[1].completedAt ?? ""));
    if (sorted.length === 0) return null;
    const lastId = sorted[0][0];
    // Find the next uncompleted lesson.
    for (const mod of ALL_MDF_MODULES) {
      const idx = mod.lessonIds.indexOf(lastId);
      if (idx >= 0 && idx < mod.lessonIds.length - 1) {
        return mod.lessonIds[idx + 1];
      }
    }
    return null;
  }, [completedLessons]);

  return (
    <div className="learn-home">
      <header className="learn-hero">
        <div>
          <h1 className="screen-title">ZylForge Learn</h1>
          <p className="screen-domain">Interactive engineering education built on the real OCCT kernel</p>
        </div>
        <div className="learn-hero-meta">
          <span className="connection-badge connected">
            <span className="dot" />
            {completedCount}/{totalLessons} lessons completed
          </span>
        </div>
      </header>

      {/* Continue Learning */}
      {continueLesson && (
        <section className="learn-section">
          <h2>Continue Learning</h2>
          <Link to={`/app/learn/lesson/${continueLesson}`} className="learn-continue-card">
            <span className="learn-continue-label">Pick up where you left off</span>
            <span className="learn-continue-arrow">→</span>
          </Link>
        </section>
      )}

      {/* Learning Paths */}
      <section className="learn-section">
        <h2>Learning Paths</h2>
        <div className="learn-paths-grid">
          {ALL_MDF_PATHS.map((path) => {
            const pathLessons = path.courseIds.reduce<number>((sum, cid) => {
              const course = ALL_MDF_COURSES.find((c) => c.id === cid);
              if (!course) return sum;
              return sum + course.moduleIds.reduce<number>((msum, mid) => {
                const mod = ALL_MDF_MODULES.find((m) => m.id === mid);
                return msum + (mod?.lessonIds.length ?? 0);
              }, 0);
            }, 0);
            const pathCompleted = path.courseIds.reduce<number>((sum, cid) => {
              const course = ALL_MDF_COURSES.find((c) => c.id === cid);
              if (!course) return sum;
              return sum + course.moduleIds.reduce<number>((msum, mid) => {
                const mod = ALL_MDF_MODULES.find((m) => m.id === mid);
                if (!mod) return msum;
                return msum + mod.lessonIds.filter((lid) => completedLessons[lid]?.completed).length;
              }, 0);
            }, 0);
            const pct = progressPercent(pathCompleted, pathLessons);
            return (
              <Link key={path.id} to={`/app/learn/path/${path.slug}`} className="learn-path-card">
                <span className="learn-path-icon">{path.icon}</span>
                <span className="learn-path-title">{path.title}</span>
                <span className="learn-path-desc">{path.description}</span>
                <div className="learn-path-progress">
                  <div className="learn-progress-bar">
                    <div className="learn-progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="learn-progress-text">{pct}% complete</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Skills */}
      {skills.length > 0 && (
        <section className="learn-section">
          <h2>Your Skills</h2>
          <div className="learn-skills-grid">
            {skills.map((skill) => (
              <div key={skill.skillId} className="learn-skill-card">
                <span className="learn-skill-label">{skill.label}</span>
                <div className="learn-progress-bar">
                  <div className="learn-progress-fill" style={{ width: `${skill.proficiency}%` }} />
                </div>
                <span className="learn-progress-text">{skill.proficiency}%</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Engineering Workbench Link */}
      <section className="learn-section">
        <h2>Engineering Workbench</h2>
        <p>Open the live OCCT workbench to practice hands-on geometry, measurements, and validation.</p>
        <Link to="/app/engineering/workbench" className="learn-workbench-link">
          Open Engineering Workbench →
        </Link>
      </section>

      {/* ZylMind Tutor */}
      <section className="learn-section">
        <h2>ZylMind Tutor</h2>
        <p>Ask questions, get explanations, and test your understanding. ZylMind adapts to your current lesson context.</p>
        <div className="learn-tutor-placeholder">
          <span>Ask ZylMind a question</span>
        </div>
      </section>
    </div>
  );
}

export default LearnHome;
