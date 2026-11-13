import { Link } from "react-router-dom";
import SectionBanner from "../media/SectionBanner";

function EngineeringManuals() {
  return (
    <div className="help-page">
      <div className="help-header">
          <SectionBanner id="section-manuals" />
        <h1>Engineering Manuals</h1>
        <p className="help-subtitle">Engineering-oriented references</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>Geometry and measurement</h2>
          <ul className="help-list">
            <li><Link to="/help/manuals/measurement">Measurement</Link></li>
            <li><Link to="/help/concepts/geometry-basics">CAD Concepts</Link></li>
            <li><Link to="/help/concepts/solids-surfaces">Solids and Surfaces</Link></li>
            <li><Link to="/help/concepts/curves">Curves and Edges</Link></li>
            <li><Link to="/help/concepts/topology">Topology</Link></li>
            <li><Link to="/help/concepts/validation-basics">Geometry Validation</Link></li>
            <li><Link to="/help/concepts/watertightness">Watertightness</Link></li>
            <li><Link to="/help/tutorials/importing-cad">STEP Workflows</Link></li>
          </ul>
        </section>
        <section className="help-section">
          <h2>Constraints and engineering facts</h2>
          <ul className="help-list">
            <li><Link to="/help/manuals/engineering-constraints">Engineering Constraints</Link></li>
            <li><Link to="/help/concepts/constraint-evaluation">Typed Constraint Evaluation</Link></li>
            <li><Link to="/help/concepts/engineering-facts">Engineering Facts</Link></li>
            <li><Link to="/help/concepts/geometry-derived-facts">Geometry-Derived Facts</Link></li>
            <li><Link to="/help/concepts/material-facts">Material Facts</Link></li>
            <li><Link to="/help/concepts/derived-mass">Derived Mass</Link></li>
            <li><Link to="/help/concepts/canonical-units">Canonical Units and Unit Normalisation</Link></li>
            <li><Link to="/help/concepts/manufacturing">Manufacturing Constraints</Link></li>
          </ul>
        </section>
        <section className="help-section">
          <h2>AI Engineering</h2>
          <ul className="help-list">
            <li><Link to="/help/ai-guide/introduction">AI Engineering Methodology</Link></li>
            <li><Link to="/help/ai-guide/validation">AI Validation</Link></li>
          </ul>
        </section>
      </div>
    </div>
  );
}

export default EngineeringManuals;
