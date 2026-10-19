// Learning Studio progress (Slice 5) — a local-first record that DISTINGUISHES
// opening a lesson, completing steps, passing engineering validation, and
// completing the lesson. Persisted to localStorage under the existing
// local-first education conventions; this is device-local progress, NOT
// server-side persistence, authorization, or cohort reporting (those remain
// with the institution layer).

import { create } from "zustand";

export type LessonProgress = {
  lessonId: string;
  /** The learner opened the lesson. */
  opened: boolean;
  /** Highest step index reached (0-based). */
  stepReached: number;
  /** At least one engineering validation passed on the current final step set. */
  validationPassed: boolean;
  /** All steps completed and every completion criterion satisfied. */
  completed: boolean;
  completedAt?: string;
  /** Kept small: the last validation explanation (pass or fail). */
  lastReason?: string;
};

type LessonProgressState = {
  hydrated: boolean;
  byLessonId: Record<string, LessonProgress>;
  hydrate: () => void;
  recordOpened: (lessonId: string) => void;
  recordStepReached: (lessonId: string, stepIndex: number) => void;
  recordValidation: (lessonId: string, passed: boolean, reason?: string) => void;
  recordCompleted: (lessonId: string) => void;
  reset: (lessonId: string) => void;
};

const STORAGE_KEY = "zylforge.learn.lessonProgress.v1";

function load(): Record<string, LessonProgress> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LessonProgress>) : {};
  } catch {
    return {};
  }
}

function persist(byLessonId: Record<string, LessonProgress>): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(byLessonId));
  } catch {
    // Local-first progress survives best-effort; quota/privacy failures must
    // not break the lesson.
  }
}

export const useLessonProgress = create<LessonProgressState>((set, get) => ({
  hydrated: false,
  byLessonId: {},
  hydrate: () => {
    if (get().hydrated) return;
    set({ hydrated: true, byLessonId: load() });
  },
  recordOpened: (lessonId) => {
    const byLessonId = { ...get().byLessonId };
    const existing = byLessonId[lessonId];
    byLessonId[lessonId] = existing ?? {
      lessonId,
      opened: true,
      stepReached: 0,
      validationPassed: false,
      completed: false,
    };
    byLessonId[lessonId].opened = true;
    persist(byLessonId);
    set({ byLessonId });
  },
  recordStepReached: (lessonId, stepIndex) => {
    const byLessonId = { ...get().byLessonId };
    const p = byLessonId[lessonId] ?? {
      lessonId,
      opened: true,
      stepReached: 0,
      validationPassed: false,
      completed: false,
    };
    byLessonId[lessonId] = { ...p, opened: true, stepReached: Math.max(p.stepReached, stepIndex) };
    persist(byLessonId);
    set({ byLessonId });
  },
  recordValidation: (lessonId, passed, reason) => {
    const byLessonId = { ...get().byLessonId };
    const p = byLessonId[lessonId] ?? {
      lessonId,
      opened: true,
      stepReached: 0,
      validationPassed: false,
      completed: false,
    };
    byLessonId[lessonId] = {
      ...p,
      opened: true,
      validationPassed: p.validationPassed || passed,
      lastReason: reason,
    };
    persist(byLessonId);
    set({ byLessonId });
  },
  recordCompleted: (lessonId) => {
    const byLessonId = { ...get().byLessonId };
    const p = byLessonId[lessonId] ?? {
      lessonId,
      opened: true,
      stepReached: 0,
      validationPassed: false,
      completed: false,
    };
    byLessonId[lessonId] = {
      ...p,
      opened: true,
      validationPassed: true,
      completed: true,
      completedAt: new Date().toISOString(),
    };
    persist(byLessonId);
    set({ byLessonId });
  },
  reset: (lessonId) => {
    const byLessonId = { ...get().byLessonId };
    delete byLessonId[lessonId];
    persist(byLessonId);
    set({ byLessonId });
  },
}));
