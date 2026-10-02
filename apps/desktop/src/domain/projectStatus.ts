// D0 project/document session status — the single frontend source of truth
// for the shell's project title and dirty indicator.
//
// The BACKEND owns the dirty verdict: `get_session_project_status` compares
// the CURRENT model fingerprint against the SAVED one, so undoing back to the
// saved engineering state clears the dirty flag (it is not "an edit
// happened"). This store only surfaces that verdict plus the display name.

import { create } from "zustand";
import { invokeCommand, isTauriRuntime } from "./ai/runtime";

export interface ProjectStatus {
  projectId: string | null;
  /** Display name; the BACKEND does not own it — the active project surface
   * (workbench) reports it here via setProjectName. */
  projectName: string | null;
  hasModel: boolean;
  featureCount: number;
  savedFingerprint: string | null;
  currentFingerprint: string | null;
  dirty: boolean;
}

interface ProjectStatusState extends ProjectStatus {
  refresh: () => Promise<void>;
  setProjectName: (name: string | null) => void;
}

export const PROJECT_STATUS_DEFAULT: ProjectStatus = {
  projectId: null,
  projectName: null,
  hasModel: false,
  featureCount: 0,
  savedFingerprint: null,
  currentFingerprint: null,
  dirty: false,
};

function parseStatus(raw: unknown): ProjectStatus {
  const record = (raw ?? {}) as Record<string, unknown>;
  return {
    projectId: typeof record.project_id === "string" ? record.project_id : null,
    projectName: null, // name comes from the workbench, not the backend
    hasModel: record.has_model === true,
    featureCount: typeof record.feature_count === "number" ? record.feature_count : 0,
    savedFingerprint: typeof record.saved_fingerprint === "string" ? record.saved_fingerprint : null,
    currentFingerprint:
      typeof record.current_fingerprint === "string" ? record.current_fingerprint : null,
    dirty: record.dirty === true,
  };
}

/** Window event fired after any engineering mutation/save/open so every
 * subscriber (undo buttons, dirty chip) re-syncs from the kernel. */
export const UNDO_STATE_CHANGED_EVENT = "zylforge:undo-state-changed";

export function notifyEngineeringStateChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(UNDO_STATE_CHANGED_EVENT));
  }
}

export const useProjectStatusStore = create<ProjectStatusState>((set) => ({
  ...PROJECT_STATUS_DEFAULT,
  refresh: async () => {
    if (!isTauriRuntime()) return;
    try {
      const raw = await invokeCommand<string>("get_session_project_status");
      const parsed = parseStatus(typeof raw === "string" ? JSON.parse(raw) : raw);
      set((current) => ({ ...parsed, projectName: current.projectName }));
    } catch {
      // Non-fatal: preview mode or kernel not ready — keep last known state.
    }
  },
  setProjectName: (name) => set({ projectName: name }),
}));
