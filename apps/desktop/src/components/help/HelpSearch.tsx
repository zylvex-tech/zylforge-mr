// HelpSearch — debounced search UI over every bundled help article.
//
// Rendered at the top of the Help hub: type a few letters, get the matching
// articles ranked title > headings > body, each linking straight to the
// article route. SolidWorks/Inventor-class help starts with finding things;
// before this existed the only path to an article was knowing which of the
// 16 menu pages listed it.

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { searchHelp, type HelpSearchResult } from "../../domain/helpSearch";
import EmptyState from "../engineering/EmptyState";

export default function HelpSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<HelpSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    debounceRef.current = window.setTimeout(() => {
      void searchHelp(trimmed).then((found) => {
        setResults(found);
        setSearching(false);
      });
    }, 180);
    return () => {
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    };
  }, [query]);

  // Close the results when clicking anywhere outside the search box.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent): void => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  return (
    <div className="help-search" ref={boxRef}>
      <input
        type="search"
        className="help-search-input"
        placeholder="Search the help (articles, guides, concepts)…"
        aria-label="Search the help"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
      />
      {open && query.trim().length >= 2 && (
        <div className="help-search-results" role="listbox" aria-label="Help search results">
          {searching && <div className="help-search-status">Searching…</div>}
          {!searching && results.length === 0 && (
            <EmptyState
              variant="no-results"
              title={`No help article matches “${query.trim()}”.`}
              hint="Try a shorter term — e.g. “extrude”, “approval”, “STEP”."
            />
          )}
          {!searching &&
            results.map((result) => (
              <Link
                key={result.path}
                to={result.path}
                className="help-search-result"
                role="option"
                aria-label={result.title}
                onClick={() => setOpen(false)}
              >
                <span className="help-search-result-title">{result.title}</span>
                <span className="help-search-result-path">
                  {result.category} / {result.topic}
                </span>
                {result.snippet && <span className="help-search-result-snippet">{result.snippet}</span>}
              </Link>
            ))}
        </div>
      )}
    </div>
  );
}
