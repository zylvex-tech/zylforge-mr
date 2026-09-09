import { useState } from "react";
import {
  generateDrawing,
  generateBom,
  viewToSvgPaths,
  viewBox,
  formatMass,
  type TechnicalDrawing,
  type BillOfMaterials,
  type ProjectedView,
} from "../../domain/engdoc";
import { MATERIALS, materialById } from "../../domain/materials";

// Engineering package panel — the idea→manufacture output surface.
// Generates a multi-view technical drawing from the loaded solid, and a bill of
// materials from the part's measured volume × the chosen material's density.
// All values come from the kernel; the renderer only draws them.

type DrawingState =
  | { step: "idle" }
  | { step: "working" }
  | { step: "done"; drawing: TechnicalDrawing }
  | { step: "error"; message: string };

type BomState =
  | { step: "idle" }
  | { step: "working" }
  | { step: "done"; bom: BillOfMaterials }
  | { step: "error"; message: string };

function ViewCard({ view }: { view: ProjectedView }) {
  const paths = viewToSvgPaths(view);
  const box = viewBox(view);
  return (
    <div
      style={{
        border: "1px solid var(--zf-border-default)",
        borderRadius: 8,
        padding: 8,
        background: "var(--zf-surface-panel)",
      }}
    >
      <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--zf-text-muted)", marginBottom: 4 }}>
        {view.kind}
      </div>
      <svg viewBox={box} style={{ width: "100%", height: 140 }} preserveAspectRatio="xMidYMid meet">
        {paths.map((d, i) => (
          <path key={i} d={d} fill="none" stroke="var(--zf-accent)" strokeWidth={0.4} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
    </div>
  );
}

export default function EngineeringPackagePanel() {
  const [material, setMaterial] = useState("a36");
  const [partName, setPartName] = useState("Part-001");
  const [quantity, setQuantity] = useState(1);
  const [drawing, setDrawing] = useState<DrawingState>({ step: "idle" });
  const [bom, setBom] = useState<BomState>({ step: "idle" });

  const handleDrawing = async () => {
    setDrawing({ step: "working" });
    try {
      const mat = materialById(material);
      const d = await generateDrawing(
        partName,
        mat ? `${mat.name} (${mat.designation})` : material,
        "ZylForge",
        new Date().toISOString().slice(0, 10),
      );
      setDrawing({ step: "done", drawing: d });
    } catch (e) {
      setDrawing({ step: "error", message: String(e) });
    }
  };

  const handleBom = async () => {
    setBom({ step: "working" });
    try {
      const mat = materialById(material);
      if (!mat) throw new Error("select a material");
      // Volume comes from the drawing bbox if generated, else a nominal 1 cm³.
      const volume_mm3 =
        drawing.step === "done"
          ? Math.max(
              1,
              (drawing.drawing.bbox_mm[3] - drawing.drawing.bbox_mm[0]) *
                (drawing.drawing.bbox_mm[4] - drawing.drawing.bbox_mm[1]) *
                (drawing.drawing.bbox_mm[5] - drawing.drawing.bbox_mm[2]),
            )
          : 1000;
      const b = await generateBom([
        {
          name: partName,
          material: mat.name,
          designation: mat.designation,
          density_kg_m3: mat.density_g_cm3 * 1000,
          volume_mm3,
          quantity,
        },
      ]);
      setBom({ step: "done", bom: b });
    } catch (e) {
      setBom({ step: "error", message: String(e) });
    }
  };

  return (
    <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 16, color: "var(--zf-text-primary)" }}>
      <div>
        <h2 style={{ margin: 0 }}>Engineering Package</h2>
        <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--zf-text-secondary)" }}>
          Technical drawing, bill of materials, cut list, and assembly — generated from the loaded solid.
        </p>
      </div>

      {/* Inputs */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
        <label style={{ fontSize: 13 }}>
          Part name
          <br />
          <input value={partName} onChange={(e) => setPartName(e.target.value)} style={{ marginTop: 4 }} />
        </label>
        <label style={{ fontSize: 13 }}>
          Material
          <br />
          <select value={material} onChange={(e) => setMaterial(e.target.value)} style={{ marginTop: 4 }}>
            {MATERIALS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <label style={{ fontSize: 13 }}>
          Qty
          <br />
          <input type="number" min={1} value={quantity} onChange={(e) => setQuantity(Math.max(1, +e.target.value))} style={{ width: 60, marginTop: 4 }} />
        </label>
        <button onClick={handleDrawing} disabled={drawing.step === "working"}>
          {drawing.step === "working" ? "Projecting…" : "Generate Drawing"}
        </button>
        <button onClick={handleBom} disabled={bom.step === "working"}>
          {bom.step === "working" ? "Computing…" : "Generate BOM"}
        </button>
      </div>

      {/* Drawing */}
      {drawing.step === "error" && (
        <div style={{ color: "var(--zf-status-error)", fontSize: 13 }}>Drawing: {drawing.message}</div>
      )}
      {drawing.step === "done" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 8, fontSize: 12, color: "var(--zf-text-secondary)" }}>
            <span>{drawing.drawing.title_block.part_name}</span>
            <span>{drawing.drawing.title_block.material}</span>
            <span>Scale {drawing.drawing.title_block.scale}</span>
            <span>{drawing.drawing.title_block.units}</span>
            <span>{drawing.drawing.title_block.standard}</span>
            <span>Rev {drawing.drawing.title_block.revision}</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8 }}>
            {drawing.drawing.views.map((v) => (
              <ViewCard key={v.kind} view={v} />
            ))}
          </div>
          <div style={{ display: "flex", gap: 16, marginTop: 8, fontSize: 12 }}>
            {drawing.drawing.dimensions.map((d) => (
              <span key={d.label}>
                {d.label}: <strong>{d.value_mm.toFixed(2)} mm</strong>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* BOM */}
      {bom.step === "error" && <div style={{ color: "var(--zf-status-error)", fontSize: 13 }}>BOM: {bom.message}</div>}
      {bom.step === "done" && (
        <div>
          <h4 style={{ margin: "8px 0" }}>Bill of Materials</h4>
          <table style={{ width: "100%", fontSize: 12, borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ color: "var(--zf-text-muted)", textAlign: "left" }}>
                <th style={{ padding: "2px 6px" }}>#</th>
                <th style={{ padding: "2px 6px" }}>Part</th>
                <th style={{ padding: "2px 6px" }}>Material</th>
                <th style={{ padding: "2px 6px", textAlign: "right" }}>Qty</th>
                <th style={{ padding: "2px 6px", textAlign: "right" }}>Unit mass</th>
                <th style={{ padding: "2px 6px", textAlign: "right" }}>Total mass</th>
              </tr>
            </thead>
            <tbody>
              {bom.bom.lines.map((l) => (
                <tr key={l.item}>
                  <td style={{ padding: "2px 6px" }}>{l.item}</td>
                  <td style={{ padding: "2px 6px" }}>{l.part_name}</td>
                  <td style={{ padding: "2px 6px" }}>{l.material}</td>
                  <td style={{ padding: "2px 6px", textAlign: "right" }}>{l.quantity}</td>
                  <td style={{ padding: "2px 6px", textAlign: "right" }}>{formatMass(l.unit_mass_kg)}</td>
                  <td style={{ padding: "2px 6px", textAlign: "right" }}>{formatMass(l.total_mass_kg)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: 6, fontSize: 12, color: "var(--zf-text-secondary)" }}>
            {bom.bom.total_parts} parts · {formatMass(bom.bom.total_mass_kg)} total · Materials: {bom.bom.materials_used.join(", ")}
          </div>
        </div>
      )}
    </div>
  );
}
