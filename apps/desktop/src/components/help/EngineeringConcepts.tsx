import { Link } from "react-router-dom";
import SectionBanner from "../media/SectionBanner";

function EngineeringConcepts() {
  return (
    <div className="help-page">
      <div className="help-header">
          <SectionBanner id="section-concepts" />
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
          </ul>
        </section>
        <section className="help-section">
          <h2>Constraints and engineering facts</h2>
          <ul className="help-list">
            <li><Link to="/help/concepts/evaluation-workspace">Constraint Evaluation Workspace</Link></li>
            <li><Link to="/help/concepts/engineering-constraints">Engineering Constraints</Link></li>
            <li><Link to="/help/concepts/constraint-evaluation">Typed Constraint Evaluation</Link></li>
            <li><Link to="/help/concepts/engineering-facts">Engineering Facts</Link></li>
            <li><Link to="/help/concepts/geometry-derived-facts">Geometry-Derived Facts</Link></li>
            <li><Link to="/help/concepts/material-facts">Material Facts</Link></li>
            <li><Link to="/help/concepts/derived-mass">Derived Mass</Link></li>
            <li><Link to="/help/concepts/canonical-units">Canonical Units and Unit Normalisation</Link></li>
            <li><Link to="/help/manuals/engineering-constraints">Constrained Engineering Flow (manual)</Link></li>
            <li><Link to="/help/manuals/measurement">Measurement (manual)</Link></li>
          </ul>
        </section>
        <section className="help-section">
          <h2>Engineering decisions &amp; release</h2>
          <ul className="help-list">
            <li><Link to="/help/concepts/engineering-decisions">Engineering Decisions &amp; Release</Link></li>
            <li><Link to="/help/concepts/decision-states">Decision States</Link></li>
            <li><Link to="/help/concepts/approval-release-authority">Approval &amp; Release Authority</Link></li>
            <li><Link to="/help/concepts/decision-verification">Decision Verification</Link></li>
            <li><Link to="/help/concepts/ai-cannot-release">AI Cannot Release</Link></li>
            <li><Link to="/help/tutorials/recording-a-decision">Record a Decision (tutorial)</Link></li>
          </ul>
        </section>
      </div>
    </div>
  );
}

export default EngineeringConcepts;
