import { useEffect, useMemo } from "react";
import { useLocation, Link } from "react-router-dom";
import DomainScreen from "../../components/screens/DomainScreen";
import { EDUCATION_SCREENS, EDUCATION_GROUPS } from "./educationScreens";
import { LEARNING_MODULES } from "../../domain/learningModules";
import MyProgressPanel from "../../components/education/MyProgressPanel";
import CourseManagementPanel from "../../components/education/CourseManagementPanel";
import LessonBuilderPanel from "../../components/education/LessonBuilderPanel";
import StudentAssignmentsPanel from "../../components/education/StudentAssignmentsPanel";
import FeaValidationReportPanel from "../../components/education/FeaValidationReportPanel";
import AssignmentsBoardPanel from "../../components/institution/AssignmentsBoardPanel";
import {
  BADGE_LABELS,
  summarizeCompletion,
  useEducationProgress,
} from "../../domain/education/progressStore";

// EducationScreen renders the ZylForge Education product vertical from the
// canonical education screen data. Any /app/education/* route that maps to a
// registered screen renders that screen; a group-hub route renders that group's
// landing view. Every capability is honestly labelled (LIVE / COMING ONLINE /
// PLANNED / FUTURE / NOT CONNECTED) and no backend is fabricated.
//
// Screens whose functionality is real render their working panel as children
// of the registry-driven DomainScreen (below), so the capability label and the
// surface behind it always agree.

const SCREEN_CHILDREN: Record<string, React.ReactNode> = {
  "EDU-003": <MyProgressPanel />,
  "EDU-005": <StudentAssignmentsPanel />,
  // Course Management hosts the lecturer's assignment board (create + status).
  "EDU-008": (
    <>
      <CourseManagementPanel />
      <AssignmentsBoardPanel />
    </>
  ),
  "EDU-009": <LessonBuilderPanel />,
  "EDU-016": <FeaValidationReportPanel />,
};

const GROUP_LANDING_ROUTES: Record<string, string> = {
  "education-home": "/app/education",
  student: "/app/education/student",
  lecturer: "/app/education/lecturer",
  institution: "/app/institution",
  "engineering-education": "/app/education/engineering",
};

function statusLabel(status: string): string {
  switch (status) {
    case "live":
      return "LIVE";
    case "future":
      return "FUTURE";
    case "planned":
      return "PLANNED";
    case "not-connected":
      return "NOT CONNECTED";
    default:
      return "COMING ONLINE";
  }
}

function EducationLanding() {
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
            <p className="screen-domain">A first-class ZylForge product vertical</p>
          </div>
        </div>
        <div className="learning-hero-meta">
          <span className="connection-badge connected" title="Local module progress is real and saved on this device.">
            <span className="dot" />
            {summary.completed}/{summary.total} modules completed
          </span>
          <span className="connection-badge not-connected" title="Institutional/hosted education services are not connected in this build.">
            <span className="dot" />
            Platform backend not connected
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
        Education is not a Help subsection — it is a full platform for learners, lecturers, and
        institutions. Its screens exist now and are navigable; their backend logic is honestly labelled.
      </p>

      <div className="education-groups">
        {EDUCATION_GROUPS.map((group) => {
          const screens = EDUCATION_SCREENS.filter((s) => s.group === group.key);
          return (
            <section key={group.key} className="education-group-section">
              <h2 className="section-title">{group.label}</h2>
              <p className="screen-domain">{group.roleNote}</p>
              <div className="capability-grid">
                {screens.map((s) => (
                  <Link key={s.id} to={s.route} className="capability-card">
                    <h3 className="capability-label">
                      <span aria-hidden="true">{s.icon}</span> {s.name}
                    </h3>
                    <p className="capability-desc">{s.intro}</p>
                    <span className={`cap-status status-${s.status}`}>{statusLabel(s.status)}</span>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <div className="screen-footnote">
        Every education screen exists in the screen registry and resolves deterministically to a route.
        Screens marked COMING ONLINE / PLANNED / FUTURE do not perform real work yet.
      </div>
    </div>
  );
}

function GroupLanding({ groupKey }: { groupKey: string }) {
  const group = EDUCATION_GROUPS.find((g) => g.key === groupKey);
  const screens = EDUCATION_SCREENS.filter((s) => s.group === groupKey);
  if (!group) return <EducationLanding />;
  return (
    <div className="screen">
      <header className="screen-head">
        <div className="screen-head-title">
          <span className="screen-icon" aria-hidden="true">
            {screens[0]?.icon ?? "🎓"}
          </span>
          <div>
            <h1 className="screen-title">{group.label}</h1>
            <p className="screen-domain">{group.roleNote}</p>
          </div>
        </div>
        <span className="connection-badge not-connected">
          <span className="dot" />
          Not connected
        </span>
      </header>

      <p className="screen-intro">
        {group.key === "engineering-education"
          ? "Engineering education is where ZylForge becomes genuinely different: interactive lessons built on the real geometry kernel."
          : "A role-scoped group of the ZylForge Education vertical."}
      </p>

      <section className="screen-section">
        <h2 className="section-title">{group.label}</h2>
        <div className="capability-grid">
          {screens.map((s) => (
            <Link key={s.id} to={s.route} className="capability-card">
              <h3 className="capability-label">
                <span aria-hidden="true">{s.icon}</span> {s.name}
              </h3>
              <p className="capability-desc">{s.intro}</p>
              <span className={`cap-status status-${s.status}`}>{statusLabel(s.status)}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function EducationScreen() {
  const location = useLocation();

  const path = useMemo(() => location.pathname.replace(/\/$/, ""), [location.pathname]);

  const match = useMemo(() => EDUCATION_SCREENS.find((s) => s.route === path), [path]);

  const groupHubKey = useMemo(() => {
    const entry = Object.entries(GROUP_LANDING_ROUTES).find(([, route]) => route === path);
    return entry ? entry[0] : null;
  }, [path]);

  if (match) {
    return (
      <DomainScreen
        title={match.name}
        domain={`Education · ${match.group}`}
        icon={match.icon}
        intro={match.intro}
        connected={match.status === "live"}
        capabilities={match.capabilities.map((c) => ({ ...c }))}
      >
        {SCREEN_CHILDREN[match.id]}
        <div className="screen-cluster-nav" aria-label="Related education screens">
          {EDUCATION_SCREENS.filter((s) => s.group === match.group).map((s) => (
            <Link
              key={s.id}
              to={s.route}
              className={`cluster-chip${s.id === match.id ? " active" : ""}`}
            >
              {s.name}
            </Link>
          ))}
        </div>
      </DomainScreen>
    );
  }

  if (groupHubKey) {
    return <GroupLanding groupKey={groupHubKey} />;
  }

  return <EducationLanding />;
}

export default EducationScreen;