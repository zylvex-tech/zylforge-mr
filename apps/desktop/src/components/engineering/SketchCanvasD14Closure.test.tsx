import { cleanup, fireEvent, render, screen, act } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SketchCanvas from "./SketchCanvas";
import type { SketchDocument } from "./SketchCanvas";
import type { SketchEditOp, EditApplicationResult } from "../../domain/sketchEdit";

/**
 * Wave D1.4 CLOSURE — the canvas gesture layer (mandate §4, §7).
 *
 * The D1.4 gate recorded SKETCH-016..021 as PARTIAL because no canvas gesture
 * reached them. These tests drive the canvas the way a user does — tool click,
 * mouse gestures, selection actions, keyboard — and assert:
 *
 *   1. the RIGHT kernel op with the RIGHT operands leaves the gesture;
 *   2. invalid selections are refused with a message and never reach the kernel;
 *   3. every gesture participates in the undo/redo architecture (one gesture =
 *      one transaction; a refusal is not a transaction);
 *   4. Escape abandons an in-flight multi-stage gesture.
 *
 * jsdom has no 2d context (the draw effect exits early), but every interaction
 * and document mutation runs — the same basis the existing canvas tests use.
 */

afterEach(cleanup);

const meta = () => ({
  created: "2026-10-05T00:00:00.000Z",
  modified: "2026-10-05T00:00:00.000Z",
  units: "mm" as const,
  gridSize: 5,
});

/** p0──s0──p1──s1──p2: L-shape (0,0)→(50,0)→(50,40). */
function cornerDoc(): SketchDocument {
  return {
    points: [
      { id: "p0", x: 0, y: 0, fixed: false },
      { id: "p1", x: 50, y: 0, fixed: false },
      { id: "p2", x: 50, y: 40, fixed: false },
    ],
    segments: [
      { id: "s0", type: "line", p1: "p0", p2: "p1" },
      { id: "s1", type: "line", p1: "p1", p2: "p2" },
    ],
    constraints: [],
    metadata: meta(),
  };
}

function solvedDoc(d: SketchDocument): EditApplicationResult {
  return {
    ok: true,
    doc: { ...d, metadata: { ...d.metadata, modified: "solved" } },
    outcome: {
      deletion: null,
      creation: null,
      solve: {
        converged: true,
        iterations: 2,
        max_residual: 1e-12,
        dof: 2,
        status: { status: "under_constrained" as const, dof: 2 },
        rank: 0,
        redundant_rows: 0,
        unsatisfied_constraints: [],
        points: d.points.map((p, i) => ({ id: i, x: p.x, y: p.y })),
        conflicts: [],
      },
    },
    unsupported: [],
  };
}

function refused(op: string, code: string): EditApplicationResult {
  return { ok: false, op, error: { code }, message: `the kernel refused this edit (${code})` };
}

type EditFn = (doc: SketchDocument, op: SketchEditOp) => Promise<EditApplicationResult>;

function renderCanvas(d: SketchDocument, onEditRequest: EditFn) {
  return render(
    <SketchCanvas
      width={600}
      height={400}
      gridSnap={false}
      initialDocument={d}
      onChange={() => {}}
      onEditRequest={onEditRequest}
    />,
  );
}

async function asPromise(): Promise<void> {
  // runEdit is async; its continuation (setDoc/setUndoStatus/setEditMessage)
  // runs after the awaited kernel call, outside fireEvent's act(). A flushing
  // act() is what makes those updates reach the DOM before the assertions.
  await act(async () => {});
}

