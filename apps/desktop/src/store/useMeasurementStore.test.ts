import { afterEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ invokeMock: vi.fn() }));

vi.mock("../domain/ai/runtime", () => ({
  invokeCommand: <T>(cmd: string, args?: Record<string, unknown>) => state.invokeMock(cmd, args) as Promise<T>,
  errorMessage: (error: unknown) => (error instanceof Error ? error.message : String(error)),
  isTauriRuntime: () => true,
}));

import { useMeasurementStore } from "./useMeasurementStore";

function reset() {
  useMeasurementStore.setState({ solid: [], result: null, busy: false, error: null });
  state.invokeMock.mockReset();
}

describe("measurement store", () => {
  afterEach(reset);

  it("loadSolid populates provenance-bound solid measurements", async () => {
    state.invokeMock.mockResolvedValueOnce(
      JSON.stringify([
        {
          kind: "volume",
          entities: [{ entity: "solid" }],
          value: { shape: "scalar", value: 6000 },
          unit: "mm^3",
          tolerance: 0,
          method: "m",
          kernel: "OCCT 8.0.0 (cadrum 0.8.16)",
          geometry_revision: null,
          validated: true,
          generated_at_unix_ms: 1,
        },
      ]),
    );
    await useMeasurementStore.getState().loadSolid();
    const s = useMeasurementStore.getState();
    expect(state.invokeMock).toHaveBeenCalledWith("measure_loaded_solid", undefined);
    expect(s.solid).toHaveLength(1);
    expect(s.solid[0].kernel).toContain("OCCT");
    expect(s.busy).toBe(false);
    expect(s.error).toBeNull();
  });

  it("angle surfaces the kernel's honest refusal for a curved edge", async () => {
    state.invokeMock.mockRejectedValueOnce(
      JSON.stringify({ code: "NON_LINEAR_EDGE", message: "edge is curved" }),
    );
    await useMeasurementStore.getState().angle("1", "2");
    const s = useMeasurementStore.getState();
    expect(s.result).toBeNull();
    expect(s.error).toContain("NON_LINEAR_EDGE");
    expect(s.busy).toBe(false);
  });

  it("distance stores a scalar result", async () => {
    state.invokeMock.mockResolvedValueOnce(
      JSON.stringify({
        kind: "point_to_point_distance",
        entities: [
          { entity: "point", mm: [0, 0, 0] },
          { entity: "point", mm: [3, 4, 0] },
        ],
        value: { shape: "scalar", value: 5 },
        unit: "mm",
        tolerance: 0,
        method: "m",
        kernel: "OCCT 8.0.0 (cadrum 0.8.16)",
        geometry_revision: null,
        validated: true,
        generated_at_unix_ms: 1,
      }),
    );
    await useMeasurementStore.getState().distance([0, 0, 0], [3, 4, 0]);
    expect(useMeasurementStore.getState().result?.value).toEqual({ shape: "scalar", value: 5 });
  });
});
