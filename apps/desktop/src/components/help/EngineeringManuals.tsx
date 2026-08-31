import { Link } from "react-router-dom";

function EngineeringManuals() {
  return (
    <div className="help-page">
      <div className="help-header">
        <h1>Engineering Manuals</h1>
        <p className="help-subtitle">Engineering-oriented references</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>Geometry</h2>
          <ul className="help-list">
            <li><Link to="/help/manuals/geometry-validation">Geometry Validation</Link></li>
            <li><Link to="/help/manuals/step-workflows">STEP Workflows</Link></li>
            <li><Link to="/help/manuals/watertightness">Watertightness</Link></li>
            <li><Link to="/help/manuals/engineering-constraints">Engineering Constraints</Link></li>
            <li><Link to="/help/manuals/measurement">Measurement</Link></li>
          </ul>
        </section>
        <section className="help-section">
          <h2>CAD Concepts</h2>
          <ul className="help-list">
            <li><Link to="/help/manuals/cad-concepts">CAD Concepts</Link></li>
            <li><Link to="/help/manuals/manufacturing-workflows">Manufacturing Workflows</Link></li>
            <li><Link to="/help/manuals/engineering-analysis">Engineering Analysis</Link></li>
          </ul>
        </section>
        <section className="help-section">
          <h2>AI Engineering</h2>
          <ul className="help-list">
            <li><Link to="/help/manuals/ai-methodology">AI Engineering Methodology</Link></li>
            <li><Link to="/help/manuals/ai-validation">AI Validation</Link></li>
          </ul>
        </section>
      </div>
    </div>
  );
}

export default EngineeringManuals;
