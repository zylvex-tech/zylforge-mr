// depthDrag tests — screen-drag → extrude-depth conversion math.
//
// The tests are ORIENTATION-AGNOSTIC: they read the Z axis's measured screen
// direction from the same projection the viewport draws with, then assert the
// drag mapping against that measured direction. (At the default camera, model
// +Z projects left-and-down on screen — screen-up is model +Y — so tests that
// assumed "Z drags up" were asserting a convention this viewport does not have.)

import { describe, expect, it } from "vitest";
import { clampDepth, depthDeltaForDrag, handleAnchor, zScreenDirection } from "./depthDrag";
import { INITIAL_CAMERA, type Camera } from "../components/engineering/viewport-math";
import type { ShapeResult } from "../components/engineering/geometry-contract";

const W = 800;
const H = 420;

function boxShape(dx = 100, dy = 80, dz = 15): ShapeResult {
  return {
    source_file: "box.cad",
    volume_mm3: dx * dy * dz,
    area_mm2: 2 * (dx * dy + dy * dz + dx * dz),
    center_mm: [0, 0, dz / 2],
    bounding_box_mm: [-dx / 2, -dy / 2, 0, dx / 2, dy / 2, dz],
    is_valid: true,
    is_watertight: true,
    face_count: 6,
    edge_count: 12,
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
    mesh: null as unknown as ShapeResult["mesh"],
  };
}

describe("handleAnchor", () => {
  it("sits at the top of the Z span and reports the full depth", () => {
    const shape = boxShape();
    const anchor = handleAnchor(shape, INITIAL_CAMERA, W, H);
    expect(anchor).not.toBeNull();
    expect(anchor!.depthMm).toBe(15);
    expect(anchor!.x).toBeGreaterThan(0);
    expect(anchor!.x).toBeLessThan(W);
    expect(anchor!.y).toBeGreaterThan(0);
    expect(anchor!.y).toBeLessThan(H);
  });

  it("rides along the Z screen direction as the part gets taller", () => {
    const camera: Camera = { ...INITIAL_CAMERA };
    const dir = zScreenDirection(boxShape(100, 80, 15), camera, W, H)!;
    const unit = { x: dir.ux / Math.hypot(dir.ux, dir.uy), y: dir.uy / Math.hypot(dir.ux, dir.uy) };
    const small = handleAnchor(boxShape(100, 80, 15), camera, W, H)!;
    const big = handleAnchor(boxShape(100, 80, 60), camera, W, H)!;
    // The taller part's top anchor moved ALONG +Z's screen direction.
    const along = (big.x - small.x) * unit.x + (big.y - small.y) * unit.y;
    expect(along).toBeGreaterThan(0);
  });
});

describe("zScreenDirection / depthDeltaForDrag", () => {
  it("maps a drag along Z's screen direction to exact millimetres", () => {
    const shape = boxShape(100, 80, 15);
    const camera: Camera = { ...INITIAL_CAMERA };
    const dir = zScreenDirection(shape, camera, W, H)!;
    const pxPerMm = Math.hypot(dir.ux, dir.uy);
    // 15 mm of +Z spans a visible number of pixels on a 420px canvas.
    expect(15 * pxPerMm).toBeGreaterThan(3);

    const unit = { x: dir.ux / pxPerMm, y: dir.uy / pxPerMm };
    const up = depthDeltaForDrag(shape, camera, W, H, 15 * pxPerMm * unit.x, 15 * pxPerMm * unit.y)!;
    expect(up).toBeCloseTo(15, 1);
    const down = depthDeltaForDrag(shape, camera, W, H, -15 * pxPerMm * unit.x, -15 * pxPerMm * unit.y)!;
    expect(down).toBeCloseTo(-15, 1);
  });

  it("is proportional: a 2× drag is exactly 2× the depth", () => {
    const shape = boxShape(100, 80, 15);
    const camera: Camera = { ...INITIAL_CAMERA };
    const dir = zScreenDirection(shape, camera, W, H)!;
    const pxPerMm = Math.hypot(dir.ux, dir.uy);
    const unit = { x: dir.ux / pxPerMm, y: dir.uy / pxPerMm };
    const one = depthDeltaForDrag(shape, camera, W, H, unit.x, unit.y)!;
    const two = depthDeltaForDrag(shape, camera, W, H, 2 * unit.x, 2 * unit.y)!;
    expect(two).toBeCloseTo(2 * one, 6);
  });

  it("ignores drag perpendicular to the Z screen direction", () => {
    const shape = boxShape(100, 80, 15);
    const camera: Camera = { ...INITIAL_CAMERA };
    const dir = zScreenDirection(shape, camera, W, H)!;
    const unit = { x: dir.ux / Math.hypot(dir.ux, dir.uy), y: dir.uy / Math.hypot(dir.ux, dir.uy) };
    const perp = { x: -unit.y, y: unit.x };
    const delta = depthDeltaForDrag(shape, camera, W, H, perp.x * 50, perp.y * 50)!;
    expect(Math.abs(delta)).toBeLessThan(1e-9);
  });

  it("at the front view, Z is the view axis: the handle is unavailable", () => {
    const shape = boxShape();
    const front: Camera = { ...INITIAL_CAMERA, yaw: 0, pitch: 0 };
    expect(zScreenDirection(shape, front, W, H)).toBeNull();
    expect(depthDeltaForDrag(shape, front, W, H, -100, -100)).toBeNull();
  });

  it("at the right view, Z is the screen horizontal: vertical drags change nothing", () => {
    const shape = boxShape();
    const right: Camera = { ...INITIAL_CAMERA, yaw: Math.PI / 2, pitch: 0.0001 };
    const dir = zScreenDirection(shape, right, W, H)!;
    expect(Math.abs(dir.ux)).toBeGreaterThan(Math.abs(dir.uy) * 10);
    const pxPerMm = Math.hypot(dir.ux, dir.uy);
    const unit = { x: dir.ux / pxPerMm, y: dir.uy / pxPerMm };
    const delta = depthDeltaForDrag(shape, right, W, H, 10 * pxPerMm * unit.x, 10 * pxPerMm * unit.y)!;
    expect(delta).toBeCloseTo(10, 1);
    const vertical = depthDeltaForDrag(shape, right, W, H, 0, 50)!;
    expect(Math.abs(vertical)).toBeLessThan(1e-6);
  });
});

describe("clampDepth", () => {
  it("keeps depth positive, finite and 2-decimal exact", () => {
    expect(clampDepth(15.126)).toBe(15.13);
    expect(clampDepth(-3)).toBe(0.1);
    expect(clampDepth(Number.NaN)).toBe(1);
    expect(clampDepth(1e9)).toBe(10_000);
  });
});
