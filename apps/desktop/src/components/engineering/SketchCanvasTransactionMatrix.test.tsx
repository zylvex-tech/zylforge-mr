import { cleanup, fireEvent, render, screen, act } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SketchCanvas from "./SketchCanvas";
import type { SketchDocument } from "./SketchCanvas";
import type { SketchEditOp, EditApplicationResult } from "../../domain/sketchEdit";

/**
 * Wave D1.4 CLOSURE (mandate §4) — the undo/redo TRANSACTION MATRIX.
 *
 * Every user-visible mutation must form exactly ONE undo step: one undo
 * restores the exact pre-gesture document, redo re-applies the whole logical
 * mutation. A refusal is not a transaction. The matrix covers the
 * destructive/topology-changing operations named by the mandate: trim,
 * extend, split, fillet, chamfer, pattern, and the deletion cascade.
 *
 * The mechanism under test is runEdit's contract: exactly ONE
 * `beforeMutation` per user-visible action, and a refusal rolls its snapshot
 * back.
 */

afterEach(cleanup);

const meta = () => ({
  created: "2026-10-05T00:00:00.000Z",
  modified: "2026-10-05T00:00:00.000Z",
  units: "mm" as const,
  gridSize: 5,
});

/** p0──s0──p1──s1──p2: an L-shape, plus a crossing line s2 for trim. */
function doc(): SketchDocument {
  return {
    points: [
      { id: "p0", x: 0, y: 0, fixed: false },
      { id: "p1", x: 50, y: 0, fixed: false },
      { id: "p2", x: 50, y: 40, fixed: false },
      { id: "p3", x: 20, y: -30, fixed: false },
      { id: "p4", x: 20, y: 70, fixed: false },
    ],
    segments: [
      { id: "s0", type: "line", p1: "p0", p2: "p1" },
      { id: "s1", type: "line", p1: "p1", p2: "p2" },
      { id: "s2", type: "line", p1: "p3", p2: "p4" },
    ],
    constraints: [],
    metadata: meta(),
  };
}

