import { mediaManifest } from "../content/media-manifest";
import styles from "./VideosIndex.module.css";

/**
 * Film index for `/videos/`.
 *
 * The 4.4 MB web derivative of the brand film was being copied into the build
 * by `prerender.mjs` while no page referenced it. Rather than drop an
 * owner-approved asset, this route plays it and states its classification.
 *
 * The copy is read from the media ledger rather than typed out here, so the
 * caption cannot drift from the manifest entry that governs publication.
 */
const film = mediaManifest.find((entry) => entry.id === "brand-film-web");

export function VideosIndex() {
  if (!film?.mediaSrc) return null;
  return (
    <div className={styles.index}>
      <section className={styles.intro} aria-labelledby="videos-title">
        <p className="eyebrow">Editorial film</p>
        <h2 id="videos-title">One film. No product footage yet.</h2>
        <p>
          The only film published here is the parent-company brand film. It sets
          positioning. It does not show ZylForge running, and it is not a record
          of a customer job or a delivered result.
        </p>
      </section>

      <figure className={styles.player}>
        <video
          controls
          preload="none"
          playsInline
          width={1920}
          height={1080}
          poster={film.posterSrc}
          aria-label={film.alt}
        >
          <source src={film.mediaSrc} type="video/mp4" />
        </video>
        <figcaption className={styles.caption}>
          <span className={styles.classification}>
            {film.type.replace(/_/g, " ").toLowerCase()} ·{" "}
            {film.evidenceStatus.replace(/_/g, " ").toLowerCase()}
          </span>
          <p>{film.knownLimitation}</p>
          <p>{film.claimSupported}</p>
          {/*
            `approvalOwner` is deliberately not rendered here. It names an
            individual and belongs in the asset ledger, not on a page a visitor
            can read. Both values below are still read from the ledger, so the
            caption cannot drift from the entry that governs publication.
          */}
          <p className={styles.meta}>
            {film.version} · {film.captureDate}
          </p>
        </figcaption>
      </figure>

      <section className={styles.gap} aria-labelledby="videos-gap">
        <div>
          <p className="eyebrow">What is still missing</p>
          <h2 id="videos-gap">Why there is only one film.</h2>
        </div>
        <div>
          <p>
            A product film has to be captured from a running build, with the
            version, platform and workflow recorded alongside it. Until that
            capture exists, no product footage is published here.
          </p>
          <p>
            The web derivative has no audio track, so no captions are required
            for it. If narration is added later, captions and a transcript must
            ship in the same change.
          </p>
          <a href="/gallery/">Browse the still-image gallery →</a>
          <a href="/evidence/">Read the evidence standard →</a>
        </div>
      </section>
    </div>
  );
}
