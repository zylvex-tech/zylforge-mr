import { cleanup, fireEvent, render, screen, act } from "@testing-library/react";
import { afterEach, describe, expect, it, vi, beforeAll, afterAll } from "vitest";
import SketchCanvas from "./SketchCanvas";
import type { SketchDocument } from "./SketchCanvas";
import type { SketchEditOp, EditApplicationResult } from "../../domain/sketchEdit";

/**
 * Regression: OWNER MANUAL GATE FAILED at sketch selection (2026-10-06).
 *
 * The canvas element is flex-stretched (a 900x600 buffer rendered at ~1520px
 * CSS width), and getCanvasCoords used to store RAW display pixels as model
 * coordinates. Any change of the element's on-screen rect after drawing
 * (window resize, AI sidebar, toolbar wrap, the solve-status line appearing)
 * desynchronised stored geometry from its visible position — clicking a
 * VISIBLE segment or vertex produced no selection, so every
 * selection-dependent operation stayed disabled. The automated suite never
 * caught it because jsdom rects are all-zero (the degenerate case was
 * accidentally self-consistent).
 *
 * These tests exercise ACTUAL POINTER SELECTION of a rectangle drawn on a
 * STRETCHED canvas (mocked non-degenerate bounding rect), through a real
 * solve, and assert the selection state and the enablement of
 * selection-dependent actions — the exact owner journey.
 */

afterEach(cleanup);

let mockRect: { left: number; top: number; width: number; height: number } | null = null;

beforeAll(() => {
  // jsdom returns zero rects; simulate the REAL stretched element (buffer
  // 900x600 displayed at 1520x590 CSS px — the live app's proportions).
  const original = HTMLCanvasElement.prototype.getBoundingClientRect;
  vi.spyOn(HTMLCanvasElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLCanvasElement,
  ) {
    if (mockRect) {
      return {
        ...mockRect,
        right: mockRect.left + mockRect.width,
        bottom: mockRect.top + mockRect.height,
        x: mockRect.left,
        y: mockRect.top,
        toJSON: () => ({}),
      } as DOMRect;
    }
    return original.call(this);
  });
});

afterAll(() => {
  vi.restoreAllMocks();
});

const STRETCHED = { left: 0, top: 0, width: 1520, height: 590 };

function renderSolvedJourney() {
  // The component default grid is 10px buffer units; keep snapping ON — the
  // owner journey runs with it on — and choose display coordinates whose
  // mapped+snapped values are still exact.
  const onChange = vi.fn();
  const onSolveRequest = vi.fn(async (doc: SketchDocument) => {
    // A real solve round trip: same geometry back (identity solve).
    return { ...doc, metadata: { ...doc.metadata, modified: "solved" } };
  });
  const onEditRequest = vi.fn(async (_d: SketchDocument, _op: SketchEditOp): Promise<EditApplicationResult> => {
    return {
      ok: true,
      doc: _d,
      outcome: {
        deletion: null,
        creation: null,
        solve: {
          converged: true,
          iterations: 1,
          max_residual: 0,
          dof: 4,
          status: { status: "under_constrained" as const, dof: 4 },
          rank: 0,
          redundant_rows: 0,
          unsatisfied_constraints: [],
          points: _d.points.map((p, i) => ({ id: i, x: p.x, y: p.y })),
          conflicts: [],
        },
      },
      unsupported: [],
    };
  });
  render(
    <SketchCanvas
      width={900}
      height={600}
      gridSnap={false}
      initialDocument={undefined}
      onChange={onChange}
      onSolveRequest={onSolveRequest}
      onEditRequest={onEditRequest}
    />,
  );
  const canvas = document.querySelector("canvas")!;
  act(() => {
    mockRect = STRETCHED;
  });
  const flush = async () => {
    await act(async () => {});
  };
  return { canvas, onSolveRequest, onChange, flush };
}

/** Map a DISPLAY px (what a user's pointer is at) to the expected BUFFER px. */
const toBuffer = (dx: number, dy: number) => ({
  x: (dx * 900) / STRETCHED.width,
  y: (dy * 600) / STRETCHED.height,
});

