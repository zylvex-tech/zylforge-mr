// Chat store for the AI engineer: conversation thread, provider/model/temp
// selection, streaming replies, and session persistence.
//
// Send flow (both paths push the user message once, then finalize ONE assistant
// message — the fallback never duplicates the turn):
//   sendMessage   → `ai_chat_send` (non-streaming).
//   sendStreaming → `ai_chat_stream_start` + `ai://stream`/`-done`/`-error`
//                   events; falls back to `ai_chat_send` when the stream start
//                   is rejected (command not registered) or listeners fail.
//   browser preview → an honest notice message is appended; nothing is faked.
//
// Persistence: localStorage `zylforge-ai-chat`, bounded to the latest 200
// messages. Attachment contexts are NOT persisted (they can be 256 KiB each and
// would blow the quota); chips persist, context is rebuilt by re-attaching.

import { create } from "zustand";
import type { AttachmentDescriptor } from "./attachments";
import { errorMessage, invokeCommand, isTauriRuntime, listenFor, newId } from "./runtime";

export type ChatRole = "user" | "assistant" | "system";
export type ChatMessageKind = "normal" | "error" | "notice";

export type ChatProvenance = {
  provider_id: string;
  model: string | null;
  derived_from_model: boolean;
  is_template: boolean;
  reason: string;
  usage_ms: number;
};

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  timestamp: number;
  kind?: ChatMessageKind;
  attachments?: AttachmentDescriptor[];
  provenance?: ChatProvenance;
  /** A tool call the model requested this turn (structured, so the UI can
   *  render an actionable card rather than only prose). Present only when the
   *  provider emitted a tool_call instead of a plain reply. */
  toolCall?: { name: string; arguments: string } | null;
};

export type AiChatRequestMessage = { role: ChatRole; content: string };

/// A function the model may call (kernel `ToolDefinition` wire shape).
export type AiToolDefinition = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
};

export type AiChatRequest = {
  provider: string | null;
  model: string | null;
  messages: AiChatRequestMessage[];
  temperature: number;
  tools?: AiToolDefinition[];
};

/** Wire response of `ai_chat_send` — snake_case keys match the kernel. */
export type AiChatResponse = {
  reply: string;
  provider_id: string;
  model: string | null;
  derived_from_model: boolean;
  is_template: boolean;
  reason: string;
  usage_ms: number;
};

export type StreamStartResponse = { stream_id: string };
export type StreamDeltaEvent = { stream_id: string; delta: string };
export type StreamDoneEvent = { stream_id: string; provider_id: string; model: string | null };
export type StreamErrorEvent = { stream_id: string; error: string };
export type StreamToolCallEvent = {
  stream_id: string;
  tool_call: { id: string; name: string; arguments: string };
};

/** The single kernel-executable tool advertised to the model (Track 1 slice).
 *  `units` is accepted but the kernel currently builds mm boxes only; the model
 *  is told that so it does not claim otherwise. */
export const CREATE_PRIMITIVE_BOX_TOOL: AiToolDefinition = {
  name: "create_primitive_box",
  description:
    "Create an axis-aligned rectangular box in the current part with the given dimensions. Dimensions are in millimetres; only mm is supported in this build. Returns the created box dimensions.",
  parameters: {
    type: "object",
    properties: {
      dx_mm: { type: "number", description: "Length along X in mm (positive)", minimum: 0.1 },
      dy_mm: { type: "number", description: "Length along Y in mm (positive)", minimum: 0.1 },
      dz_mm: { type: "number", description: "Length along Z in mm (positive)", minimum: 0.1 },
      units: { type: "string", enum: ["mm"], description: "Units; only mm is supported" },
    },
    required: ["dx_mm", "dy_mm", "dz_mm"],
    additionalProperties: false,
  },
};