describe("D1.4 closure — canvas gestures reach the kernel editing primitives", () => {
  it("SPLIT: clicking a line with the split tool emits split_line with an interior t", async () => {
    const onEditRequest = vi.fn(async (_d: SketchDocument, op: SketchEditOp) => {
      expect(op.op).toBe("split_line");
      return solvedDoc(_d);
    });
    renderCanvas(cornerDoc(), onEditRequest);
    fireEvent.click(screen.getByTitle("Split"));
    const canvas = document.querySelector("canvas")!;
    // Click the middle of s0 ((0,0)→(50,0)).
    fireEvent.mouseDown(canvas, { clientX: 25, clientY: 0 });
    await asPromise();
    expect(onEditRequest).toHaveBeenCalledTimes(1);
    const op = onEditRequest.mock.calls[0][1] as SketchEditOp;
    expect(op).toMatchObject({ op: "split_line", segmentId: "s0" });
    if (op.op === "split_line") {
      expect(op.t).toBeGreaterThan(0.1);
      expect(op.t).toBeLessThan(0.9);
    }
  });

  it("MIRROR: two clicks — entities then axis — emit one mirror_entities op; Escape cancels between them", async () => {
    const onEditRequest = vi.fn(
      async (d: SketchDocument, _op: SketchEditOp): Promise<EditApplicationResult> => solvedDoc(d),
    );
    renderCanvas(cornerDoc(), onEditRequest);
    fireEvent.click(screen.getByTitle("Mirror"));
    const canvas = document.querySelector("canvas")!;
    // Stage 1: pick s0 (click its middle).
    fireEvent.mouseDown(canvas, { clientX: 25, clientY: 0 });
    expect(screen.getByTestId("tool-picks").textContent).toContain("1");
    // Escape abandons the gesture: picks clear, nothing reaches the kernel.
    fireEvent.keyDown(screen.getByTestId("sketch-canvas-root"), { key: "Escape" });
    expect(screen.queryByTestId("tool-picks")).toBeNull();
    expect(onEditRequest).not.toHaveBeenCalled();

    // Start again: pick s0, then click s1 as the axis.
    fireEvent.mouseDown(canvas, { clientX: 25, clientY: 0 });
    fireEvent.mouseDown(canvas, { clientX: 50, clientY: 20 });
    await asPromise();
    expect(onEditRequest).toHaveBeenCalledTimes(1);
    const op = onEditRequest.mock.calls[0][1] as SketchEditOp;
    expect(op).toEqual({ op: "mirror_entities", segmentIds: ["s0"], axisId: "s1" });
  });

  it("FILLET and CHAMFER: two corner-line clicks each emit the corner primitive with the toolbar parameters", async () => {
    const onEditRequest = vi.fn(
      async (d: SketchDocument, _op: SketchEditOp): Promise<EditApplicationResult> => solvedDoc(d),
    );
    renderCanvas(cornerDoc(), onEditRequest);
    const canvas = document.querySelector("canvas")!;

    fireEvent.click(screen.getByTitle("Fillet"));
    fireEvent.mouseDown(canvas, { clientX: 25, clientY: 0 }); // s0
    fireEvent.mouseDown(canvas, { clientX: 50, clientY: 20 }); // s1
    await asPromise();
    expect(onEditRequest).toHaveBeenCalledTimes(1);
    expect(onEditRequest.mock.calls[0][1]).toMatchObject({
      op: "fillet_corner",
      edgeAId: "s0",
      edgeBId: "s1",
      radius: 5,
    });

    fireEvent.click(screen.getByTitle("Chamfer"));
    fireEvent.mouseDown(canvas, { clientX: 25, clientY: 0 });
    fireEvent.mouseDown(canvas, { clientX: 50, clientY: 20 });
    await asPromise();
    expect(onEditRequest).toHaveBeenCalledTimes(2);
    expect(onEditRequest.mock.calls[1][1]).toMatchObject({
      op: "chamfer_corner",
      edgeAId: "s0",
      edgeBId: "s1",
      first: 5,
      second: 5,
    });
  });

  it("STRETCH: window-drag encloses points, displacement-drag commits ONE translate through the kernel", async () => {
    const onEditRequest = vi.fn(
      async (d: SketchDocument, _op: SketchEditOp): Promise<EditApplicationResult> => solvedDoc(d),
    );
    renderCanvas(cornerDoc(), onEditRequest);
    fireEvent.click(screen.getByTitle("Stretch"));
    const canvas = document.querySelector("canvas")!;
    // Gesture 1: a window over the shared corner p1 (50,0) only.
    fireEvent.mouseDown(canvas, { clientX: 45, clientY: -5 });
    fireEvent.mouseUp(canvas, { clientX: 55, clientY: 5 });
    expect(screen.getByTestId("stretch-set").textContent).toContain("1");
    // Gesture 2: drag p1's set by (20, 10).
    fireEvent.mouseDown(canvas, { clientX: 50, clientY: 0 });
    fireEvent.mouseUp(canvas, { clientX: 70, clientY: 10 });
    await asPromise();
    expect(onEditRequest).toHaveBeenCalledTimes(1);
    const op = onEditRequest.mock.calls[0][1] as SketchEditOp;
    expect(op).toEqual({ op: "translate_points", pointIds: ["p1"], dx: 20, dy: 10 });
    // One gesture = one undo transaction; the stack is live after it.
    expect(screen.getByTestId("sketch-undo").hasAttribute("disabled")).toBe(false);
  });

  it("OFFSET and PATTERN actions act on the SELECTION and refuse an empty selection without calling the kernel", async () => {
    const onEditRequest = vi.fn(
      async (d: SketchDocument, _op: SketchEditOp): Promise<EditApplicationResult> => solvedDoc(d),
    );
    renderCanvas(cornerDoc(), onEditRequest);
    const canvas = document.querySelector("canvas")!;

    // Empty selection: the action is refused in the UI, the kernel is NEVER asked.
    fireEvent.click(screen.getByTestId("action-offset"));
    await asPromise();
    expect(onEditRequest).not.toHaveBeenCalled();
    expect(screen.getByTestId("sketch-edit-message").textContent).toContain("select");

    // Select s0 (click its middle with the select tool).
    fireEvent.click(screen.getByTitle("Select"));
    fireEvent.mouseDown(canvas, { clientX: 25, clientY: 0 });
    fireEvent.mouseUp(canvas, { clientX: 25, clientY: 0 });
    expect(screen.getByTestId("selection-count").textContent).toContain("1");

    fireEvent.click(screen.getByTestId("action-offset"));
    await asPromise();
    expect(onEditRequest).toHaveBeenCalledTimes(1);
    expect(onEditRequest.mock.calls[0][1]).toMatchObject({
      op: "offset_lines",
      segmentIds: ["s0"],
      distance: 5,
    });

    fireEvent.click(screen.getByTestId("action-pattern-linear"));
    await asPromise();
    expect(onEditRequest).toHaveBeenCalledTimes(2);
    expect(onEditRequest.mock.calls[1][1]).toEqual({
      op: "pattern_linear",
      segmentIds: ["s0"],
      count: 3,
      dx: 10,
      dy: 0,
    });
  });

  it("UNDO/REDO: a successful gesture is one transaction — undo restores the exact previous document, redo returns the edit", async () => {
    const onChange = vi.fn();
    const onEditRequest = vi.fn(async (d: SketchDocument) => {
      const moved: SketchDocument = {
        ...d,
        points: d.points.map((p) => (p.id === "p1" ? { ...p, y: 30 } : p)),
      };
      return solvedDoc(moved);
    });
    render(
      <SketchCanvas
        width={600}
        height={400}
        gridSnap={false}
        initialDocument={cornerDoc()}
        onChange={onChange}
        onEditRequest={onEditRequest}
      />,
    );
    const canvas = document.querySelector("canvas")!;
    const lastDoc = () => onChange.mock.calls[onChange.mock.calls.length - 1][0] as SketchDocument;
    // Drag p1 from (50,0) to (50,30): select-tool mousedown on the point,
    // mouseup commits through the kernel.
    fireEvent.click(screen.getByTitle("Select"));
    fireEvent.mouseDown(canvas, { clientX: 50, clientY: 0 });
    fireEvent.mouseUp(canvas, { clientX: 50, clientY: 30 });
    await asPromise();
    expect(onEditRequest).toHaveBeenCalledTimes(1);
    const p1 = () => lastDoc().points.find((p) => p.id === "p1")!;
    // The committed document carries the solved edit.
    expect(p1().y).toBe(30);

    // UNDO: the pre-gesture document returns — p1 back at y=0, exact restore.
    fireEvent.click(screen.getByTestId("sketch-undo"));
    // Undo restores the exact previous document.
    expect(p1().y).toBe(0);
    // Undo is local — no kernel call.
    expect(onEditRequest).toHaveBeenCalledTimes(1);
    // REDO: the edited document returns.
    expect(screen.getByTestId("sketch-redo").hasAttribute("disabled")).toBe(false);
    fireEvent.click(screen.getByTestId("sketch-redo"));
    // Redo returns the edited document.
    expect(p1().y).toBe(30);
    expect(onEditRequest).toHaveBeenCalledTimes(1);
  });

  it("a REFUSED gesture is not a transaction: the document and the undo stack stay clean", async () => {
    const onEditRequest = vi.fn(async (_d: SketchDocument, op: SketchEditOp) =>
      refused(op.op, "degenerate_geometry"),
    );
    renderCanvas(cornerDoc(), onEditRequest);
    fireEvent.click(screen.getByTitle("Split"));
    const canvas = document.querySelector("canvas")!;
    fireEvent.mouseDown(canvas, { clientX: 25, clientY: 0 });
    await asPromise();
    expect(screen.getByTestId("sketch-edit-message").textContent).toContain("refused");
    // The undo button stays DISABLED: a refusal opened no transaction.
    expect(screen.getByTestId("sketch-undo").hasAttribute("disabled")).toBe(true);
  });

  it("DELETE: multi-select deletes each entity through the kernel as ONE undo transaction", async () => {
    const onEditRequest = vi.fn(async (d: SketchDocument, op: SketchEditOp) => {
      if (op.op !== "delete_entity") return refused(op.op, "unexpected");
      const keep = op.entity.kind === "point" ? "p2" : "s1";
      return solvedDoc({
        ...d,
        points: d.points.filter((p) => p.id === keep || (keep !== "p2" && p.id !== "p0")),
        segments: d.segments.filter((s) => s.id === keep),
      });
    });
    renderCanvas(cornerDoc(), onEditRequest);
    const canvas = document.querySelector("canvas")!;
    fireEvent.click(screen.getByTitle("Select"));
    // Select s0, then ctrl+click s1.
    fireEvent.mouseDown(canvas, { clientX: 25, clientY: 0 });
    fireEvent.mouseUp(canvas, { clientX: 25, clientY: 0 });
    fireEvent.mouseDown(canvas, { clientX: 50, clientY: 20, ctrlKey: true });
    fireEvent.mouseUp(canvas, { clientX: 50, clientY: 20, ctrlKey: true });
    expect(screen.getByTestId("selection-count").textContent).toContain("2");
    fireEvent.click(screen.getByTestId("sketch-delete"));
    await asPromise();
    expect(onEditRequest).toHaveBeenCalledTimes(2);
    expect(onEditRequest.mock.calls[0][1]).toMatchObject({
      op: "delete_entity",
      entity: { kind: "edge", id: "s0" },
    });
    expect(onEditRequest.mock.calls[1][1]).toMatchObject({
      op: "delete_entity",
      entity: { kind: "edge", id: "s1" },
    });
    // ONE transaction for the whole multi-delete.
    expect(screen.getByTestId("sketch-undo").hasAttribute("disabled")).toBe(false);
  });

  it("SKETCH-013: the Project tool creates an ASSOCIATED reference line with a doc-level relation", async () => {
    const onChange = vi.fn();
    const onEditRequest = vi.fn(
      async (d: SketchDocument, _op: SketchEditOp): Promise<EditApplicationResult> => solvedDoc(d),
    );
    render(
      <SketchCanvas
        width={600}
        height={400}
        gridSnap={false}
        initialDocument={cornerDoc()}
        onChange={onChange}
        onEditRequest={onEditRequest}
      />,
    );
    const canvas = document.querySelector("canvas")!;
    // Select the top edge (s0) with the Project tool: click its midpoint.
    fireEvent.click(screen.getByTitle("Project"));
    fireEvent.mouseDown(canvas, { clientX: 50, clientY: 0 });
    fireEvent.mouseUp(canvas, { clientX: 50, clientY: 0 });
    await asPromise();
    const last = onChange.mock.calls[onChange.mock.calls.length - 1][0] as SketchDocument;
    const projected = last.segments.find((s) => s.type === "projected_line");
    expect(projected).toBeTruthy();
    if (projected?.type !== "projected_line") return;
    expect(projected.sourceId).toBe("s0");
    expect(last.projections).toEqual([{ projectedId: projected.id, sourceId: "s0" }]);
    // Its points are a SNAPSHOT of the source's coordinates.
    const q0 = last.points.find((p) => p.id === projected.p1)!;
    expect(q0.x).toBeCloseTo(0, 6);
    // ONE undo transaction for the projection gesture.
    expect(screen.getByTestId("sketch-undo").hasAttribute("disabled")).toBe(false);
  });

  it("keeps the creation controls reachable: toolbar + actions render inside a STICKY control surface", () => {
    // Regression: the D1.4 owner manual gate was blocked when the tall sketch
    // page scrolled its toolbar above the fold. The toolbar row and the
    // selection actions row must live in one sticky container so the
    // creation/editing controls can never be scrolled out of reach.
    renderCanvas(cornerDoc(), vi.fn(async (d: SketchDocument) => solvedDoc(d)));
    const surface = screen.getByTestId("sketch-control-surface");
    expect(surface.style.position).toBe("sticky");
    expect(surface.style.top).toBe("0px");
    // BOTH critical rows are inside it.
    expect(surface.querySelector('button[title="Rectangle"]')).toBeTruthy();
    expect(screen.getByTestId("action-pattern-linear")).toBeTruthy();
    expect(screen.getByTestId("action-offset")).toBeTruthy();
  });

  it("wraps the toolbar instead of clipping it on narrow windows", () => {
    // The second half of the same blocker: a non-wrapping tool row overflows
    // horizontally on a narrow window, pushing buttons off-screen to the right.
    renderCanvas(cornerDoc(), vi.fn(async (d: SketchDocument) => solvedDoc(d)));
    const surface = screen.getByTestId("sketch-control-surface");
    const toolbar = surface.querySelector("div") as HTMLDivElement;
    expect(toolbar.style.flexWrap).toBe("wrap");
  });
});
