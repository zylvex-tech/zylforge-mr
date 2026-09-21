import { describe, expect, it } from "vitest";
import { buildModelTree } from "./model-tree";
import type { ShapeResult } from "./geometry-contract";

// Minimal shape factory — only the fields buildModelTree reads matter, but we
// keep a valid-enough object so the type contract is honoured.
function shape(overrides: Partial<ShapeResult>): ShapeResult {
  return {
    source_file: "C:/models/bracket.step",
    volume_mm3: 6000,
    area_mm2: 2200,
    center_mm: [5, 10, 15],
    bounding_box_mm: [0, 0, 0, 10, 20, 30],
    is_valid: true,
    is_watertight: true,
    face_count: 0,
    edge_count: 0,
    faces: [],
    edges: [],
    topology: {
      edge_incidence_checked: true,
      boundary_edge_count: 0,
      non_manifold_edge_count: 0,
      invalid_reference_count: 0,
      closed_shell: true,
      orientation_consistency: "consistent",
    },
    mesh: {
      schema_version: 1,
      vertices: [],
      normals: [],
      indices: [],
      face_ids: [],
      edges: [],
      bounds_mm: [0, 0, 0, 10, 20, 30],
    },
    ...overrides,
  };
}

describe("buildModelTree", () => {
  it("summarises the solid from kernel-reported values", () => {
    const tree = buildModelTree(shape({ face_count: 6, edge_count: 12 }));
    expect(tree.sourceName).toBe("bracket.step");
    expect(tree.summary).toEqual({
      faceCount: 6,
      edgeCount: 12,
      volume_mm3: 6000,
      area_mm2: 2200,
      is_watertight: true,
    });
  });

  it("labels faces with their real boundary-edge count (singular/plural)", () => {
    const tree = buildModelTree(
      shape({
        faces: [
          { id: 1, edge_ids: [10, 11, 12, 13] },
          { id: 2, edge_ids: [10] },
        ],
      }),
    );
    expect(tree.faces).toHaveLength(2);
    expect(tree.faces[0]).toMatchObject({ kind: "face", id: "1", label: "Face 1", detail: "4 edges · id:1" });
    expect(tree.faces[1].detail).toBe("1 edge · id:2");
  });

  it("labels edges with measured length and closed/open state", () => {
    const tree = buildModelTree(
      shape({
        edges: [
          { id: 10, start_mm: [0, 0, 0], end_mm: [20, 0, 0], is_closed: false, length_mm: 20 },
          { id: 11, start_mm: [0, 0, 0], end_mm: [0, 0, 0], is_closed: true, length_mm: 30.128 },
        ],
      }),
    );
    expect(tree.edges[0]).toMatchObject({ kind: "edge", id: "10", label: "Edge 1", detail: "20.00 mm · open · id:10" });
    // 30.128 rounds to 2 decimals as 30.13 — proves display rounding without
    // relying on a float literal that is inexact at the rounding boundary.
    expect(tree.edges[1].detail).toBe("30.13 mm · closed · id:11");
  });

  it("preserves large OCCT u64 identifiers as exact strings (no float narrowing)", () => {
    // 2^64 - 1 cannot be represented exactly as a JS number; it must survive as
    // the original string end to end.
    const huge = "18446744073709551615";
    const tree = buildModelTree(
      shape({
        faces: [{ id: huge, edge_ids: [huge] }],
        edges: [{ id: huge, start_mm: [0, 0, 0], end_mm: [1, 0, 0], is_closed: false, length_mm: 1 }],
      }),
    );
    expect(tree.faces[0].id).toBe(huge);
    expect(tree.faces[0].label).toBe("Face 1");
    expect(tree.edges[0].id).toBe(huge);
  });

  it("returns empty face/edge lists for a shape with no topology", () => {
    const tree = buildModelTree(shape({}));
    expect(tree.faces).toEqual([]);
    expect(tree.edges).toEqual([]);
  });
});
