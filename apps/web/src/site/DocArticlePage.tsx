import type { DocArticle } from "../content/docs-taxonomy";
import styles from "./DocsExperience.module.css";

/**
 * A documentation article, rendered from the route payload.
 *
 * # Why this is its own module
 *
 * It used to live in `DocsExperience.tsx`, which imports
 * `content/docs-articles`. Both components therefore shared one chunk, so every
 * one of the 49 documentation routes downloaded the entire 752.88 kB corpus to
 * render a single article — measured 2026-09-28 at **933.7 kB of JavaScript per
 * doc route**, against 200–258 kB for every other route on the site.
 *
 * The only thing this component ever needed from that corpus was resolving
 * `article.related` slugs into titles. The server already has the corpus, so it
 * now resolves them and ships the result in the payload as `relatedDocs`. This
 * module therefore imports no content at all.
 *
 * `check:depth` is the regression signal for the split: this is a lazy
 * component, and if the Suspense boundary stops resolving, the article text
 * disappears from the prerendered HTML and the word counts fall.
 */
export function DocArticlePage({
  article,
  relatedDocs,
}: {
  article: DocArticle;
  /** `article.related`, resolved to titles by the server. */
  relatedDocs: { slug: string; title: string }[];
}) {
  return (
    <article className={styles.article}>
      {article.concepts.map(([heading, body]) => (
        <section key={heading}>
          <h2>{heading}</h2>
          <p>{body}</p>
        </section>
      ))}
      {article.sections?.map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          <p>{section.body}</p>
          {section.paragraphs?.map((paragraph, pi) => (
            <p key={`${section.heading}-p${pi}`}>{paragraph}</p>
          ))}
          {section.items && (
            <ul>
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
          {section.links && (
            <ul className={styles.related}>
              {section.links.map(([label, href]) => (
                <li key={href}>
                  <a href={href}>{label} →</a>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <section>
        <h2>Before you rely on this</h2>
        <ul>
          {article.limitations.map((limitation) => (
            <li key={limitation}>{limitation}</li>
          ))}
        </ul>
      </section>
      {!!relatedDocs.length && (
        <nav aria-label="Related guides" className={styles.related}>
          <h2>Related guides</h2>
          {relatedDocs.map((candidate) => (
            <a href={candidate.slug} key={candidate.slug}>
              {candidate.title} →
            </a>
          ))}
        </nav>
      )}
    </article>
  );
}
