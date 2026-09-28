// Education progress store — the learner's real, persisted advancement.
//
// Progress of record (completed modules, passed kernel-backed tasks, earned
// competency badges) is persisted natively via the `education_store_*` Tauri
// commands, so it survives reloads and is never only browser state. In a
// browser preview (no kernel) the store still works in-memory but persists
// nothing — the honest fallback, never a fake "saved" claim.
//
// The SAME document also carries this device's authored local-first education
// content — courses (EDU-008), lessons (EDU-009) and assignment submissions
// (EDU-005). All of it is written by this one store through a single
// `serializeEducationProgress`, so no writer can drop another's fields; the
// native validator accepts the additive fields (it pins only the schema
// version and requires the two progress arrays).
//
// The reducer logic here is PURE and unit-tested; the zustand store is a thin
// shell that applies it and mirrors the result to disk. Badges are only ever
// derived from genuine, recorded achievement — never granted for free.

import { create } from "zustand";
import { invokeCommand, isTauriRuntime } from "../ai/runtime";

export const EDUCATION_STORE_SCHEMA = 1;

// ── Authored local-first content (additive document fields) ─────────────────

export type AuthoredCourse = {
  id: string;
  name: string;
  description: string;
  /** Selected modules from the LEARNING_MODULES catalog (refs, not copies). */
  moduleIds: string[];
  createdAt: string;
};

export type LessonStep =
  | { kind: "module"; moduleId: string }
  | { kind: "note"; text: string };

export type AuthoredLesson = {
  id: string;
  title: string;
  /** Parent course id, or null for a free-standing lesson. */
  courseId: string | null;
  steps: LessonStep[];
  createdAt: string;
};

export type AssignmentSubmission = {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  learnerId: string;
  learnerName: string;
  /** Assist tier the work was submitted under (submission_attest input). */
  tier: string;
  /** Kernel-produced model evidence document (verbatim). */
  document: string;
  /** Signed attestation JSON (verbatim). */
  attestation: string;
  submittedAt: string;
};

export type EducationProgress = {
  completedModuleIds: string[];
  passedTaskIds: string[];
  badges: string[];
  courses: AuthoredCourse[];
  lessons: AuthoredLesson[];
  submissions: AssignmentSubmission[];
};

export const EMPTY_PROGRESS: EducationProgress = {
  completedModuleIds: [],
  passedTaskIds: [],
  badges: [],
  courses: [],
  lessons: [],
  submissions: [],
};

/** Maximum authored entities kept in the document (size-bounded native store). */
export const MAX_COURSES = 50;
export const MAX_LESSONS = 100;
export const MAX_SUBMISSIONS = 10;
/** A submission's model document must leave headroom in the 1 MiB native store. */
export const MAX_SUBMISSION_DOCUMENT_CHARS = 600_000;

/** Local-first id: unique per device, no server involved. */
export function newLocalId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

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

function withDerivedBadges(
  state: EducationProgress,
  completedModuleIds: string[],
  passedTaskIds: string[],
): EducationProgress {
  return {
    ...state,
    completedModuleIds,
    passedTaskIds,
    badges: deriveBadges(completedModuleIds, passedTaskIds),
  };
}

/** Record a passed kernel task (idempotent); re-derives badges. */
export function applyTaskPassed(state: EducationProgress, taskId: string): EducationProgress {
  if (state.passedTaskIds.includes(taskId)) return state;
  return withDerivedBadges(state, state.completedModuleIds, [...state.passedTaskIds, taskId].sort());
}

