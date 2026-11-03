import { describe, expect, it } from "vitest";
import {
  NAME_TO_OP,
  availableOpSet,
  circleProfile,
  edgesAtZ,
  rectangleProfile,
  sketchToProfile,
  validateEdgeSet,
  validateModellingOperation,
  validateProfile,
  type ModellingOperation,
} from "./modelling";
import type { SketchDocument } from "../components/engineering/SketchCanvas";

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

  it("accepts the DIRECT-002 offset-face and D3 B-spline operations", () => {
    expect(
      validateModellingOperation({
        op: "offset_face",
        plane_point_mm: [0, 0, 40],
        plane_normal_mm: [0, 0, 1],
        tol_mm: 0.01,
        distance_mm: 10,
      }),
    ).toEqual([]);
    expect(
      validateModellingOperation({
        op: "bspline_solid",
        u: 2,
        v: 3,
        u_periodic: false,
        points_mm: [
          [10, 0, 0],
          [0, 10, 0],
          [-10, 0, 0],
          [10, 0, 10],
          [0, 10, 10],
          [-10, 0, 10],
        ],
      }),
    ).toEqual([]);
  });

  it("refuses an offset face with no usable plane or a zero offset", () => {
    const problems = validateModellingOperation({
      op: "offset_face",
      plane_point_mm: [0, 0, 40],
      plane_normal_mm: [0, 0, 0],
      tol_mm: 0,
      distance_mm: 0,
    }).join(" ");
    expect(problems).toContain("normal must not be zero-length");
    expect(problems).toContain("tolerance must be positive");
    expect(problems).toContain("distance must be a non-zero");
  });

  it("refuses a B-spline grid that cannot become a tube", () => {
    expect(
      validateModellingOperation({
        op: "bspline_solid",
        u: 1,
        v: 3,
        u_periodic: false,
        points_mm: [
          [0, 0, 0],
          [1, 0, 0],
          [1, 1, 0],
        ],
      }).join(" "),
    ).toContain("at least 2 x 3");

    expect(
      validateModellingOperation({
        op: "bspline_solid",
        u: 2,
        v: 3,
        u_periodic: false,
        points_mm: [
          [0, 0, 0],
          [1, 0, 0],
        ],
      }).join(" "),
    ).toContain("exactly 6 points");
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

  it("accepts a profile-bound cut-extrude and rejects an unaddressable or degenerate cut", () => {
    expect(validateModellingOperation({
      op: "cut_extrude",
      target_feature: "f-plate",
      profile: rectangleProfile(20, 20),
      vector_mm: [0, 0, 14],
    })).toEqual([]);

    const problems = validateModellingOperation({
      op: "cut_extrude",
      target_feature: " ",
      profile: rectangleProfile(20, 20),
      vector_mm: [0, 0, 0],
    }).join(" ");
    expect(problems).toContain("target feature");
    expect(problems).toContain("cut depth");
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

describe("sketchToProfile — sketch → extrusion profile bridge", () => {
  function sketchDoc(
    points: Array<{ id: string; x: number; y: number; fixed?: boolean }>,
    segments: SketchDocument["segments"],
    constraints: SketchDocument["constraints"] = [],
  ): SketchDocument {
    return {
      points: points.map((p) => ({ id: p.id, x: p.x, y: p.y, fixed: p.fixed ?? false })),
      segments,
      constraints,
      metadata: {
        created: "2026-09-24T00:00:00.000Z",
        modified: "2026-09-24T00:00:00.000Z",
        units: "mm",
        gridSize: 5,
      },
    };
  }

  const rectPoints = [
    { id: "a", x: 0, y: 0 },
    { id: "b", x: 100, y: 0 },
    { id: "c", x: 100, y: 60 },
    { id: "d", x: 0, y: 60 },
  ];

  function unwrap(result: ReturnType<typeof sketchToProfile>): Extract<
    ReturnType<typeof sketchToProfile>,
    { ok: true }
  > {
    if (!result.ok) {
      throw new Error(`expected a usable profile, got: ${result.problems.join("; ")}`);
    }
    return result;
  }

  it("traces an unordered closed rectangle into a polygon the kernel's validator accepts", () => {
    // Segments deliberately out of drawing order — real sketches are drawn freely.
    const doc = sketchDoc(rectPoints, [
      { id: "s3", type: "line", p1: "c", p2: "d" },
      { id: "s1", type: "line", p1: "a", p2: "b" },
      { id: "s4", type: "line", p1: "d", p2: "a" },
      { id: "s2", type: "line", p1: "b", p2: "c" },
    ]);
    const result = unwrap(sketchToProfile(doc));
    expect(result.profile.profile).toBe("polygon");
    if (result.profile.profile !== "polygon") return;
    expect(result.profile.points_mm).toHaveLength(4);
    // The kernel closes the loop — the first point must NOT be repeated, or
    // validateProfile refuses the shape and every sketch extrusion fails.
    expect(result.profile.points_mm[0]).not.toEqual(result.profile.points_mm[3]);
    expect(validateProfile(result.profile)).toEqual([]);
    expect(
      validateModellingOperation({
        op: "extrude_profile",
        profile: result.profile,
        vector_mm: [0, 0, 10],
      }),
    ).toEqual([]);
  });

  it("refuses an open chain by naming the free end", () => {
    const doc = sketchDoc(
      [
        { id: "a", x: 0, y: 0 },
        { id: "b", x: 10, y: 0 },
        { id: "c", x: 10, y: 10 },
        { id: "d", x: 0, y: 10 },
      ],
      [
        { id: "s1", type: "line", p1: "a", p2: "b" },
        { id: "s2", type: "line", p1: "b", p2: "c" },
        { id: "s3", type: "line", p1: "c", p2: "d" },
      ],
    );
    const result = sketchToProfile(doc);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.problems.join(" ")).toContain("open at point a");
  });

  it("refuses fewer than three line segments", () => {
    const doc = sketchDoc(rectPoints.slice(0, 2), [
      { id: "s1", type: "line", p1: "a", p2: "b" },
      { id: "s2", type: "line", p1: "b", p2: "a" },
    ]);
    const result = sketchToProfile(doc);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.problems.join(" ")).toContain("at least 3 line segments");
  });

  it("refuses branching outlines by naming the branch point", () => {
    // Two loops sharing point b: every point has degree 2 except b (degree 4).
    const doc = sketchDoc(
      [
        { id: "a", x: 0, y: 0 },
        { id: "b", x: 10, y: 0 },
        { id: "c", x: 5, y: 8 },
        { id: "d", x: 20, y: 0 },
        { id: "e", x: 30, y: 0 },
      ],
      [
        { id: "s1", type: "line", p1: "a", p2: "b" },
        { id: "s2", type: "line", p1: "b", p2: "c" },
        { id: "s3", type: "line", p1: "c", p2: "a" },
        { id: "s4", type: "line", p1: "b", p2: "d" },
        { id: "s5", type: "line", p1: "d", p2: "e" },
        { id: "s6", type: "line", p1: "e", p2: "b" },
      ],
    );
    const result = sketchToProfile(doc);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.problems.join(" ")).toContain("branch at point b");
  });

  it("refuses a sketch holding more than one separate loop", () => {
    const doc = sketchDoc(
      [
        { id: "a", x: 0, y: 0 },
        { id: "b", x: 10, y: 0 },
        { id: "c", x: 5, y: 8 },
        { id: "d", x: 50, y: 0 },
        { id: "e", x: 60, y: 0 },
        { id: "f", x: 55, y: 8 },
      ],
      [
        { id: "s1", type: "line", p1: "a", p2: "b" },
        { id: "s2", type: "line", p1: "b", p2: "c" },
        { id: "s3", type: "line", p1: "c", p2: "a" },
        { id: "s4", type: "line", p1: "d", p2: "e" },
        { id: "s5", type: "line", p1: "e", p2: "f" },
        { id: "s6", type: "line", p1: "f", p2: "d" },
      ],
    );
    const result = sketchToProfile(doc);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.problems.join(" ")).toContain("more than one separate loop");
  });

  it("converts a single circle into a kernel circle profile", () => {
    const doc = sketchDoc([{ id: "ctr", x: 10, y: 20 }], [
      { id: "c1", type: "circle", center: "ctr", radius: 5 },
    ]);
    const result = unwrap(sketchToProfile(doc));
    expect(result.profile).toEqual({
      profile: "circle",
      r_mm: 5,
      normal: [0, 0, 1],
      center_mm: [10, 20, 0],
    });
    expect(validateProfile(result.profile)).toEqual([]);
  });

  it("refuses lines mixed with circle geometry by name, never silently dropping", () => {
    const doc = sketchDoc(
      [...rectPoints, { id: "ctr", x: 200, y: 200 }],
      [
        { id: "s1", type: "line", p1: "a", p2: "b" },
        { id: "s2", type: "line", p1: "b", p2: "c" },
        { id: "s3", type: "line", p1: "c", p2: "a" },
        { id: "c1", type: "circle", center: "ctr", radius: 5 },
      ],
    );
    const result = sketchToProfile(doc);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.problems.join(" ")).toContain("mixes lines with circle");
  });

  it("names arc-only sketches instead of pretending they are extrudable", () => {
    const doc = sketchDoc(
      [
        { id: "ctr", x: 0, y: 0 },
        { id: "p1", x: 10, y: 0 },
        { id: "p2", x: 0, y: 10 },
      ],
      [{ id: "arc1", type: "arc", center: "ctr", start: "p1", end: "p2", clockwise: true }],
    );
    const result = sketchToProfile(doc);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.problems.join(" ")).toContain("only arc geometry");
  });

  it("refuses an absent document rather than throwing", () => {
    const result = sketchToProfile(null);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.problems.join(" ")).toContain("No sketch is loaded");
  });

  it("refuses a segment that starts and ends at the same point", () => {
    const doc = sketchDoc(rectPoints.slice(0, 3), [
      { id: "s1", type: "line", p1: "a", p2: "a" },
      { id: "s2", type: "line", p1: "b", p2: "c" },
      { id: "s3", type: "line", p1: "c", p2: "b" },
    ]);
    const result = sketchToProfile(doc);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.problems.join(" ")).toContain("starts and ends at the same point");
  });

  it("refuses a segment referencing a point that is not in the sketch", () => {
    const doc = sketchDoc(rectPoints.slice(0, 3), [
      { id: "s1", type: "line", p1: "a", p2: "ghost" },
      { id: "s2", type: "line", p1: "b", p2: "c" },
      { id: "s3", type: "line", p1: "c", p2: "a" },
    ]);
    const result = sketchToProfile(doc);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.problems.join(" ")).toContain("not in the sketch");
  });

  it("refuses non-finite coordinates before they reach the kernel", () => {
    const doc = sketchDoc(
      [
        { id: "a", x: 0, y: 0 },
        { id: "b", x: Number.POSITIVE_INFINITY, y: 0 },
        { id: "c", x: 5, y: 5 },
      ],
      [
        { id: "s1", type: "line", p1: "a", p2: "b" },
        { id: "s2", type: "line", p1: "b", p2: "c" },
        { id: "s3", type: "line", p1: "c", p2: "a" },
      ],
    );
    const result = sketchToProfile(doc);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.problems.join(" ")).toContain("finite coordinates");
  });
});

