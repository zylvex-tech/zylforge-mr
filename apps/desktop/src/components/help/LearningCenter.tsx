import { Link } from "react-router-dom";
import { LEARNING_PATHS } from "./LearningPathPage";
import SectionBanner from "../media/SectionBanner";

function LearningCenter() {
  return (
    <div className="help-page">
      <div className="help-header">
          <SectionBanner id="section-learning" />
        <h1>Learning Center</h1>
        <p className="help-subtitle">Central hub for learning resources</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>Learning Paths</h2>
          <ul className="help-list">
            {Object.entries(LEARNING_PATHS).map(([topic, path]) => (
              <li key={topic}><Link to={`/help/learning/${topic}`}>{path.title}</Link></li>
            ))}
          </ul>
        </section>
        <section className="help-section">
          <h2>Start here</h2>
          <p>The local Engineering Workbench is the verified product path for loading a model and inspecting kernel-backed geometry. Education, AI, and advanced topics describe current boundaries as well as available workflows.</p>
        </section>
      </div>
    </div>
  );
}

export default LearningCenter;
