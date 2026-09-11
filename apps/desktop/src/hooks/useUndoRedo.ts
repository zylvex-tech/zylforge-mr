import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { onCommand } from "../domain/commandBus";

/** Summary returned by the `undo_redo_summary` IPC command. */
export interface UndoRedoSummary {
  undo_depth: number;
  redo_depth: number;
  max_depth: number;
  undo_descriptions: string[];
  redo_descriptions: string[];
}

/**
 * Undo/Redo hook — bridges the kernel's two-stack system to the frontend.
 *
 * Subscribes to `edit:undo` and `edit:redo` command events, calls the Tauri
 * IPC commands, and tracks the current stack depth so UI can disable buttons
 * when the stack is empty.
 */
export function useUndoRedo() {
  const [summary, setSummary] = useState<UndoRedoSummary>({
    undo_depth: 0,
    redo_depth: 0,
    max_depth: 50,
    undo_descriptions: [],
    redo_descriptions: [],
  });

  const refresh = useCallback(async () => {
    try {
      const raw = await invoke<UndoRedoSummary>("undo_redo_summary");
      setSummary(raw);
    } catch {
      // Non-fatal: kernel may not be ready yet
    }
  }, []);

  // Poll summary on mount and after each undo/redo
  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Subscribe to edit:undo command
  useEffect(() => {
    const off = onCommand("edit:undo", () => {
      invoke("undo_operation")
        .then(() => refresh())
        .catch((err: unknown) => {
          console.warn("undo failed:", err);
        });
    });
    return off;
  }, [refresh]);

  // Subscribe to edit:redo command
  useEffect(() => {
    const off = onCommand("edit:redo", () => {
      invoke("redo_operation")
        .then(() => refresh())
        .catch((err: unknown) => {
          console.warn("redo failed:", err);
        });
    });
    return off;
  }, [refresh]);

  return {
    canUndo: summary.undo_depth > 0,
    canRedo: summary.redo_depth > 0,
    undoDepth: summary.undo_depth,
    redoDepth: summary.redo_depth,
    undoDescription: summary.undo_descriptions[0] ?? null,
    redoDescription: summary.redo_descriptions[0] ?? null,
    refresh,
  };
}
