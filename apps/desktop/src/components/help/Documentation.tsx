import { Link } from "react-router-dom";
import SectionBanner from "../media/SectionBanner";

function Documentation() {
  return (
    <div className="help-page">
      <div className="help-header">
          <SectionBanner id="section-documentation" />
        <h1>Documentation</h1>
        <p className="help-subtitle">Comprehensive documentation hub</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>Categories</h2>
          <ul className="help-list">
            <li><Link to="/help/documentation/product">Product Documentation</Link></li>
            <li><Link to="/help/documentation/engineering">Engineering Documentation</Link></li>
            <li><Link to="/help/documentation/ai">AI Documentation</Link></li>
            <li><Link to="/help/documentation/developer">Developer Documentation</Link></li>
            <li><Link to="/help/documentation/api">API Documentation</Link></li>
            <li><Link to="/help/documentation/plugin">Plugin Documentation</Link></li>
            <li><Link to="/help/documentation/mcp">MCP Documentation</Link></li>
            <li><Link to="/help/documentation/education">Education Documentation</Link></li>
            <li><Link to="/help/documentation/administration">Administration Documentation</Link></li>
          </ul>
        </section>
      </div>
    </div>
  );
}

export default Documentation;
