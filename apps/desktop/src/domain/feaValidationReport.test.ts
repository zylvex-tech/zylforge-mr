import { describe, expect, it } from "vitest";
import type { BoundaryCondition } from "./fea";
import {
  buildValidationReport,
  structuralVerdict,
  summarizeBoundaryConditions,
  validationReportToMarkdown,
  useLastFeaRun,
  type FeaRunRecord,
} from "./feaValidationReport";

// Validation evidence (Education → EDU-016): the report must contain only
// solver-derived numbers, the verdict must come from convergence + safety
// factor alone, and markdown must reproduce the same evidence.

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

describe("summarizeBoundaryConditions", () => {
  it("summarizes every BC type without carrying node id lists", () => {
    const bcs: BoundaryCondition[] = [
      { type: "fixed", node_ids: [1, 2, 3] },
      { type: "force", node_ids: [4, 5], fx: 10, fy: 0, fz: -3 },
      { type: "thermal", node_ids: [6], temperature_k: 373.15 },
      { type: "pressure", face_nodes: [[1, 2, 3]], pressure_pa: 5000 },
      { type: "heat_flux", face_nodes: [[1, 2, 3], [2, 3, 4]], flux_w_m2: 900 },
      {
        type: "convection",
        face_nodes: [[1, 2, 3]],
        h_coeff: 10,
        ambient_temperature_k: 293.15,
      },
    ];
    const summaries = summarizeBoundaryConditions(bcs);
    expect(summaries).toHaveLength(6);
    expect(summaries[0]).toEqual({ type: "fixed", node_count: 3, detail: "no translation" });
    expect(summaries[1].detail).toBe("fx=10 N, fy=0 N, fz=-3 N");
    expect(summaries[2].detail).toBe("T=373.15 K");
    expect(summaries[3].node_count).toBe(1);
    expect(summaries[4].detail).toBe("q=900 W/m^2");
    expect(summaries[5].detail).toBe("h=10 W/m^2K, ambient=293.15 K");
    // No node id arrays survive into the evidence.
    expect(JSON.stringify(summaries)).not.toContain("node_ids");
  });
});

describe("structuralVerdict — solver numbers only", () => {
  it("passes when converged and safety factor >= 1", () => {
    const verdict = structuralVerdict({ converged: true, min_safety_factor: 2.66 });
    expect(verdict.status).toBe("pass");
    expect(verdict.statement).toContain("2.66");
  });

  it("fails when converged but safety factor < 1", () => {
    const verdict = structuralVerdict({ converged: true, min_safety_factor: 0.42 });
    expect(verdict.status).toBe("fail");
    expect(verdict.statement).toContain("0.42");
  });

  it("never scores a non-converged solve", () => {
    const verdict = structuralVerdict({ converged: false, min_safety_factor: 9.9 });
    expect(verdict.status).toBe("not-converged");
    expect(verdict.statement).toMatch(/not valid evidence/i);
  });
});

describe("buildValidationReport", () => {
  it("converts SI results to display units and embeds the verdict", () => {
    const report = buildValidationReport(RUN, "2026-09-25T12:05:00.000Z");
    expect(report.report_id).toBe("FEA-2026-09-25T12-00-00-000Z");
    expect(report.source).toBe("kernel-fea-structural");
    expect(report.generated_at).toBe("2026-09-25T12:05:00.000Z");
    expect(report.inputs.material).toBe("A36 Steel");
    expect(report.mesh).toEqual({ nodes: 840, elements: 3120 });
    // 0.00012 m → 0.12 mm; 82 MPa → 82 MPa.
    expect(report.results.max_displacement_mm).toBeCloseTo(0.12, 10);
    expect(report.results.max_von_mises_mpa).toBeCloseTo(82, 10);
    expect(report.verdict.status).toBe("pass");
  });
});

describe("validationReportToMarkdown", () => {
  it("reproduces the same evidence as the structured report", () => {
    const report = buildValidationReport(RUN, "2026-09-25T12:05:00.000Z");
    const md = validationReportToMarkdown(report);
    expect(md).toContain("# Validation report FEA-2026-09-25T12-00-00-000Z");
    expect(md).toContain("| Material | A36 Steel |");
    expect(md).toContain("| Max von Mises stress | 82 MPa |");
    expect(md).toContain("**PASS**");
    expect(md).toContain("computational evidence, not physical measurements");
  });

  it("carries a FAIL verdict through to markdown", () => {
    const report = buildValidationReport(
      { ...RUN, results: { ...RUN.results, min_safety_factor: 0.5 } },
      "2026-09-25T12:05:00.000Z",
    );
    expect(validationReportToMarkdown(report)).toContain("**FAIL**");
  });
});

describe("useLastFeaRun store", () => {
  it("publishes and clears the session record", () => {
    const store = useLastFeaRun.getState();
    store.publish(RUN);
    expect(useLastFeaRun.getState().run?.material_label).toBe("A36 Steel");
    useLastFeaRun.getState().clear();
    expect(useLastFeaRun.getState().run).toBeNull();
  });
});
