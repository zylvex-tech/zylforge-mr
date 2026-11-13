// Voice input for the AI engineer.
//
// Two capture paths, selected by the caller:
//   1. PROVIDER STT (desktop default): `MediaRecorder` captures audio via
//      getUserMedia (functional in WebView2 — proven at runtime) and the bytes
//      are transcribed by the configured OpenAI-compatible provider's Whisper
//      endpoint (`ai_transcribe_audio`). This is the real path.
//   2. WEB SPEECH API (browser preview): `SpeechRecognition` transcribes
//      on-device. The constructor exists in WebView2 but its recognition
//      service is NOT functional there (start() succeeds, onresult never
//      fires — proven by runtime diagnostics), so this path is only selected
//      for non-Tauri runtimes where the browser genuinely supports it.
//
// Design rules:
//   * Honest degradation — when neither a provider STT capability nor a
//     functional recognizer is available, `createRecognizer` returns null and
//     the caller renders a truthful disabled state.
//   * Errors are surfaced through `onError` with a human message, never thrown
//     silently.
//   * Recording auto-stops after a maximum duration so a live mic never runs
//     forever; the caller stops it earlier by calling `stop()`.

import { errorMessage, isTauriRuntime } from "./runtime";

export type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionResultLike) => void) | null;
  onerror: ((event: { error?: string; message?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

export type SpeechRecognitionResultLike = {
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
};

export type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

/** The runtime SpeechRecognition constructor, or null when unavailable. */
export function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionAvailable(): boolean {
  return getRecognitionCtor() !== null;
}

/** True when the MediaRecorder API (getUserMedia + MediaRecorder) is present. */
export function isMediaRecorderAvailable(): boolean {
  if (typeof window === "undefined") return false;
  const nav = navigator as { mediaDevices?: { getUserMedia?: unknown } };
  return typeof nav.mediaDevices?.getUserMedia === "function" && typeof MediaRecorder === "function";
}

/**
 * The provider that will transcribe recordings. `config` carries the provider
 * id/profile/endpoint/model exactly as stored in the provider config store —
 * there is no parallel config path. `transcribe` uploads the audio blob and
 * returns the transcript text (the guarded `ai_transcribe_audio` invoke).
 */
export type ProviderSttConfig = {
  provider: string;
  profile: string;
  endpoint: string;
  model: string;
  transcribe: (audio: Blob, mimeType: string) => Promise<string>;
};

export type RecognizerCallbacks = {
  /** Live interim text (Web Speech path only); provider STT has no interim. */
  onInterim: (text: string) => void;
  /** The final transcript — this is what "becomes the message". */
  onFinal: (text: string) => void;
  /** Human-readable failure; the recognizer stops itself afterwards. */
  onError: (message: string) => void;
  /**
   * Fired exactly once when capture genuinely began (the mic is live). The
   * caller must only assert LISTENING here — never on `start()` being called,
   * which precedes permission/start-up and would be a fake state.
   */
  onStart?: () => void;
  /** Fired exactly once when recognition ends (user stop, max duration, error). */
  onEnd?: () => void;
  /**
   * Live mic input level, 0..1 RMS (provider STT path only — the Web Speech
   * API exposes no analyser). Fires only while capture is genuinely live;
   * purely cosmetic metering, so failures to build the meter are silent.
   */
  onLevel?: (level: number) => void;
};

export type RecognizerOptions = {
  /** Web Speech API constructor (browser preview only). */
  Ctor?: SpeechRecognitionCtor;
  lang?: string;
  /** Web Speech API silence timer in ms (default 2000). */
  silenceMs?: number;
  /** Max recording duration in ms before auto-stop (default 20s, provider STT only). */
  maxDurationMs?: number;
  /** Optional diagnostic sink for lifecycle tracing (event name + detail). */
  onDiagnostic?: (event: string, detail?: string) => void;
  /** Provider STT config; when present, the MediaRecorder path is used. */
  providerStt?: ProviderSttConfig;
};

export type RecognizerHandle = {
  start(): void;
  stop(): void;
  abort(): void;
  isRunning(): boolean;
};

export const DEFAULT_MAX_DURATION_MS = 20_000;

/**
 * Create a recognizer, or return null when no capture path is available in
 * this runtime. When `options.providerStt` is set, the provider STT path is
 * used; otherwise the Web Speech API path is used when the constructor exists
 * (browser preview). Callers must treat null as "voice capture is not
 * available in this runtime".
 */
export function createRecognizer(
  callbacks: RecognizerCallbacks,
  options: RecognizerOptions = {},
): RecognizerHandle | null {
  if (options.providerStt) {
    return createProviderSttRecognizer(callbacks, options);
  }
  const Ctor = options.Ctor ?? getRecognitionCtor();
  if (!Ctor) return null;
  return createWebSpeechRecognizer(callbacks, options, Ctor);
}

// ---------------------------------------------------------------------------
// Provider STT path (desktop): getUserMedia + MediaRecorder → ai_transcribe_audio
// ---------------------------------------------------------------------------

function createProviderSttRecognizer(
  callbacks: RecognizerCallbacks,
  options: RecognizerOptions,
): RecognizerHandle | null {
  const stt = options.providerStt!;
  const diag = options.onDiagnostic;
  const maxDuration = options.maxDurationMs ?? DEFAULT_MAX_DURATION_MS;

  let mediaStream: MediaStream | null = null;
  let recorder: MediaRecorder | null = null;
  let chunks: Blob[] = [];
  let running = false;
  let started = false;
  let ended = false;
  let durationTimer: ReturnType<typeof setTimeout> | null = null;
  let finalTranscript = "";

  const diagLog = (event: string, detail?: string): void => diag?.(event, detail);

  const emitEnd = (): void => {
    if (!ended) {
      ended = true;
      callbacks.onEnd?.();
    }
  };

  const clearTimer = (): void => {
    if (durationTimer !== null) {
      clearTimeout(durationTimer);
      durationTimer = null;
    }
  };

  // ── Level metering (provider STT path) ──────────────────────────────────
  // Cosmetic: feeds `callbacks.onLevel` with the live mic RMS so the UI's
  // waveform follows the real input. Any failure here is swallowed — capture
  // and transcription work fine without metering.
  let audioCtx: AudioContext | null = null;
  let levelRaf: number | null = null;

  const stopLevelMeter = (): void => {
    if (levelRaf !== null) {
      cancelAnimationFrame(levelRaf);
      levelRaf = null;
    }
    if (audioCtx) {
      void audioCtx.close().catch(() => undefined);
      audioCtx = null;
    }
  };

  const startLevelMeter = (stream: MediaStream): void => {
    if (!callbacks.onLevel) return;
    try {
      const Ctor =
        window.AudioContext ??
        (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      audioCtx = new Ctor();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const buf = new Float32Array(analyser.fftSize);
      const tick = (): void => {
        if (!audioCtx || !running) return;
        analyser.getFloatTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i += 1) sum += buf[i] * buf[i];
        const rms = Math.sqrt(sum / buf.length);
        // Perceptual scaling so a quiet room still shows visible motion.
        const level = Math.min(1, Math.max(0, rms * 4));
        callbacks.onLevel?.(level);
        levelRaf = requestAnimationFrame(tick);
      };
      levelRaf = requestAnimationFrame(tick);
    } catch {
      /* metering unavailable — ignore */
    }
  };

  const stopTracks = (): void => {
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop());
      mediaStream = null;
    }
    stopLevelMeter();
  };

  const fail = (message: string): void => {
    diagLog("stt-error", message);
    clearTimer();
    stopTracks();
    recorder = null;
    chunks = [];
    running = false;
    started = false;
    callbacks.onError(message);
    emitEnd();
  };

  const transcribe = (blob: Blob): void => {
    diagLog("stt-transcribe", `bytes=${blob.size} mime=${blob.type || "audio/webm"}`);
    const mime = blob.type && blob.type.startsWith("audio/") ? blob.type : "audio/webm";
    stt
      .transcribe(blob, mime)
      .then((text) => {
        diagLog("stt-final", `"${text.slice(0, 80)}"`);
        finalTranscript = text.trim();
        if (finalTranscript) callbacks.onFinal(finalTranscript);
        clearTimer();
        stopTracks();
        recorder = null;
        chunks = [];
        running = false;
        started = false;
        emitEnd();
      })
      .catch((error: unknown) => fail(errorMessage(error)));
  };

  return {
    start() {
      if (running) return;
      ended = false;
      started = false;
      finalTranscript = "";
      running = true;
      chunks = [];
      diagLog("stt-start", `maxDurationMs=${maxDuration}`);
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          if (!running) {
            // Stopped while permission was pending.
            stream.getTracks().forEach((track) => track.stop());
            return;
          }
          mediaStream = stream;
          startLevelMeter(stream);
          let mimeType = "audio/webm";
          if (typeof MediaRecorder !== "function") {
            fail("This runtime provides no MediaRecorder for audio capture.");
            return;
          }
          if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported("audio/webm")) {
            mimeType = "audio/webm";
          } else if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported("audio/ogg")) {
            mimeType = "audio/ogg";
          }
          diagLog("stt-getusermedia", `mime=${mimeType}`);
          try {
            recorder = new MediaRecorder(stream, { mimeType });
          } catch {
            recorder = new MediaRecorder(stream);
          }
          recorder.ondataavailable = (event) => {
            if (event.data && event.data.size > 0) chunks.push(event.data);
          };
          recorder.onstop = () => {
            const blob = new Blob(chunks, { type: mimeType });
            chunks = [];
            transcribe(blob);
          };
          recorder.onerror = (event) => {
            fail(`Recording failed: ${event.error?.name ?? "MediaRecorder error"}.`);
          };
          recorder.start();
          diagLog("stt-recording", "MediaRecorder started");
          // Only now that the recorder is live do we report LISTENING — never
          // on the button click, which precedes permission/start-up.
          if (!started) {
            started = true;
            callbacks.onStart?.();
          }
          durationTimer = setTimeout(() => {
            diagLog("stt-max-duration", `auto-stopping after ${maxDuration}ms`);
            if (running && recorder && recorder.state !== "inactive") {
              recorder.stop();
            }
          }, maxDuration);
        })
        .catch((error: unknown) => {
          const message = errorMessage(error);
          diagLog("stt-permission", `getUserMedia failed: ${message}`);
          running = false;
          callbacks.onError(
            message.includes("NotAllowedError") || message.includes("Permission")
              ? "Microphone permission denied. Allow microphone access and try again."
              : message.includes("NotFoundError") || message.includes("no device")
                ? "No microphone was detected on this device."
                : `Microphone could not be started: ${message}`,
          );
          emitEnd();
        });
    },
    stop() {
      diagLog("stt-stop", "manual stop");
      clearTimer();
      started = false;
      if (recorder && recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          /* already stopped */
        }
      } else if (running) {
        // Permission was pending or recording never started.
        running = false;
        stopTracks();
        emitEnd();
      }
    },
    abort() {
      diagLog("stt-abort", "abort");
      clearTimer();
      stopTracks();
      started = false;
      // Detach onstop so abort never triggers a transcription upload.
      if (recorder) {
        recorder.onstop = null;
        if (recorder.state !== "inactive") {
          try {
            recorder.stop();
          } catch {
            /* no-op */
          }
        }
      }
      recorder = null;
      chunks = [];
      running = false;
    },
    isRunning() {
      return running;
    },
  };
}

