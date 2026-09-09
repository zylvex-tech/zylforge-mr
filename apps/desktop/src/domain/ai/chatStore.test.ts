import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  invokeMock: vi.fn(),
  listenMock: vi.fn(),
  tauriMock: vi.fn(),
  idSeq: { n: 0 },
}));

vi.mock("./runtime", () => ({
  isTauriRuntime: () => state.tauriMock(),
  invokeCommand: <T>(cmd: string, args?: Record<string, unknown>) =>
    state.invokeMock(cmd, args) as Promise<T>,
  listenFor: <T>(event: string, handler: (payload: T) => void) =>
    state.listenMock(event, handler) as Promise<() => void>,
  errorMessage: (error: unknown) => (error instanceof Error ? error.message : String(error)),
  newId: () => `test-id-${++state.idSeq.n}`,
}));

vi.mock("./projectContext", () => ({
  buildProjectContext: () => Promise.resolve(null),
  formatProjectContext: () => "",
}));

import {
  CHAT_STORAGE_KEY,
  CHAT_STORAGE_LIMIT,
  ENGINEERING_TOOLS,
  SYSTEM_PROMPT,
  buildChatRequest,
  initialChatState,
  loadChatMessages,
  parseAiChatResponse,
  parseStreamStart,
  persistChatMessages,
  trimMessages,
  useChatStore,
  type ChatMessage,
} from "./chatStore";

function captureStreamHandlers(): Record<string, (payload: unknown) => void> {
  const handlers: Record<string, (payload: unknown) => void> = {};
  state.listenMock.mockImplementation((event: string, handler: (payload: unknown) => void) => {
    handlers[event] = handler;
    return Promise.resolve(() => {
      delete handlers[event];
    });
  });
  return handlers;
}

