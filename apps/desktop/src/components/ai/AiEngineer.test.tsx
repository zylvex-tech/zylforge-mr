// AiEngineer voice-error lifecycle (defect D-04).
//
// Regression guard for the "stuck red error under the composer": a failed
// transcription used to leave AI_* error text on screen forever while the mic
// itself showed idle. These tests drive the REAL component and the REAL
// provider-STT recognizer with a stubbed MediaRecorder and a stubbed
// `ai_transcribe_audio` invoke, covering both verdicts:
//   * AI_TRANSCRIPTION_UNAVAILABLE (endpoint missing) -> neutral availability
//     note + honestly disabled mic with an explaining title, cleared when the
//     user moves on (send / provider switch), mic still disabled.
//   * a transient failure (AI_TIMEOUT) -> stays red, stays retryable, and is
//     cleared when the user moves on.

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  invokeCommand: vi.fn(),
  refresh: vi.fn(() => Promise.resolve()),
  /** Mutated per-test so image verdicts can be exercised per provider family. */
  providerKind: "openai-compatible" as string,
  chat: {
    messages: [] as Array<Record<string, unknown>>,
    streaming: false,
    provider: null as string | null,
    model: null as string | null,
    lastSendError: null as string | null,
    activeSessionId: null as string | null,
    sendStreaming: vi.fn((_text: string, _options?: unknown) => Promise.resolve(null)),
    setProvider: vi.fn((_value: string | null) => undefined),
    setModel: vi.fn((_value: string | null) => undefined),
    copyChat: vi.fn(),
    exportChat: vi.fn((_format: string) => undefined),
    resetSession: vi.fn(),
    attachSession: vi.fn(),
  },
}));

vi.mock("react-router-dom", () => ({ useNavigate: () => () => undefined }));
vi.mock("../../domain/ai/runtime", () => ({
  isTauriRuntime: () => true,
  invokeCommand: mocks.invokeCommand,
  listenFor: vi.fn(() => Promise.resolve(() => undefined)),
  errorMessage: (error: unknown) =>
    typeof error === "string" ? error : error instanceof Error ? error.message : String(error),
  // Unique ids: chips are removed by id, so a constant here would make one
  // removal wipe every attachment (they'd share the id).
  newId: (() => {
    let seq = 0;
    return () => `id-test-${++seq}`;
  })(),
  previewError: (target: string) => new Error(`preview: ${target}`),
}));
vi.mock("../../domain/ai/chatStore", () => {
  const useChatStore = () => mocks.chat;
  (useChatStore as unknown as { getState: () => unknown }).getState = () => mocks.chat;
  return { useChatStore };
});
vi.mock("../../domain/ai/providerConfig", () => {
  const config = {
    id: "nvidia-glm",
    name: "NVIDIA NIM",
    profile: "default",
    endpoint: "https://integrate.api.nvidia.com/v1",
    model: "z-ai/glm-5.3",
    // Live getter: tests switch provider families without re-mocking.
    get kind(): string {
      return mocks.providerKind;
    },
  };
  return {
    useProviderConfigStore: () => ({
      configs: [config],
      report: {
        caps: {
          textIntent: {
            available: true,
            providers: [
              { name: "NVIDIA NIM", kind: "openai-compatible", ready: true, modelDerived: true },
            ],
          },
          speechToText: {
            available: true,
            status: "verified",
            reason: "Speech-to-text provider reachable (dedicated STT credential).",
            endpoint: "https://integrate.api.nvidia.com/v1",
            model: "whisper-1",
          },
          realtimeVoice: {
            available: false,
            status: "unavailable",
            reason: "No realtime voice provider is configured.",
          },
        },
        providers: [
          {
            id: "nvidia-glm",
            name: "NVIDIA NIM",
            kind: "openai_compatible",
            model: "z-ai/glm-5.3",
            ready: true,
            offline: false,
            availability: "READY",
            modelDerived: true,
          },
        ],
      },
      reportStatus: "ready",
      credentialStatuses: { "nvidia-glm": "configured" },
      testResults: {},
      testing: null,
      lastError: null,
      refresh: mocks.refresh,
      saveConfig: vi.fn(),
      test: vi.fn(() => Promise.resolve()),
      setCredentialSecret: vi.fn(() => Promise.resolve()),
      removeCredential: vi.fn(() => Promise.resolve()),
    }),
    credentialStatusLabel: (status: string) => status,
  };
});
vi.mock("./ChatSessionSidebar", () => ({ default: () => null }));
vi.mock("../viewport/ThreeViewport", () => ({ default: () => null }));
vi.mock("../../domain/ai/useAiViewportBridge", () => ({
  useAiViewportBridge: () => ({
    execute: async () => ({ ok: false, stage: "test", error: "not used in this test" }),
    executeModelling: async () => ({ ok: false, stage: "test", error: "not used in this test" }),
    preview: null,
    clearPreview: () => undefined,
    status: null,
  }),
}));
vi.mock("../../utils/meshConvertters", () => ({ parseGhostBoxDimensions: () => null }));
vi.mock("../../domain/ai/markdown", () => ({ renderMarkdownSafe: (text: string) => text }));

