// Socratic engineering gate store.
//
// Implements the user-facing half of the kernel gate pipeline:
//   USER GOAL → INTENT EXTRACTION (chat) → `gate_evaluate` (kernel, guarded) →
//   decision card → clarification / analysis / human approval / ACCEPT handoff.
//
// The ACCEPT / APPROVE handoff is a navigation to the workbench with
// `zf_action=plan&prompt=…`; the kernel command `plan_geometry_operation`
// mints the approval token natively — the renderer never fabricates one.

import { create } from "zustand";
import { errorMessage, invokeCommand, isTauriRuntime } from "./runtime";

export const GATE_DECISIONS = [
  "ACCEPT",
  "REQUIRES_CLARIFICATION",
  "REQUIRES_ENGINEERING_ANALYSIS",
  "REQUIRES_HUMAN_APPROVAL",
  "REJECT",
] as const;

export type GateDecision = (typeof GATE_DECISIONS)[number];

export type GateRequirement = { description: string; value: number | null; unit: string | null };

export type GateConstraintType =
  | "dimensional"
  | "material"
  | "load"
  | "manufacturing"
  | "cost"
  | "sustainability";

export const GATE_CONSTRAINT_TYPES: GateConstraintType[] = [
  "dimensional",
  "material",
  "load",
  "manufacturing",
  "cost",
  "sustainability",
];

export type GateConstraint = { type: GateConstraintType; expression: string };

export type GateProposal = {
  name: string;
  requirements: GateRequirement[];
  constraints: GateConstraint[];
};

/** Wire request of `gate_evaluate` — single `request` arg, exact key names. */
export type GateRequest = { goal: string; proposal: GateProposal };

/** Wire response of `gate_evaluate` — snake_case keys match the kernel. */
export type GateResponse = {
  decision: GateDecision;
  questions: string[];
  missing_parameters: string[];
  evidence: string[];
  reason: string;
};

/** D-18: renderer-side attachment provenance merged onto the decision card.
 *  NEVER part of the `gate_evaluate` wire — that stays exactly `{goal,
 *  proposal}`. These facts are computed in the renderer from the originating
 *  user message's attachments (id/MIME/sha256) and the structural send
 *  verdict (vision_used — "the image was included in this request", never a
 *  claim that a model can see pixels). */
export type GateAttachmentProvenance = {
  id: string;
  name: string;
  kind: string;
  mime: string | null;
  sha256: string | null;
  vision_used: boolean;
};

export type GateProvenanceInput = {
  provider_id: string | null;
  model: string | null;
  derived_from_model: boolean;
  is_template: boolean;
  attachments?: GateAttachmentProvenance[];
};

export type GateProvenance = GateProvenanceInput & {
  decision: GateDecision;
  evidence: string[];
  timestamp: number;
  /** Always present on a stored result (empty = this turn had none). */
  attachments: GateAttachmentProvenance[];
};

export type GateResult = GateResponse & { provenance: GateProvenance };

export type GateStatus = "idle" | "running" | "done" | "error";

// ---------------------------------------------------------------------------
// Pure decision helpers (unit-tested)
// ---------------------------------------------------------------------------

export function isAccept(decision: GateDecision | null | undefined): boolean {
  return decision === "ACCEPT";
}

export function isClarification(decision: GateDecision | null | undefined): boolean {
  return decision === "REQUIRES_CLARIFICATION";
}

/** REQUIRES_ENGINEERING_ANALYSIS and REQUIRES_HUMAN_APPROVAL need human action. */
export function isApproval(decision: GateDecision | null | undefined): boolean {
  return decision === "REQUIRES_ENGINEERING_ANALYSIS" || decision === "REQUIRES_HUMAN_APPROVAL";
}

export function isReject(decision: GateDecision | null | undefined): boolean {
  return decision === "REJECT";
}

export function gateDecisionLabel(decision: GateDecision): string {
  switch (decision) {
    case "ACCEPT":
      return "Accepted";
    case "REQUIRES_CLARIFICATION":
      return "Clarification required";
    case "REQUIRES_ENGINEERING_ANALYSIS":
      return "Engineering analysis required";
    case "REQUIRES_HUMAN_APPROVAL":
      return "Human approval required";
    case "REJECT":
      return "Rejected";
  }
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

/** Defensive parse of `gate_evaluate`'s response (string or object). */
export function parseGateResponse(raw: unknown): GateResponse {
  let value: unknown = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      throw new Error("invalid gate response");
    }
  }
  if (!value || typeof value !== "object") throw new Error("invalid gate response");
  const item = value as Record<string, unknown>;
  const decision = item.decision;
  if (typeof decision !== "string" || !(GATE_DECISIONS as readonly string[]).includes(decision)) {
    throw new Error("invalid gate response");
  }
  if (typeof item.reason !== "string") throw new Error("invalid gate response");
  return {
    decision: decision as GateDecision,
    questions: asStringArray(item.questions),
    missing_parameters: asStringArray(item.missing_parameters),
    evidence: asStringArray(item.evidence),
    reason: item.reason,
  };
}

