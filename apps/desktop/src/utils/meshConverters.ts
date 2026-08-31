// Mesh converters — pure transforms from the kernel's `MeshData` wire shape
// into flat typed arrays that Three.js `BufferGeometry` consumes directly.
//
// Engineering-truth rules enforced here:
//   * Nothing is invented. Vertices, normals, triangle indices, per-triangle
//     face ids, and edge polylines all come from the OCCT worker's measured
//     tessellation. No smoothing, no decimation, no synthetic normals.
//   * The kernel contract is validated before conversion (`meshContractError`)
//     so a malformed payload throws instead of rendering a lie.
//   * Units are millimetres throughout — the kernel's canonical unit. The
//     viewport never rescales geometry; it only moves the camera.

import type { MeshData, Vec3 } from "../components/engineering/geometry-contract";
import { meshContractError } from "../components/engineering/geometry-contract";

export type MeshBuffers = {
  /** Flat XYZ triplets, length = vertices.length * 3. */
  positions: Float32Array;
  /** Flat XYZ triplets, length = normals.length * 3. */
  normals: Float32Array;
  /** Triangle indices (Uint32 so large tessellations are safe). */
  indices: Uint32Array;
  /** Per-triangle face id, length = indices.length / 3. */
  triangleFaceIds: string[];
  triangleCount: number;
  vertexCount: number;
};

export type EdgeBuffers = {
  /** Flat XYZ line-segment pairs for THREE.LineSegments. */
  positions: Float32Array;
  /** Edge id per segment, length = positions.length / 6. */
  segmentEdgeIds: string[];
  segmentCount: number;
};

export type BoundsSummary = {
  min: Vec3;
  max: Vec3;
  center: Vec3;
  size: Vec3;
  /** Radius of the bounding sphere that encloses the box. */
  radius: number;
};

/** Convert kernel triangle data into Three.js-ready typed arrays. */
export function toMeshBuffers(mesh: MeshData): MeshBuffers {
  const contractError = meshContractError(mesh);
  if (contractError) throw new Error(`mesh contract violation: ${contractError}`);

  const vertexCount = mesh.vertices.length;
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  for (let i = 0; i < vertexCount; i += 1) {
    const v = mesh.vertices[i];
    const n = mesh.normals[i];
    positions[i * 3] = v[0];
    positions[i * 3 + 1] = v[1];
    positions[i * 3 + 2] = v[2];
    normals[i * 3] = n[0];
    normals[i * 3 + 1] = n[1];
    normals[i * 3 + 2] = n[2];
  }

  const indices = Uint32Array.from(mesh.indices);
  const triangleFaceIds = mesh.face_ids.map((id) => String(id));

  return {
    positions,
    normals,
    indices,
    triangleFaceIds,
    triangleCount: indices.length / 3,
    vertexCount,
  };
}

/**
 * Convert kernel edge polylines into flat line-segment pairs. Each consecutive
 * pair of polyline points becomes one segment, so real curved edges render as
 * the kernel tessellated them (never as straight endpoint approximations).
 */
export function toEdgeBuffers(mesh: MeshData): EdgeBuffers {
  const coords: number[] = [];
  const segmentEdgeIds: string[] = [];

  for (const edge of mesh.edges) {
    const points = edge.points_mm;
    for (let i = 0; i + 1 < points.length; i += 1) {
      const a = points[i];
      const b = points[i + 1];
      coords.push(a[0], a[1], a[2], b[0], b[1], b[2]);
      segmentEdgeIds.push(String(edge.id));
    }
  }

  return {
    positions: Float32Array.from(coords),
    segmentEdgeIds,
    segmentCount: segmentEdgeIds.length,
  };
}

/** Derive centre/size/radius from the kernel's measured bounds (mm). */
export function boundsSummary(bounds: MeshData["bounds_mm"]): BoundsSummary {
  const [minX, minY, minZ, maxX, maxY, maxZ] = bounds;
  const size: Vec3 = [maxX - minX, maxY - minY, maxZ - minZ];
  const center: Vec3 = [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2];
  const radius = Math.sqrt(size[0] * size[0] + size[1] * size[1] + size[2] * size[2]) / 2;
  return { min: [minX, minY, minZ], max: [maxX, maxY, maxZ], center, size, radius };
}

/**
 * Camera placement that frames the whole model for a given vertical FOV.
 * Returns a position on the standard CAD iso view direction (+X, +Y, +Z),
 * looking at the model centre.
 */
