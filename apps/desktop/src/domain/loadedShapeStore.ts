// Shared loaded-shape store. StepViewer (and any other loader) pushes the last
// parsed ShapeResult here so surfaces outside the workbench — most notably the
// immersive XR screen — can render the same real kernel geometry without
// re-loading the file. It is deliberately a single slot: "the model currently
// loaded in the app".
import { create } from "zustand";
import type { ShapeResult } from "../components/engineering/geometry-contract";

type LoadedShapeState = {
  shape: ShapeResult | null;
  setShape: (shape: ShapeResult | null) => void;
};

export const useLoadedShape = create<LoadedShapeState>((set) => ({
  shape: null,
  setShape: (shape) => set({ shape }),
}));

/** Imperative push used by loaders (StepViewer success paths). */
export function publishLoadedShape(shape: ShapeResult | null): void {
  useLoadedShape.getState().setShape(shape);
}