import AiEngineer from "./AiEngineer";
import { useSessionStore, type ChatSessionMeta } from "../../domain/ai/sessionStore";

const UNAVAILABLE_MESSAGE =
  "AI_TRANSCRIPTION_UNAVAILABLE: https://integrate.api.nvidia.com/v1/audio/transcriptions — " +
  "this provider exposes no audio transcription endpoint. Voice input needs an OpenAI-compatible " +
  "provider with POST /audio/transcriptions; chat completions on this provider are unaffected.";

/** jsdom's Blob may lack arrayBuffer(); the component's transcribe path needs it. */
function ensureBlobArrayBuffer(): void {
  if (typeof Blob.prototype.arrayBuffer === "function") return;
  Object.defineProperty(Blob.prototype, "arrayBuffer", {
    configurable: true,
    writable: true,
    value: function arrayBuffer(this: Blob): Promise<ArrayBuffer> {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.onerror = () => reject(reader.error);
        reader.readAsArrayBuffer(this);
      });
    },
  });
}

function stubAudioCapture(): void {
  ensureBlobArrayBuffer();
  (navigator as unknown as { mediaDevices: { getUserMedia: unknown } }).mediaDevices = {
    getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }] }),
  };
  globalThis.MediaRecorder = class {
    static isTypeSupported(): boolean {
      return true;
    }
    state = "inactive";
    ondataavailable: ((e: { data: Blob }) => void) | null = null;
    onstop: (() => void) | null = null;
    onerror: ((e: { error?: { name?: string } }) => void) | null = null;
    constructor(_stream?: unknown, _opts?: { mimeType?: string }) {}
    start(): void {
      this.state = "recording";
    }
    stop(): void {
      this.state = "inactive";
      this.ondataavailable?.({ data: new Blob([new Uint8Array([1, 2, 3])]) });
      this.onstop?.();
    }
  } as unknown as typeof MediaRecorder;
}

async function startListening(mic: HTMLButtonElement): Promise<void> {
  fireEvent.click(mic);
  // The mic reports LISTENING only after getUserMedia really resolves.
  await waitFor(() => expect(mic.textContent).toContain("🔴"));
}

