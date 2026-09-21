// ZylForge Learn — learner progress persistence.
//
// Local-first progress that survives reloads via native Tauri commands.
// The reducer logic is PURE and unit-tested; the zustand store is a thin
// shell that applies it and mirrors the result to disk.
//
// Progress is never fabricated. Empty state is the honest default.

import { create } from "zustand";
import { invokeCommand, isTauriRuntime } from "../ai/runtime";
import type {
  AssessmentProgress,
  ISOTimestamp,
  LearnEntityId,
  LearnerProgress,
} from "./learnModel";

export const LEARN_STORE_SCHEMA = 1;

const now = (): ISOTimestamp => new Date().toISOString();

// ---------------------------------------------------------------------------
// Pure reducer helpers (no side effects, fully testable)
// ---------------------------------------------------------------------------

export function emptyProgress(): LearnerProgress {
  return {
    schemaVersion: LEARN_STORE_SCHEMA,
    lessons: {},
    assessments: {},
    skills: [],
    lastActivityAt: now(),
    startedAt: now(),
  };
}

export function completeLesson(
  progress: LearnerProgress,
  lessonId: LearnEntityId,
  contentVersion: number,
): LearnerProgress {
  const existing = progress.lessons[lessonId];
  if (existing?.completed) return progress; // idempotent
  return {
    ...progress,
    lessons: {
      ...progress.lessons,
      [lessonId]: {
        completed: true,
        completedSections: [], // all sections complete
        completedAt: now(),
        contentVersion,
      },
    },
    lastActivityAt: now(),
  };
}

export function completeLessonSection(
  progress: LearnerProgress,
  lessonId: LearnEntityId,
  sectionIndex: number,
  contentVersion: number,
): LearnerProgress {
  const existing = progress.lessons[lessonId] ?? {
    completed: false,
    completedSections: [],
    contentVersion,
  };
  if (existing.completedSections.includes(sectionIndex)) return progress;
  return {
    ...progress,
    lessons: {
      ...progress.lessons,
      [lessonId]: {
        ...existing,
        completedSections: [...existing.completedSections, sectionIndex],
        contentVersion,
      },
    },
    lastActivityAt: now(),
  };
}

export function recordAssessmentAttempt(
  progress: LearnerProgress,
  assessmentId: LearnEntityId,
  score: number,
  items: AssessmentProgress["attempts"][number]["items"],
  passingScore: number,
): LearnerProgress {
  const existing = progress.assessments[assessmentId] ?? {
    attempts: [],
    bestScore: 0,
    passed: false,
  };
  const attempt = {
    attemptNumber: existing.attempts.length + 1,
    score,
    items,
    startedAt: now(),
    completedAt: now(),
  };
  const bestScore = Math.max(existing.bestScore, score);
  const passed = bestScore >= passingScore;
  return {
    ...progress,
    assessments: {
      ...progress.assessments,
      [assessmentId]: {
        attempts: [...existing.attempts, attempt],
        bestScore,
        passed,
        passedAt: passed && !existing.passed ? now() : existing.passedAt,
      },
    },
    lastActivityAt: now(),
  };
}

export function awardSkill(
  progress: LearnerProgress,
  skillId: LearnEntityId,
  label: string,
  evidenceId: LearnEntityId,
  proficiency: number,
): LearnerProgress {
  const existing = progress.skills.find((s) => s.skillId === skillId);
  if (existing) {
    // Update proficiency and add evidence.
    return {
      ...progress,
      skills: progress.skills.map((s) =>
        s.skillId === skillId
          ? {
              ...s,
              proficiency: Math.max(s.proficiency, proficiency),
              evidenceIds: s.evidenceIds.includes(evidenceId)
                ? s.evidenceIds
                : [...s.evidenceIds, evidenceId],
            }
          : s,
      ),
      lastActivityAt: now(),
    };
  }
  return {
    ...progress,
    skills: [
      ...progress.skills,
      {
        skillId,
        label,
        evidenceIds: [evidenceId],
        earnedAt: now(),
        proficiency,
      },
    ],
    lastActivityAt: now(),
  };
}

// ---------------------------------------------------------------------------
// Serialization
// ---------------------------------------------------------------------------

export function serializeLearnProgress(progress: LearnerProgress): string {
  return JSON.stringify({
    schema_version: progress.schemaVersion,
    lessons: progress.lessons,
    assessments: progress.assessments,
    skills: progress.skills.map((s) => ({
      skill_id: s.skillId,
      label: s.label,
      evidence_ids: s.evidenceIds,
      earned_at: s.earnedAt,
      proficiency: s.proficiency,
    })),
    last_activity_at: progress.lastActivityAt,
    started_at: progress.startedAt,
  });
}

