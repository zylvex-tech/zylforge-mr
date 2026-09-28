import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import LicensingStatusPanel from "./LicensingStatusPanel";
import { MAX_LEARNERS, useInstitutionAdmin } from "../../domain/institutionAdmin";

// EDU-012 — licensing has no backend in this product. The panel must show
// only real local facts (version, tier, roster usage) and state the absence
// of a license server plainly. It must never render an activation control or
// claim a licensed seat count.

beforeEach(() => {
  useInstitutionAdmin.getState().reset();
});
afterEach(cleanup);

describe("LicensingStatusPanel — honest status only", () => {
  it("states the license server is absent, never faking an activation", () => {
    render(<LicensingStatusPanel />);
    expect(
      screen.getByText("Not available — no license server exists on this platform"),
    ).toBeTruthy();
    // No activation affordance exists anywhere in the panel.
    expect(screen.queryByRole("button", { name: /activate/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /seat/i })).toBeNull();
  });

  it("shows the device roster usage as a roster cap, not licensed seats", () => {
    const store = useInstitutionAdmin.getState();
    store.addLearner("Ada", "a@local", "student");
    store.addLearner("Grace", "g@local", "lecturer");
    render(<LicensingStatusPanel />);
    expect(
      screen.getByText(
        `2 of ${MAX_LEARNERS} device-local roster slots used (a device roster cap, not licensed seats)`,
      ),
    ).toBeTruthy();
  });

  it("shows real tier and validation facts consistent with About/Diagnostics", () => {
    render(<LicensingStatusPanel />);
    expect(screen.getByText("Local free tier")).toBeTruthy();
    expect(screen.getByText("None required — no server component")).toBeTruthy();
    expect(screen.getByText("Proprietary — all rights reserved")).toBeTruthy();
    expect(screen.getByText(/^ZylForge desktop v/)).toBeTruthy();
  });

  it("keeps seat management in the not-available section with a planned pointer", () => {
    render(<LicensingStatusPanel />);
    expect(
      screen.getByText("Not available — no license backend exists"),
    ).toBeTruthy();
    expect(screen.getByText(/stay labelled PLANNED until a real backend is built/)).toBeTruthy();
  });
});