describe("chatStore pure helpers", () => {
  it("trimMessages keeps only the most recent limit", () => {
    const messages: ChatMessage[] = Array.from({ length: 210 }, (_, i) => ({
      id: `m${i}`,
      role: i % 2 === 0 ? "user" : "assistant",
      content: `msg ${i}`,
      timestamp: i,
    }));
    const trimmed = trimMessages(messages, CHAT_STORAGE_LIMIT);
    expect(trimmed).toHaveLength(200);
    expect(trimmed[0].id).toBe("m10");
    expect(trimmed[199].id).toBe("m209");
  });

  it("buildChatRequest prepends the system prompt, filters error/notice, injects contexts", () => {
    const messages: ChatMessage[] = [
      { id: "1", role: "user", content: "hello", timestamp: 1 },
      { id: "2", role: "assistant", content: "", timestamp: 2, kind: "error" },
      {
        id: "3",
        role: "user",
        content: "measure this",
        timestamp: 3,
        attachments: [
          { id: "a1", name: "part.step", kind: "step", summary: "measured", context: "Measured geometry: volume 5 mm³" },
        ],
      },
    ];
    const request = buildChatRequest(messages, "openai", "gpt-4o-mini", 0.7);
    expect(request.provider).toBe("openai");
    expect(request.model).toBe("gpt-4o-mini");
    expect(request.temperature).toBe(0.7);
    expect(request.messages[0]).toEqual({ role: "system", content: SYSTEM_PROMPT });
    const roles = request.messages.map((m) => m.role);
    expect(roles).not.toContain("assistant"); // error-kind assistant filtered
    expect(
      request.messages.some((m) => m.role === "system" && m.content.includes("Measured geometry")),
    ).toBe(true);
    expect(request.messages.some((m) => m.role === "user" && m.content === "measure this")).toBe(true);
  });

  it("ENGINEERING_TOOLS advertises all modelling tools", () => {
    const names = ENGINEERING_TOOLS.map((t) => t.name);
    expect(names).toEqual([
      "create_primitive_box",
      "create_primitive_cylinder",
      "translate_geometry",
      "extrude_profile",
      "boolean_active",
      "fillet_active",
      "chamfer_active",
      "loft_active",
      "sweep_active",
      "revolve_active",
      "hole_active",
      "shell_active",
      "rect_pattern_active",
      "circ_pattern_active",
      "mirror_active",
      "create_work_plane",
      "create_work_axis",
      "create_sphere",
      "create_cone",
      "create_torus",
      "scale_active",
      "rotate_active",
      "offset_active",
      "sew_active",
      "clean_active",
      "draft_angle",
    ]);
    for (const tool of ENGINEERING_TOOLS) {
      expect(tool.description.length).toBeGreaterThan(20);
      expect(tool.parameters).toHaveProperty("type", "object");
    }
    const translate = ENGINEERING_TOOLS.find((t) => t.name === "translate_geometry")!;
    expect(Object.keys((translate.parameters.properties as Record<string, unknown>))).toEqual([
      "dx_mm",
      "dy_mm",
      "dz_mm",
      "units",
    ]);
  });

  it("buildChatRequest advertises the full engineering tool set by default", () => {
    const request = buildChatRequest([{ id: "1", role: "user", content: "hi", timestamp: 1 }], "openai", "m", 0.7);
    expect(request.tools?.map((t) => t.name)).toEqual([
      "create_primitive_box",
      "create_primitive_cylinder",
      "translate_geometry",
      "extrude_profile",
      "boolean_active",
      "fillet_active",
      "chamfer_active",
      "loft_active",
      "sweep_active",
      "revolve_active",
      "hole_active",
      "shell_active",
      "rect_pattern_active",
      "circ_pattern_active",
      "mirror_active",
      "create_work_plane",
      "create_work_axis",
      "create_sphere",
      "create_cone",
      "create_torus",
      "scale_active",
      "rotate_active",
      "offset_active",
      "sew_active",
      "clean_active",
      "draft_angle",
    ]);
  });

  it("system prompt instructs the model how to use each geometry tool", () => {
    expect(SYSTEM_PROMPT).toContain("create_primitive_box");
    expect(SYSTEM_PROMPT).toContain("create_primitive_cylinder");
    expect(SYSTEM_PROMPT).toContain("translate_geometry");
    expect(SYSTEM_PROMPT).toContain("millimetres");
    expect(SYSTEM_PROMPT).toContain("revolve_active");
  });

  it("parseAiChatResponse parses object and string payloads and rejects malformed", () => {    const parsed = parseAiChatResponse({
      reply: "r",
      provider_id: "p",
      model: "m",
      derived_from_model: true,
      is_template: false,
      reason: "ok",
      usage_ms: 5,
    });
    expect(parsed.reply).toBe("r");
    expect(parsed.derived_from_model).toBe(true);
    expect(parsed.usage_ms).toBe(5);

    const fromString = parseAiChatResponse(
      JSON.stringify({
        reply: "r2",
        provider_id: "p2",
        model: null,
        derived_from_model: false,
        is_template: true,
        reason: "",
        usage_ms: 0,
      }),
    );
    expect(fromString.is_template).toBe(true);
    expect(fromString.model).toBeNull();

    expect(() => parseAiChatResponse({ reply: 1 })).toThrow(/invalid ai chat response/);
    expect(() => parseAiChatResponse("not json")).toThrow(/invalid ai chat response/);
  });

  it("parseStreamStart parses and rejects malformed payloads", () => {
    expect(parseStreamStart({ stream_id: "s1" }).stream_id).toBe("s1");
    expect(parseStreamStart('{"stream_id":"s2"}').stream_id).toBe("s2");
    expect(() => parseStreamStart({})).toThrow(/invalid stream start response/);
    expect(() => parseStreamStart({ stream_id: 5 })).toThrow(/invalid stream start response/);
  });
});

