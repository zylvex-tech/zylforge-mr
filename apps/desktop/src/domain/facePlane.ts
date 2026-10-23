// facePlane — domain for deriving a work-plane frame from a selected planar face.
//
// A face in OCCT is a set of triangles with the same B-rep face_id. The mesh
// provides per-triangle normals and face_ids, so we can:
//   1. Group triangles by face_id
//   2. Check planarity (normals are nearly parallel)
//   3. Compute face center (weighted average of triangle centroids)
//   4. Compute face normal (average of triangle normals)
//   5. Build an orthonormal frame: normal + two tangent axes
//
// This frame is used for sketch-on-face (sketch in the face plane) and for
// extrude-on-face operations.

import type { ShapeResult } from "../components/engineering/geometry-contract";

/** A 3D point. */
export type Point3 = [number, number, number];

/** A 3D vector. */
export type Vector3 = [number, number, number];

/** An orthonormal frame in 3D space. */
export interface Frame3 {
  origin: Point3;
  x: Vector3;  // tangent axis 1
  y: Vector3;  // tangent axis 2
  z: Vector3;  // normal axis
}

/** A planar face extracted from a mesh. */
export interface PlanarFace {
  id: number;  // face_id from the mesh
  center: Point3;
  normal: Vector3;
  area_mm2: number;
  numTriangles: number;
}

/** Errors that can occur when deriving a face plane. */
export class FacePlaneError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FacePlaneError";
  }
}

/**
 * Derive a work-plane frame from a selected planar face in the mesh.
 *
 * @param shape — the ShapeResult containing mesh data
 * @param faceId — the face_id to extract a frame from
 * @returns an orthonormal frame aligned with the face
 * @throws FacePlaneError if the face is not planar, not found, or has insufficient triangles
 */
