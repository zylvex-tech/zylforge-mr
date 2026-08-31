import { afterEach, describe, expect, it, vi } from "vitest";
import { dispatchCommand, isCommandActive, onCommand, useCommandBus } from "./commandBus";

describe("command bus", () => {
  afterEach(() => {
    useCommandBus.setState({ listeners: [], handlerCounts: {} });
    vi.restoreAllMocks();
  });

  it("delivers a dispatched command to subscribed handlers", () => {
    const handler = vi.fn();
    const off = useCommandBus.getState().subscribe(handler);
    dispatchCommand({ kind: "viewport:reset-camera" });
    expect(handler).toHaveBeenCalledWith({ kind: "viewport:reset-camera" });
    off();
  });

  it("onCommand filters by kind", () => {
    const reset = vi.fn();
    const zoom = vi.fn();
    const offReset = onCommand("viewport:reset-camera", reset);
    const offZoom = onCommand("viewport:zoom-fit", zoom);
    dispatchCommand({ kind: "viewport:reset-camera" });
    expect(reset).toHaveBeenCalledTimes(1);
    expect(zoom).not.toHaveBeenCalled();
    offReset();
    offZoom();
  });

  it("unsubscribing stops delivery", () => {
    const handler = vi.fn();
    const off = useCommandBus.getState().subscribe(handler);
    off();
    dispatchCommand({ kind: "selection:clear" });
    expect(handler).not.toHaveBeenCalled();
  });

  it("a throwing listener does not prevent other listeners from receiving the event", () => {
    const throwing = vi.fn(() => {
      throw new Error("listener failure");
    });
    const ok = vi.fn();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const off1 = useCommandBus.getState().subscribe(throwing);
    const off2 = useCommandBus.getState().subscribe(ok);
    dispatchCommand({ kind: "edit:undo" });
    expect(throwing).toHaveBeenCalled();
    expect(ok).toHaveBeenCalledWith({ kind: "edit:undo" });
    off1();
    off2();
    errorSpy.mockRestore();
  });

  it("tracks active handlers so the menu can gate context commands", () => {
    expect(isCommandActive("viewport:zoom-fit")).toBe(false);
    const off = onCommand("viewport:zoom-fit", () => {});
    expect(isCommandActive("viewport:zoom-fit")).toBe(true);
    expect(useCommandBus.getState().handlerCounts["viewport:zoom-fit"]).toBe(1);
    off();
    expect(isCommandActive("viewport:zoom-fit")).toBe(false);
    expect(useCommandBus.getState().handlerCounts["viewport:zoom-fit"]).toBeUndefined();
  });

  it("dispatchCommand reports whether a command was handled (never a silent no-op)", () => {
    // No handler for edit:copy → reported as unhandled.
    expect(dispatchCommand({ kind: "edit:copy" })).toBe(false);
    const off = onCommand("edit:copy", () => {});
    expect(dispatchCommand({ kind: "edit:copy" })).toBe(true);
    off();
    expect(dispatchCommand({ kind: "edit:copy" })).toBe(false);
  });

  it("counts multiple handlers for one kind and only clears when the last leaves", () => {
    const off1 = onCommand("selection:clear", () => {});
    const off2 = onCommand("selection:clear", () => {});
    expect(useCommandBus.getState().handlerCounts["selection:clear"]).toBe(2);
    off1();
    expect(isCommandActive("selection:clear")).toBe(true);
    off2();
    expect(isCommandActive("selection:clear")).toBe(false);
  });
});