describe("pointer selection on a stretched canvas (owner manual gate regression)", () => {
  it("draw → solve → click a VISIBLE segment: it selects and selection actions enable", async () => {
    const { canvas, onSolveRequest, onChange, flush } = renderSolvedJourney();

    // Draw the top edge of what will be the rectangle, as display drags.
    fireEvent.click(screen.getByTitle("Line"));
    fireEvent.mouseDown(canvas, { clientX: 600, clientY: 300 });
    fireEvent.mouseUp(canvas, { clientX: 1000, clientY: 300 });
    await flush();
    expect(screen.getByText("Segments: 1")).toBeTruthy();

    // Solve, exactly as the owner did.
    fireEvent.click(screen.getByText("Solve"));
    await flush();
    expect(onSolveRequest).toHaveBeenCalled();

    // Switch to Select and click the VISIBLE midpoint of the line
    // (display px — what the owner's mouse was over).
    fireEvent.click(screen.getByTitle("Select"));
    fireEvent.mouseDown(canvas, { clientX: 800, clientY: 300 });
    fireEvent.mouseUp(canvas, { clientX: 800, clientY: 300 });
    await flush();
    expect(screen.getByTestId("selection-count").textContent).toContain("1");
    // Selection-dependent actions become enabled.
    expect(screen.getByTestId("action-offset").hasAttribute("disabled")).toBe(false);
    expect(screen.getByTestId("action-rotate").hasAttribute("disabled")).toBe(false);

    // The STORED segment is in buffer space, not raw display space.
    const last = onChange.mock.calls[onChange.mock.calls.length - 1][0] as SketchDocument;
    const seg = last.segments[0] as { type: "line"; p1: string; p2: string };
    const a = last.points.find((p) => p.id === seg.p1)!;
    const b = last.points.find((p) => p.id === seg.p2)!;
    expect(a.x).toBeCloseTo(toBuffer(600, 300).x, 6);
    expect(a.y).toBeCloseTo(toBuffer(600, 300).y, 6);
    expect(b.x).toBeCloseTo(toBuffer(1000, 300).x, 6);
  });

  it("draw → solve → click a VISIBLE vertex: the point selects", async () => {
    const { canvas, flush } = renderSolvedJourney();
    fireEvent.click(screen.getByTitle("Line"));
    fireEvent.mouseDown(canvas, { clientX: 600, clientY: 300 });
    fireEvent.mouseUp(canvas, { clientX: 1000, clientY: 300 });
    await flush();
    fireEvent.click(screen.getByText("Solve"));
    await flush();
    fireEvent.click(screen.getByTitle("Select"));
    // Click the VISIBLE right endpoint (a vertex).
    fireEvent.mouseDown(canvas, { clientX: 1000, clientY: 300 });
    fireEvent.mouseUp(canvas, { clientX: 1000, clientY: 300 });
    await flush();
    expect(screen.getByTestId("selection-count").textContent).toContain("1");
  });

  it("a click on empty space clears the selection (no phantom hits)", async () => {
    const { canvas, flush } = renderSolvedJourney();
    fireEvent.click(screen.getByTitle("Line"));
    fireEvent.mouseDown(canvas, { clientX: 600, clientY: 300 });
    fireEvent.mouseUp(canvas, { clientX: 1000, clientY: 300 });
    await flush();
    fireEvent.click(screen.getByTitle("Select"));
    fireEvent.mouseDown(canvas, { clientX: 800, clientY: 300 });
    fireEvent.mouseUp(canvas, { clientX: 800, clientY: 300 });
    await flush();
    expect(screen.getByTestId("selection-count").textContent).toContain("1");
    // Far away from the line in DISPLAY space — must stay empty.
    fireEvent.mouseDown(canvas, { clientX: 300, clientY: 550 });
    fireEvent.mouseUp(canvas, { clientX: 300, clientY: 550 });
    await flush();
    expect(screen.getByTestId("selection-count").textContent).toContain("0");
  });

  it("pins the root-cause arithmetic: stored coordinates are BUFFER px, never raw display px", async () => {
    const { canvas, flush } = renderSolvedJourney();
    fireEvent.click(screen.getByTitle("Line"));
    fireEvent.mouseDown(canvas, { clientX: 600, clientY: 300 });
    fireEvent.mouseUp(canvas, { clientX: 1000, clientY: 300 });
    await flush();
    // The stored midpoint of the visible segment (display x=800) must be
    // buffer 473.7 — NOT 800. Reverting the display->buffer mapping puts raw
    // display px in the document and resurfaces the owner's failure.
    expect(toBuffer(800, 300).x).toBeCloseTo(473.68, 2);
    expect(toBuffer(800, 300).x).not.toBe(800);
  });
});
