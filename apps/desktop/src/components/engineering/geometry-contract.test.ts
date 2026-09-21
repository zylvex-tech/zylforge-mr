import { describe, expect, it } from "vitest";
import { computeFaceGeometricKey, type FaceData } from "./geometry-contract";

describe("computeFaceGeometricKey", () => {
  it("returns null when edge_keys are absent (legacy data)", () => {
    const face: FaceData = { id: 1, edge_ids: [10, 20] };
    expect(computeFaceGeometricKey(face)).toBeNull();
  });

  it("returns null when edge_keys is empty", () => {
    const face: FaceData = { id: 1, edge_ids: [10], edge_keys: [] };
    expect(computeFaceGeometricKey(face)).toBeNull();
  });

  it("produces a stable key from pre-computed edge keys", () => {
    const face: FaceData = { id: 1, edge_ids: [10, 20, 30], edge_keys: ["k3", "k1", "k2"] };
    const key = computeFaceGeometricKey(face);
    expect(key).toBe("face:n=3:edges=k1,k2,k3");
  });

  it("is order-independent (sorted internally)", () => {
    const faceA: FaceData = { id: 1, edge_ids: [10, 20], edge_keys: ["b", "a"] };
    const faceB: FaceData = { id: 2, edge_ids: [10, 20], edge_keys: ["a", "b"] };
    expect(computeFaceGeometricKey(faceA)).toBe(computeFaceGeometricKey(faceB));
  });

  it("distinguishes faces with different edge counts", () => {
    const face3: FaceData = { id: 1, edge_ids: [1, 2, 3], edge_keys: ["x", "y", "z"] };
    const face4: FaceData = { id: 2, edge_ids: [1, 2, 3, 4], edge_keys: ["x", "y", "z", "w"] };
    expect(computeFaceGeometricKey(face3)).not.toBe(computeFaceGeometricKey(face4));
  });

  it("distinguishes faces with same count but different edge keys", () => {
    const faceA: FaceData = { id: 1, edge_ids: [10, 20], edge_keys: ["alpha", "beta"] };
    const faceB: FaceData = { id: 2, edge_ids: [10, 20], edge_keys: ["alpha", "gamma"] };
    expect(computeFaceGeometricKey(faceA)).not.toBe(computeFaceGeometricKey(faceB));
  });

  it("matches the Rust face_geometric_key format", () => {
    // The Rust format is: face:n={count}:edges={sorted,joined}
    const face: FaceData = { id: 42, edge_ids: [1, 2, 3], edge_keys: ["edge_c", "edge_a", "edge_b"] };
    const key = computeFaceGeometricKey(face);
    expect(key).toMatch(/^face:n=\d+:edges=.+$/);
    expect(key).toBe("face:n=3:edges=edge_a,edge_b,edge_c");
  });
});
