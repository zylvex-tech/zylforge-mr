/**
 * Step 3 AI indicator tests — AiOrb state mapping and VoiceWaveform.
 * The orb's state comes from `mapAiOrbState` (pure); the tests prove the orb
 * never shows a state the session is not actually in, and that reduced
 * motion freezes both indicators without changing their meaning.
 */

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AiOrb, { mapAiOrbState } from "./AiOrb";
import VoiceWaveform from "./VoiceWaveform";

type MotionStub = { matches: boolean; listeners: Set<() => void> };
let motion: MotionStub;

function stubMatchMedia(matches: boolean) {
  motion = { matches, listeners: new Set() };
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? motion.matches : false,
    media: query,
    addEventListener: (_: string, cb: () => void) => motion.listeners.add(cb),
    removeEventListener: (_: string, cb: () => void) => motion.listeners.delete(cb),
  }));
}

beforeEach(() => {
  stubMatchMedia(false);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  delete document.documentElement.dataset.reducedMotion;
});

describe("mapAiOrbState", () => {
  it("voice beats chat while the mic path is active", () => {
    expect(mapAiOrbState("listening", true)).toBe("listening");
    expect(mapAiOrbState("processing", true)).toBe("processing");
    expect(mapAiOrbState("requesting", true)).toBe("listening");
  });

  it("keeps a voice error visible even while a reply streams", () => {
    expect(mapAiOrbState("error", true)).toBe("error");
    expect(mapAiOrbState("error", false)).toBe("error");
  });

  it("reflects the chat stream when voice is idle", () => {
    expect(mapAiOrbState("idle", true)).toBe("thinking");
    expect(mapAiOrbState("idle", false)).toBe("idle");
  });
});

describe("AiOrb rendering", () => {
  it("labels the state for assistive tech and carries it in the DOM class", () => {
    const { rerender, container } = render(<AiOrb voicePhase="idle" streaming={false} />);
    let orb = screen.getByTestId("ai-orb");
    expect(orb.getAttribute("aria-label")).toBe("AI idle");
    expect(orb.className).toContain("zf-ai-orb-idle");
    expect(orb.getAttribute("role")).toBe("img");

    rerender(<AiOrb voicePhase="idle" streaming={true} />);
    orb = screen.getByTestId("ai-orb");
    expect(orb.className).toContain("zf-ai-orb-thinking");
    expect(orb.getAttribute("aria-label")).toBe("AI thinking");

    rerender(<AiOrb voicePhase="error" streaming={false} />);
    orb = screen.getByTestId("ai-orb");
    expect(orb.className).toContain("zf-ai-orb-error");
    void container;
  });

  it("adds the static class under reduced motion (animation never carries meaning)", () => {
    document.documentElement.dataset.reducedMotion = "true";
    render(<AiOrb voicePhase="idle" streaming={true} />);
    expect(screen.getByTestId("ai-orb").className).toContain("zf-ai-orb-static");
  });
});

describe("VoiceWaveform", () => {
  it("stays idle-shaped when no capture is running (level null, active false)", () => {
    render(<VoiceWaveform level={null} active={false} />);
    const wave = screen.getByTestId("voice-wave");
    expect(wave.getAttribute("aria-label")).toBe("Voice idle");
    expect(wave.querySelectorAll(".is-live").length).toBe(0);
  });

  it("follows the real level and clamps out-of-range values", () => {
    const { rerender } = render(<VoiceWaveform level={2} active={true} />);
    expect(screen.getByTestId("voice-wave").getAttribute("aria-label")).toContain("100%");

    rerender(<VoiceWaveform level={-1} active={true} />);
    expect(screen.getByTestId("voice-wave").getAttribute("aria-label")).toContain("0%");

    rerender(<VoiceWaveform level={0.5} active={true} />);
    expect(screen.getByTestId("voice-wave").getAttribute("aria-label")).toContain("50%");
  });

  it("under reduced motion freezes the bars and says so in the label", () => {
    document.documentElement.dataset.reducedMotion = "true";
    render(<VoiceWaveform level={0.8} active={true} />);
    const wave = screen.getByTestId("voice-wave");
    expect(wave.getAttribute("aria-label")).toContain("reduced motion");
    expect(wave.querySelectorAll(".is-live").length).toBe(0);
  });
});
