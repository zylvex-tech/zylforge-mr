import { getMedia } from "../../assets/manifest";
import "./Media.css";

type Props = {
  /** Manifest id of an image entry, e.g. "cover-first-project". */
  id: string;
  className?: string;
};

/**
 * Generic image renderer for any manifest image slot (Master Prompt C, Step 4).
 * Used where a slot is displayed outside a specialised component (article
 * covers on help article pages). Honors the manifest's lazy/eager decision and
 * renders the honest pending panel for "missing" slots — never a broken image.
 */
export default function MediaImage({ id, className }: Props) {
  const entry = getMedia(id);
  if (!entry || entry.placement === "video" || entry.placement === "poster") return null;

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
      className={className}
      src={entry.path}
      alt={entry.alt}
      style={{ aspectRatio: entry.ratio }}
      loading={entry.lazy ? "lazy" : "eager"}
      decoding="async"
    />
  );
}
