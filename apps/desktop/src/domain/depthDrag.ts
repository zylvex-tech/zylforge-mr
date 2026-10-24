// depthDrag — screen-drag → extrude-depth math for the viewport drag handle.
//
// The handle is a small square anchored to the projected top of the model's Z
// span. Dragging it must change the extrusion DEPTH in millimetres, not
// pixels: the drag vector is projected onto the model +Z axis's SCREEN
// direction, computed from the same projection the viewport draws with, so
// the mapping is exact for every camera where Z is visible.
//
// Truth rules:
//   * The depth value shown during a drag is the value that WILL be applied;
//     the applied value is the kernel-verified feature parameter.
//   * When Z is parallel to the view direction (front view), a drag cannot
//     change depth — the handle reports null rather than pretending.
//   * A rejected edit (fail-closed kernel) leaves the model untouched and
//     cancels the drag.

import { project, type Camera } from "../components/engineering/viewport-math";
import type { ShapeResult } from "../components/engineering/geometry-contract";

/** Screen position of the handle anchor, in canvas CSS pixels. */
export interface HandleAnchor {
  x: number;
  y: number;
  /** Model-space Z span the anchor sits on top of (the visible depth). */
  depthMm: number;
}

/**
 * Project the top-centre of the model's Z span to a screen anchor.
 *
 * `project()` expects MODEL-SPACE millimetres (it normalises by the bounds'
 * centre/extent internally) — passing pre-normalised points double-normalises
 * and lands the anchor 100× off for a 100 mm part.
 */
export function handleAnchor(
  shape: ShapeResult,
  camera: Camera,
  width: number,
  height: number,
): HandleAnchor | null {
  const [xmin, ymin, zmin, xmax, ymax, zmax] = shape.bounding_box_mm;
  const top: [number, number, number] = [(xmin + xmax) / 2, (ymin + ymax) / 2, zmax];
  const projected = project(top, camera, shape.bounding_box_mm, width, height);
  return { x: projected.x, y: projected.y, depthMm: zmax - zmin };
}

/**
 * Screen-space direction of the model +Z axis, in pixels per millimetre.
 *
 * `u` is the 2D vector (screen right, screen down) that one millimetre of +Z
 * travel produces on screen. Returns null when Z is parallel to the view
 * direction (front/back view with yaw ≈ 0): there Z projects to a point and a
 * drag cannot change depth honestly.
 */
export function zScreenDirection(
  shape: ShapeResult,
  camera: Camera,
  width: number,
  height: number,
): { ux: number; uy: number } | null {
  const [xmin, ymin, zmin, xmax, ymax, zmax] = shape.bounding_box_mm;
  const center: [number, number, number] = [(xmin + xmax) / 2, (ymin + ymax) / 2, (zmin + zmax) / 2];
  const at = project(center, camera, shape.bounding_box_mm, width, height);
  const oneMm = project([center[0], center[1], center[2] + 1], camera, shape.bounding_box_mm, width, height);
  // Screen y grows downward; project() returns y in the same convention.
  const ux = oneMm.x - at.x;
  const uy = oneMm.y - at.y;
  if (!Number.isFinite(ux) || !Number.isFinite(uy)) return null;
  if (Math.hypot(ux, uy) < 1e-4) return null;
  return { ux, uy };
}

/**
 * Millimetres of depth per pixel of drag along the Z screen direction, plus
 * the unit direction to project the drag onto. Null when Z is not visible.
 */
export function dragToDepth(
  shape: ShapeResult,
  camera: Camera,
  width: number,
  height: number,
): { mmPerPixel: number; ux: number; uy: number } | null {
  const dir = zScreenDirection(shape, camera, width, height);
  if (!dir) return null;
  const length = Math.hypot(dir.ux, dir.uy);
  return { mmPerPixel: 1 / length, ux: dir.ux / length, uy: dir.uy / length };
}

/** Depth change in millimetres for a drag of (dx, dy) screen pixels. */
export function depthDeltaForDrag(
  shape: ShapeResult,
  camera: Camera,
  width: number,
  height: number,
  dx: number,
  dy: number,
): number | null {
  const mapping = dragToDepth(shape, camera, width, height);
  if (!mapping) return null;
  return (dx * mapping.ux + dy * mapping.uy) * mapping.mmPerPixel;
}

/** Clamp a depth to a sane positive range (the kernel rejects non-positive extrusions). */
export function clampDepth(depthMm: number): number {
  if (!Number.isFinite(depthMm)) return 1;
  return Math.max(0.1, Math.min(10_000, Math.round(depthMm * 100) / 100));
}

// ── Which feature the handle edits ──────────────────────────────────────────

/** The subset of a feature-history row the target finder needs. */
export interface DepthTargetRow {
  id: string;
  kind: string;
  suppressed: boolean;
  error: string | null;
  authored_index: number;
  parameters: Record<string, unknown>;
}

/** The extrusion feature the drag handle edits. */
export interface ExtrudeDepthTarget {
  featureId: string;
  /** The kernel parameter the drag writes (extrusions bind dz_mm). */
  paramKey: "dz_mm";
  depthMm: number;
  kindLabel: string;
}

/**
 * The LAST successful +Z extrusion in the session model — the feature a
 * depth drag most naturally edits (the plate's thickness, the wall's height).
 *
 * A suppressed or failed feature is never a drag target: dragging it would
 * edit a feature whose regeneration state is not "what you see". Only
 * ExtrudeProfile/CutExtrude features with a positive numeric dz_mm qualify
 * (the workbench's extrude forms author vector [0, 0, depth]).
 */
export function findExtrudeDepthTarget(rows: DepthTargetRow[]): ExtrudeDepthTarget | null {
  const candidates = rows
    .filter((row) => row.kind === "ExtrudeProfile" || row.kind === "CutExtrude")
    .filter((row) => !row.suppressed && row.error === null)
    .filter((row) => typeof row.parameters?.dz_mm === "number" && Number.isFinite(row.parameters.dz_mm) && row.parameters.dz_mm > 0)
    .sort((a, b) => a.authored_index - b.authored_index);
  const last = candidates[candidates.length - 1];
  if (!last) return null;
  return {
    featureId: last.id,
    paramKey: "dz_mm",
    depthMm: last.parameters.dz_mm as number,
    kindLabel: last.kind === "CutExtrude" ? "Cut extrude" : "Extrude",
  };
}
