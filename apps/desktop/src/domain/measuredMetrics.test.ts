import { describe, expect, it } from "vitest";
import { resetMeasuredMetricDisplay, writeMeasuredMetricDisplay } from "./measuredMetrics";
import type { ShapeResult } from "../components/engineering/geometry-contract";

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

describe("writeMeasuredMetricDisplay", () => {
  function shape(overrides: Partial<ShapeResult> = {}): ShapeResult {
    return {
      source_file: "quick-part.cad",
      volume_mm3: 18095.57,
      area_mm2: 4987.2,
      center_mm: [0, 0, 7.5],
      bounding_box_mm: [-20, -20, 0, 20, 20, 15],
      is_valid: true,
      is_watertight: true,
      face_count: 7,
      edge_count: 15,
      faces: [{ id: 1, edge_ids: [1, 2, 3, 4] }],
      edges: [{ id: 1, start_mm: [0, 0, 0], end_mm: [10, 0, 0], is_closed: false, length_mm: 10 }],
      topology: {
        edge_incidence_checked: true,
        boundary_edge_count: 0,
        non_manifold_edge_count: 0,
        invalid_reference_count: 0,
        closed_shell: true,
        orientation_consistency: "consistent",
      },
      mesh: null as unknown as ShapeResult["mesh"],
      ...overrides,
    };
  }

  function mountReadouts(): void {
    document.body.innerHTML = `
      <span id="m-volume">\u2014</span>
      <span id="m-area">\u2014</span>
      <span id="m-size">\u2014</span>
      <span id="m-topology">\u2014</span>
      <p id="geometry-detail">\u00a0</p>
      <p id="topology-detail">\u00a0</p>
    `;
  }

  it("replaces a previous model's numbers with the adopted shape's measurements", () => {
    mountReadouts();
    document.getElementById("m-volume")!.replaceChildren("6,000.00"); // the stale sample
    writeMeasuredMetricDisplay(document, shape());
    expect(document.getElementById("m-volume")?.textContent).toBe("18,095.57");
    expect(document.getElementById("m-area")?.textContent).toBe("4,987.20");
    expect(document.getElementById("m-size")?.textContent).toBe("40.0 × 40.0 × 15.0");
    expect(document.getElementById("m-topology")?.textContent).toBe("7 / 15");
  });

  it("writes the detail lines, including the source that produced the shape", () => {
    mountReadouts();
    writeMeasuredMetricDisplay(document, shape());
    const geometry = document.getElementById("geometry-detail")?.textContent ?? "";
    expect(geometry).toContain("Center (0.00, 0.00, 7.50) mm");
    expect(geometry).toContain("quick-part.cad");
    const topology = document.getElementById("topology-detail")?.textContent ?? "";
    expect(topology).toContain("Edges: 1");
    expect(topology).toContain("Faces: 1");
    expect(topology).toContain("closed");
  });

  it("names an open shell honestly in the topology detail", () => {
    mountReadouts();
    writeMeasuredMetricDisplay(
      document,
      shape({
        topology: {
          edge_incidence_checked: true,
          boundary_edge_count: 2,
          non_manifold_edge_count: 1,
          invalid_reference_count: 0,
          closed_shell: false,
          orientation_consistency: "inconsistent",
        },
      }),
    );
    const topology = document.getElementById("topology-detail")?.textContent ?? "";
    expect(topology).toContain("open/non-manifold");
    expect(topology).toContain("boundary anomalies: 2");
    expect(topology).toContain("non-manifold edges: 1");
  });

  it("tolerates missing elements (mounted surfaces vary by route)", () => {
    expect(() => writeMeasuredMetricDisplay(document, shape())).not.toThrow();
  });
});
