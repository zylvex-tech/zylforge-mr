/**
 * Company location map.
 *
 * A plain Google Maps `<iframe>` embed needs no API key, but it does hand the
 * visitor's IP address and referrer to Google on every page view. This
 * component therefore renders a static, styled panel and only creates the
 * iframe after the visitor asks for it.
 *
 * No key, token or credential is present in this file. If the owner later
 * wants a styled embed, a Google Maps Embed API key is required and must be
 * supplied through an approved configuration path — never committed here.
 */
import { useState } from "react";
import styles from "./MapSection.module.css";

export const COMPANY_LOCATION = {
  lines: ["74 KM 2 East West Road", "Port-Harcourt", "Rivers State", "Nigeria"],
  /** Query used for the outbound link and the consented embed. */
  query: "74 KM 2 East West Road, Port Harcourt, Rivers State, Nigeria",
} as const;

export function MapSection() {
  const [loaded, setLoaded] = useState(false);
  const q = encodeURIComponent(COMPANY_LOCATION.query);

  return (
    <section className={styles.map} aria-labelledby="location-heading">
      <div className={styles.details}>
        <p className="eyebrow">Location</p>
        <h2 id="location-heading">Where we are</h2>
        <address className={styles.address}>
          {COMPANY_LOCATION.lines.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </address>
        <p className={styles.note}>
          This is the operating location supplied by Zylvex Technologies
          Limited. It is not a registered-office record and carries no
          certification or accreditation meaning.
        </p>
        <p className={styles.note}>
          The map is not loaded automatically. Choosing to show it sends a
          request to Google, which receives your IP address.
        </p>
        <div className={styles.actions}>
          {!loaded && (
            <button
              type="button"
              className="button"
              onClick={() => setLoaded(true)}
            >
              Load interactive map
            </button>
          )}
          <a
            className="button secondary"
            href={`https://www.google.com/maps/search/?api=1&query=${q}`}
            rel="noreferrer noopener"
            target="_blank"
          >
            Open in Google Maps
          </a>
          <a
            className="button secondary"
            href={`https://www.openstreetmap.org/search?query=${q}`}
            rel="noreferrer noopener"
            target="_blank"
          >
            Open in OpenStreetMap
          </a>
        </div>
      </div>

      <div className={styles.frame}>
        {loaded ? (
          <iframe
            title={`Map showing ${COMPANY_LOCATION.query}`}
            src={`https://www.google.com/maps?q=${q}&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            width="100%"
            height="420"
          />
        ) : (
          <div className={styles.placeholder}>
            <p className={styles.placeholderTitle}>Map preview</p>
            <p>
              The map loads only when you choose to load it, so no third-party
              request is made while you read the page.
            </p>
            <p className={styles.placeholderMeta}>
              74 KM 2 East West Road · Port-Harcourt · Rivers State · Nigeria
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
