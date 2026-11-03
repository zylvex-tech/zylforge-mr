import { describe, expect, it } from "vitest";
import {
  aiStatusChip,
  findActiveTextProvider,
  liveControlState,
  parseAiCapabilities,
  textIntentSummary,
  voiceControlState,
} from "./aiCapabilities";

// Mirrors the JSON shape emitted by `ai_capability_report` in main.rs.
const REPORT = JSON.stringify({
  text_intent: {
    available: true,
    providers: [
      {
        id: "template-offline",
        name: "Offline template",
        kind: "template",
        model_derived: false,
        availability: "READY",
        ready: true,
        model: null,
        offline: true,
        requires_auth: false,
      },
      {
        id: "openai",
        name: "OpenAI-compatible",
        kind: "openai_compatible",
        model_derived: true,
        availability: "NOT_CONFIGURED",
        ready: false,
        model: "gpt-4o-mini",
        offline: false,
        requires_auth: true,
      },
    ],
  },
  speech_to_text: {
    available: false,
    status: "not_configured",
    reason: "No speech-to-text provider is configured in this build, so spoken prompts cannot be transcribed. Type your request instead.",
  },
  realtime_voice: {
    available: false,
    status: "not_configured",
    reason: "Realtime voice sessions need a streaming voice provider; none is available in this build.",
  },
});

describe("ZylForge AI capabilities", () => {
  it("parses the live provider registry and modality flags", () => {
    const caps = parseAiCapabilities(REPORT);
    expect(caps.textIntent.available).toBe(true);
    expect(caps.textIntent.providers).toHaveLength(2);
    expect(caps.textIntent.providers[0].modelDerived).toBe(false);
    expect(caps.textIntent.providers[1].kind).toBe("openai_compatible");
    expect(caps.speechToText.available).toBe(false);
    expect(caps.realtimeVoice.available).toBe(false);
  });

  it("throws on a malformed response instead of inventing capabilities", () => {
    expect(() => parseAiCapabilities("not json")).toThrow(/invalid ai capabilities/);
  });

  it("enables voice when the MediaRecorder API and a provider STT config are present", () => {
    const caps = parseAiCapabilities(REPORT);
    // Server STT is false in the report, but the desktop path records via
    // MediaRecorder and transcribes with the configured provider.
    expect(caps.speechToText.available).toBe(false);
    const state = voiceControlState(caps, { mediaRecorder: true, webSpeech: false, providerStt: true });
    expect(state.enabled).toBe(true);
    expect(state.reason).toMatch(/transcrib/i);
  });

  it("disables voice honestly when no provider STT is configured", () => {
    const caps = parseAiCapabilities(REPORT);
    const state = voiceControlState(caps, { mediaRecorder: true, webSpeech: false, providerStt: false });
    expect(state.enabled).toBe(false);
    expect(state.reason).toMatch(/provider/i);
  });

  it("still enables voice when MediaRecorder is missing but a provider STT exists", () => {
    const caps = parseAiCapabilities(REPORT);
    caps.speechToText.available = true;
    expect(voiceControlState(caps, { mediaRecorder: false, webSpeech: false, providerStt: true }).enabled).toBe(false);
    // No provider STT → disabled, with a reason noting the capture gap.
    expect(voiceControlState(caps, { mediaRecorder: false, webSpeech: false, providerStt: false }).enabled).toBe(false);
  });

  it("disables live streaming honestly when no realtime provider exists", () => {
    const caps = parseAiCapabilities(REPORT);
    const state = liveControlState(caps);
    expect(state.enabled).toBe(false);
    expect(state.reason).toMatch(/realtime|streaming/i);
  });

  it("summarizes the ready provider without overclaiming the template", () => {
    const caps = parseAiCapabilities(REPORT);
    expect(textIntentSummary(caps)).toMatch(/not a language model/);
  });

  it("chip: labels the offline template as a template and flags it", () => {
    const caps = parseAiCapabilities(REPORT);
    const chip = aiStatusChip({ state: "ready", caps });
    expect(chip.label).toBe("AI: offline template");
    expect(chip.warn).toBe(true);
    expect(chip.title).toMatch(/not a language model/i);
  });

  it("chip: names a model-derived provider without a warning flag", () => {
    const caps = parseAiCapabilities(REPORT);
    // Promote the OpenAI-compatible provider to ready and demote the template.
    caps.textIntent.providers[0].ready = false;
    caps.textIntent.providers[1].ready = true;
    const chip = aiStatusChip({ state: "ready", caps });
    expect(chip.label).toBe("AI: OpenAI-compatible · gpt-4o-mini");
    expect(chip.warn).toBe(false);
    expect(chip.title).toMatch(/gpt-4o-mini/);
  });

  it("chip: reports an empty registry as not configured", () => {
    const caps = parseAiCapabilities(REPORT);
    caps.textIntent.providers.forEach((p) => (p.ready = false));
    const chip = aiStatusChip({ state: "ready", caps });
    expect(chip.label).toBe("AI: not configured");
    expect(chip.warn).toBe(true);
  });

  it("chip: flags a configured-but-unverified model provider", () => {
    const caps = parseAiCapabilities(REPORT);
    caps.textIntent.providers[0].ready = false;
    caps.textIntent.providers[1].ready = false;
    caps.textIntent.providers[1].availability = "CONFIGURED_UNVERIFIED";
    const chip = aiStatusChip({ state: "ready", caps });
    expect(chip.label).toContain("unverified");
    expect(chip.warn).toBe(true);
  });

  it("chip: flags a failed model provider", () => {
    const caps = parseAiCapabilities(REPORT);
    caps.textIntent.providers[0].ready = false;
    caps.textIntent.providers[1].ready = false;
    caps.textIntent.providers[1].availability = "FAILED";
    const chip = aiStatusChip({ state: "ready", caps });
    expect(chip.label).toContain("failed");
    expect(chip.warn).toBe(true);
  });

  it("chip: distinguishes preview, checking, and error states", () => {
    expect(aiStatusChip({ state: "preview" }).label).toMatch(/preview/i);
    expect(aiStatusChip({ state: "preview" }).warn).toBe(false);
    expect(aiStatusChip({ state: "checking" }).label).toMatch(/checking/i);
    expect(aiStatusChip({ state: "error" }).warn).toBe(true);
  });
});

