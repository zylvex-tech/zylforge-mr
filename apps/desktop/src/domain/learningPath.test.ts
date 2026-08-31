import { describe, expect, it } from "vitest";
import {
  CAPABILITY_STATUS_LABEL,
  LEARNING_PATH_METADATA,
  LEARNING_PATH_STEPS,
  PRESENTATION_MODES,
  PRESENTATION_MODE_AVAILABILITY,
  labelForStep,
  presentationForRole,
  type LearningPathStep,
} from "./learningPath";

describe("Education learning path", () => {
  it("declares the full course-to-assessment path in order", () => {
    expect(LEARNING_PATH_STEPS).toEqual([
      "course",
      "concept",
      "engineering-object",
      "3d-model",
      "experiment",
      "observation",
      "analysis",
      "assessment",
    ]);
  });

  it("labels only the 3D model step live and everything else honestly", () => {
    const liveSteps = LEARNING_PATH_STEPS.filter(
      (step) => LEARNING_PATH_METADATA[step].status === "live",
    );
    expect(liveSteps).toEqual(["3d-model"]);

    // No step is left unlabelled and every step uses the shared vocabulary.
    for (const step of LEARNING_PATH_STEPS) {
      expect(CAPABILITY_STATUS_LABEL[LEARNING_PATH_METADATA[step].status]).toBeTruthy();
    }
  });

  it("gives guided learners simplified step terminology", () => {
    expect(labelForStep("concept", "guided")).toBe("Idea");
    expect(labelForStep("concept", "professional")).toBe("Concept");
    expect(labelForStep("experiment", "guided")).toBe("Try it");
    expect(labelForStep("observation", "guided")).toBe("What happened");
    expect(labelForStep("assessment", "guided")).toBe("Check your learning");
  });

  it("differentiates student and lecturer presentation without changing capabilities", () => {
    const student = presentationForRole("student");
    expect(student.heading).toBe("Learning");
    expect(student.path).toEqual(LEARNING_PATH_STEPS);

    const lecturer = presentationForRole("lecturer");
    expect(lecturer.heading).toBe("Teaching");
    // Lecturers still reach the same core path; their view emphasises authoring.
    expect(lecturer.path).toContain("3d-model");
    expect(lecturer.path).toContain("assessment");
  });

  it("treats presetation modes as architectural, not fabricated XR buttons", () => {
    expect(PRESENTATION_MODES).toEqual(["desktop", "web", "xr"]);
    expect(PRESENTATION_MODE_AVAILABILITY.desktop.availability).toBe("implemented");
    expect(PRESENTATION_MODE_AVAILABILITY.web.availability).toBe("implemented");
    // XR is explicitly architectural — not implemented, not a working button.
    expect(PRESENTATION_MODE_AVAILABILITY.xr.availability).toBe("architectural");
  });

  it("never lets a step beyond the 3D model claim live data", () => {
    const steps: LearningPathStep[] = [...LEARNING_PATH_STEPS];
    const modelIndex = steps.indexOf("3d-model");
    for (let i = 0; i < steps.length; i++) {
      const status = LEARNING_PATH_METADATA[steps[i]].status;
      if (i === modelIndex) {
        expect(status).toBe("live");
      } else {
        expect(status).not.toBe("live");
      }
    }
  });
});