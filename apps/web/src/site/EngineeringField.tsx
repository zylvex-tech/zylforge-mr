/**
 * Engineering field — a code-drawn ambient layer.
 *
 * # What it is
 *
 * A single `<canvas>` that draws the site's blueprint atmosphere rather than
 * fetching it: an orthographic grid, a small number of laminar accent streams
 * drifting along the grid axes, and a sparse set of amber intersection pulses
 * that rise and fade. It sits inside the ambient stack, above the poster and
 * video and below the scrim, so it reads through the composition without ever
 * competing with body text.
 *
 * # Why code rather than another video
 *
 * The poster and video layers are fixed assets: one look, one file size, no
 * adaptation. A drawn field costs no network bytes at all, scales to any
 * viewport without a second encode, and can be switched off without leaving a
 * hole — which is what makes it safe to run on surfaces where a video would be
 * inappropriate.
 *
 * # Decorative only, and provably so
 *
 * The canvas is `aria-hidden`, `pointer-events: none` and carries no text. It
 * never becomes the only source of any information, and removing it changes
 * nothing about what a page says. It also has no interactive affordance, so it
 * cannot swallow a click.
 *
 * # Performance rules, each one deliberate
 *
 * - **DPR is capped at 1.5.** A 3x device pixel ratio on a large display would
 *   quadruple the fill cost for a layer at a third opacity. The cap is applied
 *   to the backing store, not to the CSS size.
 * - **The loop targets 30 frames per second, not 60.** The motion is slow
 *   enough that the difference is invisible and the power saving is not.
 * - **Nothing runs while the document is hidden.** A background tab draws no
 *   frames.
 * - **Reduced motion draws exactly one frame and stops.** The atmosphere is
 *   preserved; only the movement is removed.
 * - **Small viewports draw a coarser grid.** The same visual density on a
 *   phone would be noise rather than texture.
 * - **Every read of the theme is defensive.** If a token cannot be read, the
 *   layer draws nothing rather than throwing inside an animation frame.
 */
import { useEffect, useRef } from "react";
import styles from "./EngineeringField.module.css";
import { useMotionPreference } from "./motionPreference";

/** Cap on the backing-store scale. See the note on performance above. */
const MAX_DPR = 1.5;
/** Target frame interval in milliseconds (about 30 fps). */
const FRAME_MS = 1000 / 30;
/** Grid pitch in CSS pixels, by viewport class. */
const PITCH_WIDE = 84;
const PITCH_NARROW = 56;

type Palette = { grid: string; accent: string; amber: string };

/**
 * Read the palette from the live theme tokens.
 *
 * Colours are taken from the document rather than hard-coded so that the field
 * follows the theme the visitor chose, including the light atmospheres. The
 * fallbacks are the ZylForge identity values, used only if a token is missing.
 */
function readPalette(): Palette | null {
  try {
    const cs = getComputedStyle(document.documentElement);
    const ink = cs.getPropertyValue("--ink").trim() || "#fafafa";
    const action = cs.getPropertyValue("--action").trim() || "#00d4c8";
    return { grid: ink, accent: action, amber: "#ffb800" };
  } catch {
    return null;
  }
}

/** An amber pulse at a grid intersection. */
type Pulse = { x: number; y: number; born: number; life: number };