/** Record a completed module (idempotent); re-derives badges. */
export function applyModuleCompleted(state: EducationProgress, moduleId: string): EducationProgress {
  if (state.completedModuleIds.includes(moduleId)) return state;
  return withDerivedBadges(state, [...state.completedModuleIds, moduleId].sort(), state.passedTaskIds);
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

/** Drop non-object entries so a corrupt record can never crash a render. */
function asObjects(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.filter(
        (v): v is Record<string, unknown> =>
          typeof v === "object" && v !== null && !Array.isArray(v),
      )
    : [];
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function parseCourse(entry: Record<string, unknown>): AuthoredCourse | null {
  const id = asString(entry.id);
  const name = asString(entry.name).trim();
  if (!id || !name) return null;
  const moduleIds = Array.isArray(entry.module_ids)
    ? entry.module_ids.filter((v): v is string => typeof v === "string")
    : [];
  return {
    id,
    name,
    description: asString(entry.description),
    moduleIds,
    createdAt: asString(entry.created_at),
  };
}

function parseLessonStep(entry: unknown): LessonStep | null {
  if (typeof entry !== "object" || entry === null || Array.isArray(entry)) return null;
  const step = entry as Record<string, unknown>;
  if (step.kind === "module") {
    const moduleId = asString(step.module_id);
    return moduleId ? { kind: "module", moduleId } : null;
  }
  if (step.kind === "note") {
    const text = asString(step.text);
    return text ? { kind: "note", text } : null;
  }
  return null;
}

function parseLesson(entry: Record<string, unknown>): AuthoredLesson | null {
  const id = asString(entry.id);
  const title = asString(entry.title).trim();
  if (!id || !title) return null;
  const steps = asObjects(entry.steps)
    .map(parseLessonStep)
    .filter((s): s is LessonStep => s !== null);
  const courseId = asString(entry.course_id);
  return {
    id,
    title,
    courseId: courseId ? courseId : null,
    steps,
    createdAt: asString(entry.created_at),
  };
}

function parseSubmission(entry: Record<string, unknown>): AssignmentSubmission | null {
  const id = asString(entry.id);
  const assignmentId = asString(entry.assignment_id);
  const document = asString(entry.document);
  const attestation = asString(entry.attestation);
  if (!id || !assignmentId || !document || !attestation) return null;
  return {
    id,
    assignmentId,
    assignmentTitle: asString(entry.assignment_title),
    learnerId: asString(entry.learner_id),
    learnerName: asString(entry.learner_name),
    tier: asString(entry.tier),
    document,
    attestation,
    submittedAt: asString(entry.submitted_at),
  };
}

/**
 * Defensive parse of the persisted document (matches the Rust validator shape:
 * `completed_module_ids` / `passed_task_ids` arrays plus the additive
 * `courses` / `lessons` / `submissions` fields). Corrupt or unknown input
 * yields empty progress rather than throwing; a corrupt entry inside an array
 * is dropped rather than taking the whole document down.
 */
export function parseEducationProgress(json: string): EducationProgress {
  try {
    const parsed = JSON.parse(json) as Record<string, unknown>;
    const asStrings = (value: unknown): string[] =>
      Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
    const completed = asStrings(parsed.completed_module_ids);
    const passed = asStrings(parsed.passed_task_ids);
    const courses = asObjects(parsed.courses)
      .map(parseCourse)
      .filter((c): c is AuthoredCourse => c !== null)
      .slice(0, MAX_COURSES);
    const lessons = asObjects(parsed.lessons)
      .map(parseLesson)
      .filter((l): l is AuthoredLesson => l !== null)
      .slice(0, MAX_LESSONS);
    const submissions = asObjects(parsed.submissions)
      .map(parseSubmission)
      .filter((s): s is AssignmentSubmission => s !== null)
      .slice(0, MAX_SUBMISSIONS);
    return {
      ...withDerivedBadges(EMPTY_PROGRESS, completed, passed),
      courses,
      lessons,
      submissions,
    };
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
    courses: progress.courses.map((course) => ({
      id: course.id,
      name: course.name,
      description: course.description,
      module_ids: course.moduleIds,
      created_at: course.createdAt,
    })),
    lessons: progress.lessons.map((lesson) => ({
      id: lesson.id,
      title: lesson.title,
      course_id: lesson.courseId ?? "",
      steps: lesson.steps.map((step) =>
        step.kind === "module"
          ? { kind: "module", module_id: step.moduleId }
          : { kind: "note", text: step.text },
      ),
      created_at: lesson.createdAt,
    })),
    submissions: progress.submissions.map((submission) => ({
      id: submission.id,
      assignment_id: submission.assignmentId,
      assignment_title: submission.assignmentTitle,
      learner_id: submission.learnerId,
      learner_name: submission.learnerName,
      tier: submission.tier,
      document: submission.document,
      attestation: submission.attestation,
      submitted_at: submission.submittedAt,
    })),
    updated_at: new Date().toISOString(),
  });
}

export type CourseInput = {
  name: string;
  description: string;
  moduleIds: string[];
};

export type LessonInput = {
  title: string;
  courseId: string | null;
  steps: LessonStep[];
};

export type SubmissionInput = {
  assignmentId: string;
  assignmentTitle: string;
  learnerId: string;
  learnerName: string;
  tier: string;
  document: string;
  attestation: string;
};

type EducationStore = EducationProgress & {
  hydrated: boolean;
  /** Load persisted progress from the native store (no-op in preview). */
  hydrate: () => Promise<void>;
  markTaskPassed: (moduleId: string, stepId: string) => void;
  markModuleCompleted: (moduleId: string) => void;
  hasPassedTask: (moduleId: string, stepId: string) => boolean;
  isModuleCompleted: (moduleId: string) => boolean;
  /** Create a course (EDU-008). Returns the new id; throws on invalid input. */
  createCourse: (input: CourseInput) => string;
  updateCourse: (id: string, patch: Partial<CourseInput>) => void;
  deleteCourse: (id: string) => void;
  /** Create a lesson (EDU-009); lessons referencing a removed course detach. */
  createLesson: (input: LessonInput) => string;
  deleteLesson: (id: string) => void;
  /** Persist an attested assignment submission (EDU-005). */
  submitAssignment: (input: SubmissionInput) => string;
  deleteSubmission: (id: string) => void;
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

  createCourse: (input) => {
    const name = input.name.trim();
    if (!name) throw new Error("Course name is required");
    const state = get();
    if (state.courses.length >= MAX_COURSES) {
      throw new Error(`Course limit reached (${MAX_COURSES})`);
    }
    const course: AuthoredCourse = {
      id: newLocalId("course"),
      name,
      description: input.description.trim(),
      moduleIds: [...new Set(input.moduleIds)],
      createdAt: new Date().toISOString(),
    };
    const next = { ...state, courses: [...state.courses, course] };
    set({ courses: next.courses });
    persist(next);
    return course.id;
  },

  updateCourse: (id, patch) => {
    const state = get();
    const courses = state.courses.map((course) => {
      if (course.id !== id) return course;
      const name = patch.name !== undefined ? patch.name.trim() : course.name;
      if (!name) throw new Error("Course name is required");
      return {
        ...course,
        name,
        description: patch.description !== undefined ? patch.description.trim() : course.description,
        moduleIds:
          patch.moduleIds !== undefined ? [...new Set(patch.moduleIds)] : course.moduleIds,
      };
    });
    if (courses.length === state.courses.length && courses.every((c, i) => c === state.courses[i])) {
      return; // unknown id or no change — nothing to write
    }
    const next = { ...state, courses };
    set({ courses });
    persist(next);
  },

  deleteCourse: (id) => {
    const state = get();
    const courses = state.courses.filter((course) => course.id !== id);
    if (courses.length === state.courses.length) return;
    // Lessons keep existing but detach from the removed course (no dangling ref).
    const lessons = state.lessons.map((lesson) =>
      lesson.courseId === id ? { ...lesson, courseId: null } : lesson,
    );
    const next = { ...state, courses, lessons };
    set({ courses, lessons });
    persist(next);
  },

  createLesson: (input) => {
    const title = input.title.trim();
    if (!title) throw new Error("Lesson title is required");
    if (input.steps.length === 0) throw new Error("A lesson needs at least one step");
    const state = get();
    if (state.lessons.length >= MAX_LESSONS) {
      throw new Error(`Lesson limit reached (${MAX_LESSONS})`);
    }
    const lesson: AuthoredLesson = {
      id: newLocalId("lesson"),
      title,
      courseId: input.courseId,
      steps: input.steps,
      createdAt: new Date().toISOString(),
    };
    const next = { ...state, lessons: [...state.lessons, lesson] };
    set({ lessons: next.lessons });
    persist(next);
    return lesson.id;
  },

  deleteLesson: (id) => {
    const state = get();
    const lessons = state.lessons.filter((lesson) => lesson.id !== id);
    if (lessons.length === state.lessons.length) return;
    const next = { ...state, lessons };
    set({ lessons });
    persist(next);
  },

  submitAssignment: (input) => {
    const state = get();
    if (!input.assignmentId.trim()) throw new Error("Assignment is required");
    if (input.document.length > MAX_SUBMISSION_DOCUMENT_CHARS) {
      throw new Error(
        `Model document too large to store (${input.document.length} chars, limit ${MAX_SUBMISSION_DOCUMENT_CHARS})`,
      );
    }
    const submission: AssignmentSubmission = {
      id: newLocalId("submission"),
      assignmentId: input.assignmentId,
      assignmentTitle: input.assignmentTitle,
      learnerId: input.learnerId,
      learnerName: input.learnerName,
      tier: input.tier,
      document: input.document,
      attestation: input.attestation,
      submittedAt: new Date().toISOString(),
    };
    // Keep the newest submissions only (bounded native store).
    const submissions = [...state.submissions, submission].slice(-MAX_SUBMISSIONS);
    const next = { ...state, submissions };
    set({ submissions });
    persist(next);
    return submission.id;
  },

  deleteSubmission: (id) => {
    const state = get();
    const submissions = state.submissions.filter((submission) => submission.id !== id);
    if (submissions.length === state.submissions.length) return;
    const next = { ...state, submissions };
    set({ submissions });
    persist(next);
  },

  hasPassedTask: (moduleId, stepId) => get().passedTaskIds.includes(kernelTaskId(moduleId, stepId)),
  isModuleCompleted: (moduleId) => get().completedModuleIds.includes(moduleId),
}));
