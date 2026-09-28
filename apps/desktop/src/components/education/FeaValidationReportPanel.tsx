import { useMemo } from "react";
import {
  buildValidationReport,
  useLastFeaRun,
  validationReportToMarkdown,
} from "../../domain/feaValidationReport";

// Validation reports — EDU-016. Renders validation evidence from the last
// structural FEA run recorded by the Engineering workbench's FEA panel in this
// session. Empty store → honest empty state pointing at the workbench; the
// verdict is computed from the solver's own numbers, never asserted.

function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function FeaValidationReportPanel() {
  const run = useLastFeaRun((s) => s.run);

  const report = useMemo(() => (run ? buildValidationReport(run) : null), [run]);
  const markdown = useMemo(() => (report ? validationReportToMarkdown(report) : null), [report]);

  if (!report || !markdown) {
    return (
      <div className="progress-detail" aria-label="Validation reports">
        <div className="empty-state">
          <strong>No structural FEA run recorded this session</strong>
          <span>
            Run a structural stress analysis in Engineering → FEA Analysis on real geometry.
            The resulting solver outputs become validation evidence here — nothing is
            generated without a real run.
          </span>
        </div>
      </div>
    );
  }

  const verdictClass =
    report.verdict.status === "pass"
      ? "verdict-pass"
      : report.verdict.status === "fail"
        ? "verdict-fail"
        : "verdict-unknown";

  return (
    <div className="progress-detail" aria-label="Validation reports">
      <section className="screen-section">
        <h2 className="section-title">Validation evidence — {report.report_id}</h2>

        <div className={`fea-verdict ${verdictClass}`} role="status">
          <strong>{report.verdict.status.toUpperCase()}</strong> — {report.verdict.statement}
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Evidence</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="row-title">Geometry</td>
                <td>
                  {report.inputs.geometry_type} ({report.inputs.dims_mm.dx} x {report.inputs.dims_mm.dy} x{" "}
                  {report.inputs.dims_mm.dz} mm)
                </td>
              </tr>
              <tr>
                <td className="row-title">Material</td>
                <td>{report.inputs.material}</td>
              </tr>
              <tr>
                <td className="row-title">Applied force</td>
                <td>{report.inputs.applied_force_n} N</td>
              </tr>
              {report.inputs.boundary_conditions.map((bc) => (
                <tr key={`bc-${bc.type}-${bc.detail}`}>
                  <td className="row-title">BC: {bc.type}</td>
                  <td>
                    {bc.node_count} nodes — {bc.detail}
                  </td>
                </tr>
              ))}
              <tr>
                <td className="row-title">Mesh</td>
                <td>
                  {report.mesh.nodes} nodes / {report.mesh.elements} elements
                </td>
              </tr>
              <tr>
                <td className="row-title">Max displacement</td>
                <td>{report.results.max_displacement_mm} mm</td>
              </tr>
              <tr>
                <td className="row-title">Max von Mises stress</td>
                <td>{report.results.max_von_mises_mpa} MPa</td>
              </tr>
              <tr>
                <td className="row-title">Minimum safety factor</td>
                <td>{report.results.min_safety_factor}</td>
              </tr>
              <tr>
                <td className="row-title">Solver converged</td>
                <td>{report.results.converged ? "Yes" : "No"} ({report.results.solver})</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="course-card-actions" style={{ marginTop: 10 }}>
          <button
            type="button"
            className="btn"
            onClick={() => downloadFile(`${report.report_id}.json`, JSON.stringify(report, null, 2), "application/json")}
          >
            Download JSON
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => downloadFile(`${report.report_id}.md`, markdown, "text/markdown")}
          >
            Download Markdown
          </button>
        </div>
      </section>

      <div className="screen-footnote">
        Values are kernel solver outputs from a structural FEA run recorded in this session on
        this device — computational evidence, not physical measurements. The verdict is derived
        only from the solver&apos;s convergence and minimum safety factor.
      </div>
    </div>
  );
}

export default FeaValidationReportPanel;
