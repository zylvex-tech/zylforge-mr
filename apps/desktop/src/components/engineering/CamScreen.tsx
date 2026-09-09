import CamPanel from "./CamPanel";

export default function CamScreen() {
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--zf-border-default)" }}>
        <h2 style={{ margin: 0 }}>CAM Toolpath Generation</h2>
        <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--zf-text-muted)" }}>
          2.5D milling toolpaths and G-code generation — contour, pocket, drill.
        </p>
      </div>
      <div style={{ flex: 1, overflow: "auto" }}>
        <CamPanel />
      </div>
    </div>
  );
}
