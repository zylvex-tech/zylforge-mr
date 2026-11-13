import { Link } from "react-router-dom";
import SectionBanner from "../media/SectionBanner";

function Troubleshooting() {
  return (
    <div className="help-page">
      <div className="help-header">
          <SectionBanner id="section-troubleshooting" />
        <h1>Troubleshooting</h1>
        <p className="help-subtitle">Common issues and solutions</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>Common Issues</h2>
          <ul className="help-list">
            <li><Link to="/help/troubleshooting/installation">Installation Issues</Link></li>
            <li><Link to="/help/troubleshooting/performance">Performance Problems</Link></li>
            <li><Link to="/help/troubleshooting/geometry">Geometry Import Issues</Link></li>
            <li><Link to="/help/troubleshooting/validation">Validation Failures</Link></li>
            <li><Link to="/help/troubleshooting/ai">AI Assistant Issues</Link></li>
            <li><Link to="/help/troubleshooting/integrations">Integration Problems</Link></li>
          </ul>
        </section>
      </div>
    </div>
  );
}

export default Troubleshooting;
