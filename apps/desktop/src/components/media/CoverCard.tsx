import { Link } from "react-router-dom";
import { getMedia } from "../../assets/manifest";
import "./Media.css";

type Props = {
  /** Manifest id, e.g. "cover-first-project". */
  id: string;
  title: string;
  description?: string;
  /** Router target for the card. */
  to: string;
};

/**
 * Tutorial/learning card with a cover image (Master Prompt C, Step 2).
 * Whole card is one link (keyboard reachable, single tab stop);
 * cover is lazy with alt text, pending slots render the honest panel.
 */
export default function CoverCard({ id, title, description, to }: Props) {
  const entry = getMedia(id);

  return (
    <Link className="zf-cover-card" to={to}>
      {entry && entry.status !== "missing" ? (
        <img
          className="zf-cover-card-img"
          src={entry.path}
          alt={entry.alt}
          style={{ aspectRatio: entry.ratio }}
          loading="lazy"
          decoding="async"
        />
      ) : (
        <span
          className="zf-media-pending zf-cover-card-img"
          style={{ aspectRatio: entry?.ratio ?? "800/450" }}
          aria-hidden="true"
        >
          <span className="zf-media-pending-label">Cover pending</span>
        </span>
      )}
      <span className="zf-cover-card-body">
        <span className="zf-cover-card-title">{title}</span>
        {description ? <span className="zf-cover-card-desc">{description}</span> : null}
      </span>
    </Link>
  );
}
