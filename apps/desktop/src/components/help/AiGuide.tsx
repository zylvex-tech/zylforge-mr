import { Link } from "react-router-dom";
import SectionBanner from "../media/SectionBanner";

function AiGuide() {
  return (
    <div className="help-page">
      <div className="help-header">
          <SectionBanner id="section-ai-guide" />
        <h1>AI Assistant Guide</h1>
        <p className="help-subtitle">Using AI for engineering workflows</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>Getting Started with AI</h2>
          <ul className="help-list">
            <li><Link to="/help/ai-guide/introduction">Introduction to AI Engineering</Link></li>
            <li><Link to="/help/ai-guide/assistant">Using the AI Assistant</Link></li>
            <li><Link to="/help/ai-guide/intent">Intent Interpretation</Link></li>
            <li><Link to="/help/ai-guide/actions">AI Actions</Link></li>
          </ul>
        </section>
        <section className="help-section">
          <h2>Advanced AI</h2>
          <ul className="help-list">
            <li><Link to="/help/ai-guide/workflows">AI-Generated Workflows</Link></li>
            <li><Link to="/help/ai-guide/validation">AI Validation Feedback</Link></li>
            <li><Link to="/help/ai-guide/context">Prompt and Context Management</Link></li>
            <li><Link to="/help/ai-guide/model">Model Configuration</Link></li>
          </ul>
        </section>
      </div>
    </div>
  );
}

export default AiGuide;
