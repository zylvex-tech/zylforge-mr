import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import FeaPanel from "./FeaPanel";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
const ipc = vi.mocked(invoke);
const mesh = { nodes: [{ id: 0, x: 0, y: 0, z: 0 }, { id: 1, x: 0.1, y: 0, z: 0 }], elements: [] };
const results = { displacements: [], stresses: [], max_displacement_m: 0.001, max_von_mises_pa: 1000, min_safety_factor: 2, element_count: 0, node_count: 2, converged: true };

function deferred() {
  let resolve!: (value: string) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<string>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

beforeEach(() => {
  ipc.mockReset();
  ipc.mockImplementation(async (command) => JSON.stringify(command === "fea_supported_check"
    ? { supported: true, geometry_type: "box", available_materials: ["a36"] }
    : command === "fea_mesh_generate" ? mesh : results));
});
afterEach(cleanup);

async function generateMesh() {
  fireEvent.click(screen.getByRole("button", { name: "Generate Mesh" }));
  await screen.findByText(/Mesh: 2 nodes/);
}

describe("FEA input evidence", () => {
  it("requires remeshing after dimensions change", async () => {
    render(<FeaPanel />);
    await generateMesh();
    fireEvent.change(screen.getByLabelText("X (mm):"), { target: { value: "200" } });
    expect((screen.getByRole("button", { name: "Run FEA" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByText(/Mesh: 2 nodes/)).toBeNull();
    await generateMesh();
    expect(ipc).toHaveBeenCalledWith("fea_mesh_generate", expect.objectContaining({ dimensions: [200, 20, 10] }));
  });

  it.each([['Material:', '6061-t6'], ['Force X (N):', '2000']])("clears solved results when %s changes", async (label, value) => {
    render(<FeaPanel />);
    await generateMesh();
    fireEvent.click(screen.getByRole("button", { name: "Run FEA" }));
    await screen.findByText("Max Von Mises");
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
    expect(screen.queryByText("Max Von Mises")).toBeNull();
  });

  it("discards a pending mesh after an input edit", async () => {
    const pending = deferred();
    render(<FeaPanel />);
    ipc.mockImplementationOnce(() => pending.promise);
    fireEvent.click(screen.getByRole("button", { name: "Generate Mesh" }));
    fireEvent.change(screen.getByLabelText("Y (mm):"), { target: { value: "30" } });
    await act(async () => pending.resolve(JSON.stringify(mesh)));
    expect(screen.queryByText(/Mesh: 2 nodes/)).toBeNull();
    expect((screen.getByRole("button", { name: "Run FEA" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it.each(["success", "failure"])("ignores a late solve %s after reset", async (outcome) => {
    render(<FeaPanel />);
    await generateMesh();
    const pending = deferred();
    ipc.mockImplementationOnce(() => pending.promise);
    fireEvent.click(screen.getByRole("button", { name: "Run FEA" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    await act(async () => outcome === "success" ? pending.resolve(JSON.stringify(results)) : pending.reject(new Error("obsolete solve")));
    expect(screen.queryByText("Max Von Mises")).toBeNull();
    expect(screen.queryByText(/obsolete solve/)).toBeNull();
  });

  it("states the standalone box and load assumptions", async () => {
    render(<FeaPanel />);
    await waitFor(() => expect(screen.getByText(/Standalone box analysis/)).toBeTruthy());
    expect(screen.getByText(/fixed at X = 0/)).toBeTruthy();
  });
});