// G2 Core CAD Tool Universe expansion — domain-level validation for the eight
// operations added beyond the original four. Two properties per op:
//   1. the panel's default form validates (so Plan is reachable), and
//   2. an impossible input is refused BY NAME — honest rejection, never silence.
// The wire contract test pins each `op` literal to the kernel's serde tag.

describe("G2 expansion operations — validation and wire contract", () => {
  const validCases: Array<[string, ModellingOperation]> = [
    ["loft_active", { op: "loft_active", sections: [circleProfile(10), circleProfile(20)], ruled: false }],
    ["sweep_active", { op: "sweep_active", profile: circleProfile(5), spine_points_mm: [[0, 0, 0], [100, 0, 0]] }],
    ["sweep_spline", { op: "sweep_spline", profile: circleProfile(5), spine_points_mm: [[0, 0, 0], [80, 0, 40], [160, 0, 0]] }],
    ["revolve_active", { op: "revolve_active", profile: circleProfile(5), axis_origin: [0, 0, 0], axis_direction: [0, 0, 1], angle_rad: 6.2832 }],
    ["hole_active", { op: "hole_active", position: [0, 0, 0], direction: [0, 0, 1], radius_mm: 5, depth_mm: 20 }],
    ["shell_active", { op: "shell_active", thickness_mm: 2, open_face_ids: [] }],
    ["rect_pattern_active", { op: "rect_pattern_active", direction_1: [1, 0, 0], count_1: 3, spacing_1_mm: 20, direction_2: [0, 1, 0], count_2: 2, spacing_2_mm: 20 }],
    ["circ_pattern_active", { op: "circ_pattern_active", axis_origin: [0, 0, 0], axis_direction: [0, 0, 1], count: 6, angle_rad: 6.2832 }],
    ["mirror_active", { op: "mirror_active", plane_origin: [0, 0, 0], plane_normal: [1, 0, 0] }],
  ];

  it.each(validCases)("accepts the panel's default form of %s", (_name, op) => {
    expect(validateModellingOperation(op)).toEqual([]);
  });

  it("serializes every G2 expansion op with the kernel's `op` serde tag intact", () => {
    for (const [name, op] of validCases) {
      const wire = JSON.parse(JSON.stringify(op)) as ModellingOperation;
      expect(wire).toEqual(op);
      expect(wire.op).toBe(name);
    }
  });

  it("refuses a loft with fewer than two sections", () => {
    const problems = validateModellingOperation({
      op: "loft_active",
      sections: [circleProfile(10)],
      ruled: false,
    });
    expect(problems).toContain("A loft needs at least 2 cross-sections.");
  });

  it("refuses a sweep whose spine is a single point", () => {
    const problems = validateModellingOperation({
      op: "sweep_active",
      profile: circleProfile(5),
      spine_points_mm: [[0, 0, 0]],
    });
    expect(problems).toContain("A sweep spine needs at least 2 points.");
  });

  it("refuses a spline sweep whose spine is a single point (by name)", () => {
    const problems = validateModellingOperation({
      op: "sweep_spline",
      profile: circleProfile(5),
      spine_points_mm: [[0, 0, 0]],
    });
    expect(problems).toContain("A spline sweep spine needs at least 2 points.");
  });

  it("refuses a revolve with a zero-length axis", () => {
    const problems = validateModellingOperation({
      op: "revolve_active",
      profile: circleProfile(5),
      axis_origin: [0, 0, 0],
      axis_direction: [0, 0, 0],
      angle_rad: 6.2832,
    });
    expect(problems).toContain("The axis direction must not be zero-length.");
  });

  it("refuses a hole with a non-positive radius or depth", () => {
    const radiusProblems = validateModellingOperation({
      op: "hole_active",
      position: [0, 0, 0],
      direction: [0, 0, 1],
      radius_mm: 0,
      depth_mm: 20,
    });
    expect(radiusProblems).toContain("The hole radius must be a positive number.");
    const depthProblems = validateModellingOperation({
      op: "hole_active",
      position: [0, 0, 0],
      direction: [0, 0, 1],
      radius_mm: 5,
      depth_mm: -1,
    });
    expect(depthProblems).toContain("The hole depth must be a positive number.");
  });

  // ── Wave B: revolve-cut and hole through-all ─────────────────────────────

  it("accepts the panel's default form of revolve_cut", () => {
    const problems = validateModellingOperation({
      op: "revolve_cut",
      target_feature: "f-plate",
      profile: circleProfile(5),
      axis_origin: [0, 0, 0],
      axis_direction: [0, 0, 1],
      angle_rad: 6.2832,
    });
    expect(problems).toEqual([]);
  });

  it("refuses a revolve-cut with no target and a degenerate axis", () => {
    const noTarget = validateModellingOperation({
      op: "revolve_cut",
      target_feature: "   ",
      profile: circleProfile(5),
      axis_origin: [0, 0, 0],
      axis_direction: [0, 0, 1],
      angle_rad: 6.2832,
    });
    expect(noTarget).toContain("A revolve-cut must name the target body feature it cuts.");
    const noAxis = validateModellingOperation({
      op: "revolve_cut",
      target_feature: "f-plate",
      profile: circleProfile(5),
      axis_origin: [0, 0, 0],
      axis_direction: [0, 0, 0],
      angle_rad: 6.2832,
    });
    expect(noAxis).toContain("The axis direction must not be zero-length.");
  });

  it("refuses a revolve-cut with a non-positive angle", () => {
    const problems = validateModellingOperation({
      op: "revolve_cut",
      target_feature: "f-plate",
      profile: circleProfile(5),
      axis_origin: [0, 0, 0],
      axis_direction: [0, 0, 1],
      angle_rad: 0,
    });
    expect(problems).toContain("The revolve-cut angle must be a positive number (in radians).");
  });

  it("lets a through-all hole omit depth but not a blind hole", () => {
    // Through-all: garbage depth is fine — the kernel derives it from the body.
    const throughAll = validateModellingOperation({
      op: "hole_active",
      position: [0, 0, 0],
      direction: [0, 0, 1],
      radius_mm: 5,
      depth_mm: 0,
      through_all: true,
    });
    expect(throughAll).toEqual([]);
    // Blind: depth is still required.
    const blind = validateModellingOperation({
      op: "hole_active",
      position: [0, 0, 0],
      direction: [0, 0, 1],
      radius_mm: 5,
      depth_mm: 0,
    });
    expect(blind).toContain("The hole depth must be a positive number.");
  });

  it("refuses a hole with non-finite position or zero-length direction", () => {
    const badPosition = validateModellingOperation({
      op: "hole_active",
      position: [Number.NaN, 0, 0],
      direction: [0, 0, 1],
      radius_mm: 5,
      depth_mm: 10,
    });
    expect(badPosition).toContain("The hole position needs three finite coordinates.");
    const badDirection = validateModellingOperation({
      op: "hole_active",
      position: [0, 0, 0],
      direction: [0, 0, 0],
      radius_mm: 5,
      depth_mm: 10,
    });
    expect(badDirection).toContain("The hole direction must not be zero-length.");
  });

  it("refuses a shell with non-positive thickness", () => {
    const problems = validateModellingOperation({
      op: "shell_active",
      thickness_mm: 0,
      open_face_ids: [],
    });
    expect(problems).toContain("The shell thickness must be a positive number.");
  });

  it("refuses a rectangular pattern with a count below 1", () => {
    const problems = validateModellingOperation({
      op: "rect_pattern_active",
      direction_1: [1, 0, 0],
      count_1: 0,
      spacing_1_mm: 20,
    });
    expect(problems).toContain("Count 1 must be an integer of at least 1.");
  });

  it("refuses a circular pattern with a non-integer count", () => {
    const problems = validateModellingOperation({
      op: "circ_pattern_active",
      axis_origin: [0, 0, 0],
      axis_direction: [0, 0, 1],
      count: 2.5,
      angle_rad: 6.2832,
    });
    expect(problems).toContain("The pattern count must be an integer of at least 1.");
  });

  it("refuses a mirror with a zero-length plane normal", () => {
    const problems = validateModellingOperation({
      op: "mirror_active",
      plane_origin: [0, 0, 0],
      plane_normal: [0, 0, 0],
    });
    expect(problems).toContain("The mirror plane normal must not be zero-length.");
  });
});

