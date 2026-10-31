// InteropPanel contract tests — DATA-007/DATA-008 surface honesty:
// the panel detects the source format, calls the real IPC with the exact
// request shape, reports the kernel-verified facts, and never offers DWG.

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import InteropPanel from "./InteropPanel";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
const ipc = vi.mocked(invoke);

afterEach(cleanup);

const CONVERT_OK = JSON.stringify({
  to_path: "C:/parts/client-part.iges",
  bytes: 48211,
  volume_mm3: 100000.0001,
  area_mm2: 30000.5,
  is_watertight: true,
  face_count: 6,
});

beforeEach(() => {
  ipc.mockReset();
});

function typeInto(label: string, value: string): void {
  fireEvent.change(screen.getByLabelText(label), {
    target: { value },
  });
}

describe("InteropPanel", () => {
  it("lists every supported target and never offers DWG", () => {
    render(<InteropPanel />);
    const select = screen.getByLabelText("Target format") as HTMLSelectElement;
    const options = Array.from(select.options).map((o) => o.value);
    expect(options).toEqual([
      "step",
      "iges",
      "stl",
      "obj",
      "gltf",
      "dxf",
      "svg",
      "3mf",
    ]);
    expect(options).not.toContain("dwg");
    // The DWG honesty note is visible, not buried.
    expect(screen.getByText(/Open Design Alliance licensing/i)).toBeTruthy();
  });

  it("detects the source format and calls the conversion IPC with the exact request", async () => {
    ipc.mockResolvedValueOnce(CONVERT_OK);
    render(<InteropPanel />);
    typeInto("Source file path", "C:/parts/part.stp");
    expect(screen.getByText("step")).toBeTruthy();

    typeInto("Target file path", "C:/parts/part.iges");
    fireEvent.click(screen.getByRole("button", { name: "Convert" }));

    await waitFor(() => {
      expect(ipc).toHaveBeenCalledWith(
        "interop_convert_file",
        expect.objectContaining({
          fromPath: "C:/parts/part.stp",
          toPath: "C:/parts/part.iges",
          source: "step",
          target: "iges",
        }),
      );
    });
    await waitFor(() => {
      expect(screen.getByText(/48,211 bytes/)).toBeTruthy();
      expect(screen.getByText(/watertight/)).toBeTruthy();
    });
  });

  it("surfaces the kernel's typed refusal verbatim", async () => {
    ipc.mockRejectedValueOnce(
      "CONVERT_TARGET_UNSUPPORTED: 'dwg' — supported targets: step, iges, stl, obj, gltf, dxf, svg, 3mf",
    );
    render(<InteropPanel />);
    typeInto("Source file path", "C:/p/a.step");
    typeInto("Target file path", "C:/p/a.dwg");
    fireEvent.click(screen.getByRole("button", { name: "Convert" }));
    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain(
        "CONVERT_TARGET_UNSUPPORTED",
      );
    });
  });

  it("exports a drawing DXF through engdoc_export_drawing_dxf", async () => {
    ipc.mockResolvedValueOnce("Wrote 8123 bytes of DXF (R12, 4 views) to C:/d/a.dxf");
    render(<InteropPanel />);
    typeInto("DXF output path", "C:/d/a.dxf");
    typeInto("Part name for the title block", "Bracket");
    fireEvent.click(screen.getByRole("button", { name: "Export DXF drawing" }));

    await waitFor(() => {
      expect(ipc).toHaveBeenCalledWith(
        "engdoc_export_drawing_dxf",
        expect.objectContaining({
          path: "C:/d/a.dxf",
          partName: "Bracket",
        }),
      );
    });
    await waitFor(() => {
      expect(screen.getByText(/R12, 4 views/)).toBeTruthy();
    });
  });
});
