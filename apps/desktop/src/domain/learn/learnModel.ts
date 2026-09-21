// ZylForge Learn — typed content and domain model.
//
// This is the SINGLE SOURCE OF TRUTH for the Learn data architecture.
// Every entity has a stable ID, supports versioning, and is designed for
// local-first persistence with future institution/cloud delivery.
//
// The model is pure data — no UI, no side effects. Components consume
// these types to render the learning experience.

// ---------------------------------------------------------------------------
// Core identity
// ---------------------------------------------------------------------------

/** Stable unique identifier for any Learn entity. */
export type LearnEntityId = string;

/** ISO 8601 timestamp. */
export type ISOTimestamp = string;

// ---------------------------------------------------------------------------
// Content hierarchy
// ---------------------------------------------------------------------------

/**
 * Learning Path — the highest-level grouping.
 * Example: "Mechanical Design Foundations", "FEA & Simulation"
 */
export type LearningPath = {
  id: LearnEntityId;
  slug: string;
  title: string;
  description: string;
  icon: string;
  /** Ordered course IDs in this path. */
  courseIds: LearnEntityId[];
  /** Estimated total minutes (sum of courses). */
  estimatedMinutes: number;
  /** Prerequisites (other path IDs). */
  prerequisites: LearnEntityId[];
  /** Content version — incremented on material changes. */
  version: number;
};

/**
 * Course — a substantial body of work within a path.
 * Example: "CAD Sketching & Constraints", "Static Stress Analysis"
 */
export type Course = {
  id: LearnEntityId;
  slug: string;
  title: string;
  description: string;
  /** Parent path ID. */
  pathId: LearnEntityId;
  /** Ordered module IDs in this course. */
  moduleIds: LearnEntityId[];
  estimatedMinutes: number;
  level: "beginner" | "intermediate" | "advanced";
  version: number;
};

/**
 * Module — a focused topic within a course.
 * Example: "Sketching Planes", "Boundary Conditions & Loads"
 */
export type Module = {
  id: LearnEntityId;
  slug: string;
  title: string;
  description: string;
  /** Parent course ID. */
  courseId: LearnEntityId;
  /** Ordered lesson IDs in this module. */
  lessonIds: LearnEntityId[];
  estimatedMinutes: number;
  level: "beginner" | "intermediate" | "advanced";
  version: number;
};

/**
 * Lesson — the atomic unit of learning.
 * Contains typed sections that compose the learning experience.
 */
export type Lesson = {
  id: LearnEntityId;
  slug: string;
  title: string;
  /** Parent module ID. */
  moduleId: LearnEntityId;
  /** Ordered sections composing this lesson. */
  sections: LessonSection[];
  estimatedMinutes: number;
  version: number;
};

// ---------------------------------------------------------------------------
// Lesson sections — typed, composable, renderable
// ---------------------------------------------------------------------------

export type LessonSection =
  | IntroductionSection
  | LearningObjectivesSection
  | PrerequisitesSection
  | TheorySection
  | EquationSection
  | DiagramSection
  | ImageSection
  | VideoSection
  | Interactive3DSection
  | WorkedExampleSection
  | GuidedCalculationSection
  | EngineeringNoteSection
  | SafetyNoteSection
  | StandardsNoteSection
  | CommonMistakeSection
  | KnowledgeCheckSection
  | NumericExerciseSection
  | WorkbenchTaskSection
  | ReflectionSection
  | SummarySection
  | AssessmentSection
  | NextLessonSection;

export type SectionType = LessonSection["type"];

export type IntroductionSection = {
  type: "introduction";
  content: string;
};

export type LearningObjectivesSection = {
  type: "learning-objectives";
  objectives: string[];
};

export type PrerequisitesSection = {
  type: "prerequisites";
  /** IDs of prerequisite lessons. */
  lessonIds: LearnEntityId[];
  /** Human-readable prerequisite list. */
  descriptions: string[];
};

export type TheorySection = {
  type: "theory";
  content: string;
  /** Optional sub-sections for complex theory. */
  subsections?: { title: string; content: string }[];
};

export type EquationSection = {
  type: "equation";
  /** LaTeX equation string. */
  latex: string;
  /** Human-readable description. */
  description: string;
  /** Variable definitions. */
  variables: { symbol: string; meaning: string; unit?: string }[];
};

export type DiagramSection = {
  type: "diagram";
  /** Reference to a media asset. */
  mediaId: LearnEntityId;
  caption: string;
  altText: string;
};

export type ImageSection = {
  type: "image";
  mediaId: LearnEntityId;
  caption: string;
  altText: string;
};

export type VideoSection = {
  type: "video";
  mediaId: LearnEntityId;
  caption: string;
  /** Duration in seconds. */
  durationSeconds: number;
  /** Chapter timestamps. */
  chapters?: { timeSeconds: number; title: string }[];
};