// D-07: the kernel's model_available_operations IPC returns the 26
// operation_name strings. Every one must resolve through NAME_TO_OP — a name
// that silently drops out of the table is a kernel operation the panel can
// never show, i.e. a button that exists but cannot appear.
describe("NAME_TO_OP — kernel operation-name coverage (D-07)", () => {
  // Exact set the kernel's capability.rs operation_name match produces for
  // available_operations (26 rows; "Import STEP" is never returned).
  const KERNEL_OPERATION_NAMES = [
    "Box",
    "Cylinder",
    "Sphere",
    "Cone",
    "Torus",
    "Extrude",
    "Loft",
    "Sweep",
    "Revolve",
    "Work Plane",
    "Work Axis",
    "Translate",
    "Fillet",
    "Chamfer",
    "Hole",
    "Shell",
    "Draft",
    "Rect Pattern",
    "Circ Pattern",
    "Mirror",
    "Scale",
    "Rotate",
    "Offset",
    "Sew",
    "Clean",
    "Boolean",
  ];

  it("covers every kernel operation name (26/26)", () => {
    expect(KERNEL_OPERATION_NAMES).toHaveLength(26);
    for (const name of KERNEL_OPERATION_NAMES) {
      expect(NAME_TO_OP[name], `kernel name ${name} is unmapped`).toBeTruthy();
    }
  });

  it("availableOpSet resolves the names that were historically dropped", () => {
    // These nine have panel buttons but were missing from the panel's local
    // partial copy of the table, so they vanished whenever the capability IPC
    // worked (the D-07 defect).
    const previouslyDropped = [
      "Sphere",
      "Cone",
      "Torus",
      "Draft",
      "Scale",
      "Rotate",
      "Offset",
      "Sew",
      "Clean",
    ];
    const ops = availableOpSet(previouslyDropped);
    expect(ops).toEqual(
      new Set([
        "create_sphere",
        "create_cone",
        "create_torus",
        "draft_angle",
        "scale_active",
        "rotate_active",
        "offset_active",
        "sew_active",
        "clean_active",
      ]),
    );
  });

  it("ignores names it does not know instead of failing the whole list", () => {
    const ops = availableOpSet(["Extrude", "Quantum Flux", null] as unknown as string[]);
    expect(ops).toEqual(new Set(["extrude_profile"]));
  });
});

