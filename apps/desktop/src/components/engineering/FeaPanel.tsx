import { useEffect, useRef, useState } from "react";
import {
  feaSupportedCheck,
  feaMeshGenerate,
  feaRunAnalysis,
  feaRunThermal,
  feaRunModal,
  topoptRun,
  formatStress,
  formatDisplacement,
  formatTemperature,
  formatFrequency,
  safetyFactorColor,
  type FeaMesh,
  type FeaResults,
  type FeaSupportCheck,
  type BoundaryCondition,
  type TopologyOptResult,
} from "../../domain/fea";
import {
  summarizeBoundaryConditions,
  useLastFeaRun,
} from "../../domain/feaValidationReport";

type Phase =
  | { step: "idle" }
  | { step: "meshing" }
  | { step: "meshed"; mesh: FeaMesh }
  | { step: "solving" }
  | { step: "solved"; results: FeaResults }
  | { step: "thermal_solved"; temperatures: number[]; converged: boolean; max_t: number; min_t: number }
  | { step: "modal_solved"; frequencies: number[] }
  | { step: "topopt_solved"; result: TopologyOptResult }
  | { step: "error"; message: string };

const MATERIALS = [
  { id: "a36", label: "A36 Steel" },
  { id: "6061-t6", label: "6061-T6 Aluminum" },
  { id: "7075-t6", label: "7075-T6 Aluminum" },
  { id: "304-stainless", label: "304 Stainless" },
  { id: "ti-6al-4v", label: "Ti-6Al-4V" },
];

