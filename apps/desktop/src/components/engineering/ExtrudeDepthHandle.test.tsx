// ExtrudeDepthHandle tests — target selection + the gated drag-edit flow.

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { findExtrudeDepthTarget, type DepthTargetRow } from "../../domain/depthDrag";
import { INITIAL_CAMERA } from "./viewport-math";
import type { ShapeResult } from "./geometry-contract";
import ExtrudeDepthHandle from "./ExtrudeDepthHandle";

afterEach(cleanup);

function boxShape(dz = 15): ShapeResult {
  return {
    source_file: "box.cad",
    volume_mm3: 100 * 80 * dz,
    area_mm2: 20000,
    center_mm: [0, 0, dz / 2],
    bounding_box_mm: [-50, -40, 0, 50, 40, dz],
    is_valid: true,
    is_watertight: true,
    face_count: 6,
    edge_count: 12,
    faces: [],
    edges: [],
    topology: {
      edge_incidence_checked: true,
      boundary_edge_count: 0,
      non_manifold_edge_count: 0,
      invalid_reference_count: 0,
      closed_shell: true,
      orientation_consistency: "consistent",
    },
    mesh: null as unknown as ShapeResult["mesh"],
  };
}

function row(overrides: Partial<DepthTargetRow> = {}): DepthTargetRow {
  return {
    id: "f-plate",
    kind: "ExtrudeProfile",
    suppressed: false,
    error: null,
    authored_index: 0,
    parameters: { dx_mm: 0, dy_mm: 0, dz_mm: 15 },
    ...overrides,
  };
}

const EDIT_OK = JSON.stringify({ feature_id: "f-plate", volume_mm3: 120000, is_watertight: true });
const REGEN_OK = JSON.stringify({ ...boxShape(30), volume_mm3: 100 * 80 * 30 });

function invokeFor(overrides: Partial<Record<string, unknown>> = {}) {
  return vi.fn(async (cmd: string, _args?: Record<string, unknown>) => {
    if (cmd in overrides) {
      const value = overrides[cmd];
      if (value instanceof Error) throw value;
      return value;
    }
    switch (cmd) {
      case "edit_feature_parameters":
        return EDIT_OK;
      case "submission_model_document":
        return JSON.stringify({ features: [] });
      case "regenerate_native_model":
        return REGEN_OK;
      default:
        throw new Error(`unexpected command ${cmd}`);
    }
  });
}

describe("findExtrudeDepthTarget", () => {
  it("picks the last successful +Z extrusion", () => {
    const rows = [
      row({ id: "f-old", authored_index: 0, parameters: { dx_mm: 0, dy_mm: 0, dz_mm: 10 } }),
      row({ id: "f-plate", authored_index: 1, parameters: { dx_mm: 0, dy_mm: 0, dz_mm: 15 } }),
    ];
    expect(findExtrudeDepthTarget(rows)).toEqual({
      featureId: "f-plate",
      paramKey: "dz_mm",
      depthMm: 15,
      kindLabel: "Extrude",
    });
  });

  it("never targets a suppressed or failed feature", () => {
    const rows = [
      row({ suppressed: true, parameters: { dx_mm: 0, dy_mm: 0, dz_mm: 99 } }),
      row({ error: "REGEN_FAILED: boom", parameters: { dx_mm: 0, dy_mm: 0, dz_mm: 99 } }),
    ];
    expect(findExtrudeDepthTarget(rows)).toBeNull();
  });

  it("ignores non-extrusion features and non-positive depths", () => {
    const rows = [
      row({ id: "f-box", kind: "PrimitiveBox", parameters: { dx_mm: 100, dy_mm: 80, dz_mm: 15 } }),
      row({ parameters: { dx_mm: 0, dy_mm: 0, dz_mm: -5 } }),
      row({ parameters: { dx_mm: 0, dy_mm: 0, dz_mm: 0 } }),
    ];
    expect(findExtrudeDepthTarget(rows)).toBeNull();
  });

  it("labels cut extrudes and prefers the latest among mixed features", () => {
    const rows = [
      row({ id: "f-hole", kind: "CutExtrude", authored_index: 1, parameters: { dx_mm: 0, dy_mm: 0, dz_mm: 4 } }),
      row({ id: "f-late", authored_index: 2, parameters: { dx_mm: 0, dy_mm: 0, dz_mm: 7 } }),
    ];
    const target = findExtrudeDepthTarget(rows)!;
    expect(target.featureId).toBe("f-late");
    expect(findExtrudeDepthTarget([rows[0]])!.kindLabel).toBe("Cut extrude");
  });
});

