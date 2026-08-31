import { Link, useLocation } from "react-router-dom";

export default function NotFoundPage() {
  const location = useLocation();

  return (
    <main className="help-page" aria-labelledby="not-found-title">
      <div className="help-header">
        <p className="help-kicker">Navigation diagnostic</p>
        <h1 id="not-found-title">Destination unavailable</h1>
        <p className="help-subtitle">ZylForge could not resolve the requested destination.</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>Requested path</h2>
          <code>{location.pathname}{location.search}{location.hash}</code>
          <p>This is an explicit routing state. No work has been redirected or discarded.</p>
        </section>
        <section className="help-section">
          <h2>Current capability status</h2>
          <p>The requested destination is not registered in this build. Use a supported destination below, or return to the Engineering Workbench for local CAD workflows.</p>
        </section>
        <nav aria-label="Recovery destinations">
          <Link className="button" to="/help/learning">Open Learning Center</Link>{" "}
          <Link className="button" to="/app/engineering/workbench">Open Engineering Workbench</Link>
        </nav>
      </div>
    </main>
  );
}
