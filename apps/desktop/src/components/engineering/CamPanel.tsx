import { useRef, useState } from "react";
import {
  camFeedsSpeedsLookup,
  camGenerateToolpath,
  computeRpm,
  computeFeedRate,
  formatTime,
  gcodeLineColor,
  type CamSetup,
  type CamResults,
  type CutParams,
  type MaterialFamilyId,
  type ToolMaterialId,
} from "../../domain/cam";

type Phase =
  | { step: "idle" }
  | { step: "generating" }
  | { step: "done"; results: CamResults }
  | { step: "error"; message: string };

const MATERIAL_FAMILIES: { id: MaterialFamilyId; label: string }[] = [
  { id: "steel", label: "Steel" },
  { id: "stainless", label: "Stainless" },
  { id: "aluminum", label: "Aluminum" },
  { id: "titanium", label: "Titanium" },
  { id: "copper", label: "Copper" },
  { id: "plastic", label: "Plastic" },
];

export default function CamPanel() {
  const [materialFamily, setMaterialFamily] = useState<MaterialFamilyId>("aluminum");
  const [toolMaterial, setToolMaterial] = useState<ToolMaterialId>("carbide");
  const [toolDiameter, setToolDiameter] = useState(10);
  const [flutes, setFlutes] = useState(4);
  const [targetDepth, setTargetDepth] = useState(-10);
  const [stepDown, setStepDown] = useState(2);
  const [strategy, setStrategy] = useState<"contour" | "pocket" | "drill">("contour");
  const [phase, setPhase] = useState<Phase>({ step: "idle" });
  const [cutParams, setCutParams] = useState<CutParams | null>(null);
  const generationRef = useRef(0);

  // Lookup feeds & speeds
  const handleLookup = async () => {
    const gen = ++generationRef.current;
    try {
      const params = await camFeedsSpeedsLookup(materialFamily, toolMaterial);
      if (gen !== generationRef.current) return;
      setCutParams(params);
    } catch (e) {
      if (gen !== generationRef.current) return;
      setPhase({ step: "error", message: String(e) });
    }
  };

  const handleGenerate = async () => {
    const gen = ++generationRef.current;
    setPhase({ step: "generating" });
    try {
      // Compute feeds & speeds
      const params = cutParams ?? (await camFeedsSpeedsLookup(materialFamily, toolMaterial));
      if (gen !== generationRef.current) return;
      if (!cutParams) setCutParams(params);

      const rpm = computeRpm(params.sfm, toolDiameter);
      const feedRate = computeFeedRate(rpm, params.feed_per_tooth_mm, flutes);

      // Build a simple 100×50mm contour/pocket boundary
      const boundary: [number, number][] = [
        [0, 0],
        [100, 0],
        [100, 50],
        [0, 50],
      ];

      const opId = "op1";
      let strategyObj;
      if (strategy === "contour") {
        strategyObj = { Contour: { boundary } };
      } else if (strategy === "pocket") {
        strategyObj = { Pocket: { boundary, step_over: 0.5 } };
      } else {
        strategyObj = {
          Drill: {
            positions: [[25, 25] as [number, number], [75, 25] as [number, number]],
            peck_depth_mm: 3,
            dwell_s: 0.5,
          },
        };
      }

      const setup: CamSetup = {
        stock: {
          width_mm: 100,
          height_mm: 50,
          depth_mm: 20,
          origin_offset_mm: [0, 0, 0],
        },
        tool: {
          tool_number: 1,
          name: `${toolDiameter}mm ${toolMaterial} end mill`,
          tool_type: "FlatEndMill",
          diameter_mm: toolDiameter,
          cutting_length_mm: 30,
          flutes,
          tool_material: toolMaterial,
        },
        material: materialFamily,
        operations: [
          {
            id: opId,
            name: strategy === "drill" ? "Drill holes" : `${strategy} pass`,
            strategy: strategyObj,
            target_depth_mm: targetDepth,
            step_down_mm: stepDown,
            safe_height_mm: 5,
            feed_rate_mm_min: feedRate,
            spindle_speed_rpm: rpm,
            cutter_compensation: "Off",
            work_coordinate: "G54",
            multi_axis: {
              enable_4th_axis: false,
              enable_5th_axis: false,
              a_angle_deg: 0,
              b_angle_deg: 0,
              max_angular_velocity: 0,
            },
            tool_length_compensation: false,
            tool_length_offset_mm: 0,
          },
        ],
      };

      const results = await camGenerateToolpath(setup);
      if (gen !== generationRef.current) return;
      setPhase({ step: "done", results });
    } catch (e) {
      if (gen !== generationRef.current) return;
      setPhase({ step: "error", message: String(e) });
    }
  };

  const reset = () => {
    ++generationRef.current;
    setPhase({ step: "idle" });
  };

  /** Invalidate lookup/toolpath when inputs change. */
  const invalidateOnInput = () => {
    ++generationRef.current;
    setCutParams(null);
    if (phase.step === "done") setPhase({ step: "idle" });
  };

  return (
    <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
      <h3 style={{ margin: 0 }}>⚙️ CAM Toolpath</h3>

      {/* Assumptions */}
      <div style={{ fontSize: 12, color: "var(--zf-text-muted)" }}>
        Standalone CAM example · 100 × 50 × 20 mm stock
      </div>

      {/* Material */}
      <label>
        Material:
        <select
          value={materialFamily}
          onChange={(e) => { setMaterialFamily(e.target.value as MaterialFamilyId); invalidateOnInput(); }}
          style={{ marginLeft: 8 }}
        >
          {MATERIAL_FAMILIES.map((m) => (
            <option key={m.id} value={m.id}>{m.label}</option>
          ))}
        </select>
      </label>

      {/* Tool */}
      <div style={{ display: "flex", gap: 8 }}>
        <label>
          Tool:
          <select
            value={toolMaterial}
            onChange={(e) => { setToolMaterial(e.target.value as ToolMaterialId); invalidateOnInput(); }}
            style={{ marginLeft: 4 }}
          >
            <option value="HSS">HSS</option>
            <option value="carbide">Carbide</option>
          </select>
        </label>
        <label>
          Ø (mm):
          <input
            type="number"
            value={toolDiameter}
            onChange={(e) => setToolDiameter(+e.target.value)}
            style={{ width: 50, marginLeft: 4 }}
          />
        </label>
        <label>
          Flutes:
          <input
            type="number"
            value={flutes}
            onChange={(e) => setFlutes(+e.target.value)}
            style={{ width: 40, marginLeft: 4 }}
          />
        </label>
      </div>

      {/* Strategy */}
      <label>
        Strategy:
        <select
          value={strategy}
          onChange={(e) => setStrategy(e.target.value as typeof strategy)}
          style={{ marginLeft: 8 }}
        >
          <option value="contour">Contour</option>
          <option value="pocket">Pocket</option>
          <option value="drill">Drill</option>
        </select>
      </label>

      {/* Depth */}
      <div style={{ display: "flex", gap: 8 }}>
        <label>
          Depth (mm):
          <input
            type="number"
            value={targetDepth}
            onChange={(e) => { setTargetDepth(+e.target.value); invalidateOnInput(); }}
            style={{ width: 60, marginLeft: 4 }}
          />
        </label>
        <label>
          Step-down (mm):
          <input
            type="number"
            value={stepDown}
            onChange={(e) => setStepDown(+e.target.value)}
            style={{ width: 50, marginLeft: 4 }}
          />
        </label>
      </div>

      {/* Feeds & speeds */}
      {cutParams && (
        <div style={{ fontSize: 12, color: "var(--zf-text-muted)", background: "var(--zf-surface-panel-sunken)", padding: 8, borderRadius: 4 }}>
          SFM: {cutParams.sfm} | Feed/tooth: {cutParams.feed_per_tooth_mm}mm |
          RPM: {computeRpm(cutParams.sfm, toolDiameter).toFixed(0)} |
          Feed: {computeFeedRate(computeRpm(cutParams.sfm, toolDiameter), cutParams.feed_per_tooth_mm, flutes).toFixed(0)} mm/min
        </div>
      )}

      {/* Actions */}
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={handleLookup}>Lookup Feeds & Speeds</button>
        <button onClick={handleGenerate} disabled={phase.step === "generating"}>
          {phase.step === "generating" ? "Generating…" : "Generate Toolpath"}
        </button>
        <button onClick={reset}>Reset</button>
      </div>

      {/* Results */}
      {phase.step === "done" && (
        <div style={{ marginTop: 8 }}>
          <h4 style={{ margin: "8px 0" }}>Results</h4>
          <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}>
            <tbody>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Estimated Time</td>
                <td style={{ padding: "4px 8px" }}>{formatTime(phase.results.estimated_time_s)}</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Total Distance</td>
                <td style={{ padding: "4px 8px" }}>{phase.results.total_distance_mm.toFixed(1)} mm</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Rapid Moves</td>
                <td style={{ padding: "4px 8px" }}>{phase.results.rapid_count}</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>Cutting Moves</td>
                <td style={{ padding: "4px 8px" }}>{phase.results.cutting_count}</td>
              </tr>
            </tbody>
          </table>

          <h4 style={{ margin: "12px 0 4px" }}>G-code Preview</h4>
          <pre
            style={{
              background: "var(--zf-surface-panel-sunken)",
              padding: 8,
              borderRadius: 4,
              fontSize: 11,
              maxHeight: 300,
              overflow: "auto",
              lineHeight: 1.5,
            }}
          >
            {phase.results.gcode.map((line, i) => (
              <div key={i} style={{ color: gcodeLineColor(line) }}>
                {line || "\u00A0"}
              </div>
            ))}
          </pre>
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
