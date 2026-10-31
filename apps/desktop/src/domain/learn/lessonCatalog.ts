// Learning Studio lesson catalog (Slice 5) — the stable registry of
// Studio lessons that institution assignment references. Assignment must use
// THESE ids, never display titles or routes.

import type { Lesson } from "./lessonEngine";
import { FIRST_LESSON } from "./lessons/firstConcentricCircles";
import { EXTRUDE_LESSON } from "./lessons/extrudeBasics";
import { BOOLEAN_LESSON } from "./lessons/booleanCut";
import { REVOLVE_LESSON } from "./lessons/revolveBasics";

export const STUDIO_LESSONS: readonly Lesson[] = [
  FIRST_LESSON,
  EXTRUDE_LESSON,
  BOOLEAN_LESSON,
  REVOLVE_LESSON,
];

export function studioLessonById(id: string): Lesson | undefined {
  return STUDIO_LESSONS.find((lesson) => lesson.id === id);
}
