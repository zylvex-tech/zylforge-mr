import { useState } from "react";
import { pages } from "../content/pages";
export function AssistantShell() {
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const matches = submitted
    ? pages
        .filter(
          (p) =>
            p.path !== "/assistant/" &&
            `${p.title} ${p.description} ${p.eyebrow}`
              .toLowerCase()
              .includes(submitted.toLowerCase()),
        )
        .slice(0, 5)
    : [];
  return (
    <section className="interactive-block" aria-labelledby="assistant-title">
      <h2 id="assistant-title">Public-source finder</h2>
      <p>
        AI provider unavailable in this local preview. The matching links below
        are a deterministic website search, not model-generated advice.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(query.trim());
        }}
      >
        <label htmlFor="assistant-query">What topic are you exploring?</label>
        <div className="actions">
          <input
            id="assistant-query"
            value={query}
            maxLength={120}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try job packs, releases or learning"
          />
          <button className="button" type="submit">
            Find sources
          </button>
          <button
            className="button secondary"
            type="button"
            onClick={() => {
              setQuery("");
              setSubmitted("");
            }}
          >
            Clear
          </button>
        </div>
      </form>
      <p role="status">
        {submitted
          ? matches.length
            ? `${matches.length} relevant public pages found.`
            : "No source found. Try another topic or contact the team."
          : "Search only public site content. Do not enter private engineering details."}
      </p>
      <ul className="search-results">
        {matches.map((p) => (
          <li key={p.path}>
            <a href={p.path}>
              <strong>{p.title}</strong>
              <span>{p.description}</span>
              <small>Source page · {p.status ?? p.eyebrow}</small>
            </a>
          </li>
        ))}
      </ul>
      <p>
        This tool cannot approve a design or infer a product release.{" "}
        <a href="/contact/">Prepare a human enquiry →</a>
      </p>
    </section>
  );
}
