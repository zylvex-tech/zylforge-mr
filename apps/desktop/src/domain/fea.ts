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
  | { type: "pressure"; face_nodes: [number, number, number][]; pressure_pa: number }
  | { type: "thermal"; node_ids: number[]; temperature_k: number }
  | { type: "heat_flux"; face_nodes: [number, number, number][]; flux_w_m2: number }
  | { type: "convection"; face_nodes: [number, number, number][]; h_coeff: number; ambient_temperature_k: number };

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
  solver?: string;
  modal_frequencies_hz?: number[];
  thermal_converged?: boolean;
  max_temperature_k?: number;
  min_temperature_k?: number;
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

/** Run a steady-state thermal analysis */
export async function feaRunThermal(
  materialId: string,
  mesh: FeaMesh,
  boundaryConditions: BoundaryCondition[],
): Promise<{ temperatures: number[]; converged: boolean; max_temperature_k: number; min_temperature_k: number }> {
  const result = await invoke<string>("fea_run_thermal", {
    materialId,
    meshJson: JSON.stringify(mesh),
    boundaryConditions,
  });
  return JSON.parse(result);
}

/** Run a modal analysis to find natural frequencies */
export async function feaRunModal(
  materialId: string,
  mesh: FeaMesh,
  boundaryConditions: BoundaryCondition[],
  nModes: number,
): Promise<{ frequencies_hz: number[]; n_modes: number }> {
  const result = await invoke<string>("fea_run_modal", {
    materialId,
    meshJson: JSON.stringify(mesh),
    boundaryConditions,
    nModes,
  });
  return JSON.parse(result);
}

/** Per-element density from a topology optimization run */
export type ElementDensity = {
  element_id: number;
  density: number;
  compliance: number;
  sensitivity: number;
};

/** Convergence history entry from a topology optimization run */
export type IterationHistory = {
  iteration: number;
  compliance: number;
  max_change: number;
  volume_fraction: number;
};

/** Topology optimization result (matches the Rust TopologyOptResult wire shape). */
export type TopologyOptResult = {
  converged: boolean;
  iterations: number;
  final_compliance: number;
  final_volume_fraction: number;
  elements: ElementDensity[];
  history: IterationHistory[];
  optimized_mesh: FeaMesh;
  removed_elements: number;
  volume_reduction_pct: number;
};

/** Run a SIMP topology optimization on a mesh + loads. */
export async function topoptRun(
  materialId: string,
  mesh: FeaMesh,
  boundaryConditions: BoundaryCondition[],
  volumeFraction: number,
  maxIterations?: number,
): Promise<TopologyOptResult> {
  const result = await invoke<string>("topopt_run", {
    materialId,
    meshJson: JSON.stringify(mesh),
    boundaryConditions,
    volumeFraction,
    maxIterations: maxIterations ?? null,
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

/** Format a temperature in Kelvin to human-readable */
export function formatTemperature(k: number): string {
  return `${k.toFixed(1)} K (${(k - 273.15).toFixed(1)} °C)`;
}

/** Format a frequency in Hz to human-readable */
export function formatFrequency(hz: number): string {
  if (hz >= 1e6) return `${(hz / 1e6).toFixed(2)} MHz`;
  if (hz >= 1e3) return `${(hz / 1e3).toFixed(2)} kHz`;
  return `${hz.toFixed(2)} Hz`;
}

/** Get safety factor color for visualization */
export function safetyFactorColor(sf: number): string {
  if (sf < 1.0) return "#ff4444"; // Red — yielding
  if (sf < 1.5) return "#ff8800"; // Orange — marginal
  if (sf < 2.5) return "#ffcc00"; // Yellow — acceptable
  return "#44cc44"; // Green — safe
}
