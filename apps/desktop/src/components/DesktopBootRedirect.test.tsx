import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const navigateMock = vi.fn();
vi.mock("react-router-dom", () => ({
  useNavigate: () => navigateMock,
}));

import DesktopBootRedirect, {
  DESKTOP_BOOT_ROUTE,
  desktopBootTarget,
  __resetDesktopBootGuard,
} from "./DesktopBootRedirect";

type MutableWindow = Record<string, unknown>;

describe("desktopBootTarget", () => {
  it("routes a fresh desktop launch to the offline engineering workbench", () => {
    expect(desktopBootTarget(true, false)).toBe(DESKTOP_BOOT_ROUTE);
  });

  it("does nothing once this session has already booted", () => {
    expect(desktopBootTarget(true, true)).toBeNull();
  });

  it("never redirects the browser build (kernel is desktop-only)", () => {
    expect(desktopBootTarget(false, false)).toBeNull();
    expect(desktopBootTarget(false, true)).toBeNull();
  });
});

describe("DesktopBootRedirect", () => {
  beforeEach(() => {
    navigateMock.mockClear();
    __resetDesktopBootGuard();
  });

  afterEach(() => {
    cleanup();
    delete (window as unknown as MutableWindow).__TAURI_INTERNALS__;
  });

  it("sends the desktop app to the workbench exactly once per session", () => {
    (window as unknown as MutableWindow).__TAURI_INTERNALS__ = {};

    const first = render(<DesktopBootRedirect />);
    expect(navigateMock).toHaveBeenCalledWith(DESKTOP_BOOT_ROUTE, { replace: true });
    first.unmount();

    // A second mount within the same session must not yank the user back to
    // the workbench after they have navigated elsewhere.
    render(<DesktopBootRedirect />);
    expect(navigateMock).toHaveBeenCalledTimes(1);
  });

  it("leaves the browser build alone", () => {
    render(<DesktopBootRedirect />);
    expect(navigateMock).not.toHaveBeenCalled();
  });
});
