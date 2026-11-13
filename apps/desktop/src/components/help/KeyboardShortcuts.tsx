import { useMemo, useState } from "react";
import { PRODUCT_COMMANDS } from "../../domain/productRegistry";
import SectionBanner from "../media/SectionBanner";

// P1-3 fix: this page is DERIVED from the command registry â€” the same source
// the application menu, primary navigation, command palette, and the shell's
// key handler use. A binding cannot appear here unless the product actually
// binds it, so the page can never advertise a shortcut that does not exist
// (previously: Redo shown as Ctrl+Shift+Z while the registry binds Ctrl+Y,
// plus F / F11 / Ctrl+D / Delete / F2 entries with no registry command at all).
//
// The two sections below the registry list are the only key/mouse controls
// implemented OUTSIDE the registry, and each maps to real code:
//   - Text size: ThemeContext keyboard zoom (Ctrl+= / Ctrl+- / Ctrl+0).
//   - Viewport: EngineeringViewport camera keys + drag/wheel controls, and
//     the three.js pick path in useThreeViewport.
type ShortcutRow = {
  group: string;
  shortcut: string;
  action: string;
  status: "LIVE" | "PARTIAL" | "PLANNED";
};

const STATUS_CLASS: Record<ShortcutRow["status"], string> = {
  LIVE: "status-live",
  PARTIAL: "status-implemented",
  PLANNED: "status-planned",
};

function registryRows(): ShortcutRow[] {
  return PRODUCT_COMMANDS.filter((command) => command.shortcut !== undefined).map((command) => ({
    group: "Application commands",
    shortcut: command.shortcut ?? "",
    action: command.label,
    status: command.status === "LIVE" || command.status === "PARTIAL" ? command.status : "PLANNED",
  }));
}

const TEXT_SIZE_ROWS: ShortcutRow[] = [
  { group: "Text size (any screen)", shortcut: "Ctrl+=", action: "Increase text size", status: "LIVE" },
  { group: "Text size (any screen)", shortcut: "Ctrl+-", action: "Decrease text size", status: "LIVE" },
  { group: "Text size (any screen)", shortcut: "Ctrl+0", action: "Reset text size", status: "LIVE" },
];

const VIEWPORT_ROWS: ShortcutRow[] = [
  { group: "Viewport (canvas focused)", shortcut: "Arrow keys", action: "Orbit (hold Shift for a larger step)", status: "LIVE" },
  { group: "Viewport (canvas focused)", shortcut: "+ / =", action: "Zoom in", status: "LIVE" },
  { group: "Viewport (canvas focused)", shortcut: "-", action: "Zoom out", status: "LIVE" },
  { group: "Viewport (canvas focused)", shortcut: "Drag", action: "Orbit", status: "LIVE" },
  { group: "Viewport (canvas focused)", shortcut: "Shift + drag", action: "Pan", status: "LIVE" },
  { group: "Viewport (canvas focused)", shortcut: "Scroll wheel", action: "Zoom", status: "LIVE" },
  { group: "Viewport (canvas focused)", shortcut: "Click", action: "Pick a face or edge", status: "LIVE" },
];

const GROUP_ORDER = ["Application commands", "Text size (any screen)", "Viewport (canvas focused)"];

function KeyboardShortcuts() {
  const [query, setQuery] = useState("");

  const groups = useMemo(() => {
    const all = [...registryRows(), ...TEXT_SIZE_ROWS, ...VIEWPORT_ROWS];
    const needle = query.trim().toLowerCase();
    const visible = needle
      ? all.filter((row) => `${row.shortcut} ${row.action}`.toLowerCase().includes(needle))
      : all;
    return GROUP_ORDER.map((group) => ({
      group,
      rows: visible.filter((row) => row.group === group),
    })).filter((entry) => entry.rows.length > 0);
  }, [query]);

  return (
    <div className="help-page">
      <div className="help-header">
          <SectionBanner id="section-shortcuts" />
        <h1>Keyboard Shortcuts</h1>
        <p className="help-subtitle">Searchable keyboard shortcut reference</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <label htmlFor="shortcut-filter" className="help-filter-label">
            Filter shortcuts
          </label>
          <input
            id="shortcut-filter"
            type="search"
            className="help-filter-input"
            placeholder="Search shortcuts or actionsâ€¦"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </section>
        {groups.map(({ group, rows }) => (
          <section className="help-section" key={group}>
            <h2>{group}</h2>
            <table className="help-table">
              <thead>
                <tr>
                  <th>Shortcut</th>
                  <th>Action</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={`${group}-${row.shortcut}-${row.action}`}>
                    <td>
                      <kbd>{row.shortcut}</kbd>
                    </td>
                    <td>{row.action}</td>
                    <td className={STATUS_CLASS[row.status]}>{row.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
        <section className="help-section">
          <p className="help-note">
            PLANNED shortcuts have no ZylForge handler yet â€” the keystroke is left to the
            operating system (for example the platform clipboard for Cut/Copy/Paste), so the
            application never claims a key it cannot honour. Application rows are generated
            from the command registry; they cannot drift from the product.
          </p>
        </section>
      </div>
    </div>
  );
}

export default KeyboardShortcuts;
