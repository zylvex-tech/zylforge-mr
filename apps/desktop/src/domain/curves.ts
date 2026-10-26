// Analytic curves (SURF-002 foundation) — frontend contract for the kernel's
// shared helix definition.
//
// The points come from the kernel (geometry::curves::helix_polyline) — the
// SAME generator the helical-thread feature sweeps — so a UI preview, an
// education animation and a future surfacing feature all consume one
// definition. This module never recomputes the helix locally.

import { invoke } from "@tauri-apps/api/core";

export interface HelixRequest {
  radius_mm: number;
  pitch_mm: number;
  height_mm: number;
  points_per_rev: number;
}

/** Client-side validation mirroring the kernel's typed refusals. */
export function validateHelixRequest(req: HelixRequest): string[] {
  const problems: string[] = [];
  if (!Number.isFinite(req.radius_mm) || req.radius_mm <= 0) {
    problems.push("The helix radius must be a positive number.");
  }
  if (!Number.isFinite(req.pitch_mm) || req.pitch_mm <= 0) {
    problems.push("The helix pitch must be a positive number.");
  }
  if (!Number.isFinite(req.height_mm) || req.height_mm <= 0) {
    problems.push("The helix height must be a positive number.");
  }
  if (!Number.isInteger(req.points_per_rev) || req.points_per_rev < 4 || req.points_per_rev > 256) {
    problems.push("Points per revolution must be an integer from 4 to 256.");
  }
  return problems;
}

/**
 * Sample the kernel's helix polyline. Returns the raw `[x, y, z][]` points;
 * the call is pure arithmetic on the kernel side (no approval, no geometry).
 */
export async function helixPoints(req: HelixRequest): Promise<[number, number, number][]> {
  const problems = validateHelixRequest(req);
  if (problems.length > 0) {
    throw new Error(problems.join(" "));
  }
  const raw = await invoke<string>("curve_helix_points", { ...req });
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error("the kernel returned no helix point list");
  }
  return parsed as [number, number, number][];
}
