import { create } from "zustand";
import type { BoundaryCondition } from "./fea";

// ---------------------------------------------------------------------------
// Validation reports from FEA results (Education → EDU-016).
//
// The workbench FEA panel publishes its most recent structural solve here
// (session-scoped, in-memory — no persistence is claimed). Education renders a
// validation-evidence report from that record: inputs, mesh, solver outputs,
// and a safety verdict computed from the solver's own numbers. Nothing is
// estimated; if no structural run exists the surface renders an empty state
// pointing at the workbench.
// ---------------------------------------------------------------------------

/** Compact boundary-condition evidence (node id lists are elided for size). */
export type FeaBcSummary = {
  type: string;
  node_count: number;
  detail: string;
};

export type FeaRunRecord = {
  ran_at: string;
  analysis: "structural";
  geometry_type: string;
  dims_mm: { dx: number; dy: number; dz: number };
  material_id: string;
  material_label: string;
  applied_force_n: number;
  boundary_conditions: FeaBcSummary[];
  mesh: { nodes: number; elements: number };
  results: {
    max_displacement_m: number;
    max_von_mises_pa: number;
    min_safety_factor: number;
    converged: boolean;
    solver?: string;
  };
};

type FeaRunStore = {
  run: FeaRunRecord | null;
  publish: (run: FeaRunRecord) => void;
  clear: () => void;
};

/** Session-scoped record of the last structural FEA run. Not persisted. */
export const useLastFeaRun = create<FeaRunStore>((set) => ({
  run: null,
  publish: (run) => set({ run }),
  clear: () => set({ run: null }),
}));

/** Summarize boundary conditions for the report (node counts, not id lists). */
export function summarizeBoundaryConditions(
  bcs: readonly BoundaryCondition[],
): FeaBcSummary[] {
  return bcs.map((bc) => {
    switch (bc.type) {
      case "fixed":
        return { type: bc.type, node_count: bc.node_ids.length, detail: "no translation" };
      case "force":
        return {
          type: bc.type,
          node_count: bc.node_ids.length,
          detail: `fx=${bc.fx} N, fy=${bc.fy} N, fz=${bc.fz} N`,
        };
      case "thermal":
        return {
          type: bc.type,
          node_count: bc.node_ids.length,
          detail: `T=${bc.temperature_k} K`,
        };
      case "pressure":
        return {
          type: bc.type,
          node_count: bc.face_nodes.length,
          detail: `p=${bc.pressure_pa} Pa`,
        };
      case "heat_flux":
        return {
          type: bc.type,
          node_count: bc.face_nodes.length,
          detail: `q=${bc.flux_w_m2} W/m^2`,
        };
      case "convection":
        return {
          type: bc.type,
          node_count: bc.face_nodes.length,
          detail: `h=${bc.h_coeff} W/m^2K, ambient=${bc.ambient_temperature_k} K`,
        };
      default:
        return { type: "unknown", node_count: 0, detail: "" };
    }
  });
}

export type ValidationVerdict = {
  status: "pass" | "fail" | "not-converged";
  criterion: string;
  statement: string;
};

/**
 * Safety verdict computed ONLY from solver outputs: a non-converged solve is
 * never scored, otherwise the minimum safety factor decides (>= 1.0 passes).
 */
export function structuralVerdict(results: {
  converged: boolean;
  min_safety_factor: number;
}): ValidationVerdict {
  if (!results.converged) {
    return {
      status: "not-converged",
      criterion: "solver convergence",
      statement:
        "The solver did not converge — these results are not valid evidence and no pass/fail is claimed.",
    };
  }
  const sf = results.min_safety_factor;
  if (sf >= 1) {
    return {
      status: "pass",
      criterion: "minimum safety factor >= 1.0",
      statement: `Minimum safety factor ${sf.toFixed(2)} >= 1.0 — no predicted yielding under the applied load.`,
    };
  }
  return {
    status: "fail",
    criterion: "minimum safety factor >= 1.0",
    statement: `Minimum safety factor ${sf.toFixed(2)} < 1.0 — yielding predicted under the applied load.`,
  };
}

export type ValidationReport = {
  report_id: string;
  generated_at: string;
  source: "kernel-fea-structural";
  inputs: {
    geometry_type: string;
    dims_mm: { dx: number; dy: number; dz: number };
    material: string;
    applied_force_n: number;
    boundary_conditions: FeaBcSummary[];
  };
  mesh: { nodes: number; elements: number };
  results: {
    max_displacement_mm: number;
    max_von_mises_mpa: number;
    min_safety_factor: number;
    converged: boolean;
    solver: string;
  };
  verdict: ValidationVerdict;
};

/** Build validation evidence from a recorded structural FEA run. */
export function buildValidationReport(
  run: FeaRunRecord,
  generatedAt: string = new Date().toISOString(),
): ValidationReport {
  return {
    report_id: `FEA-${run.ran_at.replace(/[:.]/g, "-")}`,
    generated_at: generatedAt,
    source: "kernel-fea-structural",
    inputs: {
      geometry_type: run.geometry_type,
      dims_mm: run.dims_mm,
      material: run.material_label,
      applied_force_n: run.applied_force_n,
      boundary_conditions: run.boundary_conditions,
    },
    mesh: run.mesh,
    results: {
      max_displacement_mm: run.results.max_displacement_m * 1000,
      max_von_mises_mpa: run.results.max_von_mises_pa / 1e6,
      min_safety_factor: run.results.min_safety_factor,
      converged: run.results.converged,
      solver: run.results.solver ?? "unknown",
    },
    verdict: structuralVerdict(run.results),
  };
}

/** Human-readable rendering of a validation report (download / copy). */
export function validationReportToMarkdown(report: ValidationReport): string {
  const lines: string[] = [
    `# Validation report ${report.report_id}`,
    "",
    `Generated: ${report.generated_at}`,
    `Source: ${report.source} — kernel FEA structural solve`,
    "",
    "## Inputs",
    "",
    `| Input | Value |`,
    `| --- | --- |`,
    `| Geometry | ${report.inputs.geometry_type} (${report.inputs.dims_mm.dx} x ${report.inputs.dims_mm.dy} x ${report.inputs.dims_mm.dz} mm) |`,
    `| Material | ${report.inputs.material} |`,
    `| Applied force | ${report.inputs.applied_force_n} N |`,
  ];
  for (const bc of report.inputs.boundary_conditions) {
    lines.push(`| BC: ${bc.type} | ${bc.node_count} nodes — ${bc.detail} |`);
  }
  lines.push(
    "",
    "## Mesh",
    "",
    `| Nodes | Elements |`,
    `| --- | --- |`,
    `| ${report.mesh.nodes} | ${report.mesh.elements} |`,
    "",
    "## Results",
    "",
    "| Result | Value |",
    "| --- | --- |",
    `| Max displacement | ${report.results.max_displacement_mm} mm |`,
    `| Max von Mises stress | ${report.results.max_von_mises_mpa} MPa |`,
    `| Minimum safety factor | ${report.results.min_safety_factor} |`,
    `| Solver converged | ${report.results.converged ? "Yes" : "No"} |`,
    `| Solver | ${report.results.solver} |`,
    "",
    "## Verdict",
    "",
    `**${report.verdict.status.toUpperCase()}** — criterion: ${report.verdict.criterion}. ${report.verdict.statement}`,
    "",
    "---",
    "Provenance: values above are solver outputs from a kernel FEA run recorded in this",
    "session on this device. They are computational evidence, not physical measurements.",
  );
  return lines.join("\n");
}
