import { useAppVersion } from "../../hooks/useAppVersion";
import SectionBanner from "../media/SectionBanner";

function Diagnostics() {
  const version = useAppVersion();
  return (
    <div className="help-page">
      <div className="help-header">
          <SectionBanner id="section-diagnostics" />
        <h1>Diagnostics</h1>
        <p className="help-subtitle">System information and status</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>Application Information</h2>
          <table className="help-table">
            <tbody>
              <tr>
                <td>ZylForge Version</td>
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
              <tr>
                <td>License</td>
                <td>Proprietary</td>
              </tr>
            </tbody>
          </table>
        </section>
        <section className="help-section">
          <h2>System Information</h2>
          <table className="help-table">
            <tbody>
              <tr>
                <td>Operating System</td>
                <td>Windows</td>
              </tr>
              <tr>
                <td>Tauri Version</td>
                <td>2.0.0</td>
              </tr>
            </tbody>
          </table>
        </section>
        <section className="help-section">
          <h2>Component Status</h2>
          <table className="help-table">
            <tbody>
              <tr>
                <td>Frontend</td>
                <td className="status-connected">CONNECTED</td>
              </tr>
              <tr>
                <td>Backend / Rust Kernel</td>
                <td className="status-not-connected">NOT TESTED</td>
              </tr>
              <tr>
                <td>Geometry Engine</td>
                <td className="status-not-connected">NOT TESTED</td>
              </tr>
              <tr>
                <td>AI Assistant</td>
                <td className="status-not-connected">NOT TESTED</td>
              </tr>
              <tr>
                <td>MCP Connections</td>
                <td className="status-not-connected">NOT TESTED</td>
              </tr>
            </tbody>
          </table>
        </section>
        <div className="help-note">
          <p><strong>Status Legend:</strong></p>
          <ul className="help-list">
            <li><span className="status-connected">CONNECTED</span> - Component is available and functioning</li>
            <li><span className="status-not-connected">NOT TESTED</span> - Component status has not been verified</li>
            <li><span className="status-error">ERROR</span> - Component is not functioning</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default Diagnostics;
