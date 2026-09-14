import { useViewportStore } from "../../store/useViewportStore";

/**
 * SectionViewControls — UI panel for controlling the live section plane in the
 * 3D viewport.
 *
 * Writes to the shared `useViewportStore` section state. The actual geometry cut
 * is applied by the viewport (ThreeViewport subscribes to this state and calls
 * `useThreeViewport.setSectionPlane()` / `clearSectionPlane()`). The plane normal
 * is chosen from X / Y / Z (or flipped), and a distance slider positions it
 * along that axis. This is a real-time, reversible view operation — no geometry
 * is modified, so it is always safe to toggle.
 */
export default function SectionViewControls() {
  const active = useViewportStore((s) => s.sectionActive);
  const normal = useViewportStore((s) => s.sectionNormal);
  const distance = useViewportStore((s) => s.sectionDistance);
  const setSection = useViewportStore((s) => s.setSection);

  const axis: "X" | "Y" | "Z" =
    normal[0] !== 0 ? "X" : normal[1] !== 0 ? "Y" : "Z";
  const flipped = normal.some((n) => n < 0);

  const apply = (nextAxis: "X" | "Y" | "Z", nextFlipped: boolean, nextDistance: number) => {
    const sign = nextFlipped ? -1 : 1;
    const nextNormal: [number, number, number] =
      nextAxis === "X" ? [sign, 0, 0] : nextAxis === "Y" ? [0, sign, 0] : [0, 0, sign];
    setSection(true, nextNormal, nextDistance);
  };

  const toggle = () => {
    if (active) {
      setSection(false, normal, distance);
    } else {
      apply(axis, flipped, distance);
    }
  };

  return (
    <div
      style={{
        background: "#111a24",
        border: "1px solid #2a3a4a",
        borderRadius: 6,
        padding: 12,
        color: "#8899aa",
        fontFamily: "monospace",
        fontSize: 12,
        display: "flex",
        flexDirection: "column",
        gap: 10,
        minWidth: 220,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <strong style={{ color: "#e0e0e0", fontSize: 13 }}>Section View</strong>
        <button
          type="button"
          onClick={toggle}
          style={{
            padding: "4px 10px",
            background: active ? "#ff6b6b22" : "#00d4c822",
            color: active ? "#ff6b6b" : "#00d4c8",
            border: `1px solid ${active ? "#ff6b6b66" : "#00d4c866"}`,
            borderRadius: 4,
            cursor: "pointer",
            fontFamily: "monospace",
          }}
        >
          {active ? "Disable" : "Enable"}
        </button>
      </div>

      <div style={{ display: "flex", gap: 4 }}>
        {(["X", "Y", "Z"] as const).map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => {
              apply(a, flipped, distance);
            }}
            style={{
              flex: 1,
              padding: "4px 0",
              background: axis === a ? "#00d4c8" : "#1a2332",
              color: axis === a ? "#0a0f14" : "#8899aa",
              border: "1px solid #2a3a4a",
              borderRadius: 4,
              cursor: "pointer",
            }}
          >
            {a}
          </button>
        ))}
      </div>

      <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <input
          type="checkbox"
          checked={flipped}
          onChange={(e) => {
            const next = e.target.checked;
            if (active) apply(axis, next, distance);
            else setSection(false, [0, 0, next ? -1 : 1], distance);
          }}
        />
        Flip normal direction
      </label>

      <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <span>Distance: {distance.toFixed(1)} mm</span>
        <input
          type="range"
          min={-200}
          max={200}
          step={1}
          value={distance}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (active) apply(axis, flipped, v);
            else setSection(false, normal, v);
          }}
        />
      </label>

      <p style={{ margin: 0, fontSize: 10, color: "#5a6a7a", lineHeight: 1.4 }}>
        The section plane clips the rendered geometry in real time. Nothing is
        modified on disk or in the model — disable it to restore the full solid.
      </p>
    </div>
  );
}
