// Measurement store — holds the loaded solid's provenance-bound measurements
// and the most recent interactive measurement (distance/angle). It delegates to
// the guarded IPC client; the kernel remains the sole source of numeric truth.
// Errors (including honest "curved edge" refusals) are surfaced, never hidden.

import { create } from "zustand";
import { errorMessage } from "../domain/ai/runtime";
import {
  fetchSolidMeasurements,
  measureEdgeAngle,
  measurePointDistance,
  parseMeasurementError,
  type MeasurementResult,
} from "../domain/measurement";

type MeasurementStore = {
  solid: MeasurementResult[];
  result: MeasurementResult | null;
  busy: boolean;
  error: string | null;
  loadSolid: () => Promise<void>;
  distance: (a: [number, number, number], b: [number, number, number]) => Promise<void>;
  angle: (edgeA: string, edgeB: string) => Promise<void>;
  clear: () => void;
};

function toMessage(error: unknown): string {
  const raw = errorMessage(error);
  const parsed = parseMeasurementError(raw);
  return parsed ? `${parsed.code}: ${parsed.message}` : raw;
}

export const useMeasurementStore = create<MeasurementStore>((set) => ({
  solid: [],
  result: null,
  busy: false,
  error: null,

  loadSolid: async () => {
    set({ busy: true, error: null });
    try {
      const solid = await fetchSolidMeasurements();
      set({ solid, busy: false });
    } catch (error) {
      set({ busy: false, error: toMessage(error) });
    }
  },

  distance: async (a, b) => {
    set({ busy: true, error: null });
    try {
      const result = await measurePointDistance(a, b);
      set({ result, busy: false });
    } catch (error) {
      set({ busy: false, error: toMessage(error), result: null });
    }
  },

  angle: async (edgeA, edgeB) => {
    set({ busy: true, error: null });
    try {
      const result = await measureEdgeAngle(edgeA, edgeB);
      set({ result, busy: false });
    } catch (error) {
      set({ busy: false, error: toMessage(error), result: null });
    }
  },

  clear: () => set({ result: null, error: null }),
}));