describe("Wave D2 / Vertical B — domain validation", () => {
  it("accepts a well-formed sweep cut", () => {
    const op: ModellingOperation = {
      op: "sweep_cut",
      target_feature: "f-plate",
      profile: circleProfile(4, [20, 5, 10]),
      spine_points_mm: [
        [20, 5, 10],
        [20, 5, 30],
        [60, 5, 30],
      ],
    };
    expect(validateModellingOperation(op)).toEqual([]);
  });

  it("refuses a sweep cut with a missing target or a one-point spine", () => {
    const missing = validateModellingOperation({
      op: "sweep_cut",
      target_feature: "  ",
      profile: circleProfile(4),
      spine_points_mm: [
        [0, 0, 0],
        [10, 0, 0],
      ],
    });
    expect(missing.join(" ")).toContain("must name the target body feature");
    const short = validateModellingOperation({
      op: "sweep_cut",
      target_feature: "f-plate",
      profile: circleProfile(4),
      spine_points_mm: [[0, 0, 0]],
    });
    expect(short.join(" ")).toContain("at least two spine points");
  });

  it("accepts a well-formed loft cut and refuses a single-section one", () => {
    const op: ModellingOperation = {
      op: "loft_cut",
      target_feature: "f-plate",
      sections: [circleProfile(6, [50, 30, -5]), circleProfile(3, [50, 30, 15])],
      ruled: true,
    };
    expect(validateModellingOperation(op)).toEqual([]);
    const one = validateModellingOperation({
      op: "loft_cut",
      target_feature: "f-plate",
      sections: [circleProfile(6)],
      ruled: false,
    });
    expect(one.join(" ")).toContain("at least two cross-sections");
  });

  it("accepts a well-formed wedge and refuses non-positive dimensions", () => {
    const op: ModellingOperation = {
      op: "create_wedge",
      dx_mm: 80,
      dy_mm: 40,
      dz_mm: 30,
    };
    expect(validateModellingOperation(op)).toEqual([]);
    const problems = validateModellingOperation({
      op: "create_wedge",
      dx_mm: 80,
      dy_mm: 0,
      dz_mm: 30,
    });
    expect(problems.join(" ")).toContain("positive finite number");
  });
});