export function framingCamera(
  summary: BoundsSummary,
  fovDegrees: number,
  aspect = 1,
): { position: Vec3; target: Vec3; near: number; far: number } {
  const safeRadius = summary.radius > 0 ? summary.radius : 1;
  const vFov = (fovDegrees * Math.PI) / 180;
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(aspect, 0.0001));
  const distance = Math.max(safeRadius / Math.tan(vFov / 2), safeRadius / Math.tan(hFov / 2)) * 1.6;

  // Isometric-ish direction, normalized.
  const dir = 1 / Math.sqrt(3);
  const position: Vec3 = [
    summary.center[0] + distance * dir,
    summary.center[1] + distance * dir,
    summary.center[2] + distance * dir,
  ];

  return {
    position,
    target: summary.center,
    near: Math.max(safeRadius / 1000, 0.01),
    far: distance + safeRadius * 10,
  };
}

/**
 * Grid spacing that stays readable across scales: a power-of-ten step sized so
 * the model spans roughly 10-20 divisions.
 */
export function adaptiveGrid(summary: BoundsSummary): { step: number; extent: number; divisions: number } {
  const span = Math.max(summary.size[0], summary.size[1], summary.size[2], 1);
  const rawStep = span / 10;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalized = rawStep / magnitude;
  const niceStep = (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10) * magnitude;
  const extent = Math.ceil((span * 2) / niceStep) * niceStep;
  return { step: niceStep, extent, divisions: Math.max(2, Math.round(extent / niceStep)) };
}

/**
 * Axis-aligned box mesh used for the Socratic "proposed geometry" ghost. The
 * box spans the origin to (dx, dy, dz) — exactly the kernel's `CreateBox`
 * semantics (origin-anchored), so the preview matches what the planner will
 * actually build. This is a *preview of a proposal*, never presented as a
 * measured result.
 */
export function ghostBoxBuffers(dxMm: number, dyMm: number, dzMm: number): {
  positions: Float32Array;
  indices: Uint32Array;
  edgePositions: Float32Array;
  bounds: MeshData["bounds_mm"];
} {
  for (const [label, value] of [["dx", dxMm], ["dy", dyMm], ["dz", dzMm]] as const) {
    if (!Number.isFinite(value) || value <= 0) {
      throw new Error(`ghost box ${label} must be finite and positive (got ${value})`);
    }
  }

  const corners: Vec3[] = [
    [0, 0, 0], [dxMm, 0, 0], [dxMm, dyMm, 0], [0, dyMm, 0],
    [0, 0, dzMm], [dxMm, 0, dzMm], [dxMm, dyMm, dzMm], [0, dyMm, dzMm],
  ];
  const quads: [number, number, number, number][] = [
    [0, 3, 2, 1], // z-min
    [4, 5, 6, 7], // z-max
    [0, 1, 5, 4], // y-min
    [1, 2, 6, 5], // x-max
    [2, 3, 7, 6], // y-max
    [3, 0, 4, 7], // x-min
  ];

  const positions: number[] = [];
  const indices: number[] = [];
  for (const [a, b, c, d] of quads) {
    const base = positions.length / 3;
    for (const idx of [a, b, c, d]) {
      const p = corners[idx];
      positions.push(p[0], p[1], p[2]);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  const edgePairs: [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  const edgePositions: number[] = [];
  for (const [a, b] of edgePairs) {
    edgePositions.push(...corners[a], ...corners[b]);
  }

  return {
    positions: Float32Array.from(positions),
    indices: Uint32Array.from(indices),
    edgePositions: Float32Array.from(edgePositions),
    bounds: [0, 0, 0, dxMm, dyMm, dzMm],
  };
}

/**
 * Extract box dimensions from an engineering goal in the same deterministic way
 * the kernel planner does (`100x50x20`, `100 x 50 x 20 mm`, `10cm`…). Used ONLY
 * to draw the proposal ghost; the kernel re-parses authoritatively and its
 * numbers win. Returns null when the goal is not an unambiguous box request.
 */
export function parseGhostBoxDimensions(goal: string): { dx: number; dy: number; dz: number } | null {
  const text = goal.toLowerCase().replace(/[×✕✖]/g, "x");
  const match = text.match(
    /(\d+(?:\.\d+)?)\s*(mm|cm|m|in|")?\s*x\s*(\d+(?:\.\d+)?)\s*(mm|cm|m|in|")?\s*x\s*(\d+(?:\.\d+)?)\s*(mm|cm|m|in|")?/,
  );
  if (!match) return null;

  const factor = (unit: string | undefined): number => {
    switch (unit) {
      case "cm": return 10;
      case "m": return 1000;
      case "in":
      case '"': return 25.4;
      default: return 1;
    }
  };
  // A trailing unit applies to every component when the earlier ones omit it.
  const trailing = match[6] ?? match[4] ?? match[2];
  const dx = Number(match[1]) * factor(match[2] ?? trailing);
  const dy = Number(match[3]) * factor(match[4] ?? trailing);
  const dz = Number(match[5]) * factor(match[6] ?? trailing);

  if (![dx, dy, dz].every((value) => Number.isFinite(value) && value > 0)) return null;
  return { dx, dy, dz };
}
