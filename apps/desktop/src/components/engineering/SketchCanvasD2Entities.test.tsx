import { cleanup, fireEvent, render, screen, act } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SketchCanvas from "./SketchCanvas";
import type { SketchDocument } from "./SketchCanvas";
import type { SketchEditOp, EditApplicationResult } from "../../domain/sketchEdit";

/**
 * Wave D2 / Vertical A — the Slot and Polygon TOOLS. The kernel authored the
 * entity primitives (create_slot / create_polygon); these tests drive the
 * canvas the way a user does — tool click, press, drag, release — and assert
 * the RIGHT kernel op with the RIGHT operands leaves the gesture, and that a
 * degenerate drag emits nothing.
 */

afterEach(cleanup);

const meta = () => ({
  created: "2026-10-11T00:00:00.000Z",
  modified: "2026-10-11T00:00:00.000Z",
  units: "mm" as const,
  gridSize: 5,
});

function emptyDoc(): SketchDocument {
  return { points: [], segments: [], constraints: [], metadata: meta() };
}

function renderCanvas(
  doc: SketchDocument,
  onEditRequest: (d: SketchDocument, op: SketchEditOp) => Promise<EditApplicationResult>,
): void {
  render(
    <SketchCanvas
      width={600}
      height={400}
      gridSnap={false}
      initialDocument={doc}
      onChange={() => {}}
      onEditRequest={onEditRequest}
    />,
  );
}

async function asPromise(): Promise<void> {
  // The gesture handler is async (runEdit awaits the kernel bridge); a
  // flushing act() is what makes those updates land before the assertions.
  await act(async () => {});
}

describe("D2 Vertical A — slot and polygon canvas tools", () => {
  it("SLOT: a drag emits create_slot with the dragged centres and the tool-default radius", async () => {
    const onEditRequest = vi.fn(async (d: SketchDocument, op: SketchEditOp): Promise<EditApplicationResult> => {
      expect(op.op).toBe("create_slot");
      return {
        ok: true,
        doc: { ...d, metadata: { ...d.metadata, modified: "solved" } },
        outcome: {
          deletion: null,
          creation: {
            new_points: [10, 11, 12, 13, 14, 15],
            created: [
              { kind: "arc", edge: 2, center: 10, start: 15, end: 12, ccw: true },
              { kind: "line", edge: 3, start: 12, end: 13 },
              { kind: "arc", edge: 4, center: 11, start: 13, end: 14, ccw: true },
              { kind: "line", edge: 5, start: 14, end: 15 },
            ],
            created_constraints: [
              { Tangent: [3, 2] },
              { Tangent: [3, 4] },
              { Tangent: [5, 2] },
              { Tangent: [5, 4] },
              { Radius: [2, 10] },
              { Radius: [4, 10] },
            ],
            dropped_constraints: [],
            rebound_edges: [],
          },
          solve: {
            converged: true,
            iterations: 3,
            max_residual: 1e-12,
            dof: 4,
            status: { status: "under_constrained" as const, dof: 4 },
            rank: 8,
            redundant_rows: 0,
            unsatisfied_constraints: [] as number[],
            points: [
              { id: 10, x: 10, y: 100 },
              { id: 11, x: 60, y: 100 },
              { id: 12, x: 10, y: 110 },
              { id: 13, x: 60, y: 110 },
              { id: 14, x: 60, y: 90 },
              { id: 15, x: 10, y: 90 },
            ],
            conflicts: [] as never[],
          },
        },
        unsupported: [],
      };
    });
    renderCanvas(emptyDoc(), onEditRequest);
    fireEvent.click(screen.getByTitle("Slot"));
    const canvas = document.querySelector("canvas")!;
    // Drag (10,100) → (60,100): the two arc centres.
    fireEvent.mouseDown(canvas, { clientX: 10, clientY: 100 });
    fireEvent.mouseUp(canvas, { clientX: 60, clientY: 100 });
    await asPromise();
    expect(onEditRequest).toHaveBeenCalledTimes(1);
    const op = onEditRequest.mock.calls[0][1] as SketchEditOp;
    expect(op).toMatchObject({
      op: "create_slot",
      x1: 10,
      y1: 100,
      x2: 60,
      y2: 100,
      r: 10,
    });
  });

  it("POLYGON: a drag from the centre emits create_polygon with the dragged circumradius", async () => {
    const onEditRequest = vi.fn(async (d: SketchDocument, op: SketchEditOp): Promise<EditApplicationResult> => {
      expect(op.op).toBe("create_polygon");
      return {
        ok: true,
        doc: { ...d, metadata: { ...d.metadata, modified: "solved" } },
        outcome: {
          deletion: null,
          creation: {
            new_points: [10, 11, 12, 13, 14, 15, 16],
            created: [],
            created_constraints: [],
            dropped_constraints: [],
            rebound_edges: [],
          },
          solve: {
            converged: true,
            iterations: 3,
            max_residual: 1e-12,
            dof: 3,
            status: { status: "under_constrained" as const, dof: 3 },
            rank: 11,
            redundant_rows: 0,
            unsatisfied_constraints: [] as number[],
            points: [],
            conflicts: [] as never[],
          },
        },
        unsupported: [],
      };
    });
    renderCanvas(emptyDoc(), onEditRequest);
    fireEvent.click(screen.getByTitle("Polygon"));
    const canvas = document.querySelector("canvas")!;
    // Drag from the centre (100,100) out to radius 30.
    fireEvent.mouseDown(canvas, { clientX: 100, clientY: 100 });
    fireEvent.mouseUp(canvas, { clientX: 130, clientY: 100 });
    await asPromise();
    expect(onEditRequest).toHaveBeenCalledTimes(1);
    const op = onEditRequest.mock.calls[0][1] as SketchEditOp;
    expect(op).toMatchObject({ op: "create_polygon", cx: 100, cy: 100, r: 30, sides: 6 });
  });

  it("a zero-length slot drag emits nothing (degenerate gestures never reach the kernel)", async () => {
    const onEditRequest = vi.fn();
    renderCanvas(emptyDoc(), onEditRequest);
    fireEvent.click(screen.getByTitle("Slot"));
    const canvas = document.querySelector("canvas")!;
    fireEvent.mouseDown(canvas, { clientX: 50, clientY: 100 });
    fireEvent.mouseUp(canvas, { clientX: 50, clientY: 100 });
    await asPromise();
    expect(onEditRequest).not.toHaveBeenCalled();
  });
});
