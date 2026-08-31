import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import MeasurementPanel from "./MeasurementPanel";
import type { ShapeResult } from "./geometry-contract";
import { useMeasurementStore } from "../../store/useMeasurementStore";
import { useViewportStore } from "../../store/useViewportStore";
import type { MeasurementResult } from "../../domain/measurement";

// A confirmed geometry only needs to be truthy for the panel's gate; the panel
// reads no ShapeResult fields, so a hollow cast is honest here.
const LOADED = {} as unknown as ShapeResult;

const KERNEL = "OCCT 8.0.0 (cadrum 0.8.16)";

const volume: MeasurementResult = {
  kind: "volume",
  entities: [{ entity: "solid" }],
  value: { shape: "scalar", value: 6000 },
  unit: "mm^3",
  tolerance: 0,
  method: "GProp_GProps::Mass",
  kernel: KERNEL,
  geometry_revision: "abcdef1234567890",
  validated: true,
  generated_at_unix_ms: 1,
};

const edgeLength: MeasurementResult = {
  kind: "edge_length",
  entities: [{ entity: "edge", id: "5" }],
  value: { shape: "scalar", value: 20 },
  unit: "mm",
  tolerance: 1e-6,
  method: "polyline-sum",
  kernel: KERNEL,
  geometry_revision: "abcdef1234567890",
  validated: true,
  generated_at_unix_ms: 1,
};

const initialMeasure = useMeasurementStore.getState();

describe("MeasurementPanel", () => {
  beforeEach(() => {
    useMeasurementStore.setState({
      solid: [],
      result: null,
      busy: false,
      error: null,
      angle: initialMeasure.angle,
    });
    useViewportStore.setState({ confirmed: null, selection: null });
  });
  afterEach(() => cleanup());

  it("gates on a loaded model instead of pretending to measure nothing", () => {
    render(<MeasurementPanel />);
    expect(screen.getByText(/load a model to measure/i)).toBeTruthy();
  });

  it("displays each kernel measurement with its full provenance", () => {
    useViewportStore.setState({ confirmed: LOADED });
    useMeasurementStore.setState({ solid: [volume, edgeLength] });

    render(<MeasurementPanel />);

    // Kind label + formatted value/unit.
    expect(screen.getByText("Volume")).toBeTruthy();
    expect(screen.getByText("6000 mm³")).toBeTruthy();
    expect(screen.getByText("Edge length")).toBeTruthy();
    expect(screen.getByText("20 mm")).toBeTruthy();

    // Selected entities.
    expect(screen.getByText("Solid")).toBeTruthy();
    expect(screen.getByText("Edge #5")).toBeTruthy();

    // Kernel/method provenance + geometry revision + validation state.
    expect(screen.getAllByText(KERNEL).length).toBe(2);
    expect(screen.getByText("GProp_GProps::Mass")).toBeTruthy();
    expect(screen.getByText("polyline-sum")).toBeTruthy();
    expect(screen.getAllByText("rev abcdef12").length).toBe(2);
    expect(screen.getAllByText("validated").length).toBe(2);
  });

  it("surfaces a kernel measurement error verbatim rather than hiding it", () => {
    useViewportStore.setState({ confirmed: LOADED });
    useMeasurementStore.setState({ error: "NON_LINEAR_EDGE: edge 7 is not straight" });

    render(<MeasurementPanel />);

    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("NON_LINEAR_EDGE");
  });

  it("captures two viewport-selected edges and measures the angle between them", () => {
    const angleMock = vi.fn();
    useViewportStore.setState({ confirmed: LOADED, selection: { kind: "edge", id: "3" } });
    useMeasurementStore.setState({ angle: angleMock });

    render(<MeasurementPanel />);

    // Angle cannot be measured until both edges are captured.
    const measureBtn = screen.getByRole("button", { name: /measure angle/i });
    expect(measureBtn.hasAttribute("disabled")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: /set edge a/i }));
    act(() => useViewportStore.setState({ selection: { kind: "edge", id: "7" } }));
    fireEvent.click(screen.getByRole("button", { name: /set edge b/i }));

    expect(screen.getByRole("button", { name: /measure angle/i }).hasAttribute("disabled")).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: /measure angle/i }));
    expect(angleMock).toHaveBeenCalledWith("3", "7");
  });

  it("measures the straight-line distance between two real model endpoints", () => {
    // A confirmed shape whose edges carry real kernel-measured endpoints.
    const SHAPE = {
      edges: [
        { id: "1", start_mm: [0, 0, 0], end_mm: [30, 0, 0], is_closed: false, length_mm: 30 },
        { id: "2", start_mm: [30, 0, 0], end_mm: [30, 40, 0], is_closed: false, length_mm: 40 },
      ],
    } as unknown as ShapeResult;
    const distanceMock = vi.fn();

    useViewportStore.setState({ confirmed: SHAPE, selection: null });
    useMeasurementStore.setState({ distance: distanceMock });

    render(<MeasurementPanel />);

    // The measure button is disabled until two distinct points are chosen.
    const measureBtn = screen.getByRole("button", { name: /measure distance/i });
    expect(measureBtn.hasAttribute("disabled")).toBe(true);

    // Pick point A = (0,0,0) and point B = (30,40,0) from the real endpoints.
    const pointA = screen.getByLabelText("Point A") as HTMLSelectElement;
    fireEvent.change(pointA, { target: { value: "0.00000,0.00000,0.00000" } });
    const pointB = screen.getByLabelText("Point B") as HTMLSelectElement;
    fireEvent.change(pointB, { target: { value: "30.0000,40.0000,0.00000" } });

    expect(measureBtn.hasAttribute("disabled")).toBe(false);

    fireEvent.click(measureBtn);
    expect(distanceMock).toHaveBeenCalledWith([0, 0, 0], [30, 40, 0]);

    // Both selections are shown to the user.
    expect(screen.getByText(/A: Point \(0, 0, 0\)/)).toBeTruthy();
    expect(screen.getByText(/B: Point \(30, 40, 0\)/)).toBeTruthy();
  });
});
