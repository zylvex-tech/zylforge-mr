import { invoke } from "@tauri-apps/api/core";

// Manufacturing planning — kernel-backed cost estimation and fabrication
// sequencing. The material list comes from the kernel's own database via
// `materials_all` (prefixed ids like "steel_1018"), NOT from the curated
// frontend library in domain/materials.ts, whose short ids ("1018") belong
// to a different namespace and would 404 in `materials::get_material`.

/** Material summary from the kernel's authoritative database. */
export type KernelMaterial = {
  id: string;
  name: string;
  category: string;
  density_kg_m3: number;
  yield_strength_mpa: number;
  cost_per_kg_usd: number;
};

/** Cost estimation inputs (matches kernel manufacturing::CostParams). */
export type CostParams = {
  material_id: string;
  volume_mm3: number;
  machining_time_min: number;
  waste_factor: number;
  machine_rate_usd_hr: number;
  labor_rate_usd_hr: number;
  overhead_multiplier: number;
  quantity: number;
};

/** One measured cost row in an estimate. */
export type CostLineItem = {
  category: string;
  description: string;
  unit_cost: number;
  quantity: number;
  total_cost: number;
};

/** Full cost estimate returned by the kernel. */
export type CostEstimate = {
  line_items: CostLineItem[];
  material_cost: number;
  machining_cost: number;
  labor_cost: number;
  overhead_cost: number;
  total_cost: number;
  currency: string;
};

/** One operation in a fabrication sequence. */
export type FabricationStep = {
  step_number: number;
  operation: string;
  description: string;
  machine: string;
  estimated_time_min: number;
  tools: string[];
  notes: string;
};

/** Kernel-generated fabrication plan. */
export type FabricationPlan = {
  part_name: string;
  material: string;
  steps: FabricationStep[];
  total_time_min: number;
  quality_requirements: string[];
};

/** Load the kernel's material database (id, name, category, density, cost). */
export async function materialsAll(): Promise<KernelMaterial[]> {
  const result = await invoke<string>("materials_all");
  return JSON.parse(result);
}

/** Estimate manufacturing cost for a part volume and machining parameters. */
export async function manufacturingEstimateCost(params: CostParams): Promise<CostEstimate> {
  const result = await invoke<string>("manufacturing_estimate_cost", {
    paramsJson: JSON.stringify(params),
  });
  return JSON.parse(result);
}

/** Generate a fabrication plan (operation sequence) for a part. */
export async function manufacturingFabricationPlan(
  partName: string,
  materialId: string,
  hasMilling: boolean,
  hasTurning: boolean,
  hasDrilling: boolean,
  surfaceFinishRaUm: number,
): Promise<FabricationPlan> {
  const result = await invoke<string>("manufacturing_fabrication_plan", {
    partName,
    materialId,
    hasMilling,
    hasTurning,
    hasDrilling,
    surfaceFinishRaUm,
  });
  return JSON.parse(result);
}
