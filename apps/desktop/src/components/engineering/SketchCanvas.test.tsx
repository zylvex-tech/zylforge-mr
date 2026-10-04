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

/**
 * Wave D1.2 / SKETCH-043 — conflict-prevention UI tests.
 *
 * The canvas must render what the kernel actually reported and must never
 * manufacture a reassuring message. Two properties carry most of the weight:
 *
 *   1. NO BANNER when there is no outcome. A "no conflicts found" line that
 *      nobody checked is the exact failure mode this wave exists to prevent.
 *   2. `indeterminate` (the kernel gave no verdict) is styled and worded as a
 *      warning, never as success.
 *
 * These tests drive the canvas the way an owner surface does: they pass a real
 * `ConstraintApplicationOutcome` in, because the canvas holds no kernel handle
 * and computing one locally would not be kernel evidence.
 */

import type { ConstraintApplicationOutcome } from "../../domain/sketchConflictPrevention";
import type { SketchConflict } from "../../domain/sketch";



const conflict: SketchConflict = {
  existing: 1,
  candidate: 4,
  kind: "conflicting_dimension",
  existing_type: "distance",
  candidate_type: "radius",
};

const seed: SketchDocument = {
  points: [
    { id: "a", x: 0, y: 0, fixed: false },
    { id: "b", x: 50, y: 50, fixed: false },
  ],
  segments: [{ id: "s", type: "line", p1: "a", p2: "b" }],
  constraints: [],
  metadata: {
    created: "2026-10-04T00:00:00.000Z",
    modified: "2026-10-04T00:00:00.000Z",
    units: "mm",
    gridSize: 5,
  },
};

const midpoint: SketchDocument["constraints"][number] = {
  type: "midpoint",
  pointId: "a",
  segmentId: "s",
};

function renderWith(outcome?: ConstraintApplicationOutcome | null) {
  return render(
    <SketchCanvas
      width={600}
      height={400}
      initialDocument={seed}
      onChange={() => {}}
      {...(outcome !== undefined ? { constraintPrevention: outcome } : {})}
    />,
  );
}

