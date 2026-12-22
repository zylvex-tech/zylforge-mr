import { useMemo, useState } from "react";
import { learnResources } from "../content/learn-resources";
import styles from "./ResourceLibrary.module.css";

const categories = [
  "All",
  ...new Set(learnResources.map((item) => item.category)),
];

export function ResourceLibrary() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const shown = useMemo(() => {
    const term = query.trim().toLowerCase();
    return learnResources.filter(
      (resource) =>
        (category === "All" || resource.category === category) &&
        (!term ||
          `${resource.title} ${resource.summary} ${resource.category}`
            .toLowerCase()
            .includes(term)),
    );
  }, [category, query]);
  return (
    <section
      className={styles.library}
      aria-labelledby="resource-library-title"
    >
      <div className={styles.intro}>
        <p className="eyebrow">Learning library</p>
        <h2 id="resource-library-title">
          Resources for better engineering conversations.
        </h2>
        <p>
          Start with the published lessons and guides below. New formats such as
          PDFs, worksheets and datasets appear only when their reviewed files
          are ready.
        </p>
      </div>
      <div className={styles.controls}>
        <label>
          Search resources
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try units, drawing or Job Pack"
          />
        </label>
        <label>
          Subject
          <select
            aria-label="Subject"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
      </div>
      <p className={styles.count} aria-live="polite">
        {shown.length} published resource{shown.length === 1 ? "" : "s"}
      </p>
      <div className={styles.grid}>
        {shown.map((resource) => (
          <article key={resource.id}>
            <div className={styles.meta}>
              <span>{resource.id}</span>
              <span>{resource.kind}</span>
            </div>
            <h3>{resource.title}</h3>
            <p>{resource.summary}</p>
            <dl>
              <div>
                <dt>Level</dt>
                <dd>{resource.level}</dd>
              </div>
              <div>
                <dt>Time</dt>
                <dd>{resource.duration}</dd>
              </div>
              <div>
                <dt>Prerequisite</dt>
                <dd>{resource.prerequisites}</dd>
              </div>
            </dl>
            <a href={resource.href}>Open resource →</a>
          </article>
        ))}
      </div>
      {!shown.length && (
        <p className={styles.empty}>
          No published resource matches that search. Try a broader topic.
        </p>
      )}
      <nav className={styles.related} aria-label="Related collections">
        <a href="/videos/">Videos →</a>
        <a href="/case-studies/">Case studies →</a>
        <a href="/examples/">Examples →</a>
      </nav>
    </section>
  );
}
