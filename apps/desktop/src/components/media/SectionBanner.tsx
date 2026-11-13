import { getMedia } from "../../assets/manifest";
import "./Media.css";

type Props = {
  /** Manifest id, e.g. "section-tutorials". */
  id: string;
  className?: string;
};

/**
 * Wide help-section header banner (Master Prompt C, Step 2).
 * Lazy by default; renders an honest pending panel when the slot has no
 * file yet ("missing" status), so generated art is never mistaken for
 * content and a missing file never shows a broken image.
 */
export default function SectionBanner({ id, className }: Props) {
  const entry = getMedia(id);
  if (!entry) return null;

  if (entry.status === "missing") {
    return (
      <div
        className={`zf-media-pending ${className ?? ""}`}
        style={{ aspectRatio: entry.ratio }}
        role="img"
        aria-label={`${entry.alt} (awaiting capture)`}
      >
        <span className="zf-media-pending-label">Screenshot pending</span>
      </div>
    );
  }

  return (
    <img
      className={`zf-section-banner ${className ?? ""}`}
      src={entry.path}
      alt={entry.alt}
      style={{ aspectRatio: entry.ratio }}
      loading={entry.lazy ? "lazy" : "eager"}
      decoding="async"
    />
  );
}
