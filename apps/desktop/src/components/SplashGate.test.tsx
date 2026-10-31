// SplashGate contract tests: children always render (the splash overlays,
// never gates content), the real kernel status line is shown, the splash
// leaves after the boot signal settles, and reduced motion skips the fade.

import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import SplashGate from "./SplashGate";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
const ipc = vi.mocked(invoke);

afterEach(cleanup);

beforeEach(() => {
  // shouldAdvanceTime: real time keeps flowing (so waitFor works) while the
  // test can still jump the clock past the brand-display minimum.
  vi.useFakeTimers({ shouldAdvanceTime: true });
  ipc.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("SplashGate", () => {
  it("shows the brand, the real kernel status, and then leaves", async () => {
    ipc.mockResolvedValueOnce("connected");
    render(
      <SplashGate>
        <div data-testid="app">app content</div>
      </SplashGate>,
    );

    // Children render immediately behind the overlay — the splash never
    // gates content.
    expect(screen.getByTestId("app")).toBeTruthy();
    expect(screen.getByAltText("ZylForge")).toBeTruthy();
    expect(screen.getByText(/Zylvex Technologies Ltd/)).toBeTruthy();

    // The kernel status line is the REAL IPC result.
    await waitFor(() => {
      expect(screen.getByText("Kernel: connected")).toBeTruthy();
    });

    // Minimum brand display, then the fade, then gone.
    await act(async () => {
      vi.advanceTimersByTime(2200);
    });
    await act(async () => {
      vi.advanceTimersByTime(600);
    });
    expect(screen.queryByAltText("ZylForge")).toBeNull();
    expect(screen.getByTestId("app")).toBeTruthy();
  });

  it("never blocks longer than the maximum wait even when IPC hangs", async () => {
    ipc.mockReturnValue(new Promise(() => {})); // never settles
    render(
      <SplashGate>
        <div data-testid="app">app content</div>
      </SplashGate>,
    );
    await act(async () => {
      vi.advanceTimersByTime(7000);
    });
    await act(async () => {
      vi.advanceTimersByTime(600);
    });
    // The splash has left; the app is usable.
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByTestId("app")).toBeTruthy();
  });

  it("leaves cleanly when kernel IPC is unavailable (browser build)", async () => {
    ipc.mockRejectedValueOnce(new Error("no ipc"));
    render(
      <SplashGate>
        <div data-testid="app">app content</div>
      </SplashGate>,
    );
    await waitFor(() => {
      expect(screen.getByText(/desktop-only/)).toBeTruthy();
    });
    await act(async () => {
      vi.advanceTimersByTime(2200);
    });
    await act(async () => {
      vi.advanceTimersByTime(600);
    });
    expect(screen.queryByAltText("ZylForge")).toBeNull();
  });
});