function typeAndSend(text: string): void {
  fireEvent.change(screen.getByRole("textbox", { name: "Message the AI engineer" }), {
    target: { value: text },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
}

describe("AiEngineer — voice error lifecycle (D-04)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    stubAudioCapture();
    mocks.chat.messages = [];
    mocks.chat.streaming = false;
    mocks.chat.provider = null;
    mocks.chat.model = null;
    mocks.chat.lastSendError = null;
  });

  afterEach(() => {
    cleanup();
    delete (globalThis as { MediaRecorder?: unknown }).MediaRecorder;
  });

  it("shows a neutral unavailable verdict for a missing STT endpoint and disables the mic honestly", async () => {
    mocks.invokeCommand.mockRejectedValue(new Error(UNAVAILABLE_MESSAGE));

    render(<AiEngineer />);
    const mic = screen.getByRole("button", { name: "Voice input" }) as HTMLButtonElement;
    expect(mic.disabled).toBe(false);

    await startListening(mic);
    fireEvent.click(mic); // stop -> transcription -> endpoint missing (404)

    const note = await screen.findByText(/AI_TRANSCRIPTION_UNAVAILABLE/);
    // An availability verdict is neutral, not a red error.
    expect(note.classList.contains("aie-err-text")).toBe(false);
    // The mic is honestly disabled with an explanation, and the phase stays in
    // error (D-04: onEnd used to force "idle" and strand the note).
    expect(mic.disabled).toBe(true);
    expect(mic.textContent).toContain("⚠");
    expect(mic.getAttribute("title")).toContain("no audio transcription endpoint");

    // Moving on clears the note; the mic remains honestly disabled.
    typeAndSend("hello");
    expect(mocks.chat.sendStreaming).toHaveBeenCalledWith("hello", {
      attachments: [],
      providerKind: "openai-compatible",
    });
    await waitFor(() => expect(screen.queryByText(/AI_TRANSCRIPTION_UNAVAILABLE/)).toBeNull());
    expect(mic.disabled).toBe(true);
    expect(mic.getAttribute("title")).toContain("unavailable");
    expect(mic.textContent).toContain("🎤");
  });

  it("keeps a transient transcription failure red and retryable, and clears it when the user moves on", async () => {
    mocks.invokeCommand.mockRejectedValue(
      new Error("AI_TIMEOUT: request timed out after 30000 ms (stream bound: 60000 ms)"),
    );

    render(<AiEngineer />);
    const mic = screen.getByRole("button", { name: "Voice input" }) as HTMLButtonElement;
    expect(mic.disabled).toBe(false);

    await startListening(mic);
    fireEvent.click(mic); // stop -> transcription -> transient timeout

    const note = await screen.findByText(/AI_TIMEOUT/);
    // Genuine failures stay red and remain retryable (mic not disabled).
    expect(note.classList.contains("aie-err-text")).toBe(true);
    expect(mic.disabled).toBe(false);
    expect(mic.getAttribute("title")).not.toContain("no audio transcription endpoint");

    // Moving on clears the red note too — nothing sticks under the composer.
    typeAndSend("next question");
    expect(mocks.chat.sendStreaming).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByText(/AI_TIMEOUT/)).toBeNull());
    expect(screen.queryByText(/AI_TRANSCRIPTION_UNAVAILABLE/)).toBeNull();
  });
});

