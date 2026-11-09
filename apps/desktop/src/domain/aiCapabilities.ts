// Typed view over the native `ai_capabilities` command (see the
// `ai_capability_report` helper in src-tauri/src/main.rs). The command reports
// the LIVE provider registry plus honest voice/live availability, and the UI
// gates its mic/live controls on this — never on a hard-coded guess.
//
// Server-side speech-to-text and realtime voice are reported as unavailable in
// this build because it ships no STT/realtime backend. Live microphone input is
// a separate, CLIENT capability: the desktop path records audio and transcribes
// it with the configured provider; the Web Speech API is not functional inside
// WebView2. When neither path is available the control is honestly disabled.

import { voiceAvailability } from "./ai/voice";

export type ProviderCapability = {
  id: string;
  name: string;
  kind: string;
  modelDerived: boolean;
  availability: string;
  ready: boolean;
  model: string | null;
};

export type ModalityStatus = {
  available: boolean;
  status: string;
  reason: string;
  model?: string | null;
  endpoint?: string | null;
};

export type AiCapabilities = {
  textIntent: { available: boolean; providers: ProviderCapability[] };
  speechToText: ModalityStatus;
  realtimeVoice: ModalityStatus;
};

/** Enabled/disabled state + user-facing copy for a modality control. */
export type ControlState = { enabled: boolean; label: string; reason: string };

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object") throw new Error();
  return value as Record<string, unknown>;
}

function parseModality(raw: unknown, fallbackReason: string): ModalityStatus {
  const item = asRecord(raw);
  return {
    available: item.available === true,
    status: typeof item.status === "string" ? item.status : "unknown",
    reason: typeof item.reason === "string" && item.reason ? item.reason : fallbackReason,
    model: typeof item.model === "string" ? item.model : null,
    endpoint: typeof item.endpoint === "string" ? item.endpoint : null,
  };
}

export function parseAiCapabilities(raw: string): AiCapabilities {
  try {
    const root = asRecord(JSON.parse(raw));
    const text = asRecord(root.text_intent);
    const providersRaw = Array.isArray(text.providers) ? text.providers : [];
    const providers: ProviderCapability[] = providersRaw.map((p) => {
      const item = asRecord(p);
      return {
        id: String(item.id ?? ""),
        name: String(item.name ?? item.id ?? "provider"),
        kind: String(item.kind ?? "unknown"),
        modelDerived: item.model_derived === true,
        availability: String(item.availability ?? "unknown"),
        ready: item.ready === true,
        model: typeof item.model === "string" ? item.model : null,
      };
    });
    return {
      textIntent: { available: text.available === true, providers },
      speechToText: parseModality(root.speech_to_text, "Speech-to-text is not available in this build."),
      realtimeVoice: parseModality(root.realtime_voice, "Realtime voice is not available in this build."),
    };
  } catch {
    throw new Error("invalid ai capabilities response");
  }
}

/**
 * Live microphone input availability. The desktop path records audio with the
 * MediaRecorder API and transcribes it with the configured provider (Whisper)
 * — the Web Speech API's recognition service is not functional inside WebView2
 * even though the constructor exists (proven at runtime), so it is NOT treated
 * as a working capability in the desktop app. When neither a provider STT
 * capability nor a genuinely supported browser recognizer exists, the control
 * is honestly disabled — it never pretends to transcribe.
 */
export function voiceControlState(
  caps: AiCapabilities,
  options: { mediaRecorder: boolean; webSpeech: boolean; providerStt: boolean },
): ControlState {
  const { available, reason } = voiceAvailability(options);
  return {
    enabled: available,
    label: "Voice",
    // The server STT IS wired to live capture now (dedicated `stt` provider:
    // record -> ai_transcribe_audio); if the control is still disabled while
    // STT reports available, the blocker is capture-side, not wiring.
    reason: !available && caps.speechToText.available
      ? "Audio capture is unavailable in this environment."
      : reason,
  };
}

