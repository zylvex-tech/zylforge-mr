import { describe, expect, it } from "vitest";
import {
  computeCourseCompletion,
  computePathCompletion,
  courseLessonIds,
  pathLessonIds,
} from "./pathProgress";
import type { Course, LearnerProgress, LearningPath, Module } from "./learnModel";
import { ALL_MDF_COURSES, ALL_MDF_MODULES, ALL_MDF_PATHS } from "./content/mechanicalDesignFoundations";
import { emptyProgress, completeLesson } from "./learnProgressStore";

// Real path/course completion math — the shared source for LearnHome and
// Education → My Progress. Everything here computes from the static
// curriculum plus the persisted lesson map; nothing is estimated.

const COURSES = ALL_MDF_COURSES;
const MODULES = ALL_MDF_MODULES;
const PATH = ALL_MDF_PATHS[0];

function withCompleted(lessonIds: string[]): Pick<LearnerProgress, "lessons"> {
  let progress = emptyProgress();
  for (const id of lessonIds) {
    progress = completeLesson(progress, id, 1);
  }
  return { lessons: progress.lessons };
}

describe("pathProgress — curriculum traversal", () => {
  it("lists every lesson of a path in curriculum order, without duplicates", () => {
    const ids = pathLessonIds(PATH, COURSES, MODULES);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    // Every id must be a real lesson id from the curriculum.
    for (const id of ids) {
      expect(MODULES.some((m) => m.lessonIds.includes(id))).toBe(true);
    }
  });

  it("skips course ids that do not exist instead of counting phantom lessons", () => {
    const broken: LearningPath = { ...PATH, courseIds: [...PATH.courseIds, "course-ghost"] };
    expect(pathLessonIds(broken, COURSES, MODULES)).toEqual(pathLessonIds(PATH, COURSES, MODULES));
  });

  it("resolves a course's lessons through its modules", () => {
    const course = COURSES[0];
    const ids = courseLessonIds(course, MODULES);
    expect(ids.length).toBeGreaterThan(0);
    const viaModules = course.moduleIds.flatMap(
      (mid) => MODULES.find((m) => m.id === mid)?.lessonIds ?? [],
    );
    expect(ids).toEqual(viaModules);
  });
});

describe("pathProgress — completion from real persisted progress", () => {
  it("reports 0% for an empty store — never a guess", () => {
    const completion = computePathCompletion(PATH, COURSES, MODULES, { lessons: {} });
    expect(completion.completed).toBe(0);
    expect(completion.total).toBeGreaterThan(0);
    expect(completion.percent).toBe(0);
  });

  it("counts only genuinely completed lessons", () => {
    const ids = pathLessonIds(PATH, COURSES, MODULES);
    const progress = withCompleted([ids[0], ids[1]]);
    const completion = computePathCompletion(PATH, COURSES, MODULES, progress);
    expect(completion.completed).toBe(2);
    expect(completion.total).toBe(ids.length);
    expect(completion.percent).toBe(Math.round((2 / ids.length) * 100));
  });

  it("reaches exactly 100% when every lesson of the path is completed", () => {
    const ids = pathLessonIds(PATH, COURSES, MODULES);
    const completion = computePathCompletion(PATH, COURSES, MODULES, withCompleted(ids));
    expect(completion).toEqual({ completed: ids.length, total: ids.length, percent: 100 });
  });

  it("a lesson outside the path never inflates the path's completion", () => {
    const completion = computePathCompletion(PATH, COURSES, MODULES, withCompleted(["lesson-ghost"]));
    expect(completion.completed).toBe(0);
  });

  it("course completion and path completion agree on shared lessons", () => {
    const course = COURSES[0];
    const courseLessons = courseLessonIds(course, MODULES);
    const progress = withCompleted([courseLessons[0]]);
    const courseCompletion = computeCourseCompletion(course, MODULES, progress);
    expect(courseCompletion.completed).toBe(1);
    // The first course is the first course of the path, so the path counts it too.
    const pathCompletion = computePathCompletion(PATH, COURSES, MODULES, progress);
    expect(pathCompletion.completed).toBe(1);
  });

  it("reports 0% for an empty course rather than dividing by zero", () => {
    const emptyCourse: Course = { ...COURSES[0], moduleIds: [] };
    const completion = computeCourseCompletion(emptyCourse, MODULES, { lessons: {} });
    expect(completion).toEqual({ completed: 0, total: 0, percent: 0 });
  });

  it("uses only modules that exist — a phantom module contributes nothing", () => {
    const course: Course = { ...COURSES[0], moduleIds: ["mod-ghost"] };
    expect(courseLessonIds(course, MODULES as readonly Module[])).toEqual([]);
  });
});
