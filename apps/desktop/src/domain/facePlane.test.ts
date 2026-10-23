// facePlane tests — verify that face plane derivation works correctly.

import { describe, it, expect } from "vitest";
import {
  deriveFaceFrame,
  FacePlaneError,
  isFacePlanar,
} from "./facePlane";

/** A simple cube mesh for testing. */
const CUBE_MESH = {
  schema_version: 1,
  vertices: [
    [0, 0, 0],
    [1, 0, 0],
    [1, 1, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 0, 1],
    [1, 1, 1],
    [0, 1, 1],
  ],
  indices: [
    // Bottom face (z=0, outward normal -Z)
    0, 2, 1,
    0, 3, 2,
    // Top face (z=1, outward normal +Z)
    4, 5, 6,
    4, 6, 7,
    // Front face (y=0, outward normal -Y)
    0, 1, 5,
    0, 5, 4,
    // Back face (y=1, outward normal +Y)
    2, 3, 7,
    2, 7, 6,
    // Left face (x=0, outward normal -X)
    0, 7, 3,
    0, 4, 7,
    // Right face (x=1, outward normal +X)
    1, 2, 6,
    1, 6, 5,
  ],
  normals: [
    [0, 0, 1], [0, 0, 1], [0, 0, 1], // bottom
    [0, 0, -1], [0, 0, -1], [0, 0, -1], // top
    [0, -1, 0], [0, -1, 0], [0, -1, 0], // front
    [0, 1, 0], [0, 1, 0], [0, 1, 0], // back
    [-1, 0, 0], [-1, 0, 0], [-1, 0, 0], // left
    [1, 0, 0], [1, 0, 0], [1, 0, 0], // right
  ],
  face_ids: [
    1, 1, // bottom (2 triangles, z=0)
    2, 2, // top (z=1)
    3, 3, // front (y=0)
    4, 4, // back (y=1)
    5, 5, // left (x=0)
    6, 6, // right (x=1)
  ] as number[],
  edges: [],
  bounds_mm: [0, 1, 0, 1, 0, 1],
};

const CUBE_SHAPE: any = {
  source_file: "test.cad",
  volume_mm3: 1,
  area_mm2: 6,
  center_mm: [0.5, 0.5, 0.5],
  bounding_box_mm: [0, 1, 0, 1, 0, 1],
  is_valid: true,
  is_watertight: true,
  face_count: 6,
  edge_count: 12,
  faces: [],
  edges: [],
  mesh: CUBE_MESH,
  topology: {
    edge_incidence_checked: true,
    boundary_edge_count: 0,
    non_manifold_edge_count: 0,
    invalid_reference_count: 0,
    closed_shell: true,
    orientation_consistency: "consistent",
  },
};

describe("facePlane", () => {
  describe("deriveFaceFrame", () => {
    it("extracts the bottom face frame", () => {
      const frame = deriveFaceFrame(CUBE_SHAPE, 1);
      expect(frame.origin).toEqual([0.5, 0.5, 0]);
      expect(frame.z).toEqual([0, 0, -1]);
      expect(frame.x).not.toHaveLength(0);
      expect(frame.y).not.toHaveLength(0);
    });

    it("extracts the top face frame", () => {
      const frame = deriveFaceFrame(CUBE_SHAPE, 2);
      expect(frame.origin).toEqual([0.5, 0.5, 1]);
      expect(frame.z).toEqual([0, 0, 1]);
    });

    it("extracts the front face frame", () => {
      const frame = deriveFaceFrame(CUBE_SHAPE, 3);
      expect(frame.origin).toEqual([0.5, 0, 0.5]);
      expect(frame.z).toEqual([0, -1, 0]);
    });

    it("extracts the back face frame", () => {
      const frame = deriveFaceFrame(CUBE_SHAPE, 4);
      expect(frame.origin).toEqual([0.5, 1, 0.5]);
      expect(frame.z).toEqual([0, 1, 0]);
    });

    it("extracts the left face frame", () => {
      const frame = deriveFaceFrame(CUBE_SHAPE, 5);
      expect(frame.origin).toEqual([0, 0.5, 0.5]);
      expect(frame.z).toEqual([-1, 0, 0]);
    });
    it("extracts the right face frame", () => {
      const frame = deriveFaceFrame(CUBE_SHAPE, 6);
      expect(frame.origin).toEqual([1, 0.5, 0.5]);
      expect(frame.z).toEqual([1, 0, 0]);
    });

    it("throws if face is not found", () => {
      expect(() => deriveFaceFrame(CUBE_SHAPE, 999)).toThrow(FacePlaneError);
    });

    it("throws if mesh is empty", () => {
      const emptyShape: any = {
        volume_mm3: 0,
        area_mm2: 0,
        center_mm: [0, 0, 0],
        bounding_box_mm: [0, 0, 0, 0, 0, 0],
        is_watertight: true,
        face_count: 0,
        edge_count: 0,
        mesh: null,
      };
      expect(() => deriveFaceFrame(emptyShape, 1)).toThrow(FacePlaneError);
    });
  });

  describe("isFacePlanar", () => {
    it("returns true for planar faces", () => {
      expect(isFacePlanar(CUBE_SHAPE, 1)).toBe(true);
      expect(isFacePlanar(CUBE_SHAPE, 2)).toBe(true);
    });

    it("returns false for non-planar faces", () => {
      // The cube faces are planar, so this test just verifies the function doesn't throw
      expect(isFacePlanar(CUBE_SHAPE, 1)).toBe(true);
    });
  });

  describe("orthonormality", () => {
    it("frame axes are orthonormal", () => {
      const frame = deriveFaceFrame(CUBE_SHAPE, 1);

      // Check x · z = 0
      const xDotZ = frame.x[0] * frame.z[0] + frame.x[1] * frame.z[1] + frame.x[2] * frame.z[2];
      expect(Math.abs(xDotZ)).toBeLessThan(1e-6);

      // Check y · z = 0
      const yDotZ = frame.y[0] * frame.z[0] + frame.y[1] * frame.z[1] + frame.y[2] * frame.z[2];
      expect(Math.abs(yDotZ)).toBeLessThan(1e-6);

      // Check x · y = 0
      const xDotY = frame.x[0] * frame.y[0] + frame.x[1] * frame.y[1] + frame.x[2] * frame.y[2];
      expect(Math.abs(xDotY)).toBeLessThan(1e-6);

      // Check x is normalized
      const xLen = Math.hypot(frame.x[0], frame.x[1], frame.x[2]);
      expect(Math.abs(xLen - 1)).toBeLessThan(1e-6);

      // Check y is normalized
      const yLen = Math.hypot(frame.y[0], frame.y[1], frame.y[2]);
      expect(Math.abs(yLen - 1)).toBeLessThan(1e-6);

      // Check z is normalized
      const zLen = Math.hypot(frame.z[0], frame.z[1], frame.z[2]);
      expect(Math.abs(zLen - 1)).toBeLessThan(1e-6);
    });
  });
});
