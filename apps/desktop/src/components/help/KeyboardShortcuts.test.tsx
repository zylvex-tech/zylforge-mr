import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import KeyboardShortcuts from "./KeyboardShortcuts";
import { PRODUCT_COMMANDS } from "../../domain/productRegistry";

// P1-3 regression guard: the shortcuts page may only show bindings the product
// actually has. Before the fix it hard-coded Redo as Ctrl+Shift+Z (the registry
// binds Ctrl+Y) and advertised F / F11 / Ctrl+D / Delete / F2, which exist in no
// registry and no key handler anywhere in the app.
describe("KeyboardShortcuts — registry-derived reference", () => {
  afterEach(cleanup);

  const registryShortcuts = new Set(
    PRODUCT_COMMANDS.filter((command) => command.shortcut !== undefined).map((command) => command.shortcut),
  );

  function applicationRows(): HTMLTableRowElement[] {
    const heading = screen.getByRole("heading", { name: "Application commands" });
    const section = heading.closest("section");
    expect(section).toBeTruthy();
    return Array.from(section!.querySelectorAll("tbody tr"));
  }

  it("shows Redo with the registry binding (Ctrl+Y), never the old Ctrl+Shift+Z", () => {
    render(<KeyboardShortcuts />);
    const redoRow = applicationRows().find((row) => row.textContent?.includes("Redo"));
    expect(redoRow).toBeTruthy();
    expect(redoRow!.textContent).toContain("Ctrl+Y");
    expect(redoRow!.textContent).not.toContain("Ctrl+Shift+Z");
  });

  it("every application shortcut shown exists in the command registry", () => {
    render(<KeyboardShortcuts />);
    const rows = applicationRows();
    expect(rows.length).toBe(registryShortcuts.size);
    for (const row of rows) {
      const shortcut = row.querySelector("kbd")?.textContent ?? "";
      expect(registryShortcuts.has(shortcut), `unexpected binding: ${shortcut}`).toBe(true);
    }
  });

  it("no longer advertises bindings that exist nowhere (F, F11, Ctrl+D, Delete, F2, Ctrl+Shift+P)", () => {
    render(<KeyboardShortcuts />);
    const text = document.body.textContent ?? "";
    for (const phantom of ["F11", "Duplicate", "Rename", "Ctrl+Shift+P", "Full Screen"]) {
      expect(text.includes(phantom), `phantom binding still shown: ${phantom}`).toBe(false);
    }
    // The bare single-letter phantoms must not appear as kbd bindings either.
    const shown = Array.from(document.querySelectorAll("kbd")).map((k) => k.textContent ?? "");
    expect(shown).not.toContain("F");
    expect(shown).not.toContain("Delete");
    expect(shown).not.toContain("F2");
  });

  it("marks Cut/Copy/Paste as PLANNED, never LIVE", () => {
    render(<KeyboardShortcuts />);
    for (const label of ["Cut", "Copy", "Paste"]) {
      const row = applicationRows().find((r) => r.textContent?.includes(label));
      expect(row, `${label} row missing`).toBeTruthy();
      expect(row!.textContent).toContain("PLANNED");
    }
  });

  it("filters rows through the search box (the page is genuinely searchable)", () => {
    render(<KeyboardShortcuts />);
    const total = applicationRows().length;
    expect(total).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText("Filter shortcuts"), { target: { value: "redo" } });
    const filtered = applicationRows();
    expect(filtered.length).toBe(1);
    expect(filtered[0].textContent).toContain("Redo");
    // Viewport/text-size sections empty out too — their rows do not match "redo".
    expect(screen.queryByRole("heading", { name: "Viewport (canvas focused)" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Text size (any screen)" })).toBeNull();
  });

  it("documents the real out-of-registry controls (text size + viewport)", () => {
    render(<KeyboardShortcuts />);
    const text = document.body.textContent ?? "";
    expect(text).toContain("Reset text size");
    expect(text).toContain("Orbit");
    expect(text).toContain("Pick a face or edge");
  });
});
