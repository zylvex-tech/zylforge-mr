import { useEffect, useRef, useState, type KeyboardEvent } from "react";

/**
 * Editorial video feature: poster-first, click-to-play modal.
 * - Server-rendered poster; the play control is a real link to the media file,
 *   so without JavaScript the visitor can still open the video directly.
 * - With JavaScript it opens a modal dialog: focus moves to the player,
 *   Escape closes, focus returns to the trigger, background scroll pauses.
 * - Never autoplays with sound; the web derivative ships sound-free.
 * - The figure caption carries the provenance label required by the
 *   media-manifest entry (Editorial, not product evidence).
 */
export function VideoFeature({
  src,
  poster,
  title,
  description,
  caption,
  credit,
}: {
  src: string;
  poster: string;
  title: string;
  description: string;
  caption: string;
  credit: string;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLAnchorElement>(null);
  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const video = dialog.current?.querySelector("video");
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    video?.play().catch(() => {
      /* Playback is an enhancement; the poster remains truthful. */
    });
    return () => {
      document.removeEventListener("keydown", onKey);
      video?.pause();
      document.body.style.removeProperty("overflow");
      previous?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (open) dialog.current?.querySelector("video")?.focus();
  }, [open]);

  function onDialogKeyDown(e: KeyboardEvent) {
    if (e.key !== "Tab") return;
    const focusable = dialog.current?.querySelectorAll(
      "video, button, a[href]",
    );
    if (!focusable || focusable.length === 0) return;
    const first = focusable[0] as HTMLElement;
    const last = focusable[focusable.length - 1] as HTMLElement;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  return (
    <figure className="video-feature">
      <div className="video-frame">
        <img
          src={poster}
          alt=""
          width={1920}
          height={1080}
          loading="lazy"
          decoding="async"
        />
        <a
          ref={trigger}
          className="video-play"
          href={src}
          target="_blank"
          rel="noopener"
          aria-haspopup="dialog"
          onClick={(e) => {
            e.preventDefault();
            setOpen(true);
          }}
        >
          <span className="video-play-ring" aria-hidden="true" />
          Play the brand film
          <span className="video-meta">4:05 · silent · 720p</span>
        </a>
      </div>
      <figcaption>
        <strong>{title}</strong>
        {description}
        <span className="video-caption-note">{caption}</span>
        <span className="video-credit">{credit}</span>
      </figcaption>
      {open && (
        <div className="video-modal" role="presentation">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            ref={dialog}
            onKeyDown={onDialogKeyDown}
          >
            <button
              type="button"
              className="video-close"
              onClick={() => setOpen(false)}
            >
              Close <span aria-hidden="true">×</span>
            </button>
            <video controls preload="metadata" poster={poster}>
              <source src={src} type="video/mp4" />
              Your browser does not support embedded video.{" "}
              <a href={src}>Open the video directly.</a>
            </video>
          </div>
        </div>
      )}
    </figure>
  );
}