/** Create a cylindrical solid, radius r_mm × height h_mm, on the Z axis. */
export const CREATE_PRIMITIVE_CYLINDER_TOOL: AiToolDefinition = {
  name: "create_primitive_cylinder",
  description:
    "Create a cylindrical solid body in the current part with the given radius and height. Dimensions are in millimetres; only mm is supported in this build. The cylinder spans the origin along +Z. Returns the created cylinder measurements.",
  parameters: {
    type: "object",
    properties: {
      r_mm: { type: "number", description: "Radius in mm (positive)", minimum: 0.1 },
      h_mm: { type: "number", description: "Height in mm along Z (positive)", minimum: 0.1 },
      units: { type: "string", enum: ["mm"], description: "Units; only mm is supported" },
    },
    required: ["r_mm", "h_mm"],
    additionalProperties: false,
  },
};

/** Rigidly translate the currently active body by a vector (mm). */
export const TRANSLATE_GEOMETRY_TOOL: AiToolDefinition = {
  name: "translate_geometry",
  description:
    "Rigidly translate the currently active solid body by the given vector in millimetres. The body keeps its identity and measurements; only its position changes. Use after creating a body (box or cylinder) — there must be an active body to translate.",
  parameters: {
    type: "object",
    properties: {
      dx_mm: { type: "number", description: "Translation along X in mm (signed)", minimum: -1000000, maximum: 1000000 },
      dy_mm: { type: "number", description: "Translation along Y in mm (signed)", minimum: -1000000, maximum: 1000000 },
      dz_mm: { type: "number", description: "Translation along Z in mm (signed)", minimum: -1000000, maximum: 1000000 },
      units: { type: "string", enum: ["mm"], description: "Units; only mm is supported" },
    },
    required: ["dx_mm", "dy_mm", "dz_mm"],
    additionalProperties: false,
  },
};

export const ENGINEERING_TOOLS: AiToolDefinition[] = [
  CREATE_PRIMITIVE_BOX_TOOL,
  CREATE_PRIMITIVE_CYLINDER_TOOL,
  TRANSLATE_GEOMETRY_TOOL,
];

export const CHAT_STORAGE_KEY = "zylforge-ai-chat";
export const CHAT_STORAGE_LIMIT = 200;
export const DEFAULT_TEMPERATURE = 0.7;
export const STREAM_TIMEOUT_MS = 120_000;

export const SYSTEM_PROMPT =
  "You are the ZylForge Socratic engineering gatekeeper. Help the user turn an engineering goal into a precise, measurable intent: ask one clarifying question at a time, surface missing parameters, and keep every requirement numeric with units. When asked, propose the structured intent as a JSON object with name, requirements (description, value, unit), and constraints (type, expression).\n\n" +
  "You can request real geometry through kernel-executable tools. When the user asks to build a shape, request the matching tool instead of only describing it — the user then approves it in the UI and the kernel builds real OCCT geometry:\n" +
  "- create_primitive_box(dx_mm, dy_mm, dz_mm): a box spanning the origin. E.g. \"create a 100x50x20mm box\" → create_primitive_box({dx_mm:100, dy_mm:50, dz_mm:20, units:\"mm\"}).\n" +
  "- create_primitive_cylinder(r_mm, h_mm): a cylinder of radius r_mm and height h_mm on the Z axis. E.g. \"create a cylinder radius 50mm height 200mm\" → create_primitive_cylinder({r_mm:50, h_mm:200, units:\"mm\"}).\n" +
  "- translate_geometry(dx_mm, dy_mm, dz_mm): rigidly move the CURRENT active body. Use it AFTER a body exists (created in a prior turn) — e.g. \"translate the active body 100mm up\" → translate_geometry({dx_mm:0, dy_mm:0, dz_mm:100, units:\"mm\"}). If the user asks to translate before any body exists, tell them a body must be created first.\n" +
  "Request only ONE tool call per user request, and only request a tool when the user's intent is a concrete buildable geometry with all numeric parameters present. Always use millimetres. Never claim a shape was built — the user's approval and the kernel do that.";

export const PREVIEW_NOTICE =
  "Preview mode: this browser build has no Tauri AI kernel, so your message was not sent to a provider. Run the desktop app to use the AI engineer.";

