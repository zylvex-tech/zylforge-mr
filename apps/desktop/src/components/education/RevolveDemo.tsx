// Procedural demonstration (Category-2 media): a deterministic SVG animation
// of a revolve — an axis line, a closed half-section profile, ghost copies
// sweeping around the axis, and the revolved solid. This is a GUIDED
// ANIMATION, clearly not live CAD geometry — it never counts as the student's
// work.

import { useEffect, useState } from "react";
import { prefersReducedMotion } from "../../domain/learn/useNarration";

type Phase = "axis" | "profile" | "sweep" | "solid" | "label";

const PHASE_ORDER: Phase[] = ["axis", "profile", "sweep", "solid", "label"];

const AXIS_X = 240;
const TOP_Y = 52;
const BOT_Y = 188;

export function RevolveDemo() {
  const [phase, setPhase] = useState<Phase>("axis");
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setPhase("label");
      return;
    }
    const index = PHASE_ORDER.indexOf(phase);
    const delay = phase === "axis" ? 800 : phase === "label" ? 2800 : 1400;
    const timer = window.setTimeout(() => {
      if (index < PHASE_ORDER.length - 1) setPhase(PHASE_ORDER[index + 1]);
      else {
        setCycle((c) => c + 1);
        setPhase("axis");
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [phase, cycle]);

  const showProfile = phase !== "axis";
  const showSweep = phase === "sweep" || phase === "solid" || phase === "label";
  const showSolid = phase === "solid" || phase === "label";
  const showLabel = phase === "label";

  // Closed half-section profile to the LEFT of the axis (a stepped shaft):
  // from the axis at top, out along +X, down two steps, back to the axis.
  const profile = [
    [AXIS_X, TOP_Y],
    [96, TOP_Y],
    [96, 108],
    [150, 108],
    [150, BOT_Y],
    [AXIS_X, BOT_Y],
  ].map((p) => p.join(",")).join(" ");

  // Ghost sweep copies at intermediate angles (skewed profile outlines).
  const ghost = (dx: number, squash: number, opacity: number) => (
    <polygon
      points={profile}
      fill="none"
      stroke="#37b6d8"
      strokeWidth="1.2"
      opacity={opacity}
      transform={`translate(${dx} 0) scale(${squash} 1) translate(${-AXIS_X * (1 - squash) / squash} 0)`}
    />
  );

  // The revolved solid silhouette (shown at the end): outer radius from the
  // widest profile extent at each band.
  const solid = (
    <g>
      {/* Upper band (radius 144 from axis) */}
      <rect x={AXIS_X - 144} y={TOP_Y} width={144} height={56} fill="#123c52" stroke="#37b6d8" strokeWidth="2" />
      {/* Lower band (smaller radius 90) */}
      <rect x={AXIS_X - 90} y={108} width={90} height={BOT_Y - 108} fill="#0f3145" stroke="#37b6d8" strokeWidth="2" />
      {/* Centreline through the solid */}
      <line x1={AXIS_X} y1={TOP_Y - 16} x2={AXIS_X} y2={BOT_Y + 16} stroke="#00d4c8" strokeWidth="1.5" strokeDasharray="7 5" />
    </g>
  );

  return (
    <figure
      className="lesson-demo"
      role="img"
      aria-label="Deterministic demonstration: a closed half-section profile revolves 360 degrees around an axis into a solid of revolution."
    >
      <svg viewBox="0 0 320 220" width="100%" height="220" aria-hidden="true">
        {/* Rotation axis */}
        <line
          x1={AXIS_X}
          y1={TOP_Y - 26}
          x2={AXIS_X}
          y2={BOT_Y + 26}
          stroke="#00d4c8"
          strokeWidth="1.5"
          strokeDasharray="7 5"
        />
        <text x={AXIS_X + 6} y={TOP_Y - 16} fontSize="10" fill="#00d4c8">axis</text>

        {/* Sweep ghosts */}
        {showSweep && !showSolid && (
          <>
            {ghost(-26, 0.9, 0.28)}
            {ghost(-52, 0.78, 0.2)}
            {ghost(-78, 0.64, 0.12)}
          </>
        )}

        {/* The revolved solid */}
        {showSolid && solid}

        {/* The profile (drawn last so it stays crisp) */}
        {showProfile && (
          <>
            <polygon points={profile} fill="#0e2a3a" fillOpacity={showSolid ? 0 : 1} stroke="#37b6d8" strokeWidth="2.5" />
            {!showSolid && (
              <text x="88" y={TOP_Y - 8} fontSize="10" fill="#9fc6d8">
                half-section
              </text>
            )}
          </>
        )}

        {showLabel && (
          <text x="150" y="24" textAnchor="middle" fontSize="12" fill="#00d4c8">
            profile swept 360° — a solid of revolution
          </text>
        )}
      </svg>
      <figcaption className="lesson-demo-caption">
        Demonstration animation (guided, not live CAD geometry) — replay {cycle + 1}
      </figcaption>
    </figure>
  );
}