describe("AiEngineer — session registration (D-03)", () => {
  const sessionMeta = (id: string, over: Partial<ChatSessionMeta> = {}): ChatSessionMeta => ({
    id,
    title: "Known chat",
    createdAt: 1,
    updatedAt: 1,
    messageCount: 1,
    preview: "…",
    ...over,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    useSessionStore.setState({ sessions: [], activeSessionId: null });
    mocks.chat.messages = [];
    mocks.chat.streaming = false;
    mocks.chat.activeSessionId = null;
  });

  afterEach(cleanup);

  it("registers an unowned thread under a fresh session and syncs the highlight", async () => {
    // The legacy upgrade boot: messages exist, no session id was ever persisted.
    mocks.chat.messages = [{ id: "m1", role: "user", content: "legacy thread" }];

    render(<AiEngineer />);

    await waitFor(() => expect(mocks.chat.attachSession).toHaveBeenCalledTimes(1));
    const sessionsState = useSessionStore.getState();
    expect(sessionsState.sessions).toHaveLength(1);
    const createdId = sessionsState.sessions[0].id;
    expect(sessionsState.activeSessionId).toBe(createdId);
    expect(mocks.chat.attachSession).toHaveBeenCalledWith(createdId);
  });

  it("leaves an already-registered thread alone and adopts its highlight", async () => {
    localStorage.setItem("zylforge-ai-sessions", JSON.stringify([sessionMeta("known-id")]));
    mocks.chat.messages = [{ id: "m1", role: "user", content: "owned thread" }];
    mocks.chat.activeSessionId = "known-id";

    render(<AiEngineer />);

    // Let hydrate + registration effects run before judging.
    await waitFor(() => expect(mocks.chat.attachSession).not.toHaveBeenCalled());
    const sessionsState = useSessionStore.getState();
    expect(sessionsState.sessions).toHaveLength(1);
    expect(sessionsState.activeSessionId).toBe("known-id");
  });

  it("does not create sessions for an empty thread", async () => {
    render(<AiEngineer />);
    await waitFor(() => expect(mocks.chat.attachSession).not.toHaveBeenCalled());
    expect(useSessionStore.getState().sessions).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// Phase 2 — multimodal image input: picker, paste, drag/drop, chips, verdicts
// ---------------------------------------------------------------------------

const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** jsdom never decodes images — stub the Image element so the dimension probe
 *  resolves (or fails on demand) the way WebView2 would. */
class FakeImage {
  static failDecode = false;
  naturalWidth = 0;
  naturalHeight = 0;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  private _src = "";
  get src(): string {
    return this._src;
  }
  set src(value: string) {
    this._src = value;
    queueMicrotask(() => {
      if (FakeImage.failDecode) {
        this.onerror?.();
        return;
      }
      this.naturalWidth = 1600;
      this.naturalHeight = 900;
      this.onload?.();
    });
  }
}

function pngFile(name = "shot.png", type = "image/png"): File {
  return new File([PNG_BYTES], name, { type });
}

function clipboardWithData(options: { images?: File[]; text?: string }): {
  items: Array<{ kind: string; type: string; getAsFile: () => File }>;
  getData: (format: string) => string;
} {
  return {
    items: (options.images ?? []).map((file) => ({
      kind: "file",
      type: file.type,
      getAsFile: () => file,
    })),
    getData: (format: string) => (format === "text/plain" ? (options.text ?? "") : ""),
  };
}

describe("AiEngineer — image composer (Phase 2)", () => {
  const OriginalImage = globalThis.Image;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mocks.providerKind = "openai-compatible";
    mocks.chat.messages = [];
    mocks.chat.streaming = false;
    mocks.chat.activeSessionId = null;
    useSessionStore.setState({ sessions: [], activeSessionId: null });
    ensureBlobArrayBuffer();
    FakeImage.failDecode = false;
    (globalThis as unknown as { Image: unknown }).Image = FakeImage;
  });

  afterEach(() => {
    cleanup();
    (globalThis as unknown as { Image: unknown }).Image = OriginalImage;
  });

  function fileInput(): HTMLInputElement {
    return document.querySelector('input[type="file"]') as HTMLInputElement;
  }
  function composerTextarea(): HTMLTextAreaElement {
    return screen.getByLabelText("Message the AI engineer") as HTMLTextAreaElement;
  }
  function chipNamed(name: string): HTMLElement {
    return screen.getByText(name).closest(".aie-chip") as HTMLElement;
  }

  it("file picker accepts images and shows a thumbnail chip with factual metadata", async () => {
    render(<AiEngineer />);
    const input = fileInput();
    expect(input.getAttribute("accept")).toContain(".png");
    expect(input.getAttribute("accept")).toContain(".webp");
    expect(input.multiple).toBe(true);

    fireEvent.change(input, { target: { files: [pngFile()] } });

    await screen.findByText("shot.png");
    const chip = chipNamed("shot.png");
    expect(chip.classList.contains("aie-chip-image")).toBe(true);
    const thumb = chip.querySelector("img.aie-chip-thumb") as HTMLImageElement;
    expect(thumb.src).toMatch(/^data:image\/png;base64,/);
    expect(chip.textContent).toContain("1600×900");
    expect(chip.textContent).toContain("image/png");
    expect(chip.textContent).toContain("8 B");
    expect(chip.getAttribute("title")).toContain("will be sent to the provider as image input");
  });

  it("Ctrl/Cmd+V pastes an image from the clipboard as an attachment", async () => {
    render(<AiEngineer />);
    fireEvent.paste(composerTextarea(), {
      clipboardData: clipboardWithData({ images: [pngFile("pasted.png")] }),
    });
    await screen.findByText("pasted.png");
    expect(chipNamed("pasted.png").getAttribute("title")).toContain("from clipboard");
  });

  it("mixed clipboard content: text lands in the composer AND the image becomes a chip", async () => {
    render(<AiEngineer />);
    fireEvent.paste(composerTextarea(), {
      clipboardData: clipboardWithData({ images: [pngFile("mixed.png")], text: "check this corner" }),
    });
    await screen.findByText("mixed.png");
    expect(composerTextarea().value).toContain("check this corner");
  });

  it("a text-only paste is left to the browser (no hijack, no chip)", () => {
    render(<AiEngineer />);
    const notPrevented = fireEvent.paste(composerTextarea(), {
      clipboardData: clipboardWithData({ text: "plain text" }),
    });
    expect(notPrevented).toBe(true); // preventDefault() was NOT called
    expect(screen.queryByRole("button", { name: /^Remove / })).toBeNull();
  });

  it("drag over marks a visible drop target; dropping attaches with provenance", async () => {
    render(<AiEngineer />);
    const wrap = document.querySelector(".aie-composer-wrap") as HTMLElement;

    fireEvent.dragOver(wrap, { dataTransfer: { types: ["Files"], dropEffect: "none" } });
    expect(wrap.classList.contains("aie-drop-active")).toBe(true);

    fireEvent.drop(wrap, { dataTransfer: { files: [pngFile("dropped.png")] } });
    await screen.findByText("dropped.png");
    expect(wrap.classList.contains("aie-drop-active")).toBe(false);
    expect(chipNamed("dropped.png").getAttribute("title")).toContain("from drop");

    fireEvent.dragLeave(wrap);
    expect(wrap.classList.contains("aie-drop-active")).toBe(false);
  });

  it("multiple images per message, removable before send; send carries the survivors", async () => {
    render(<AiEngineer />);
    fireEvent.change(fileInput(), { target: { files: [pngFile("one.png"), pngFile("two.png")] } });
    await screen.findByText("one.png");
    await screen.findByText("two.png");

    // Remove one before sending.
    fireEvent.click(screen.getByLabelText("Remove one.png"));
    expect(screen.queryByText("one.png")).toBeNull();
    expect(screen.getByText("two.png")).toBeTruthy();

    // Send: exactly the remaining image goes along, with the provider kind.
    fireEvent.change(composerTextarea(), { target: { value: "continue" } });
    fireEvent.submit(composerTextarea().closest("form") as HTMLFormElement);
    expect(mocks.chat.sendStreaming).toHaveBeenCalledTimes(1);
    const options = mocks.chat.sendStreaming.mock.calls[0]?.[1] as {
      attachments: Array<{ name: string; kind: string }>;
      providerKind: string;
    };
    expect(options.attachments).toHaveLength(1);
    expect(options.attachments[0].name).toBe("two.png");
    expect(options.attachments[0].kind).toBe("image");
    expect(options.providerKind).toBe("openai-compatible");
  });

  it("enforces the image cap with a clear validation error", async () => {
    render(<AiEngineer />);
    const files = Array.from({ length: 7 }, (_, i) => pngFile(`img${i}.png`));
    fireEvent.change(fileInput(), { target: { files } });
    await screen.findByText("img5.png");
    expect(screen.queryByText("img6.png")).toBeNull();
    expect(await screen.findByText(/up to 6 images per message/)).toBeTruthy();
  });

  it("surfaces a clear validation error for unsupported files", async () => {
    render(<AiEngineer />);
    const bad = new File([new Uint8Array([1])], "model.bmp", { type: "" });
    fireEvent.change(fileInput(), { target: { files: [bad] } });
    expect(await screen.findByText(/Unsupported file "model.bmp"/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Remove / })).toBeNull();
  });

  it("rejects an image that will not decode instead of faking dimensions", async () => {
    FakeImage.failDecode = true;
    render(<AiEngineer />);
    fireEvent.paste(composerTextarea(), {
      clipboardData: clipboardWithData({ images: [pngFile("broken.png")] }),
    });
    expect(await screen.findByText(/Could not attach "broken.png"/)).toBeTruthy();
    expect(screen.queryByText("broken.png")).toBeNull();
  });

  it("shows an honest note when the provider family has no image input path", async () => {
    mocks.providerKind = "template-offline";
    render(<AiEngineer />);
    fireEvent.paste(composerTextarea(), {
      clipboardData: clipboardWithData({ images: [pngFile("held.png")] }),
    });
    await screen.findByText("held.png");

    const note = await screen.findByRole("status");
    expect(note.textContent).toContain("held.png will not be sent");
    expect(note.textContent).toContain("no image input path");
    // Chip hover text agrees with the note — one truth, stated structurally.
    expect(chipNamed("held.png").getAttribute("title")).toContain("not sent");
  });
});
