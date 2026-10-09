import { describe, expect, it } from "vitest";
import { resetMeasuredMetricDisplay } from "./measuredMetrics";

// The workbench must not keep a previous model's measured numbers on screen
// once the session has no model (owner defect 2026-10-10: stale sample box +
// metrics next to "No model" + a truthful Save As refusal read as a bug).

describe("resetMeasuredMetricDisplay", () => {
  it("returns every metric readout to its placeholder", () => {
    document.body.innerHTML = `
      <span id="m-volume">6,000.00</span>
      <span id="m-area">2,200.00</span>
      <span id="m-size">10.0 &times; 20.0 &times; 30.0</span>
      <span id="m-topology">6 / 12</span>
      <p id="geometry-detail">Center (5.00, 10.00, 15.00) mm</p>
      <p id="topology-detail">Edges: 12</p>
    `;
    resetMeasuredMetricDisplay(document);
    for (const id of ["m-volume", "m-area", "m-size", "m-topology"]) {
      expect(document.getElementById(id)?.textContent).toBe("\u2014");
    }
    for (const id of ["geometry-detail", "topology-detail"]) {
      expect(document.getElementById(id)?.textContent).toBe("\u00a0");
    }
  });

  it("tolerates missing elements (mounted surfaces vary by route)", () => {
    expect(() => resetMeasuredMetricDisplay(document)).not.toThrow();
  });
});
