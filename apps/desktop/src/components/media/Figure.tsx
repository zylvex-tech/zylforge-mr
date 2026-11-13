import { useCallback, useEffect, useRef, useState } from "react";
import { getMedia } from "../../assets/manifest";
import "./Media.css";

type Props = {
  /** Manifest id of a "figure" (screenshot) slot. */
  id: string;
  /** Caption shown under the image and in the lightbox. */
  caption: string;
  className?: string;
};

/**
 * Screenshot figure with caption and lightbox (Master Prompt C, Step 2).
 *  - real-screenshot slots only: "missing" status renders the awaiting panel,
 *    never generated art.
 *  - click/Enter opens a lightbox; Escape closes; focus returns to the trigger.
 *  - lightbox is a labelled dialog (role=dialog, aria-modal).
 */
export default function Figure({ id, caption, className }: Props) {
  const entry = getMedia(id);
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!entry) return null;

  if (entry.status === "missing") {
    return (
      <figure className={`zf-figure ${className ?? ""}`}>
        <div className="zf-media-pending" style={{ aspectRatio: entry.ratio }} role="img" aria-label={`${entry.alt} (awaiting capture)`}>
          <span className="zf-media-pending-label">Screenshot pending</span>
        </div>
        <figcaption className="zf-figure-caption">{caption}</figcaption>
      </figure>
    );
  }

  return (
    <figure className={`zf-figure ${className ?? ""}`}>
      <button
        ref={triggerRef}
        type="button"
        className="zf-figure-trigger"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`${caption} — open full-size view`}
      >
        <img
          className="zf-figure-img"
          src={entry.path}
          alt={entry.alt}
          style={{ aspectRatio: entry.ratio }}
          loading="lazy"
          decoding="async"
        />
      </button>
      <figcaption className="zf-figure-caption">{caption}</figcaption>
      {open ? (
        <div className="zf-lightbox" role="dialog" aria-modal="true" aria-label={caption} onClick={close}>
          <div className="zf-lightbox-inner" onClick={(event) => event.stopPropagation()}>
            <button ref={closeRef} type="button" className="zf-lightbox-close" onClick={close} aria-label="Close full-size view">
              Close
            </button>
            <img className="zf-lightbox-img" src={entry.path} alt={entry.alt} />
            <p className="zf-lightbox-caption">{caption}</p>
          </div>
        </div>
      ) : null}
    </figure>
  );
}
