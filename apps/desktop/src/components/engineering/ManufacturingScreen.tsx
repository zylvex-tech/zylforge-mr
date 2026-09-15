import { useEffect, useState } from "react";
import {
  materialsAll,
  manufacturingEstimateCost,
  manufacturingFabricationPlan,
  type CostEstimate,
  type FabricationPlan,
  type KernelMaterial,
} from "../../domain/manufacturing";

// Manufacturing planning — cost estimation and fabrication sequence, computed
// by the kernel's manufacturing module. Volume comes from the user (or the last
// kernel measurement); the kernel resolves real material density/cost and
// returns measured cost line items + a standard operation sequence. The
// material list is loaded from the kernel (materials_all) so its prefixed ids
// ("steel_1018") — not the frontend library's short ids — drive every lookup.

export default function ManufacturingScreen() {
  // Cost inputs
  const [partName, setPartName] = useState("Bracket");
  const [materialId, setMaterialId] = useState("steel_1018");
  const [volumeMm3, setVolumeMm3] = useState(125000);
  const [machiningTime, setMachiningTime] = useState(45);
  const [quantity, setQuantity] = useState(1);
  const [wasteFactor, setWasteFactor] = useState(1.15);
  const [machineRate, setMachineRate] = useState(75);
  const [laborRate, setLaborRate] = useState(55);
  const [estimate, setEstimate] = useState<CostEstimate | null>(null);

  // Fabrication inputs
  const [hasMilling, setHasMilling] = useState(true);
  const [hasTurning, setHasTurning] = useState(false);
  const [hasDrilling, setHasDrilling] = useState(true);
  const [surfaceRa, setSurfaceRa] = useState(3.2);
  const [plan, setPlan] = useState<FabricationPlan | null>(null);

  const [materials, setMaterials] = useState<KernelMaterial[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    materialsAll()
      .then((list) => {
        if (cancelled) return;
        setMaterials(list);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function runEstimate(): Promise<void> {
    setError(null);
    setBusy(true);
    try {
      const estimate = await manufacturingEstimateCost({
        material_id: materialId,
        volume_mm3: volumeMm3,
        machining_time_min: machiningTime,
        waste_factor: wasteFactor,
        machine_rate_usd_hr: machineRate,
        labor_rate_usd_hr: laborRate,
        overhead_multiplier: 1.35,
        quantity,
      });
      setEstimate(estimate);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function runPlan(): Promise<void> {
    setError(null);
    setBusy(true);
    try {
      const plan = await manufacturingFabricationPlan(
        partName,
        materialId,
        hasMilling,
        hasTurning,
        hasDrilling,
        surfaceRa,
      );
      setPlan(plan);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "auto" }}>
      <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--zf-border-default)" }}>
        <h2 style={{ margin: 0 }}>Manufacturing Planning</h2>
        <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--zf-text-muted)" }}>
          Cost estimation and fabrication sequences from the kernel's manufacturing module.
        </p>
      </div>

      <div style={{ display: "flex", gap: 24, padding: 16, flexWrap: "wrap" }}>
        {/* Cost estimator */}
        <section style={{ flex: "1 1 320px", minWidth: 300 }}>
          <h3 style={{ margin: "0 0 8px" }}>Cost Estimate</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <label>
              Material:
              <select value={materialId} onChange={(e) => setMaterialId(e.target.value)} style={{ marginLeft: 8 }}>
                {materials.length === 0 && <option value={materialId}>{materialId}</option>}
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </label>
            <label>
              Volume (mm³):
              <input type="number" value={volumeMm3} onChange={(e) => setVolumeMm3(+e.target.value)} style={{ width: 100, marginLeft: 8 }} />
            </label>
            <label>
              Machining time (min):
              <input type="number" value={machiningTime} onChange={(e) => setMachiningTime(+e.target.value)} style={{ width: 80, marginLeft: 8 }} />
            </label>
            <label>
              Quantity:
              <input type="number" min={1} value={quantity} onChange={(e) => setQuantity(+e.target.value)} style={{ width: 60, marginLeft: 8 }} />
            </label>
            <div style={{ display: "flex", gap: 8 }}>
              <label>
                Waste factor:
                <input type="number" step={0.05} value={wasteFactor} onChange={(e) => setWasteFactor(+e.target.value)} style={{ width: 60, marginLeft: 4 }} />
              </label>
              <label>
                Machine $/hr:
                <input type="number" value={machineRate} onChange={(e) => setMachineRate(+e.target.value)} style={{ width: 60, marginLeft: 4 }} />
              </label>
              <label>
                Labor $/hr:
                <input type="number" value={laborRate} onChange={(e) => setLaborRate(+e.target.value)} style={{ width: 60, marginLeft: 4 }} />
              </label>
            </div>
            <button onClick={() => void runEstimate()} disabled={busy}>
              {busy ? "Computing…" : "Estimate Cost"}
            </button>
          </div>

          {estimate && (
            <div style={{ marginTop: 12 }}>
              <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}>
                <tbody>
                  {estimate.line_items.map((item, i) => (
                    <tr key={i}>
                      <td style={{ padding: "4px 8px", color: "var(--zf-text-muted)" }}>{item.category}</td>
                      <td style={{ padding: "4px 8px" }}>{item.description}</td>
                      <td style={{ padding: "4px 8px", textAlign: "right" }}>
                        {estimate.currency === "USD" ? `$${item.total_cost.toFixed(2)}` : `${item.total_cost.toFixed(2)}`}
                      </td>
                    </tr>
                  ))}
                  <tr style={{ borderTop: "1px solid var(--zf-border-default)" }}>
                    <td style={{ padding: "4px 8px", fontWeight: "bold" }}>TOTAL</td>
                    <td style={{ padding: "4px 8px" }} />
                    <td style={{ padding: "4px 8px", textAlign: "right", fontWeight: "bold" }}>
                      ${estimate.total_cost.toFixed(2)} {estimate.currency}
                      {quantity > 1 ? ` (${quantity} parts)` : ""}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Fabrication plan */}
        <section style={{ flex: "1 1 320px", minWidth: 300 }}>
          <h3 style={{ margin: "0 0 8px" }}>Fabrication Plan</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <label>
              Part name:
              <input value={partName} onChange={(e) => setPartName(e.target.value)} style={{ marginLeft: 8, width: 160 }} />
            </label>
            <div style={{ display: "flex", gap: 12 }}>
              <label><input type="checkbox" checked={hasMilling} onChange={(e) => setHasMilling(e.target.checked)} /> Milling</label>
              <label><input type="checkbox" checked={hasTurning} onChange={(e) => setHasTurning(e.target.checked)} /> Turning</label>
              <label><input type="checkbox" checked={hasDrilling} onChange={(e) => setHasDrilling(e.target.checked)} /> Drilling</label>
            </div>
            <label>
              Surface finish Ra (µm):
              <input type="number" step={0.1} value={surfaceRa} onChange={(e) => setSurfaceRa(+e.target.value)} style={{ width: 60, marginLeft: 8 }} />
            </label>
            <button onClick={() => void runPlan()} disabled={busy}>
              {busy ? "Generating…" : "Generate Plan"}
            </button>
          </div>

          {plan && (
            <div style={{ marginTop: 12, fontSize: 13 }}>
              <p>
                <strong>{plan.part_name}</strong> · {plan.material} · {plan.total_time_min.toFixed(0)} min total
              </p>
              <ol style={{ paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6 }}>
                {plan.steps.map((step) => (
                  <li key={step.step_number}>
                    <strong>{step.operation}</strong> — {step.machine} ({step.estimated_time_min.toFixed(0)} min)
                    <div style={{ fontSize: 12, color: "var(--zf-text-muted)" }}>{step.description}</div>
                    {step.notes && <div style={{ fontSize: 11, color: "var(--zf-text-muted)" }}>{step.notes}</div>}
                  </li>
                ))}
              </ol>
              {plan.quality_requirements.length > 0 && (
                <div>
                  <strong style={{ fontSize: 12 }}>Quality requirements</strong>
                  <ul style={{ margin: "4px 0", paddingLeft: 18, fontSize: 12, color: "var(--zf-text-muted)" }}>
                    {plan.quality_requirements.map((q, i) => <li key={i}>{q}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {error && (
        <p role="alert" style={{ color: "var(--zf-status-error)", padding: "0 16px 16px", fontSize: 13 }}>{error}</p>
      )}
    </div>
  );
}
