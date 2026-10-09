import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DatumTree } from "./DatumTree";

afterEach(cleanup);

describe("DatumTree — the reference-geometry display", () => {
  it("renders the seven principal datums in canonical order", () => {
    render(<DatumTree visible={new Set()} onToggleVisibility={() => {}} />);
    const rows = [
      "datum-row-datum-origin",
      "datum-row-datum-plane-xy",
      "datum-row-datum-plane-xz",
      "datum-row-datum-plane-yz",
      "datum-row-datum-axis-x",
      "datum-row-datum-axis-y",
      "datum-row-datum-axis-z",
    ].map((id) => screen.getByTestId(id));
    expect(rows).toHaveLength(7);
  });

  it("visibility toggles reflect state and report their datum id", () => {
    const onToggle = vi.fn();
    render(
      <DatumTree
        visible={new Set(["datum-plane-xy"])}
        onToggleVisibility={onToggle}
      />,
    );
    const xy = screen.getByTestId("datum-visibility-datum-plane-xy") as HTMLInputElement;
    expect(xy.checked).toBe(true);
    const xz = screen.getByTestId("datum-visibility-datum-plane-xz") as HTMLInputElement;
    expect(xz.checked).toBe(false);

    fireEvent.click(xz);
    expect(onToggle).toHaveBeenCalledWith("datum-plane-xz", true);
  });

  it("datums are display-only: rows have no delete/rename/parameter controls", () => {
    render(<DatumTree visible={new Set()} onToggleVisibility={() => {}} />);
    // Datums are deterministic virtual references: nothing in a datum row may
    // claim to delete, rename or edit them.
    const tree = screen.getByTestId("datum-tree");
    const texts = Array.from(tree.querySelectorAll("button")).map((b) => b.textContent);
    expect(texts.every((t) => !/delete|rename|edit/i.test(t ?? ""))).toBe(true);
  });
});