export function parseLearnProgress(raw: string): LearnerProgress {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return emptyProgress();
    return {
      schemaVersion: parsed.schema_version ?? LEARN_STORE_SCHEMA,
      lessons: parsed.lessons && typeof parsed.lessons === "object" ? parsed.lessons : {},
      assessments: parsed.assessments && typeof parsed.assessments === "object" ? parsed.assessments : {},
      skills: Array.isArray(parsed.skills)
        ? parsed.skills.map((s: Record<string, unknown>) => ({
            skillId: String(s.skill_id ?? ""),
            label: String(s.label ?? ""),
            evidenceIds: Array.isArray(s.evidence_ids) ? s.evidence_ids.map(String) : [],
            earnedAt: String(s.earned_at ?? ""),
            proficiency: typeof s.proficiency === "number" ? s.proficiency : 0,
          }))
        : [],
      lastActivityAt: String(parsed.last_activity_at ?? ""),
      startedAt: String(parsed.started_at ?? ""),
    };
  } catch {
    return emptyProgress();
  }
}

// ---------------------------------------------------------------------------
// Persistence helpers
// ---------------------------------------------------------------------------

const STORAGE_KEY = "zylforge-learn-progress";

function persist(progress: LearnerProgress): void {
  if (!isTauriRuntime()) return;
  void invokeCommand("learn_store_save", { state: serializeLearnProgress(progress) }).catch(
    () => {},
  );
}

function loadRaw(): string | null {
  if (!isTauriRuntime()) return null;
  try {
    // Synchronous fallback for preview; real load is async via hydrate.
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Zustand store
// ---------------------------------------------------------------------------

type LearnProgressState = LearnerProgress & {
  hydrated: boolean;
  hydrate: () => Promise<void>;
  completeLesson: (lessonId: LearnEntityId, contentVersion: number) => void;
  completeLessonSection: (
    lessonId: LearnEntityId,
    sectionIndex: number,
    contentVersion: number,
  ) => void;
  recordAssessmentAttempt: (
    assessmentId: LearnEntityId,
    score: number,
    items: AssessmentProgress["attempts"][number]["items"],
    passingScore: number,
  ) => void;
  awardSkill: (
    skillId: LearnEntityId,
    label: string,
    evidenceId: LearnEntityId,
    proficiency: number,
  ) => void;
  isLessonCompleted: (lessonId: LearnEntityId) => boolean;
  hasPassedAssessment: (assessmentId: LearnEntityId) => boolean;
  getSkillProficiency: (skillId: LearnEntityId) => number;
};

export const useLearnProgress = create<LearnProgressState>((set, get) => ({
  ...emptyProgress(),
  hydrated: false,

  async hydrate() {
    if (get().hydrated) return;
    let raw: string | null = null;
    if (isTauriRuntime()) {
      try {
        raw = (await invokeCommand("learn_store_load")) as string | null;
      } catch {
        raw = loadRaw();
      }
    } else {
      raw = loadRaw();
    }
    if (raw) {
      const parsed = parseLearnProgress(raw);
      set({ ...parsed, hydrated: true });
    } else {
      set({ hydrated: true });
    }
  },

  completeLesson(lessonId, contentVersion) {
    const prev = get();
    const next = completeLesson(prev, lessonId, contentVersion);
    set(next);
    persist(next);
  },

  completeLessonSection(lessonId, sectionIndex, contentVersion) {
    const prev = get();
    const next = completeLessonSection(prev, lessonId, sectionIndex, contentVersion);
    set(next);
    persist(next);
  },

  recordAssessmentAttempt(assessmentId, score, items, passingScore) {
    const prev = get();
    const next = recordAssessmentAttempt(prev, assessmentId, score, items, passingScore);
    set(next);
    persist(next);
  },

  awardSkill(skillId, label, evidenceId, proficiency) {
    const prev = get();
    const next = awardSkill(prev, skillId, label, evidenceId, proficiency);
    set(next);
    persist(next);
  },

  isLessonCompleted(lessonId) {
    return get().lessons[lessonId]?.completed === true;
  },

  hasPassedAssessment(assessmentId) {
    return get().assessments[assessmentId]?.passed === true;
  },

  getSkillProficiency(skillId) {
    return get().skills.find((s) => s.skillId === skillId)?.proficiency ?? 0;
  },
}));
