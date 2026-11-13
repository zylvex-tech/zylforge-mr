/**
 * ForgeLoader — the workbench's kernel-activity indicator (Master Prompt C,
 * Step 3). Used for the two REAL busy phases of feature planning/building:
 * `planning` (waiting on the LLM plan) and `building` (waiting on the OCCT
 * kernel). It never appears for states that finish instantly, and its label
 * is passed in by the caller so it can never claim a phase that isn't running.
 *
 * Under reduced motion the sweep animation is replaced by a static spinner
 * frame plus the text label, so meaning never depends on animation.
 */

import { useReducedMotion } from "../../hooks/useReducedMotion";
import "./ForgeLoader.css";

export type ForgePhase = "planning" | "building";

const LABEL: Record<ForgePhase, string> = {
  planning: "Planning the feature…",
  building: "Building in the kernel…",
};

type Props = {
  phase: ForgePhase;
};

export default function ForgeLoader({ phase }: Props) {
  const reducedMotion = useReducedMotion();
  return (
    <span
      className={`zf-forge-loader ${reducedMotion ? "zf-forge-loader-static" : ""}`}
      role="status"
      data-testid={`forge-loader-${phase}`}
    >
      <span className="zf-forge-loader-indicator" aria-hidden="true">
        <span className="zf-forge-loader-sweep" />
      </span>
      <span className="zf-forge-loader-text">{LABEL[phase]}</span>
    </span>
  );
}
