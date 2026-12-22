/**
 * Reduced-motion preference.
 *
 * Three states, persisted locally:
 *   - "system" (default) — follow `prefers-reduced-motion`
 *   - "reduce"           — visitor has explicitly asked for less motion
 *   - "allow"            — visitor has explicitly asked for motion
 *
 * The effective value also folds in Save-Data and a slow connection, because
 * both indicate a visitor who does not want several megabytes of decorative
 * video. Those two are conditions rather than preferences, so they are not
 * persisted and are re-evaluated on every load.
 */
import { useCallback, useEffect, useState } from "react";

export type MotionPreference = "system" | "reduce" | "allow";

export const MOTION_STORAGE_KEY = "zf-reduce-motion";

export interface MotionState {
  /** The stored preference. */
  preference: MotionPreference;
  /** Whether decorative motion should actually run. */
  motionEnabled: boolean;
  /** Whether video sources should be attached at all. */
  videoAllowed: boolean;
  /** Human-readable reason motion is suppressed, when it is. */
  reason: string | null;
}

function readStored(): MotionPreference {
  try {
    const v = localStorage.getItem(MOTION_STORAGE_KEY);
    if (v === "reduce" || v === "allow" || v === "system") return v;
  } catch {
    /* Storage unavailable; fall back to the system preference. */
  }
  return "system";
}

function systemPrefersReduced(): boolean {
  if (typeof matchMedia !== "function") return false;
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function saveDataEnabled(): boolean {
  const c = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;
  if (!c) return false;
  if (c.saveData) return true;
  return c.effectiveType === "slow-2g" || c.effectiveType === "2g";
}

export function useMotionPreference(): MotionState & {
  setPreference: (p: MotionPreference) => void;
  /** True when the visitor has asked for motion but the device cannot take it. */
  constrained: boolean;
} {
  const [preference, setPreferenceState] = useState<MotionPreference>("system");
  const [systemReduced, setSystemReduced] = useState(false);
  const [constrained, setConstrained] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setPreferenceState(readStored());
    setSystemReduced(systemPrefersReduced());
    setConstrained(saveDataEnabled());
    setHydrated(true);

    if (typeof matchMedia !== "function") return;
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setSystemReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const setPreference = useCallback((p: MotionPreference) => {
    setPreferenceState(p);
    try {
      localStorage.setItem(MOTION_STORAGE_KEY, p);
    } catch {
      /* The preference still applies for this page view. */
    }
    // Reflect the choice on the document so CSS can respond without a
    // re-render of every consumer.
    const reduced =
      p === "reduce" || (p === "system" && systemPrefersReduced());
    document.documentElement.dataset.reduceMotion = reduced ? "true" : "false";
  }, []);

  // Keep the document attribute in step with the effective value.
  useEffect(() => {
    if (!hydrated) return;
    const reduced =
      preference === "reduce" || (preference === "system" && systemReduced);
    document.documentElement.dataset.reduceMotion = reduced ? "true" : "false";
  }, [hydrated, preference, systemReduced]);

  const prefersReduce =
    preference === "reduce" || (preference === "system" && systemReduced);

  // An explicit "allow" overrides the system preference but never overrides
  // Save-Data: that is a data-cost decision, not a taste decision.
  const motionEnabled = preference === "allow" ? true : !prefersReduce;
  const videoAllowed = motionEnabled && !constrained;

  let reason: string | null = null;
  if (!motionEnabled) {
    reason =
      preference === "reduce"
        ? "Reduced motion is on."
        : "Your device asks for reduced motion.";
  } else if (constrained) {
    reason = "Data Saver or a slow connection is active.";
  }

  return {
    preference,
    motionEnabled,
    videoAllowed,
    reason,
    constrained,
    setPreference,
  };
}

/** Read the effective preference without subscribing, for SSR. */
export function serverMotionState(): MotionState {
  return {
    preference: "system",
    motionEnabled: false,
    videoAllowed: false,
    reason: null,
  };
}
