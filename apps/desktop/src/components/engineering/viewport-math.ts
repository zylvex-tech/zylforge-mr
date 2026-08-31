import type { ShapeResult, Vec3 } from "./geometry-contract";

export type Camera = { yaw: number; pitch: number; distance: number; target: Vec3 };
export type Projected = { x: number; y: number; depth: number };
export type Ray = { origin: Vec3; direction: Vec3 };

export const INITIAL_CAMERA: Camera = { yaw: 0.62, pitch: 0.46, distance: 3.2, target: [0, 0, 0] };

export function project(point: Vec3, camera: Camera, bounds: ShapeResult["bounding_box_mm"], width: number, height: number): Projected {
  const center: Vec3 = [(bounds[0] + bounds[3]) / 2, (bounds[1] + bounds[4]) / 2, (bounds[2] + bounds[5]) / 2];
  const extent = Math.max(bounds[3] - bounds[0], bounds[4] - bounds[1], bounds[5] - bounds[2], 1e-9);
  const x = (point[0] - center[0]) / extent - camera.target[0];
  const y = (point[1] - center[1]) / extent - camera.target[1];
  const z = (point[2] - center[2]) / extent - camera.target[2];
  const cy = Math.cos(camera.yaw);
  const sy = Math.sin(camera.yaw);
  const cp = Math.cos(camera.pitch);
  const sp = Math.sin(camera.pitch);
  const rx = cy * x - sy * z;
  const rz = sy * x + cy * z;
  const ry = cp * y - sp * rz;
  const depth = sp * y + cp * rz + camera.distance;
  const perspective = Math.max(0.18, Math.min(2.6, camera.distance / depth));
  return { x: width / 2 + rx * height * perspective, y: height / 2 - ry * height * perspective, depth };
}

export function hitTriangle(px: number, py: number, a: Projected, b: Projected, c: Projected): { hit: boolean; depth: number } {
  const area = (u: Projected, v: Projected, w: Projected) => (v.x - u.x) * (w.y - u.y) - (v.y - u.y) * (w.x - u.x);
  const p = { x: px, y: py, depth: 0 };
  const signs = [area(p, a, b), area(p, b, c), area(p, c, a)];
  return { hit: signs.every((value) => value >= 0) || signs.every((value) => value <= 0), depth: (a.depth + b.depth + c.depth) / 3 };
}

export function nearSegment(px: number, py: number, a: Projected, b: Projected, threshold: number): { hit: boolean; depth: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / lengthSquared));
  const x = a.x + t * dx;
  const y = a.y + t * dy;
  return { hit: (px - x) ** 2 + (py - y) ** 2 <= threshold ** 2, depth: a.depth + (b.depth - a.depth) * t };
}

function normalize(vector: Vec3): Vec3 {
  const length = Math.hypot(...vector);
  return length > 1e-12 ? [vector[0] / length, vector[1] / length, vector[2] / length] : [0, 0, 1];
}

/** Build a ray in normalized model coordinates from a canvas pixel. */
export function rayFromScreen(px: number, py: number, width: number, height: number, camera: Camera): Ray {
  const sx = (px - width / 2) / height;
  const sy = (height / 2 - py) / height;
  const cy = Math.cos(camera.yaw);
  const syaw = Math.sin(camera.yaw);
  const cp = Math.cos(camera.pitch);
  const sp = Math.sin(camera.pitch);
  const rotateInverse = (x: number, y: number, z: number): Vec3 => [
    cy * x + syaw * (-sp * y + cp * z),
    cp * y + sp * z,
    -syaw * x + cy * (-sp * y + cp * z),
  ];
  const direction = normalize(rotateInverse(sx / camera.distance, sy / camera.distance, 1));
  const offset = rotateInverse(0, 0, -camera.distance);
  return { origin: [camera.target[0] + offset[0], camera.target[1] + offset[1], camera.target[2] + offset[2]], direction };
}

/** Möller–Trumbore ray/triangle intersection. Returns ray distance. */
export function intersectRayTriangle(ray: Ray, a: Vec3, b: Vec3, c: Vec3): number | null {
  const edge1: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const edge2: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const p: Vec3 = [ray.direction[1] * edge2[2] - ray.direction[2] * edge2[1], ray.direction[2] * edge2[0] - ray.direction[0] * edge2[2], ray.direction[0] * edge2[1] - ray.direction[1] * edge2[0]];
  const determinant = edge1[0] * p[0] + edge1[1] * p[1] + edge1[2] * p[2];
  if (Math.abs(determinant) < 1e-10) return null;
  const inverse = 1 / determinant;
  const toOrigin: Vec3 = [ray.origin[0] - a[0], ray.origin[1] - a[1], ray.origin[2] - a[2]];
  const u = inverse * (toOrigin[0] * p[0] + toOrigin[1] * p[1] + toOrigin[2] * p[2]);
  if (u < 0 || u > 1) return null;
  const q: Vec3 = [toOrigin[1] * edge1[2] - toOrigin[2] * edge1[1], toOrigin[2] * edge1[0] - toOrigin[0] * edge1[2], toOrigin[0] * edge1[1] - toOrigin[1] * edge1[0]];
  const v = inverse * (ray.direction[0] * q[0] + ray.direction[1] * q[1] + ray.direction[2] * q[2]);
  if (v < 0 || u + v > 1) return null;
  const distance = inverse * (edge2[0] * q[0] + edge2[1] * q[1] + edge2[2] * q[2]);
  return distance > 1e-9 ? distance : null;
}

/** Returns the nearest ray distance when a segment is within pixel-scaled tolerance. */
export function intersectRaySegment(ray: Ray, a: Vec3, b: Vec3, pixelTolerance: number, viewportHeight: number): number | null {
  const segment: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const originToA: Vec3 = [a[0] - ray.origin[0], a[1] - ray.origin[1], a[2] - ray.origin[2]];
  const segmentLengthSquared = segment[0] ** 2 + segment[1] ** 2 + segment[2] ** 2;
  const raySegment = ray.direction[0] * segment[0] + ray.direction[1] * segment[1] + ray.direction[2] * segment[2];
  const rayToA = ray.direction[0] * originToA[0] + ray.direction[1] * originToA[1] + ray.direction[2] * originToA[2];
  const denominator = segmentLengthSquared - raySegment ** 2;
  let segmentT = denominator > 1e-12 ? (raySegment * rayToA - (segment[0] * originToA[0] + segment[1] * originToA[1] + segment[2] * originToA[2])) / denominator : 0;
  segmentT = Math.max(0, Math.min(1, segmentT));
  const segmentPoint: Vec3 = [a[0] + segmentT * segment[0], a[1] + segmentT * segment[1], a[2] + segmentT * segment[2]];
  const rayDistance = Math.max(0, ray.direction[0] * (segmentPoint[0] - ray.origin[0]) + ray.direction[1] * (segmentPoint[1] - ray.origin[1]) + ray.direction[2] * (segmentPoint[2] - ray.origin[2]));
  const rayPoint: Vec3 = [ray.origin[0] + rayDistance * ray.direction[0], ray.origin[1] + rayDistance * ray.direction[1], ray.origin[2] + rayDistance * ray.direction[2]];
  const distance = Math.hypot(segmentPoint[0] - rayPoint[0], segmentPoint[1] - rayPoint[1], segmentPoint[2] - rayPoint[2]);
  const tolerance = pixelTolerance * Math.max(rayDistance, 0.1) / Math.max(viewportHeight, 1);
  return distance <= tolerance ? rayDistance : null;
}
