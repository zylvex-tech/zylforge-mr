import { useAppVersion } from "../../hooks/useAppVersion";

function About() {
  const version = useAppVersion();
  return (
    <div className="help-page">
      <div className="help-header">
        <h1>About ZylForge</h1>
        <p className="help-subtitle">AI-Native Engineering Operating System</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>Version Information</h2>
          <table className="help-table">
            <tbody>
              <tr>
                <td>Version</td>
                <td>v{version}</td>
              </tr>
              <tr>
                <td>Build</td>
                <td>Development</td>
              </tr>
              <tr>
                <td>Kernel Version</td>
                <td className="status-not-connected">NOT TESTED</td>
              </tr>
            </tbody>
          </table>
        </section>
        <section className="help-section">
          <h2>License</h2>
          <p>Proprietary - All rights reserved</p>
        </section>
        <section className="help-section">
          <h2>Copyright</h2>
          <p>© 2026 ZylForge. All rights reserved.</p>
        </section>
        <section className="help-section">
          <h2>Credits</h2>
          <p>ZylForge Engineering Team</p>
        </section>
      </div>
    </div>
  );
}

export default About;
