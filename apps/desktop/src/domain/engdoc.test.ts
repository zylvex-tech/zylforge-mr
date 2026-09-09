import { describe, expect, it } from "vitest";
import { viewToSvgPaths, viewBox, formatMass, type ProjectedView } from "./engdoc";

const squareView: ProjectedView = {
  kind: "front",
  polylines: [
    [
      [0, 0],
      [20, 0],
      [20, 10],
      [0, 10],
      [0, 0],
    ],
  ],
  extent_mm: [0, 0, 20, 10],
};

describe("engdoc drawing helpers", () => {
  it("renders a polyline as an SVG path with Y flipped for screen space", () => {
    const paths = viewToSvgPaths(squareView);
    expect(paths).toHaveLength(1);
    // Starts with a move command; Y is negated.
    expect(paths[0].startsWith("M 0.000 0.000")).toBe(true);
    expect(paths[0]).toContain("L 20.000 0.000");
    expect(paths[0]).toContain("L 20.000 -10.000");
  });

  it("skips empty polylines without throwing", () => {
    const empty: ProjectedView = { kind: "top", polylines: [[]], extent_mm: [0, 0, 0, 0] };
    expect(viewToSvgPaths(empty)).toEqual([""]);
  });

  it("computes a padded viewBox in flipped-Y space", () => {
    const box = viewBox(squareView, 5);
    // width = 20 + 10 = 30, height = 10 + 10 = 20
    const parts = box.split(" ").map(Number);
    expect(parts[2]).toBeCloseTo(30, 3);
    expect(parts[3]).toBeCloseTo(20, 3);
  });

  it("formats mass in kg and grams", () => {
    expect(formatMass(7.85)).toBe("7.850 kg");
    expect(formatMass(0.5)).toBe("500.0 g");
  });
});
