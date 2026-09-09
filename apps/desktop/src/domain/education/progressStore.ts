// Education progress store — the learner's real, persisted advancement.
//
// Progress of record (completed modules, passed kernel-backed tasks, earned
// competency badges) is persisted natively via the `education_store_*` Tauri
// commands, so it survives reloads and is never only browser state. In a
// browser preview (no kernel) the store still works in-memory but persists
// nothing — the honest fallback, never a fake "saved" claim.
//
// The reducer logic here is PURE and unit-tested; the zustand store is a thin
// shell that applies it and mirrors the result to disk. Badges are only ever
// derived from genuine, recorded achievement — never granted for free.

import { create } from "zustand";
import { invokeCommand, isTauriRuntime } from "../ai/runtime";

export const EDUCATION_STORE_SCHEMA = 1;

export type EducationProgress = {
  completedModuleIds: string[];
  passedTaskIds: string[];
  badges: string[];
};

export const EMPTY_PROGRESS: EducationProgress = {
  completedModuleIds: [],
  passedTaskIds: [],
  badges: [],
};

/** Stable id for a per-step kernel task: `${moduleId}:${stepId}`. */
export function kernelTaskId(moduleId: string, stepId: string): string {
  return `${moduleId}:${stepId}`;
}

// Which competency badge a completed module confers. A module not listed here
// simply grants no badge — the map is the single source of truth.
const MODULE_BADGES: Record<string, string> = {
  "cad-sketching-primitives": "cad-modeler",
  "step-import-inspection": "geometry-inspector",
  "dimensioning-gdt": "gdt-reader",
  "materials-selection": "materials-selector",
  "machining-feeds-speeds": "machinist",
  "intro-fea-static-stress": "fea-foundations",
  "boolean-operations": "boolean-specialist",
  "export-collaboration": "export-specialist",
  "ai-assisted-engineering": "ai-engineer",
};

export const BADGE_LABELS: Record<string, string> = {
  "cad-modeler": "CAD Modeler",
  "geometry-inspector": "Geometry Inspector",
  "gdt-reader": "GD&T Reader",
  "materials-selector": "Materials Selector",
  machinist: "Machinist",
  "fea-foundations": "FEA Foundations",
  "kernel-operator": "Kernel Operator",
  "boolean-specialist": "Boolean Specialist",
  "export-specialist": "Export Specialist",
  "ai-engineer": "AI Engineer",
};

/**
 * Derive earned badges from recorded achievement. Completed modules confer
 * their mapped badge; driving the real kernel at least once (any passed
 * hands-on task) confers the `kernel-operator` badge. Pure and deterministic.
 */
export function deriveBadges(completedModuleIds: string[], passedTaskIds: string[]): string[] {
  const badges = new Set<string>();
  for (const id of completedModuleIds) {
    const badge = MODULE_BADGES[id];
    if (badge) badges.add(badge);
  }
  if (passedTaskIds.length > 0) badges.add("kernel-operator");
  return [...badges].sort();
}

function withDerivedBadges(completedModuleIds: string[], passedTaskIds: string[]): EducationProgress {
  return {
    completedModuleIds,
    passedTaskIds,
    badges: deriveBadges(completedModuleIds, passedTaskIds),
  };
}

/** Record a passed kernel task (idempotent); re-derives badges. */
export function applyTaskPassed(state: EducationProgress, taskId: string): EducationProgress {
  if (state.passedTaskIds.includes(taskId)) return state;
  return withDerivedBadges(state.completedModuleIds, [...state.passedTaskIds, taskId].sort());
}

/** Record a completed module (idempotent); re-derives badges. */
export function applyModuleCompleted(state: EducationProgress, moduleId: string): EducationProgress {
  if (state.completedModuleIds.includes(moduleId)) return state;
  return withDerivedBadges([...state.completedModuleIds, moduleId].sort(), state.passedTaskIds);
}

/** Count how many of `allModuleIds` are completed (order-independent). */
export function summarizeCompletion(
  allModuleIds: readonly string[],
  completedModuleIds: readonly string[],
): { completed: number; total: number } {
  const done = new Set(completedModuleIds);
  return {
    completed: allModuleIds.filter((id) => done.has(id)).length,
    total: allModuleIds.length,
  };
}

/**
 * Defensive parse of the persisted document (matches the Rust validator shape:
 * `completed_module_ids` / `passed_task_ids` arrays). Corrupt/unknown input
 * yields empty progress rather than throwing.
 */
export function parseEducationProgress(json: string): EducationProgress {
  try {
    const parsed = JSON.parse(json) as Record<string, unknown>;
    const asStrings = (value: unknown): string[] =>
      Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
    const completed = asStrings(parsed.completed_module_ids);
    const passed = asStrings(parsed.passed_task_ids);
    return withDerivedBadges(completed, passed);
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

/** Serialize to the native store's wire shape (schema-versioned). */
export function serializeEducationProgress(progress: EducationProgress): string {
  return JSON.stringify({
    schema_version: EDUCATION_STORE_SCHEMA,
    completed_module_ids: progress.completedModuleIds,
    passed_task_ids: progress.passedTaskIds,
    badges: progress.badges,
    updated_at: new Date().toISOString(),
  });
}

type EducationStore = EducationProgress & {
  hydrated: boolean;
  /** Load persisted progress from the native store (no-op in preview). */
  hydrate: () => Promise<void>;
  markTaskPassed: (moduleId: string, stepId: string) => void;
  markModuleCompleted: (moduleId: string) => void;
  hasPassedTask: (moduleId: string, stepId: string) => boolean;
  isModuleCompleted: (moduleId: string) => boolean;
};

/** Mirror progress to the native store; ignore failures (preview or IO). */
function persist(progress: EducationProgress): void {
  if (!isTauriRuntime()) return;
  void invokeCommand("education_store_save", { state: serializeEducationProgress(progress) }).catch(
    () => {
      /* persistence is best-effort; a failed save must never break the lesson */
    },
  );
}

export const useEducationProgress = create<EducationStore>((set, get) => ({
  ...EMPTY_PROGRESS,
  hydrated: false,

  hydrate: async () => {
    if (!isTauriRuntime()) {
      set({ hydrated: true });
      return;
    }
    try {
      const raw = await invokeCommand<string>("education_store_load");
      const progress = parseEducationProgress(raw);
      set({ ...progress, hydrated: true });
    } catch {
      set({ hydrated: true });
    }
  },

  markTaskPassed: (moduleId, stepId) => {
    const next = applyTaskPassed(get(), kernelTaskId(moduleId, stepId));
    if (next === get()) return;
    set(next);
    persist(next);
  },

  markModuleCompleted: (moduleId) => {
    const next = applyModuleCompleted(get(), moduleId);
    if (next === get()) return;
    set(next);
    persist(next);
  },

  hasPassedTask: (moduleId, stepId) => get().passedTaskIds.includes(kernelTaskId(moduleId, stepId)),
  isModuleCompleted: (moduleId) => get().completedModuleIds.includes(moduleId),
}));