/** Minimal proposal when the assistant reply carried no structured intent. */
export function fallbackProposal(goal: string): GateProposal {
  const name = goal.trim().slice(0, 80) || "Engineering goal";
  return { name, requirements: [], constraints: [] };
}

/**
 * Extract a structured intent proposal from an assistant reply. Prefers a
 * ```json fenced block, then scans the whole reply for a balanced JSON object.
 * Returns null when nothing parseable is present — the gate then runs against
 * the fallback proposal and honestly asks for clarification.
 */
export function extractIntentProposal(text: string): GateProposal | null {
  const candidates: string[] = [];
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) candidates.push(fenced[1]);
  candidates.push(text);

  for (const candidate of candidates) {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start < 0 || end <= start) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(candidate.slice(start, end + 1));
    } catch {
      continue;
    }
    const proposal = normalizeGateProposal(parsed);
    if (proposal) return proposal;
  }
  return null;
}

function normalizeGateProposal(raw: unknown): GateProposal | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const name = typeof item.name === "string" && item.name.trim() ? item.name.trim() : "";
  if (!name) return null;

  const requirements: GateRequirement[] = [];
  if (Array.isArray(item.requirements)) {
    for (const entry of item.requirements) {
      if (!entry || typeof entry !== "object") continue;
      const requirement = entry as Record<string, unknown>;
      if (typeof requirement.description !== "string") continue;
      requirements.push({
        description: requirement.description,
        value:
          typeof requirement.value === "number" && Number.isFinite(requirement.value)
            ? requirement.value
            : null,
        unit: typeof requirement.unit === "string" && requirement.unit ? requirement.unit : null,
      });
    }
  }

  const constraints: GateConstraint[] = [];
  if (Array.isArray(item.constraints)) {
    for (const entry of item.constraints) {
      if (!entry || typeof entry !== "object") continue;
      const constraint = entry as Record<string, unknown>;
      if (typeof constraint.expression !== "string") continue;
      constraints.push({
        type: (GATE_CONSTRAINT_TYPES as readonly string[]).includes(String(constraint.type))
          ? (constraint.type as GateConstraintType)
          : "dimensional",
        expression: constraint.expression,
      });
    }
  }

  return { name, requirements, constraints };
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export type GateStoreState = {
  gateStatus: GateStatus;
  lastGateResult: GateResult | null;
  lastGateGoal: string | null;
  lastGateAssistantId: string | null;
  lastGateError: string | null;
  runGate: (
    goal: string,
    proposal: GateProposal,
    provenance?: GateProvenanceInput,
    assistantId?: string,
  ) => Promise<GateResult | null>;
  clearGate: () => void;
};

export const initialGateState = {
  gateStatus: "idle" as GateStatus,
  lastGateResult: null,
  lastGateGoal: null,
  lastGateAssistantId: null,
  lastGateError: null,
};

export const useGateStore = create<GateStoreState>((set) => ({
  ...initialGateState,

  runGate: async (goal, proposal, provenance, assistantId) => {
    const trimmedGoal = goal.trim();
    if (!trimmedGoal) {
      set({ gateStatus: "error", lastGateError: "A goal is required to run the engineering gate." });
      return null;
    }
    if (!isTauriRuntime()) {
      set({
        gateStatus: "error",
        lastGateError: "The engineering gate runs in the desktop kernel; it is not available in browser preview.",
      });
      return null;
    }

    set({ gateStatus: "running", lastGateError: null });
    const request: GateRequest = { goal: trimmedGoal, proposal };
    try {
      const response = parseGateResponse(await invokeCommand<unknown>("gate_evaluate", { request }));
      const result: GateResult = {
        ...response,
        provenance: {
          provider_id: provenance?.provider_id ?? null,
          model: provenance?.model ?? null,
          derived_from_model: provenance?.derived_from_model ?? false,
          is_template: provenance?.is_template ?? false,
          attachments: provenance?.attachments ?? [],
          decision: response.decision,
          evidence: response.evidence,
          timestamp: Date.now(),
        },
      };
      set({
        gateStatus: "done",
        lastGateResult: result,
        lastGateGoal: trimmedGoal,
        lastGateAssistantId: assistantId ?? null,
      });
      return result;
    } catch (error) {
      const message = `The engineering gate could not run: ${errorMessage(error)}`;
      set({ gateStatus: "error", lastGateError: message });
      return null;
    }
  },

  clearGate: () =>
    set({
      gateStatus: "idle",
      lastGateResult: null,
      lastGateGoal: null,
      lastGateAssistantId: null,
      lastGateError: null,
    }),
}));