export type Interactive3DSection = {
  type: "interactive-3d";
  /** Reference to a STEP file or geometry to load in the viewport. */
  geometryRef?: string;
  /** Initial camera preset. */
  cameraPreset?: "fit" | "front" | "top" | "right";
  /** Instructional overlay text. */
  instruction: string;
};

export type WorkedExampleSection = {
  type: "worked-example";
  title: string;
  /** Step-by-step worked solution. */
  steps: { step: number; content: string; result?: string }[];
  /** Final answer. */
  answer: string;
};

export type GuidedCalculationSection = {
  type: "guided-calculation";
  /** The engineering problem statement. */
  problem: string;
  /** Steps the learner fills in. */
  steps: {
    step: number;
    prompt: string;
    expectedValue?: number;
    tolerance?: number;
    unit?: string;
    hint?: string;
  }[];
};

export type EngineeringNoteSection = {
  type: "engineering-note";
  content: string;
  /** "info" | "warning" | "tip" | "important" */
  variant: "info" | "warning" | "tip" | "important";
};

export type SafetyNoteSection = {
  type: "safety-note";
  content: string;
};

export type StandardsNoteSection = {
  type: "standards-note";
  content: string;
  /** Referenced standard (e.g. "ASME Y14.5-2018", "ISO 2768-1"). */
  standard?: string;
};

export type CommonMistakeSection = {
  type: "common-mistake";
  mistake: string;
  correction: string;
};

export type KnowledgeCheckSection = {
  type: "knowledge-check";
  questions: KnowledgeCheckQuestion[];
};

export type KnowledgeCheckQuestion = {
  id: LearnEntityId;
  prompt: string;
  kind: "single-choice" | "multiple-choice" | "true-false";
  options: string[];
  correctIndices: number[];
  explanation: string;
};

export type NumericExerciseSection = {
  type: "numeric-exercise";
  problem: string;
  expectedValue: number;
  tolerance: number;
  unit: string;
  hint: string;
  explanation: string;
};

export type WorkbenchTaskSection = {
  type: "workbench-task";
  instruction: string;
  /** Expected geometry constraints for kernel validation. */
  expectations?: {
    kind: "volume" | "area" | "face-count" | "edge-count" | "bounding-box";
    value: number;
    tolerance: number;
  }[];
  /** Whether the kernel can validate this task. */
  kernelValidated: boolean;
};

export type ReflectionSection = {
  type: "reflection";
  prompt: string;
};

export type SummarySection = {
  type: "summary";
  content: string;
  /** Key takeaways. */
  takeaways: string[];
};

export type AssessmentSection = {
  type: "assessment";
  assessmentId: LearnEntityId;
};

export type NextLessonSection = {
  type: "next-lesson";
  /** ID of the next lesson, or null if this is the last. */
  nextLessonId: LearnEntityId | null;
  /** ID of the next module, if this is the last lesson in the module. */
  nextModuleId?: LearnEntityId;
  /** ID of the next course, if this is the last module in the course. */
  nextCourseId?: LearnEntityId;
};

// ---------------------------------------------------------------------------
// Media
// ---------------------------------------------------------------------------

export type MediaAssetType =
  | "real-product"
  | "engineering-diagram"
  | "interactive-3d"
  | "animation"
  | "video"
  | "workshop-media"
  | "concept";

export type MediaAsset = {
  id: LearnEntityId;
  title: string;
  description: string;
  type: MediaAssetType;
  /** Relative path or URL to the asset. */
  src: string;
  /** MIME type (image/png, video/mp4, etc.). */
  mimeType: string;
  altText: string;
  caption?: string;
  /** Dimensions for images/video. */
  width?: number;
  height?: number;
  /** Duration for video/audio in seconds. */
  durationSeconds?: number;
  /** Transcript for video. */
  transcript?: string;
  /** Lesson/module/course this asset belongs to. */
  contextId?: LearnEntityId;
  /** Evidence classification. */
  evidenceStatus: "verified" | "simulated" | "concept";
  /** Attribution if required. */
  attribution?: string;
};

// ---------------------------------------------------------------------------
// Assessments
// ---------------------------------------------------------------------------

export type Assessment = {
  id: LearnEntityId;
  title: string;
  description: string;
  /** Parent lesson or module ID. */
  contextId: LearnEntityId;
  kind: "knowledge-check" | "numeric-calculation" | "workbench-task" | "capstone";
  items: AssessmentItem[];
  /** Passing score (0-100). */
  passingScore: number;
  /** Maximum attempts (0 = unlimited). */
  maxAttempts: number;
  version: number;
};

