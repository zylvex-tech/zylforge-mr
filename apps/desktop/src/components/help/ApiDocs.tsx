import { Link } from "react-router-dom";
import SectionBanner from "../media/SectionBanner";

function ApiDocs() {
  return (
    <div className="help-page">
      <div className="help-header">
          <SectionBanner id="section-api" />
        <h1>API Documentation</h1>
        <p className="help-subtitle">ZylForge API references</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>APIs</h2>
          <ul className="help-list">
            <li><Link to="/help/api/zylforge-api">ZylForge API</Link></li>
            <li><Link to="/help/api/kernel-interfaces">Rust/Kernel Interfaces</Link></li>
            <li><Link to="/help/api/frontend-apis">Frontend APIs</Link></li>
            <li><Link to="/help/api/plugin-apis">Plugin APIs</Link></li>
            <li><Link to="/help/api/mcp-interfaces">MCP Interfaces</Link></li>
            <li><Link to="/help/api/automation-apis">Automation APIs</Link></li>
            <li><Link to="/help/api/sdk">SDK Documentation</Link></li>
          </ul>
        </section>
        <div className="help-note">
          <p><strong>Note:</strong> APIs are being progressively implemented. Only documented APIs are currently available.</p>
        </div>
      </div>
    </div>
  );
}

export default ApiDocs;
