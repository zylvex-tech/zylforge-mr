export type ProjectLifecycleState =
  | "NO_PROJECT"
  | "PROJECT_LOADING"
  | "PROJECT_LOADED_CLEAN"
  | "PROJECT_DIRTY"
  | "SAVE_IN_PROGRESS"
  | "SAVE_AS_IN_PROGRESS"
  | "SAVE_CANCELLED"
  | "SAVE_FAILED"
  | "PROJECT_CLOSING"
  | "PROJECT_RECOVERING"
  | "PROJECT_RECOVERED";

export type ProjectLifecycleEvent =
  | { type: "load_started" }
  | { type: "load_succeeded" }
  | { type: "load_failed" }
  | { type: "mark_dirty" }
  | { type: "save_started" }
  | { type: "save_as_started" }
  | { type: "save_succeeded" }
  | { type: "save_cancelled" }
  | { type: "save_failed" }
  | { type: "close_started" }
  | { type: "close_completed" }
  | { type: "recovery_started" }
  | { type: "recovery_succeeded" };

const transitions: Record<ProjectLifecycleState, Partial<Record<ProjectLifecycleEvent["type"], ProjectLifecycleState>>> = {
  NO_PROJECT: { load_started: "PROJECT_LOADING", recovery_started: "PROJECT_RECOVERING" },
  PROJECT_LOADING: { load_succeeded: "PROJECT_LOADED_CLEAN", load_failed: "NO_PROJECT" },
  PROJECT_LOADED_CLEAN: { mark_dirty: "PROJECT_DIRTY", save_started: "SAVE_IN_PROGRESS", save_as_started: "SAVE_AS_IN_PROGRESS", close_started: "PROJECT_CLOSING", recovery_started: "PROJECT_RECOVERING" },
  PROJECT_DIRTY: { save_started: "SAVE_IN_PROGRESS", save_as_started: "SAVE_AS_IN_PROGRESS", close_started: "PROJECT_CLOSING", recovery_started: "PROJECT_RECOVERING" },
  SAVE_IN_PROGRESS: { save_succeeded: "PROJECT_LOADED_CLEAN", save_cancelled: "PROJECT_DIRTY", save_failed: "SAVE_FAILED" },
  SAVE_AS_IN_PROGRESS: { save_succeeded: "PROJECT_LOADED_CLEAN", save_cancelled: "PROJECT_DIRTY", save_failed: "SAVE_FAILED" },
  SAVE_CANCELLED: { save_started: "SAVE_IN_PROGRESS", save_as_started: "SAVE_AS_IN_PROGRESS", close_started: "PROJECT_CLOSING" },
  SAVE_FAILED: { save_started: "SAVE_IN_PROGRESS", save_as_started: "SAVE_AS_IN_PROGRESS", close_started: "PROJECT_CLOSING" },
  PROJECT_CLOSING: { close_completed: "NO_PROJECT" },
  PROJECT_RECOVERING: { recovery_succeeded: "PROJECT_RECOVERED", load_failed: "NO_PROJECT" },
  PROJECT_RECOVERED: { mark_dirty: "PROJECT_DIRTY", save_started: "SAVE_IN_PROGRESS", save_as_started: "SAVE_AS_IN_PROGRESS", close_started: "PROJECT_CLOSING" },
};

export function transitionProjectLifecycle(state: ProjectLifecycleState, event: ProjectLifecycleEvent): ProjectLifecycleState {
  return transitions[state][event.type] ?? state;
}

