import { Link } from "react-router-dom";
import SectionBanner from "../media/SectionBanner";

function ReportProblem() {
  return (
    <div className="help-page">
      <div className="help-header">
          <SectionBanner id="section-report" />
        <h1>Report a Problem</h1>
        <p className="help-subtitle">Submit bug reports and issues</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>Report Options</h2>
          <ul className="help-list">
            <li><Link to="/help/report/github">Report via GitHub Issues</Link></li>
            <li><Link to="/help/report/email">Report via Email</Link></li>
            <li><Link to="/help/report/community">Post in Community Forum</Link></li>
          </ul>
        </section>
        <div className="help-note">
          <p>When reporting, please include your system information from the Diagnostics page.</p>
        </div>
      </div>
    </div>
  );
}

export default ReportProblem;
