// helpSearch — client-side search across every bundled help article.
//
// The help tree (src/docs/help/**) is bundled at build time via
// import.meta.glob (same mechanism MarkdownHelpPanel renders with). This
// module lazily loads ALL articles on the first search, builds an in-memory
// index (title from the first `#` heading, plus headings and body text), and
// scores queries: title hits weigh most, then headings, then body. 90 small
// markdown files index in well under a second; the index is cached for the
// session so repeated searches are instant.

const articleModules = import.meta.glob("../docs/help/**/*.md", {
  query: "?raw",
  import: "default",
  eager: false,
}) as Record<string, () => Promise<string>>;

export interface HelpSearchResult {
  /** Route path to open the article, e.g. "/help/user-guide/extrude". */
  path: string;
  category: string;
  topic: string;
  /** Article title — first `#` heading, else the topic slug. */
  title: string;
  /** A short excerpt around the first body match. */
  snippet: string;
  /** Relevance score (higher = better). */
  score: number;
}

interface IndexedArticle {
  category: string;
  topic: string;
  title: string;
  headings: string;
  body: string;
}

let indexPromise: Promise<IndexedArticle[]> | null = null;

/** Strip markdown syntax so matches land on words, not markup. */
function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_>#|]/g, " ");
}

/** First `#` heading, falling back to the topic slug with separators. */
function titleOf(md: string, topic: string): string {
  const match = md.match(/^#\s+(.+)$/m);
  if (match) return match[1].trim();
  return topic.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

async function buildIndex(): Promise<IndexedArticle[]> {
  const entries = Object.entries(articleModules);
  const loaded = await Promise.all(
    entries.map(async ([key, loader]) => {
      // Key shape: "../docs/help/{category}/{topic}.md"
      const parts = key.split("/");
      const file = parts[parts.length - 1];
      const category = parts[parts.length - 2];
      const topic = file.replace(/\.md$/, "");
      try {
        const md = (await loader()) as string;
        const withoutFence = md.replace(/```[\s\S]*?```/g, (fence) => " ".repeat(fence.length));
        const headings = Array.from(withoutFence.matchAll(/^#{1,6}\s+(.+)$/gm))
          .map((m) => m[1])
          .join(" ");
        return {
          category,
          topic,
          title: titleOf(md, topic),
          headings: headings.toLowerCase(),
          body: stripMarkdown(md).toLowerCase().replace(/\s+/g, " "),
        } satisfies IndexedArticle;
      } catch {
        return null;
      }
    }),
  );
  return loaded.filter((a): a is IndexedArticle => a !== null);
}

/** The index; built once per session on the first search. */
function index(): Promise<IndexedArticle[]> {
  indexPromise ??= buildIndex();
  return indexPromise;
}

/** Excerpt of ~140 chars centered on the first match. */
function snippetAround(body: string, at: number): string {
  const start = Math.max(0, at - 60);
  const end = Math.min(body.length, at + 80);
  const prefix = start > 0 ? "…" : "";
  const suffix = end < body.length ? "…" : "";
  return `${prefix}${body.slice(start, end).trim()}${suffix}`;
}

/**
 * Search every help article for `query`. Terms are AND-matched; results are
 * ranked title > headings > body. Returns at most `limit` results (default 10).
 */
export async function searchHelp(query: string, limit = 10): Promise<HelpSearchResult[]> {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
  if (terms.length === 0) return [];
  const articles = await index();

  const scored: HelpSearchResult[] = [];
  for (const article of articles) {
    const titleLower = article.title.toLowerCase();
    let score = 0;
    let firstBodyHit = -1;
    let allMatched = true;
    for (const term of terms) {
      if (titleLower.includes(term)) {
        score += 10;
      } else if (article.headings.includes(term)) {
        score += 4;
      }
      const at = article.body.indexOf(term);
      if (at >= 0) {
        score += 1;
        if (firstBodyHit < 0) firstBodyHit = at;
      } else if (!titleLower.includes(term) && !article.headings.includes(term)) {
        allMatched = false;
        break;
      }
    }
    if (!allMatched || score === 0) continue;
    scored.push({
      path: `/help/${article.category}/${article.topic}`,
      category: article.category,
      topic: article.topic,
      title: article.title,
      snippet: firstBodyHit >= 0 ? snippetAround(article.body, firstBodyHit) : "",
      score,
    });
  }
  scored.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  return scored.slice(0, limit);
}

/** Number of articles in the index (for "searching N articles" copy). */
export async function helpArticleCount(): Promise<number> {
  return (await index()).length;
}
