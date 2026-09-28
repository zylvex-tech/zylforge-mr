// Real learning-path / course / module completion math for ZylForge Learn.
//
// Pure functions over the static MDF curriculum and the persisted
// `learnProgressStore` lesson map — the SAME data LearnHome has always
// rendered. Extracted so every surface that shows "position across a
// learning path" (LearnHome, Education → My Progress, course progress
// overviews) computes it identically. No fabrication: a lesson counts
// only when the persisted store says it is completed.

import type { Course, LearnerProgress, LearningPath, Module } from "./learnModel";

export interface LessonCompletion {
  completed: number;
  total: number;
  /** Rounded 0–100; 0 when there are no lessons to complete. */
  percent: number;
}

type ProgressLike = Pick<LearnerProgress, "lessons">;

function percentOf(completed: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((completed / total) * 100);
}

/** Every lesson id a course contains, in curriculum order. */
export function courseLessonIds(
  course: Course,
  modules: readonly Module[],
): string[] {
  const ids: string[] = [];
  for (const moduleId of course.moduleIds) {
    const mod = modules.find((m) => m.id === moduleId);
    if (mod) ids.push(...mod.lessonIds);
  }
  return ids;
}

/** Every lesson id a learning path contains, in curriculum order. */
export function pathLessonIds(
  path: LearningPath,
  courses: readonly Course[],
  modules: readonly Module[],
): string[] {
  const ids: string[] = [];
  for (const courseId of path.courseIds) {
    const course = courses.find((c) => c.id === courseId);
    if (!course) continue;
    ids.push(...courseLessonIds(course, modules));
  }
  return ids;
}

function completionFor(lessonIds: readonly string[], progress: ProgressLike): LessonCompletion {
  const completed = lessonIds.filter((id) => progress.lessons[id]?.completed).length;
  return { completed, total: lessonIds.length, percent: percentOf(completed, lessonIds.length) };
}

/** Real completion of one course from persisted lesson progress. */
export function computeCourseCompletion(
  course: Course,
  modules: readonly Module[],
  progress: ProgressLike,
): LessonCompletion {
  return completionFor(courseLessonIds(course, modules), progress);
}

/** Real completion of a whole learning path from persisted lesson progress. */
export function computePathCompletion(
  path: LearningPath,
  courses: readonly Course[],
  modules: readonly Module[],
  progress: ProgressLike,
): LessonCompletion {
  return completionFor(pathLessonIds(path, courses, modules), progress);
}
