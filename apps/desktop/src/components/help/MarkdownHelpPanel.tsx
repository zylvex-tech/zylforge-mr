// MarkdownHelpPanel — renders .md articles from the docs/help/ tree.
// Uses import.meta.glob (Vite build-time) to bundle all .md files so no
// runtime fetch is needed.  When no article matches the requested category +
// topic it returns null, letting the caller render its own fallback.

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Link } from "react-router-dom";

// ---------------------------------------------------------------------------
// Build-time glob: every .md under src/docs/help/ is bundled at build time.
// The keys are relative paths like "./docs/help/tutorials/first-project.md".
// ---------------------------------------------------------------------------
const articleModules = import.meta.glob("../../docs/help/**/*.md", {
  query: "?raw",
  import: "default",
  eager: false,
}) as Record<string, () => Promise<string>>;

/** Map a category + topic to the raw markdown content, or null if absent. */
async function loadArticleContent(
  category: string,
  topic: string,
): Promise<string | null> {
  const key = `../../docs/help/${category}/${topic}.md`;
  const loader = articleModules[key];
  if (!loader) {
    // Fallback — "constraints" route is mapped to concepts in the routing
    const altKey = `../../docs/help/concepts/${topic}.md`;
    const altLoader = articleModules[altKey];
    if (!altLoader) return null;
    return (await altLoader()) as string;
  }
  return (await loader()) as string;
}

// ---------------------------------------------------------------------------
// Shared Markdown renderers
// ---------------------------------------------------------------------------

const markdownComponents = {
  a: ({ href, children }: { href?: string; children?: ReactNode }) => {
    if (href?.startsWith("/help/")) {
      return <Link to={href}>{children}</Link>;
    }
    return (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  },
  code: ({ children, className }: { children?: ReactNode; className?: string }) => {
    if (!className) {
      return <code className="help-inline-code">{children}</code>;
    }
    return (
      <pre className="help-code-block">
        <code className={className}>{children}</code>
      </pre>
    );
  },
  img: ({ src, alt }: { src?: string; alt?: string }) => (
    <img src={src} alt={alt ?? ""} className="help-article-image" loading="lazy" />
  ),
  table: ({ children }: { children?: ReactNode }) => (
    <div className="help-table-wrapper">
      <table className="help-article-table">{children}</table>
    </div>
  ),
};

// ---------------------------------------------------------------------------
// Public component
// ---------------------------------------------------------------------------

export type MarkdownHelpPanelProps = {
  category: string;
  topic: string;
  /** Called when no article is found — the parent can show its own fallback. */
  onNotFound?: () => void;
};

export function MarkdownHelpPanel({ category, topic, onNotFound }: MarkdownHelpPanelProps) {
  const [md, setMd] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    setMd(undefined);
    loadArticleContent(category, topic).then((result) => {
      if (cancelled) return;
      if (result === null) {
        setMd(null);
        onNotFound?.();
      } else {
        setMd(result);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, topic]);

  // Loading state
  if (md === undefined) {
    return (
      <div className="help-loading">
        <span className="help-loading-spinner" aria-label="Loading article" />
      </div>
    );
  }

  // No article found — caller handles fallback
  if (md === null) return null;

  return (
    <div className="help-article markdown-body">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {md}
      </ReactMarkdown>
    </div>
  );
}