describe("ExtrudeDepthHandle", () => {
  function renderHandle(overrides: Partial<Record<string, unknown>> = {}, target = findExtrudeDepthTarget([row()])!) {
    const invoke = invokeFor(overrides);
    // jsdom has no layout engine: give the canvas real metrics so the
    // handle's placement math (clientWidth/Height + getBoundingClientRect)
    // can run. Offsets stay 0, which is the correct overlay position here.
    const stub = (el: Element): void => {
      Object.defineProperty(el, "clientWidth", { value: 800, configurable: true });
      Object.defineProperty(el, "clientHeight", { value: 420, configurable: true });
      el.getBoundingClientRect = () => ({ x: 0, y: 0, top: 0, left: 0, bottom: 420, right: 800, width: 800, height: 420, toJSON: () => ({}) } as DOMRect);
    };
    const { container } = render(
      <section className="engineering-viewport">
        <canvas width={800} height={420} />
        <ExtrudeDepthHandle shape={boxShape()} camera={{ ...INITIAL_CAMERA }} target={target} invoke={invoke as never} />
      </section>,
    );
    for (const el of container.querySelectorAll("canvas, section")) stub(el);
    // The placement memo ran before the stub existed (clientWidth 0); the
    // component re-derives on window resize, which is exactly what a real
    // layout change fires.
    window.dispatchEvent(new Event("resize"));
    return invoke;
  }

  it("renders with the kernel's current depth", async () => {
    renderHandle();
    const handle = await screen.findByTestId("extrude-depth-handle");
    expect(handle.textContent).toContain("15.00 mm");
    expect(handle.textContent).toContain("extrude");
    expect(handle.getAttribute("aria-valuenow")).toBe("15");
  });

  it("commits the dragged depth through edit_feature_parameters and publishes the replayed shape", async () => {
    const invoke = renderHandle();
    const handle = await screen.findByTestId("extrude-depth-handle");

    fireEvent.pointerDown(handle, { clientX: 400, clientY: 200, pointerId: 1 });
    fireEvent.pointerUp(handle, { pointerId: 1 });
    // A click (no movement) edits nothing.
    expect(invoke).not.toHaveBeenCalled();

    // A real gesture: pointerdown → move 10 px along +Z's screen direction → up.
    fireEvent.pointerDown(handle, { clientX: 400, clientY: 200, pointerId: 2 });
    fireEvent.pointerMove(handle, { clientX: 400, clientY: 200, pointerId: 2 });
    fireEvent.pointerUp(handle, { pointerId: 2 });
    expect(invoke).not.toHaveBeenCalled();

    // Drag: +Z's screen direction at the default camera is down-left; move the
    // pointer that way far enough for the clamped delta to differ from 15 mm.
    fireEvent.pointerDown(handle, { clientX: 400, clientY: 200, pointerId: 3 });
    fireEvent.pointerMove(handle, { clientX: 340, clientY: 260, pointerId: 3 });
    fireEvent.pointerUp(handle, { pointerId: 3 });

    await waitFor(() => expect(invoke).toHaveBeenCalledWith("edit_feature_parameters", expect.anything()));
    const call = invoke.mock.calls.find(([cmd]) => cmd === "edit_feature_parameters")!;
    const args = call[1] as { featureId: string; parameters: Record<string, number> };
    expect(args.featureId).toBe("f-plate");
    expect(args.parameters.dz_mm).toBeGreaterThan(15);

    await waitFor(() => expect(invoke).toHaveBeenCalledWith("regenerate_native_model", expect.anything()));
  });

  it("reports the kernel's refusal and never publishes when the edit is rejected", async () => {
    const invoke = renderHandle({ edit_feature_parameters: new Error("PARAMETER_EDIT_REJECTED: no") });
    const handle = await screen.findByTestId("extrude-depth-handle");

    fireEvent.pointerDown(handle, { clientX: 400, clientY: 200, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 340, clientY: 260, pointerId: 1 });
    fireEvent.pointerUp(handle, { pointerId: 1 });

    await waitFor(() => expect(handle.textContent).toContain("PARAMETER_EDIT_REJECTED"));
    // No shape was fetched or published — the model is untouched.
    expect(invoke.mock.calls.some(([cmd]) => cmd === "regenerate_native_model")).toBe(false);
  });
});
