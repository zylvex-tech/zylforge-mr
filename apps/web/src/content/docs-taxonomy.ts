/**
 * Documentation content.
 *
 * The RC2 audit found all 63 `/docs/` routes carrying an identical placeholder
 * body, which is why they were classified BLOCKED BY EVIDENCE. The brief for
 * this release forbids padding thin routes with substituted boilerplate, so
 * every article below carries content specific to its own topic.
 *
 * What these articles are
 * -----------------------
 * Conceptual guidance and explicit limitations. They are NOT operating
 * instructions, because ZylForge Engineering is under development and no
 * release version has been approved for publication. Writing installation
 * steps for unreleased software would be inventing a procedure, so the
 * articles explain the domain, state what a published guide will have to
 * contain, and record why the guide does not exist yet.
 *
 * Status vocabulary
 * -----------------
 *   CONCEPT   — explains a domain; asserts no product capability
 *   SCAFFOLD  — reserved topic; the guide is not written
 *   BLOCKED   — the source or release version is not approved
 *   PLANNED   — a direction that is intended but not built
 */
import type { PageSection } from "./types";

export type DocStatus = "CONCEPT" | "SCAFFOLD" | "BLOCKED" | "PLANNED";

export interface DocArticle {
  /** Full route, always with a trailing slash. */
  slug: string;
  title: string;
  family: string;
  status: DocStatus;
  /** One or two sentences stating what the topic covers. */
  summary: string;
  /** Topic-specific explanation: [heading, body]. */
  concepts: [string, string][];
  /** What is specifically not established for this topic. */
  limitations: string[];
  /** Slugs of genuinely related articles. */
  related: string[];
  /**
   * Long-form sections, rendered after `concepts`.
   *
   * `concepts` entries are single paragraphs, which suits a short explanatory
   * page but not a full documentation article. Depth content for a published
   * article lives in `depth/docs.ts` keyed by slug and is merged in by
   * `publishedArticleFor`, so the article's topic, family and status stay in
   * this file while the prose lives with the rest of the depth content.
   *
   * A section's `links` are also how a documentation page gets a next action —
   * the doc templates had none, which left six routes with only a breadcrumb.
   */
  sections?: PageSection[];
}

export interface DocFamily {
  id: string;
  label: string;
  /** Short description shown in the product switcher. */
  blurb: string;
}

export const DOC_FAMILIES: DocFamily[] = [
  {
    id: "engineering",
    label: "ZylForge Engineering",
    blurb:
      "The engineering product direction: geometry, analysis and preparation.",
  },
  {
    id: "zylcode",
    label: "ZylCode",
    blurb: "A separate software-engineering product direction.",
  },
  {
    id: "learn",
    label: "Learn",
    blurb: "Engineering education across web, Android and iOS directions.",
  },
  {
    id: "services",
    label: "Fabrication Job Packs",
    blurb: "The commercial service: brief, pack contents and acceptance.",
  },
  {
    id: "aeri",
    label: "AERI",
    blurb: "An engineering-research and learning initiative direction.",
  },
  {
    id: "developers",
    label: "Developer & API",
    blurb: "MCP, local API, IPC, formats and schemas.",
  },
  {
    id: "platform",
    label: "Installation & releases",
    blurb: "Install, versions, platforms and release status.",
  },
  {
    id: "governance",
    label: "Security, privacy & support",
    blurb: "Data handling, trust boundaries, troubleshooting and glossary.",
  },
];

/** Which family a route belongs to, by prefix. Longest prefix wins. */
export const FAMILY_PREFIXES: [string, string][] = [
  ["/docs/engineering/", "engineering"],
  ["/docs/zylcode/", "zylcode"],
  ["/docs/learn/", "learn"],
  ["/docs/services/", "services"],
  ["/docs/aeri/", "aeri"],
  ["/docs/developers/", "developers"],
  ["/docs/start/", "platform"],
  ["/docs/releases/", "platform"],
  ["/docs/evidence/", "platform"],
  ["/docs/security/", "governance"],
  ["/docs/privacy/", "governance"],
  ["/docs/support/", "governance"],
  ["/docs/glossary/", "governance"],
];

export function familyFor(slug: string): string {
  let best = "platform";
  let bestLen = -1;
  for (const [prefix, id] of FAMILY_PREFIXES) {
    if (slug.startsWith(prefix) && prefix.length > bestLen) {
      best = id;
      bestLen = prefix.length;
    }
  }
  return best;
}
