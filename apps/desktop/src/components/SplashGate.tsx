// SplashGate — the brand splash shown while the desktop app cold-boots.
//
// The splash is honest: it stays up while the REAL boot signal resolves
// (get_kernel_status — the same call the status bar uses), shows the actual
// kernel status line it received, and fades out. Under reduced motion there
// is no fade: the splash simply leaves. It never blocks longer than its
// maximum timeout — a slow boot degrades to the app, never to a stuck
// splash.
//
// Branding: the outline-only Z watermark (zylforge-watermark.svg, previously
// unused) sits behind the full logo; the parent company line grounds the
// product in its legal entity (Zylvex Technologies Ltd, RC 9864490).

import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { prefersReducedMotion } from "../domain/learn/useNarration";
import watermarkUrl from "../assets/zylforge-watermark.svg";
import logoUrl from "../assets/zylforge-logo-full.svg";
import HeroMedia from "./media/HeroMedia";
import "./SplashGate.css";

const MIN_DISPLAY_MS = 1400;
const MAX_WAIT_MS = 6000;

export function SplashGate({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<"boot" | "fading" | "gone">("boot");
  const [kernelLine, setKernelLine] = useState("Kernel: connecting…");

  useEffect(() => {
    const started = Date.now();
    let settleTimer: number | undefined;

    const finish = () => {
      const elapsed = Date.now() - started;
      const remaining = Math.max(0, MIN_DISPLAY_MS - elapsed);
      settleTimer = window.setTimeout(
        () => setPhase((p) => (p === "boot" ? "fading" : p)),
        remaining,
      );
    };

    const timeout = window.setTimeout(() => {
      setKernelLine("Kernel: connecting (starting worker)…");
      finish();
    }, MAX_WAIT_MS);

    invoke<string>("get_kernel_status")
      .then((status) => {
        setKernelLine(`Kernel: ${status}`);
        finish();
      })
      .catch(() => {
        // The browser build has no kernel IPC; the splash still leaves.
        setKernelLine("Kernel: desktop-only (browser preview)");
        finish();
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      window.clearTimeout(timeout);
      if (settleTimer) window.clearTimeout(settleTimer);
    };
  }, []);

  useEffect(() => {
    if (phase !== "fading") return;
    const fade = prefersReducedMotion() ? 0 : 450;
    const t = window.setTimeout(() => setPhase("gone"), fade);
    return () => window.clearTimeout(t);
  }, [phase]);

  if (phase === "gone") return <>{children}</>;

  // phase is "boot" | "fading" here — the overlay rides on top of the app.
  return (
    <>
      {children}
      <div
        className={`zf-splash${phase === "fading" ? " zf-splash-fading" : ""}`}
        role="status"
        aria-label="ZylForge is starting"
      >
        <HeroMedia
          id="video-splash-intro"
          autoPlay
          loop={false}
          preload="metadata"
          className="zf-splash-video"
        />
        <img src={watermarkUrl} alt="" className="zf-splash-watermark" aria-hidden="true" />
        <img src={logoUrl} alt="ZylForge" className="zf-splash-logo" />
        <p className="zf-splash-tagline">AI-Native Engineering Operating System</p>
        <p className="zf-splash-status mono">{kernelLine}</p>
        <p className="zf-splash-company">by Zylvex Technologies Ltd · RC 9864490</p>
      </div>
    </>
  );
}

export default SplashGate;
