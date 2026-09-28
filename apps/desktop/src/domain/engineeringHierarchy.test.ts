import { describe, expect, it } from "vitest";
import type { ShapeResult } from "../components/engineering/geometry-contract";
import {
  CAPABILITY_STATUS_LABEL,
  HIERARCHY_PATH,
  LEVEL_METADATA,
  detailForLevel,
  featuresVisibleFor,
  levelsVisibleFor,
  statusForLevel,
  validationChecks,
} from "./engineeringHierarchy";

/** Partial shape fixture — only the fields validation/detail logic reads. */
const SHAPE = {
  source_file: "C:\\parts\\crank.step",
  volume_mm3: 1234.5,
  area_mm2: 678.9,
  is_valid: true,
  is_watertight: true,
  face_count: 12,
  edge_count: 24,
  topology: {
    edge_incidence_checked: true,
    boundary_edge_count: 0,
    non_manifold_edge_count: 0,
    invalid_reference_count: 0,
    closed_shell: true,
    orientation_consistency: "consistent",
  },
} as unknown as ShapeResult;

describe("Engineering Command Center information hierarchy", () => {
  it("defines the authoritative project-to-edge hierarchy in order", () => {
    expect(HIERARCHY_PATH).toEqual(["project", "model", "body", "solid", "face", "edge"]);
  });

  it("marks OCCT-backed levels live and unbacked ownership levels coming-online", () => {
    // solid/face/edge are backed by real OCCT data (measured aggregate plus
    // per-entity topology): these are the surfaces the coming-online build
    // wired up. project/model/body have no persisted backend and must not
    // advertise LIVE even when child data exists.
    expect(statusForLevel("solid")).toBe("live");
    expect(statusForLevel("face")).toBe("live");
    expect(statusForLevel("edge")).toBe("live");
    expect(statusForLevel("body")).toBe("coming-online");
    expect(statusForLevel("project")).toBe("coming-online");
    expect(statusForLevel("model")).toBe("coming-online");
  });

  it("reports hierarchy detail from the loaded shape only — no fabricated data", () => {
    expect(detailForLevel("face", null)).toBe("no model loaded");
    expect(detailForLevel("edge", null)).toBe("no model loaded");
    expect(detailForLevel("solid", null)).toContain("load a STEP file");
    expect(detailForLevel("project", null)).toBe("no project store yet");
    expect(detailForLevel("body", null)).toBe("per-body breakdown not exposed yet");
    expect(detailForLevel("face", SHAPE)).toBe("12 faces");
    expect(detailForLevel("edge", SHAPE)).toBe("24 edges");
    expect(detailForLevel("model", SHAPE)).toBe("loaded: crank.step");
    expect(detailForLevel("solid", SHAPE)).toContain("watertight");
  });

  it("derives validation checks only from OCCT shape evidence", () => {
    const checks = validationChecks(SHAPE);
    expect(checks.length).toBeGreaterThanOrEqual(10);
    expect(checks.every((check) => check.verdict === "pass")).toBe(true);
    const byLabel = Object.fromEntries(checks.map((check) => [check.label, check]));
    expect(byLabel["Boundary edges = 0"].detail).toBe("0 boundary edges");
    // The kernel's own wording: connectivity, never an outward-normals claim.
    expect(byLabel["Orientation connectivity"].detail).toContain("not outward normals");

    const broken = {
      ...SHAPE,
      is_watertight: false,
      topology: {
        ...SHAPE.topology,
        boundary_edge_count: 3,
        closed_shell: false,
        orientation_consistency: "inconsistent",
      },
    } as unknown as ShapeResult;
    const brokenChecks = validationChecks(broken);
    expect(brokenChecks.find((c) => c.label === "Watertight (closed manifold)")?.verdict).toBe("fail");
    expect(brokenChecks.find((c) => c.label === "Boundary edges = 0")?.verdict).toBe("fail");
    expect(brokenChecks.find((c) => c.label === "Closed shell")?.verdict).toBe("fail");
    expect(brokenChecks.find((c) => c.label === "Orientation connectivity")?.verdict).toBe("fail");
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
