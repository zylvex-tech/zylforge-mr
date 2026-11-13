import { Link } from "react-router-dom";
import SectionBanner from "../media/SectionBanner";

function CommandReference() {
  return (
    <div className="help-page">
      <div className="help-header">
          <SectionBanner id="section-commands" />
        <h1>Command Reference</h1>
        <p className="help-subtitle">Searchable command reference</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>Command Categories</h2>
          <ul className="help-list">
            <li><Link to="/help/commands/menu">Menu Commands</Link></li>
            <li><Link to="/help/commands/toolbar">Toolbar Commands</Link></li>
            <li><Link to="/help/commands/palette">Command Palette</Link></li>
            <li><Link to="/help/commands/shortcuts">Keyboard Shortcuts</Link></li>
            <li><Link to="/help/commands/ai">AI Actions</Link></li>
            <li><Link to="/help/commands/tools">Engineering Tools</Link></li>
          </ul>
        </section>
        <div className="help-note">
          <p>The unified command registry is being progressively implemented.</p>
        </div>
      </div>
    </div>
  );
}

export default CommandReference;
