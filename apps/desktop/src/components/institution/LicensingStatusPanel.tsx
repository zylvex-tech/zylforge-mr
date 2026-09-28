import { MAX_LEARNERS, useInstitutionAdmin } from "../../domain/institutionAdmin";
import { useAppVersion } from "../../hooks/useAppVersion";

// Licensing status — EDU-012. There is NO license backend anywhere in this
// product (no activation server, no seat allocator, no usage telemetry), so
// this panel shows the real, computable facts and states the absence plainly
// instead of faking a licensed state. Every row below matches an existing
// product surface: version from useAppVersion, license/tier/entitlements from
// About + Diagnostics, roster usage from the local institution store.

function LicensingStatusPanel() {
  const version = useAppVersion();
  const learners = useInstitutionAdmin((s) => s.learners);

  return (
    <div className="progress-detail" aria-label="Licensing status">
      <section className="screen-section">
        <h2 className="section-title">License status</h2>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Field</th>
                <th>Current status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="row-title">Application</td>
                <td>ZylForge desktop v{version}</td>
              </tr>
              <tr>
                <td className="row-title">License</td>
                <td>Proprietary — all rights reserved</td>
              </tr>
              <tr>
                <td className="row-title">Tier</td>
                <td>Local free tier</td>
              </tr>
              <tr>
                <td className="row-title">Entitlements</td>
                <td>
                  All local capabilities: STEP, AI intent, materials, machining, education,
                  teams
                </td>
              </tr>
              <tr>
                <td className="row-title">License validation</td>
                <td>None required — no server component</td>
              </tr>
              <tr>
                <td className="row-title">Hosted license backend</td>
                <td className="status-not-connected">
                  Not available — no license server exists on this platform
                </td>
              </tr>
              <tr>
                <td className="row-title">Local roster usage</td>
                <td>
                  {learners.length} of {MAX_LEARNERS} device-local roster slots used (a device
                  roster cap, not licensed seats)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="screen-section">
        <h2 className="section-title">Seat management &amp; usage reporting</h2>
        <div className="empty-state">
          <strong>Not available — no license backend exists</strong>
          <span>
            Seats can only be allocated against a license issued by a server, and usage can
            only be reported to one. Neither exists in this product today, so no seat or
            subscription controls are shown here. These capabilities stay labelled PLANNED
            until a real backend is built.
          </span>
        </div>
      </section>

      <div className="screen-footnote">
        This device runs the local free tier with no activation step — all capabilities above
        are enforced locally, and nothing here contacts a licensing service. Row &quot;Local
        roster usage&quot; counts people stored in this device&apos;s local roster, which is
        unrelated to any commercial seat count.
      </div>
    </div>
  );
}

export default LicensingStatusPanel;