describe("chatStore send flows", () => {
  beforeEach(() => {
    localStorage.clear();
    state.invokeMock.mockReset();
    state.listenMock.mockReset();
    state.tauriMock.mockReset();
    state.tauriMock.mockReturnValue(true);
    state.idSeq.n = 0;
    useChatStore.setState({ ...initialChatState, messages: [] });
  });

  it("sendMessage posts user + assistant reply with provenance", async () => {
    state.invokeMock.mockResolvedValueOnce({
      reply: "Measured intent: a 100×50×20 mm box.",
      provider_id: "openai",
      model: "gpt-4o-mini",
      derived_from_model: true,
      is_template: false,
      reason: "ok",
      usage_ms: 42,
    });

    const response = await useChatStore.getState().sendMessage("Design a box");
    expect(response?.reply).toContain("Measured intent");

    const messages = useChatStore.getState().messages;
    expect(messages).toHaveLength(2);
    expect(messages[0].role).toBe("user");
    expect(messages[0].content).toBe("Design a box");
    expect(messages[1].role).toBe("assistant");
    expect(messages[1].content).toBe("Measured intent: a 100×50×20 mm box.");
    expect(messages[1].provenance?.provider_id).toBe("openai");
    expect(messages[1].provenance?.derived_from_model).toBe(true);
    expect(messages[1].provenance?.is_template).toBe(false);

    expect(state.invokeMock).toHaveBeenCalledWith("ai_chat_send", expect.anything());
    const request = state.invokeMock.mock.calls[0][1].request;
    expect(request.messages[0].role).toBe("system");
    expect(request.messages.some((m: { role: string }) => m.role === "user")).toBe(true);
  });

  it("sendMessage surfaces an unregistered command honestly (never a fake success)", async () => {
    state.invokeMock.mockRejectedValueOnce(new Error("command ai_chat_send not found"));
    const response = await useChatStore.getState().sendMessage("hello");
    expect(response).toBeNull();
    const messages = useChatStore.getState().messages;
    expect(messages[1].kind).toBe("error");
    expect(messages[1].content).toContain("not found");
    expect(useChatStore.getState().lastSendError).toContain("not found");
  });

  it("sendMessage in preview mode appends an honest notice and never invokes", async () => {
    state.tauriMock.mockReturnValue(false);
    await useChatStore.getState().sendMessage("hello");
    expect(state.invokeMock).not.toHaveBeenCalled();
    const messages = useChatStore.getState().messages;
    expect(messages).toHaveLength(3); // user + empty assistant + notice
    expect(messages[2].kind).toBe("notice");
    expect(messages[2].content).toContain("Preview mode");
    expect(useChatStore.getState().previewMode).toBe(true);
  });

  it("sendStreaming appends deltas and finalizes on stream-done", async () => {
    const handlers = captureStreamHandlers();
    state.invokeMock.mockResolvedValueOnce({ stream_id: "s1" });

    await useChatStore.getState().sendStreaming("Tell me about boxes");
    expect(state.invokeMock).toHaveBeenCalledWith("ai_chat_stream_start", expect.anything());
    expect(useChatStore.getState().streaming).toBe(true);
    expect(useChatStore.getState().streamId).toBe("s1");

    handlers["ai://stream"]({ stream_id: "s1", delta: "A box" });
    handlers["ai://stream"]({ stream_id: "s1", delta: " is 100 mm long." });
    expect(useChatStore.getState().messages[1].content).toBe("A box is 100 mm long.");

    handlers["ai://stream-done"]({ stream_id: "s1", provider_id: "openai", model: "gpt-4o-mini" });
    const assistant = useChatStore.getState().messages[1];
    expect(assistant.provenance?.provider_id).toBe("openai");
    expect(assistant.provenance?.model).toBe("gpt-4o-mini");
    expect(assistant.provenance?.derived_from_model).toBe(true);
    expect(assistant.provenance?.is_template).toBe(false);
    expect(useChatStore.getState().streaming).toBe(false);
    expect(useChatStore.getState().streamId).toBeNull();
  });

  it("sendStreaming falls back to ai_chat_send when stream start is unregistered (no duplicate turn)", async () => {
    state.invokeMock.mockRejectedValueOnce(new Error("ai_chat_stream_start not found"));
    state.invokeMock.mockResolvedValueOnce({
      reply: "fallback reply",
      provider_id: "template-offline",
      model: null,
      derived_from_model: false,
      is_template: true,
      reason: "template",
      usage_ms: 1,
    });

    const response = await useChatStore.getState().sendStreaming("hello");
    expect(response?.reply).toBe("fallback reply");
    const messages = useChatStore.getState().messages;
    expect(messages.filter((m) => m.role === "user")).toHaveLength(1);
    expect(messages.filter((m) => m.role === "assistant")).toHaveLength(1);
    expect(messages[1].content).toBe("fallback reply");
    expect(messages[1].provenance?.is_template).toBe(true);
    expect(state.invokeMock).toHaveBeenCalledWith("ai_chat_send", expect.anything());
  });

  it("sendStreaming marks the message on stream-error and stops streaming", async () => {
    const handlers = captureStreamHandlers();
    state.invokeMock.mockResolvedValueOnce({ stream_id: "s1" });
    await useChatStore.getState().sendStreaming("hello");
    handlers["ai://stream"]({ stream_id: "s1", delta: "partial" });
    handlers["ai://stream-error"]({ stream_id: "s1", error: "provider timeout" });
    const messages = useChatStore.getState().messages;
    expect(messages[1].kind).toBe("error");
    expect(messages[1].content).toContain("provider timeout");
    expect(useChatStore.getState().streaming).toBe(false);
    expect(useChatStore.getState().streamId).toBeNull();
  });

  it("resetSession clears the thread and any active stream", async () => {
    state.invokeMock.mockResolvedValueOnce({ stream_id: "s1" });
    await useChatStore.getState().sendStreaming("hello");
    expect(useChatStore.getState().messages.length).toBeGreaterThan(0);
    useChatStore.getState().resetSession();
    expect(useChatStore.getState().messages).toHaveLength(0);
    expect(useChatStore.getState().streaming).toBe(false);
    expect(useChatStore.getState().streamId).toBeNull();
  });
});

