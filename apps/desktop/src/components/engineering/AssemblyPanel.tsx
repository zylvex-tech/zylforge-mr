import { useState, useCallback } from "react";
import {
  detectInterference,
  generateExplodedView,
  type ComponentInstance,
  type InterferenceReport,
  type ExplodedPosition,
} from "../../domain/assembly";

interface Props {
  components: ComponentInstance[];
}

/**
 * Assembly panel: interference detection + exploded view.
 * Wired to assembly_detect_interference and assembly_generate_exploded_view IPC.
 */
export function AssemblyPanel({ components }: Props) {
  const [interference, setInterference] = useState<InterferenceReport | null>(null);
  const [exploded, setExploded] = useState<ExplodedPosition[] | null>(null);
  const [scaleFactor, setScaleFactor] = useState(2.0);
  const [extentMm, setExtentMm] = useState(100.0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runInterference = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const report = await detectInterference(components, extentMm);
      setInterference(report);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, [components, extentMm]);

  const runExploded = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const positions = await generateExplodedView(components, scaleFactor);
      setExploded(positions);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, [components, scaleFactor]);

  return (
    <div className="assembly-panel" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
      <h3 style={{ margin: 0 }}>Assembly</h3>
      <p style={{ margin: 0, opacity: 0.7, fontSize: 13 }}>
        {components.length} component{components.length !== 1 ? "s" : ""}
      </p>

      {error && (
        <div style={{ color: "#f44", fontSize: 13 }}>{error}</div>
      )}

      {/* Interference detection */}
      <div style={{ borderTop: "1px solid #333", paddingTop: 12 }}>
        <h4 style={{ margin: "0 0 8px" }}>Interference Detection</h4>
        <label style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
          Default extent (mm):
          <input
            type="number"
            value={extentMm}
            onChange={(e) => setExtentMm(Number(e.target.value))}
            style={{ width: 80 }}
            min={1}
          />
        </label>
        <button onClick={runInterference} disabled={loading || components.length < 2} style={{ marginTop: 8 }}>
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
        <button onClick={runExploded} disabled={loading || components.length === 0} style={{ marginTop: 8 }}>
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
