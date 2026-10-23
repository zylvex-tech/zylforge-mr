import { useState } from "react";
import {
  QUICK_PART_PARAMETRIC,
  type QuickPartRecipe,
} from "../../domain/quickPartsParametric";
import "./QuickPartsParamEditor.css";

const DEFAULTS: Record<string, any> = {
  "drilled-plate": {
    plateW: 120,
    plateH: 80,
    plateT: 12,
    hole1X: 30,
    hole1Y: 40,
    hole1R: 10,
    hole2X: 90,
    hole2Y: 40,
    hole2R: 10,
  },
  "bearing-block": {
    blockW: 80,
    blockH: 50,
    blockT: 40,
    boreX: 40,
    boreY: 25,
    boreR: 12,
  },
  flange: {
    baseR: 40,
    hubR: 15,
    hubH: 30,
    boreR: 8,
  },
  "stepped-shaft": {
    shaftL: 100,
    shaftR: 10,
    collarStart: 30,
    collarR: 15,
  },
  "corner-bracket": {
    baseW: 120,
    baseH: 50,
    baseT: 6,
    wallT: 6,
    wallH: 80,
    wallZ: 0,
    gussetW: 50,
    gussetH: 50,
    gussetT: 6,
  },
  "spacer-tube": {
    outerR: 16,
    innerR: 8,
    length: 30,
  },
};

export default function QuickPartsParamEditor({
  onSelectRecipe,
  onBuild,
}: {
  onSelectRecipe: (recipe: QuickPartRecipe) => void;
  onBuild: (recipe: QuickPartRecipe) => Promise<void>;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // State for each recipe type, initialized to defaults
  const [params, setParams] = useState<Record<string, number>>({});

  // Initialize params when a recipe is selected
  if (selectedId && !params[selectedId]) {
    setParams((p) => ({
      ...p,
      [selectedId]: DEFAULTS[selectedId],
    }));
  }

  function handleRecipeClick(id: string) {
    const recipe = QUICK_PART_PARAMETRIC[id](params[id] || DEFAULTS[id]);
    setSelectedId(id);
    onSelectRecipe(recipe);
  }

  function handleBuild() {
    if (!selectedId) return;
    const builder = QUICK_PART_PARAMETRIC[selectedId];
    if (!builder) return;
    const recipe = builder(params[selectedId] as any);
    onBuild(recipe);
  }

  function handleParamChange(id: string, key: string, value: number) {
    const current = params[id];
    setParams((p) => ({
      ...p,
      [id]: current
        ? Object.assign({}, current, { [key]: value })
        : { [key]: value },
    }) as any);
  }

  return (
    <div className="qp-param-editor">
      <div className="qp-param-header">
        <h3>Parameter Editor</h3>
        <p className="qp-param-subtitle">
          Adjust dimensions and click Build to create the part with your values.
        </p>
      </div>

      <div className="qp-param-recipe-list">
        {Object.entries(QUICK_PART_PARAMETRIC).map(([id, _]) => (
          <button
            key={id}
            className={`qp-param-recipe-item ${
              selectedId === id ? "active" : ""
            }`}
            onClick={() => handleRecipeClick(id)}
          >
            {id.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
          </button>
        ))}
      </div>

      {selectedId && (
        <div className="qp-param-form">
          <div className="qp-param-section">
            <h4>{selectedId.replace(/-/g, " ").toUpperCase()}</h4>
            <p className="qp-param-desc">
              {QUICK_PART_PARAMETRIC[selectedId]({} as any).description}
            </p>
          </div>

          {Object.entries(params[selectedId] || {}).map(([key, value]) => (
            <div key={key} className="qp-param-row">
              <label className="qp-param-label">
                {key.replace(/([A-Z])/g, " $1").replace(/^./, (l) => l.toUpperCase())}
              </label>
              <input
                type="number"
                value={value}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  handleParamChange(selectedId, key, val);
                }}
                className="qp-param-input"
              />
            </div>
          ))}

          <button
            className="qp-param-build"
            onClick={handleBuild}
            disabled={!selectedId}
          >
            Build Part
          </button>
        </div>
      )}
    </div>
  );
}
