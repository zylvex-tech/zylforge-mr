import { useState, useCallback, useEffect, useMemo } from "react";
import {
  assemblyAuditTrail,
  assemblyMassProperties,
  assemblyMateGraph,
  detectInterference,
  exportAssemblyDocument,
  exportAssemblyStep,
  exportExplodedCsv,
  exportMotionCsv,
  generateExplodedView,
  insertAssemblyStep,
  previewAssemblyStep,
  runMotionStudy,
  solveAssembly,
  type AssemblyModel,
  type AuditEntry,
  type ExplodedPosition,
  type InterferenceReport,
  type MassPropertiesReport,
  type MateGraph,
  type MotionStudyResult,
  type SolveResult,
} from "../../domain/assembly";

interface Props {
  model: AssemblyModel | null;
  /** Called with the kernel's new assembly after an operation that mutates it
   * outside the approval flow (STEP insert). */
  onAssemblyChanged?: (model: AssemblyModel) => void;
}

const sectionStyle = { borderTop: "1px solid #333", paddingTop: 12 } as const;

/**
 * Assembly analysis panel: solve, mass properties, mate graph, motion study,
 * interference, exploded view, export and the audit trail.
 *
 * Every number shown comes from the kernel. Where the kernel could not measure
 * something (a body missing from the document, a component without density, a
 * frame that did not converge), that is displayed rather than filled in.
 */
