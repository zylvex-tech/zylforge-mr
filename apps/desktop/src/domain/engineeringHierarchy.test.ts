import { describe, expect, it } from "vitest";
import {
  CAPABILITY_STATUS_LABEL,
  HIERARCHY_PATH,
  LEVEL_METADATA,
  featuresVisibleFor,
  levelsVisibleFor,
  statusForLevel,
} from "./engineeringHierarchy";

describe("Engineering Command Center information hierarchy", () => {
  it("defines the authoritative project-to-edge hierarchy in order", () => {
    expect(HIERARCHY_PATH).toEqual(["project", "model", "body", "solid", "face", "edge"]);
  });

  it("does not mark child topology live beneath absent project/model parents", () => {
    expect(statusForLevel("solid")).toBe("coming-online");
    expect(statusForLevel("face")).toBe("coming-online");
    expect(statusForLevel("edge")).toBe("coming-online");
    expect(statusForLevel("body")).toBe("coming-online");
    expect(statusForLevel("project")).toBe("coming-online");
    expect(statusForLevel("model")).toBe("coming-online");
  });

  it("exposes the full lifecycle vocabulary", () => {
    expect(Object.keys(CAPABILITY_STATUS_LABEL).sort()).toEqual([
      "coming-online",
      "future",
      "live",
      "not-connected",
      "planned",
    ]);
  });

  it("gives guided learners simplified terms", () => {
    expect(LEVEL_METADATA.face.guidedLabel).toBe("Surface");
    expect(LEVEL_METADATA.edge.guidedLabel).toBe("Line");
    expect(LEVEL_METADATA.face.label).toBe("Face");
    expect(LEVEL_METADATA.edge.label).toBe("Edge");
  });

  it("is one platform: guided and professional/expert are presentations, not three apps", () => {
    // The same underlying hierarchy drives every level; only visibility differs.
    expect(levelsVisibleFor("guided")).toEqual(["project", "model"]);
    expect(levelsVisibleFor("professional")).toEqual(HIERARCHY_PATH);
    expect(levelsVisibleFor("expert")).toEqual(HIERARCHY_PATH);
  });

  it("progressively discloses contextual features by experience level", () => {
    const guided = featuresVisibleFor("guided");
    expect(guided).toEqual({
      modelTree: true,
      properties: false,
      validation: false,
      measurements: false,
      constraints: false,
      diagnostics: false,
      aiTools: false,
      advancedCommands: false,
      explanation: true,
    });

    const professional = featuresVisibleFor("professional");
    expect(professional.advancedCommands).toBe(true);
    expect(professional.explanation).toBe(false);
    expect(professional.properties).toBe(true);
    expect(professional.validation).toBe(true);
    expect(professional.measurements).toBe(true);
    expect(professional.constraints).toBe(false);
    expect(professional.aiTools).toBe(false);

    const expert = featuresVisibleFor("expert");
    expect(expert.constraints).toBe(true);
    expect(expert.diagnostics).toBe(true);
    expect(expert.aiTools).toBe(true);
    expect(expert.advancedCommands).toBe(true);
  });

  it("does not encode authorization into experience presentation", () => {
    // Every experience level still exposes the same core surface (model tree).
    expect(featuresVisibleFor("guided").modelTree).toBe(true);
    expect(featuresVisibleFor("professional").modelTree).toBe(true);
    expect(featuresVisibleFor("expert").modelTree).toBe(true);
    // A guided learner is never denied the model tree — only extra regions are hidden.
    expect(levelsVisibleFor("guided")).toContain("model");
  });
});
