import { useMemo, useState } from "react";
import {
  MACHINE_PROFILES,
  TOOL_LIBRARY,
  calculateFeedsAndSpeeds,
  type MaterialFamilyId,
  type OperationKind,
  type ToolMaterial,
} from "../../domain/machining";

// Machine Library + feeds & speeds calculator. Machine profiles and the tool
// library are reference data; the calculator applies the real formulas
// RPM = SFM × 12 / (π × D), feed = RPM × teeth × IPT, MRR = WOC × DOC × feed.

const FAMILY_LABEL: Record<MaterialFamilyId, string> = {
  steel: "Steel (A36 / 1018)",
  stainless: "Stainless (304 / 316)",
  aluminum: "Aluminum (6061)",
  titanium: "Titanium (Ti-6Al-4V)",
  copper: "Copper / brass",
  plastic: "Plastics (ABS / PC)",
  magnesium: "Magnesium (AZ31)",
  "tool-steel": "Tool steel (D2 / H13)",
};

const OPERATION_LABEL: Record<OperationKind, string> = {
  turning: "Turning",
  milling: "Milling",
  drilling: "Drilling",
};

function MachinesScreen() {
  const [family, setFamily] = useState<MaterialFamilyId>("aluminum");
  const [operation, setOperation] = useState<OperationKind>("milling");
  const [toolMaterial, setToolMaterial] = useState<ToolMaterial>("carbide");
  const [toolDiameterMm, setToolDiameterMm] = useState(6);
  const [teeth, setTeeth] = useState(2);
  const [wocMm, setWocMm] = useState(4);
  const [docMm, setDocMm] = useState(2);

  const result = useMemo(
    () =>
      calculateFeedsAndSpeeds({
        family,
        operation,
        toolMaterial,
        toolDiameterMm,
        teeth,
        wocMm,
        docMm,
      }),
    [family, operation, toolMaterial, toolDiameterMm, teeth, wocMm, docMm],
  );

  const toolsForOperation = useMemo(() => {
    const kind: "end-mill" | "ball-mill" | "drill" | "insert" =
      operation === "milling" ? "end-mill" : operation === "drilling" ? "drill" : "insert";
    return TOOL_LIBRARY.filter((tool) => tool.kind === kind);
  }, [operation]);

  const toolDiameters = toolsForOperation.flatMap((tool) => tool.diametersMm);

  return (
    <div className="screen">
      <header className="screen-head">
        <div className="screen-head-title">
          <span className="screen-icon" aria-hidden="true">⚙️</span>
          <div>
            <h1 className="screen-title">Machine Library</h1>
            <p className="screen-domain">Profiles · tooling · feeds &amp; speeds calculator</p>
          </div>
        </div>
        <span className="connection-badge connected">
          <span className="dot" />
          {MACHINE_PROFILES.length} profiles · {TOOL_LIBRARY.length} tool families
        </span>
      </header>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">Machine profiles</h2>
        </div>
        <div className="section-block-body">
          <div className="machine-cards">
            {MACHINE_PROFILES.map((machine) => (
              <div key={machine.id} className="machine-card">
                <span className="machine-card-kind">{machine.kind}</span>
                <h3 className="machine-card-title">{machine.name}</h3>
                <div className="machine-envelope">
                  <span title="Work envelope X×Y×Z">W: {machine.workEnvelopeMm[0]}×{machine.workEnvelopeMm[1]}×{machine.workEnvelopeMm[2]} mm</span>
                  <span title="Max spindle speed">{machine.spindleRpmMax > 0 ? `${machine.spindleRpmMax.toLocaleString()} rpm` : "no spindle"}</span>
                  <span title="Max feed rate">{machine.feedRateMmpmMax.toLocaleString()} mm/min</span>
                </div>
                <p className="machine-note">{machine.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">Tool library</h2>
        </div>
        <div className="section-block-body">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr><th>Tool</th><th>Kind</th><th>Diameters (mm)</th></tr>
              </thead>
              <tbody>
                {TOOL_LIBRARY.map((tool) => (
                  <tr key={tool.id}>
                    <td className="row-title">{tool.name}</td>
                    <td>{tool.kind.replace("-", " ")}</td>
                    <td className="mono-cell">{tool.diametersMm.join(" · ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">Feeds &amp; speeds calculator</h2>
          <span className="section-block-sub">RPM = SFM × 12 / (π × D) · feed = RPM × teeth × IPT · MRR = WOC × DOC × feed</span>
        </div>
        <div className="section-block-body">
          <div className="calculator-panel">
            <div className="calc-grid">
              <div className="calc-field">
                <label htmlFor="calc-family">Material family</label>
                <select id="calc-family" value={family} onChange={(event) => setFamily(event.target.value as MaterialFamilyId)}>
                  {(Object.keys(FAMILY_LABEL) as MaterialFamilyId[]).map((f) => (
                    <option key={f} value={f}>{FAMILY_LABEL[f]}</option>
                  ))}
                </select>
              </div>
              <div className="calc-field">
                <label htmlFor="calc-operation">Operation</label>
                <select id="calc-operation" value={operation} onChange={(event) => setOperation(event.target.value as OperationKind)}>
                  {(Object.keys(OPERATION_LABEL) as OperationKind[]).map((op) => (
                    <option key={op} value={op}>{OPERATION_LABEL[op]}</option>
                  ))}
                </select>
              </div>
              <div className="calc-field">
                <label htmlFor="calc-toolmat">Tool material</label>
                <select id="calc-toolmat" value={toolMaterial} onChange={(event) => setToolMaterial(event.target.value as ToolMaterial)}>
                  <option value="HSS">HSS</option>
                  <option value="carbide">Carbide</option>
                </select>
              </div>
              <div className="calc-field">
                <label htmlFor="calc-diameter">Tool diameter (mm)</label>
                <select id="calc-diameter" value={toolDiameterMm} onChange={(event) => setToolDiameterMm(Number(event.target.value))}>
                  {toolDiameters.length === 0 ? (
                    <option value={toolDiameterMm}>{toolDiameterMm}</option>
                  ) : (
                    toolDiameters.map((diameter) => (
                      <option key={diameter} value={diameter}>{diameter}</option>
                    ))
                  )}
                </select>
              </div>
              <div className="calc-field">
                <label htmlFor="calc-teeth">Teeth / flutes</label>
                <input id="calc-teeth" type="number" min={1} max={8} value={teeth} onChange={(event) => setTeeth(Math.max(1, Number(event.target.value) || 1))} />
              </div>
              {operation === "milling" && (
                <div className="calc-field">
                  <label htmlFor="calc-woc">Width of cut (mm)</label>
                  <input id="calc-woc" type="number" min={0.1} step={0.1} value={wocMm} onChange={(event) => setWocMm(Math.max(0.1, Number(event.target.value) || 0.1))} />
                </div>
              )}
              <div className="calc-field">
                <label htmlFor="calc-doc">Depth of cut (mm)</label>
                <input id="calc-doc" type="number" min={0.1} step={0.1} value={docMm} onChange={(event) => setDocMm(Math.max(0.1, Number(event.target.value) || 0.1))} />
              </div>
            </div>

            <div className="calc-results" aria-label="Calculator results">
              <div className="result-row"><span className="result-label">Cutting speed</span><span className="result-value">{result.sfm}</span><span className="result-unit">SFM</span></div>
              <div className="result-row"><span className="result-label">Spindle speed</span><span className="result-value">{result.rpm.toLocaleString()}</span><span className="result-unit">rpm</span></div>
              <div className="result-row"><span className="result-label">Feed rate</span><span className="result-value">{result.feedMmpm.toLocaleString()}</span><span className="result-unit">mm/min</span></div>
              <div className="result-row"><span className="result-label">Material removal rate</span><span className="result-value">{result.mrrMm3PerMin === null ? "—" : result.mrrMm3PerMin.toLocaleString()}</span><span className="result-unit">mm³/min{result.mrrMm3PerMin === null ? " (needs WOC+DOC)" : ""}</span></div>
              <div className="result-row"><span className="result-label">Recommended DOC</span><span className="result-value">{result.docRangeMm[0]}–{result.docRangeMm[1]}</span><span className="result-unit">mm</span></div>
              {result.wocRangeMm && (
                <div className="result-row"><span className="result-label">Recommended WOC</span><span className="result-value">{result.wocRangeMm[0]}–{result.wocRangeMm[1]}</span><span className="result-unit">mm</span></div>
              )}
            </div>

            <p className="calc-formula-note">
              Data: {FAMILY_LABEL[family]} · {OPERATION_LABEL[operation]} · {toolMaterial} — typical values (Machinery's Handbook class).
              Always verify with the machine and tool manufacturer.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default MachinesScreen;
