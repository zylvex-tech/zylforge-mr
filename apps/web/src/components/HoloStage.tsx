import { useEffect, useMemo, useRef } from "react";
import styles from "./HoloStage.module.css";

const CX = 300;
const CY = 300;

function gearPath(teeth: number, rTip: number, rRoot: number): string {
  const step = (Math.PI * 2) / teeth;
  const at = (r: number, a: number) =>
    `${(CX + r * Math.cos(a)).toFixed(2)} ${(CY + r * Math.sin(a)).toFixed(2)}`;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const b = i * step;
    pts.push(at(rRoot, b + step * 0.02));
    pts.push(at(rTip, b + step * 0.17));
    pts.push(at(rTip, b + step * 0.33));
    pts.push(at(rRoot, b + step * 0.48));
  }
  return `M${pts.join(" L")} Z`;
}

function boltCircle(count: number, radius: number, r = 7) {
  const step = (Math.PI * 2) / count;
  return Array.from({ length: count }, (_, i) => {
    const a = i * step - Math.PI / 2;
    return { cx: CX + radius * Math.cos(a), cy: CY + radius * Math.sin(a), r };
  });
}

/**
 * Hero holographic gear assembly — decorative SVG with pointer parallax.
 * Subtle animation, disabled under prefers-reduced-motion.
 */
export default function HoloStage() {
  const parallaxRef = useRef<SVGGElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const mainGear = useMemo(() => gearPath(28, 250, 212), []);
  const innerGear = useMemo(() => gearPath(18, 150, 120), []);
  const bolts = useMemo(() => boltCircle(6, 82), []);
  const ticks = useMemo(
    () =>
      Array.from({ length: 72 }, (_, i) => {
        const a = (i / 72) * Math.PI * 2;
        const r1 = 268;
        const r2 = i % 6 === 0 ? 284 : 276;
        return {
          x1: CX + r1 * Math.cos(a),
          y1: CY + r1 * Math.sin(a),
          x2: CX + r2 * Math.cos(a),
          y2: CY + r2 * Math.sin(a),
          strong: i % 6 === 0,
        };
      }),
    [],
  );

  useEffect(() => {
    const wrap = wrapRef.current;
    const layer = parallaxRef.current;
    if (!wrap || !layer) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    const onMove = (e: PointerEvent) => {
      const rect = wrap.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) / rect.width;
      const dy = (e.clientY - (rect.top + rect.height / 2)) / rect.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        layer.style.transform = `translate(${(dx * 16).toFixed(2)}px, ${(
          dy * 16
        ).toFixed(2)}px) rotate(${(dx * 2).toFixed(2)}deg)`;
      });
    };
    const reset = () => {
      cancelAnimationFrame(raf);
      layer.style.transform = "";
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", reset);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", reset);
    };
  }, []);

  return (
    <div className={styles.stage} ref={wrapRef}>
      <div className={styles.glowFloor} aria-hidden="true" />
      <div className={styles.grid} aria-hidden="true" />

      <svg className={styles.svg} viewBox="0 0 600 600" aria-hidden="true">
        <defs>
          <linearGradient id="zf-gear" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#00d4c8" />
            <stop offset="55%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
          <radialGradient id="zf-core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#5eead4" />
            <stop offset="60%" stopColor="#00d4c8" />
            <stop offset="100%" stopColor="#0f766e" />
          </radialGradient>
          <filter id="zf-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g ref={parallaxRef} className={styles.parallax}>
          <g className={styles.ring} opacity="0.5">
            <circle
              cx={CX}
              cy={CY}
              r="288"
              fill="none"
              stroke="#3f3f46"
              strokeWidth="1"
            />
            <circle
              cx={CX}
              cy={CY}
              r="296"
              fill="none"
              stroke="rgba(0,212,200,0.35)"
              strokeWidth="1"
              strokeDasharray="2 10"
            />
          </g>

          <g>
            {ticks.map((t, i) => (
              <line
                key={i}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={
                  t.strong ? "rgba(0,212,200,0.7)" : "rgba(113,113,122,0.5)"
                }
                strokeWidth={t.strong ? 1.4 : 1}
              />
            ))}
          </g>

          <g className={styles.spin} filter="url(#zf-glow)">
            <path
              d={mainGear}
              fill="rgba(0,212,200,0.04)"
              stroke="url(#zf-gear)"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <circle
              cx={CX}
              cy={CY}
              r="176"
              fill="none"
              stroke="rgba(0,212,200,0.35)"
              strokeWidth="1.4"
            />
            {bolts.map((b, i) => (
              <circle
                key={i}
                cx={b.cx}
                cy={b.cy}
                r={b.r}
                fill="rgba(9,9,11,0.6)"
                stroke="url(#zf-gear)"
                strokeWidth="1.8"
              />
            ))}
          </g>

          <g className={styles.spinRev} filter="url(#zf-glow)">
            <path
              d={innerGear}
              fill="rgba(0,212,200,0.05)"
              stroke="url(#zf-gear)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </g>

          <g className={styles.hub}>
            <circle
              cx={CX}
              cy={CY}
              r="46"
              fill="rgba(9,9,11,0.85)"
              stroke="url(#zf-gear)"
              strokeWidth="2"
            />
            <circle cx={CX} cy={CY} r="16" fill="url(#zf-core)" />
            <path
              d="M282 288h36v6l-22 12h22v6h-36v-6l22-12h-22z"
              fill="#09090b"
              opacity="0.9"
            />
          </g>

          <circle
            className={styles.scan}
            cx={CX}
            cy={CY}
            r="232"
            fill="none"
            stroke="url(#zf-gear)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      </svg>

      <div className={styles.callouts} aria-hidden="true">
        <span className={`${styles.callout} ${styles.cA}`}>
          <span className="chip">
            <span className="dot" /> Ø 42.00 mm
          </span>
        </span>
        <span className={`${styles.callout} ${styles.cB}`}>
          <span className="chip">SF 2.5 · von Mises</span>
        </span>
        <span className={`${styles.callout} ${styles.cC}`}>
          <span className="chip">sha256:9f3a…c1</span>
        </span>
      </div>
    </div>
  );
}