export function AssemblyPanel({ model, onAssemblyChanged }: Props) {
  const [interference, setInterference] = useState<InterferenceReport | null>(null);
  const [exploded, setExploded] = useState<ExplodedPosition[] | null>(null);
  const [solve, setSolve] = useState<SolveResult | null>(null);
  const [mass, setMass] = useState<MassPropertiesReport | null>(null);
  const [graph, setGraph] = useState<MateGraph | null>(null);
  const [motion, setMotion] = useState<MotionStudyResult | null>(null);
  const [audit, setAudit] = useState<AuditEntry[] | null>(null);
  const [scaleFactor, setScaleFactor] = useState(2.0);
  const [explodeFrames, setExplodeFrames] = useState("24");
  const [driverIndex, setDriverIndex] = useState<number | null>(null);
  const [from, setFrom] = useState("0");
  const [to, setTo] = useState("50");
  const [steps, setSteps] = useState("10");
  const [csvPath, setCsvPath] = useState("");
  const [exportPath, setExportPath] = useState("");
  const [stepPath, setStepPath] = useState("");
  const [stepPreview, setStepPreview] = useState<
    { name: string; volume_mm3: number }[] | null
  >(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const components = model?.components ?? [];
  const constraints = model?.constraints ?? [];
  const componentCount = components.length;

  // Only a Distance or Angle mate can drive motion; the index is positional in
  // the kernel's constraint list, so it must survive the filter unchanged.
  const drivers = useMemo(
    () =>
      constraints
        .map((constraint, index) => ({ constraint, index }))
        .filter(
          (entry) =>
            "Distance" in entry.constraint || "Angle" in entry.constraint,
        ),
    [constraints],
  );

  useEffect(() => {
    if (drivers.length === 0) {
      setDriverIndex(null);
    } else if (
      driverIndex === null ||
      !drivers.some((driver) => driver.index === driverIndex)
    ) {
      setDriverIndex(drivers[0].index);
    }
  }, [drivers, driverIndex]);

  // Analysis results describe a specific document. If the components or mates
  // change, they are stale and must not be shown next to the new document.
  const modelRevision = JSON.stringify(model);
  useEffect(() => {
    setInterference(null);
    setExploded(null);
    setSolve(null);
    setMass(null);
    setGraph(null);
    setMotion(null);
    setAudit(null);
    setExportNotice(null);
  }, [modelRevision]);

  const run = useCallback(async (action: () => Promise<void>, failure: string) => {
    setLoading(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(`${failure}: ${String(e)}`);
    } finally {
      setLoading(false);
    }
  }, []);

  const runSolve = () =>
    run(async () => setSolve(await solveAssembly()), "Solve failed");

  const runInterference = () =>
    run(async () => setInterference(await detectInterference()), "Interference check failed");

  const runExploded = () =>
    run(async () => setExploded(await generateExplodedView(scaleFactor)), "Exploded view failed");

  const saveExplodedCsv = () => {
    const path = csvPath.trim();
    if (!path) {
      setError("Enter a .csv path (in the motion study section) for the explosion export.");
      return;
    }
    const frames = Number(explodeFrames);
    if (!Number.isInteger(frames) || frames < 2 || frames > 1000) {
      setError("Frames must be a whole number between 2 and 1000.");
      return;
    }
    void run(async () => {
      const result = await exportExplodedCsv(path, frames, scaleFactor);
      setExportNotice(
        `Wrote ${result.frames} explosion frame${result.frames !== 1 ? "s" : ""} for ` +
          `${result.components} component(s) to ${result.path}.`,
      );
    }, "Explosion export failed");
  };

  const runMass = () =>
    run(async () => setMass(await assemblyMassProperties()), "Mass properties failed");

  const runGraph = () =>
    run(async () => setGraph(await assemblyMateGraph()), "Mate graph failed");

  const runAudit = () =>
    run(async () => {
      const trail = await assemblyAuditTrail();
      setAudit(trail.entries);
    }, "Audit trail failed");

  const activeDriver = drivers.find((driver) => driver.index === driverIndex)?.constraint;
  const driverIsAngle = activeDriver ? "Angle" in activeDriver : false;
  // The kernel stores an Angle driver in radians; the panel speaks degrees so
  // a person does not type 1.57 meaning 90°.
  const toKernelUnits = (value: number) =>
    driverIsAngle ? (value * Math.PI) / 180 : value;
  const fromKernelUnits = (value: number) =>
    driverIsAngle ? (value * 180) / Math.PI : value;

  const runMotion = () => {
    if (driverIndex === null) return;
    const fromValue = Number(from);
    const toValue = Number(to);
    const stepCount = Number(steps);
    if (!Number.isFinite(fromValue) || !Number.isFinite(toValue)) {
      setError("Motion range must be finite.");
      return;
    }
    if (!Number.isInteger(stepCount) || stepCount < 1 || stepCount > 1000) {
      setError("Motion steps must be an integer between 1 and 1000.");
      return;
    }
    void run(
      async () =>
        setMotion(
          await runMotionStudy(
            driverIndex,
            toKernelUnits(fromValue),
            toKernelUnits(toValue),
            stepCount,
          ),
        ),
      "Motion study failed",
    );
  };

  const saveMotionCsv = () => {
    if (driverIndex === null) return;
    const path = csvPath.trim();
    if (!path) {
      setError("Enter a .csv path for the motion export.");
      return;
    }
    void run(async () => {
      const result = await exportMotionCsv(
        path,
        driverIndex,
        toKernelUnits(Number(from)),
        toKernelUnits(Number(to)),
        Number(steps),
      );
      setExportNotice(
        `Wrote ${result.frames} frame${result.frames !== 1 ? "s" : ""} to ${result.path}` +
          (result.all_converged ? "." : " (some frames did not converge)."),
      );
    }, "Motion export failed");
  };

  const saveDocument = () => {
    const path = exportPath.trim();
    if (!path) {
      setError("Enter a .json path for the assembly export.");
      return;
    }
    void run(async () => {
      const result = await exportAssemblyDocument(path);
      setExportNotice(`Exported ${result.components} component(s) to ${result.path}.`);
    }, "Assembly export failed");
  };

  const saveStep = () => {
    const path = stepPath.trim();
    if (!path) {
      setError("Enter a .step path for the assembly STEP export.");
      return;
    }
    void run(async () => {
      const result = await exportAssemblyStep(path);
      setExportNotice(
        `Wrote ${result.components} component(s) as a STEP product structure to ${result.path}.`,
      );
    }, "STEP export failed");
  };

  const inspectStep = () => {
    const path = stepPath.trim();
    if (!path) {
      setError("Enter a .step path to inspect.");
      return;
    }
    void run(async () => {
      const result = await previewAssemblyStep(path);
      setStepPreview(result.components);
      setExportNotice(
        `STEP file holds ${result.components.length} component(s), total volume ` +
          `${result.total_volume_mm3.toFixed(1)} mm3.`,
      );
    }, "STEP preview failed");
  };

  const insertStep = () => {
    const path = stepPath.trim();
    if (!path) {
      setError("Enter a .step path to insert.");
      return;
    }
    void run(async () => {
      const updated = await insertAssemblyStep(path);
      onAssemblyChanged?.(updated);
      setExportNotice(
        `Inserted the STEP file's components (${updated.components.length} in the assembly).`,
      );
    }, "STEP insert failed");
  };

  return (
    <div className="assembly-panel" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
      <h3 style={{ margin: 0 }}>Assembly</h3>
      <p style={{ margin: 0, opacity: 0.7, fontSize: 13 }}>
        {componentCount} component{componentCount !== 1 ? "s" : ""}
      </p>

      {error && <div style={{ color: "#f44", fontSize: 13 }}>{error}</div>}
      {exportNotice && <div style={{ color: "#4f4", fontSize: 12 }}>{exportNotice}</div>}

      {/* Mate solve */}
      <div style={sectionStyle}>
        <h4 style={{ margin: "0 0 8px" }}>Solve Mates</h4>
        <button onClick={runSolve} disabled={loading} style={{ marginTop: 8 }}>
          {loading ? "Solving…" : "Solve Assembly"}
        </button>
        {solve && (
          <div style={{ marginTop: 8, fontSize: 13 }}>
            <div>
              {solve.converged ? "✓ Converged" : "✗ Not converged"} in {solve.iterations}{" "}
              iteration{solve.iterations !== 1 ? "s" : ""} — residual{" "}
              {solve.max_residual_mm.toFixed(4)} mm, rotational residual{" "}
              {solve.max_rotational_residual_rad.toFixed(6)} rad, {solve.dof} translational DOF
              remaining
            </div>
            {solve.unsupported.length > 0 && (
              <div style={{ color: "#fa3", marginTop: 4 }}>
                Not enforced by the solver: {solve.unsupported.join(", ")}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mass properties */}
      <div style={sectionStyle}>
        <h4 style={{ margin: "0 0 8px" }}>Mass Properties</h4>
        <button onClick={runMass} disabled={loading || componentCount === 0} style={{ marginTop: 8 }}>
          {loading ? "Measuring…" : "Compute Mass Properties"}
        </button>
        {mass && (
          <div style={{ marginTop: 8, fontSize: 13 }}>
            <div>
              Volume {mass.total_volume_mm3.toFixed(1)} mm³ — mass{" "}
              {mass.total_mass_kg.toFixed(6)} kg
            </div>
            <div>
              Centre of mass:{" "}
              {mass.center_of_mass_mm
                ? `(${mass.center_of_mass_mm.map((v) => v.toFixed(2)).join(", ")}) mm`
                : "not available — no component has a density"}
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 6 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", borderBottom: "1px solid #444", padding: "4px 6px" }}>Component</th>
                  <th style={{ textAlign: "right", borderBottom: "1px solid #444", padding: "4px 6px" }}>Volume mm³</th>
                  <th style={{ textAlign: "right", borderBottom: "1px solid #444", padding: "4px 6px" }}>Mass kg</th>
                </tr>
              </thead>
              <tbody>
                {mass.components.map((c) => (
                  <tr key={c.component_id}>
                    <td style={{ padding: "4px 6px" }}>{c.component_id}</td>
                    <td style={{ padding: "4px 6px", textAlign: "right", fontFamily: "monospace", fontSize: 12 }}>
                      {c.volume_mm3.toFixed(1)}
                    </td>
                    <td style={{ padding: "4px 6px", textAlign: "right", fontFamily: "monospace", fontSize: 12 }}>
                      {c.mass_kg === null ? "no density" : c.mass_kg.toFixed(6)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {mass.components_without_volume.length > 0 && (
              <div style={{ color: "#fa3", marginTop: 4, fontSize: 12 }}>
                No measured body for: {mass.components_without_volume.join(", ")} — their
                volume is not included.
              </div>
            )}
            {mass.components_without_density.length > 0 && (
              <div style={{ color: "#fa3", marginTop: 4, fontSize: 12 }}>
                No density for: {mass.components_without_density.join(", ")} — their mass
                is not included in the total.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mate graph */}
      <div style={sectionStyle}>
        <h4 style={{ margin: "0 0 8px" }}>Mate Graph</h4>
        <button onClick={runGraph} disabled={loading || componentCount === 0} style={{ marginTop: 8 }}>
          {loading ? "Reading…" : "Show Mate Graph"}
        </button>
        {graph && (
          <div style={{ marginTop: 8 }}>
            {graph.edges.length === 0 ? (
              <div style={{ opacity: 0.7, fontSize: 13 }}>No mates on this assembly.</div>
            ) : (
              <MateGraphSvg graph={graph} />
            )}
            <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>
              {graph.nodes.length} node{graph.nodes.length !== 1 ? "s" : ""}, {graph.edges.length}{" "}
              edge{graph.edges.length !== 1 ? "s" : ""}
            </div>
          </div>
        )}
      </div>

      {/* Motion study */}
      <div style={sectionStyle}>
        <h4 style={{ margin: "0 0 8px" }}>Motion Study</h4>
        {drivers.length === 0 ? (
          <div style={{ opacity: 0.7, fontSize: 12 }}>
            Add a Distance or Angle mate to drive a study.
          </div>
        ) : (
          <>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", fontSize: 12 }}>
              <select
                value={driverIndex ?? ""}
                onChange={(e) => setDriverIndex(Number(e.target.value))}
                style={{ fontSize: 12 }}
              >
                {drivers.map(({ constraint, index }) => (
                  <option key={index} value={index}>
                    #{index} {("Distance" in constraint ? "Distance" : "Angle")}
                  </option>
                ))}
              </select>
              <label style={{ display: "flex", alignItems: "center", gap: 4 }}>
                from ({driverIsAngle ? "deg" : "mm"})
                <input value={from} onChange={(e) => setFrom(e.target.value)} style={{ width: 64, fontSize: 12 }} />
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 4 }}>
                to ({driverIsAngle ? "deg" : "mm"})
                <input value={to} onChange={(e) => setTo(e.target.value)} style={{ width: 64, fontSize: 12 }} />
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 4 }}>
                steps
                <input value={steps} onChange={(e) => setSteps(e.target.value)} style={{ width: 48, fontSize: 12 }} />
              </label>
            </div>
            <button onClick={runMotion} disabled={loading} style={{ marginTop: 8 }}>
              {loading ? "Solving…" : "Run Motion Study"}
            </button>
            <div style={{ display: "flex", gap: 4, marginTop: 8 }}>
              <input
                placeholder="export .csv path"
                value={csvPath}
                onChange={(e) => setCsvPath(e.target.value)}
                style={{ flex: 1, fontSize: 12 }}
              />
              <button onClick={saveMotionCsv} disabled={loading} style={{ fontSize: 12 }}>
                Export CSV
              </button>
            </div>
            {motion && (
              <div style={{ marginTop: 8, fontSize: 12 }}>
                <div style={{ color: motion.all_converged ? "#4f4" : "#fa3" }}>
                  {motion.all_converged
                    ? `All ${motion.samples.length} frames converged`
                    : `Some of ${motion.samples.length} frames did not converge`}
                </div>
                <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 6 }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: "left", borderBottom: "1px solid #444", padding: "4px 6px" }}>
                        Value ({driverIsAngle ? "deg" : "mm"})
                      </th>
                      <th style={{ textAlign: "left", borderBottom: "1px solid #444", padding: "4px 6px" }}>Converged</th>
                      <th style={{ textAlign: "right", borderBottom: "1px solid #444", padding: "4px 6px" }}>Residual mm</th>
                    </tr>
                  </thead>
                  <tbody>
                    {motion.samples.map((sample, index) => (
                      <tr key={index}>
                        <td style={{ padding: "3px 6px", fontFamily: "monospace" }}>
                          {fromKernelUnits(sample.value).toFixed(3)}
                        </td>
                        <td style={{ padding: "3px 6px" }}>{sample.converged ? "yes" : "no"}</td>
                        <td style={{ padding: "3px 6px", textAlign: "right", fontFamily: "monospace" }}>
                          {sample.max_residual_mm.toFixed(4)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {/* Interference detection */}
      <div style={sectionStyle}>
        <h4 style={{ margin: "0 0 8px" }}>Interference Detection</h4>
        <button onClick={runInterference} disabled={loading || componentCount < 2} style={{ marginTop: 8 }}>
          {loading ? "Checking…" : "Detect Interference"}
        </button>

        {interference && (
          <div style={{ marginTop: 8, fontSize: 13 }}>
            {interference.has_interference ? (
              <div>
                <strong style={{ color: "#f44" }}>
                  ⚠ {interference.pairs.length} interference
                  {interference.pairs.length !== 1 ? "s" : ""} found
                </strong>
                <ul style={{ margin: "4px 0 0", paddingLeft: 20 }}>
                  {interference.pairs.map((p, i) => (
                    <li key={i}>
                      {p.component_a} ↔ {p.component_b}
                      {p.overlap_volume_hint_mm3 > 0 &&
                        ` (${p.overlap_volume_hint_mm3.toFixed(1)} mm³)`}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <span style={{ color: "#4f4" }}>✓ No interference detected</span>
            )}
          </div>
        )}
      </div>

      {/* Exploded view */}
      <div style={sectionStyle}>
        <h4 style={{ margin: "0 0 8px" }}>Exploded View</h4>
        <label style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
          Scale factor:
          <input
            type="number"
            value={scaleFactor}
            onChange={(e) => setScaleFactor(Number(e.target.value))}
            style={{ width: 80 }}
            min={1}
            step={0.5}
          />
        </label>
        <button onClick={runExploded} disabled={loading || componentCount === 0} style={{ marginTop: 8 }}>
          {loading ? "Generating…" : "Generate Exploded View"}
        </button>

        <div
          style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8, fontSize: 13 }}
        >
          <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
            Frames:
            <input
              type="number"
              min={2}
              max={1000}
              value={explodeFrames}
              onChange={(e) => setExplodeFrames(e.target.value)}
              style={{ width: 70 }}
            />
          </label>
          <button onClick={saveExplodedCsv} disabled={loading || componentCount === 0}>
            Export Explosion CSV
          </button>
        </div>
        <p style={{ margin: "4px 0 0", fontSize: 12, opacity: 0.6 }}>
          Writes the sampled animation to the .csv path set in the motion study section.
        </p>

        {exploded && (
          <div style={{ marginTop: 8, fontSize: 13 }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", borderBottom: "1px solid #444", padding: "4px 8px" }}>Component</th>
                  <th style={{ textAlign: "left", borderBottom: "1px solid #444", padding: "4px 8px" }}>Original</th>
                  <th style={{ textAlign: "left", borderBottom: "1px solid #444", padding: "4px 8px" }}>Exploded</th>
                </tr>
              </thead>
              <tbody>
                {exploded.map((pos, i) => (
                  <tr key={i}>
                    <td style={{ padding: "4px 8px" }}>{pos.component_id}</td>
                    <td style={{ padding: "4px 8px", fontFamily: "monospace", fontSize: 12 }}>
                      ({pos.original_position.map((v) => v.toFixed(1)).join(", ")})
                    </td>
                    <td style={{ padding: "4px 8px", fontFamily: "monospace", fontSize: 12 }}>
                      ({pos.exploded_position.map((v) => v.toFixed(1)).join(", ")})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Audit trail + export */}
      <div style={sectionStyle}>
        <h4 style={{ margin: "0 0 8px" }}>Audit Trail &amp; Export</h4>
        <button onClick={runAudit} disabled={loading} style={{ marginTop: 8 }}>
          {loading ? "Reading…" : "Show Audit Trail"}
        </button>
        {audit && (
          <div style={{ marginTop: 8, fontSize: 12 }}>
            {audit.length === 0 ? (
              <div style={{ opacity: 0.7 }}>No approved assembly changes this session.</div>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left", borderBottom: "1px solid #444", padding: "4px 6px" }}>#</th>
                    <th style={{ textAlign: "left", borderBottom: "1px solid #444", padding: "4px 6px" }}>Operation</th>
                    <th style={{ textAlign: "left", borderBottom: "1px solid #444", padding: "4px 6px" }}>Summary</th>
                  </tr>
                </thead>
                <tbody>
                  {audit.map((entry) => (
                    <tr key={entry.seq}>
                      <td style={{ padding: "3px 6px" }}>{entry.seq}</td>
                      <td style={{ padding: "3px 6px" }}>{entry.operation}</td>
                      <td style={{ padding: "3px 6px" }}>{entry.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
        <div style={{ display: "flex", gap: 4, marginTop: 8 }}>
          <input
            placeholder="export .json path"
            value={exportPath}
            onChange={(e) => setExportPath(e.target.value)}
            style={{ flex: 1, fontSize: 12 }}
          />
          <button onClick={saveDocument} disabled={loading || componentCount === 0} style={{ fontSize: 12 }}>
            Export Assembly
          </button>
        </div>
        <div style={{ display: "flex", gap: 4, marginTop: 8 }}>
          <input
            placeholder="export .step path"
            value={stepPath}
            onChange={(e) => setStepPath(e.target.value)}
            style={{ flex: 1, fontSize: 12 }}
          />
          <button onClick={saveStep} disabled={loading || componentCount === 0} style={{ fontSize: 12 }}>
            Export STEP (AP242)
          </button>
          <button onClick={inspectStep} disabled={loading} style={{ fontSize: 12 }}>
            Inspect STEP
          </button>
          <button onClick={insertStep} disabled={loading} style={{ fontSize: 12 }}>
            Insert STEP
          </button>
        </div>
        {stepPreview && (
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 8, fontSize: 12 }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", borderBottom: "1px solid #444", padding: "4px 6px" }}>Component</th>
                <th style={{ textAlign: "left", borderBottom: "1px solid #444", padding: "4px 6px" }}>Volume (mm3)</th>
              </tr>
            </thead>
            <tbody>
              {stepPreview.map((row, i) => (
                <tr key={i}>
                  <td style={{ padding: "3px 6px" }}>{row.name}</td>
                  <td style={{ padding: "3px 6px", fontFamily: "monospace" }}>{row.volume_mm3.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

/** Deterministic circular layout — nodes are components, edges are mates. */
function MateGraphSvg({ graph }: { graph: MateGraph }) {
  const width = 320;
  const height = 200;
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) / 2 - 34;
  const points = new Map<string, { x: number; y: number }>();
  graph.nodes.forEach((node, index) => {
    const angle = (2 * Math.PI * index) / Math.max(1, graph.nodes.length) - Math.PI / 2;
    points.set(node.component_id, {
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    });
  });

  return (
    <svg width={width} height={height} role="img" aria-label="Mate graph">
      {graph.edges.map((edge, index) => {
        const a = points.get(edge.component_a);
        const b = points.get(edge.component_b);
        if (!a || !b) return null;
        return (
          <line
            key={index}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke="#888"
            strokeWidth={1}
          />
        );
      })}
      {graph.nodes.map((node) => {
        const point = points.get(node.component_id);
        if (!point) return null;
        return (
          <g key={node.component_id}>
            <circle
              cx={point.x}
              cy={point.y}
              r={node.fixed ? 7 : 5}
              fill={node.fixed ? "#fa3" : "#4af"}
              stroke="#111"
            />
            <text
              x={point.x}
              y={point.y - 10}
              textAnchor="middle"
              fontSize={9}
              fill="#ddd"
            >
              {node.name.length > 10 ? `${node.name.slice(0, 9)}…` : node.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
