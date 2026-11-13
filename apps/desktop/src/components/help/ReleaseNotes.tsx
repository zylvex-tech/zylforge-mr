import { useAppVersion } from "../../hooks/useAppVersion";
import SectionBanner from "../media/SectionBanner";

function ReleaseNotes() {
  const version = useAppVersion();
  return (
    <div className="help-page">
      <div className="help-header">
          <SectionBanner id="section-release-notes" />
        <h1>Release Notes</h1>
        <p className="help-subtitle">Version history and changes</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>v{version}</h2>
          <div className="help-card">
            <h3>Initial Release</h3>
            <ul className="help-list">
              <li>Core engineering workspace</li>
              <li>AI assistant integration</li>
              <li>Education platform foundation</li>
              <li>Application menu system</li>
              <li>Help and documentation system</li>
            </ul>
          </div>
        </section>
        <div className="help-note">
          <p>Release notes will be version-aware as the product evolves.</p>
        </div>
      </div>
    </div>
  );
}

export default ReleaseNotes;
