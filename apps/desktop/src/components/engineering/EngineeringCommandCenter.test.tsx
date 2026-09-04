import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

// EngineeringCommandCenter — copy-truth regression for the P6-UI-03 fix.
//
// Phase 6 corrected the Measurements inspector region so it no longer claims
// distance/length/angle are "not exposed" when the viewport measurement panel
// provides them. This test renders the Command Center at the Expert
// presentation (the level at which the Measurements region is visible) and
// asserts the region now states the real capability and links to the live
// surfaces — and that the stale "coming-online / not yet exposed" copy is gone.

vi.mock("react-router-dom", () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));
vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(() => Promise.reject(new Error("no kernel in this test"))),
}));
vi.mock("../../contexts/ExperienceContext", () => ({
  useExperience: () => ({ experience: { mode: "expert" } }),
}));
vi.mock("../../contexts/WorkspaceContext", () => ({
  useWorkspace: () => ({
    workspace: {
      availableWorkspaces: [{ id: "w1", name: "Demo workspace" }],
      currentWorkspaceId: "w1",
    },
  }),
}));
vi.mock("../../contexts/IntentContext", () => ({
  useIntent: () => ({ intent: null }),
}));
// The viewport workbench has its own tests; here it is noise for copy-truth.
vi.mock("../StepViewer", () => ({
  default: () => <div data-testid="step-viewer-stub" />,
}));

import EngineeringCommandCenter from "./EngineeringCommandCenter";

describe("EngineeringCommandCenter — Measurements copy truth", () => {
  afterEach(cleanup);

  it("states the real measurement capability and links to the live surfaces", () => {
    render(<EngineeringCommandCenter />);

    const measurementsHeading = screen.getByRole("heading", { name: "Measurements" });
    const region = measurementsHeading.closest("section");
    expect(region).not.toBeNull();
    expect(region!.textContent ?? "").toContain("Provenance-bound measurements");
    expect(region!.textContent ?? "").toContain("volume");
    expect(region!.textContent ?? "").toContain("surface area");
    // The panel is real and reachable — not a future placeholder.
    expect(region!.querySelector('a[href="/app/engineering/viewport"]')).not.toBeNull();
    expect(region!.textContent ?? "").toContain("viewport measurement panel");
    // Measured geometry can be evaluated as typed constraints.
    expect(region!.querySelector('a[href="/app/engineering/evaluation"]')).not.toBeNull();
  });

  it("no longer carries the stale coming-online measurement copy", () => {
    render(<EngineeringCommandCenter />);
    const region = screen.getByRole("heading", { name: "Measurements" }).closest("section")!;
    expect(region.textContent ?? "").not.toMatch(/not yet exposed/i);
    expect(region.textContent ?? "").not.toMatch(/coming-online/i);
    expect(region.textContent ?? "").not.toMatch(/distance, length, and angle measurement/i);
    // The region is honest about being LIVE, not a placeholder.
    expect(region.textContent ?? "").toContain("LIVE");
  });
});
