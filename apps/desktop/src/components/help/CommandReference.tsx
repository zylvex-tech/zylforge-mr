import { useMemo, useState } from "react";
import { PRODUCT_COMMANDS } from "../../domain/productRegistry";
import SectionBanner from "../media/SectionBanner";

// P1-3 parity with KeyboardShortcuts: this page is DERIVED from the command
// registry — the same source the application menu, primary navigation, and
// command palette use. A command cannot appear here unless the product
// registry declares it, and its status is the registry's status, so the page
// can never advertise a command that does not exist (or claim LIVE for a
// planned one). SCAFFOLD/BLOCKED/DISABLED entries are shown as PLANNED.
type CommandRow = {
  group: string;
  label: string;
  id: string;
  shortcut: string;
  status: "LIVE" | "PARTIAL" | "PLANNED";
};

const STATUS_CLASS: Record<CommandRow["status"], string> = {
  LIVE: "status-live",
  PARTIAL: "status-implemented",
  PLANNED: "status-planned",
};

const STATUS_LABEL: Record<CommandRow["status"], string> = {
  LIVE: "LIVE",
  PARTIAL: "PARTIAL",
  PLANNED: "PLANNED",
};

const GROUP_ORDER = ["File", "Edit", "Selection", "View", "Go", "Run", "Tools", "Window", "Help"];

function registryRows(): CommandRow[] {
  const rows = PRODUCT_COMMANDS.map((command): CommandRow => ({
    group: command.placement,
    label: command.label,
    id: command.id,
    shortcut: command.shortcut ?? "",
    status:
      command.status === "LIVE" || command.status === "PARTIAL" ? command.status : "PLANNED",
  }));
  rows.sort(
    (a, b) =>
      GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group) ||
      a.label.localeCompare(b.label),
  );
  return rows;
}

function CommandReference() {
  const [query, setQuery] = useState("");
  const rows = useMemo(registryRows, []);

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = needle
      ? rows.filter(
          (row) =>
            row.label.toLowerCase().includes(needle) ||
            row.id.toLowerCase().includes(needle) ||
            row.shortcut.toLowerCase().includes(needle),
        )
      : rows;
    const byGroup = new Map<string, CommandRow[]>();
    for (const row of filtered) {
      const list = byGroup.get(row.group) ?? [];
      list.push(row);
      byGroup.set(row.group, list);
    }
    return GROUP_ORDER.filter((group) => byGroup.has(group)).map((group) => ({
      group,
      rows: byGroup.get(group) as CommandRow[],
    }));
  }, [rows, query]);

  return (
    <div className="help-page">
      <div className="help-header">
          <SectionBanner id="section-commands" />
        <h1>Command Reference</h1>
        <p className="help-subtitle">Every application command, derived from the command registry</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <input
            type="search"
            className="help-search-input"
            style={{ maxWidth: "none", marginBottom: 16 }}
            placeholder="Filter commands (label, id, or shortcut)…"
            aria-label="Filter commands"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {groups.length === 0 && (
            <p className="help-note">No command matches “{query.trim()}”.</p>
          )}
          {groups.map(({ group, rows: groupRows }) => (
            <section className="help-section" key={group} style={{ marginBottom: 20 }}>
              <h2>{group}</h2>
              <table className="help-table">
                <thead>
                  <tr>
                    <th scope="col">Command</th>
                    <th scope="col">Registry id</th>
                    <th scope="col">Shortcut</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {groupRows.map((row) => (
                    <tr key={row.id}>
                      <td>{row.label}</td>
                      <td><code className="help-inline-code">{row.id}</code></td>
                      <td>{row.shortcut}</td>
                      <td>
                        <span className={STATUS_CLASS[row.status]}>{STATUS_LABEL[row.status]}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))}
          <div className="help-note">
            <p>
              This table is generated from <code className="help-inline-code">PRODUCT_COMMANDS</code> —
              the registry that drives the menu, command palette, and keyboard handling. It updates
              with the registry; it is never edited separately. Command articles live under the
              categories in the Commands menu.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

export default CommandReference;
