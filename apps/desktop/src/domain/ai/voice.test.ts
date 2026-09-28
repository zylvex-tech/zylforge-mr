import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRecognizer,
  getRecognitionCtor,
  isSpeechRecognitionAvailable,
  isTranscriptionUnavailable,
  type RecognizerCallbacks,
  type SpeechRecognitionLike,
  type SpeechRecognitionResultLike,
} from "./voice";

type WindowWithSpeech = typeof window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

class StubRecognition implements SpeechRecognitionLike {
  lang = "";
  continuous = false;
  interimResults = false;
  onstart: (() => void) | null = null;
  onresult: ((event: SpeechRecognitionResultLike) => void) | null = null;
  onerror: ((event: { error?: string; message?: string }) => void) | null = null;
  onend: (() => void) | null = null;
  startCount = 0;
  stopCount = 0;
  abortCount = 0;

  start(): void {
    this.startCount += 1;
    this.onstart?.();
  }
  stop(): void {
    this.stopCount += 1;
    this.onend?.();
  }
  abort(): void {
    this.abortCount += 1;
    this.onend?.();
  }

  emitResult(results: Array<{ isFinal: boolean; transcript: string }>): void {
    this.onresult?.({
      results: results.map((r) => ({ isFinal: r.isFinal, 0: { transcript: r.transcript } })),
    });
  }
  emitError(error: string): void {
    this.onerror?.({ error });
  }
}

function callbacks(): RecognizerCallbacks & { calls: Record<string, string[]> } {
  const calls: Record<string, string[]> = { start: [], interim: [], final: [], error: [], end: [] };
  return {
    calls,
    onInterim: (text) => calls.interim.push(text),
    onFinal: (text) => calls.final.push(text),
    onError: (message) => calls.error.push(message),
    onStart: () => calls.start.push("start"),
    onEnd: () => calls.end.push("end"),
  };
}

function clearWindowSpeech(): void {
  const w = window as WindowWithSpeech;
  delete w.SpeechRecognition;
  delete w.webkitSpeechRecognition;
}

describe("voice capability detection", () => {
  beforeEach(clearWindowSpeech);
  afterEach(clearWindowSpeech);

  it("detects SpeechRecognition when present", () => {
    expect(isSpeechRecognitionAvailable()).toBe(false);
    (window as WindowWithSpeech).SpeechRecognition = StubRecognition;
    expect(isSpeechRecognitionAvailable()).toBe(true);
    expect(getRecognitionCtor()).toBe(StubRecognition);
  });

  it("detects the webkit prefixed constructor", () => {
    (window as WindowWithSpeech).webkitSpeechRecognition = StubRecognition;
    expect(isSpeechRecognitionAvailable()).toBe(true);
  });

  it("returns null when neither constructor exists", () => {
    expect(getRecognitionCtor()).toBeNull();
    expect(createRecognizer(callbacks())).toBeNull();
  });
});

