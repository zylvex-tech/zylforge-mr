/**
 * Inline editorial motion.
 *
 * Rules this component enforces:
 *   - never autoplays; the visitor starts playback
 *   - `preload="none"`, so a visitor who never presses play fetches no video
 *   - only one inline clip plays at a time, coordinated across the page
 *   - a non-loopable clip ends normally and is never forced into a CSS loop
 *   - always carries a poster, a caption and an accessible name
 *   - a clip may only render where its owner intake verdict permits
 *
 * Note on the single-player coordinator below: no route currently renders two
 * inline clips, so the coordination path is implemented but unexercised by the
 * site as it stands. It is kept because it is the correct behaviour the moment
 * a second clip shares a page, and the browser gate asserts that each route
 * renders only the clips its verdicts permit. A counter over the registry
 * (`playingInlineCount`) was removed on 2026-09-28: it was exported with the
 * comment "Used by the verifier" and no verifier ever called it.
 */
import { useEffect, useRef, useState } from "react";
import styles from "./InlineMotion.module.css";
import {
  motionEntry,
  type MotionPlacement,
  type MotionEntry,
} from "../content/motion-manifest";

/* ------------------------------------------------------------------ */
/* Single-player coordinator                                           */
/* ------------------------------------------------------------------ */

const registry = new Set<HTMLVideoElement>();
let listenerAttached = false;

function ensureListener() {
  if (listenerAttached || typeof document === "undefined") return;
  listenerAttached = true;
  document.addEventListener(
    "play",
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLVideoElement)) return;
      // The ambient layer is muted and has no controls; it is not part of the
      // inline coordination set.
      if (!registry.has(target)) return;
      for (const other of registry) {
        if (other !== target && !other.paused) other.pause();
      }
    },
    true,
  );
}

function register(video: HTMLVideoElement) {
  ensureListener();
  registry.add(video);
  return () => {
    registry.delete(video);
  };
}

/* ------------------------------------------------------------------ */
/* Placement gate                                                      */
/* ------------------------------------------------------------------ */

export type InlineSurface = "editorial" | "gallery" | "service";

function placementAllows(
  placement: MotionPlacement,
  surface: InlineSurface,
): boolean {
  if (surface === "gallery") {
    // Gallery may show inline editorial clips and gallery-only clips.
    return (
      placement === "GALLERY_ONLY" ||
      placement === "INLINE_EDITORIAL" ||
      placement === "INLINE_CONCEPT" ||
      placement === "INLINE_EDITORIAL_ILLUSTRATION"
    );
  }
  if (surface === "service") {
    return placement === "INLINE_EDITORIAL" || placement === "INLINE_CONCEPT";
  }
  // Editorial surfaces must never carry a gallery-only clip.
  return placement !== "GALLERY_ONLY" && placement !== "AMBIENT_BACKGROUND";
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export interface InlineMotionProps {
  id: string;
  surface?: InlineSurface;
  /** Optional override; defaults to the registry caption. */
  caption?: string;
  className?: string;
}

export function InlineMotion({
  id,
  surface = "editorial",
  caption,
  className,
}: InlineMotionProps) {
  const entry: MotionEntry | undefined = motionEntry(id);
  const videoRef = useRef<HTMLVideoElement>(null);
  const figureRef = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [attached, setAttached] = useState(false);
  const [failed, setFailed] = useState(false);

  // Attach sources once the slot approaches the viewport. `preload="none"`
  // means this still downloads nothing until the visitor presses play.
  useEffect(() => {
    const node = figureRef.current;
    if (!node || typeof IntersectionObserver !== "function") {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!near || !entry) return;
    const video = videoRef.current;
    if (!video || attached) return;
    const webm = document.createElement("source");
    webm.src = entry.webm;
    webm.type = "video/webm";
    const mp4 = document.createElement("source");
    mp4.src = entry.mp4;
    mp4.type = "video/mp4";
    video.append(webm, mp4);
    video.load();
    setAttached(true);
  }, [near, entry, attached]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    return register(video);
  }, []);

  if (!entry) return null;

  if (!placementAllows(entry.placement, surface)) {
    // The owner verdict does not permit this clip here. Render nothing rather
    // than silently widening the permission.
    return null;
  }

  return (
    <figure
      ref={figureRef}
      className={[styles.figure, className].filter(Boolean).join(" ")}
      data-motion-id={entry.id}
      data-motion-placement={entry.placement}
    >
      <video
        ref={videoRef}
        className={styles.video}
        poster={entry.poster}
        controls
        preload="none"
        playsInline
        width={entry.width}
        height={entry.height}
        aria-label={`${entry.title}. ${entry.description}`}
        onError={() => setFailed(true)}
      />
      {/* No <track> is rendered on purpose. These are wordless editorial
          illustrations, so there is no dialogue to caption; an empty
          `<track kind="captions" />` would advertise a caption control that
          does nothing. The aria-label above and the figcaption below carry the
          full text alternative instead. */}
      <figcaption className={styles.caption}>
        <span className={styles.captionTitle}>{entry.title}</span>
        <span className={styles.captionText}>{caption || entry.caption}</span>
        <span className={styles.captionMeta}>
          {entry.durationSeconds.toFixed(1)}s · {entry.width}×{entry.height} ·{" "}
          {entry.loopVerdict === "SEAMLESS"
            ? "seamless loop"
            : entry.loopable
              ? "loops"
              : "plays once, ends normally"}
          {failed ? " · video unavailable, poster shown" : ""}
        </span>
      </figcaption>
    </figure>
  );
}