// ---------------------------------------------------------------------------
// Web Speech API path (browser preview only — not functional in WebView2)
// ---------------------------------------------------------------------------

function createWebSpeechRecognizer(
  callbacks: RecognizerCallbacks,
  options: RecognizerOptions,
  Ctor: SpeechRecognitionCtor,
): RecognizerHandle {
  const diag = options.onDiagnostic;
  const silenceMs = options.silenceMs ?? 2000;
  const recognizer = new Ctor();
  recognizer.lang = options.lang ?? "en-US";
  recognizer.continuous = true;
  recognizer.interimResults = true;

  let running = false;
  let started = false;
  let ended = false;
  let silenceTimer: ReturnType<typeof setTimeout> | null = null;
  let finalTranscript = "";

  const emitEnd = (): void => {
    if (!ended) {
      ended = true;
      callbacks.onEnd?.();
    }
  };

  const clearTimer = (): void => {
    if (silenceTimer !== null) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
  };

  const armSilenceTimer = (): void => {
    clearTimer();
    silenceTimer = setTimeout(() => {
      if (running) {
        diag?.("silence-timer", `stopping after ${silenceMs}ms of no result`);
        recognizer.stop();
      }
    }, silenceMs);
  };

  recognizer.onstart = () => {
    diag?.("onstart", "recognizer reported start");
    // LISTENING is only asserted after the recognizer actually starts — never
    // on the button click, which may precede a permission prompt.
    if (!started) {
      started = true;
      callbacks.onStart?.();
    }
  };

  recognizer.onresult = (event) => {
    const chunks = event.results;
    diag?.("onresult", `results=${chunks.length} isFinal0=${chunks[0]?.isFinal ?? "n/a"}`);
    const finals: string[] = [];
    const interims: string[] = [];
    for (let idx = 0; idx < chunks.length; idx += 1) {
      const chunk = chunks[idx];
      const transcript = chunk[0]?.transcript ?? "";
      if (chunk.isFinal) finals.push(transcript);
      else interims.push(transcript);
    }
    if (finals.length > 0) {
      finalTranscript = (finalTranscript + " " + finals.join(" ")).trim();
      diag?.("onresult-final", `"${finalTranscript.slice(0, 80)}"`);
      callbacks.onFinal(finalTranscript);
    }
    const interim = interims.join(" ").trim();
    callbacks.onInterim(interim ? `${finalTranscript} ${interim}`.trim() : finalTranscript);
    armSilenceTimer();
  };

  recognizer.onerror = (event) => {
    clearTimer();
    running = false;
    started = false;
    const detail = event.error ?? "";
    diag?.("onerror", `code=${detail} message=${event.message ?? ""}`);
    callbacks.onError(detail ? `Voice capture error: ${detail}.` : "Voice capture failed.");
    try {
      recognizer.abort();
    } catch {
      /* recognizer already stopped */
    }
    emitEnd();
  };

  recognizer.onend = () => {
    clearTimer();
    running = false;
    started = false;
    diag?.("onend", `finalTranscript="${finalTranscript.slice(0, 80)}"`);
    emitEnd();
  };

  return {
    start() {
      if (running) return;
      ended = false;
      started = false;
      finalTranscript = "";
      running = true;
      diag?.("start", `ctor=${Ctor.name}`);
      armSilenceTimer();
      try {
        recognizer.start();
        diag?.("start-called", "recognizer.start() returned without throwing");
      } catch (error) {
        clearTimer();
        running = false;
        const msg = `Voice capture could not start: ${error instanceof Error ? error.message : String(error)}`;
        diag?.("start-threw", msg);
        callbacks.onError(msg);
        emitEnd();
      }
    },
    stop() {
      diag?.("stop", "manual stop");
      clearTimer();
      try {
        recognizer.stop();
      } catch {
        /* already stopped */
      }
    },
    abort() {
      clearTimer();
      try {
        recognizer.abort();
      } catch {
        /* no-op */
      }
    },
    isRunning() {
      return running;
    },
  };
}

