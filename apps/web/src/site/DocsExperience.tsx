import { useMemo, useState } from "react";
import { PUBLISHED_DOC_ARTICLES } from "../content/docs-articles";
import { DOC_FAMILIES } from "../content/docs-taxonomy";
import styles from "./DocsExperience.module.css";

/**
 * Documentation index for the local review candidate.
 *
 * Only substantive, customer-useful guides are routed here. The wider
 * documentation backlog stays internal until its source material is ready.
 */
export function DocsExperience() {
  const [query, setQuery] = useState("");
  const [family, setFamily] = useState("all");
  const matching = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return PUBLISHED_DOC_ARTICLES.filter((article) => {
      const belongs = family === "all" || article.family === family;
      const text = `${article.title} ${article.summary}`.toLocaleLowerCase();
      return belongs && (!needle || text.includes(needle));
    });
  }, [family, query]);
  const publishedFamilies = DOC_FAMILIES.filter((item) =>
    PUBLISHED_DOC_ARTICLES.some((article) => article.family === item.id),
  );

  return (
    <section className={styles.docs} aria-labelledby="docs-heading">
      <div className={styles.intro}>
        <p className="eyebrow">Documentation</p>
        <h2 id="docs-heading">Start with a fabrication brief.</h2>
        <p>
          Start with fabrication Job Packs, then explore clear engineering,
          software and learning guidance. Product procedures appear only when a
          specific release supports them.
        </p>
      </div>
      <div className={styles.controls}>
        <label>
          Search documentation topics
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Geometry, Job Pack, privacy…"
          />
        </label>
        <label>
          Product area
          <select
            aria-label="Product area"
            value={family}
            onChange={(event) => setFamily(event.target.value)}
          >
            <option value="all">All areas</option>
            {publishedFamilies.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className={styles.resultCount} aria-live="polite">
        {matching.length} topic{matching.length === 1 ? "" : "s"} shown
      </p>
      <div className={styles.familyGrid}>
        {publishedFamilies.map((item) => (
          <button
            className={family === item.id ? styles.selected : ""}
            key={item.id}
            onClick={() => setFamily(family === item.id ? "all" : item.id)}
            type="button"
          >
            <strong>{item.label}</strong>
            <span>{item.blurb}</span>
          </button>
        ))}
      </div>
      <div className={styles.articles}>
        {matching.map((article) => (
          <a href={article.slug} key={article.slug}>
            <span>{article.family}</span>
            <h3>{article.title}</h3>
            <p>{article.summary}</p>
            <small>Read guide →</small>
          </a>
        ))}
      </div>
      {!matching.length && (
        <p className={styles.empty}>
          No documentation topic matches that search.
        </p>
      )}
    </section>
  );
}
