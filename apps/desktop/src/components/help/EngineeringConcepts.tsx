import { Link } from "react-router-dom";

function EngineeringConcepts() {
  return (
    <div className="help-page">
      <div className="help-header">
        <h1>Engineering Concepts</h1>
        <p className="help-subtitle">Core engineering concepts in ZylForge</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>Geometry</h2>
          <ul className="help-list">
            <li><Link to="/help/concepts/geometry-basics">Geometry Basics</Link></li>
            <li><Link to="/help/concepts/solids-surfaces">Solids and Surfaces</Link></li>
            <li><Link to="/help/concepts/curves">Curves and Edges</Link></li>
            <li><Link to="/help/concepts/topology">Topology</Link></li>
          </ul>
        </section>
        <section className="help-section">
          <h2>Validation</h2>
          <ul className="help-list">
            <li><Link to="/help/concepts/validation-basics">Validation Basics</Link></li>
            <li><Link to="/help/concepts/watertightness">Watertightness</Link></li>
            <li><Link to="/help/constraints/constraints">Engineering Constraints</Link></li>
            <li><Link to="/help/concepts/manufacturing">Manufacturing Constraints</Link></li>
          </ul>
        </section>
      </div>
    </div>
  );
}

export default EngineeringConcepts;
