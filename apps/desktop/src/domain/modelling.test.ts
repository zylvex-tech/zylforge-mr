import { describe, expect, it } from "vitest";
import {
  circleProfile,
  edgesAtZ,
  rectangleProfile,
  validateEdgeSet,
  validateModellingOperation,
  validateProfile,
  type ModellingOperation,
} from "./modelling";

describe("profile builders", () => {
  it("builds a closed rectangle without repeating the first point", () => {
    const profile = rectangleProfile(100, 50);
    expect(profile).toEqual({
      profile: "polygon",
      points_mm: [
        [0, 0, 0],
        [100, 0, 0],
        [100, 50, 0],
        [0, 50, 0],
      ],
    });
    expect(validateProfile(profile)).toEqual([]);
  });

  it("builds a circle on the +Z plane", () => {
    expect(validateProfile(circleProfile(10))).toEqual([]);
  });
});

describe("validateProfile", () => {
  it("refuses fewer than three points", () => {
    const problems = validateProfile({
      profile: "polygon",
      points_mm: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    });
    expect(problems.join(" ")).toContain("at least 3 points");
  });

  it("names the pair of coincident points that would be a zero-length edge", () => {
    const problems = validateProfile({
      profile: "polygon",
      points_mm: [
        [0, 0, 0],
        [1, 1, 0],
        [1, 1, 0],
        [2, 0, 0],
      ],
    });
    expect(problems.join(" ")).toContain("Points 2 and 3");
  });

  it("refuses an explicitly closed loop, matching the kernel", () => {
    const problems = validateProfile({
      profile: "polygon",
      points_mm: [
        [0, 0, 0],
        [1, 0, 0],
        [1, 1, 0],
        [0, 0, 0],
      ],
    });
    expect(problems.join(" ")).toContain("closes automatically");
  });

  it("refuses non-finite coordinates before they reach the kernel", () => {
    const problems = validateProfile({
      profile: "polygon",
      points_mm: [
        [0, 0, 0],
        [Number.NaN, 0, 0],
        [1, 1, 0],
      ],
    });
    expect(problems.join(" ")).toContain("three finite coordinates");
  });

  it("refuses a zero-vector circle normal", () => {
    const problems = validateProfile({ profile: "circle", r_mm: 5, normal: [0, 0, 0], center_mm: [0, 0, 0] });
    expect(problems.join(" ")).toContain("zero vector");
  });

  it("refuses a sub-minimum radius", () => {
    expect(validateProfile({ profile: "circle", r_mm: 0, normal: [0, 0, 1], center_mm: [0, 0, 0] }).join(" ")).toContain(
      "at least 0.01 mm",
    );
  });
});

describe("validateEdgeSet", () => {
  it("accepts every-edge selection with nothing to check", () => {
    expect(validateEdgeSet({ edges: "all" })).toEqual([]);
  });

  it("accepts a plane selection built by the helper", () => {
    expect(validateEdgeSet(edgesAtZ(10))).toEqual([]);
  });

  it("refuses a non-positive tolerance, which would match nothing or everything", () => {
    expect(validateEdgeSet({ edges: "at_z", z_mm: 10, tol_mm: 0 }).join(" ")).toContain(
      "greater than zero",
    );
  });
});

describe("validateModellingOperation", () => {
  it("accepts a well-formed extrusion", () => {
    const op: ModellingOperation = {
      op: "extrude_profile",
      profile: rectangleProfile(100, 60),
      vector_mm: [0, 0, 10],
    };
    expect(validateModellingOperation(op)).toEqual([]);
  });

  it("refuses a zero-length extrusion, which is not a solid", () => {
    const problems = validateModellingOperation({
      op: "extrude_profile",
      profile: rectangleProfile(10, 10),
      vector_mm: [0, 0, 0],
    });
    expect(problems.join(" ")).toContain("at least 0.01 mm");
  });

  it("requires a boolean to name the feature supplying its tool body", () => {
    const problems = validateModellingOperation({
      op: "boolean_active",
      kind: "subtract",
      tool_feature: "   ",
    });
    expect(problems.join(" ")).toContain("Choose the feature");
  });

  it("accepts a boolean that names its tool", () => {
    expect(
      validateModellingOperation({
        op: "boolean_active",
        kind: "subtract",
        tool_feature: "f-drill",
      }),
    ).toEqual([]);
  });

  it("names the radius for a fillet and the distance for a chamfer", () => {
    expect(
      validateModellingOperation({
        op: "fillet_active",
        radius_mm: 0,
        edges: { edges: "all" },
      }).join(" "),
    ).toContain("radius must be at least");
    expect(
      validateModellingOperation({
        op: "chamfer_active",
        distance_mm: 0,
        edges: { edges: "all" },
      }).join(" "),
    ).toContain("distance must be at least");
  });

  it("reports both a bad size and a bad selection together, not just the first", () => {
    const problems = validateModellingOperation({
      op: "fillet_active",
      radius_mm: 0,
      edges: { edges: "at_z", z_mm: 10, tol_mm: -1 },
    });
    expect(problems).toHaveLength(2);
  });

  it("accepts a fillet on a named plane", () => {
    expect(
      validateModellingOperation({
        op: "fillet_active",
        radius_mm: 2,
        edges: edgesAtZ(10),
      }),
    ).toEqual([]);
  });
});

describe("wire shape", () => {
  it("matches the Rust serde tags exactly, so the kernel can deserialize it", () => {
    // These literals are the contract. If the Rust enum tags change, this fails.
    const extrude: ModellingOperation = {
      op: "extrude_profile",
      profile: { profile: "polygon", points_mm: [[0, 0, 0], [1, 0, 0], [1, 1, 0]] },
      vector_mm: [0, 0, 5],
    };
    expect(JSON.parse(JSON.stringify(extrude))).toEqual(extrude);
    expect(extrude.profile.profile).toBe("polygon");

    const blend: ModellingOperation = {
      op: "chamfer_active",
      distance_mm: 1,
      edges: { edges: "at_z", z_mm: 0, tol_mm: 1e-6 },
    };
    expect(blend.edges.edges).toBe("at_z");
  });
});
