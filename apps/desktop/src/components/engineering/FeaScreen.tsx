import FeaPanel from "./FeaPanel";

export default function FeaScreen() {
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--zf-border-default)" }}>
        <h2 style={{ margin: 0 }}>FEA Analysis</h2>
        <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--zf-text-muted)" }}>
          Linear elastic finite element analysis — mesh, load, solve, inspect stress.
        </p>
      </div>
      <div style={{ flex: 1, overflow: "auto" }}>
        <FeaPanel />
      </div>
    </div>
  );
}