/** Pure: keep only the most recent `limit` messages. */
export function trimMessages(messages: ChatMessage[], limit = CHAT_STORAGE_LIMIT): ChatMessage[] {
  return messages.length > limit ? messages.slice(messages.length - limit) : messages;
}

/**
 * Pure: build the kernel request from the thread. Filters error/notice entries
 * and empty content, prepends the system prompt, and injects each attachment's
 * context as a system block right before the message that carries it.
 */
export function buildChatRequest(
  messages: ChatMessage[],
  provider: string | null,
  model: string | null,
  temperature: number,
  tools: AiToolDefinition[] = ENGINEERING_TOOLS,
): AiChatRequest {
  const out: AiChatRequestMessage[] = [{ role: "system", content: SYSTEM_PROMPT }];
  for (const msg of messages) {
    if (msg.kind === "error" || msg.kind === "notice") continue;
    const body = msg.content.trim();
    if (body) out.push({ role: msg.role, content: body });
    if (msg.attachments) {
      for (const attachment of msg.attachments) {
        if (attachment.context && attachment.context.trim()) {
          out.push({ role: "system", content: attachment.context });
        }
      }
    }
  }
  const request: AiChatRequest = { provider, model, messages: out, temperature };
  if (tools.length > 0) request.tools = tools;
  return request;
}

/** Defensive parse of `ai_chat_send`'s response (string or object). */
export function parseAiChatResponse(raw: unknown): AiChatResponse {
  let value: unknown = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      throw new Error("invalid ai chat response");
    }
  }
  if (!value || typeof value !== "object") throw new Error("invalid ai chat response");
  const item = value as Record<string, unknown>;
  if (
    typeof item.reply !== "string" ||
    typeof item.provider_id !== "string" ||
    typeof item.reason !== "string"
  ) {
    throw new Error("invalid ai chat response");
  }
  return {
    reply: item.reply,
    provider_id: item.provider_id,
    model: typeof item.model === "string" ? item.model : null,
    derived_from_model: item.derived_from_model === true,
    is_template: item.is_template === true,
    reason: item.reason,
    usage_ms: typeof item.usage_ms === "number" && Number.isFinite(item.usage_ms) ? item.usage_ms : 0,
  };
}

/** Defensive parse of `ai_chat_stream_start`'s response. */
export function parseStreamStart(raw: unknown): StreamStartResponse {
  let value: unknown = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      throw new Error("invalid stream start response");
    }
  }
  if (!value || typeof value !== "object") throw new Error("invalid stream start response");
  const streamId = (value as { stream_id?: unknown }).stream_id;
  if (typeof streamId !== "string" || streamId.length === 0) throw new Error("invalid stream start response");
  return { stream_id: streamId };
}

// ---------------------------------------------------------------------------
// Persistence (localStorage)
// ---------------------------------------------------------------------------

function normalizeChatMessage(raw: unknown): ChatMessage | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const role = item.role;
  if (role !== "user" && role !== "assistant" && role !== "system") return null;
  if (typeof item.content !== "string") return null;
  const kind = item.kind === "error" || item.kind === "notice" ? item.kind : undefined;
  const attachments = Array.isArray(item.attachments)
    ? item.attachments.filter(
        (a): a is AttachmentDescriptor =>
          !!a &&
          typeof a === "object" &&
          typeof (a as AttachmentDescriptor).id === "string" &&
          typeof (a as AttachmentDescriptor).name === "string" &&
          ((a as AttachmentDescriptor).kind === "text" || (a as AttachmentDescriptor).kind === "step"),
      )
    : undefined;
  // `context` is intentionally dropped on persistence (quota); chips survive.
  const chips = attachments?.map((a) => ({ id: a.id, name: a.name, kind: a.kind, summary: a.summary }));
  return {
    id: typeof item.id === "string" ? item.id : newId(),
    role,
    content: item.content,
    timestamp: typeof item.timestamp === "number" ? item.timestamp : Date.now(),
    kind,
    attachments: chips,
    provenance:
      item.provenance && typeof item.provenance === "object"
        ? (item.provenance as ChatProvenance)
        : undefined,
    toolCall:
      item.toolCall &&
      typeof item.toolCall === "object" &&
      typeof (item.toolCall as { name?: unknown }).name === "string" &&
      typeof (item.toolCall as { arguments?: unknown }).arguments === "string"
        ? {
            name: (item.toolCall as { name: string }).name,
            arguments: (item.toolCall as { arguments: string }).arguments,
          }
        : undefined,
  };
}