export function EngineeringField({ allowed }: { allowed: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { motionEnabled } = useMotionPreference();

  // `motionEnabled` is a dependency rather than a ref: toggling the motion
  // preference tears the loop down and either restarts it or leaves a single
  // static frame, which is exactly the behaviour wanted and avoids a second
  // effect that would have to synchronise with the first.
  useEffect(() => {
    if (!allowed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let pitch = PITCH_WIDE;
    let palette = readPalette();
    let raf = 0;
    let last = 0;
    let pulses: Pulse[] = [];
    let started = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (width === 0 || height === 0) return;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pitch = width < 768 ? PITCH_NARROW : PITCH_WIDE;
      // Pulses are positioned in grid space, so a resize invalidates them.
      pulses = [];
    };

    const drawGrid = (t: number) => {
      if (!palette) return;
      // A slow drift keeps the grid from reading as a static table. It is a
      // fraction of a pitch so the lattice never visibly jumps.
      const driftX = motionEnabled ? (t * 0.004) % pitch : 0;
      const driftY = motionEnabled ? (t * 0.0022) % pitch : 0;

      ctx.lineWidth = 1;
      ctx.strokeStyle = palette.grid;
      ctx.globalAlpha = 0.045;
      ctx.beginPath();
      for (let x = -pitch + driftX; x < width + pitch; x += pitch) {
        ctx.moveTo(Math.round(x) + 0.5, 0);
        ctx.lineTo(Math.round(x) + 0.5, height);
      }
      for (let y = -pitch + driftY; y < height + pitch; y += pitch) {
        ctx.moveTo(0, Math.round(y) + 0.5);
        ctx.lineTo(width, Math.round(y) + 0.5);
      }
      ctx.stroke();

      // Every fourth line is heavier, which is what gives the lattice its
      // orthographic blueprint read rather than a uniform mesh.
      ctx.globalAlpha = 0.07;
      ctx.beginPath();
      for (let x = -pitch + driftX; x < width + pitch; x += pitch * 4) {
        ctx.moveTo(Math.round(x) + 0.5, 0);
        ctx.lineTo(Math.round(x) + 0.5, height);
      }
      for (let y = -pitch + driftY; y < height + pitch; y += pitch * 4) {
        ctx.moveTo(0, Math.round(y) + 0.5);
        ctx.lineTo(width, Math.round(y) + 0.5);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    /**
     * Laminar streams: short accent-coloured traces that travel along a grid
     * axis and fade at both ends. Three of them, at different speeds, on a
     * very low alpha. They are the only cyan in the layer.
     */
    const drawStreams = (t: number) => {
      if (!palette) return;
      const streams = [
        { axis: "x" as const, offset: 0.24, speed: 0.021, len: 0.3 },
        { axis: "y" as const, offset: 0.68, speed: 0.014, len: 0.24 },
        { axis: "x" as const, offset: 0.83, speed: 0.009, len: 0.38 },
      ];
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = palette.accent;
      ctx.globalAlpha = 0.14;
      for (const s of streams) {
        const head = ((t * s.speed) % 1.6) - 0.3;
        const tail = Math.max(0, head - s.len);
        const tip = Math.min(1, head);
        if (tip <= tail) continue;
        ctx.beginPath();
        if (s.axis === "x") {
          const y = Math.round(height * s.offset) + 0.5;
          ctx.moveTo(width * tail, y);
          ctx.lineTo(width * tip, y);
        } else {
          const x = Math.round(width * s.offset) + 0.5;
          ctx.moveTo(x, height * tail);
          ctx.lineTo(x, height * tip);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    /**
     * Amber intersection pulses. Sparse by construction: a new pulse appears
     * only every few seconds, so the layer never becomes a particle effect.
     */
    const drawPulses = (t: number) => {
      if (!palette) return;
      const spawn = pulses.length < 3 && Math.random() < 0.012;
      if (spawn) {
        const cols = Math.max(1, Math.floor(width / pitch));
        const rows = Math.max(1, Math.floor(height / pitch));
        pulses.push({
          x: Math.floor(Math.random() * cols) * pitch,
          y: Math.floor(Math.random() * rows) * pitch,
          born: t,
          life: 2600,
        });
      }
      ctx.strokeStyle = palette.amber;
      ctx.fillStyle = palette.amber;
      pulses = pulses.filter((p) => t - p.born < p.life);
      for (const p of pulses) {
        const age = (t - p.born) / p.life;
        // Rise then fall, so the pulse reads as a measurement blip rather
        // than as a blinking indicator.
        const envelope = Math.sin(age * Math.PI);
        const r = 4 + envelope * 10;
        ctx.globalAlpha = envelope * 0.3;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = envelope * 0.45;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const render = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      drawGrid(t);
      if (motionEnabled) {
        drawStreams(t);
        drawPulses(t);
      }
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < FRAME_MS) return;
      last = now;
      render(now - started);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      if (motionEnabled) {
        started = performance.now();
        last = 0;
        raf = requestAnimationFrame(loop);
      } else {
        // Reduced motion: draw the atmosphere once and stop. The grid is the
        // part that carries the identity, so it is the part that is kept.
        render(0);
      }
    };

    const onVisibility = () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else start();
    };

    // Theme changes swap the palette; the grid redraws with the new tokens.
    const observer = new MutationObserver(() => {
      palette = readPalette();
      if (!motionEnabled) render(0);
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-atmosphere"],
    });

    resize();
    start();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [allowed, motionEnabled]);

  if (!allowed) return null;

  return (
    <canvas
      ref={canvasRef}
      className={styles.field}
      data-engineering-field
      aria-hidden="true"
    />
  );
}
