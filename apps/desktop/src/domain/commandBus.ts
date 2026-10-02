// Command bus — the single dispatch layer behind the application menu, primary
// navigation, command palette, and keyboard shortcuts. A component subscribes
// for the command kinds it can honour (the workbench honours viewport and
// geometry commands, the shell honours UI and window commands).
//
// Truthful dispatch: the bus tracks how many handlers each kind has, so the
// menu can DISABLE a command that has no handler in the current context instead
// of dispatching it into the void. `dispatchCommand` returns whether the command
// was actually handled, so callers never silently no-op.
import { create } from "zustand";
import type { CommandAction } from "./productRegistry";

export type CommandEvent =
  // Viewport / geometry (honoured by the engineering workbench)
  | { kind: "viewport:reset-camera" }
  | { kind: "viewport:zoom-fit" }
  | { kind: "viewport:toggle-grid" }
  | { kind: "viewport:inspect-selection" }
  | { kind: "selection:select-all" }
  | { kind: "selection:clear" }
  | { kind: "edit:undo" }
  | { kind: "edit:redo" }
  | { kind: "edit:cut" }
  | { kind: "edit:copy" }
  | { kind: "edit:paste" }
  // Project lifecycle (honoured by the workbench + project screens)
  | { kind: "project:new" }
  | { kind: "project:open" }
  | { kind: "project:save" }
  | { kind: "project:save-as" }
  | { kind: "project:import-step" }
  | { kind: "project:export-step" }
  // Geometry operation pipeline
  | { kind: "geometry:plan" }
  | { kind: "geometry:approve" }
  | { kind: "geometry:discard" }
  | { kind: "geometry:execute" }
  // UI chrome (honoured by the application shell)
  | { kind: "ui:toggle-ai-sidebar" }
  | { kind: "ui:toggle-status-bar" }
  | { kind: "ui:toggle-notifications" }
  | { kind: "ui:toggle-command-palette" }
  // Native window control
  | { kind: "window:minimize" }
  | { kind: "window:maximize-toggle" }
  | { kind: "window:close" };

export type CommandListener = (event: CommandEvent) => void;

type CommandBusState = {
  listeners: CommandListener[];
  /** Active handler count per kind — reactive, so the menu can gate items. */
  handlerCounts: Partial<Record<CommandEvent["kind"], number>>;
  emit: (event: CommandEvent) => boolean;
  subscribe: (listener: CommandListener) => () => void;
};

export const useCommandBus = create<CommandBusState>((set, get) => ({
  listeners: [],
  handlerCounts: {},
  emit: (event) => {
    for (const listener of [...get().listeners]) {
      try {
        listener(event);
      } catch (error) {
        console.error(`command listener failed for ${event.kind}`, error);
      }
    }
    return (get().handlerCounts[event.kind] ?? 0) > 0;
  },
  subscribe: (listener) => {
    set((state) => ({ listeners: [...state.listeners, listener] }));
    return () => {
      set((state) => ({ listeners: state.listeners.filter((l) => l !== listener) }));
    };
  },
}));

/** Adjust the active-handler count for a kind (new object ref → reactive). */
function bumpHandlerCount(kind: CommandEvent["kind"], delta: number): void {
  useCommandBus.setState((state) => {
    const next = (state.handlerCounts[kind] ?? 0) + delta;
    const handlerCounts = { ...state.handlerCounts };
    if (next > 0) handlerCounts[kind] = next;
    else delete handlerCounts[kind];
    return { handlerCounts };
  });
}

/**
 * Imperative subscribe helper usable from useEffect. Registers a kind-filtered
 * handler AND tracks it so the menu knows this command is available now.
 */
export function onCommand(kind: CommandEvent["kind"], handler: () => void): () => void {
  bumpHandlerCount(kind, 1);
  const off = useCommandBus.getState().subscribe((event) => {
    if (event.kind === kind) handler();
  });
  return () => {
    off();
    bumpHandlerCount(kind, -1);
  };
}

/**
 * Emit a command from anywhere (menus, palette, shortcuts). Returns `true` if a
 * handler ran, `false` if the command had no handler in the current context —
 * callers can surface honest feedback rather than silently doing nothing.
 */
export function dispatchCommand(event: CommandEvent): boolean {
  return useCommandBus.getState().emit(event);
}

/** Whether a command currently has at least one mounted handler. */
export function isCommandActive(kind: CommandEvent["kind"]): boolean {
  return (useCommandBus.getState().handlerCounts[kind] ?? 0) > 0;
}

/**
 * Whether a keystroke mapped to this action should be taken by the shell
 * (preventDefault + run). Palette and navigation are always honoured; a
 * command-kind event is only taken when a handler is currently mounted —
 * otherwise the browser keeps its native behaviour (Ctrl+A text selection on
 * help pages, the platform clipboard for Ctrl+C/X/V) instead of a
 * preventDefault dispatch into the void.
 */
export function shouldInterceptAction(action: CommandAction): boolean {
  if (action.kind === "command") return isCommandActive(action.event.kind);
  return true;
}

/** Emit a command only when a feature is enabled (menu gating helper). */
export function dispatchEnabled(event: CommandEvent, enabled: boolean): void {
  if (enabled) dispatchCommand(event);
}