export function loadChatMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const messages: ChatMessage[] = [];
    for (const entry of parsed) {
      const message = normalizeChatMessage(entry);
      if (message) messages.push(message);
    }
    return trimMessages(messages);
  } catch {
    return [];
  }
}

export function persistChatMessages(messages: ChatMessage[]): void {
  const bounded = trimMessages(messages);
  try {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(bounded));
  } catch {
    /* quota exceeded / private mode — thread stays in memory */
  }
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export type ChatSendOptions = { attachments?: AttachmentDescriptor[] };

export type ChatStoreState = {
  messages: ChatMessage[];
  streaming: boolean;
  streamId: string | null;
  provider: string | null;
  model: string | null;
  temperature: number;
  previewMode: boolean;
  lastSendError: string | null;
  sendMessage: (text: string, options?: ChatSendOptions) => Promise<AiChatResponse | null>;
  sendStreaming: (text: string, options?: ChatSendOptions) => Promise<AiChatResponse | null>;
  resetSession: () => void;
  setProvider: (provider: string | null) => void;
  setModel: (model: string | null) => void;
  setTemperature: (temperature: number) => void;
};

export const initialChatState = {
  messages: loadChatMessages(),
  streaming: false,
  streamId: null,
  provider: null,
  model: null,
  temperature: DEFAULT_TEMPERATURE,
  previewMode: false,
  lastSendError: null,
};

/** Cleanup for the one active stream (unlisten + safety timer). */
let streamCleanup: (() => void) | null = null;

function takeStreamCleanup(): (() => void) | null {
  const cleanup = streamCleanup;
  streamCleanup = null;
  return cleanup;
}

function makeMessage(
  role: ChatRole,
  content: string,
  attachments?: AttachmentDescriptor[],
  id?: string,
  kind?: ChatMessageKind,
): ChatMessage {
  return { id: id ?? newId(), role, content, timestamp: Date.now(), kind, attachments };
}

