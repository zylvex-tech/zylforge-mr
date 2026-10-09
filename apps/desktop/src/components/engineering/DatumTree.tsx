import { PRINCIPAL_DATUMS } from "../../domain/datums";

/**
 * D1.5 — the reference-geometry tree: the origin, the three principal datum
 * planes and the three principal axes, in canonical order, each with a
 * visibility toggle.
 *
 * Honesty rules: a datum row is display + visibility ONLY. Datums are
 * deterministic virtual references — they cannot be deleted, renamed or
 * suppressed from here, and nothing in this tree claims feature capability.
 * Visibility is REAL: SketchCanvas draws the visible datums' projections onto
 * the sketch plane (axes and datum-plane intersection lines through the
 * origin), driven by `visibleDatums`.
 */

export type DatumTreeProps = {
  visible: ReadonlySet<string>;
  onToggleVisibility: (id: string, visible: boolean) => void;
};

export function DatumTree({ visible, onToggleVisibility }: DatumTreeProps) {
  return (
    <div data-testid="datum-tree" style={{ padding: "2px 0" }}>
      <div
        style={{
          fontSize: 10,
          color: "#667788",
          fontFamily: "monospace",
          padding: "2px 0",
        }}
      >
        REFERENCE GEOMETRY (origin · principal planes · axes)
      </div>
      {PRINCIPAL_DATUMS.map((d) => {
        const isChecked = visible.has(d.id);
        return (
          <label
            key={d.id}
            data-testid={`datum-row-${d.id}`}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 11,
              fontFamily: "monospace",
              color: "#8899aa",
              padding: "1px 0",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={isChecked}
              onChange={(e) => onToggleVisibility(d.id, e.target.checked)}
              data-testid={`datum-visibility-${d.id}`}
            />
            {d.name}
            <span style={{ color: "#445566" }}>
              {d.kind === "plane" ? "datum plane" : d.kind === "axis" ? "datum axis" : "datum point"}
            </span>
          </label>
        );
      })}
    </div>
  );
}

export default DatumTree;