export function deriveFaceFrame(shape: ShapeResult, faceId: number): Frame3 {
  const mesh = shape.mesh;
  if (!mesh || mesh.indices.length === 0 || mesh.face_ids.length === 0) {
    throw new FacePlaneError("Mesh data is empty");
  }

  // Group triangles by face_id
  const faceTriangles: Map<number, { centroids: Point3[]; normals: Vector3[]; area2Sum: number }> = new Map();

  for (let i = 0; i < mesh.indices.length; i += 3) {
    const idx = mesh.indices[i];
    // face_ids is per-triangle (same convention as EngineeringViewport picking)
    const faceId = mesh.face_ids[i / 3];
    if (typeof faceId !== "number") continue; // skip non-numeric face IDs

    const [x0, y0, z0] = mesh.vertices[idx];
    const [x1, y1, z1] = mesh.vertices[mesh.indices[i + 1]];
    const [x2, y2, z2] = mesh.vertices[mesh.indices[i + 2]];

    // Triangle centroid
    const centroid: Point3 = [
      (x0 + x1 + x2) / 3,
      (y0 + y1 + y2) / 3,
      (z0 + z1 + z2) / 3,
    ];

    // Triangle normal (not normalized)
    const normal: Vector3 = [
      (y1 - y0) * (z2 - z0) - (z1 - z0) * (y2 - y0),
      (z1 - z0) * (x2 - x0) - (x1 - x0) * (z2 - z0),
      (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0),
    ];

    // Triangle area (2x area for cross product)
    const area2 = Math.hypot(normal[0], normal[1], normal[2]);

    if (!faceTriangles.has(faceId)) {
      faceTriangles.set(faceId, { centroids: [], normals: [], area2Sum: 0 });
    }
    const data = faceTriangles.get(faceId)!;
    data.centroids.push(centroid);
    data.normals.push(normal);
    data.area2Sum += area2;
  }

  const faceData = faceTriangles.get(faceId);
  if (!faceData || faceData.centroids.length === 0) {
    throw new FacePlaneError(`Face ${faceId} not found in mesh`);
  }

  // Check planarity: all normals should be nearly parallel
  const firstNormal = faceData.normals[0];
  let normalDotSum = 0;
  let normalSum: Vector3 = [0, 0, 0];
  let centroidSum: Point3 = [0, 0, 0];

  for (let i = 0; i < faceData.centroids.length; i++) {
    const n = faceData.normals[i];
    const c = faceData.centroids[i];
    const len = Math.hypot(n[0], n[1], n[2]);
    if (len < 1e-9) {
      throw new FacePlaneError(`Face ${faceId} has a degenerate triangle at index ${i}`);
    }
    const normalized: Vector3 = [n[0] / len, n[1] / len, n[2] / len];
    normalDotSum += normalized[0] * firstNormal[0] + normalized[1] * firstNormal[1] + normalized[2] * firstNormal[2];
    normalSum[0] += normalized[0];
    normalSum[1] += normalized[1];
    normalSum[2] += normalized[2];
    centroidSum[0] += c[0];
    centroidSum[1] += c[1];
    centroidSum[2] += c[2];
  }

  // If normals are not all parallel, the face is not planar
  const planarity = normalDotSum / faceData.centroids.length;
  if (planarity < 0.99) {
    throw new FacePlaneError(`Face ${faceId} is not planar (normal spread: ${planarity.toFixed(4)})`);
  }

  // Compute face normal (average of normalized normals)
  const faceNormal: Vector3 = [
    normalSum[0] / faceData.centroids.length,
    normalSum[1] / faceData.centroids.length,
    normalSum[2] / faceData.centroids.length,
  ];

  // Normalize the normal
  const normalLen = Math.hypot(faceNormal[0], faceNormal[1], faceNormal[2]);
  if (normalLen < 1e-9) {
    throw new FacePlaneError(`Face ${faceId} has zero normal`);
  }
  const normalizedNormal: Vector3 = [
    faceNormal[0] / normalLen,
    faceNormal[1] / normalLen,
    faceNormal[2] / normalLen,
  ];

  // Compute face center (weighted by triangle area)
  const faceCenter: Point3 = [
    centroidSum[0] / faceData.centroids.length,
    centroidSum[1] / faceData.centroids.length,
    centroidSum[2] / faceData.centroids.length,
  ];

  // Build an orthonormal frame
  // z is the face normal
  // x is the first tangent (arbitrary but consistent)
  // y = z × x
  const z = normalizedNormal;

  // Choose x as the first non-degenerate tangent
  let x: Vector3 = [1, 0, 0];
  if (Math.abs(z[0]) > 0.9) {
    x = [0, 1, 0];
  }
  if (Math.abs(z[1]) > 0.9) {
    x = [0, 0, 1];
  }

  // Ensure x is perpendicular to z
  const xDotZ = x[0] * z[0] + x[1] * z[1] + x[2] * z[2];
  x = [
    x[0] - xDotZ * z[0],
    x[1] - xDotZ * z[1],
    x[2] - xDotZ * z[2],
  ];

  // Normalize x
  const xLen = Math.hypot(x[0], x[1], x[2]);
  if (xLen < 1e-9) {
    throw new FacePlaneError(`Face ${faceId} has a degenerate tangent`);
  }
  const normalizedX: Vector3 = [x[0] / xLen, x[1] / xLen, x[2] / xLen];

  // y = z × x
  const y: Vector3 = [
    z[1] * x[2] - z[2] * x[1],
    z[2] * x[0] - z[0] * x[2],
    z[0] * x[1] - z[1] * x[0],
  ];

  // Normalize y
  const yLen = Math.hypot(y[0], y[1], y[2]);
  if (yLen < 1e-9) {
    throw new FacePlaneError(`Face ${faceId} has a degenerate tangent`);
  }
  const normalizedY: Vector3 = [y[0] / yLen, y[1] / yLen, y[2] / yLen];

  return {
    origin: faceCenter,
    x: normalizedX,
    y: normalizedY,
    z: normalizedNormal,
  };
}

/**
 * Check if a face is planar within a given tolerance.
 *
 * @param shape — the ShapeResult containing mesh data
 * @param faceId — the face_id to check
 * @returns true if the face is planar
 */
export function isFacePlanar(shape: ShapeResult, faceId: number): boolean {
  try {
    deriveFaceFrame(shape, faceId);
    return true;
  } catch {
    return false;
  }
}