export const useChatStore = create<ChatStoreState>((set, get) => ({
  ...initialChatState,

  sendMessage: async (text, options) => {
    const content = text.trim();
    if (!content) return null;

    const preview = !isTauriRuntime();
    const assistantId = newId();
    const base = [
      ...get().messages,
      makeMessage("user", content, options?.attachments),
      makeMessage("assistant", "", undefined, assistantId),
    ];
    set({ messages: base, lastSendError: null, previewMode: preview });
    persistChatMessages(base);

    if (preview) {
      const next = [...base, makeMessage("assistant", PREVIEW_NOTICE, undefined, newId(), "notice")];
      set({ messages: next });
      persistChatMessages(next);
      return null;
    }

    const request = buildChatRequest(base, get().provider, get().model, get().temperature);
    try {
      const response = parseAiChatResponse(await invokeCommand<unknown>("ai_chat_send", { request }));
      finalizeAssistant(assistantId, response.reply, {
        provider_id: response.provider_id,
        model: response.model,
        derived_from_model: response.derived_from_model,
        is_template: response.is_template,
        reason: response.reason,
        usage_ms: response.usage_ms,
      });
      return response;
    } catch (error) {
      failAssistant(assistantId, error);
      return null;
    }
  },

  sendStreaming: async (text, options) => {
    const content = text.trim();
    if (!content) return null;

    const preview = !isTauriRuntime();
    const assistantId = newId();
    const base = [
      ...get().messages,
      makeMessage("user", content, options?.attachments),
      makeMessage("assistant", "", undefined, assistantId),
    ];
    set({ messages: base, lastSendError: null, previewMode: preview });
    persistChatMessages(base);

    if (preview) {
      const next = [...base, makeMessage("assistant", PREVIEW_NOTICE, undefined, newId(), "notice")];
      set({ messages: next });
      persistChatMessages(next);
      return null;
    }

    const request = buildChatRequest(base, get().provider, get().model, get().temperature);

    // 1) Start the stream. If the command is not registered yet (or otherwise
    //    rejected), fall back to the non-streaming path on the SAME turn.
    let streamId: string;
    try {
      streamId = parseStreamStart(
        await invokeCommand<unknown>("ai_chat_stream_start", { request }),
      ).stream_id;
    } catch {
      return completeNonStreaming(assistantId, base);
    }

    // 2) Subscribe to the three stream events.
    let unlisteners: Array<() => void> = [];
    try {
      unlisteners = await Promise.all([
        listenFor<StreamDeltaEvent>("ai://stream", (payload) => {
          if (payload.stream_id === streamId) appendDelta(assistantId, payload.delta);
        }),
        listenFor<StreamDoneEvent>("ai://stream-done", (payload) => {
          if (payload.stream_id === streamId) finishStream(assistantId, payload);
        }),
        listenFor<StreamErrorEvent>("ai://stream-error", (payload) => {
          if (payload.stream_id === streamId) failStream(assistantId, payload.error);
        }),
        listenFor<StreamToolCallEvent>("ai://stream-tool-call", (payload) => {
          if (payload.stream_id === streamId) handleToolCall(assistantId, payload.tool_call);
        }),
      ]);
    } catch {
      // Event bus unavailable — fall back to a complete non-streaming reply.
      return completeNonStreaming(assistantId, base);
    }

    const safetyTimer = setTimeout(() => {
      if (get().streamId === streamId) {
        failStream(assistantId, `timed out after ${STREAM_TIMEOUT_MS / 1000}s without a stream result`);
      }
    }, STREAM_TIMEOUT_MS);

    streamCleanup = () => {
      for (const unlisten of unlisteners) {
        try {
          unlisten();
        } catch {
          /* already removed */
        }
      }
      clearTimeout(safetyTimer);
    };

    set({ streaming: true, streamId });
    return null;
  },

  resetSession: () => {
    const cleanup = takeStreamCleanup();
    cleanup?.();
    set({ messages: [], streaming: false, streamId: null, lastSendError: null });
    persistChatMessages([]);
  },

  setProvider: (provider) => set({ provider }),
  setModel: (model) => set({ model }),
  setTemperature: (temperature) =>
    set({ temperature: Number.isFinite(temperature) ? temperature : DEFAULT_TEMPERATURE }),
}));

// ---------------------------------------------------------------------------
// Internal helpers — read/write the live store, so the actions stay thin.
// ---------------------------------------------------------------------------

function finalizeAssistant(assistantId: string, content: string, provenance: ChatProvenance): void {
  useChatStore.setState((state) => ({
    messages: state.messages.map((message) =>
      message.id === assistantId ? { ...message, content, provenance } : message,
    ),
  }));
  persistChatMessages(useChatStore.getState().messages);
}

function failAssistant(assistantId: string, error: unknown): void {
  const message = `The AI command could not complete: ${errorMessage(error)}`;
  useChatStore.setState((state) => ({
    messages: state.messages.map((entry) =>
      entry.id === assistantId ? { ...entry, content: message, kind: "error" } : entry,
    ),
    lastSendError: message,
  }));
  persistChatMessages(useChatStore.getState().messages);
}

async function completeNonStreaming(
  assistantId: string,
  base: ChatMessage[],
): Promise<AiChatResponse | null> {
  const request = buildChatRequest(base, useChatStore.getState().provider, useChatStore.getState().model, useChatStore.getState().temperature);
  try {
    const response = parseAiChatResponse(await invokeCommand<unknown>("ai_chat_send", { request }));
    finalizeAssistant(assistantId, response.reply, {
      provider_id: response.provider_id,
      model: response.model,
      derived_from_model: response.derived_from_model,
      is_template: response.is_template,
      reason: response.reason,
      usage_ms: response.usage_ms,
    });
    return response;
  } catch (error) {
    failAssistant(assistantId, error);
    return null;
  }
}

