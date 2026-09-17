import { cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import StepViewer from "./StepViewer";

// StepViewer drives its DOM imperatively from a single mount-time effect that
// looks every element up with a `$(sel)` helper which THROWS `missing element:
// ${sel}` when an element is absent. That makes "did I add the JSX for every id
// the effect binds to?" a real, easy-to-regress failure mode: a missing id
// crashes the entire workbench screen on mount rather than degrading.
//
// Mounting the component in jsdom exercises that effect for real:
//   * window has no `__TAURI_INTERNALS__`, so `isTauri` is false and no Tauri
//     `invoke`/webview call fires (they are all isTauri-guarded);
//   * `loadedShape` starts null, so the child EngineeringViewport early-returns
//     before it ever touches WebGL.
// So a clean mount is strong evidence that every id the effect references —
// including the 12 geometry-creation controls added for the real
// plan → approve → build → export flow — exists in the DOM.
describe("StepViewer workbench screen", () => {
  afterEach(cleanup);

  const CREATE_FLOW_IDS = [
    "#create-prompt",
    "#plan-op-btn",
    "#op-plan",
    "#op-summary",
    "#op-provenance",
    "#approve-op-btn",
    "#discard-op-btn",
    "#op-export",
    "#export-path",
    "#export-op-btn",
    "#export-iges-btn",
    "#op-status",
  ];

  it("mounts without a missing-element crash and binds every geometry control", () => {
    // If any `$()` lookup in the effect fails, this render throws and the test
    // fails with the offending selector.
    const { container } = render(<MemoryRouter><StepViewer /></MemoryRouter>);

    for (const id of CREATE_FLOW_IDS) {
      expect(container.querySelector(id), `${id} must exist so the effect can bind it`).not.toBeNull();
    }
  });

  it("offers no geometry action before a plan exists (the approval gate, at rest)", () => {
    const { container } = render(<MemoryRouter><StepViewer /></MemoryRouter>);

    // The plan preview and export row stay hidden until the kernel has planned.
    expect(container.querySelector<HTMLElement>("#op-plan")!.hidden).toBe(true);
    expect(container.querySelector<HTMLElement>("#op-export")!.hidden).toBe(true);
    // Approve and export are dead until there is something to approve/export.
    expect(container.querySelector<HTMLButtonElement>("#approve-op-btn")!.disabled).toBe(true);
    expect(container.querySelector<HTMLButtonElement>("#export-op-btn")!.disabled).toBe(true);
    expect(container.querySelector<HTMLButtonElement>("#export-iges-btn")!.disabled).toBe(true);
    // No kernel exists in a browser/jsdom build, so planning is disabled too —
    // the control is never live without a real backend behind it.
    expect(container.querySelector<HTMLButtonElement>("#plan-op-btn")!.disabled).toBe(true);
  });

  it("labels the real create-geometry flow and provider-aware intent path honestly", () => {
    const { container } = render(<MemoryRouter><StepViewer /></MemoryRouter>);

    // The panel heading is not a blanket mock label; the geometry flow is real.
    expect(container.querySelector("#ai-title")!.textContent ?? "").not.toMatch(/mock/i);
    // The deterministic kernel flow is tagged as real…
    expect(container.querySelector(".create-geometry .panel-tag")?.textContent ?? "").toContain("real");
    // Intent provenance is resolved from native metadata rather than a static
    // mock label; kernel validation remains the authority in every provider mode.
    expect(container.querySelector(".panel-tag.warn")?.textContent ?? "").toContain("provider-aware");
  });
});
