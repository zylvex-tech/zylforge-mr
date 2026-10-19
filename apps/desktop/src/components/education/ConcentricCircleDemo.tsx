// Procedural demonstration (Slice 4, Category-2 media per the overhaul spec):
// a deterministic SVG animation of the sketch plane, a centre point, and two
// concentric circles being drawn. This is a GUIDED ANIMATION, clearly not live
// CAD geometry — it never counts as the student's work.

import { useEffect, useState } from "react";
import { prefersReducedMotion } from "../../domain/learn/useNarration";

type Phase = "plane" | "centre" | "first" | "second" | "label";

const PHASE_ORDER: Phase[] = ["plane", "centre", "first", "second", "label"];

export function ConcentricCircleDemo() {
  const [phase, setPhase] = useState<Phase>("plane");
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) {
      // Reduced motion: show the FINAL frame immediately, no timers.
      setPhase("label");
      return;
    }
    const index = PHASE_ORDER.indexOf(phase);
    const delay = phase === "plane" ? 900 : phase === "label" ? 2600 : 1400;
    const timer = window.setTimeout(() => {
      if (index < PHASE_ORDER.length - 1) setPhase(PHASE_ORDER[index + 1]);
      else {
        // Replayable loop with a pause on the final frame.
        setCycle((c) => c + 1);
        setPhase("plane");
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [phase, cycle]);

  const showCentre = phase !== "plane";
  const firstRadius = phase === "first" || phase === "second" || phase === "label" ? 40 : 0;
  const secondRadius = phase === "second" || phase === "label" ? 64 : 0;
  const showLabel = phase === "label";

  return (
    <figure
      className="lesson-demo"
      role="img"
      aria-label="Deterministic demonstration: a sketch plane, a centre point, and two concentric circles drawn around it."
    >
      <svg viewBox="0 0 320 220" width="100%" height="220" aria-hidden="true">
        {/* Sketch plane grid */}
        <rect x="30" y="10" width="260" height="200" rx="6" fill="#0b1420" stroke="#1c2c3e" />
        {Array.from({ length: 9 }, (_, i) => (
          <line key={`v${i}`} x1={50 + i * 26} y1="10" x2={50 + i * 26} y2="210" stroke="#132233" strokeWidth="1" />
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <line key={`h${i}`} x1="30" y1={30 + i * 24} x2="290" y2={30 + i * 24} stroke="#132233" strokeWidth="1" />
        ))}
        {/* Origin axes */}
        <line x1="160" y1="10" x2="160" y2="210" stroke="#24425c" strokeWidth="1" />
        <line x1="30" y1="110" x2="290" y2="110" stroke="#24425c" strokeWidth="1" />
        {/* Centre point */}
        {showCentre && (
          <>
            <circle cx="160" cy="110" r="3.5" fill="#00d4c8" />
            <text x="172" y="106" fontSize="11" fill="#9fc6d8">centre</text>
          </>
        )}
        {/* First circle */}
        {firstRadius > 0 && (
          <circle
            cx="160"
            cy="110"
            r={firstRadius}
            fill="none"
            stroke="#37b6d8"
            strokeWidth="2.5"
          />
        )}
        {/* Second circle */}
        {secondRadius > 0 && (
          <circle
            cx="160"
            cy="110"
            r={secondRadius}
            fill="none"
            stroke="#37b6d8"
            strokeWidth="2.5"
            strokeDasharray={showLabel ? undefined : "6 5"}
          />
        )}
        {/* Shared-centre label */}
        {showLabel && (
          <text x="160" y="196" textAnchor="middle" fontSize="12" fill="#00d4c8">
            same centre — concentric
          </text>
        )}
      </svg>
      <figcaption className="lesson-demo-caption">
        Demonstration animation (guided, not live CAD geometry) — replay {cycle + 1}
      </figcaption>
    </figure>
  );
}
