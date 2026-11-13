/**
 * Step 3 code-authored asset tests — op icons, ForgeLoader, EmptyState.
 * The OpIcon↔OPERATIONS drift test is the load-bearing one: it fails the
 * build if a modelling operation exists without a glyph, so the icon set can
 * never silently fall behind the op list.
 */

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import ModellingPanel, { OPERATIONS } from "./ModellingPanel";
import { SketchProvider } from "../../contexts/SketchContext";
import OpIcon, { OP_ICON_IDS } from "./OpIcon";
import ForgeLoader from "./ForgeLoader";
import EmptyState from "./EmptyState";

afterEach(cleanup);

describe("OpIcon ↔ OPERATIONS drift", () => {
  it("has a glyph for every operation in OPERATIONS", () => {
    const opIds = OPERATIONS.map((op) => op.id).sort();
    const missing = opIds.filter((id) => !OP_ICON_IDS.includes(id));
    expect(missing).toEqual([]);
  });

  it("exposes no glyph for an op that does not exist (no dead icons)", () => {
    const opIds: string[] = OPERATIONS.map((op) => op.id);
    const dead = OP_ICON_IDS.filter((id) => !opIds.includes(id));
    expect(dead).toEqual([]);
  });

  it("renders glyphs with currentColor so selected-state colouring still works", () => {
    const { container } = render(<OpIcon id="create_box" />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("stroke")).toBe("currentColor");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
  });

  it("renders nothing (no fallback noise) for an unknown id", () => {
    const { container } = render(<OpIcon id="not_an_operation" />);
    expect(container.querySelector("svg")).toBeNull();
  });

  it("every op button in the modelling panel carries an inline glyph", () => {
    const invoke = () => Promise.resolve(undefined) as never;
    const { container } = render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>,
    );
    for (const op of OPERATIONS) {
      const button = container.querySelector(`[data-testid="op-${op.id}"]`);
      expect(button).not.toBeNull();
      expect(button?.querySelector("svg")).not.toBeNull();
    }
  });
});

describe("ForgeLoader", () => {
  it("labels the two real kernel-busy phases honestly", () => {
    const { rerender } = render(<ForgeLoader phase="planning" />);
    let loader = screen.getByTestId("forge-loader-planning");
    expect(loader.textContent).toContain("Planning the feature");
    rerender(<ForgeLoader phase="building" />);
    loader = screen.getByTestId("forge-loader-building");
    expect(loader.textContent).toContain("Building in the kernel");
  });

  it("exposes role=status so screen readers announce the busy phase", () => {
    render(<ForgeLoader phase="building" />);
    expect(screen.getByRole("status")).not.toBeNull();
  });
});

describe("EmptyState", () => {
  it("renders title, hint and action", () => {
    render(
      <EmptyState
        variant="no-results"
        title="Nothing found"
        hint="Try a shorter term."
        action={<button type="button">Clear</button>}
      />,
    );
    expect(screen.getByTestId("empty-state").textContent).toContain("Nothing found");
    expect(screen.getByTestId("empty-state").textContent).toContain("Try a shorter term.");
    expect(screen.getByText("Clear")).not.toBeNull();
  });

  it("draws its illustration inline (no image request — offline by construction)", () => {
    render(<EmptyState variant="no-results" title="Nothing found" />);
    expect(screen.getByTestId("empty-state").querySelector("svg")).not.toBeNull();
    expect(screen.getByTestId("empty-state").querySelector("img")).toBeNull();
  });
});
