import { useState, useCallback, useEffect } from "react";
import {
  assemblyState,
  detectInterference,
  generateExplodedView,
  solveAssembly,
  type AssemblyModel,
  type ComponentInstance,
  type InterferenceReport,
  type ExplodedPosition,
  type SolveResult,
} from "../../domain/assembly";

interface Props {
  components: ComponentInstance[];
}

/**
 * Assembly panel: solve, interference detection, exploded view.
 *
 * The kernel owns the assembly, so the panel reads it back (`assembly_state`)
 * and runs each action against the session model rather than a locally
 * assembled list. The `components` prop only seeds the count until that read
 * completes.
 */
export function AssemblyPanel({ components }: Props) {
  const [interference, setInterference] = useState<InterferenceReport | null>(null);
  const [exploded, setExploded] = useState<ExplodedPosition[] | null>(null);
  const [solve, setSolve] = useState<SolveResult | null>(null);
  const [model, setModel] = useState<AssemblyModel | null>(null);
  const [scaleFactor, setScaleFactor] = useState(2.0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setModel(await assemblyState());
    } catch {
      // No session assembly readable yet (e.g. outside a Tauri host): keep the
      // prop-derived count rather than failing the whole panel.
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const componentCount = model ? model.components.length : components.length;

  const runSolve = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setSolve(await solveAssembly());
      await refresh();
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, [refresh]);

  const runInterference = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setInterference(await detectInterference());
      await refresh();
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, [refresh]);

  const runExploded = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setExploded(await generateExplodedView(scaleFactor));
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, [scaleFactor]);

  return (
    <div className="assembly-panel" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
      <h3 style={{ margin: 0 }}>Assembly</h3>
      <p style={{ margin: 0, opacity: 0.7, fontSize: 13 }}>
        {componentCount} component{componentCount !== 1 ? "s" : ""}
      </p>

      {error && (
        <div style={{ color: "#f44", fontSize: 13 }}>{error}</div>
      )}

      {/* Mate solve */}
      <div style={{ borderTop: "1px solid #333", paddingTop: 12 }}>
        <h4 style={{ margin: "0 0 8px" }}>Solve Mates</h4>
        <button onClick={runSolve} disabled={loading} style={{ marginTop: 8 }}>
          {loading ? "Solving…" : "Solve Assembly"}
        </button>
        {solve && (
          <div style={{ marginTop: 8, fontSize: 13 }}>
            <div>
              {solve.converged ? "✓ Converged" : "✗ Not converged"} in {solve.iterations}{" "}
              iteration{solve.iterations !== 1 ? "s" : ""} — residual{" "}
              {solve.max_residual_mm.toFixed(4)} mm, {solve.dof} DOF remaining
            </div>
            {solve.unsupported.length > 0 && (
              <div style={{ color: "#fa3", marginTop: 4 }}>
                Not enforced by the positional solver: {solve.unsupported.join(", ")}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interference detection */}
      <div style={{ borderTop: "1px solid #333", paddingTop: 12 }}>
        <h4 style={{ margin: "0 0 8px" }}>Interference Detection</h4>
        <button onClick={runInterference} disabled={loading || componentCount < 2} style={{ marginTop: 8 }}>
          {loading ? "Checking…" : "Detect Interference"}
        </button>

        {interference && (
          <div style={{ marginTop: 8, fontSize: 13 }}>
            {interference.has_interference ? (
              <div>
                <strong style={{ color: "#f44" }}>
                  ⚠ {interference.pairs.length} interference{interference.pairs.length !== 1 ? "s" : ""} found
                </strong>
                <ul style={{ margin: "4px 0 0", paddingLeft: 20 }}>
                  {interference.pairs.map((p, i) => (
                    <li key={i}>
                      {p.component_a.id} ↔ {p.component_b.id}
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
      <div style={{ borderTop: "1px solid #333", paddingTop: 12 }}>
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
                    <td style={{ padding: "4px 8px" }}>{pos.component_id.id}</td>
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
    </div>
  );
}
