import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { onCommand } from "../domain/commandBus";

/** Summary returned by the `undo_redo_summary` IPC command (kernel plan::undo). */
export interface UndoRedoSummary {
  undo_depth: number;
  redo_depth: number;
  max_depth: number;
  last_undo_description?: string | null;
  last_redo_description?: string | null;
}

/** Normalized shape used by the UI. Derived from the kernel's last-* fields. */
interface UndoRedoUiState {
  undo_depth: number;
  redo_depth: number;
  max_depth: number;
  last_undo_description: string | null;
  last_redo_description: string | null;
}

function normalizeSummary(raw: Partial<UndoRedoSummary> | undefined): UndoRedoUiState {
  return {
    undo_depth: raw?.undo_depth ?? 0,
    redo_depth: raw?.redo_depth ?? 0,
    max_depth: raw?.max_depth ?? 50,
    last_undo_description: raw?.last_undo_description ?? null,
    last_redo_description: raw?.last_redo_description ?? null,
  };
}

/**
 * Undo/Redo hook — bridges the kernel's two-stack system to the frontend.
 *
 * Subscribes to `edit:undo` and `edit:redo` command events, calls the Tauri
 * IPC commands, and tracks the current stack depth so UI can disable buttons
 * when the stack is empty.
 */
export function useUndoRedo() {
  const [summary, setSummary] = useState<UndoRedoUiState>(normalizeSummary(undefined));

  const refresh = useCallback(async () => {
    try {
      const raw = await invoke<UndoRedoSummary>("undo_redo_summary");
      // Normalize: the IPC payload is the contract boundary — never trust its
      // shape blindly. A malformed summary previously crashed the whole shell
      // here (undefined[0] during render, no error boundary).
      setSummary(normalizeSummary(raw));
    } catch {
      // Non-fatal: kernel may not be ready yet
    }
  }, []);

  // Poll summary on mount and after each undo/redo. D0: also re-sync whenever
  // any engineering mutation/save/open fires the shared state-changed event —
  // previously the buttons only re-polled after undo/redo, so they stayed
  // disabled even while the kernel stack held undoable frames.
  useEffect(() => {
    void refresh();
    const onChanged = (): void => {
      void refresh();
    };
    window.addEventListener("zylforge:undo-state-changed", onChanged);
    return () => window.removeEventListener("zylforge:undo-state-changed", onChanged);
  }, [refresh]);

  // Subscribe to edit:undo command
  useEffect(() => {
    const off = onCommand("edit:undo", () => {
      invoke("undo_operation")
        .then(() => {
          refresh();
          // Undo changes the engineering state — the dirty indicator follows.
          window.dispatchEvent(new Event("zylforge:undo-state-changed"));
        })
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
        .then(() => {
          refresh();
          window.dispatchEvent(new Event("zylforge:undo-state-changed"));
        })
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
    undoDescription: summary.last_undo_description,
    redoDescription: summary.last_redo_description,
    refresh,
  };
}
