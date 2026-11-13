import { Link } from "react-router-dom";
import SectionBanner from "../media/SectionBanner";

function UserGuide() {
  return (
    <div className="help-page">
      <div className="help-header">
          <SectionBanner id="section-user-guide" />
        <h1>User Guide</h1>
        <p className="help-subtitle">Comprehensive guide to ZylForge</p>
      </div>
      <div className="help-content">
        <nav className="help-nav">
          <ul className="help-list">
            <li><Link to="/help/user-guide/basics">ZylForge Basics</Link></li>
            <li><Link to="/help/user-guide/projects">Projects</Link></li>
            <li><Link to="/help/user-guide/workspace">Engineering Workspace</Link></li>
            <li><Link to="/help/user-guide/cad">CAD</Link></li>
            <li><Link to="/help/user-guide/geometry">Geometry</Link></li>
            <li><Link to="/help/user-guide/validation">Validation</Link></li>
            <li><Link to="/help/user-guide/ai">AI</Link></li>
            <li><Link to="/help/user-guide/automation">Automation</Link></li>
            <li><Link to="/help/user-guide/education">Education</Link></li>
            <li><Link to="/help/user-guide/collaboration">Collaboration</Link></li>
            <li><Link to="/help/user-guide/integrations">Integrations</Link></li>
            <li><Link to="/help/user-guide/administration">Administration</Link></li>
            <li><Link to="/help/user-guide/settings">Settings</Link></li>
            <li><Link to="/help/user-guide/troubleshooting">Troubleshooting</Link></li>
          </ul>
        </nav>
      </div>
    </div>
  );
}

export default UserGuide;
