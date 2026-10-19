// Learning Studio narration (Slice 4) — Web Speech `speechSynthesis`, which is
// built into the WebView2/Chromium stack: zero new dependencies, zero network.
//
// Contract per the directive:
// - Play / pause / resume / stop / replay.
// - Narration is an ENHANCEMENT: the instruction text is always visible, and
//   lesson progression never depends on audio completion.
// - Graceful no-op when speech synthesis is unavailable.
// - Speech stops on unmount (the hook owns its utterance lifecycle).

import { useCallback, useEffect, useRef, useState } from "react";

export type NarrationStatus = "unsupported" | "idle" | "speaking" | "paused";

export function useNarration(text: string | undefined, enabled: boolean) {
  const [status, setStatus] = useState<NarrationStatus>("idle");
  const [supported] = useState(
    () => typeof window !== "undefined" && "speechSynthesis" in window,
  );
  const spokenForRef = useRef<string | null>(null);

  const stop = useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
    setStatus("idle");
  }, [supported]);

  const speak = useCallback(() => {
    if (!supported || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.onend = () => setStatus("idle");
    utterance.onerror = () => setStatus("idle");
    window.speechSynthesis.speak(utterance);
    setStatus("speaking");
  }, [supported, text]);

  const pause = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.pause();
    setStatus("paused");
  }, [supported]);

  const resume = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.resume();
    setStatus("speaking");
  }, [supported]);

  // Auto-speak each new step's narration when narration is enabled. If the
  // learner mutes narration, nothing is spoken and the text stands alone.
  useEffect(() => {
    if (!enabled || !supported || !text) {
      spokenForRef.current = null;
      return;
    }
    if (spokenForRef.current === text) return; // same step: don't restart on re-render
    spokenForRef.current = text;
    speak();
  }, [enabled, supported, text, speak]);

  // Stop speech on unmount or text change — speech must never continue
  // unexpectedly after the learner leaves a step.
  useEffect(() => {
    return () => {
      if (supported) window.speechSynthesis.cancel();
    };
  }, [supported, text]);

  return {
    supported,
    status,
    play: speak,
    pause,
    resume,
    stop,
  };
}

/** Respect the OS/browser reduced-motion preference for demonstrations. */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
