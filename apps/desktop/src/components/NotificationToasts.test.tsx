import { cleanup, render, screen, act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NotificationToasts } from "./NotificationToasts";
import { useNotifications } from "../domain/notifications";

/**
 * OWNER-GATE FAILURE (2026-10-07): error notifications only incremented the
 * bell badge — on screen a refused Save As was SILENT, and the owner reported
 * "the dialog did not appear" with no visible explanation. The
 * error-honesty invariant: EVERY pushNotification must produce exactly one
 * on-screen toast. Errors persist until dismissed; non-errors auto-dismiss.
 */

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn(async () => "{}") }));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function resetStore(): void {
  useNotifications.setState({ notifications: [], open: false });
}

type PushKind = Parameters<ReturnType<typeof useNotifications.getState>["push"]>[0];

function push(kind: PushKind, title: string, detail?: string): void {
  act(() => {
    useNotifications.getState().push(kind, title, detail);
  });
}

describe("NotificationToasts — every notification is visible on screen", () => {
  beforeEach(() => {
    resetStore();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("an error push surfaces an on-screen toast with the reason", () => {
    render(<NotificationToasts />);
    push("error", "Save As unavailable", "Build or open a model first — the bundled sample is not a project.");
    const toast = screen.getByTestId("notification-toast");
    expect(toast.getAttribute("data-kind")).toBe("error");
    expect(toast.textContent).toContain("Save As unavailable");
    expect(toast.textContent).toContain("Build or open a model first");
  });

  it("error toasts PERSIST until dismissed (auto-dismiss does not hide a refusal)", () => {
    render(<NotificationToasts />);
    push("error", "Save As unavailable", "reason");
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(screen.getByTestId("notification-toast")).toBeTruthy();
    act(() => {
      screen.getByTestId("toast-dismiss").click();
    });
    expect(screen.queryByTestId("notification-toast")).toBeNull();
  });

  it("non-error toasts auto-dismiss after 8 seconds", () => {
    render(<NotificationToasts />);
    push("info", "Grid shown", "Viewport grid toggled.");
    expect(screen.getByTestId("notification-toast")).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(8_500);
    });
    expect(screen.queryByTestId("notification-toast")).toBeNull();
  });

  it("history replayed from the persisted store on mount does NOT toast — only fresh events do", () => {
    // Simulate the persisted store already holding old notifications.
    useNotifications.setState({
      notifications: [
        { id: "old-1", kind: "error", title: "Old failure", timestamp: 1, read: false },
      ],
    });
    render(<NotificationToasts />);
    // Mount primed on history: no toast for it.
    expect(screen.queryByTestId("notification-toast")).toBeNull();
    // A FRESH push toasts.
    push("error", "Save As unavailable", "reason");
    expect(screen.getByTestId("notification-toast").textContent).toContain("Save As unavailable");
  });

  it("multiple pushes stack, newest first, capped at three", () => {
    render(<NotificationToasts />);
    push("info", "one");
    push("info", "two");
    push("error", "three");
    push("info", "four");
    const toasts = screen.getAllByTestId("notification-toast");
    expect(toasts).toHaveLength(3);
    expect(toasts[0].textContent).toContain("four");
  });
});