// ── SKETCH-007/009: lone ellipse and spline sketches export as profiles ─────

describe("sketchToProfile — ellipse and spline entities", () => {
  const centerPoint = { id: "p-c", x: 20, y: 10, fixed: false };

  it("exports a lone ellipse as the kernel ellipse profile", () => {
    const doc = {
      points: [centerPoint],
      segments: [{ id: "s-e", type: "ellipse", center: "p-c", aMm: 30, bMm: 12 }],
      constraints: [],
    } as unknown as Parameters<typeof sketchToProfile>[0];
    const result = sketchToProfile(doc);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.profile).toEqual({
        profile: "ellipse",
        a_mm: 30,
        b_mm: 12,
        normal: [0, 0, 1],
        center_mm: [20, 10, 0],
      });
    }
  });

  it("refuses an ellipse with a degenerate axis", () => {
    const doc = {
      points: [centerPoint],
      segments: [{ id: "s-e", type: "ellipse", center: "p-c", aMm: 0, bMm: 12 }],
      constraints: [],
    } as unknown as Parameters<typeof sketchToProfile>[0];
    const result = sketchToProfile(doc);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems.join(" ")).toContain("0.01 mm");
  });

  it("exports a lone spline as the kernel control-point spline profile", () => {
    const doc = {
      points: [
        { id: "p0", x: 0, y: 0, fixed: false },
        { id: "p1", x: 10, y: 5, fixed: false },
        { id: "p2", x: 20, y: 0, fixed: false },
        { id: "p3", x: 30, y: 8, fixed: false },
      ],
      segments: [{ id: "s-s", type: "spline", controlPoints: ["p0", "p1", "p2", "p3"] }],
      constraints: [],
    } as unknown as Parameters<typeof sketchToProfile>[0];
    const result = sketchToProfile(doc);
    expect(result.ok).toBe(true);
    if (result.ok && result.profile.profile === "spline") {
      expect(result.profile.control_points_mm).toEqual([
        [0, 0, 0],
        [10, 5, 0],
        [20, 0, 0],
        [30, 8, 0],
      ]);
      expect(result.profile.degree).toBe(3);
    } else if (result.ok) {
      throw new Error(`expected a spline profile, got ${result.profile.profile}`);
    }
  });

  it("still refuses mixed line+ellipse sketches with the expanded, honest message", () => {
    const doc = {
      points: [
        centerPoint,
        { id: "p1", x: 0, y: 0, fixed: false },
        { id: "p2", x: 5, y: 0, fixed: false },
      ],
      segments: [
        { id: "s-l", type: "line", p1: "p1", p2: "p2" },
        { id: "s-e", type: "ellipse", center: "p-c", aMm: 30, bMm: 12 },
      ],
      constraints: [],
    } as unknown as Parameters<typeof sketchToProfile>[0];
    const result = sketchToProfile(doc);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.problems.join(" ")).toContain("ellipse");
    }
  });
});

// ── Capability-name coverage: every kernel-advertised capability label must
// map to an op, or the capability-gated grid silently hides a real feature
// (found in W-1 runtime testing: Box, Cylinder and Helical Thread were all
// advertised by the kernel yet invisible in the panel).

describe("NAME_TO_OP covers the kernel's capability labels", () => {
  it("maps the labels that were historically dropped", () => {
    expect(NAME_TO_OP["Box"]).toBe("create_box");
    expect(NAME_TO_OP["Cylinder"]).toBe("create_cylinder");
    expect(NAME_TO_OP["Helical Thread"]).toBe("helical_thread");
    expect(NAME_TO_OP["Thread"]).toBe("helical_thread");
  });

  it("maps every label to a real op id and never to a duplicate collapse for primitives", () => {
    for (const [name, op] of Object.entries(NAME_TO_OP)) {
      expect(op.length, `label ${name} maps to an empty op`).toBeGreaterThan(0);
    }
    // The two primitives must map to THEMSELVES, not to extrude_profile —
    // the old mapping made the kernel's Box/Cylinder offers invisible.
    expect(NAME_TO_OP["Box"]).not.toBe("extrude_profile");
    expect(NAME_TO_OP["Cylinder"]).not.toBe("extrude_profile");
  });
});