describe("createRecognizer", () => {
  afterEach(clearWindowSpeech);

  it("returns null gracefully when the runtime has no Web Speech API", () => {
    const handle = createRecognizer(callbacks(), { Ctor: undefined });
    expect(handle).toBeNull();
  });

  it("streams interim and final transcripts cumulatively", () => {
    const cb = callbacks();
    const handle = createRecognizer(cb, { Ctor: StubRecognition });
    expect(handle).not.toBeNull();

    // Grab the instance created inside createRecognizer by inspecting a fresh
    // construction — instead we drive the recognizer through the ctor spy.
    let created: StubRecognition | null = null;
    class SpyingCtor extends StubRecognition {
      constructor() {
        super();
        created = this;
      }
    }
    const spy = createRecognizer(cb, { Ctor: SpyingCtor });
    spy?.start();
    expect(created).not.toBeNull();

    created!.emitResult([{ isFinal: true, transcript: "design" }]);
    created!.emitResult([{ isFinal: true, transcript: "a bracket" }]);
    expect(cb.calls.final).toEqual(["design", "design a bracket"]);

    created!.emitResult([{ isFinal: false, transcript: " for the" }]);
    expect(cb.calls.interim[cb.calls.interim.length - 1]).toBe("design a bracket for the");
    expect(spy?.isRunning()).toBe(true);

    spy?.stop();
    expect(cb.calls.end).toEqual(["end"]);
    expect(spy?.isRunning()).toBe(false);
  });

  it("auto-stops after silence and fires onEnd", () => {
    vi.useFakeTimers();
    try {
      const cb = callbacks();
      let created: StubRecognition | null = null;
      class SpyingCtor extends StubRecognition {
        constructor() {
          super();
          created = this;
        }
      }
      const handle = createRecognizer(cb, { Ctor: SpyingCtor, silenceMs: 100 });
      handle?.start();
      created!.emitResult([{ isFinal: false, transcript: "hello" }]);
      vi.advanceTimersByTime(150);
      expect(created!.stopCount).toBe(1); // silence auto-stop called stop()
      expect(cb.calls.end).toEqual(["end"]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("reports errors and ends exactly once", () => {
    const cb = callbacks();
    let created: StubRecognition | null = null;
    class SpyingCtor extends StubRecognition {
      constructor() {
        super();
        created = this;
      }
    }
    const handle = createRecognizer(cb, { Ctor: SpyingCtor });
    handle?.start();
    created!.emitError("not-allowed");
    expect(cb.calls.error).toEqual(["Voice capture error: not-allowed."]);
    expect(cb.calls.end).toEqual(["end"]); // exactly once
  });

  it("surfaces a start() throw honestly", () => {
    const cb = callbacks();
    class ThrowingCtor extends StubRecognition {
      start(): void {
        throw new Error("mic busy");
      }
    }
    const handle = createRecognizer(cb, { Ctor: ThrowingCtor });
    handle?.start();
    expect(cb.calls.error[0]).toContain("could not start");
    expect(cb.calls.error[0]).toContain("mic busy");
    expect(cb.calls.end).toEqual(["end"]);
  });

  it("ignores a second start while running", () => {
    let created: StubRecognition | null = null;
    class SpyingCtor extends StubRecognition {
      constructor() {
        super();
        created = this;
      }
    }
    const handle = createRecognizer(callbacks(), { Ctor: SpyingCtor });
    handle?.start();
    handle?.start();
    expect(created!.startCount).toBe(1);
  });

  it("configures en-US, continuous, interimResults", () => {
    let created: StubRecognition | null = null;
    class SpyingCtor extends StubRecognition {
      constructor() {
        super();
        created = this;
      }
    }
    createRecognizer(callbacks(), { Ctor: SpyingCtor });
    expect(created!.lang).toBe("en-US");
    expect(created!.continuous).toBe(true);
    expect(created!.interimResults).toBe(true);
  });

  it("fires onStart exactly once, and only after the recognizer's real start", () => {
    const cb = callbacks();
    const handle = createRecognizer(cb, { Ctor: StubRecognition });
    handle?.start();
    // onstart was invoked by the stub's start(); assert a true LISTENING start.
    expect(cb.calls.start).toEqual(["start"]);
    // A second start is ignored (running already), so no duplicate onStart.
    handle?.start();
    expect(cb.calls.start).toEqual(["start"]);
  });

  it("does not fire onStart when the recognizer errors during start-up", () => {
    class FailingCtor extends StubRecognition {
      start(): void {
        // Fails WITHOUT calling onstart — e.g. an environment where start()
        // throws before the platform reports start.
        throw new Error("no recognition service");
      }
    }
    const cb = callbacks();
    const handle = createRecognizer(cb, { Ctor: FailingCtor });
    handle?.start();
    expect(cb.calls.start).toEqual([]);
    expect(cb.calls.error[0]).toContain("could not start");
  });
});

// ---------------------------------------------------------------------------
// Provider STT path (desktop): MediaRecorder + getUserMedia + ai_transcribe_audio
// ---------------------------------------------------------------------------

type MockMediaStream = { getTracks: () => Array<{ stop: () => void }> };
describe("provider STT recognizer", () => {
  let stream: MockMediaStream;

  beforeEach(() => {
    stream = { getTracks: () => [{ stop: vi.fn() }] };
    (navigator as unknown as { mediaDevices: { getUserMedia: unknown } }).mediaDevices = {
      getUserMedia: vi.fn().mockResolvedValue(stream),
    };
    globalThis.MediaRecorder = class {
      static isTypeSupported(): boolean {
        return true;
      }
      state = "inactive";
      ondataavailable: ((e: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      onerror: ((e: { error?: { name?: string } }) => void) | null = null;
      constructor(_opts?: { mimeType?: string }) {}
      start(): void {
        this.state = "recording";
      }
      stop(): void {
        this.state = "inactive";
        // Simulate the recorded chunks then fire onstop (transcription path).
        this.ondataavailable?.({ data: new Blob([new Uint8Array([1, 2, 3])]) });
        this.onstop?.();
      }
    } as unknown as typeof MediaRecorder;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete (globalThis as { MediaRecorder?: unknown }).MediaRecorder;
  });

  it("records audio and transcribes via the provider on stop", async () => {
    const cb = callbacks();
    const handle = createRecognizer(cb, {
      providerStt: {
        provider: "openai-compatible",
        profile: "default",
        endpoint: "https://api.example.com/v1",
        model: "whisper-1",
        transcribe: vi.fn().mockResolvedValue("create a 100 millimeter cube"),
      },
    });
    expect(handle).not.toBeNull();
    handle!.start();
    // Allow the getUserMedia promise to resolve.
    await Promise.resolve();
    await Promise.resolve();
    handle!.stop();
    await Promise.resolve();
    await Promise.resolve();
    expect(cb.calls.final).toEqual(["create a 100 millimeter cube"]);
    expect(cb.calls.end).toEqual(["end"]);
  });

  it("surfaces transcription failures honestly", async () => {
    const cb = callbacks();
    const handle = createRecognizer(cb, {
      providerStt: {
        provider: "openai-compatible",
        profile: "default",
        endpoint: "https://api.example.com/v1",
        model: "whisper-1",
        transcribe: vi.fn().mockRejectedValue(new Error("AI_PROVIDER_UNAVAILABLE: HTTP 500")),
      },
    });
    handle!.start();
    await Promise.resolve();
    await Promise.resolve();
    handle!.stop();
    await Promise.resolve();
    await Promise.resolve();
    expect(cb.calls.error[0]).toContain("AI_PROVIDER_UNAVAILABLE");
    expect(cb.calls.end).toEqual(["end"]);
  });

  it("reports a denied microphone permission", async () => {
    const cb = callbacks();
    (navigator as unknown as { mediaDevices: { getUserMedia: unknown } }).mediaDevices = {
      getUserMedia: vi.fn().mockRejectedValue(new Error("NotAllowedError")),
    };
    const handle = createRecognizer(cb, {
      providerStt: {
        provider: "openai-compatible",
        profile: "default",
        endpoint: "https://api.example.com/v1",
        model: "whisper-1",
        transcribe: vi.fn(),
      },
    });
    handle!.start();
    await Promise.resolve();
    await Promise.resolve();
    expect(cb.calls.error[0]).toMatch(/permission denied/i);
    expect(cb.calls.end).toEqual(["end"]);
  });

  it("fires onStart only after the MediaRecorder is actually live, and never on a denied permission", async () => {
    const cb = callbacks();
    const handle = createRecognizer(cb, {
      providerStt: {
        provider: "openai-compatible",
        profile: "default",
        endpoint: "https://api.example.com/v1",
        model: "whisper-1",
        transcribe: vi.fn().mockResolvedValue("create a 100 millimeter cube"),
      },
    });
    handle!.start();
    // Before the getUserMedia promise resolves, onStart must NOT have fired —
    // capture is not yet live (no fake LISTENING).
    expect(cb.calls.start).toEqual([]);
    await Promise.resolve();
    await Promise.resolve();
    // After the recorder starts, onStart fires exactly once.
    expect(cb.calls.start).toEqual(["start"]);
    handle!.stop();
    await Promise.resolve();
    await Promise.resolve();
    expect(cb.calls.final).toEqual(["create a 100 millimeter cube"]);

    // A denied permission never fires onStart.
    const cbDenied = callbacks();
    (navigator as unknown as { mediaDevices: { getUserMedia: unknown } }).mediaDevices = {
      getUserMedia: vi.fn().mockRejectedValue(new Error("NotAllowedError")),
    };
    const denied = createRecognizer(cbDenied, {
      providerStt: {
        provider: "openai-compatible",
        profile: "default",
        endpoint: "https://api.example.com/v1",
        model: "whisper-1",
        transcribe: vi.fn(),
      },
    });
    denied!.start();
    await Promise.resolve();
    await Promise.resolve();
    expect(cbDenied.calls.start).toEqual([]);
    expect(cbDenied.calls.error[0]).toMatch(/permission denied/i);
  });

  it("returns null when no provider STT and no Web Speech API exist", () => {
    clearWindowSpeech();
    const handle = createRecognizer(callbacks(), {});
    expect(handle).toBeNull();
  });
});

describe("isTranscriptionUnavailable", () => {
  it("recognises the missing-endpoint verdict", () => {
    expect(
      isTranscriptionUnavailable(
        "AI_TRANSCRIPTION_UNAVAILABLE: https://p.example/v1/audio/transcriptions — this provider exposes no audio transcription endpoint.",
      ),
    ).toBe(true);
  });

  it("does not misclassify auth, timeout, or generic provider errors", () => {
    expect(
      isTranscriptionUnavailable(
        "AI_AUTH_ERROR: transcription endpoint returned HTTP 403 — forbidden",
      ),
    ).toBe(false);
    expect(isTranscriptionUnavailable("AI_TIMEOUT: request timed out after 10000 ms")).toBe(false);
    expect(
      isTranscriptionUnavailable(
        "AI_PROVIDER_UNAVAILABLE: transcription endpoint returned HTTP 500 — boom",
      ),
    ).toBe(false);
    expect(isTranscriptionUnavailable(null)).toBe(false);
    expect(isTranscriptionUnavailable(undefined)).toBe(false);
    expect(isTranscriptionUnavailable("")).toBe(false);
  });
});
