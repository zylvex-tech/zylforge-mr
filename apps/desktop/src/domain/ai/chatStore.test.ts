import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildSystemPrompt } from "./systemPrompt";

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
  ACTIVE_SESSION_KEY,
  CHAT_STORAGE_KEY,
  CHAT_STORAGE_LIMIT,
  ENGINEERING_TOOLS,
  buildChatRequest,
  initialChatState,
  loadActiveSessionId,
  loadChatMessages,
  parseAiChatResponse,
  parseStreamStart,
  persistChatMessages,
  trimMessages,
  useChatStore,
  STREAM_TIMEOUT_MS,
  type ChatMessage,
} from "./chatStore";
import { loadSessionMessages, useSessionStore } from "./sessionStore";
import type { AttachmentDescriptor } from "./attachments";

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
    // The charter prompt: identity line + prime directives, with placeholders
    // filled (no raw {{TOKENS}} may leak into the wire prompt).
    const system = request.messages[0].content;
    expect(system.startsWith("You are ZylForge AI Engineer")).toBe(true);
    expect(system).toContain("1. TRUTH");
    expect(system).not.toContain("{{");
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
      "explain_model",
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
      "revolve_cut",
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
      "explain_model",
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
      "revolve_cut",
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
    // The charter prompt lists every wire tool by name in its section-11 catalog.
    const prompt = buildSystemPrompt({}, ENGINEERING_TOOLS);
    for (const name of [
      "create_primitive_box",
      "create_primitive_cylinder",
      "translate_geometry",
      "revolve_active",
    ]) {
      expect(prompt).toContain(name);
    }
    expect(prompt).toContain("millimetres");
  });

  // ── Wave B parity: the AI surface carries the new/changed operations ──────

  it("revolve_cut requires the named target and matches the kernel wire shape", () => {
    const tool = ENGINEERING_TOOLS.find((t) => t.name === "revolve_cut");
    expect(tool).toBeDefined();
    const props = tool!.parameters.properties as Record<string, { required?: boolean }>;
    expect(tool!.parameters.required).toEqual([
      "target_feature",
      "profile",
      "axis_origin",
      "axis_direction",
      "angle_rad",
    ]);
    expect(Object.keys(tool!.parameters.properties as Record<string, unknown>)).toEqual([
      "target_feature",
      "profile",
      "axis_origin",
      "axis_direction",
      "angle_rad",
    ]);
    expect(props.target_feature).toBeDefined();
  });

  it("hole_active exposes through_all and keeps position/direction first-class", () => {
    const tool = ENGINEERING_TOOLS.find((t) => t.name === "hole_active")!;
    const props = tool.parameters.properties as Record<string, { description: string }>;
    expect(Object.keys(tool.parameters.properties as Record<string, unknown>)).toEqual([
      "position",
      "direction",
      "radius_mm",
      "depth_mm",
      "through_all",
    ]);
    // The schema itself must state the placement contract that was once broken.
    expect(props.position.description).toContain("position");
    expect(props.through_all!.description).toContain("exits the far side");
  });

  it("mirror_active preserves the CAD-013 plane_feature binding", () => {
    const tool = ENGINEERING_TOOLS.find((t) => t.name === "mirror_active")!;
    const props = tool.parameters.properties as Record<string, { description: string }>;
    expect(Object.keys(tool.parameters.properties as Record<string, unknown>)).toEqual([
      "plane_origin",
      "plane_normal",
      "plane_feature",
    ]);
    expect(props.plane_feature!.description).toContain("work plane");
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

  // G-2 parity (2026-11-11): a non-streaming reply may carry tool calls; they
  // must surface as a notice with an approval card — never executed silently.
  it("sendMessage surfaces tool_calls from a non-streaming reply as an approval notice", async () => {
    state.invokeMock.mockResolvedValueOnce({
      reply: "",
      provider_id: "openai",
      model: "gpt-4o-mini",
      derived_from_model: true,
      is_template: false,
      reason: "ok",
      usage_ms: 42,
      tool_calls: [
        {
          id: "call-1",
          name: "create_primitive_box",
          arguments: '{"dx_mm":200,"dy_mm":120,"dz_mm":10}',
        },
      ],
    });

    const response = await useChatStore.getState().sendMessage("make a plate");
    expect(response?.tool_calls).toHaveLength(1);
    const messages = useChatStore.getState().messages;
    const assistant = messages[1];
    expect(assistant.kind).toBe("notice");
    expect(assistant.content).toContain("Nothing was built yet");
    expect(assistant.content).toContain("200 × 120 × 10");
    expect(assistant.toolCall?.name).toBe("create_primitive_box");
  });

  it("sendMessage lists additional non-streaming tool calls and keeps the first card", async () => {
    state.invokeMock.mockResolvedValueOnce({
      reply: "",
      provider_id: "openai",
      model: null,
      derived_from_model: true,
      is_template: false,
      reason: "ok",
      usage_ms: 7,
      tool_calls: [
        { id: "call-1", name: "create_primitive_box", arguments: '{"dx_mm":1,"dy_mm":2,"dz_mm":3}' },
        { id: "call-2", name: "create_primitive_cylinder", arguments: '{"r_mm":5,"h_mm":10}' },
      ],
    });

    await useChatStore.getState().sendMessage("two proposals");
    const assistant = useChatStore.getState().messages[1];
    expect(assistant.kind).toBe("notice");
    expect(assistant.toolCall?.name).toBe("create_primitive_box");
    // Every proposal survives: the full list drives one approval card each.
    expect(assistant.toolCalls?.map((call) => call.name)).toEqual([
      "create_primitive_box",
      "create_primitive_cylinder",
    ]);
    expect(assistant.content).toContain("Also proposed: create_primitive_cylinder");
  });

  it("sendMessage keeps a plain reply when tool_calls is absent or malformed", async () => {
    state.invokeMock.mockResolvedValueOnce({
      reply: "plain text reply",
      provider_id: "openai",
      model: null,
      derived_from_model: true,
      is_template: false,
      reason: "ok",
      usage_ms: 3,
      tool_calls: [{ nope: true }, null, "junk"],
    });

    await useChatStore.getState().sendMessage("hello");
    const assistant = useChatStore.getState().messages[1];
    expect(assistant.kind).toBeUndefined();
    expect(assistant.content).toBe("plain text reply");
    expect(assistant.toolCall).toBeUndefined();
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

  it("keeps the stream backstop above the kernel worst-case window (D-20)", () => {
    // The kernel may legitimately stay silent for
    // max(provider timeout, 300 s reasoning floor) x 2 attempts + 2 s backoff
    // = 602 s before emitting its REAL error. The renderer backstop fires
    // only above that window, so it must outlive it (reproduced D-20: the old
    // 120 s backstop fired mid-retry and swallowed the kernel outcome).
    expect(STREAM_TIMEOUT_MS).toBeGreaterThanOrEqual(660_000);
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

describe("session coherence (D-03)", () => {
  const userMsg = (content: string): ChatMessage => ({
    id: `u-${content}`,
    role: "user",
    content,
    timestamp: 1,
  });

  beforeEach(() => {
    localStorage.clear();
    useSessionStore.setState({ sessions: [], activeSessionId: null });
    useChatStore.setState({
      ...initialChatState,
      messages: [],
      activeSessionId: null,
      streaming: false,
      streamId: null,
      lastSendError: null,
    });
  });

  it("loadActiveSessionId reads the persisted id and tolerates absence", () => {
    expect(loadActiveSessionId()).toBeNull();
    localStorage.setItem(ACTIVE_SESSION_KEY, "sess-abc");
    expect(loadActiveSessionId()).toBe("sess-abc");
    localStorage.removeItem(ACTIVE_SESSION_KEY);
    expect(loadActiveSessionId()).toBeNull();
  });

  it("attachSession persists the id, mirrors messages, and seeds index meta", () => {
    useChatStore.setState({ messages: [userMsg("Draw a flange")] });
    const id = useSessionStore.getState().createSession();
    useChatStore.getState().attachSession(id);

    expect(loadActiveSessionId()).toBe(id);
    expect(useChatStore.getState().activeSessionId).toBe(id);
    expect(loadSessionMessages(id)).toHaveLength(1);
    const session = useSessionStore.getState().sessions.find((s) => s.id === id);
    expect(session?.messageCount).toBe(1);
    expect(session?.title).toBe("Draw a flange");
  });

  it("switchSession saves the current thread, loads the target, and persists both keys", () => {
    useChatStore.setState({ messages: [userMsg("first thread")] });
    const a = useSessionStore.getState().createSession();
    useChatStore.getState().attachSession(a);

    const b = useSessionStore.getState().createSession();
    useChatStore.getState().switchSession(b);

    expect(useChatStore.getState().activeSessionId).toBe(b);
    expect(loadActiveSessionId()).toBe(b);
    expect(useChatStore.getState().messages).toHaveLength(0);
    // The legacy key mirrors what the user is reading (restart lands here).
    expect(loadChatMessages()).toHaveLength(0);

    useChatStore.getState().switchSession(a);
    expect(useChatStore.getState().messages.map((m) => m.content)).toEqual(["first thread"]);
    expect(loadChatMessages()).toHaveLength(1);
    // A's stored messages were not clobbered by the round-trip.
    expect(loadSessionMessages(a)).toHaveLength(1);
  });

  it("switchSession abandons an in-flight stream instead of leaking it", () => {
    useChatStore.setState({ streaming: true, streamId: "stream-1" });
    const b = useSessionStore.getState().createSession();
    useChatStore.getState().switchSession(b);
    expect(useChatStore.getState().streaming).toBe(false);
    expect(useChatStore.getState().streamId).toBeNull();
  });

  it("the mirror subscription persists edits and refreshes index meta", () => {
    const id = useSessionStore.getState().createSession();
    useChatStore.getState().attachSession(id);
    expect(useSessionStore.getState().sessions[0].title).toBe("New chat");

    useChatStore.setState({ messages: [userMsg("Model a housing")] });

    expect(loadSessionMessages(id)).toHaveLength(1);
    const session = useSessionStore.getState().sessions.find((s) => s.id === id);
    expect(session?.title).toBe("Model a housing");
    expect(session?.messageCount).toBe(1);
  });

  it("the mirror skips mid-stream deltas and stores the completed turn once", () => {
    const id = useSessionStore.getState().createSession();
    useChatStore.getState().attachSession(id);

    useChatStore.setState({ messages: [userMsg("stream me")], streaming: true });
    expect(loadSessionMessages(id)).toHaveLength(0); // no per-delta churn

    useChatStore.setState({
      messages: [
        userMsg("stream me"),
        { id: "a1", role: "assistant", content: "done", timestamp: 2 },
      ],
      streaming: false,
    });
    expect(loadSessionMessages(id)).toHaveLength(2);
    expect(useSessionStore.getState().sessions[0].messageCount).toBe(2);
  });

  it("detachSession clears the thread, forgets the id, and clears the persisted key", () => {
    const id = useSessionStore.getState().createSession();
    useChatStore.setState({ messages: [userMsg("about to be deleted")] });
    useChatStore.getState().attachSession(id);

    useChatStore.getState().detachSession();

    expect(useChatStore.getState().activeSessionId).toBeNull();
    expect(useChatStore.getState().messages).toHaveLength(0);
    expect(loadActiveSessionId()).toBeNull();
    expect(loadChatMessages()).toHaveLength(0);
  });
});

describe("buildChatRequest image handling", () => {
  const imageChip = (over: Partial<AttachmentDescriptor> = {}): AttachmentDescriptor => ({
    id: "img1",
    name: "shot.png",
    kind: "image",
    summary: "shot.png — image image/png, 800×600 (1000 B)",
    mimeType: "image/png",
    width: 800,
    height: 600,
    byteSize: 1000,
    source: "drop",
    dataBase64: "AAAA",
    createdAt: "2026-09-24T12:00:00.000Z",
    ...over,
  });

  const thread = (chip: AttachmentDescriptor): ChatMessage[] => [
    { id: "u1", role: "user", content: "Look at this screenshot", timestamp: 1, attachments: [chip] },
  ];

  it("carries image bytes for provider families with an image wire format", () => {
    const request = buildChatRequest(thread(imageChip()), "p", "m", 0.2, ENGINEERING_TOOLS, {
      providerKind: "openai-compatible",
    });
    const withImages = request.messages.filter((m) => m.images);
    expect(withImages).toHaveLength(1);
    expect(withImages[0].role).toBe("user");
    expect(withImages[0].images).toEqual([{ mime_type: "image/png", data_base64: "AAAA" }]);
    expect(withImages[0].content).not.toMatch(/image not sent/);
  });

  it("holds pixels back for the offline template provider with an explicit in-content note", () => {
    const request = buildChatRequest(thread(imageChip()), "p", "m", 0.2, ENGINEERING_TOOLS, {
      providerKind: "template-offline",
    });
    expect(request.messages.some((m) => m.images)).toBe(false);
    const user = request.messages.find((m) => m.role === "user");
    expect(user?.content).toMatch(/\[image not sent to the model/);
    expect(user?.content).toMatch(/no image input path/);
  });

  it("holds images back when no provider kind is passed (safe default)", () => {
    const request = buildChatRequest(thread(imageChip()), "p", "m", 0.2, ENGINEERING_TOOLS);
    expect(request.messages.some((m) => m.images)).toBe(false);
    const user = request.messages.find((m) => m.role === "user");
    expect(user?.content).toMatch(/no provider/);
  });

  it("marks chips whose bytes are session-only after a restart", () => {
    const request = buildChatRequest(
      thread(imageChip({ dataBase64: undefined })),
      "p",
      "m",
      0.2,
      ENGINEERING_TOOLS,
      { providerKind: "anthropic" },
    );
    expect(request.messages.some((m) => m.images)).toBe(false);
    const user = request.messages.find((m) => m.role === "user");
    expect(user?.content).toMatch(/kept for this session only/);
  });

  it("never attaches images to non-user turns", () => {
    const messages: ChatMessage[] = [
      { id: "m1", role: "assistant", content: "summarising", timestamp: 1, attachments: [imageChip()] },
    ];
    const request = buildChatRequest(messages, "p", "m", 0.2, ENGINEERING_TOOLS, {
      providerKind: "openai-compatible",
    });
    expect(request.messages.some((m) => m.images)).toBe(false);
    const assistant = request.messages.find((m) => m.role === "assistant");
    expect(assistant?.content).not.toMatch(/image not sent/);
  });

  it("leaves text-only threads byte-identical in shape (no images field)", () => {
    const messages: ChatMessage[] = [{ id: "u1", role: "user", content: "plain", timestamp: 1 }];
    const request = buildChatRequest(messages, "p", "m", 0.2, ENGINEERING_TOOLS, {
      providerKind: "openai-compatible",
    });
    for (const m of request.messages) expect(m.images).toBeUndefined();
  });

  it("persists image chips without their bytes (quota) but keeps factual metadata", () => {
    localStorage.clear();
    persistChatMessages(thread(imageChip()));
    const reloaded = loadChatMessages();
    const chip = reloaded[0].attachments?.[0];
    expect(chip?.kind).toBe("image");
    expect(chip?.mimeType).toBe("image/png");
    expect(chip?.width).toBe(800);
    expect(chip?.height).toBe(600);
    expect(chip?.dataBase64).toBeUndefined();
    expect(chip?.context).toBeUndefined();
  });
});
