import { describe, expect, it } from "vitest";
import { hitTriangle, INITIAL_CAMERA, intersectRaySegment, intersectRayTriangle, nearSegment, project, rayFromScreen } from "./viewport-math";

describe("engineering viewport math", () => {
  const bounds: [number, number, number, number, number, number] = [0, 0, 0, 10, 20, 30];

  it("projects the model center to the viewport center", () => {
    const point = project([5, 10, 15], { ...INITIAL_CAMERA, yaw: 0, pitch: 0 }, bounds, 800, 600);
    expect(point.x).toBeCloseTo(400);
    expect(point.y).toBeCloseTo(300);
  });

  it("selects the nearest overlapping triangle with a world-space ray", () => {
    const ray = { origin: [0, 0, -3] as [number, number, number], direction: [0, 0, 1] as [number, number, number] };
    expect(intersectRayTriangle(ray, [-1, -1, 0], [1, -1, 0], [0, 1, 0])).toBeCloseTo(3);
    expect(intersectRayTriangle(ray, [-1, -1, 1], [1, -1, 1], [0, 1, 1])).toBeCloseTo(4);
    expect(intersectRayTriangle(ray, [2, 2, 0], [3, 2, 0], [2, 3, 0])).toBeNull();
  });

  it("builds a centered camera ray and applies edge tolerance in world space", () => {
    const ray = rayFromScreen(400, 300, 800, 600, { ...INITIAL_CAMERA, yaw: 0, pitch: 0, distance: 3 });
    expect(ray.origin).toEqual([0, 0, -3]);
    expect(ray.direction).toEqual([0, 0, 1]);
    expect(intersectRaySegment(ray, [-0.01, 0, 0], [-0.01, 1, 0], 9, 600)).not.toBeNull();
    expect(intersectRaySegment(ray, [0.2, 0, 0], [0.2, 1, 0], 9, 600)).toBeNull();
  });

  it("distinguishes points inside and outside a projected triangle", () => {
    const a = { x: 0, y: 0, depth: 2 };
    const b = { x: 100, y: 0, depth: 3 };
    const c = { x: 0, y: 100, depth: 4 };
    expect(hitTriangle(20, 20, a, b, c)).toEqual({ hit: true, depth: 3 });
    expect(hitTriangle(90, 90, a, b, c).hit).toBe(false);
  });

  it("uses a bounded screen-space tolerance for edge picks", () => {
    const a = { x: 0, y: 0, depth: 2 };
    const b = { x: 100, y: 0, depth: 4 };
    expect(nearSegment(50, 5, a, b, 6)).toEqual({ hit: true, depth: 3 });
    expect(nearSegment(50, 8, a, b, 6).hit).toBe(false);
  });
});