/** Live streaming requires a configured realtime voice provider. */
export function liveControlState(caps: AiCapabilities): ControlState {
  if (!caps.realtimeVoice.available) {
    return { enabled: false, label: "Live", reason: caps.realtimeVoice.reason };
  }
  return { enabled: true, label: "Live", reason: "Start a realtime engineering session." };
}

/**
 * The provider that will actually produce replies (D-09): prefer a READY
 * model-backed provider over a ready offline template, regardless of registry
 * order. The registry lists the template first, so a plain `find(ready)`
 * reported "offline template" while a configured model did the real work —
 * misstating the provenance of every reply.
 */
export function findActiveTextProvider(
  providers: ProviderCapability[],
): ProviderCapability | null {
  const ready = providers.filter((p) => p.ready);
  return ready.find((p) => p.modelDerived) ?? ready[0] ?? null;
}

/** One-line, honest summary of the text-intent provider that will be used. */
export function textIntentSummary(caps: AiCapabilities): string {
  const ready = findActiveTextProvider(caps.textIntent.providers);
  if (!ready) return "No AI provider is ready.";
  const kind = ready.modelDerived ? ready.kind : "offline template (not a language model)";
  return `${ready.name} — ${kind}`;
}

// ---------------------------------------------------------------------------
// Command-center status chip
//
// The Engineering Command Center header/footer used to carry a hard-coded
// "AI: template mock" chip. That is now DERIVED from the live registry so it
// tells the truth as configuration changes: an offline template is labelled as
// such (and flagged), a real model provider is named without a warning flag,
// and an empty registry reads "not configured" rather than pretending to work.

/** State the command center is in while resolving the registry. */
export type AiStatusInput =
  | { state: "preview" } // running in a browser, no desktop kernel
  | { state: "checking" } // registry query in flight
  | { state: "error" } // registry query failed
  | { state: "ready"; caps: AiCapabilities };

/** Presentation for a single status chip: text, whether to flag it, tooltip. */
export type AiStatusChip = { label: string; warn: boolean; title: string };

export function aiStatusChip(input: AiStatusInput): AiStatusChip {
  if (input.state === "preview") {
    return {
      label: "AI: preview (no kernel)",
      warn: false,
      title: "Running in a browser preview; the AI kernel is only available in the desktop app.",
    };
  }
  if (input.state === "checking") {
    return { label: "AI: checking…", warn: false, title: "Querying the AI provider registry…" };
  }
  if (input.state === "error") {
    return {
      label: "AI: unavailable",
      warn: true,
      title: "The AI provider registry could not be read.",
    };
  }
  // D-09: prefer the ready model-backed provider over the ready template —
  // registry order must not decide what the chip claims produced replies.
  const providers = input.caps.textIntent.providers;
  const ready = findActiveTextProvider(providers);
  if (!ready) {
    // A model provider is configured but not verified: name it and the state,
    // so "configured" is never misread as "working" or "not configured".
    const configured = providers.find(
      (p) =>
        p.modelDerived &&
        (p.availability === "CONFIGURED_UNVERIFIED" || p.availability === "FAILED"),
    );
    if (configured) {
      const failed = configured.availability === "FAILED";
      return {
        label: `AI: ${configured.name} (${failed ? "failed" : "unverified"})`,
        warn: true,
        title: failed
          ? "The last provider check failed — run a connection test to see why."
          : "Configured but not yet verified — run a connection test.",
      };
    }
    return {
      label: "AI: not configured",
      warn: true,
      title: "No AI provider is ready. Configure a provider to enable intent parsing.",
    };
  }
  if (!ready.modelDerived) {
    return {
      label: "AI: offline template",
      warn: true,
      title: "Intent comes from a deterministic offline template, not a language model.",
    };
  }
  const model = ready.model ? ` · ${ready.model}` : "";
  return {
    label: `AI: ${ready.name}${model}`,
    warn: false,
    title: `Model-derived intent via ${ready.kind} (${ready.availability})${model}.`,
  };
}
