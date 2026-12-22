/**
 * Generate the client-side search index.
 *
 * Why this exists
 * ---------------
 * `SearchPage` (`/search/`), `GalleryPage` (`/gallery/`), `FaqPage` (`/faq/`),
 * `ComparisonPage` (`/products/compare/`) and `AssistantShell` (`/assistant/`)
 * filtered `pages` on exactly three strings per route — `title`, `description`
 * and `eyebrow`. Importing `content/pages` for that pulled the whole corpus into
 * those routes: measured 2026-09-28, entering the `pages` chunk cost
 * **1,277 kB raw / 368 kB gzip**, and `pages` in turn depends on
 * `docs-articles` (**731 kB / 212 kB gzip**). Five routes were paying ~2,008 kB
 * of JavaScript to run an `Array.prototype.filter` over three strings.
 *
 * This script writes those three strings plus `path` to
 * `src/content/page-index.ts`, and the two search surfaces import that instead.
 *
 * Why generated rather than hand-written
 * --------------------------------------
 * The index must not be a second source of truth. It is derived from the same
 * `pages` array the site renders, and `verify-static.mjs` re-derives it and
 * fails the build on any difference — so a title edited in a content module
 * cannot silently leave search results stale.
 *
 * Usage:
 *   node scripts/gen-page-index.mjs           # write src/content/page-index.ts
 *   node scripts/gen-page-index.mjs --check   # exit 1 if the file is stale
 *
 * Reads the SSR bundle, so run it after `vite build --ssr`.
 */
import { readFileSync, writeFileSync } from "node:fs";

const SSR_DIR = process.env.ZF_SSR_DIR || "dist-ssr";
const TARGET = "src/content/page-index.ts";

const { pages } = await import(`../${SSR_DIR}/entry-server.js`);

/** The fields the search surfaces actually read. Nothing else may be added. */
const index = pages.map((p) => ({
  path: p.path,
  title: p.title,
  eyebrow: p.eyebrow,
  description: p.description,
  status: p.status ?? null,
}));

/**
 * Emit one property in the exact shape Prettier produces for this file, so a
 * regeneration never fails `format:check`. Prettier breaks a property onto two
 * lines when the single-line form exceeds its 80-column print width, and these
 * descriptions are long enough that most of them do.
 */
const PROP_WIDTH = 80;
const prop = (key, value) => {
  const oneLine = `    ${key}: ${JSON.stringify(value)},`;
  return oneLine.length <= PROP_WIDTH
    ? oneLine
    : `    ${key}:\n      ${JSON.stringify(value)},`;
};

const body = index
  .map((e) =>
    [
      "  {",
      prop("path", e.path),
      prop("title", e.title),
      prop("eyebrow", e.eyebrow),
      prop("description", e.description),
      prop("status", e.status),
      "  },",
    ].join("\n"),
  )
  .join("\n");

const file =
  `/**\n` +
  ` * GENERATED FILE — do not edit.\n` +
  ` *\n` +
  ` * The search index for \`/search/\`, \`/gallery/\`, \`/faq/\`,\n` +
  ` * \`/products/compare/\` and \`/assistant/\`.\n` +
  ` *\n` +
  ` * Regenerate with \`node scripts/gen-page-index.mjs\`. \`verify-static.mjs\`\n` +
  ` * re-derives it from the same \`pages\` array the site renders and fails the\n` +
  ` * build if this file differs, so it can never drift from the content.\n` +
  ` *\n` +
  ` * It exists so those five routes do not import \`content/pages\` — and through\n` +
  ` * it \`content/docs-articles\` — merely to filter on three strings.\n` +
  ` *\n` +
  ` * Routes: ${index.length}\n` +
  ` */\n` +
  `export interface PageIndexEntry {\n` +
  `  path: string;\n` +
  `  title: string;\n` +
  `  eyebrow: string;\n` +
  `  description: string;\n` +
  `  /** Product status, shown in place of the eyebrow when one is set. */\n` +
  `  status: string | null;\n` +
  `}\n\n` +
  `export const PAGE_INDEX: PageIndexEntry[] = [\n${body}\n];\n`;

const existing = (() => {
  try {
    return readFileSync(TARGET, "utf8");
  } catch {
    return null;
  }
})();

if (process.argv.includes("--check")) {
  if (existing === file) {
    console.log(`PASS: page index is current (${index.length} routes).`);
    process.exit(0);
  }
  console.error(
    `FAIL: ${TARGET} is stale. Run \`node scripts/gen-page-index.mjs\` and ` +
      "commit the result — the client search index no longer matches the " +
      "routes the site renders.",
  );
  process.exit(1);
}

if (existing === file) {
  console.log(`page index already current (${index.length} routes).`);
  process.exit(0);
}
writeFileSync(TARGET, file);
console.log(`wrote ${TARGET} (${index.length} routes).`);
