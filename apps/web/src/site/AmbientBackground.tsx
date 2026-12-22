/**
 * Site-level ambient background.
 *
 * Mounted once by `App` and shared by every route, so a theme change or a page
 * change never creates a second decoder. The layer is `position: fixed` and
 * sits behind the page composition; content surfaces above it are translucent
 * engineering panels rather than opaque sheets, which is what makes the motion
 * visible without ever putting it behind dense body text.
 *
 * Continuity across navigation
 * ---------------------------
 * This is a prerendered static site with full-document navigation, so a naive
 * implementation would restart the loop on every page change. Instead a
 * monotonic anchor is written to `sessionStorage` on first load and every
 * subsequent page seeks to `((now - anchor) / 1000) % duration`. The visitor
 * sees one continuous environment rather than a loop that snaps back to frame
 * zero on each click.
 *
 * Decorative only
 * ---------------
 * The layer is `aria-hidden` and `pointer-events: none`. It never carries
 * text, and it never becomes the only source of any information.
 */
import { useEffect, useRef, useState } from "react";
import styles from "./AmbientBackground.module.css";
import { EngineeringField } from "./EngineeringField";
import { AMBIENT_DARK, AMBIENT_LIGHT } from "../content/motion-manifest";
import {
  atmosphereFor,
  ambientAllowedOn,
  ambientFullBleedOn,
  fieldAllowedOn,
} from "../theme/motionPolicy";
import { useThemeId } from "../theme/useTheme";
import { useMotionPreference } from "./motionPreference";

/** Monotonic anchor shared by every page in one browsing session. */
const CLOCK_KEY = "zf-ambient-clock";

function readClockAnchor(): number {
  const now = Date.now();
  try {
    const stored = sessionStorage.getItem(CLOCK_KEY);
    if (stored) {
      const value = Number(stored);
      if (Number.isFinite(value) && value <= now) return value;
    }
    sessionStorage.setItem(CLOCK_KEY, String(now));
  } catch {
    /* Private mode or storage disabled; the loop simply starts at zero. */
  }
  return now;
}

function attachSources(video: HTMLVideoElement, webm: string, mp4: string) {
  video.replaceChildren();
  const webmSource = document.createElement("source");
  webmSource.src = webm;
  webmSource.type = "video/webm";
  const mp4Source = document.createElement("source");
  mp4Source.src = mp4;
  mp4Source.type = "video/mp4";
  video.append(webmSource, mp4Source);
  video.load();
}

function detachSources(video: HTMLVideoElement) {
  video.pause();
  video.replaceChildren();
  video.removeAttribute("src");
  video.load();
}

