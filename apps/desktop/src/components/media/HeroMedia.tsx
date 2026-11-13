import { useRef, useState } from "react";
import { getMedia } from "../../assets/manifest";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import "./Media.css";

type Props = {
  /** Manifest id of the video entry, e.g. "video-hero-loop". */
  id: string;
  /** Poster manifest id; defaults to the matching "poster-*" entry. */
  posterId?: string;
  /** Splash videos preload metadata; everything else preload="none". */
  preload?: "none" | "metadata";
  autoPlay?: boolean;
  loop?: boolean;
  className?: string;
};

/**
 * Video with poster, reduced-motion aware and pausable (Master Prompt C, Step 2).
 *  - reduced motion (OS or in-app) → the video never starts; the poster shows.
 *  - otherwise a visible pause/play button always exists (WCAG 2.2.2).
 *  - preload="none" by default; splash passes preload="metadata".
 */
export default function HeroMedia({
  id,
  posterId,
  preload = "none",
  autoPlay = false,
  loop = true,
  className,
}: Props) {
  const entry = getMedia(id);
  const poster = getMedia(posterId ?? id.replace(/^video-/, "poster-"));
  const reducedMotion = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  if (!entry || entry.status === "missing") return null;

  const posterSrc = poster && poster.status !== "missing" ? poster.path : undefined;

  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play();
    } else {
      video.pause();
    }
  };

  return (
    <div className={`zf-hero-media ${className ?? ""}`} style={{ aspectRatio: entry.ratio }}>
      <video
        ref={videoRef}
        className="zf-hero-media-video"
        poster={posterSrc}
        preload={preload}
        muted
        playsInline
        loop={loop}
        autoPlay={autoPlay && !reducedMotion}
        // Never show native controls chrome; we render our own a11y button.
        aria-label={poster?.alt ? `${poster.alt} (video)` : "Background video"}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      >
        <source src={entry.path} type="video/webm" />
      </video>
      {!reducedMotion && (
        <button
          type="button"
          className="zf-hero-media-toggle"
          onClick={toggle}
          aria-pressed={playing}
          aria-label={playing ? "Pause video" : "Play video"}
        >
          {playing ? "Pause" : "Play"}
        </button>
      )}
      {reducedMotion && (
        <span className="zf-hero-media-reduced" role="note">
          Animation reduced — poster shown
        </span>
      )}
    </div>
  );
}
