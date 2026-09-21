import { describe, expect, it } from "vitest";
import {
  awardSkill,
  completeLesson,
  completeLessonSection,
  emptyProgress,
  parseLearnProgress,
  recordAssessmentAttempt,
  serializeLearnProgress,
} from "./learnProgressStore";

describe("learn progress — pure reducer + persistence shape", () => {
  it("starts with empty progress", () => {
    const p = emptyProgress();
    expect(p.schemaVersion).toBe(1);
    expect(Object.keys(p.lessons)).toHaveLength(0);
    expect(Object.keys(p.assessments)).toHaveLength(0);
    expect(p.skills).toHaveLength(0);
  });

  it("completes a lesson", () => {
    const p = completeLesson(emptyProgress(), "lesson-1", 1);
    expect(p.lessons["lesson-1"].completed).toBe(true);
    expect(p.lessons["lesson-1"].completedAt).toBeTruthy();
    expect(p.lessons["lesson-1"].contentVersion).toBe(1);
  });

  it("completing a lesson is idempotent", () => {
    const p1 = completeLesson(emptyProgress(), "lesson-1", 1);
    const p2 = completeLesson(p1, "lesson-1", 1);
    expect(p2.lessons["lesson-1"].completedAt).toBe(p1.lessons["lesson-1"].completedAt);
  });

  it("completes individual sections", () => {
    const p = completeLessonSection(emptyProgress(), "lesson-1", 0, 1);
    expect(p.lessons["lesson-1"].completedSections).toEqual([0]);
    const p2 = completeLessonSection(p, "lesson-1", 2, 1);
    expect(p2.lessons["lesson-1"].completedSections).toEqual([0, 2]);
  });

  it("section completion is idempotent", () => {
    const p1 = completeLessonSection(emptyProgress(), "lesson-1", 0, 1);
    const p2 = completeLessonSection(p1, "lesson-1", 0, 1);
    expect(p2.lessons["lesson-1"].completedSections).toEqual([0]);
  });

  it("records assessment attempts", () => {
    const p = recordAssessmentAttempt(
      emptyProgress(),
      "assess-1",
      85,
      [{ itemId: "q1", correct: true }, { itemId: "q2", correct: false }],
      70,
    );
    expect(p.assessments["assess-1"].attempts).toHaveLength(1);
    expect(p.assessments["assess-1"].bestScore).toBe(85);
    expect(p.assessments["assess-1"].passed).toBe(true);
    expect(p.assessments["assess-1"].passedAt).toBeTruthy();
  });

  it("tracks best score across attempts", () => {
    let p = recordAssessmentAttempt(emptyProgress(), "assess-1", 60, [], 70);
    expect(p.assessments["assess-1"].passed).toBe(false);
    p = recordAssessmentAttempt(p, "assess-1", 85, [], 70);
    expect(p.assessments["assess-1"].bestScore).toBe(85);
    expect(p.assessments["assess-1"].passed).toBe(true);
    expect(p.assessments["assess-1"].attempts).toHaveLength(2);
  });

  it("awards and updates skills", () => {
    const p1 = awardSkill(emptyProgress(), "cad-modeler", "CAD Modeler", "lesson-1", 50);
    expect(p1.skills).toHaveLength(1);
    expect(p1.skills[0].proficiency).toBe(50);

    const p2 = awardSkill(p1, "cad-modeler", "CAD Modeler", "lesson-2", 80);
    expect(p2.skills).toHaveLength(1);
    expect(p2.skills[0].proficiency).toBe(80);
    expect(p2.skills[0].evidenceIds).toEqual(["lesson-1", "lesson-2"]);
  });

  it("serializes and parses round-trip", () => {
    let p = completeLesson(emptyProgress(), "lesson-1", 1);
    p = recordAssessmentAttempt(p, "assess-1", 90, [], 70);
    p = awardSkill(p, "cad-modeler", "CAD Modeler", "lesson-1", 90);

    const serialized = serializeLearnProgress(p);
    const parsed = parseLearnProgress(serialized);

    expect(parsed.lessons["lesson-1"].completed).toBe(true);
    expect(parsed.assessments["assess-1"].bestScore).toBe(90);
    expect(parsed.skills[0].skillId).toBe("cad-modeler");
    expect(parsed.skills[0].proficiency).toBe(90);
  });

  it("treats corrupt persisted state as empty progress", () => {
    const fallback = (raw: string) => {
      const p = parseLearnProgress(raw);
      // Timestamps are generated at parse time — compare structure, not exact timestamps.
      expect(p.schemaVersion).toBe(1);
      expect(Object.keys(p.lessons)).toHaveLength(0);
      expect(Object.keys(p.assessments)).toHaveLength(0);
      expect(p.skills).toHaveLength(0);
    };
    fallback("not json");
    fallback("null");
    fallback("42");
  });
});
