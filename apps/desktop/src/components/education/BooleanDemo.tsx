// Procedural demonstration (Category-2 media): a deterministic SVG animation
// of a boolean CUT — a base block, an overlapping tool, the tool passing
// through, and the resulting notch. This is a GUIDED ANIMATION, clearly not
// live CAD geometry — it never counts as the student's work.

import { useEffect, useState } from "react";
import { prefersReducedMotion } from "../../domain/learn/useNarration";

type Phase = "base" | "tool" | "entering" | "result" | "label";

const PHASE_ORDER: Phase[] = ["base", "tool", "entering", "result", "label"];

// Base block (isometric-ish): front face + top face + right face.
const BASE = {
  front: { x: 64, y: 96, w: 150, h: 84 },
  depth: 40,
};

export function BooleanDemo() {
  const [phase, setPhase] = useState<Phase>("base");
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setPhase("label");
      return;
    }
    const index = PHASE_ORDER.indexOf(phase);
    const delay = phase === "base" ? 800 : phase === "label" ? 2800 : 1400;
    const timer = window.setTimeout(() => {
      if (index < PHASE_ORDER.length - 1) setPhase(PHASE_ORDER[index + 1]);
      else {
        setCycle((c) => c + 1);
        setPhase("base");
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [phase, cycle]);

  const showTool = phase !== "base";
  const toolY = phase === "tool" ? 30 : phase === "entering" ? 84 : 30;
  const showResult = phase === "result" || phase === "label";
  const showLabel = phase === "label";

  const f = BASE.front;
  const topFace = `${f.x},${f.y} ${f.x + 26},${f.y - 22} ${f.x + f.w + 26},${f.y - 22} ${f.x + f.w},${f.y}`;
  const rightFace = `${f.x + f.w},${f.y} ${f.x + f.w + 26},${f.y - 22} ${f.x + f.w + 26},${f.y - 22 + f.h} ${f.x + f.w},${f.y + f.h}`;

  // The tool: a vertical rectangular cutter above the block.
  const toolX = 128;
  const toolW = 44;
  const toolDepth = 26;

  // The notch left after the cut (same footprint as the tool).
  const notch = `${toolX},${f.y} ${toolX},${f.y + f.h} ${toolX + toolW},${f.y + f.h} ${toolX + toolW},${f.y}`;
  const notchTop = `${toolX},${f.y} ${toolX + toolDepth},${f.y - 22} ${toolX + toolW + toolDepth},${f.y - 22} ${toolX + toolW},${f.y}`;
  const notchBack = `${toolX + toolW},${f.y} ${toolX + toolW + toolDepth},${f.y - 22} ${toolX + toolW + toolDepth},${f.y + 16} ${toolX + toolW},${f.y + 38}`;

  return (
    <figure
      className="lesson-demo"
      role="img"
      aria-label="Deterministic demonstration: an overlapping tool block cuts a notch out of a base block."
    >
      <svg viewBox="0 0 320 220" width="100%" height="220" aria-hidden="true">
        {/* Base block */}
        <polygon points={topFace} fill="#164a63" stroke="#37b6d8" strokeWidth="1.5" />
        <polygon points={rightFace} fill="#0f3145" stroke="#2b8fb0" strokeWidth="1.5" />
        <rect
          x={f.x}
          y={f.y}
          width={f.w}
          height={f.h}
          fill={showResult ? "#123c52" : "#123c52"}
          stroke="#37b6d8"
          strokeWidth="2"
        />

        {/* Result: the notch (drawn over the front face) */}
        {showResult && (
          <>
            <polygon points={notchTop} fill="#0b1420" stroke="#2b8fb0" strokeWidth="1.5" />
            <polygon points={notchBack} fill="#081019" stroke="#2b8fb0" strokeWidth="1" />
            <polygon points={notch} fill="#0b1420" stroke="#37b6d8" strokeWidth="1.5" />
          </>
        )}

        {/* The tool descending */}
        {showTool && (
          <g opacity={showResult ? 0.35 : 1}>
            <rect
              x={toolX}
              y={toolY}
              width={toolW}
              height={phase === "entering" ? f.y + f.h - toolY : 48}
              fill="#00d4c8"
              fillOpacity="0.14"
              stroke="#00d4c8"
              strokeWidth="2"
              strokeDasharray={showResult ? undefined : "6 4"}
            />
            <text x={toolX + toolW + 8} y={toolY + 14} fontSize="10" fill="#00d4c8">
              tool
            </text>
          </g>
        )}

        <text x={f.x + f.w / 2} y={f.y + f.h + 18} textAnchor="middle" fontSize="10" fill="#9fc6d8">
          base
        </text>

        {showLabel && (
          <text x="160" y="24" textAnchor="middle" fontSize="12" fill="#00d4c8">
            boolean cut: base − tool
          </text>
        )}
      </svg>
      <figcaption className="lesson-demo-caption">
        Demonstration animation (guided, not live CAD geometry) — replay {cycle + 1}
      </figcaption>
    </figure>
  );
}
