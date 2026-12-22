/**
 * Page depth gate.
 *
 * The owner set an explicit floor of **2000 words of visible text per route**.
 * A target that is only written in a document is not a requirement, it is an
 * intention, so it is measured here and the build fails when a route is under.
 *
 * Two deliberate choices:
 *
 * 1. **Counts come from the built HTML, not from the content modules.** What
 *    matters is what a visitor can read. Text authored into a field the
 *    renderer ignores, or suppressed by a render condition, does not count —
 *    and measuring the source would hide exactly that class of bug.
 *
 * 2. **A word is a whitespace-delimited token containing a letter or a digit.**
 *    Stripping tags leaves punctuation standing on its own (em dashes, arrows,
 *    the `/` in a section index), and counting those as words would inflate
 *    every route by a few percent. The rule is stated so it can be checked.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const OUTPUT_DIR = process.env.ZF_OUTPUT_DIR || "dist";

/** The owner's floor, in words of visible `<main>` text. */
const MIN_WORDS = 2000;

/**
 * Routes exempt from the depth floor, each with the reason it is exempt.
 *
 * These are reported with their measured counts on every run so the exemption
 * stays visible rather than quietly reducing what "every route" means.
 */
const EXEMPT = new Map([
  [
    "/404/",
    "a not-found page is a signpost, not an article; 2000 words of text on it would be a defect",
  ],
  [
    "/products/zylforge-engineering/",
    "owner-maintained: the ZylForge Engineering status is being revised by the owner",
  ],
  [
    "/products/zylcode/",
    "owner-maintained: the ZylCode status is being revised by the owner",
  ],
]);

const routes = [
  ...new Set([
    ...[
      ...readFileSync(`${OUTPUT_DIR}/sitemap.xml`, "utf8").matchAll(
        /<loc>https:\/\/www\.zylforge\.com(.*?)<\/loc>/g,
      ),
    ].map((m) => m[1]),
    "/404/",
  ]),
].sort();

/**
 * Both tests below iterate `routes`, so an empty or truncated sitemap would let
 * them pass while checking almost nothing — the failure mode §11 of the
 * 2026-09-28 brief calls a vacuous existence check. The site has 134 routes and
 * 133 sitemap entries; the floor is set well below that so adding or retiring a
 * route never trips it, but losing the sitemap does.
 */
const MIN_ROUTES = 120;
assert.ok(
  routes.length >= MIN_ROUTES,
  `only ${routes.length} routes were read from ${OUTPUT_DIR}/sitemap.xml — ` +
    `expected at least ${MIN_ROUTES}. Every assertion below would be ` +
    "vacuous on a truncated sitemap.",
);

/** Visible text inside `<main>`, with scripts, styles and markup removed. */
function mainText(html) {
  const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/);
  if (!main) return "";
  return main[1]
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(?:nbsp|amp|lt|gt|quot|#\d+|#x[0-9a-f]+);/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const countWords = (text) =>
  text.split(/\s+/).filter((token) => /[A-Za-z0-9]/.test(token)).length;

/** Measured once, shared by both tests below. */
const measured = routes.map((route) => {
  const file = `${OUTPUT_DIR}${route}index.html`;
  assert.ok(existsSync(file), `missing built route: ${route}`);
  const words = countWords(mainText(readFileSync(file, "utf8")));
  return { route, words, exempt: EXEMPT.get(route) };
});

test(`every route carries at least ${MIN_WORDS} words of visible text`, () => {
  const enforced = measured.filter((m) => !m.exempt);
  const under = enforced
    .filter((m) => m.words < MIN_WORDS)
    .sort((a, b) => a.words - b.words);

  const exemptNote = measured
    .filter((m) => m.exempt)
    .map((m) => `${m.route} (${m.words} words, exempt: ${m.exempt})`)
    .join("\n  ");

  assert.equal(
    under.length,
    0,
    `${under.length} of ${enforced.length} routes are under ${MIN_WORDS} words.\n` +
      `Exempt routes:\n  ${exemptNote}\n` +
      under.map((m) => `  ${m.route} ${m.words}`).join("\n"),
  );
});

test("every route offers a next action that is not only a breadcrumb", () => {
  // The breadcrumb to home is the one link every page has by construction, so a
  // route whose only link is that breadcrumb has no next step.
  //
  // "Action" means a button-styled link, a plain in-content link, or a form
  // submit button. The form button matters: `/request-quote/` carries a form
  // and no prose link, and a form a visitor can fill in is a next step. Leaving
  // it out made this check disagree with the audit's 92-of-98 measurement.
  const dead = routes.filter((route) => {
    const html = readFileSync(`${OUTPUT_DIR}${route}index.html`, "utf8");
    const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/)[1];
    const body = main.replace(/<a class="breadcrumb"[\s\S]*?<\/a>/, "");
    const hasButton = /<button\b|<a[^>]*class="[^"]*button[^"]*"/.test(body);
    const hasLink = /<a[^>]*href="\/[^"]*"/.test(body);
    return !hasButton && !hasLink;
  });
  assert.equal(
    dead.length,
    0,
    `routes with no next action: ${dead.join(", ")}`,
  );
});