describe("SKETCH-043 — prevention banner renders only real kernel evidence", () => {
  it("shows NOTHING at all when no check has been run", () => {
    renderWith();
    // The absence is the assertion. `queryByTestId` must be null — there must be
    // no empty, neutral, or reassuring placeholder in its place.
    expect(screen.queryByTestId("constraint-prevention")).toBeNull();
    expect(screen.queryByText(/no conflict/i)).toBeNull();
    expect(screen.queryByText(/all constraints/i)).toBeNull();
  });

  it("shows NOTHING when the caller explicitly passes null", () => {
    renderWith(null);
    expect(screen.queryByTestId("constraint-prevention")).toBeNull();
  });

  it("reports an APPLIED constraint and, when redundant, still shows the warning", () => {
    renderWith({
      kind: "applied",
      doc: seed,
      verdict: "redundant",
      warnings: [
        {
          constraint: midpoint,
          message: "midpoint(a, s) is already present as constraint #0 (duplicate).",
          conflicts: [{ ...conflict, kind: "duplicate" }],
        },
      ],
    });

    const banner = screen.getByTestId("constraint-prevention");
    expect(banner.getAttribute("data-outcome")).toBe("applied");
    expect(screen.getByTestId("constraint-prevention-message").textContent).toBe("Constraint applied.");
    // Redundant is still a real warning — the applied state must not swallow it.
    expect(screen.getByTestId("constraint-prevention-warning").textContent).toContain("already present");
    expect(screen.getByTestId("constraint-prevention-verdict")).toBeTruthy();
  });

  it("reports a REFUSAL naming the conflicting pair, and never calls it applied", () => {
    renderWith({
      kind: "refused",
      refusal: {
        constraint: midpoint,
        message:
          "Not applied: constraint #1 distance and #4 radius both measure edge 0 and disagree (conflicting_dimension).",
        violation: null,
        conflicts: [conflict],
        preExistingConflicts: [],
      },
    });

    const banner = screen.getByTestId("constraint-prevention");
    expect(banner.getAttribute("data-outcome")).toBe("refused");
    expect(screen.getByTestId("constraint-prevention-message").textContent).toBe("Constraint refused.");
    const detail = screen.getByTestId("constraint-prevention-refusal").textContent ?? "";
    expect(detail).toContain("#1");
    expect(detail).toContain("#4");
    expect(detail).toContain("conflicting_dimension");
    // The word "applied" appears only inside the negative "Not applied:".
    expect(detail).not.toMatch(/Constraint applied/);
  });

  it("attributes a PRE-EXISTING conflict separately, so the latest edit is not blamed", () => {
    renderWith({
      kind: "refused",
      refusal: {
        constraint: midpoint,
        message: "Not applied: the candidate duplicates constraint #2.",
        violation: null,
        conflicts: [{ ...conflict, kind: "duplicate" }],
        preExistingConflicts: [{ ...conflict, existing: 0, candidate: 2 }],
      },
    });
    const detail = screen.getByTestId("constraint-prevention-refusal").textContent ?? "";
    expect(detail).toContain("before");
    expect(detail).toContain("#0");
    expect(detail).toContain("#2");
  });

  it("renders INDETERMINATE as a warning and NEVER as success", () => {
    // The decisive assertion of this file. A failed probe must not look like a
    // pass, in wording or in colour.
    renderWith({
      kind: "indeterminate",
      constraint: midpoint,
      message: "Not applied: could not reach the kernel to ask whether this conflicts.",
    });

    const banner = screen.getByTestId("constraint-prevention");
    expect(banner.getAttribute("data-outcome")).toBe("indeterminate");
    expect(screen.getByTestId("constraint-prevention-message").textContent).toBe(
      "Constraint not applied — no kernel verdict.",
    );
    expect(screen.getByTestId("constraint-prevention-indeterminate").textContent).toContain(
      "could not reach the kernel",
    );

    // No success wording anywhere in the banner…
    expect(banner.textContent).not.toContain("Constraint applied");
    // …and the indeterminate banner is amber, not the applied teal.
    expect(banner.getAttribute("style")).toContain("rgba(240, 160, 48");
    expect(banner.getAttribute("style")).not.toContain("rgba(0, 212, 200");
    // …and it carries none of the applied-state-only affordances.
    expect(screen.queryByTestId("constraint-prevention-warning")).toBeNull();
    expect(screen.queryByTestId("constraint-prevention-verdict")).toBeNull();
    expect(screen.queryByTestId("constraint-prevention-refusal")).toBeNull();
  });

  it("gives each of the three outcomes a DIFFERENT border colour", () => {
    // "Visually distinct" is a real requirement, so it is tested rather than
    // assumed: a user must be able to tell the three states apart without
    // reading the words.
    const outcomes: ConstraintApplicationOutcome[] = [
      { kind: "applied", doc: seed, verdict: "allow", warnings: [] },
      {
        kind: "refused",
        refusal: { constraint: midpoint, message: "x", violation: null, conflicts: [], preExistingConflicts: [] },
      },
      { kind: "indeterminate", constraint: midpoint, message: "x" },
    ];
    const styles = outcomes.map((outcome) => {
      const view = renderWith(outcome);
      const style = screen.getByTestId("constraint-prevention").getAttribute("style") ?? "";
      view.unmount();
      return style;
    });
    expect(new Set(styles).size).toBe(3);
  });

  it("does not call the applier merely by rendering", () => {
    const onApplyConstraint = vi.fn();
    render(
      <SketchCanvas
        width={600}
        height={400}
        initialDocument={seed}
        onChange={() => {}}
        onApplyConstraint={onApplyConstraint}
      />,
    );
    // Rendering must not probe. A probe on every repaint would be a kernel call
    // the user never asked for, and would make the banner meaningless.
    expect(onApplyConstraint).not.toHaveBeenCalled();
  });
});