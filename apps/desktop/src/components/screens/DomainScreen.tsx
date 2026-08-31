import { Link } from "react-router-dom";

// A reusable, honest screen for a ZylForge domain whose UI exists but whose
// backend/domain logic is not yet connected. Every planned capability is shown
// with an explicit lifecycle state rather than pretending functionality exists.

export type LifecycleStatus =
  | "live"
  | "mock"
  | "coming-online"
  | "planned"
  | "future"
  | "not-connected";

type Capability = {
  label: string;
  description: string;
  route?: string;
  status?: LifecycleStatus;
};

type DomainScreenProps = {
  title: string;
  domain: string;
  icon?: string;
  intro: string;
  connected: boolean;
  capabilities: Capability[];
  children?: React.ReactNode;
};

const STATUS_LABEL: Record<LifecycleStatus, string> = {
  live: "LIVE",
  mock: "MOCK",
  "coming-online": "COMING ONLINE",
  planned: "PLANNED",
  future: "FUTURE",
  "not-connected": "NOT CONNECTED",
};

function DomainScreen({ title, domain, icon, intro, connected, capabilities, children }: DomainScreenProps) {
  return (
    <div className="screen">
      <header className="screen-head">
        <div className="screen-head-title">
          <span className="screen-icon" aria-hidden="true">{icon ?? "▦"}</span>
          <div>
            <h1 className="screen-title">{title}</h1>
            <p className="screen-domain">{domain}</p>
          </div>
        </div>
        <span className={`connection-badge ${connected ? "connected" : "not-connected"}`}>
          <span className="dot" />
          {connected ? "Backend connected" : "Not connected"}
        </span>
      </header>

      <p className="screen-intro">{intro}</p>

      {children}

      <section className="screen-section">
        <h2 className="section-title">Capabilities</h2>
        <div className="capability-grid">
          {capabilities.map((cap) => {
            const status = cap.status ?? "coming-online";
            const inner = (
              <>
                <h3 className="capability-label">{cap.label}</h3>
                <p className="capability-desc">{cap.description}</p>
                <span className={`cap-status status-${status}`}>{STATUS_LABEL[status]}</span>
              </>
            );
            if (cap.route) {
              return (
                <Link key={cap.label} to={cap.route} className="capability-card">
                  {inner}
                </Link>
              );
            }
            return (
              <div key={cap.label} className="capability-card">
                {inner}
              </div>
            );
          })}
        </div>
      </section>

      <div className="screen-footnote">
        This screen is navigable. Capabilities carry an explicit state — a capability is only ever shown
        as LIVE when its real functionality is wired through the kernel or an existing engine. Everything
        else is honestly labelled and performs no fabricated work.
      </div>
    </div>
  );
}

export default DomainScreen;