/** Human-readable availability summary for the voice control. */
export function voiceAvailability(
  options: { providerStt?: boolean; mediaRecorder?: boolean; webSpeech?: boolean },
): { available: boolean; reason: string } {
  if (options.providerStt && options.mediaRecorder) {
    return {
      available: true,
      reason: "Speak; the configured provider transcribes the recording into the prompt.",
    };
  }
  if (options.webSpeech && !isTauriRuntime()) {
    return {
      available: true,
      reason: "Speak; the on-device Web Speech recognizer transcribes it into the prompt.",
    };
  }
  if (options.providerStt && !options.mediaRecorder) {
    return {
      available: false,
      reason: "This runtime provides no MediaRecorder API for audio capture.",
    };
  }
  return {
    available: false,
    reason: "Configure a ready OpenAI-compatible provider to enable voice transcription.",
  };
}

/**
 * True when a transcription failure means the provider has no audio
 * transcription endpoint AT ALL (HTTP 404 on `/audio/transcriptions` — the
 * endpoint path does not exist), as opposed to an auth, rate-limit, or
 * transient failure. Callers use this to downgrade a scary red error into an
 * honest, calm availability verdict and stop re-attempting a known-missing
 * endpoint.
 */
export function isTranscriptionUnavailable(message: string | null | undefined): boolean {
  return (message ?? "").startsWith("AI_TRANSCRIPTION_UNAVAILABLE");
}
