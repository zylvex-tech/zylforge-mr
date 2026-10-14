import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import FeaValidationReportPanel from "./FeaValidationReportPanel";
import { useLastFeaRun, type FeaRunRecord } from "../../domain/feaValidationReport";

// EDU-016 — validation reports render ONLY from a recorded structural run:
// empty store → honest empty state; seeded run → evidence table + verdict.

const RUN: FeaRunRecord = {
  ran_at: "2026-09-25T12:00:00.000Z",
  analysis: "structural",
  geometry_type: "box",
  dims_mm: { dx: 100, dy: 20, dz: 10 },
  material_id: "a36",
  material_label: "A36 Steel",
  applied_force_n: 10000,
  boundary_conditions: [
    { type: "fixed", node_count: 45, detail: "no translation" },
    { type: "force", node_count: 45, detail: "fx=10000 N, fy=0 N, fz=0 N" },
  ],
  mesh: { nodes: 840, elements: 3120 },
  results: {
    max_displacement_m: 0.00012,
    max_von_mises_pa: 82_000_000,
    min_safety_factor: 2.66,
    converged: true,
    solver: "linear-elastic",
  },
};

beforeEach(() => useLastFeaRun.setState({ run: null }));
afterEach(cleanup);

describe("FeaValidationReportPanel — solver evidence only", () => {
  it("renders an honest empty state when no run is recorded", () => {
    render(<FeaValidationReportPanel />);
    expect(
      screen.getByText("No structural FEA run recorded this session"),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Download JSON" })).toBeNull();
  });

  it("renders the evidence table and pass verdict from a recorded run", () => {
    useLastFeaRun.setState({ run: RUN });
    render(<FeaValidationReportPanel />);

    expect(screen.getByText(/Validation evidence — FEA-2026-09-25T12-00-00-000Z/)).toBeTruthy();
    expect(screen.getByRole("status").textContent).toMatch(/PASS/);
    expect(screen.getByText("A36 Steel")).toBeTruthy();
    expect(screen.getByText("840 nodes / 3120 elements")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Download JSON" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Download Markdown" })).toBeTruthy();
  });

  it("shows a FAIL banner when the solver safety factor is below 1", () => {
    useLastFeaRun.setState({
      run: { ...RUN, results: { ...RUN.results, min_safety_factor: 0.5 } },
    });
    render(<FeaValidationReportPanel />);
    expect(screen.getByRole("status").textContent).toMatch(/FAIL/);
    expect(screen.getByRole("status").textContent).toContain("0.50");
  });

  it("refuses to score a non-converged solve", () => {
    useLastFeaRun.setState({
      run: { ...RUN, results: { ...RUN.results, converged: false } },
    });
    render(<FeaValidationReportPanel />);
    expect(screen.getByRole("status").textContent).toMatch(/NOT-CONVERGED/);
    expect(screen.getByRole("status").textContent).toMatch(/not valid evidence/i);
  });

  it("keeps the empty state after clearing the record", () => {
    useLastFeaRun.setState({ run: RUN });
    const { rerender } = render(<FeaValidationReportPanel />);
    expect(screen.queryByText("No structural FEA run recorded this session")).toBeNull();
    useLastFeaRun.setState({ run: null });
    rerender(<FeaValidationReportPanel />);
    expect(screen.getByText("No structural FEA run recorded this session")).toBeTruthy();
  });

  // The download handler builds a Blob URL — assert the click path does not
  // throw. The stub is UNCONDITIONAL: vitest's own URL.createObjectURL shim
  // exists in this environment but crashes on jsdom Blobs ("reading
  // '_buffer'"), and the crash surfaces as an unhandled error AFTER the test
  // passes — fatal on CI. The test's purpose is the click path, not the
  // Blob implementation, so the environment seam is stubbed outright.
  it("handles a download click without throwing", () => {
    const realCreate = URL.createObjectURL;
    const realRevoke = URL.revokeObjectURL;
    URL.createObjectURL = () => "blob:fake";
    URL.revokeObjectURL = () => undefined;
    try {
    useLastFeaRun.setState({ run: RUN });
    render(<FeaValidationReportPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Download JSON" }));
    fireEvent.click(screen.getByRole("button", { name: "Download Markdown" }));
    // No throw = pass; the panel stays rendered.
    expect(screen.getByRole("status")).toBeTruthy();
    } finally {
      URL.createObjectURL = realCreate;
      URL.revokeObjectURL = realRevoke;
    }
  });
});
