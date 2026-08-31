import { describe, expect, it } from "vitest";
import { meshContractError, parseShapeResult, type MeshData } from "./geometry-contract";

describe("geometry IPC contract", () => {
  const topology = {
    edge_incidence_checked: true,
    boundary_edge_count: 0,
    non_manifold_edge_count: 0,
    invalid_reference_count: 0,
    closed_shell: true,
    orientation_consistency: "consistent",
  };

  const mesh: MeshData = {
    schema_version: 1,
    vertices: [[0, 0, 0]],
    normals: [[0, 0, 1]],
    indices: [0, 0, 0],
    face_ids: ["7"],
    edges: [],
    bounds_mm: [0, 0, 0, 1, 1, 1],
  };

  it("accepts a versioned triangle payload", () => {
    expect(meshContractError(mesh)).toBeNull();
  });

  it("rejects mismatched renderer arrays", () => {
    expect(meshContractError({ ...mesh, normals: [] })).toContain("vertex/normal");
    expect(meshContractError({ ...mesh, indices: [0] })).toContain("divisible");
    expect(meshContractError({ ...mesh, face_ids: [] })).toContain("face-id");
  });

  it("parses a complete versioned geometry payload", () => {
    const shape = parseShapeResult(JSON.stringify({
      source_file: "C:/models/bracket.step",
      volume_mm3: 1200,
      area_mm2: 800,
      center_mm: [5, 10, 15],
      bounding_box_mm: [0, 0, 0, 10, 20, 30],
      is_valid: true,
      is_watertight: true,
      face_count: 1,
      edge_count: 0,
      faces: [{ id: "7", edge_ids: [] }],
      edges: [],
      topology,
      mesh,
    }));

    expect(shape.mesh.schema_version).toBe(1);
    expect(shape.faces[0].id).toBe("7");
  });

  it("rejects malformed geometry before it reaches the viewport", () => {
    expect(() => parseShapeResult("not json")).toThrow("invalid geometry response");
    expect(() => parseShapeResult(JSON.stringify({ mesh: { ...mesh, normals: [] } })))
      .toThrow("invalid geometry response");
  });

  it("rejects invalid topology records and out-of-bounds triangle indices", () => {
    const payload = {
      source_file: "C:/models/bracket.step",
      volume_mm3: 1200,
      area_mm2: 800,
      center_mm: [5, 10, 15],
      bounding_box_mm: [0, 0, 0, 10, 20, 30],
      is_valid: true,
      is_watertight: true,
      face_count: 1,
      edge_count: 0,
      faces: [{ id: "7", edge_ids: [] }],
      edges: [],
      topology,
      mesh,
    };

    expect(() => parseShapeResult(JSON.stringify({ ...payload, faces: [{}] })))
      .toThrow("invalid geometry response");
    expect(() => parseShapeResult(JSON.stringify({
      ...payload,
      mesh: { ...mesh, indices: [0, 0, 4] },
    }))).toThrow("invalid geometry response");
  });
});