export function AmbientBackground({ path }: { path: string }) {
  const theme = useThemeId();
  const atmosphere = atmosphereFor(theme);
  const { videoAllowed } = useMotionPreference();

  const videoRef = useRef<HTMLVideoElement>(null);
  const [attached, setAttached] = useState(false);
  const anchorRef = useRef<number>(0);
  const atmosphereRef = useRef(atmosphere);

  const entry = atmosphere === "light" ? AMBIENT_LIGHT : AMBIENT_DARK;

  // Ambient motion is permitted only on the overview surfaces. Reading, legal,
  // trust, form-entry, accessibility and release-evidence surfaces keep the
  // static poster treatment and never download video bytes.
  const allowed = ambientAllowedOn(path);
  const fullBleed = ambientFullBleedOn(path);
  const fieldAllowed = fieldAllowedOn(path);

  // Attach the source only once the visitor is eligible and the browser is
  // idle, so the video never competes with first paint.
  useEffect(() => {
    if (!videoAllowed || !allowed) return;
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    const start = () => {
      if (cancelled || !videoRef.current) return;
      anchorRef.current = readClockAnchor();
      attachSources(videoRef.current, entry.webm, entry.mp4);
      setAttached(true);
    };

    const w = window as Window & {
      requestIdleCallback?: (
        cb: () => void,
        opts?: { timeout: number },
      ) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (typeof w.requestIdleCallback === "function") {
      idleId = w.requestIdleCallback(start, { timeout: 2500 });
    } else {
      timer = setTimeout(start, 900);
    }

    return () => {
      cancelled = true;
      if (idleId !== undefined && typeof w.cancelIdleCallback === "function") {
        w.cancelIdleCallback(idleId);
      }
      if (timer) clearTimeout(timer);
    };
  }, [videoAllowed, allowed, entry.webm, entry.mp4]);

  // Swap the decoder when the theme crosses the dark/light boundary. The old
  // source is detached first so there is never more than one active decoder
  // and never a duplicate download.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const previous = atmosphereRef.current;
    atmosphereRef.current = atmosphere;
    if (previous === atmosphere) return;
    if (!attached) return;
    detachSources(video);
    anchorRef.current = readClockAnchor();
    attachSources(video, entry.webm, entry.mp4);
  }, [atmosphere, attached, entry.webm, entry.mp4]);

  // Seek to the position the loop "would" be at, then start. This is what
  // makes the environment look continuous across page loads.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !attached) return;

    const onReady = () => {
      const duration = video.duration;
      if (!Number.isFinite(duration) || duration <= 0) return;
      const elapsed = (Date.now() - anchorRef.current) / 1000;
      try {
        video.currentTime = elapsed % duration;
      } catch {
        /* Seeking before metadata is ready; playback still proceeds. */
      }
      const played = video.play();
      if (played && typeof played.catch === "function") {
        // Autoplay refused. The poster stays visible, which is the designed
        // fallback, so nothing is logged as an error to the visitor.
        played.catch(() => setAttached(false));
      }
    };

    if (video.readyState >= 1) onReady();
    else video.addEventListener("loadedmetadata", onReady, { once: true });
    return () => video.removeEventListener("loadedmetadata", onReady);
  }, [attached]);

  // Pause when the document is hidden and resume when it returns.
  useEffect(() => {
    if (!attached) return;
    const onVisibility = () => {
      const video = videoRef.current;
      if (!video) return;
      if (document.hidden) video.pause();
      else {
        const played = video.play();
        if (played && typeof played.catch === "function")
          played.catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [attached]);

  // A live change to the reduced-motion preference, or a move onto a surface
  // where ambient motion is not permitted, detaches the source.
  useEffect(() => {
    if (videoAllowed && allowed) return;
    const video = videoRef.current;
    if (video && attached) {
      detachSources(video);
      setAttached(false);
    }
  }, [videoAllowed, allowed, attached]);

  return (
    <div
      className={styles.ambient}
      data-ambient
      data-fullbleed={fullBleed ? "true" : "false"}
      aria-hidden="true"
    >
      {/* Both posters ship in the markup and CSS picks one from data-theme,
          so the correct atmosphere paints on the first frame with no flash
          and no hydration mismatch. The poster covers the viewport and is the
          largest contentful paint candidate, so it is fetched eagerly. */}
      <img
        className={styles.poster}
        data-atmosphere="dark"
        src={AMBIENT_DARK.poster}
        alt=""
        width={AMBIENT_DARK.width}
        height={AMBIENT_DARK.height}
        decoding="async"
        {...({ fetchpriority: "high" } as Record<string, string>)}
      />
      <img
        className={styles.poster}
        data-atmosphere="light"
        src={AMBIENT_LIGHT.poster}
        alt=""
        width={AMBIENT_LIGHT.width}
        height={AMBIENT_LIGHT.height}
        decoding="async"
        {...({ fetchpriority: "high" } as Record<string, string>)}
      />
      <video
        ref={videoRef}
        className={styles.video}
        data-attached={attached ? "true" : "false"}
        poster={entry.poster}
        muted
        loop
        playsInline
        autoPlay
        preload="none"
        tabIndex={-1}
        disablePictureInPicture
      />
      <div className={styles.scrim} />
      {/* The drawn field sits above the poster and video and below the scrim,
          so the scrim still guarantees the surface text sits on. It replaces
          the role the static CSS grid used to play and adds the accent streams
          and amber pulses; the CSS grid is kept beneath it because it is
          painted on the first frame with no script at all. */}
      <EngineeringField allowed={fieldAllowed} />
      <div className={styles.grid} />
      <div className={styles.glow} />
      <div className={styles.vignette} />
    </div>
  );
}
