import { Link } from "react-router-dom";
import HelpSearch from "./HelpSearch";
import SectionBanner from "../media/SectionBanner";

function Tutorials() {
  return (
    <div className="help-page">
      <div className="help-header">
          <SectionBanner id="section-tutorials" />
        <h1>Tutorials</h1>
        <p className="help-subtitle">Learn ZylForge step by step</p>
      </div>
      <div className="help-content">
        <HelpSearch />
        <section className="help-section">
          <h2>Getting Started</h2>
          <ul className="help-list">
            <li><Link to="/help/tutorials/first-project">First Project</Link></li>
            <li><Link to="/help/tutorials/importing-cad">Importing CAD</Link></li>
            <li><Link to="/help/tutorials/evaluating-constraints">Evaluating a Constraint</Link></li>
            <li><Link to="/help/tutorials/workspace">Understanding the Workspace</Link></li>
            <li><Link to="/help/tutorials/inspecting-geometry">Inspecting Geometry</Link></li>
            <li><Link to="/help/tutorials/validation">Validation</Link></li>
            <li><Link to="/help/tutorials/ai-assistant">AI Engineering Assistant</Link></li>
            <li><Link to="/help/tutorials/exporting">Exporting</Link></li>
            <li><Link to="/help/tutorials/workflow">Engineering Workflow</Link></li>
          </ul>
        </section>
        <section className="help-section">
          <h2>Advanced</h2>
          <ul className="help-list">
            <li><Link to="/help/tutorials/parametric">Parametric Engineering</Link></li>
            <li><Link to="/help/tutorials/geometry-validation">Geometry Validation</Link></li>
            <li><Link to="/help/tutorials/ai-workflows">AI Workflows</Link></li>
            <li><Link to="/help/tutorials/automation">Automation</Link></li>
            <li><Link to="/help/tutorials/plugins">Plugins</Link></li>
            <li><Link to="/help/tutorials/advanced-engineering">Advanced Engineering</Link></li>
          </ul>
        </section>
        <section className="help-section">
          <h2>Solid Modelling Deep Dives</h2>
          <ul className="help-list">
            <li><Link to="/help/tutorials/threads-and-helical-sweeps">Threads and Helical Sweeps</Link></li>
            <li><Link to="/help/tutorials/split-body-and-path-pattern">Split Body and Path Pattern</Link></li>
            <li><Link to="/help/tutorials/quick-parts">Quick Parts</Link></li>
            <li><Link to="/help/tutorials/sketch-solver-diagnostics">Sketch Solver Diagnostics</Link></li>
            <li><Link to="/help/tutorials/sketch-editing-undo">Sketch Editing and Undo</Link></li>
          </ul>
        </section>
        <section className="help-section">
          <h2>Truth OS</h2>
          <ul className="help-list">
            <li><Link to="/help/tutorials/proof-of-geometry">Proof of Geometry</Link></li>
            <li><Link to="/help/tutorials/ai-model-explanation">AI Model Explanation and the Approval Gate</Link></li>
          </ul>
        </section>
        <section className="help-section">
          <h2>Interoperability</h2>
          <ul className="help-list">
            <li><Link to="/help/tutorials/format-conversion">Format Conversion (STEP, IGES, STL, OBJ, glTF, DXF, SVG, 3MF)</Link></li>
            <li><Link to="/help/tutorials/drawing-dxf-export">Drawing â†’ DXF (2D)</Link></li>
          </ul>
        </section>
        <section className="help-section">
          <h2>Education</h2>
          <ul className="help-list">
            <li><Link to="/help/tutorials/student-start">Student Getting Started</Link></li>
            <li><Link to="/help/tutorials/instructor-start">Instructor Getting Started</Link></li>
            <li><Link to="/help/tutorials/admin-start">Institution Administrator Getting Started</Link></li>
          </ul>
        </section>
        <section className="help-section">
          <h2>Sketch Constraints Reference</h2>
          <ul className="help-list">
            <li><Link to="/help/constraints/overview">Overview â€” reading the solver</Link></li>
            <li><Link to="/help/constraints/coincident">Coincident</Link></li>
            <li><Link to="/help/constraints/tangent">Tangent</Link></li>
            <li><Link to="/help/constraints/parallel-perpendicular">Parallel and Perpendicular</Link></li>
            <li><Link to="/help/constraints/horizontal-vertical">Horizontal and Vertical</Link></li>
            <li><Link to="/help/constraints/distance-angle">Distance and Angle</Link></li>
            <li><Link to="/help/constraints/radius-diameter-equal">Radius, Diameter and Equal Length</Link></li>
            <li><Link to="/help/constraints/relation-constraints">Concentric, Collinear, Midpoint, Symmetric</Link></li>
            <li><Link to="/help/constraints/fix-point-fully-constrained">Fix Point and the Fully Constrained Sketch</Link></li>
          </ul>
        </section>
      </div>
    </div>
  );
}

export default Tutorials;
