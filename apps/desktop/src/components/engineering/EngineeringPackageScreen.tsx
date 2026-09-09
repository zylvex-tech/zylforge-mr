import EngineeringPackagePanel from "./EngineeringPackagePanel";

export default function EngineeringPackageScreen() {
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ flex: 1, overflow: "auto" }}>
        <EngineeringPackagePanel />
      </div>
    </div>
  );
}
