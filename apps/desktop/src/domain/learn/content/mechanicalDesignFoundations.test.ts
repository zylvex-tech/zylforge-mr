// Content-integrity tests for the Mechanical Design Foundations path — the
// assessments contract (F4): EVERY lesson carries a knowledge-check, every
// question is well-formed, and correct answers are in range. A content edit
// that breaks an assessment fails here, not in front of a student.

import { describe, expect, it } from "vitest";
import { ALL_MDF_LESSONS } from "./mechanicalDesignFoundations";
import type { Lesson } from "../learnModel";

function allLessons(): Lesson[] {
  return ALL_MDF_LESSONS as Lesson[];
}

describe("MDF content — assessments contract", () => {
  it("every lesson carries at least one knowledge-check section", () => {
    const lessons = allLessons();
    expect(lessons.length).toBeGreaterThanOrEqual(13);
    for (const lesson of lessons) {
      const checks = lesson.sections.filter((s) => s.type === "knowledge-check");
      expect(
        checks.length,
        `lesson ${lesson.id} must carry a knowledge-check`,
      ).toBeGreaterThanOrEqual(1);
    }
  });

  it("every question is well-formed: unique id, 2+ options, in-range answers, explanation", () => {
    const seen = new Set<string>();
    for (const lesson of allLessons()) {
      for (const section of lesson.sections) {
        if (section.type !== "knowledge-check") continue;
        for (const question of section.questions) {
          expect(seen.has(question.id), `duplicate question id ${question.id}`).toBe(false);
          seen.add(question.id);
          expect(question.prompt.length).toBeGreaterThan(10);
          expect(question.options.length).toBeGreaterThanOrEqual(2);
          expect(question.correctIndices.length).toBeGreaterThanOrEqual(1);
          for (const idx of question.correctIndices) {
            expect(idx).toBeGreaterThanOrEqual(0);
            expect(idx).toBeLessThan(question.options.length);
          }
          expect(question.explanation.length).toBeGreaterThan(15);
        }
      }
    }
    // 13 lessons x 2 questions = at least 26 authored questions.
    expect(seen.size).toBeGreaterThanOrEqual(26);
  });

  it("the volume-formula question teaches the lesson's formula (50x40x10 = 20000)", () => {
    const extrusion = allLessons().find((l) => l.id === "lesson-extrusion");
    expect(extrusion).toBeTruthy();
    const check = extrusion!.sections.find((s) => s.type === "knowledge-check");
    expect(check).toBeTruthy();
    if (check?.type === "knowledge-check") {
      const q = check.questions.find((q) => q.id === "kc-ex-1");
      expect(q).toBeTruthy();
      expect(q!.options[q!.correctIndices[0]]).toContain("20,000");
    }
  });
});
