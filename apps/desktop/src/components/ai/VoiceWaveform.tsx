/**
 * VoiceWaveform — mic amplitude indicator for the AI Engineer (Step 3).
 * Receives the REAL analyser level (0..1 RMS) from the recognizer's
 * `onLevel` callback; renders no invented motion. Under reduced motion the
 * bars freeze at a fixed pattern and the state text carries the meaning.
 */

import { useReducedMotion } from "../../hooks/useReducedMotion";
import "./VoiceWaveform.css";

const BAR_COUNT = 5;

type Props = {
  /** Current input level 0..1 (null = no live capture). */
  level: number | null;
  /** True only when capture genuinely began (recognizer onStart). */
  active: boolean;
};

export default function VoiceWaveform({ level, active }: Props) {
  const reducedMotion = useReducedMotion();
  const clamped = level === null ? 0 : Math.min(1, Math.max(0, level));
  const label = !active
    ? "Voice idle"
    : reducedMotion
      ? "Voice active (reduced motion: level not animated)"
      : `Voice active, input level ${Math.round(clamped * 100)}%`;

  return (
    <span className="zf-voice-wave" role="img" aria-label={label} title={label} data-testid="voice-wave">
      {Array.from({ length: BAR_COUNT }, (_, index) => {
        // Deterministic per-bar sensitivity; heights follow the live level,
        // or a fixed pattern when reduced motion freezes the animation.
        const sensitivity = 0.55 + 0.45 * Math.sin((index / BAR_COUNT) * Math.PI);
        const height = reducedMotion
          ? 30 + (index % 3) * 20
          : active
            ? Math.max(18, Math.min(100, clamped * 100 * sensitivity + 18))
            : 18;
        return (
          <span
            key={index}
            className={`zf-voice-wave-bar ${active && !reducedMotion ? "is-live" : ""}`}
            style={{ height: `${height}%` }}
          />
        );
      })}
    </span>
  );
}
