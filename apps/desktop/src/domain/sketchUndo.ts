/**
 * Wave D1.4: sketch-scoped undo/redo — the D0 two-stack pattern applied to
 * THE SketchDocument.
 *
 * Architecture, per the D1.4 plan §7 and the frozen plan's R4:
 *
 * - Two bounded stacks of snapshots of the document, exactly the
 *   `plan/undo.rs` invariants (INV-1 bounded, INV-2 new edit clears redo,
 *   INV-3/4 empty-stack no-ops, INV-7 byte-exact restore, INV-13
 *   session-scoped and volatile).
 * - R4: this is a SEPARATE stack from D0's geometry undo stack. The D0 stack
 *   snapshots the feature tree (`GeometryDocument`+`Model`) in the kernel;
 *   this one snapshots the sketch document in the domain. Neither reads or
 *   writes the other, so neither can corrupt the other.
 * - Snapshots are of the document ONLY. Kernel diagnostics (D1.3 evidence)
 *   are never captured: after undo/redo the restored document is a NEW
 *   object, so the owner's diagnostics-invalidation mechanism clears stale
 *   evidence automatically and the next solve recomputes it.
 * - Transaction boundaries are the CALLER's responsibility and are one
 *   user-visible transaction each: a complete drag gesture, one delete, one
 *   constraint application, one creation gesture, one tool edit. A drag
 *   emitting 100 pointer-move events must call `beforeMutation` exactly once
 *   (at gesture start), or it becomes 100 undo steps.
 */

export type SketchUndoStatus = {
  canUndo: boolean;
  canRedo: boolean;
  undoDepth: number;
  redoDepth: number;
};

/** One snapshot frame: the document as it was BEFORE a transaction. */
export type SketchUndoFrame<S> = {
  frameId: number;
  description: string;
  snapshot: S;
};

export class SketchUndoStack<S> {
  private undoFrames: SketchUndoFrame<S>[] = [];
  private redoFrames: SketchUndoFrame<S>[] = [];
  private nextFrameId = 1;
  private readonly maxDepth: number;

  constructor(maxDepth = 50) {
    if (maxDepth < 1) throw new Error("undo depth must be at least 1");
    this.maxDepth = maxDepth;
  }

  /**
   * Snapshot `current` BEFORE applying a transaction. INV-2: any new
   * transaction clears the redo branch.
   */
  beforeMutation(current: S, description: string): void {
    this.undoFrames.push({
      frameId: this.nextFrameId++,
      description,
      snapshot: current,
    });
    if (this.undoFrames.length > this.maxDepth) this.undoFrames.shift();
    this.redoFrames = [];
  }

  /**
   * Undo: push the CURRENT state onto redo and restore the most recent
   * snapshot. INV-3: empty stack is a typed no-op, never an exception.
   * INV-11: atomic — the stacks only change when a frame is returned.
   */
  undo(current: S): { doc: S; description: string } | null {
    const frame = this.undoFrames.pop();
    if (!frame) return null;
    this.redoFrames.push({
      frameId: this.nextFrameId++,
      description: frame.description,
      snapshot: current,
    });
    return { doc: frame.snapshot, description: frame.description };
  }

  /**
   * Redo: push the CURRENT state onto undo and restore the most recent
   * undone state. INV-4: empty stack is a typed no-op.
   */
  redo(current: S): { doc: S; description: string } | null {
    const frame = this.redoFrames.pop();
    if (!frame) return null;
    this.undoFrames.push({
      frameId: this.nextFrameId++,
      description: frame.description,
      snapshot: current,
    });
    return { doc: frame.snapshot, description: frame.description };
  }

  status(): SketchUndoStatus {
    return {
      canUndo: this.undoFrames.length > 0,
      canRedo: this.redoFrames.length > 0,
      undoDepth: this.undoFrames.length,
      redoDepth: this.redoFrames.length,
    };
  }
}
