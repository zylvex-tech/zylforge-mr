// Procedural demonstration (Category-2 media): a deterministic SVG animation
// of an extrusion — a closed 2D profile on the sketch plane, an extrusion
// arrow, the side walls rising, and the top cap closing into a prism. This is
// a GUIDED ANIMATION, clearly not live CAD geometry — it never counts as the
// student's work.

import { useEffect, useState } from "react";
import { prefersReducedMotion } from "../../domain/learn/useNarration";

type Phase = "plane" | "profile" | "arrow" | "walls" | "solid" | "label";

const PHASE_ORDER: Phase[] = ["plane", "profile", "arrow", "walls", "solid", "label"];

const PROFILE_TOP_Y = 78;
const DEPTH_PX = 92;

export function ExtrudeDemo() {
  const [phase, setPhase] = useState<Phase>("plane");
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setPhase("label");
      return;
    }
    const index = PHASE_ORDER.indexOf(phase);
    const delay = phase === "plane" ? 800 : phase === "label" ? 2800 : 1300;
    const timer = window.setTimeout(() => {
      if (index < PHASE_ORDER.length - 1) setPhase(PHASE_ORDER[index + 1]);
      else {
        setCycle((c) => c + 1);
        setPhase("plane");
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [phase, cycle]);

  const showProfile = phase !== "plane";
  const showArrow = phase === "arrow" || phase === "walls" || phase === "solid" || phase === "label";
  const showWalls = phase === "walls" || phase === "solid" || phase === "label";
  const showSolid = phase === "solid" || phase === "label";
  const showLabel = phase === "label";

  // The 2D profile: a rounded-rectangle slot shape (like a washer foot or a
  // gasket). Drawn in the isometric-ish projection the demo uses.
  const profile = [
    [96, PROFILE_TOP_Y],
    [224, PROFILE_TOP_Y],
    [224, PROFILE_TOP_Y + 44],
    [96, PROFILE_TOP_Y + 44],
  ];

  const topFace = showSolid
    ? profile.map(([x, y]) => [x - 34, y - DEPTH_PX])
    : null;

  return (
    <figure
      className="lesson-demo"
      role="img"
      aria-label="Deterministic demonstration: a closed 2D profile is extruded upward into a solid prism."
    >
      <svg viewBox="0 0 320 220" width="100%" height="220" aria-hidden="true">
        {/* Sketch plane */}
        <rect x="30" y="150" width="260" height="58" rx="6" fill="#0b1420" stroke="#1c2c3e" />
        {Array.from({ length: 9 }, (_, i) => (
          <line key={`v${i}`} x1={50 + i * 26} y1="150" x2={50 + i * 26} y2="208" stroke="#132233" strokeWidth="1" />
        ))}
        <text x="36" y="166" fontSize="10" fill="#51708a">sketch plane (XY)</text>

        {/* Closed profile on the plane */}
        {showProfile && (
          <polygon
            points={profile.map((p) => p.join(",")).join(" ")}
            fill="#0e2a3a"
            stroke="#37b6d8"
            strokeWidth="2.5"
          />
        )}
        {showProfile && (
          <text x="160" y={PROFILE_TOP_Y + 74} textAnchor="middle" fontSize="10" fill="#9fc6d8">
            closed profile (area A)
          </text>
        )}

        {/* Extrusion arrow */}
        {showArrow && (
          <>
            <line x1="272" y1={182} x2="272" y2={182 - DEPTH_PX} stroke="#00d4c8" strokeWidth="2.5" />
            <polygon
              points={`272,${182 - DEPTH_PX - 10} 266,${182 - DEPTH_PX + 2} 278,${182 - DEPTH_PX + 2}`}
              fill="#00d4c8"
            />
            <text x="282" y="110" fontSize="10" fill="#00d4c8">depth</text>
          </>
        )}

        {/* Side walls rising */}
        {showWalls && (
          <>
            <polygon
              points={`${profile[0][0]},${profile[0][1]} ${profile[0][0] - 34},${profile[0][1] - DEPTH_PX} ${profile[1][0] - 34},${profile[1][1] - DEPTH_PX} ${profile[1][0]},${profile[1][1]}`}
              fill="#123c52"
              stroke="#2b8fb0"
              strokeWidth="1.5"
            />
            <polygon
              points={`${profile[1][0]},${profile[1][1]} ${profile[1][0] - 34},${profile[1][1] - DEPTH_PX} ${profile[2][0] - 34},${profile[2][1] - DEPTH_PX} ${profile[2][0]},${profile[2][1]}`}
              fill="#0f3145"
              stroke="#2b8fb0"
              strokeWidth="1.5"
            />
          </>
        )}

        {/* Top cap closes the solid */}
        {topFace && (
          <polygon
            points={topFace.map((p) => p.join(",")).join(" ")}
            fill="#164a63"
            stroke="#37b6d8"
            strokeWidth="2"
          />
        )}

        {showLabel && (
          <text x="160" y="24" textAnchor="middle" fontSize="12" fill="#00d4c8">
            volume = area × depth
          </text>
        )}
      </svg>
      <figcaption className="lesson-demo-caption">
        Demonstration animation (guided, not live CAD geometry) — replay {cycle + 1}
      </figcaption>
    </figure>
  );
}
