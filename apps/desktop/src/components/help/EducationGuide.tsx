import { Link } from "react-router-dom";

function EducationGuide() {
  return (
    <div className="help-page">
      <div className="help-header">
        <h1>Education Guide</h1>
        <p className="help-subtitle">Using ZylForge for education</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>For Students</h2>
          <ul className="help-list">
            <li><Link to="/help/education/student-start">Student Getting Started</Link></li>
            <li><Link to="/help/education/student-workspace">Student Workspace</Link></li>
            <li><Link to="/help/education/student-assignments">Assignments</Link></li>
            <li><Link to="/help/education/student-portfolio">Portfolio</Link></li>
          </ul>
        </section>
        <section className="help-section">
          <h2>For Instructors</h2>
          <ul className="help-list">
            <li><Link to="/help/education/instructor-start">Instructor Getting Started</Link></li>
            <li><Link to="/help/education/course-management">Course Management</Link></li>
            <li><Link to="/help/education/lesson-creation">Lesson Creation</Link></li>
            <li><Link to="/help/education/assessment">Assessment</Link></li>
          </ul>
        </section>
        <section className="help-section">
          <h2>For Institutions</h2>
          <ul className="help-list">
            <li><Link to="/help/education/admin-start">Administrator Getting Started</Link></li>
            <li><Link to="/help/education/institution-setup">Institution Setup</Link></li>
            <li><Link to="/help/education/user-management">User Management</Link></li>
            <li><Link to="/help/education/licensing">Licensing</Link></li>
          </ul>
        </section>
      </div>
    </div>
  );
}

export default EducationGuide;
