import { useState, useEffect } from "react";
import { AssemblyPanel } from "./AssemblyPanel";
import type { ComponentInstance } from "../../domain/assembly";
import { createComponent, translateComponent } from "../../domain/assembly";

/**
 * Assembly screen: interference detection + exploded view.
 * Accessible at /app/engineering/assembly.
 */
export default function AssemblyScreen() {
  const [components, setComponents] = useState<ComponentInstance[]>([]);
  const [newName, setNewName] = useState("");
  const [newFeatureId, setNewFeatureId] = useState("");

  // Seed with a demo component on first mount so the panel isn't empty
  useEffect(() => {
    if (components.length === 0) {
      setComponents([
        createComponent("part-1", "Base Plate", "feature-base"),
        translateComponent(createComponent("part-2", "Bracket", "feature-bracket"), 50, 0, 0),
        translateComponent(createComponent("part-3", "Cover", "feature-cover"), 50, 0, 25),
      ]);
    }
  }, []);

  const addComponent = () => {
    if (!newName.trim() || !newFeatureId.trim()) return;
    const id = `part-${components.length + 1}`;
    setComponents([...components, createComponent(id, newName.trim(), newFeatureId.trim())]);
    setNewName("");
    setNewFeatureId("");
  };

  const removeComponent = (id: string) => {
    setComponents(components.filter((c) => c.id.id !== id));
  };

  return (
    <div style={{ display: "flex", height: "100%", overflow: "hidden" }}>
      {/* Component list sidebar */}
      <div style={{ width: 260, borderRight: "1px solid #333", padding: 16, overflowY: "auto" }}>
        <h3 style={{ margin: "0 0 12px" }}>Components</h3>

        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 }}>
          <input
            placeholder="Component name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            style={{ fontSize: 13 }}
          />
          <input
            placeholder="Feature ID"
            value={newFeatureId}
            onChange={(e) => setNewFeatureId(e.target.value)}
            style={{ fontSize: 13 }}
          />
          <button onClick={addComponent} style={{ fontSize: 13 }}>Add Component</button>
        </div>

        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {components.map((c) => (
            <li
              key={c.id.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "6px 0",
                borderBottom: "1px solid #222",
                fontSize: 13,
              }}
            >
              <div>
                <strong>{c.name}</strong>
                <div style={{ opacity: 0.6, fontSize: 11 }}>{c.feature_id}</div>
              </div>
              <button
                onClick={() => removeComponent(c.id.id)}
                style={{ fontSize: 11, padding: "2px 6px" }}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Main panel */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        <AssemblyPanel components={components} />
      </div>
    </div>
  );
}
