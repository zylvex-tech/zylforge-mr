import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import ManufacturingScreen from "./ManufacturingScreen";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
const ipc = vi.mocked(invoke);

const kernelMaterials = [
  { id: "steel_1018", name: "AISI 1018 Steel", category: "Steel", density_kg_m3: 7870, yield_strength_mpa: 370, cost_per_kg_usd: 0.85 },
  { id: "aluminum_6061-t6", name: "6061-T6 Aluminum", category: "Aluminum", density_kg_m3: 2700, yield_strength_mpa: 276, cost_per_kg_usd: 2.50 },
];

beforeEach(() => {
  ipc.mockReset();
  ipc.mockImplementation(async (command: string) => {
    if (command === "materials_all") return JSON.stringify(kernelMaterials);
    return "{}";
  });
});
afterEach(cleanup);

describe("ManufacturingScreen", () => {
  it("loads the material list from the kernel (materials_all), not the frontend library", async () => {
    render(<ManufacturingScreen />);
    await screen.findByText("AISI 1018 Steel");
    expect(ipc).toHaveBeenCalledWith("materials_all");
    // Kernel-prefixed ids are the option values — never the frontend short ids.
    const options = screen.getAllByRole("option").map((o) => (o as HTMLOptionElement).value);
    expect(options).toContain("steel_1018");
    expect(options).toContain("aluminum_6061-t6");
    expect(options).not.toContain("a36");
    expect(options).not.toContain("1018");
  });

  it("defaults to a kernel-prefixed material id", async () => {
    render(<ManufacturingScreen />);
    await screen.findByText("AISI 1018 Steel");
    const select = screen.getByRole("combobox") as HTMLSelectElement;
    expect(select.value).toBe("steel_1018");
  });

  it("runs a cost estimate through the kernel with the selected material id", async () => {
    const estimate = {
      line_items: [
        { category: "material", description: "Raw stock", unit_cost: 0.84, quantity: 1, total_cost: 0.84 },
      ],
      material_cost: 0.84,
      machining_cost: 56.25,
      labor_cost: 41.25,
      overhead_cost: 45.13,
      total_cost: 143.47,
      currency: "USD",
    };
    ipc.mockImplementation(async (command: string, args?: unknown) => {
      if (command === "materials_all") return JSON.stringify(kernelMaterials);
      if (command === "manufacturing_estimate_cost") {
        const params = JSON.parse((args as { paramsJson: string }).paramsJson);
        expect(params.material_id).toBe("aluminum_6061-t6");
        return JSON.stringify(estimate);
      }
      return "{}";
    });

    render(<ManufacturingScreen />);
    await screen.findByText("AISI 1018 Steel");
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "aluminum_6061-t6" } });
    fireEvent.click(screen.getByRole("button", { name: "Estimate Cost" }));

    await screen.findByText("TOTAL");
    expect(await screen.findByText(/\$143\.47/)).toBeTruthy();
    expect(ipc).toHaveBeenCalledWith(
      "manufacturing_estimate_cost",
      expect.objectContaining({ paramsJson: expect.stringContaining('"material_id":"aluminum_6061-t6"') }),
    );
  });

  it("generates a fabrication plan and renders the operation sequence", async () => {
    const plan = {
      part_name: "Bracket",
      material: "6061-T6 Aluminum",
      steps: [
        { step_number: 1, operation: "Stock Preparation", description: "Cut stock", machine: "Bandsaw", estimated_time_min: 5, tools: ["Bandsaw"], notes: "" },
      ],
      total_time_min: 5,
      quality_requirements: ["Deburr all edges"],
    };
    ipc.mockImplementation(async (command: string) => {
      if (command === "materials_all") return JSON.stringify(kernelMaterials);
      if (command === "manufacturing_fabrication_plan") return JSON.stringify(plan);
      return "{}";
    });

    render(<ManufacturingScreen />);
    await screen.findByText("AISI 1018 Steel");
    fireEvent.click(screen.getByRole("button", { name: "Generate Plan" }));

    await screen.findByText("Stock Preparation");
    expect(screen.getByText(/Deburr all edges/)).toBeTruthy();
    expect(ipc).toHaveBeenCalledWith(
      "manufacturing_fabrication_plan",
      expect.objectContaining({ materialId: "steel_1018" }),
    );
  });

  it("surfaces kernel errors without crashing", async () => {
    ipc.mockImplementation(async (command: string) => {
      if (command === "materials_all") return JSON.stringify(kernelMaterials);
      return Promise.reject(new Error("Unknown material: a36"));
    });

    render(<ManufacturingScreen />);
    await screen.findByText("AISI 1018 Steel");
    fireEvent.click(screen.getByRole("button", { name: "Estimate Cost" }));

    await screen.findByRole("alert");
    expect(screen.getByRole("alert").textContent).toContain("Unknown material");
    await waitFor(() => {
      const button = screen.getByRole("button", { name: "Estimate Cost" }) as HTMLButtonElement;
      expect(button.disabled).toBe(false);
    });
  });
});
