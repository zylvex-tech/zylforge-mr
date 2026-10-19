// Learning Studio lesson catalog (Slice 5) — the stable registry of
// Studio lessons that institution assignment references. Assignment must use
// THESE ids, never display titles or routes.

import type { Lesson } from "./lessonEngine";
import { FIRST_LESSON } from "./lessons/firstConcentricCircles";

export const STUDIO_LESSONS: readonly Lesson[] = [FIRST_LESSON];

export function studioLessonById(id: string): Lesson | undefined {
  return STUDIO_LESSONS.find((lesson) => lesson.id === id);
}
