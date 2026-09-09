import { invoke } from "@tauri-apps/api/core";

// ---------------------------------------------------------------------------
// Types — matching the Rust wire shapes exactly
// ---------------------------------------------------------------------------

/** Material properties for FEA analysis */
export type FeaMaterial = {
  name: string;
  elastic_modulus_pa: number;
  poisson_ratio: number;
  density_kg_m3: number;
  yield_strength_pa: number;
};

/** A node in the FEA mesh */
export type FeaNode = {
  id: number;
  x: number;
  y: number;
  z: number;
};

/** A 4-node tetrahedral element */
export type FeaTetra4 = {
  id: number;
  n0: number;
  n1: number;
  n2: number;
  n3: number;
};

/** The FEA mesh */
export type FeaMesh = {
  nodes: FeaNode[];
  elements: FeaTetra4[];
};

/** Boundary condition types */
export type BoundaryCondition =
  | { type: "fixed"; node_ids: number[] }
  | { type: "force"; node_ids: number[]; fx: number; fy: number; fz: number }
  | { type: "pressure"; face_nodes: [number, number, number][]; pressure_pa: number };

/** Per-element stress result */
export type ElementStress = {
  element_id: number;
  von_mises_pa: number;
  principal_pa: [number, number, number];
  safety_factor: number;
};

/** Per-node displacement result */
export type NodeDisplacement = {
  node_id: number;
  dx: number;
  dy: number;
  dz: number;
  magnitude: number;
};

/** Complete FEA results */
export type FeaResults = {
  displacements: NodeDisplacement[];
  stresses: ElementStress[];
  max_displacement_m: number;
  max_von_mises_pa: number;
  min_safety_factor: number;
  element_count: number;
  node_count: number;
  converged: boolean;
};

/** FEA support check result */
export type FeaSupportCheck = {
  supported: boolean;
  geometry_type: string;
  available_materials: string[];
};

// ---------------------------------------------------------------------------
// IPC Commands
// ---------------------------------------------------------------------------

/** Check if FEA is supported for a geometry type */
export async function feaSupportedCheck(geometryType: string): Promise<FeaSupportCheck> {
  const result = await invoke<string>("fea_supported_check", { geometryType });
  return JSON.parse(result);
}

/** Generate a tetrahedral mesh for a box geometry */
export async function feaMeshGenerate(
  geometryType: string,
  dimensions: number[],
  divisions?: number[],
): Promise<FeaMesh> {
  const result = await invoke<string>("fea_mesh_generate", {
    geometryType,
    dimensions,
    divisions: divisions ?? null,
  });
  return JSON.parse(result);
}

/** Run a linear elastic FEA analysis */
export async function feaRunAnalysis(
  materialId: string,
  mesh: FeaMesh,
  boundaryConditions: BoundaryCondition[],
): Promise<FeaResults> {
  const result = await invoke<string>("fea_run_analysis", {
    materialId,
    meshJson: JSON.stringify(mesh),
    boundaryConditions,
  });
  return JSON.parse(result);
}

// ---------------------------------------------------------------------------
// Helper utilities
// ---------------------------------------------------------------------------

/** Format a stress value in Pascals to human-readable */
export function formatStress(pa: number): string {
  if (pa >= 1e9) return `${(pa / 1e9).toFixed(1)} GPa`;
  if (pa >= 1e6) return `${(pa / 1e6).toFixed(1)} MPa`;
  if (pa >= 1e3) return `${(pa / 1e3).toFixed(1)} kPa`;
  return `${pa.toFixed(0)} Pa`;
}

/** Format a displacement in meters to human-readable */
export function formatDisplacement(m: number): string {
  if (m >= 1e-3) return `${(m * 1000).toFixed(3)} mm`;
  if (m >= 1e-6) return `${(m * 1e6).toFixed(1)} µm`;
  return `${(m * 1e9).toFixed(1)} nm`;
}

/** Get safety factor color for visualization */
export function safetyFactorColor(sf: number): string {
  if (sf < 1.0) return "#ff4444"; // Red — yielding
  if (sf < 1.5) return "#ff8800"; // Orange — marginal
  if (sf < 2.5) return "#ffcc00"; // Yellow — acceptable
  return "#44cc44"; // Green — safe
}