describe("chatStore persistence", () => {
  beforeEach(() => {
    localStorage.clear();
    useChatStore.setState({ ...initialChatState, messages: [] });
  });

  it("persists the bounded thread and reloads it", () => {
    const messages: ChatMessage[] = Array.from({ length: 210 }, (_, i) => ({
      id: `m${i}`,
      role: i % 2 === 0 ? "user" : "assistant",
      content: `msg ${i}`,
      timestamp: i,
    }));
    persistChatMessages(messages);

    const stored = JSON.parse(localStorage.getItem(CHAT_STORAGE_KEY) ?? "[]") as unknown[];
    expect(stored).toHaveLength(200);
    expect((stored[0] as { id: string }).id).toBe("m10");

    const reloaded = loadChatMessages();
    expect(reloaded).toHaveLength(200);
    expect(reloaded[0].id).toBe("m10");
    expect(reloaded[199].id).toBe("m209");
  });

  it("drops attachment contexts on persistence but keeps chips", () => {
    const messages: ChatMessage[] = [
      {
        id: "1",
        role: "user",
        content: "goal",
        timestamp: 1,
        attachments: [
          { id: "a1", name: "part.step", kind: "step", summary: "measured", context: "Measured geometry: volume 5 mm³" },
        ],
      },
    ];
    persistChatMessages(messages);
    const reloaded = loadChatMessages();
    expect(reloaded[0].attachments).toHaveLength(1);
    expect(reloaded[0].attachments?.[0].context).toBeUndefined();
    expect(reloaded[0].attachments?.[0].name).toBe("part.step");
  });

  it("ignores corrupt stored data", () => {
    localStorage.setItem(CHAT_STORAGE_KEY, "not json");
    expect(loadChatMessages()).toEqual([]);
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify([{ role: "weird", content: "x" }]));
    expect(loadChatMessages()).toEqual([]);
  });

  it("sendMessage persists the thread to localStorage", async () => {
    state.tauriMock.mockReturnValue(false); // preview — no kernel needed to test persistence
    await useChatStore.getState().sendMessage("hello");
    const stored = JSON.parse(localStorage.getItem(CHAT_STORAGE_KEY) ?? "[]") as unknown[];
    expect(stored).toHaveLength(3);
  });
});
