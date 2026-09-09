// Project context builder for AI system prompt.
//
// Serializes the current project state (loaded bodies, constraints,
// provenance, geometry summaries) into a structured context block that
// gets injected into the AI system prompt so the model knows what
// geometry exists, what constraints are active, and what features
// have been built.

import { invokeCommand } from "./runtime";

export interface ProjectContext {
  projectName: string | null;
  modelFingerprint: string | null;
  bodies: BodySummary[];
  constraints: ConstraintSummary[];
  features: FeatureSummary[];
  availableOperations: string[];
}

export interface BodySummary {
  id: string;
  name: string;
  volumeMm3: number | null;
  isWatertight: boolean | null;
}

export interface ConstraintSummary {
  quantity: string;
  expression: string;
  verdict: "satisfied" | "violated" | "unknown";
  value: number | null;
  unit: string | null;
}

export interface FeatureSummary {
  id: string;
  operation: string;
  origin: "human_authored" | "ai_accepted" | "ai_edited";
  timestamp: number;
}

/**
 * Build a project context block from the current kernel state.
 * Returns null if the kernel is unavailable (preview mode).
 */
export async function buildProjectContext(): Promise<ProjectContext | null> {
  try {
    // Fetch available operations from the capability graph
    let availableOperations: string[] = [];
    try {
      const raw = await invokeCommand<string>("model_available_operations");
      availableOperations = JSON.parse(raw) as string[];
    } catch {
      // Kernel not available — return minimal context
    }

    // Fetch model fingerprint
    let modelFingerprint: string | null = null;
    try {
      modelFingerprint = await invokeCommand<string | null>("get_session_model_fingerprint");
    } catch {
      // Not available
    }

    // Fetch constraint facts if available
    let constraints: ConstraintSummary[] = [];
    try {
      const raw = await invokeCommand<string>("measure_constraints");
      const parsed = JSON.parse(raw) as { constraints?: unknown[] };
      if (Array.isArray(parsed.constraints)) {
        constraints = parsed.constraints.map((c: unknown) => {
          const item = c as Record<string, unknown>;
          return {
            quantity: typeof item.quantity === "string" ? item.quantity : "unknown",
            expression: typeof item.expression === "string" ? item.expression : "",
            verdict: item.verdict === "satisfied" ? "satisfied" as const :
                     item.verdict === "violated" ? "violated" as const : "unknown" as const,
            value: typeof item.value === "number" ? item.value : null,
            unit: typeof item.unit === "string" ? item.unit : null,
          };
        });
      }
    } catch {
      // No constraints measured yet
    }

    return {
      projectName: null, // Would come from project document
      modelFingerprint,
      bodies: [], // Would come from kernel model state
      constraints,
      features: [], // Would come from authoring history
      availableOperations,
    };
  } catch {
    return null;
  }
}

/**
 * Format a project context into a system prompt block.
 */
export function formatProjectContext(ctx: ProjectContext): string {
  const lines: string[] = [];

  lines.push("## Current Project State");
  lines.push("");

  if (ctx.projectName) {
    lines.push(`**Project:** ${ctx.projectName}`);
  }
  if (ctx.modelFingerprint) {
    lines.push(`**Model fingerprint:** ${ctx.modelFingerprint}`);
  }

  if (ctx.availableOperations.length > 0) {
    lines.push("");
    lines.push("**Available modelling operations:**");
    for (const op of ctx.availableOperations) {
      lines.push(`- ${op}`);
    }
  }

  if (ctx.bodies.length > 0) {
    lines.push("");
    lines.push("**Loaded bodies:**");
    for (const body of ctx.bodies) {
      const vol = body.volumeMm3 !== null ? `${body.volumeMm3.toFixed(2)} mm³` : "not measured";
      const wt = body.isWatertight === true ? "watertight" : body.isWatertight === false ? "NOT watertight" : "unknown";
      lines.push(`- ${body.name}: ${vol}, ${wt}`);
    }
  }

  if (ctx.constraints.length > 0) {
    lines.push("");
    lines.push("**Active constraints:**");
    for (const c of ctx.constraints) {
      const val = c.value !== null ? ` = ${c.value}${c.unit ? ` ${c.unit}` : ""}` : "";
      lines.push(`- ${c.quantity}: ${c.expression}${val} [${c.verdict}]`);
    }
  }

  if (ctx.features.length > 0) {
    lines.push("");
    lines.push("**Built features:**");
    for (const f of ctx.features) {
      const date = new Date(f.timestamp).toLocaleDateString();
      lines.push(`- ${f.operation} (${f.origin}, ${date})`);
    }
  }

  if (ctx.bodies.length === 0 && ctx.constraints.length === 0 && ctx.features.length === 0) {
    lines.push("");
    lines.push("*No geometry, constraints, or features loaded yet. The model is empty.*");
  }

  return lines.join("\n");
}