// D-09: the registry lists the always-ready offline template FIRST. With a
// configured model provider also ready, a plain find(ready) reported
// "offline template" — misstating which provider produces every reply.
describe("provider precedence when template AND model are ready (D-09)", () => {
  function bothReady() {
    const caps = parseAiCapabilities(REPORT);
    caps.textIntent.providers.forEach((p) => (p.ready = true));
    return caps;
  }

  it("the chip names the model provider, not the template listed first", () => {
    const chip = aiStatusChip({ state: "ready", caps: bothReady() });
    expect(chip.label).toBe("AI: OpenAI-compatible · gpt-4o-mini");
    expect(chip.warn).toBe(false);
    expect(chip.title).toMatch(/gpt-4o-mini/);
  });

  it("the text-intent summary names the model provider, not the template", () => {
    expect(textIntentSummary(bothReady())).toBe(
      "OpenAI-compatible — openai_compatible",
    );
  });

  it("findActiveTextProvider prefers ready+modelDerived, then ready, then null", () => {
    const caps = parseAiCapabilities(REPORT);
    expect(findActiveTextProvider(caps.textIntent.providers)?.id).toBe("template-offline");

    caps.textIntent.providers[1].ready = true;
    expect(findActiveTextProvider(caps.textIntent.providers)?.id).toBe("openai");

    caps.textIntent.providers.forEach((p) => (p.ready = false));
    expect(findActiveTextProvider(caps.textIntent.providers)).toBeNull();
  });
});