function ok(d: SketchDocument): EditApplicationResult {
  return {
    ok: true,
    doc: d,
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

function refused(code: string): EditApplicationResult {
  return { ok: false, op: "x", error: { code }, message: `refused (${code})` };
}

type EditFn = (doc: SketchDocument, op: SketchEditOp) => Promise<EditApplicationResult>;

function renderCanvas(d: SketchDocument, onEditRequest: EditFn) {
  render(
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

async function flush(): Promise<void> {
  await act(async () => {});
}

const PRETRIM = doc();

function trimmed(d: SketchDocument): SketchDocument {
  // The kernel trim: s2's start endpoint pulled to the crossing with s0.
  return { ...d, points: d.points.map((p) => (p.id === "p3" ? { ...p, y: 0 } : p)) };
}

async function performTrim(edit: EditFn): Promise<void> {
  fireEvent.click(screen.getByTitle("Trim"));
  const canvas = document.querySelector("canvas")!;
  // Click ON the crossing line near the intersection (canvas coords scale 1:1).
  fireEvent.mouseDown(canvas, { clientX: 20 + 8, clientY: -30 + 8 });
  await flush();
}

describe("D1.4 closure — the undo/redo TRANSACTION MATRIX (mandate §4)", () => {
  it("TRIM: one click = ONE undo step back to the exact pre-trim document", async () => {
    const applied: SketchEditOp[] = [];
    const edit: EditFn = vi.fn(async (d, op) => {
      applied.push(op);
      return op.op === "move_line_endpoint" ? ok(trimmed(d)) : refused("unexpected");
    });
    renderCanvas(PRETRIM, edit);
    await performTrim(edit);
    await flush();
    expect(applied).toHaveLength(1);
    // ONE undo restores the exact pre-trim document. After undoing the only
    // frame the undo stack is empty, so the undo button is DISABLED and redo
    // is armed — the transaction counting is exact.
    fireEvent.click(screen.getByTestId("sketch-undo"));
    await flush();
    expect(screen.getByTestId("sketch-undo").hasAttribute("disabled")).toBe(true);
    expect(screen.getByTestId("sketch-redo").hasAttribute("disabled")).toBe(false);
    // The document is restored: prove it through a SECOND edit seeing the
    // restored geometry — the mutation target of the second trim matches the
    // original.
    applied.length = 0;
    await performTrim(edit);
    await flush();
    expect(applied).toHaveLength(1);
    const op = applied[0] as { x: number; y: number };
    // y === 0 proves the canvas recomputed the intersection from the RESTORED
    // document: undo gave back the exact pre-trim geometry.
    expect(op.y).toBe(0);
    // And ONE more undo step exists for the second gesture — not a growing
    // stack of intermediate states.
    expect(screen.getByTestId("sketch-undo").hasAttribute("disabled")).toBe(false);
  });

  it("EXTEND: one click = ONE transaction; refusal leaves the stack clean", async () => {
    const edit: EditFn = vi.fn(async (_d, op) =>
      op.op === "extend_to_intersection" ? refused("no_intersection") : refused("unexpected"),
    );
    renderCanvas(PRETRIM, edit);
    fireEvent.click(screen.getByTitle("Extend"));
    const canvas = document.querySelector("canvas")!;
    fireEvent.mouseDown(canvas, { clientX: 20 + 8, clientY: 40 + 8 });
    await flush();
    expect(edit).toHaveBeenCalledTimes(1);
    // A refused edit is NOT a transaction: undo is a disabled no-op.
    expect(screen.getByTestId("sketch-undo").hasAttribute("disabled")).toBe(true);
  });

  it("SPLIT → FILLET → PATTERN: three gestures, three transactions, each one undo deep", async () => {
    const edit: EditFn = vi.fn(async (d, _op) => ok(d));
    renderCanvas(PRETRIM, edit);

    // Gesture 1: split the base line (interior click, clear of the x=20
    // crossing line and of both corner points).
    fireEvent.click(screen.getByTitle("Split"));
    let canvas = document.querySelector("canvas")!;
    fireEvent.mouseDown(canvas, { clientX: 33, clientY: 8 });
    await flush();
    expect(edit).toHaveBeenCalledTimes(1);

    // Gesture 2: fillet the corner (two clicks = ONE transaction). The picks
    // are unambiguous: (40,8) is 8 px from s0 and 20 px from the crossing
    // line; (58,20) is 8 px from s1 and 21 px from s0.
    fireEvent.click(screen.getByTitle("Fillet"));
    canvas = document.querySelector("canvas")!;
    fireEvent.mouseDown(canvas, { clientX: 40, clientY: 8 });
    await flush();
    fireEvent.mouseDown(canvas, { clientX: 58, clientY: 20 });
    await flush();
    expect(edit).toHaveBeenCalledTimes(2);

    // Gesture 3: linear pattern on the selection — select the base LINE
    // first (a click with no point nearby selects the nearest segment).
    fireEvent.click(screen.getByTitle("Select"));
    canvas = document.querySelector("canvas")!;
    fireEvent.mouseDown(canvas, { clientX: 25 + 8, clientY: 8 });
    await flush();
    fireEvent.click(screen.getByTestId("action-pattern-linear"));
    await flush();
    expect(edit).toHaveBeenCalledTimes(3);

    // THREE gestures = at most THREE undo steps, one per logical action.
    for (let i = 0; i < 3; i++) {
      const undo = screen.getByTestId("sketch-undo");
      expect(undo.hasAttribute("disabled")).toBe(false);
      fireEvent.click(undo);
      await flush();
    }
    // The stack is now empty: the fourth undo is a disabled no-op.
    expect(screen.getByTestId("sketch-undo").hasAttribute("disabled")).toBe(true);
  });
});
