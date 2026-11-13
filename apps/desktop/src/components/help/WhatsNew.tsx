import { useAppVersion } from "../../hooks/useAppVersion";
import SectionBanner from "../media/SectionBanner";

function WhatsNew() {
  const version = useAppVersion();
  return (
    <div className="help-page">
      <div className="help-header">
          <SectionBanner id="section-whats-new" />
        <h1>What's New</h1>
        <p className="help-subtitle">Latest updates and features</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>Current Version</h2>
          <div className="help-card">
            <h3>ZylForge v{version}</h3>
            <p>Initial release with core engineering workspace, AI assistant integration, and education platform foundation.</p>
          </div>
        </section>
        <div className="help-note">
          <p>Release notes will be version-aware as the product evolves.</p>
        </div>
      </div>
    </div>
  );
}

export default WhatsNew;
