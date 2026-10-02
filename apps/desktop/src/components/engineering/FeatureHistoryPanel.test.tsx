// D0 feature-history panel tests: truthful rows, numeric parameter editing
// through the kernel's fail-closed command, and honest error surfacing.

import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import FeatureHistoryPanel, {
  numericParametersOf,
  type FeatureHistoryRow,
} from "./FeatureHistoryPanel";

// Mock the Tauri invoke surface the panel uses.
const invokeMock = vi.fn();
vi.mock("@tauri-apps/api/core", () => ({
  invoke: (...args: unknown[]) => invokeMock(...args),
}));

vi.mock("../../domain/ai/runtime", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../domain/ai/runtime")>();
  return { ...actual, isTauriRuntime: () => true };
});

const ROWS: FeatureHistoryRow[] = [
  {
    id: "f-plate",
    kind: "ExtrudeProfile",
    state: "Authored",
    suppressed: false,
    error: null,
    authored_index: 0,
    parameters: { dz_mm: 12, dx_mm: 0, dy_mm: 0 },
  },
  {
    id: "f-hole",
    kind: "HoleBody",
    state: "Authored",
    suppressed: false,
    error: null,
    authored_index: 1,
    parameters: { radius_mm: 5 },
  },
  {
    id: "f-bad",
    kind: "FilletEdges",
    state: "Authored",
    suppressed: false,
    error: "BLEND_FAILED: OCCT could not apply",
    authored_index: 2,
    parameters: { radius_mm: 3 },
  },
];

describe("numericParametersOf", () => {
  it("extracts only finite numeric parameters, sorted by key", () => {
    const params = numericParametersOf(ROWS[0]);
    expect(params.map((p) => p.key)).toEqual(["dx_mm", "dy_mm", "dz_mm"]);
  });

  it("ignores non-numeric and non-finite values", () => {
    const params = numericParametersOf({
      ...ROWS[0],
      parameters: { a: 1, b: "text", c: Number.NaN, d: 2 },
    });
    expect(params.map((p) => p.key)).toEqual(["a", "d"]);
  });
});

describe("FeatureHistoryPanel", () => {
  beforeEach(() => {
    invokeMock.mockReset();
    invokeMock.mockImplementation((cmd: string) => {
      if (cmd === "get_feature_history") return Promise.resolve(JSON.stringify(ROWS));
      if (cmd === "get_session_project_status")
        return Promise.resolve(JSON.stringify({ dirty: true, feature_count: 3 }));
      return Promise.reject(new Error("unexpected command " + cmd));
    });
  });

  afterEach(() => cleanup());

  it("renders the real feature rows in authored order with honest state", async () => {
    render(<FeatureHistoryPanel />);
    await waitFor(() => expect(screen.getByTestId("feature-row-f-plate")).toBeTruthy());
    expect(screen.getByTestId("feature-row-f-hole")).toBeTruthy();
    // The failed feature shows its real failure badge and carries the kernel's
    // error in its accessible title — never hidden.
    expect(screen.getByText("failed")).toBeTruthy();
    const badRow = screen.getByTestId("feature-row-f-bad");
    expect(badRow.getAttribute("title")).toContain("BLEND_FAILED");
  });

  it("edits a numeric parameter through the kernel and reports the measured result", async () => {
    invokeMock.mockImplementation((cmd: string) => {
      if (cmd === "get_feature_history") return Promise.resolve(JSON.stringify(ROWS));
      if (cmd === "get_session_project_status")
        return Promise.resolve(JSON.stringify({ dirty: true }));
      if (cmd === "edit_feature_parameters")
        return Promise.resolve(
          JSON.stringify({
            feature_id: "f-plate",
            fingerprint: "abc",
            volume_mm3: 300000,
            is_watertight: true,
            face_count: 6,
          }),
        );
      return Promise.reject(new Error("unexpected command " + cmd));
    });

    const onLog = vi.fn();
    render(<FeatureHistoryPanel onLog={onLog} />);
    await waitFor(() => expect(screen.getByTestId("feature-row-f-plate")).toBeTruthy());
    fireEvent.click(screen.getByTestId("feature-row-f-plate"));

    const dzInput = await waitFor(() =>
      screen.getByDisplayValue("12"),
    ) as HTMLInputElement;
    fireEvent.change(dzInput, { target: { value: "20" } });
    fireEvent.click(screen.getByText("Apply & regenerate"));

    await waitFor(() =>
      expect(
        invokeMock.mock.calls.some(
          (call) =>
            call[0] === "edit_feature_parameters" &&
            (call[1] as { parameters: Record<string, number> }).parameters.dz_mm === 20,
        ),
      ).toBe(true),
    );
    await waitFor(() => expect(onLog).toHaveBeenCalledWith(
      expect.stringContaining("300000"),
      "ok",
    ));
  });

  it("surfaces the kernel's named rejection instead of faking success", async () => {
    invokeMock.mockImplementation((cmd: string) => {
      if (cmd === "get_feature_history") return Promise.resolve(JSON.stringify(ROWS));
      if (cmd === "get_session_project_status") return Promise.resolve("{}");
      if (cmd === "edit_feature_parameters")
        return Promise.reject(
          "PARAMETER_EDIT_REJECTED: the edited model will not plan: REFERENCE_INVALIDATED",
        );
      return Promise.reject(new Error("unexpected command " + cmd));
    });

    render(<FeatureHistoryPanel />);
    await waitFor(() => expect(screen.getByTestId("feature-row-f-plate")).toBeTruthy());
    fireEvent.click(screen.getByTestId("feature-row-f-plate"));
    fireEvent.click(await screen.findByText("Apply & regenerate"));

    const alert = await waitFor(() => screen.getByRole("alert"));
    expect(alert.textContent).toContain("PARAMETER_EDIT_REJECTED");
  });
});
