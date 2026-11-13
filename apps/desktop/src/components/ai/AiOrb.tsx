/**
 * AiOrb — the AI Engineer's single state indicator (Master Prompt C, Step 3).
 * Wired to REAL chat and voice state via `mapAiOrbState` — the mapping is a
 * pure exported function so tests can prove the orb never shows a state the
 * session is not actually in.
 */

import { useReducedMotion } from "../../hooks/useReducedMotion";
import "./AiOrb.css";

/** VoicePhase is re-declared structurally to avoid a component→page import cycle. */
export type OrbVoicePhase = "idle" | "requesting" | "listening" | "processing" | "error";

export type AiOrbState = "idle" | "thinking" | "listening" | "processing" | "error";

const STATE_LABEL: Record<AiOrbState, string> = {
  idle: "AI idle",
  thinking: "AI thinking",
  listening: "AI listening to your voice",
  processing: "AI processing your voice",
  error: "AI voice error",
};

/**
 * Voice beats chat while the mic path is active: a live mic is the thing the
 * user is physically doing. Otherwise the orb reflects the chat stream, and
 * an unacknowledged voice error stays visible even after streaming ends.
 */
export function mapAiOrbState(voicePhase: OrbVoicePhase, streaming: boolean): AiOrbState {
  switch (voicePhase) {
    case "error":
      return "error";
    case "listening":
      return "listening";
    case "processing":
      return "processing";
    case "requesting":
      return "listening";
    case "idle":
      break;
  }
  return streaming ? "thinking" : "idle";
}

type Props = {
  voicePhase: OrbVoicePhase;
  streaming: boolean;
};

export default function AiOrb({ voicePhase, streaming }: Props) {
  const reducedMotion = useReducedMotion();
  const state = mapAiOrbState(voicePhase, streaming);
  return (
    <span
      className={`zf-ai-orb zf-ai-orb-${state} ${reducedMotion ? "zf-ai-orb-static" : ""}`}
      role="img"
      aria-label={STATE_LABEL[state]}
      title={STATE_LABEL[state]}
      data-testid="ai-orb"
    >
      <span className="zf-ai-orb-core" aria-hidden="true" />
    </span>
  );
}