export type AssessmentItem = {
  id: LearnEntityId;
  kind: "single-choice" | "multiple-choice" | "true-false" | "numeric" | "workbench";
  prompt: string;
  options?: string[];
  correctAnswer?: number | number[];
  expectedValue?: number;
  tolerance?: number;
  unit?: string;
  explanation: string;
  /** For workbench tasks: kernel validation expectations. */
  workbenchExpectations?: {
    kind: "volume" | "area" | "face-count" | "edge-count";
    value: number;
    tolerance: number;
  }[];
};

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------

export type LearnerProgress = {
  /** Schema version for migration. */
  schemaVersion: number;
  /** Per-lesson completion state. */
  lessons: Record<LearnEntityId, LessonProgress>;
  /** Per-assessment attempts. */
  assessments: Record<LearnEntityId, AssessmentProgress>;
  /** Earned skill badges. */
  skills: SkillRecord[];
  /** Timestamps. */
  lastActivityAt: ISOTimestamp;
  startedAt: ISOTimestamp;
};

export type LessonProgress = {
  completed: boolean;
  /** Which sections have been viewed/completed. */
  completedSections: number[];
  /** Timestamp of completion. */
  completedAt?: ISOTimestamp;
  /** Content version when completed. */
  contentVersion: number;
};

export type AssessmentProgress = {
  attempts: AssessmentAttempt[];
  bestScore: number;
  passed: boolean;
  passedAt?: ISOTimestamp;
};

export type AssessmentAttempt = {
  attemptNumber: number;
  score: number;
  /** Per-item results. */
  items: { itemId: LearnEntityId; correct: boolean; userAnswer?: unknown }[];
  startedAt: ISOTimestamp;
  completedAt: ISOTimestamp;
};

export type SkillRecord = {
  skillId: LearnEntityId;
  label: string;
  /** Evidence: which lessons/assessments earned this skill. */
  evidenceIds: LearnEntityId[];
  earnedAt: ISOTimestamp;
  /** Proficiency level (0-100). */
  proficiency: number;
};

// ---------------------------------------------------------------------------
// Skill taxonomy
// ---------------------------------------------------------------------------

export type Skill = {
  id: LearnEntityId;
  label: string;
  description: string;
  /** Category for grouping (e.g. "CAD", "FEA", "CAM", "GD&T"). */
  category: string;
};

// ---------------------------------------------------------------------------
// Navigation helpers
// ---------------------------------------------------------------------------

/** Find the lesson that contains a given section index. */
export function findLessonForSection(
  lessons: Lesson[],
  lessonId: LearnEntityId,
): Lesson | undefined {
  return lessons.find((l) => l.id === lessonId);
}

/** Get the next lesson in sequence across modules/courses. */
export function getNextLesson(
  paths: LearningPath[],
  courses: Course[],
  modules: Module[],
  lessons: Lesson[],
  currentLessonId: LearnEntityId,
): { lessonId: LearnEntityId; moduleId: LearnEntityId; courseId: LearnEntityId; pathId: LearnEntityId } | null {
  const current = lessons.find((l) => l.id === currentLessonId);
  if (!current) return null;

  const mod = modules.find((m) => m.id === current.moduleId);
  if (!mod) return null;

  const lessonIdx = mod.lessonIds.indexOf(currentLessonId);
  if (lessonIdx >= 0 && lessonIdx < mod.lessonIds.length - 1) {
    return {
      lessonId: mod.lessonIds[lessonIdx + 1],
      moduleId: mod.id,
      courseId: mod.courseId,
      pathId: courses.find((c) => c.id === mod.courseId)?.pathId ?? "",
    };
  }

  // Last lesson in module — find next module in course.
  const course = courses.find((c) => c.id === mod.courseId);
  if (!course) return null;

  const moduleIdx = course.moduleIds.indexOf(mod.id);
  if (moduleIdx >= 0 && moduleIdx < course.moduleIds.length - 1) {
    const nextMod = modules.find((m) => m.id === course.moduleIds[moduleIdx + 1]);
    if (nextMod && nextMod.lessonIds.length > 0) {
      return {
        lessonId: nextMod.lessonIds[0],
        moduleId: nextMod.id,
        courseId: course.id,
        pathId: course.pathId,
      };
    }
  }

  // Last module in course — find next course in path.
  const path = paths.find((p) => p.id === course.pathId);
  if (!path) return null;

  const courseIdx = path.courseIds.indexOf(course.id);
  if (courseIdx >= 0 && courseIdx < path.courseIds.length - 1) {
    const nextCourse = courses.find((c) => c.id === path.courseIds[courseIdx + 1]);
    if (nextCourse && nextCourse.moduleIds.length > 0) {
      const nextMod = modules.find((m) => m.id === nextCourse.moduleIds[0]);
      if (nextMod && nextMod.lessonIds.length > 0) {
        return {
          lessonId: nextMod.lessonIds[0],
          moduleId: nextMod.id,
          courseId: nextCourse.id,
          pathId: path.id,
        };
      }
    }
  }

  return null; // End of path.
}
