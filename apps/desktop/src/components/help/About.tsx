import { useEffect, useState } from "react";
import { useAppVersion } from "../../hooks/useAppVersion";
import SectionBanner from "../media/SectionBanner";

function About() {
  const version = useAppVersion();
  const [kernelStatus, setKernelStatus] = useState<string | null>(null);

  // The kernel line is a REAL probe, not a static claim: the same IPC the
  // status bar uses, run on page view. In the browser build there is no
  // kernel — the honest label says so.
  useEffect(() => {
    let alive = true;
    import("@tauri-apps/api/core")
      .then(({ invoke }) => invoke<string>("get_kernel_status"))
      .then((status) => {
        if (alive) setKernelStatus(status);
      })
      .catch(() => {
        if (alive) setKernelStatus(null);
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="help-page">
      <div className="help-header">
        <SectionBanner id="brand-about-banner" />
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
                <td>Kernel</td>
                <td>
                  {kernelStatus
                    ? `OCCT 8.0.0 via cadrum — status: ${kernelStatus}`
                    : "Desktop build required (no kernel in this context)"}
                </td>
              </tr>
              <tr>
                <td>Geometry engine</td>
                <td>Open CASCADE Technology (OCCT) 8.0.0, isolated-process worker</td>
              </tr>
            </tbody>
          </table>
        </section>
        <section className="help-section">
          <h2>Company</h2>
          <p>
            ZylForge is developed and maintained by{" "}
            <strong>Zylvex Technologies Ltd</strong> (RC 9864490). The kernel
            is the root of trust: every measurement, export and proof-of-geometry
            record is computed by the deterministic OCCT pipeline — never by the
            interface.
          </p>
        </section>
        <section className="help-section">
          <h2>License</h2>
          <p>Proprietary — All rights reserved.</p>
        </section>
        <section className="help-section">
          <h2>Copyright</h2>
          <p>© 2026 Zylvex Technologies Ltd. All rights reserved.</p>
        </section>
        <section className="help-section">
          <h2>Third-Party Software</h2>
          <p>
            ZylForge links third-party components whose licenses and
            obligations are recorded in the repository's{" "}
            <code>THIRD_PARTY_LICENSES.md</code>. The principal components:
          </p>
          <table className="help-table">
            <tbody>
              <tr>
                <td>Open CASCADE Technology (OCCT) 8.0.0</td>
                <td>LGPL-2.1 + Open CASCADE LGPL Exception v1.0</td>
              </tr>
              <tr>
                <td>cadrum (Rust FFI crate)</td>
                <td>MIT</td>
              </tr>
              <tr>
                <td>Tauri, React, Vite and the Rust ecosystem</td>
                <td>MIT / Apache-2.0 (per project)</td>
              </tr>
            </tbody>
          </table>
          <p>
            OCCT is statically linked via cadrum under the LGPL exception;
            the full obligation record (relink paths, verification artifacts)
            lives in the document above, which ships with the source tree.
          </p>
        </section>
        <section className="help-section">
          <h2>Credits</h2>
          <p>ZylForge Engineering Team — Zylvex Technologies Ltd</p>
        </section>
      </div>
    </div>
  );
}

export default About;
