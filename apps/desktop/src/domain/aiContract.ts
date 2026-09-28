// AI Engineer wire contract — the exact request/response shapes the screen
// sends to the Tauri kernel. The Rust commands `ai_chat_send`,
// `ai_chat_stream_start`, and `gate_evaluate` are built in parallel; every
// invoke in the UI is guarded, and these parsers are strict so a malformed or
// not-yet-registered response can never be presented as a real result.

export type ChatRole = "user" | "assistant" | "system";

/**
 * One image carried alongside a message's text (kernel `ImageAttachment`
 * wire shape). `data_base64` is standard base64 WITHOUT a data: prefix; the
 * kernel validates type/size/alphabet before it can reach a provider.
 */
export type ChatImagePayload = {
  mime_type: string;
  data_base64: string;
};

export type ChatMessagePayload = {
  role: ChatRole;
  content: string;
  /** Present only on user turns that actually carry image bytes. */
  images?: ChatImagePayload[];
};

/// A function the model may call, matching the kernel's `ToolDefinition`.
export type ToolDefinition = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
};

export type ChatSendRequest = {
  provider: string | null;
  model: string | null;
  messages: ChatMessagePayload[];
  temperature: number;
  tools?: ToolDefinition[];
};

export type ChatSendResponse = {
  reply: string;
  provider_id: string;
  model: string | null;
  derived_from_model: boolean;
  is_template: boolean;
  reason: string;
  usage_ms: number;
};

export type GateDecision =
  | "ACCEPT"
  | "REQUIRES_CLARIFICATION"
  | "REQUIRES_ENGINEERING_ANALYSIS"
  | "REQUIRES_HUMAN_APPROVAL"
  | "REJECT";

export type GateRequirement = {
  description: string;
  value: number | null;
  unit: string | null;
};

export type GateConstraint = {
  type: "dimensional" | "material" | "load" | "manufacturing" | "cost" | "sustainability";
  expression: string;
};

export type GateEvaluateRequest = {
  goal: string;
  proposal: {
    name: string;
    requirements: GateRequirement[];
    constraints: GateConstraint[];
  };
};

export type GateEvaluateResponse = {
  decision: GateDecision;
  questions: string[];
  missing_parameters: string[];
  evidence: string[];
  reason: string;
};

export function buildChatRequest(
  messages: ChatMessagePayload[],
  provider: string | null,
  model: string | null,
  temperature = 0.2,
  tools: ToolDefinition[] = [],
): ChatSendRequest {
  const request: ChatSendRequest = { provider, model, messages, temperature };
  if (tools.length > 0) request.tools = tools;
  return request;
}

export function parseChatSendResponse(raw: unknown): ChatSendResponse {
  if (!raw || typeof raw !== "object") throw new Error("invalid chat response");
  const item = raw as Record<string, unknown>;
  if (typeof item.reply !== "string") throw new Error("invalid chat response");
  return {
    reply: item.reply,
    provider_id: typeof item.provider_id === "string" ? item.provider_id : "unknown",
    model: typeof item.model === "string" ? item.model : null,
    derived_from_model: item.derived_from_model === true,
    is_template: item.is_template === true,
    reason: typeof item.reason === "string" ? item.reason : "",
    usage_ms: typeof item.usage_ms === "number" && Number.isFinite(item.usage_ms) ? item.usage_ms : 0,
  };
}

/** Build the gate request from a user goal. The frontend does not fabricate a
 *  structured proposal it cannot measure: it passes the goal as the single
 *  requirement and lets the gate ask for parameters it actually needs. */
export function buildGateRequest(goal: string): GateEvaluateRequest {
  const name = goal.trim().slice(0, 80) || "User proposal";
  return {
    goal: goal.trim(),
    proposal: {
      name,
      requirements: [{ description: goal.trim(), value: null, unit: null }],
      constraints: [],
    },
  };
}

export function parseGateResponse(raw: unknown): GateEvaluateResponse {
  if (!raw || typeof raw !== "object") throw new Error("invalid gate response");
  const item = raw as Record<string, unknown>;
  const decision = String(item.decision ?? "");
  const valid: GateDecision[] = ["ACCEPT", "REQUIRES_CLARIFICATION", "REQUIRES_ENGINEERING_ANALYSIS", "REQUIRES_HUMAN_APPROVAL", "REJECT"];
  if (!valid.includes(decision as GateDecision)) throw new Error("invalid gate response");
  return {
    decision: decision as GateDecision,
    questions: Array.isArray(item.questions) ? item.questions.map(String) : [],
    missing_parameters: Array.isArray(item.missing_parameters) ? item.missing_parameters.map(String) : [],
    evidence: Array.isArray(item.evidence) ? item.evidence.map(String) : [],
    reason: typeof item.reason === "string" ? item.reason : "",
  };
}

/** Stream event payloads (event names `ai://stream`, `ai://stream-done`,
 *  `ai://stream-error`). */
export function isStreamDelta(raw: unknown): raw is { stream_id: string; delta: string } {
  if (!raw || typeof raw !== "object") return false;
  const item = raw as Record<string, unknown>;
  return typeof item.stream_id === "string" && typeof item.delta === "string";
}

export function isStreamDone(raw: unknown): raw is { stream_id: string; provider_id?: string; model?: string | null } {
  if (!raw || typeof raw !== "object") return false;
  const item = raw as Record<string, unknown>;
  return typeof item.stream_id === "string";
}

export function isStreamError(raw: unknown): raw is { stream_id: string; error: string } {
  if (!raw || typeof raw !== "object") return false;
  const item = raw as Record<string, unknown>;
  return typeof item.stream_id === "string" && typeof item.error === "string";
}

export const GATE_DECISION_LABEL: Record<GateDecision, string> = {
  ACCEPT: "ACCEPT",
  REQUIRES_CLARIFICATION: "REQUIRES CLARIFICATION",
  REQUIRES_ENGINEERING_ANALYSIS: "REQUIRES ENGINEERING ANALYSIS",
  REQUIRES_HUMAN_APPROVAL: "REQUIRES HUMAN APPROVAL",
  REJECT: "REJECT",
};
