import { describe, expect, it } from "vitest";
import { SketchUndoStack } from "./sketchUndo";

/**
 * Wave D1.4: the sketch undo two-stack. The D0 invariants (plan/undo.rs
 * INV-1..13) applied to the SketchDocument, as a SEPARATE stack (frozen plan
 * R4). Snapshots are of the document only — no diagnostics, ever.
 */

type Doc = { id: string; label: string; points: { x: number }[] };

function doc(id: string, x: number): Doc {
  return { id, label: `doc-${id}`, points: [{ x }] };
}

describe("D1.4 — sketch undo two-stack (D0 pattern, separate stack per R4)", () => {
  it("restores the exact pre-transaction document on undo (INV-7)", () => {
    const stack = new SketchUndoStack<Doc>();
    const before = doc("a", 1);
    stack.beforeMutation(before, "move point");
    const edited = doc("a", 99);
    const r = stack.undo(edited);
    expect(r).not.toBeNull();
    expect(r!.doc).toEqual(before);
    expect(r!.doc).toBe(before); // the SNAPSHOT object is restored, not a copy of the edit
    expect(r!.description).toBe("move point");
  });

  it("empty-stack undo/redo are typed no-ops, never exceptions (INV-3/4)", () => {
    const stack = new SketchUndoStack<Doc>();
    expect(stack.undo(doc("a", 1))).toBeNull();
    expect(stack.redo(doc("a", 1))).toBeNull();
    expect(stack.status()).toEqual({
      canUndo: false,
      canRedo: false,
      undoDepth: 0,
      redoDepth: 0,
    });
  });

  it("redo reapplies an undone transaction (INV-6)", () => {
    const stack = new SketchUndoStack<Doc>();
    const before = doc("a", 1);
    const edited = doc("a", 99);
    stack.beforeMutation(before, "move point");
    stack.undo(edited);
    const r = stack.redo(edited);
    expect(r!.doc).toEqual(edited);
    expect(stack.status().canRedo).toBe(false);
    expect(stack.status().canUndo).toBe(true);
  });

  it("a NEW transaction after undo clears the redo branch (INV-2 / matrix AB)", () => {
    const stack = new SketchUndoStack<Doc>();
    stack.beforeMutation(doc("a", 1), "first");
    const edited = doc("a", 2);
    stack.undo(edited);
    expect(stack.status().canRedo).toBe(true);
    // Branch edit: snapshot from the post-undo state.
    stack.beforeMutation(edited, "branch edit");
    expect(stack.status().canRedo).toBe(false); // the redo branch is gone
  });

  it("one drag gesture is ONE undo step, not one per pointer-move (plan §7)", () => {
    const stack = new SketchUndoStack<Doc>();
    const start = doc("a", 0);
    // The gesture: exactly ONE beforeMutation, however many intermediate
    // states the pointer produced.
    stack.beforeMutation(start, "move point");
    const afterMove1 = doc("a", 5);
    const afterMove2 = doc("a", 12);
    const final = doc("a", 20);
    // The single undo step restores the gesture-START document.
    const r = stack.undo(final);
    expect(r!.doc).toEqual(start);
    // Redo hands back the DISPLACED state — the doc as it was when undo ran
    // (the final committed geometry), not the intermediate previews.
    const r2 = stack.redo(final);
    expect(r2!.doc).toEqual(final);
    void afterMove1;
    void afterMove2;
  });

  it("is bounded and drops the OLDEST frame (INV-1)", () => {
    const stack = new SketchUndoStack<Doc>(3);
    for (let i = 0; i < 5; i++) {
      stack.beforeMutation(doc("a", i), `edit ${i}`);
    }
    expect(stack.status().undoDepth).toBe(3);
    // The stack holds snapshots a2, a3, a4 (a0/a1 were dropped). Undo pops
    // the MOST RECENT snapshot, a4.
    const r = stack.undo(doc("a", 5));
    expect(r!.doc).toEqual(doc("a", 4));
    // And redo hands back the current state that was displaced.
    const r2 = stack.redo(doc("a", 5));
    expect(r2!.doc).toEqual(doc("a", 5));
  });

  it("repeated undo/redo cycles are deterministic (matrix Z)", () => {
    const build = () => {
      const stack = new SketchUndoStack<Doc>();
      stack.beforeMutation(doc("a", 1), "one");
      stack.beforeMutation(doc("a", 2), "two");
      const u1 = stack.undo(doc("a", 3));
      const u2 = stack.undo(doc("a", 4));
      const r1 = stack.redo(doc("a", 5));
      return { u1: u1!.doc, u2: u2!.doc, r1: r1!.doc, status: stack.status() };
    };
    expect(build()).toEqual(build());
  });

  it("never captures diagnostics: the frame carries the document alone", () => {
    const stack = new SketchUndoStack<Doc>();
    const d = doc("a", 1);
    stack.beforeMutation(d, "edit");
    const frame = stack.undo(doc("a", 2))!;
    // The restored value has no diagnostic fields because the document type
    // has none — undo cannot resurrect stale D1.3 evidence by construction.
    expect(Object.keys(frame.doc).sort()).toEqual(["id", "label", "points"]);
  });
});
