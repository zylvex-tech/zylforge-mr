import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import CamPanel from "./CamPanel";
import type { CamSetup } from "../../domain/cam";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
const ipc = vi.mocked(invoke);
const aluminum = { sfm: 300, feed_per_tooth_mm: 0.1, doc_range_mm: [1, 4], woc_range_mm: null };
const steel = { ...aluminum, sfm: 50, feed_per_tooth_mm: 0.02 };
const results = { toolpath: [], gcode: ["G1 X100"], estimated_time_s: 20, total_distance_mm: 100, rapid_count: 1, cutting_count: 1 };

function deferred() {
  let resolve!: (value: string) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<string>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

beforeEach(() => {
  ipc.mockReset();
  ipc.mockImplementation(async (command, args) => JSON.stringify(command === "cam_feeds_speeds_lookup"
    ? (args as { materialFamily: string }).materialFamily === "steel" ? steel : aluminum
    : results));
});
afterEach(cleanup);

describe("CAM input evidence", () => {
  it("looks up the changed material and tool before generating", async () => {
    render(<CamPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Lookup Feeds & Speeds" }));
    await screen.findByText(/SFM: 300/);
    fireEvent.change(screen.getByLabelText("Material:"), { target: { value: "steel" } });
    fireEvent.change(screen.getByLabelText("Tool:"), { target: { value: "HSS" } });
    expect(screen.queryByText(/SFM: 300/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Generate Toolpath" }));
    await screen.findByText("G-code Preview");
    expect(ipc).toHaveBeenCalledWith("cam_feeds_speeds_lookup", { materialFamily: "steel", toolMaterial: "HSS" });
    const call = ipc.mock.calls.find(([command]) => command === "cam_generate_toolpath");
    const setup = JSON.parse((call?.[1] as { setupJson: string }).setupJson) as CamSetup;
    expect(setup.operations[0].spindle_speed_rpm).toBeCloseTo((steel.sfm * 12) / (Math.PI * (10 / 25.4)));
  });

  it("clears old toolpaths after editing depth", async () => {
    render(<CamPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Generate Toolpath" }));
    await screen.findByText("G-code Preview");
    fireEvent.change(screen.getByLabelText("Depth (mm):"), { target: { value: "-5" } });
    expect(screen.queryByText("G-code Preview")).toBeNull();
  });

  it("does not generate from a lookup completed after an input edit", async () => {
    const pending = deferred();
    ipc.mockImplementationOnce(() => pending.promise);
    render(<CamPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Generate Toolpath" }));
    fireEvent.change(screen.getByLabelText("Material:"), { target: { value: "steel" } });
    await act(async () => pending.resolve(JSON.stringify(aluminum)));
    expect(ipc.mock.calls.some(([command]) => command === "cam_generate_toolpath")).toBe(false);
    expect(screen.queryByText(/SFM: 300/)).toBeNull();
  });

  it("keeps the newer lookup when an older response arrives last", async () => {
    const pending = deferred();
    ipc.mockImplementationOnce(() => pending.promise);
    render(<CamPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Lookup Feeds & Speeds" }));
    fireEvent.change(screen.getByLabelText("Material:"), { target: { value: "steel" } });
    fireEvent.click(screen.getByRole("button", { name: "Lookup Feeds & Speeds" }));
    await screen.findByText(/SFM: 50/);
    await act(async () => pending.resolve(JSON.stringify(aluminum)));
    expect(screen.queryByText(/SFM: 300/)).toBeNull();
    expect(screen.getByText(/SFM: 50/)).toBeTruthy();
  });

  it.each(["success", "failure"])("ignores a late generation %s after reset", async (outcome) => {
    const pending = deferred();
    ipc.mockImplementation(async (command) => command === "cam_generate_toolpath" ? pending.promise : JSON.stringify(aluminum));
    render(<CamPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Generate Toolpath" }));
    await waitFor(() => expect(ipc.mock.calls.some(([command]) => command === "cam_generate_toolpath")).toBe(true));
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    await act(async () => outcome === "success" ? pending.resolve(JSON.stringify(results)) : pending.reject(new Error("obsolete toolpath")));
    expect(screen.queryByText("G-code Preview")).toBeNull();
    expect(screen.queryByText(/obsolete toolpath/)).toBeNull();
  });

  it("states the fixed example geometry and preview scope", () => {
    render(<CamPanel />);
    expect(screen.getByText(/Standalone CAM example/)).toBeTruthy();
    expect(screen.getByText(/100 × 50 × 20 mm stock/)).toBeTruthy();
  });
});
