import { Link, useLocation } from "react-router-dom";

export default function HelpUnavailablePage() {
  const location = useLocation();
  return (
    <main className="help-page" aria-labelledby="help-unavailable-title">
      <div className="help-header">
        <p className="help-kicker">Documentation status</p>
        <h1 id="help-unavailable-title">This help article is not available yet</h1>
        <p className="help-subtitle">The link is registered, but substantive content has not been published for this topic.</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>Requested article</h2>
          <code>{location.pathname}</code>
          <p>This is an explicit unavailable state. ZylForge has not redirected you to an unrelated screen or presented planned documentation as complete.</p>
        </section>
        <section className="help-section">
          <h2>Useful next steps</h2>
          <p>Use the Learning Center for current engineering guidance, or open the workbench for the verified local CAD workflow.</p>
        </section>
        <nav aria-label="Help recovery destinations">
          <Link className="button" to="/help/learning">Open Learning Center</Link>{" "}
          <Link className="button" to="/app/engineering/workbench">Open Engineering Workbench</Link>
        </nav>
      </div>
    </main>
  );
}
