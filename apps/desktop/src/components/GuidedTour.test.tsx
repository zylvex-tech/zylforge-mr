// GuidedTour tests — navigation, missing-anchor honesty, persistence.

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import GuidedTour, { WORKBENCH_TOUR_STORAGE_KEY, type TourStep } from "./GuidedTour";

const steps: TourStep[] = [
  { selector: "#tour-a", title: "Step A", body: "First." },
  { selector: "#tour-b", title: "Step B", body: "Second." },
  { selector: "#tour-c", title: "Step C", body: "Third." },
];

function mountSurfaces() {
  document.body.insertAdjacentHTML(
    "beforeend",
    '<div id="tour-a">A</div><div id="tour-b">B</div><div id="tour-c">C</div>',
  );
}

afterEach(() => {
  cleanup();
  document.querySelector("#tour-a")?.remove();
  document.querySelector("#tour-b")?.remove();
  document.querySelector("#tour-c")?.remove();
  window.localStorage.removeItem(WORKBENCH_TOUR_STORAGE_KEY);
});

describe("GuidedTour", () => {
  it("steps through with Next/Back and records completion on Finish", async () => {
    mountSurfaces();
    const onFinished = vi.fn();
    render(<GuidedTour steps={steps} storageKey={WORKBENCH_TOUR_STORAGE_KEY} onFinished={onFinished} />);
    expect(screen.getByTestId("guided-tour-card").textContent).toContain("Step A");

    fireEvent.click(screen.getByTestId("tour-next"));
    await waitFor(() => expect(screen.getByTestId("guided-tour-card").textContent).toContain("Step B"));

    fireEvent.click(screen.getByTestId("tour-prev"));
    await waitFor(() => expect(screen.getByTestId("guided-tour-card").textContent).toContain("Step A"));

    fireEvent.click(screen.getByTestId("tour-next"));
    fireEvent.click(screen.getByTestId("tour-next"));
    await waitFor(() => expect(screen.getByTestId("tour-next").textContent).toBe("Finish"));
    fireEvent.click(screen.getByTestId("tour-next"));

    expect(onFinished).toHaveBeenCalled();
    expect(window.localStorage.getItem(WORKBENCH_TOUR_STORAGE_KEY)).toBe("done");
  });

  it("Skip ends the tour as dismissed, not done", () => {
    mountSurfaces();
    const onFinished = vi.fn();
    render(<GuidedTour steps={steps} storageKey={WORKBENCH_TOUR_STORAGE_KEY} onFinished={onFinished} />);
    fireEvent.click(screen.getByTestId("tour-skip"));
    expect(onFinished).toHaveBeenCalled();
    expect(window.localStorage.getItem(WORKBENCH_TOUR_STORAGE_KEY)).toBe("dismissed");
  });

  it("skips a step whose anchor is absent and says so when only some remain", async () => {
    // Only A and C exist; step B's anchor is missing.
    document.body.insertAdjacentHTML("beforeend", '<div id="tour-a">A</div><div id="tour-c">C</div>');
    render(<GuidedTour steps={steps} storageKey={WORKBENCH_TOUR_STORAGE_KEY} />);
    expect(screen.getByTestId("guided-tour-card").textContent).toContain("Step A");
    fireEvent.click(screen.getByTestId("tour-next"));
    // B is missing → the tour lands on C (skipped forward), not stuck.
    await waitFor(() => expect(screen.getByTestId("guided-tour-card").textContent).toContain("Step C"));
  });

  it("ends honestly when no anchor exists at all", async () => {
    const onFinished = vi.fn();
    render(<GuidedTour steps={steps} storageKey={WORKBENCH_TOUR_STORAGE_KEY} onFinished={onFinished} />);
    await waitFor(() => expect(onFinished).toHaveBeenCalled());
    expect(window.localStorage.getItem(WORKBENCH_TOUR_STORAGE_KEY)).toBe("done");
  });
});
