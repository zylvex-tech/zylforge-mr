import { invoke } from "@tauri-apps/api/core";

// ---------------------------------------------------------------------------
// Types — matching the Rust wire shapes exactly
// ---------------------------------------------------------------------------

export type ComponentId = { id: string };
export type FaceRef = { component: ComponentId; face_id: number; face_key?: string | null };

export type ComponentInstance = {
  id: ComponentId;
  name: string;
  feature_id: string;
  transform: number[][];
  fixed: boolean;
};

export type MateType = "Coincident" | "Parallel" | "Perpendicular" | "Tangent" | "Distance";

export type MateConstraint = {
  id: string;
  mate_type: MateType;
  face_a: FaceRef;
  face_b: FaceRef;
  value_mm: number | null;
};

export type InterferencePair = {
  component_a: ComponentId;
  component_b: ComponentId;
  overlap_volume_hint_mm3: number;
};

export type InterferenceReport = {
  has_interference: boolean;
  pairs: InterferencePair[];
};

export type ExplodedPosition = {
  component_id: ComponentId;
  original_position: [number, number, number];
  exploded_position: [number, number, number];
};

// ---------------------------------------------------------------------------
// IPC wrappers
// ---------------------------------------------------------------------------

/** Detect interference between assembly components via bounding-box overlap. */
export async function detectInterference(
  components: ComponentInstance[],
  defaultExtentMm: number,
): Promise<InterferenceReport> {
  const json = await invoke<string>("assembly_detect_interference", {
    componentsJson: JSON.stringify(components),
    defaultExtentMm,
  });
  return JSON.parse(json);
}

/** Generate an exploded view by scaling component offsets from centroid. */
export async function generateExplodedView(
  components: ComponentInstance[],
  scaleFactor: number,
): Promise<ExplodedPosition[]> {
  const json = await invoke<string>("assembly_generate_exploded_view", {
    componentsJson: JSON.stringify(components),
    scaleFactor,
  });
  return JSON.parse(json);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Create a new component instance with identity transform. */
export function createComponent(
  id: string,
  name: string,
  featureId: string,
): ComponentInstance {
  return {
    id: { id },
    name,
    feature_id: featureId,
    transform: [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ],
    fixed: false,
  };
}

/** Translate a component by (dx, dy, dz). */
export function translateComponent(
  comp: ComponentInstance,
  dx: number,
  dy: number,
  dz: number,
): ComponentInstance {
  const t = comp.transform.map((row) => [...row]);
  t[3][0] += dx;
  t[3][1] += dy;
  t[3][2] += dz;
  return { ...comp, transform: t };
}
