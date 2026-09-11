import { Link, useLocation } from "react-router-dom";

export default function NotFoundPage() {
  const location = useLocation();

  return (
    <main className="help-page" aria-labelledby="not-found-title">
      <div className="help-header">
        <h1 id="not-found-title">Page not found</h1>
        <p className="help-subtitle">The address you entered doesn't match any page in ZylForge.</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>Requested address</h2>
          <code>{location.pathname}{location.search}{location.hash}</code>
        </section>
        <section className="help-section">
          <p>You can go to one of these places instead:</p>
        </section>
        <nav aria-label="Recovery destinations">
          <Link className="button" to="/app/engineering/workbench">Engineering Workbench</Link>{" "}
          <Link className="button" to="/app/education">Education</Link>{" "}
          <Link className="button" to="/help/learning">Learning Center</Link>
        </nav>
      </div>
    </main>
  );
}