function appendDelta(assistantId: string, delta: string): void {
  useChatStore.setState((state) => ({
    messages: state.messages.map((message) =>
      message.id === assistantId ? { ...message, content: message.content + delta } : message,
    ),
  }));
}

/** Surface a model tool call honestly: the model PROPOSED a box; nothing is
 *  built here. The notice names the exact dimensions so the user can build it
 *  through the workbench's approval-gated path (or the in-chat tool-call card's
 *  "Build in viewport" button). The raw arguments are shown for transparency. */
function handleToolCall(
  assistantId: string,
  call: { id: string; name: string; arguments: string },
): void {
  let summary = `The AI proposed a tool call: ${call.name}`;
  try {
    const args = JSON.parse(call.arguments) as Record<string, unknown>;
    if (call.name === "create_primitive_box") {
      const dx = typeof args.dx_mm === "number" ? args.dx_mm : NaN;
      const dy = typeof args.dy_mm === "number" ? args.dy_mm : NaN;
      const dz = typeof args.dz_mm === "number" ? args.dz_mm : NaN;
      if (Number.isFinite(dx) && Number.isFinite(dy) && Number.isFinite(dz)) {
        summary = `The AI proposed a ${dx} × ${dy} × ${dz} mm box. Nothing was built yet — approve it below to create real geometry in the viewport.`;
      }
    } else if (call.name === "create_primitive_cylinder") {
      const r = typeof args.r_mm === "number" ? args.r_mm : NaN;
      const h = typeof args.h_mm === "number" ? args.h_mm : NaN;
      if (Number.isFinite(r) && Number.isFinite(h)) {
        summary = `The AI proposed a cylinder: radius ${r} mm × height ${h} mm on the Z axis. Nothing was built yet — approve it below to create real geometry in the viewport.`;
      }
    } else if (call.name === "translate_geometry") {
      const dx = typeof args.dx_mm === "number" ? args.dx_mm : NaN;
      const dy = typeof args.dy_mm === "number" ? args.dy_mm : NaN;
      const dz = typeof args.dz_mm === "number" ? args.dz_mm : NaN;
      if (Number.isFinite(dx) && Number.isFinite(dy) && Number.isFinite(dz)) {
        summary = `The AI proposed translating the active body by (${dx}, ${dy}, ${dz}) mm. Nothing was built yet — approve it below to apply the rigid move to the current shape in the viewport.`;
      }
    }
  } catch {
    /* unparseable arguments — fall through to generic summary */
  }
  const full = `${summary}\n\nTool call: ${call.name}(${call.arguments})`;
  useChatStore.setState((state) => ({
    messages: state.messages.map((message) =>
      message.id === assistantId
        ? { ...message, content: full, kind: "notice", toolCall: { name: call.name, arguments: call.arguments } }
        : message,
    ),
  }));
  persistChatMessages(useChatStore.getState().messages);
}

function finishStream(assistantId: string, done: StreamDoneEvent): void {
  const cleanup = takeStreamCleanup();
  useChatStore.setState((state) => ({
    messages: state.messages.map((message) =>
      message.id === assistantId
        ? {
            ...message,
            provenance: {
              provider_id: done.provider_id,
              model: done.model ?? null,
              derived_from_model: true,
              is_template: false,
              reason: "streamed",
              usage_ms: 0,
            },
          }
        : message,
    ),
    streaming: false,
    streamId: null,
  }));
  persistChatMessages(useChatStore.getState().messages);
  cleanup?.();
}

function failStream(assistantId: string, error: string): void {
  const cleanup = takeStreamCleanup();
  useChatStore.setState((state) => ({
    messages: state.messages.map((message) => {
      if (message.id !== assistantId) return message;
      const note = `\n\n⚠ stream failed: ${error}`;
      return {
        ...message,
        kind: "error",
        content: message.content ? message.content + note : `Stream failed: ${error}`,
      };
    }),
    streaming: false,
    streamId: null,
    lastSendError: `Stream failed: ${error}`,
  }));
  persistChatMessages(useChatStore.getState().messages);
  cleanup?.();
}
