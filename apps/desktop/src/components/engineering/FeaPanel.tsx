import { useEffect, useRef, useState } from "react";
import {
  feaSupportedCheck,
  feaMeshGenerate,
  feaRunAnalysis,
  formatStress,
  formatDisplacement,
  safetyFactorColor,
  type FeaMesh,
  type FeaResults,
  type FeaSupportCheck,
  type BoundaryCondition,
} from "../../domain/fea";

type Phase =
  | { step: "idle" }
  | { step: "meshing" }
  | { step: "meshed"; mesh: FeaMesh }
  | { step: "solving" }
  | { step: "solved"; results: FeaResults }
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
  const [phase, setPhase] = useState<Phase>({ step: "idle" });
  const [support, setSupport] = useState<FeaSupportCheck | null>(null);
  const generationRef = useRef(0);
  const meshRef = useRef<FeaMesh | null>(null);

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
      // Find fixed nodes (x ≈ 0 face)
      const fixedNodes = phase.mesh.nodes
        .filter((n) => Math.abs(n.x) < 1e-10)
        .map((n) => n.id);

      // Find force nodes (x ≈ max face)
      const maxX = Math.max(...phase.mesh.nodes.map((n) => n.x));
      const forceNodes = phase.mesh.nodes
        .filter((n) => Math.abs(n.x - maxX) < 1e-10)
        .map((n) => n.id);

      const bcs: BoundaryCondition[] = [
        { type: "fixed", node_ids: fixedNodes },
        { type: "force", node_ids: forceNodes, fx: forceX, fy: 0, fz: 0 },
      ];

      const results = await feaRunAnalysis(materialId, phase.mesh, bcs);
      if (gen !== generationRef.current) return;
      setPhase({ step: "solved", results });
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

      {/* Force */}
      <label>
        Force X (N):
        <input
          type="number"
          value={forceX}
            onChange={(e) => { setForceX(+e.target.value); invalidateOnInput("meshed"); }}
          style={{ width: 80, marginLeft: 8 }}
        />
      </label>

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

      {/* Results */}
      {phase.step === "solved" && (
        <div style={{ marginTop: 8 }}>
          <h4 style={{ margin: "8px 0" }}>Results</h4>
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

      {/* Error */}
      {phase.step === "error" && (
        <div style={{ color: "var(--zf-status-error)", fontSize: 13, marginTop: 8 }}>
          Error: {phase.message}
        </div>
      )}
    </div>
  );
}
