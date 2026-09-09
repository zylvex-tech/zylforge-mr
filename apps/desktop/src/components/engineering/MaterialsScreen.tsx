import { useMemo, useState } from "react";
import {
  MATERIALS,
  materialById,
  searchMaterials,
  type MaterialGroup,
} from "../../domain/materials";

// Material Library — a searchable/filterable catalog of 68 real engineering
// materials with a detail panel, side-by-side comparison, and source
// citations. All values are static reference data (ASTM/ISO/SAE/MIL designations).

const GROUP_LABEL: Record<MaterialGroup, string> = {
  steel: "Steels",
  stainless: "Stainless steels",
  aluminum: "Aluminum",
  titanium: "Titanium",
  nickel: "Nickel superalloys",
  copper: "Copper alloys",
  "cast-iron": "Cast irons",
  magnesium: "Magnesium",
  zinc: "Zinc",
  "tool-steel": "Tool steels",
  carbide: "Cemented carbides",
  plastic: "Plastics",
  composite: "Composites",
};

function fmt(n: number, digits = 1): string {
  return n.toLocaleString("en-US", { maximumFractionDigits: digits });
}

function MaterialsScreen() {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<MaterialGroup | "all">("all");
  const [selectedId, setSelectedId] = useState<string>(MATERIALS[0]?.id ?? "");
  const [compareId, setCompareId] = useState<string>("");

  const filtered = useMemo(() => {
    const searched = query.trim() ? searchMaterials(query) : [...MATERIALS];
    return group === "all" ? searched : searched.filter((m) => m.group === group);
  }, [query, group]);

  const selected = materialById(selectedId);
  const compare = compareId ? materialById(compareId) : undefined;

  return (
    <div className="screen">
      <header className="screen-head">
        <div className="screen-head-title">
          <span className="screen-icon" aria-hidden="true">🧪</span>
          <div>
            <h1 className="screen-title">Material Library</h1>
            <p className="screen-domain">{MATERIALS.length} materials · ASTM / ISO reference data</p>
          </div>
        </div>
        <span className="connection-badge connected">
          <span className="dot" />
          local catalog
        </span>
      </header>

      <div className="materials-toolbar">
        <input
          className="materials-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search materials (name, designation, group)…"
          aria-label="Search materials"
        />
        <div className="materials-filter" role="group" aria-label="Filter by material group">
          <button
            type="button"
            className={`material-filter-chip${group === "all" ? " active" : ""}`}
            onClick={() => setGroup("all")}
          >
            All
          </button>
          {(Object.keys(GROUP_LABEL) as MaterialGroup[]).map((g) => (
            <button
              key={g}
              type="button"
              className={`material-filter-chip${group === g ? " active" : ""}`}
              onClick={() => setGroup(g)}
            >
              {GROUP_LABEL[g]}
            </button>
          ))}
        </div>
      </div>

      <div className="materials-layout">
        <section className="section-block">
          <div className="section-block-head">
            <h2 className="section-block-title">Catalog</h2>
            <span className="section-block-sub">{filtered.length} shown</span>
          </div>
          <div className="table-scroll">
            <table className="data-table materials-table">
              <thead>
                <tr>
                  <th>Material</th>
                  <th>Group</th>
                  <th>Density g/cm³</th>
                  <th>Yield MPa</th>
                  <th>UTS MPa</th>
                  <th>E GPa</th>
                  <th>ν</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((material) => (
                  <tr
                    key={material.id}
                    className={`material-row${material.id === selectedId ? " selected" : ""}`}
                    onClick={() => setSelectedId(material.id)}
                  >
                    <td className="row-title">{material.name}</td>
                    <td>{GROUP_LABEL[material.group]}</td>
                    <td className="mono-cell">{fmt(material.density_g_cm3, 2)}</td>
                    <td className="mono-cell">{fmt(material.yield_strength_mpa, 0)}</td>
                    <td className="mono-cell">{fmt(material.ultimate_tensile_strength_mpa, 0)}</td>
                    <td className="mono-cell">{fmt(material.elastic_modulus_gpa, 1)}</td>
                    <td className="mono-cell">{fmt(material.poisson_ratio, 2)}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7}>
                      <div className="empty-state">
                        <strong>No materials match “{query}”</strong>
                        <span>Try a different search or clear the group filter.</span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {selected && (
          <section className="section-block materials-detail">
            <div className="section-block-head">
              <h2 className="section-block-title">Detail</h2>
              <span className="status-pill ok">reference</span>
            </div>
            <div className="section-block-body">
              <div className="detail-head">
                <h3>{selected.name}</h3>
                <span className="detail-designation">{selected.designation}</span>
              </div>
              <div className="detail-prop"><span className="detail-prop-label">Group</span><span className="detail-prop-value">{GROUP_LABEL[selected.group]}</span></div>
              <div className="detail-prop"><span className="detail-prop-label">Density</span><span className="detail-prop-value accent">{fmt(selected.density_g_cm3, 3)} g/cm³</span></div>
              <div className="detail-prop"><span className="detail-prop-label">Yield strength</span><span className="detail-prop-value">{fmt(selected.yield_strength_mpa, 0)} MPa</span></div>
              <div className="detail-prop"><span className="detail-prop-label">Ultimate tensile</span><span className="detail-prop-value">{fmt(selected.ultimate_tensile_strength_mpa, 0)} MPa</span></div>
              <div className="detail-prop"><span className="detail-prop-label">Elastic modulus</span><span className="detail-prop-value">{fmt(selected.elastic_modulus_gpa, 1)} GPa</span></div>
              <div className="detail-prop"><span className="detail-prop-label">Poisson's ratio</span><span className="detail-prop-value">{fmt(selected.poisson_ratio, 3)}</span></div>
              <div className="detail-prop"><span className="detail-prop-label">Thermal conductivity</span><span className="detail-prop-value">{fmt(selected.thermal_conductivity_w_mk, 1)} W/(m·K)</span></div>
              <div className="detail-prop"><span className="detail-prop-label">CTE</span><span className="detail-prop-value">{fmt(selected.cte_um_m_k, 1)} µm/(m·K)</span></div>
              <div className="detail-prop"><span className="detail-prop-label">Cost tier</span><span className="detail-prop-value">{selected.cost_tier}</span></div>
              <p className="material-source">Sources: {selected.sources.join(" · ")}</p>

              <div className="compare-bar">
                <label htmlFor="compare-select" style={{ fontSize: 11, color: "var(--ind-text-3)" }}>Compare with</label>
                <select id="compare-select" value={compareId} onChange={(event) => setCompareId(event.target.value)}>
                  <option value="">— select a material —</option>
                  {MATERIALS.filter((m) => m.id !== selected.id).map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>

              {compare && (
                <div className="compare-card">
                  <h4>{selected.name} vs {compare.name}</h4>
                  <table className="compare-table">
                    <thead>
                      <tr><th>Property</th><th>{selected.name}</th><th>{compare.name}</th></tr>
                    </thead>
                    <tbody>
                      <tr><td>Density (g/cm³)</td><td>{fmt(selected.density_g_cm3, 3)}</td><td>{fmt(compare.density_g_cm3, 3)}</td></tr>
                      <tr><td>Yield (MPa)</td><td>{fmt(selected.yield_strength_mpa, 0)}</td><td>{fmt(compare.yield_strength_mpa, 0)}</td></tr>
                      <tr><td>UTS (MPa)</td><td>{fmt(selected.ultimate_tensile_strength_mpa, 0)}</td><td>{fmt(compare.ultimate_tensile_strength_mpa, 0)}</td></tr>
                      <tr><td>E (GPa)</td><td>{fmt(selected.elastic_modulus_gpa, 1)}</td><td>{fmt(compare.elastic_modulus_gpa, 1)}</td></tr>
                      <tr><td>Specific stiffness E/ρ</td><td>{fmt(selected.elastic_modulus_gpa / selected.density_g_cm3, 1)}</td><td>{fmt(compare.elastic_modulus_gpa / compare.density_g_cm3, 1)}</td></tr>
                      <tr><td>Cost tier</td><td>{selected.cost_tier}</td><td>{compare.cost_tier}</td></tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default MaterialsScreen;
