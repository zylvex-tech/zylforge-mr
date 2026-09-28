import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SketchCanvas, { addCornerRectangle } from "./SketchCanvas";
import type { SketchDocument } from "./SketchCanvas";

// A-26: canvas unit tests. The canvas renders headless (jsdom has no 2d
// context — the draw effect exits early), but every editing interaction and
// every document mutation still runs, which is exactly what is under test.

afterEach(cleanup);

describe("SketchCanvas editing surface", () => {
  it("builds a corner rectangle as constrained millimetre line geometry", () => {
    const seed: SketchDocument = {
      points: [],
      segments: [],
      constraints: [],
      metadata: { created: "2026-09-26T00:00:00.000Z", modified: "2026-09-26T00:00:00.000Z", units: "mm", gridSize: 5 },
    };
    const rectangle = addCornerRectangle(seed, 10, 20, 60, 50);

    expect(rectangle.points).toHaveLength(4);
    expect(rectangle.segments).toHaveLength(4);
    expect(rectangle.segments.every((segment) => segment.type === "line")).toBe(true);
    expect(rectangle.constraints.filter((constraint) => constraint.type === "horizontal")).toHaveLength(2);
    expect(rectangle.constraints.filter((constraint) => constraint.type === "vertical")).toHaveLength(2);
    expect(rectangle.constraints).toContainEqual(expect.objectContaining({ type: "distance", distanceMm: 50 }));
    expect(rectangle.constraints).toContainEqual(expect.objectContaining({ type: "distance", distanceMm: 30 }));
  });

  it("refuses a degenerate rectangle drag", () => {
    const seed: SketchDocument = {
      points: [], segments: [], constraints: [],
      metadata: { created: "2026-09-26T00:00:00.000Z", modified: "2026-09-26T00:00:00.000Z", units: "mm", gridSize: 5 },
    };
    expect(addCornerRectangle(seed, 10, 10, 10, 30)).toBe(seed);
  });

  it("preserves a reversed corner drag while recording positive millimetre dimensions", () => {
    const seed: SketchDocument = {
      points: [], segments: [], constraints: [],
      metadata: { created: "2026-09-26T00:00:00.000Z", modified: "2026-09-26T00:00:00.000Z", units: "mm", gridSize: 5 },
    };
    const rectangle = addCornerRectangle(seed, 60, 50, 10, 20);
    expect(rectangle.points.map((point) => [point.x, point.y])).toEqual([
      [60, 50], [10, 50], [10, 20], [60, 20],
    ]);
    const dimensions = rectangle.constraints.reduce<number[]>((values, constraint) => {
      if (constraint.type === "distance") values.push(constraint.distanceMm);
      return values;
    }, []).sort((a, b) => a - b);
    expect(dimensions).toEqual([30, 50]);
  });

  it("draws a line segment and reports the new document through onChange", () => {
    const onChange = vi.fn();
    const { container } = render(<SketchCanvas width={900} height={600} onChange={onChange} />);

    expect(screen.getByText("Points: 0")).toBeTruthy();
    expect(screen.getByText("Segments: 0")).toBeTruthy();

    fireEvent.click(screen.getByTitle("Line"));
    const canvas = container.querySelector("canvas");
    expect(canvas).toBeTruthy();
    fireEvent.mouseDown(canvas!, { clientX: 10, clientY: 20 });
    fireEvent.mouseUp(canvas!, { clientX: 110, clientY: 70 });

    expect(screen.getByText("Points: 2")).toBeTruthy();
    expect(screen.getByText("Segments: 1")).toBeTruthy();

    expect(onChange).toHaveBeenCalled();
    const last = onChange.mock.calls[onChange.mock.calls.length - 1][0] as SketchDocument;
    expect(last.points).toHaveLength(2);
    expect(last.segments).toHaveLength(1);
    expect(last.segments[0].type).toBe("line");
  });

  it("starts from the initial document it was given", () => {
    const seed: SketchDocument = {
      points: [
        { id: "p1", x: 0, y: 0, fixed: false },
        { id: "p2", x: 10, y: 0, fixed: false },
      ],
      segments: [{ id: "s1", type: "line", p1: "p1", p2: "p2" }],
      constraints: [{ type: "horizontal", segmentId: "s1" }],
      metadata: {
        created: "2026-09-24T00:00:00.000Z",
        modified: "2026-09-24T00:00:00.000Z",
        units: "mm",
        gridSize: 5,
      },
    };
    render(<SketchCanvas initialDocument={seed} />);
    expect(screen.getByText("Points: 2")).toBeTruthy();
    expect(screen.getByText("Segments: 1")).toBeTruthy();
  });

  it("adds a free point with the point tool", () => {
    const onChange = vi.fn();
    const { container } = render(<SketchCanvas width={900} height={600} onChange={onChange} />);
    fireEvent.click(screen.getByTitle("Point"));
    fireEvent.mouseDown(container.querySelector("canvas")!, { clientX: 30, clientY: 40 });
    expect(screen.getByText("Points: 1")).toBeTruthy();
    const last = onChange.mock.calls[onChange.mock.calls.length - 1][0] as SketchDocument;
    expect(last.points[0]).toMatchObject({ x: 30, y: 40, fixed: false });
  });
});
