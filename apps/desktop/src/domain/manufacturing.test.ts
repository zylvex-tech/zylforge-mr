import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import {
  materialsAll,
  manufacturingEstimateCost,
  manufacturingFabricationPlan,
  type CostEstimate,
  type FabricationPlan,
  type KernelMaterial,
} from "./manufacturing";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
const ipc = vi.mocked(invoke);

const kernelMaterials: KernelMaterial[] = [
  { id: "steel_1018", name: "AISI 1018 Steel", category: "Steel", density_kg_m3: 7870, yield_strength_mpa: 370, cost_per_kg_usd: 0.85 },
  { id: "aluminum_6061-t6", name: "6061-T6 Aluminum", category: "Aluminum", density_kg_m3: 2700, yield_strength_mpa: 276, cost_per_kg_usd: 2.50 },
];

const estimate: CostEstimate = {
  line_items: [
    { category: "material", description: "Raw stock", unit_cost: 0.84, quantity: 1, total_cost: 0.84 },
    { category: "machining", description: "CNC 3-axis", unit_cost: 56.25, quantity: 1, total_cost: 56.25 },
  ],
  material_cost: 0.84,
  machining_cost: 56.25,
  labor_cost: 41.25,
  overhead_cost: 45.13,
  total_cost: 143.47,
  currency: "USD",
};

const plan: FabricationPlan = {
  part_name: "Bracket",
  material: "AISI 1018 Steel",
  steps: [
    { step_number: 1, operation: "Stock Preparation", description: "Cut stock", machine: "Bandsaw", estimated_time_min: 5, tools: ["Bandsaw"], notes: "" },
    { step_number: 2, operation: "CNC Milling", description: "Face + profile", machine: "3-axis VMC", estimated_time_min: 40, tools: ["Ø10 end mill"], notes: "Rough then finish" },
  ],
  total_time_min: 45,
  quality_requirements: ["Deburr all edges"],
};

beforeEach(() => {
  ipc.mockReset();
});
afterEach(() => {
  vi.clearAllMocks();
});

describe("materialsAll", () => {
  it("invokes materials_all and parses the kernel material list", async () => {
    ipc.mockResolvedValue(JSON.stringify(kernelMaterials));
    const result = await materialsAll();
    expect(ipc).toHaveBeenCalledWith("materials_all");
    expect(result).toHaveLength(2);
    expect(result[0].id).toBe("steel_1018");
    expect(result[0].cost_per_kg_usd).toBeCloseTo(0.85, 2);
  });

  it("rejects when the kernel errors", async () => {
    ipc.mockRejectedValue(new Error("kernel unavailable"));
    await expect(materialsAll()).rejects.toThrow("kernel unavailable");
  });
});

describe("manufacturingEstimateCost", () => {
  it("serializes CostParams and parses the estimate", async () => {
    ipc.mockResolvedValue(JSON.stringify(estimate));
    const result = await manufacturingEstimateCost({
      material_id: "steel_1018",
      volume_mm3: 125000,
      machining_time_min: 45,
      waste_factor: 1.15,
      machine_rate_usd_hr: 75,
      labor_rate_usd_hr: 55,
      overhead_multiplier: 1.35,
      quantity: 1,
    });
    expect(ipc).toHaveBeenCalledWith("manufacturing_estimate_cost", {
      paramsJson: expect.stringContaining('"material_id":"steel_1018"'),
    });
    expect(result.total_cost).toBeCloseTo(143.47, 2);
    expect(result.line_items).toHaveLength(2);
    expect(result.currency).toBe("USD");
  });

  it("propagates unknown-material errors from the kernel", async () => {
    ipc.mockRejectedValue("Unknown material: a36");
    await expect(
      manufacturingEstimateCost({
        material_id: "a36",
        volume_mm3: 125000,
        machining_time_min: 45,
        waste_factor: 1.15,
        machine_rate_usd_hr: 75,
        labor_rate_usd_hr: 55,
        overhead_multiplier: 1.35,
        quantity: 1,
      }),
    ).rejects.toBe("Unknown material: a36");
  });
});

describe("manufacturingFabricationPlan", () => {
  it("passes camelCase IPC args and parses the plan", async () => {
    ipc.mockResolvedValue(JSON.stringify(plan));
    const result = await manufacturingFabricationPlan("Bracket", "steel_1018", true, false, true, 3.2);
    expect(ipc).toHaveBeenCalledWith("manufacturing_fabrication_plan", {
      partName: "Bracket",
      materialId: "steel_1018",
      hasMilling: true,
      hasTurning: false,
      hasDrilling: true,
      surfaceFinishRaUm: 3.2,
    });
    expect(result.steps).toHaveLength(2);
    expect(result.total_time_min).toBe(45);
    expect(result.quality_requirements).toContain("Deburr all edges");
  });
});
