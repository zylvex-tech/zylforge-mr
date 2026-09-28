import { useMemo } from "react";
import { useLocation, Link } from "react-router-dom";
import DomainScreen from "../../components/screens/DomainScreen";
import GovernanceConsole from "../../components/institution/GovernanceConsole";
import InstitutionRosterPanel from "../../components/institution/InstitutionRosterPanel";
import LicensingStatusPanel from "../../components/institution/LicensingStatusPanel";
import { EDUCATION_SCREENS } from "./educationScreens";

// InstitutionScreen renders the institutional-administration group of the
// Education vertical from the same canonical screen data. Routes under
// /app/institution resolve to their registered screen when one exists.
//
// Screens whose functionality is real render their working panel here, so the
// capability label and the surface behind it always agree.

const SCREEN_CHILDREN: Record<string, React.ReactNode> = {
  // Institution Setup: lecturer management (roster filtered to lecturers) plus
  // the governance console backing the live RBAC policy capability.
  "EDU-010": (
    <>
      <InstitutionRosterPanel roleFilter="lecturer" title="Lecturer management" />
      <GovernanceConsole />
    </>
  ),
  // User Management: the full local roster with per-row role assignment.
  "EDU-011": <InstitutionRosterPanel title="User directory" />,
  // Licensing: honest status of a backend that does not exist — real local
  // facts, plainly-labelled absences, no fake activation.
  "EDU-012": <LicensingStatusPanel />,
};

function InstitutionLanding() {
  const screens = EDUCATION_SCREENS.filter((s) => s.group === "institution");
  return (
    <div className="screen">
      <header className="screen-head">
        <div className="screen-head-title">
          <span className="screen-icon" aria-hidden="true">🏛️</span>
          <div>
            <h1 className="screen-title">Institution</h1>
            <p className="screen-domain">Institutional Administration · Licensing · Analytics</p>
          </div>
        </div>
        <span className="connection-badge not-connected">
          <span className="dot" />
          Not connected
        </span>
      </header>

      <p className="screen-intro">
        Administration for universities, polytechnics, colleges of education, engineering schools,
        technical institutions, and research institutions.
      </p>

      <GovernanceConsole />

      <section className="screen-section">
        <h2 className="section-title">Institutional surfaces</h2>
        <div className="capability-grid">
          {screens.map((s) => (
            <Link key={s.id} to={s.route} className="capability-card">
              <h3 className="capability-label">
                <span aria-hidden="true">{s.icon}</span> {s.name}
              </h3>
              <p className="capability-desc">{s.intro}</p>
              <span className={`cap-status status-${s.status}`}>
                {s.status === "live"
                  ? "LIVE"
                  : s.status === "planned"
                    ? "PLANNED"
                    : s.status === "future"
                      ? "FUTURE"
                      : "COMING ONLINE"}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <div className="screen-footnote">
        An institution is a workspace type, not a user identity. A user can belong to multiple
        institutions with a different role and capability set in each.
      </div>
    </div>
  );
}

function InstitutionScreen() {
  const location = useLocation();

  const match = useMemo(() => {
    const path = location.pathname.replace(/\/$/, "");
    return EDUCATION_SCREENS.find((s) => s.route === path);
  }, [location.pathname]);

  if (!match) {
    return <InstitutionLanding />;
  }

  return (
    <DomainScreen
      title={match.name}
      domain="Institution"
      icon={match.icon}
      intro={match.intro}
      connected={match.status === "live"}
      capabilities={match.capabilities.map((c) => ({ ...c }))}
    >
      {SCREEN_CHILDREN[match.id]}
      <div className="screen-cluster-nav" aria-label="Related institution screens">
        {EDUCATION_SCREENS.filter((s) => s.group === "institution").map((s) => (
          <Link key={s.id} to={s.route} className={`cluster-chip${s.id === match.id ? " active" : ""}`}>
            {s.name}
          </Link>
        ))}
      </div>
    </DomainScreen>
  );
}

export default InstitutionScreen;