export default function FeaPanel() {
  const [geometryType, setGeometryType] = useState("box");
  const [dims, setDims] = useState({ dx: 100, dy: 20, dz: 10 });
  const [materialId, setMaterialId] = useState("a36");
  const [forceX, setForceX] = useState(10000);
  const [analysisType, setAnalysisType] = useState<"structural" | "thermal" | "modal" | "topopt">("structural");
  const [temperatureBC, setTemperatureBC] = useState(373.15);
  const [ambientTemp, setAmbientTemp] = useState(293.15);
  const [convectionCoeff, setConvectionCoeff] = useState(10.0);
  const [nModes, setNModes] = useState(6);
  const [volumeFraction, setVolumeFraction] = useState(0.5);
  const [phase, setPhase] = useState<Phase>({ step: "idle" });
  const [support, setSupport] = useState<FeaSupportCheck | null>(null);
  const generationRef = useRef(0);
  const meshRef = useRef<FeaMesh | null>(null);
  // Session-scoped structural-run record for Education → EDU-016 reports.
  const publishFeaRun = useLastFeaRun((s) => s.publish);
  const clearFeaRun = useLastFeaRun((s) => s.clear);

  // Check kernel FEA support whenever the geometry type changes.
  const checkSupport = async () => {
    try {
      const result = await feaSupportedCheck(geometryType);
      setSupport(result);
    } catch (e) {
      setPhase({ step: "error", message: String(e) });
    }
  };

  useEffect(() => {
    void checkSupport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geometryType]);

  const handleMesh = async () => {
    const gen = ++generationRef.current;
    setPhase({ step: "meshing" });
    try {
      const mesh = await feaMeshGenerate(geometryType, [dims.dx, dims.dy, dims.dz]);
      if (gen !== generationRef.current) return;
      meshRef.current = mesh;
      setPhase({ step: "meshed", mesh });
    } catch (e) {
      if (gen !== generationRef.current) return;
      setPhase({ step: "error", message: String(e) });
    }
  };

  const handleSolve = async () => {
    if (phase.step !== "meshed") return;
    const gen = ++generationRef.current;
    setPhase({ step: "solving" });
    try {
      const fixedNodes = phase.mesh.nodes
        .filter((n) => Math.abs(n.x) < 1e-10)
        .map((n) => n.id);
      const maxX = Math.max(...phase.mesh.nodes.map((n) => n.x));
      const forceNodes = phase.mesh.nodes
        .filter((n) => Math.abs(n.x - maxX) < 1e-10)
        .map((n) => n.id);

      if (analysisType === "structural") {
        const bcs: BoundaryCondition[] = [
          { type: "fixed", node_ids: fixedNodes },
          { type: "force", node_ids: forceNodes, fx: forceX, fy: 0, fz: 0 },
        ];
        const results = await feaRunAnalysis(materialId, phase.mesh, bcs);
        if (gen !== generationRef.current) return;
        setPhase({ step: "solved", results });
        // Publish structural evidence for Education → EDU-016 validation
        // reports (session-scoped record; never persisted, never estimated).
        publishFeaRun({
          ran_at: new Date().toISOString(),
          analysis: "structural",
          geometry_type: geometryType,
          dims_mm: { dx: dims.dx, dy: dims.dy, dz: dims.dz },
          material_id: materialId,
          material_label: MATERIALS.find((m) => m.id === materialId)?.label ?? materialId,
          applied_force_n: forceX,
          boundary_conditions: summarizeBoundaryConditions(bcs),
          mesh: {
            nodes: phase.mesh.nodes.length,
            elements: phase.mesh.elements.length,
          },
          results: {
            max_displacement_m: results.max_displacement_m,
            max_von_mises_pa: results.max_von_mises_pa,
            min_safety_factor: results.min_safety_factor,
            converged: results.converged,
            solver: results.solver,
          },
        });
      } else if (analysisType === "thermal") {
        const hotNodes = phase.mesh.nodes
          .filter((n) => Math.abs(n.x) < 1e-10)
          .map((n) => n.id);
        const coldFaces: [number, number, number][] = [];
        // Apply convection on the max-X face elements
        for (const elem of phase.mesh.elements) {
          const n0 = phase.mesh.nodes.find((n) => n.id === elem.n0);
          const n1 = phase.mesh.nodes.find((n) => n.id === elem.n1);
          const n2 = phase.mesh.nodes.find((n) => n.id === elem.n2);
          if (n0 && n1 && n2 && Math.abs(n0.x - maxX) < 1e-10 && Math.abs(n1.x - maxX) < 1e-10 && Math.abs(n2.x - maxX) < 1e-10) {
            coldFaces.push([elem.n0, elem.n1, elem.n2]);
          }
        }
        const bcs: BoundaryCondition[] = [
          { type: "thermal", node_ids: hotNodes, temperature_k: temperatureBC },
        ];
        if (coldFaces.length > 0) {
          bcs.push({ type: "convection", face_nodes: coldFaces, h_coeff: convectionCoeff, ambient_temperature_k: ambientTemp });
        }
        const thermal = await feaRunThermal(materialId, phase.mesh, bcs);
        if (gen !== generationRef.current) return;
        setPhase({ step: "thermal_solved", temperatures: thermal.temperatures, converged: thermal.converged, max_t: thermal.max_temperature_k, min_t: thermal.min_temperature_k });
        // Non-structural run — the validation-report record now describes this
        // session's LAST run, which is not structural evidence. Clear it rather
        // than let the report show stale numbers.
        clearFeaRun();
      } else if (analysisType === "modal") {
        // Modal analysis
        const bcs: BoundaryCondition[] = [
          { type: "fixed", node_ids: fixedNodes },
        ];
        const modal = await feaRunModal(materialId, phase.mesh, bcs, nModes);
        if (gen !== generationRef.current) return;
        setPhase({ step: "modal_solved", frequencies: modal.frequencies_hz });
        clearFeaRun();
      } else {
        // Topology optimization — fixed face is the non-design (preserve) region.
        const bcs: BoundaryCondition[] = [
          { type: "fixed", node_ids: fixedNodes },
          { type: "force", node_ids: forceNodes, fx: forceX, fy: 0, fz: 0 },
        ];
        const result = await topoptRun(materialId, phase.mesh, bcs, volumeFraction, 100);
        if (gen !== generationRef.current) return;
        setPhase({ step: "topopt_solved", result });
        clearFeaRun();
      }
    } catch (e) {
      if (gen !== generationRef.current) return;
      setPhase({ step: "error", message: String(e) });
    }
  };

  const reset = () => {
    ++generationRef.current;
    setPhase({ step: "idle" });
  };

  /** Invalidate mesh/results when inputs change. */
  const invalidateOnInput = (clearTo: "idle" | "meshed") => {
    ++generationRef.current;
    if (clearTo === "idle") setPhase({ step: "idle" });
    else if (phase.step === "solved" && meshRef.current) setPhase({ step: "meshed", mesh: meshRef.current });
  };

  return (
    <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
      <h3 style={{ margin: 0 }}>🔬 FEA Analysis</h3>
      {support && (
        <div style={{ fontSize: 12, color: support.supported ? "var(--zf-status-success)" : "var(--zf-status-warning)" }}>
          {support.supported
            ? `Kernel FEA supports "${support.geometry_type}" · ${support.available_materials.length} materials`
            : `Kernel FEA does not yet support "${support.geometry_type}"`}
        </div>
      )}

      {/* Assumptions */}
      <div style={{ fontSize: 12, color: "var(--zf-text-muted)" }}>
        Standalone box analysis · fixed at X = 0, force applied at max X face
      </div>

      {/* Geometry type */}
      <label>
        Geometry:
        <select
          value={geometryType}
          onChange={(e) => setGeometryType(e.target.value)}
          style={{ marginLeft: 8 }}
        >
          <option value="box">Box</option>
          <option value="cylinder" disabled>Cylinder (v2)</option>
          <option value="prism" disabled>Prism (v2)</option>
        </select>
      </label>

      {/* Dimensions */}
      <div style={{ display: "flex", gap: 8 }}>
        <label>
          X (mm):
          <input
            type="number"
            value={dims.dx}
            onChange={(e) => { setDims({ ...dims, dx: +e.target.value }); invalidateOnInput("idle"); }}
            style={{ width: 60, marginLeft: 4 }}
          />
        </label>
        <label>
          Y (mm):
          <input
            type="number"
            value={dims.dy}
            onChange={(e) => { setDims({ ...dims, dy: +e.target.value }); invalidateOnInput("idle"); }}
            style={{ width: 60, marginLeft: 4 }}
          />
        </label>
        <label>
          Z (mm):
          <input
            type="number"
            value={dims.dz}
            onChange={(e) => { setDims({ ...dims, dz: +e.target.value }); invalidateOnInput("idle"); }}
            style={{ width: 60, marginLeft: 4 }}
          />
        </label>
      </div>

      {/* Analysis type */}
      <label>
        Analysis:
        <select
          value={analysisType}
          onChange={(e) => { setAnalysisType(e.target.value as "structural" | "thermal" | "modal"); invalidateOnInput("meshed"); }}
          style={{ marginLeft: 8 }}
        >
          <option value="structural">Structural (linear elastic)</option>
          <option value="thermal">Thermal (steady-state)</option>
          <option value="modal">Modal (natural frequencies)</option>
          <option value="topopt">Topology optimization (SIMP)</option>
        </select>
      </label>

      {/* Material */}
      <label>
        Material:
        <select
          value={materialId}
          onChange={(e) => { setMaterialId(e.target.value); invalidateOnInput("meshed"); }}
          style={{ marginLeft: 8 }}
        >
          {MATERIALS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
      </label>

      {/* Structural / topopt: Force */}
      {(analysisType === "structural" || analysisType === "topopt") && (
        <label>
          Force X (N):
          <input
            type="number"
            value={forceX}
            onChange={(e) => { setForceX(+e.target.value); invalidateOnInput("meshed"); }}
            style={{ width: 80, marginLeft: 8 }}
          />
        </label>
      )}

      {/* Thermal: boundary conditions */}
      {analysisType === "thermal" && (
        <>
          <label>
            Hot face temperature (K):
            <input
              type="number"
              value={temperatureBC}
              onChange={(e) => { setTemperatureBC(+e.target.value); invalidateOnInput("meshed"); }}
              style={{ width: 80, marginLeft: 8 }}
            />
          </label>
          <label>
            Ambient temperature (K):
            <input
              type="number"
              value={ambientTemp}
              onChange={(e) => { setAmbientTemp(+e.target.value); invalidateOnInput("meshed"); }}
              style={{ width: 80, marginLeft: 8 }}
            />
          </label>
          <label>
            Convection coeff (W/m²K):
            <input
              type="number"
              value={convectionCoeff}
              onChange={(e) => { setConvectionCoeff(+e.target.value); invalidateOnInput("meshed"); }}
              style={{ width: 80, marginLeft: 8 }}
            />
          </label>
        </>
      )}

      {/* Modal: number of modes */}
      {analysisType === "modal" && (
        <label>
          Number of modes:
          <input
            type="number"
            value={nModes}
            min={1}
            max={50}
            onChange={(e) => { setNModes(+e.target.value); invalidateOnInput("meshed"); }}
            style={{ width: 60, marginLeft: 8 }}
          />
        </label>
      )}

      {/* Topology optimization: target volume fraction */}
      {analysisType === "topopt" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <label>
            Target volume fraction: {volumeFraction.toFixed(2)}
            <input
              type="range"
              min={0.05}
              max={0.95}
              step={0.05}
              value={volumeFraction}
              onChange={(e) => { setVolumeFraction(+e.target.value); invalidateOnInput("meshed"); }}
              style={{ width: 220, marginLeft: 8 }}
            />
          </label>
          <div style={{ fontSize: 11, color: "var(--zf-text-muted)" }}>
            SIMP removes material under fixed loads until this fraction of the design
            domain remains. Fixed face = non-design region.
          </div>
        </div>
      )}

      {/* Actions */}
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={handleMesh} disabled={phase.step === "meshing" || phase.step === "solving"}>
          {phase.step === "meshing" ? "Meshing…" : "Generate Mesh"}
        </button>
        <button
          onClick={handleSolve}
          disabled={phase.step !== "meshed"}
        >
          {phase.step === "solving" ? "Solving…" : "Run FEA"}
        </button>
        <button onClick={reset}>Reset</button>
      </div>

      {/* Mesh info */}
      {phase.step === "meshed" && (
        <div style={{ fontSize: 13, color: "var(--zf-text-muted)" }}>
          Mesh: {phase.mesh.nodes.length} nodes, {phase.mesh.elements.length} elements
        </div>
      )}

      {/* Results: Structural */}
      {phase.step === "solved" && (
        <div style={{ marginTop: 8 }}>
          <h4 style={{ margin: "8px 0" }}>Structural Results</h4>
          <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}>
            <tbody>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Max Displacement</td>
                <td style={{ padding: "4px 8px" }}>{formatDisplacement(phase.results.max_displacement_m)}</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Max Von Mises</td>
                <td style={{ padding: "4px 8px" }}>{formatStress(phase.results.max_von_mises_pa)}</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Min Safety Factor</td>
                <td style={{ padding: "4px 8px", color: safetyFactorColor(phase.results.min_safety_factor) }}>
                  {phase.results.min_safety_factor.toFixed(2)}
                </td>
              </tr>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Elements</td>
                <td style={{ padding: "4px 8px" }}>{phase.results.element_count}</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Converged</td>
                <td style={{ padding: "4px 8px" }}>{phase.results.converged ? "Yes" : "No"}</td>
              </tr>
            </tbody>
          </table>

          <h4 style={{ margin: "12px 0 4px" }}>Element Stresses</h4>
          <div style={{ maxHeight: 200, overflow: "auto", fontSize: 12 }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", padding: "2px 6px" }}>Elem</th>
                  <th style={{ textAlign: "right", padding: "2px 6px" }}>Von Mises</th>
                  <th style={{ textAlign: "right", padding: "2px 6px" }}>Safety Factor</th>
                </tr>
              </thead>
              <tbody>
                {phase.results.stresses.slice(0, 50).map((s) => (
                  <tr key={s.element_id}>
                    <td style={{ padding: "2px 6px" }}>{s.element_id}</td>
                    <td style={{ padding: "2px 6px", textAlign: "right" }}>{formatStress(s.von_mises_pa)}</td>
                    <td
                      style={{
                        padding: "2px 6px",
                        textAlign: "right",
                        color: safetyFactorColor(s.safety_factor),
                      }}
                    >
                      {s.safety_factor < 1000 ? s.safety_factor.toFixed(2) : "∞"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Results: Thermal */}
      {phase.step === "thermal_solved" && (
        <div style={{ marginTop: 8 }}>
          <h4 style={{ margin: "8px 0" }}>Thermal Results</h4>
          <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}>
            <tbody>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Converged</td>
                <td style={{ padding: "4px 8px" }}>{phase.converged ? "Yes" : "No"}</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Max Temperature</td>
                <td style={{ padding: "4px 8px" }}>{formatTemperature(phase.max_t)}</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Min Temperature</td>
                <td style={{ padding: "4px 8px" }}>{formatTemperature(phase.min_t)}</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Nodes</td>
                <td style={{ padding: "4px 8px" }}>{phase.temperatures.length}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Results: Modal */}
      {phase.step === "modal_solved" && (
        <div style={{ marginTop: 8 }}>
          <h4 style={{ margin: "8px 0" }}>Modal Results — Natural Frequencies</h4>
          <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", padding: "4px 8px" }}>Mode</th>
                <th style={{ textAlign: "right", padding: "4px 8px" }}>Frequency</th>
              </tr>
            </thead>
            <tbody>
              {phase.frequencies.map((f, i) => (
                <tr key={i}>
                  <td style={{ padding: "4px 8px" }}>{i + 1}</td>
                  <td style={{ padding: "4px 8px", textAlign: "right" }}>{formatFrequency(f)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Results: Topology optimization */}
      {phase.step === "topopt_solved" && (
        <div style={{ marginTop: 8 }}>
          <h4 style={{ margin: "8px 0" }}>Topology Optimization Results</h4>
          <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}>
            <tbody>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Converged</td>
                <td style={{ padding: "4px 8px" }}>{phase.result.converged ? "Yes" : "No"}</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Iterations</td>
                <td style={{ padding: "4px 8px" }}>{phase.result.iterations}</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Final volume fraction</td>
                <td style={{ padding: "4px 8px" }}>{phase.result.final_volume_fraction.toFixed(3)}</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Volume reduction</td>
                <td style={{ padding: "4px 8px" }}>{phase.result.volume_reduction_pct.toFixed(1)}%</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Final compliance</td>
                <td style={{ padding: "4px 8px" }}>{phase.result.final_compliance.toExponential(3)}</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Elements removed</td>
                <td style={{ padding: "4px 8px" }}>{phase.result.removed_elements}</td>
              </tr>
            </tbody>
          </table>
          <div style={{ fontSize: 12, color: "var(--zf-text-muted)", marginTop: 6 }}>
            Optimized mesh: {phase.result.optimized_mesh.nodes.length} nodes,{" "}
            {phase.result.optimized_mesh.elements.length} elements.
            {phase.result.history.length > 0 && (
              <> Compliance: {phase.result.history[0].compliance.toExponential(2)} → {phase.result.history[phase.result.history.length - 1].compliance.toExponential(2)}.</>
            )}
          </div>
        </div>
      )}

      {/* Error */}
      {phase.step === "error" && (
        <div style={{ color: "var(--zf-status-error)", fontSize: 13, marginTop: 8 }}>
          Error: {phase.message}
        </div>
      )}
    </div>
  );
}
