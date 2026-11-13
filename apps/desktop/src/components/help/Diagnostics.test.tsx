import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Diagnostics from "./Diagnostics";

// In the jsdom/browser build the Tauri dynamic import resolves but the invoke
// call throws (no __TAURI_INTERNALS__), which is exactly the honest
// "NOT AVAILABLE" path the page must render.
vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn().mockRejectedValue(new Error("no Tauri runtime")),
}));

beforeEach(() => {
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
    configurable: true,
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Diagnostics - real probes, copyable report", () => {
  it("renders the version row from the real app-version probe", () => {
    render(<Diagnostics />);
    const rows = screen.getByTestId("diagnostics-rows");
    expect(rows.textContent).toContain("ZylForge version");
    expect(rows.textContent).toContain("v0.1.0");
  });

  it("never claims the kernel works without evidence: browser build says NOT AVAILABLE", async () => {
    render(<Diagnostics />);
    await waitFor(() => expect(screen.getByTestId("diagnostics-rows").textContent).toContain("NOT AVAILABLE"));
    expect(screen.getByTestId("diagnostics-rows").textContent).toContain("no kernel IPC");
  });

  it("copies a report containing exactly the probed facts and no secret material", async () => {
    render(<Diagnostics />);
    await waitFor(() => expect(screen.getByTestId("diagnostics-rows").textContent).toContain("NOT AVAILABLE"));
    fireEvent.click(screen.getByRole("button", { name: "Copy diagnostics report" }));
    await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalled());
    const text = (navigator.clipboard.writeText as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(text).toContain("ZylForge diagnostics report");
    expect(text).toContain("ZylForge version: v0.1.0");
    expect(text).toContain("Geometry kernel: NOT AVAILABLE");
    expect(text).not.toMatch(/api[-_]?key|secret|token/i);
  });

  it("gives visible confirmation that the copy happened", async () => {
    render(<Diagnostics />);
    await waitFor(() => expect(screen.getByTestId("diagnostics-rows").textContent).toContain("NOT AVAILABLE"));
    fireEvent.click(screen.getByRole("button", { name: "Copy diagnostics report" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Report copied to clipboard" })).toBeTruthy());
  });
});
