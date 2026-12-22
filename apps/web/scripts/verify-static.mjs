import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
const OUTPUT_DIR = process.env.ZF_OUTPUT_DIR || "dist";
const releasePaths = [
  "/",
  "/products/zylforge-engineering/",
  "/products/zylcode/",
  "/products/zylforge-learn/",
  "/learn/android/",
  "/learn/ios/",
  "/services/",
  "/services/fabrication-job-pack/",
  "/services/bom-cut-list/",
  "/solutions/",
  "/developers/",
  "/releases/",
  "/roadmap/",
  "/evidence/",
  "/trust/",
  "/limitations/",
  "/company/",
  "/company/zylvex-technologies/",
  "/contact/",
  "/request-quote/",
  "/legal/privacy/",
  "/legal/terms/",
  "/legal/eula/",
  "/404/",
];
const paths = [
  ...new Set([
    ...releasePaths,
    ...[
      ...readFileSync(`${OUTPUT_DIR}/sitemap.xml`, "utf8").matchAll(
        /<loc>https:\/\/www\.zylforge\.com(.*?)<\/loc>/g,
      ),
    ].map((m) => m[1]),
    "/404/",
  ]),
];
test("all release routes contain substantial HTML and unique metadata", () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const p of paths) {
    const f = OUTPUT_DIR + p + "index.html";
    assert.ok(existsSync(f), f);
    const h = readFileSync(f, "utf8");
    assert.match(h, /<h1[ >]/);
    assert.ok(h.includes("<main"));
    assert.ok(
      h.match(/<main[^>]*>([\s\S]*?)<\/main>/)[1].replace(/<[^>]*>/g, " ")
        .length > 350,
      p,
    );
    const t = h.match(/<title>(.*?)<\/title>/)[1];
    assert.ok(!titles.has(t));
    titles.add(t);
    const description = h.match(
      /<meta name="description" content="([^"]*)"/,
    )[1];
    assert.ok(
      !descriptions.has(description),
      `Duplicate description at ${p}: ${description}`,
    );
    descriptions.add(description);
    JSON.parse(
      h.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1],
    );
    assert.ok(h.includes('content="noindex,nofollow"'));
    assert.ok(h.includes('rel="canonical"'));
    assert.ok(!h.includes('href="#"'));
    assert.doesNotMatch(
      h,
      /543 kernel tests|4\.2%|Beta RC1|Ready-to-Manufacture|zero cloud IP leakage/i,
    );
  }
});
test("packaged media is reviewed and CSS font references resolve", () => {
  const files = readdirSync(OUTPUT_DIR, { recursive: true });
  const shippedJpegs = files
    .filter((f) => /\.jpe?g$/i.test(f))
    .map((f) => f.replace(/\\/g, "/"))
    .sort();
  // No JPEG reaches the build. The two brand wordmark JPEGs that used to be
  // the only exception were replaced on 2026-09-28 by WebP/PNG derivatives of
  // the owner-supplied artwork (scripts/derive-brand-logos.py), so the rule is
  // absolute now instead of carrying an exception list.
  assert.deepEqual(shippedJpegs, []);
  for (const file of files.filter((f) => f.endsWith(".css"))) {
    const css = readFileSync(`${OUTPUT_DIR}/` + file, "utf8");
    for (const [, url] of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      if (url.startsWith("data:")) continue;
      assert.ok(
        existsSync(
          url.startsWith("/")
            ? OUTPUT_DIR + url
            : resolve(dirname(`${OUTPUT_DIR}/` + file), url),
        ),
        file + " font " + url,
      );
    }
  }
  const ledger = JSON.parse(
    readFileSync("../../docs/website/evidence/media-manifest.json", "utf8"),
  );
  for (const entry of ledger) {
    // Provenance can describe an external generation record rather than a
    // repository file. In that case the published derivative is the local
    // artifact that must exist; repository paths still have to resolve.
    const localSource = entry.source.startsWith("apps/");
    const publishedArtifact = entry.mediaSrc
      ? "public" + entry.mediaSrc
      : undefined;
    assert.ok(
      localSource
        ? existsSync("../../" + entry.source)
        : publishedArtifact && existsSync(publishedArtifact),
      entry.id + " has a verified local source or published derivative",
    );
  }
});
test("ZylCode identity is a clean visitor-facing logo treatment", () => {
  const html = readFileSync(
    OUTPUT_DIR + "/products/zylcode/index.html",
    "utf8",
  );
  assert.match(html, /alt="ZylCode logo"/);
  const visibleText = html.replace(/<[^>]*>/g, " ");
  assert.doesNotMatch(
    visibleText,
    /owner-supplied|owner-selected|local candidate|placeholder|release evidence|claim matrix|provenance/i,
  );
});
/**
 * The assertion above is scoped to one page, and that scope is exactly why a
 * leak survived on another. `/videos/` rendered its caption straight from the
 * media ledger, so `version`, `knownLimitation` and `approvalOwner` put an
 * internal asset note, an internal document filename and a named individual on
 * a page a visitor can read. Nothing caught it, because the only banned-phrase
 * test ran against `/products/zylcode/`.
 *
 * So the vocabulary is asserted site-wide instead. Two deliberate exclusions:
 *
 * - `provenance` is NOT in this list. It is established domain vocabulary on
 *   this site — twenty visitor-facing instances meaning "the recorded origin of
 *   a claim" — and asserting against it here would fail on legitimate prose.
 *   The page-scoped test above keeps the stricter list, because that page is
 *   the one that previously leaked asset metadata.
 * - The list is the internal-process vocabulary, not a general profanity check.
 *   Adding a term here means it must never reach a visitor, so it is checked
 *   against every route rather than assumed.
 */
test("no route exposes internal process vocabulary", () => {
  const INTERNAL =
    /owner-supplied|owner-selected|local candidate|claim matrix|audit candidate|internal review pending|approvalOwner|PRIVATE_LOCAL_REVIEW|PROVISIONAL_LOCAL_RELEASE_CANDIDATE|MEDIA_PRODUCTION_BRIEF|MEDIA_PAGE_MATRIX/i;
  const leaks = [];
  for (const p of paths) {
    const html = readFileSync(OUTPUT_DIR + p + "index.html", "utf8");
    const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/);
    const visible = (main ? main[1] : html).replace(/<[^>]*>/g, " ");
    const hit = visible.match(INTERNAL);
    if (hit) leaks.push(`${p} -> "${hit[0]}"`);
  }
  assert.deepEqual(
    leaks,
    [],
    `internal vocabulary reached a visitor:\n  ${leaks.join("\n  ")}`,
  );
});
test("all internal links and asset references resolve to output", () => {
  for (const p of paths) {
    const h = readFileSync(OUTPUT_DIR + p + "index.html", "utf8");
    for (const [, target] of h.matchAll(/(?:href|src)="(\/[^"#?]*)[^\"]*"/g)) {
      assert.ok(
        existsSync(
          OUTPUT_DIR + target + (target.endsWith("/") ? "index.html" : ""),
        ),
        p + " -> " + target,
      );
    }
  }
});
/**
 * A heading is an anchor target and a navigation landmark. Two headings with the
 * same text on one page produce two identical anchors and an outline a screen
 * reader announces twice, which is an accessibility defect rather than a
 * cosmetic one.
 *
 * Found in the 2026-09-28 documentation audit: a page's short `concepts`
 * summary and its long-form section can name the same idea, so the heading is
 * rendered twice. Six documentation routes plus `/services/how-it-works/`
 * repeated a heading verbatim — nine headings in all. This gate exists so a
 * later content pass cannot reintroduce the collision silently.
 */
test("no route repeats a heading, so each heading text is a unique anchor", () => {
  const offenders = [];
  for (const p of paths) {
    const html = readFileSync(OUTPUT_DIR + p + "index.html", "utf8");
    const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/);
    if (!main) continue;
    const seen = new Map();
    for (const [, raw] of main[1].matchAll(
      /<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi,
    )) {
      const label = raw
        .replace(/<[^>]*>/g, " ")
        .replace(/&[a-z]+;|&#\d+;/gi, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (!label) continue;
      seen.set(label, (seen.get(label) ?? 0) + 1);
    }
    for (const [label, n] of seen)
      if (n > 1) offenders.push(`${p} -> "${label}" x${n}`);
  }
  assert.deepEqual(
    offenders,
    [],
    `duplicate heading text on a single route:\n  ${offenders.join("\n  ")}`,
  );
});
/**
 * The client hydrates from the payload embedded in each route's HTML rather
 * than importing the content modules — that import was 81% of the bundle. So a
 * missing, malformed or stale payload is a page that never becomes interactive.
 *
 * The invariant that matters is not "a payload exists" but "the payload agrees
 * with the HTML it sits in". React hydration compares the two; if they differ,
 * the page tears or silently drops interactive behaviour. Asserting the payload
 * title against the rendered `<h1>` is the cheapest way to catch drift, because
 * both come from the same `PageContent`.
 */
test("every route embeds a payload that matches its rendered HTML", () => {
  const seen = new Set();
  for (const p of paths) {
    const h = readFileSync(OUTPUT_DIR + p + "index.html", "utf8");
    const matches = [...h.matchAll(/id="zf-route-payload"/g)];
    assert.equal(matches.length, 1, `${p} must embed exactly one payload`);

    const raw = h.match(/id="zf-route-payload">([\s\S]*?)<\/script>/)[1];
    assert.ok(raw.length > 0, `${p} payload is empty`);

    let payload;
    assert.doesNotThrow(() => {
      payload = JSON.parse(raw);
    }, `${p} payload must be valid JSON`);

    assert.equal(payload.page.path, p, `${p} payload path mismatch`);
    assert.ok(payload.page.title, `${p} payload has no title`);
    assert.ok(
      Array.isArray(payload.page.sections),
      `${p} payload sections must be an array`,
    );
    // `sections` may legitimately be empty: the component-rendered routes
    // (home, /videos/, /resources/, /learn/, the docs articles and the Service
    // detail routes) carry their substance in their own component rather than
    // in sections. Deliberately not re-stating `customEditorialRoutes` here —
    // a duplicated routing table is a second source of truth that will drift.
    // `check:depth` is what guarantees visible text per route.
    assert.ok(
      payload.article === null || typeof payload.article === "object",
      `${p} payload article must be null or an object`,
    );

    // The home page renders `HomeRC2`, whose `<h1>` is authored in the
    // component rather than taken from `page.title`, so the strict equality
    // below cannot apply to it. It is still checked — more weakly, but not
    // vacuously. This exemption previously skipped the home page entirely,
    // which meant its `<h1>` and its payload title could describe two
    // different things with every gate green. The payload title must now
    // begin with the rendered `<h1>`'s leading sentence.
    const h1 = h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
    assert.ok(h1, `${p} has no <h1>`);
    if (p !== "/") {
      assert.equal(
        h1[1]
          .replace(/&amp;/g, "&")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"')
          .replace(/&#x27;/g, "'"),
        payload.page.title,
        `${p} rendered <h1> disagrees with its payload title`,
      );
    } else {
      const lead = h1[1]
        .replace(/<[^>]*>/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/\s+/g, " ")
        .trim()
        .split(".")[0];
      assert.ok(
        lead.length > 10,
        `home <h1> leading sentence is too short to check: "${lead}"`,
      );
      assert.ok(
        payload.page.title.startsWith(lead),
        `home payload title must begin with its <h1> ("${lead}"), got "${payload.page.title}"`,
      );
    }

    // A payload is per-route data, not a shared blob: two routes must not
    // serialise identically unless their content genuinely is identical.
    assert.ok(
      !seen.has(raw) || p === "/",
      `${p} payload is byte-identical to an earlier route`,
    );
    seen.add(raw);
  }
});
test("route-specific components are code-split, not shipped to every page", () => {
  const entry = readFileSync(`${OUTPUT_DIR}/index.html`, "utf8");
  const eager = [...entry.matchAll(/src="\/assets\/([^"]+)\.js"/g)].map(
    (m) => m[1],
  );
  assert.ok(eager.length > 0, "the entry document must load a script");
  // The content tree and the documentation corpus are the two heaviest chunks.
  // Neither may be reachable from the entry document, or every visitor pays for
  // content they did not ask for.
  for (const chunk of ["pages", "docs-articles"]) {
    assert.ok(
      !eager.some((name) => name.startsWith(chunk)),
      `${chunk} chunk must not be loaded by the entry document`,
    );
  }
});
/**
 * The client search index is generated from `pages` and consumed by the two
 * search surfaces. It is a derived artefact, so the thing worth asserting is
 * that it still agrees with what the site renders.
 *
 * The index exists because `SearchPage` and `AssistantShell` filter on three
 * strings per route. Importing `content/pages` for that cost those routes
 * 2,008 kB of JavaScript (measured 2026-09-28: `pages` 1,277 kB plus its
 * `docs-articles` dependency at 731 kB). If this index drifts from the
 * payloads, search silently returns stale titles — which is why the check
 * compares against the built HTML rather than against the content modules.
 */
test("the client search index matches every route's embedded payload", () => {
  const source = readFileSync("src/content/page-index.ts", "utf8");
  const field = /"((?:[^"\\]|\\.)*)"/;
  const entries = [
    ...source.matchAll(
      new RegExp(
        String.raw`\{\s*path:\s*${field.source},` +
          String.raw`\s*title:\s*${field.source},` +
          String.raw`\s*eyebrow:\s*${field.source},` +
          String.raw`\s*description:\s*${field.source},` +
          String.raw`\s*status:\s*(?:${field.source}|null),\s*\}`,
        "g",
      ),
    ),
  ].map((m) => ({
    path: JSON.parse('"' + m[1] + '"'),
    title: JSON.parse('"' + m[2] + '"'),
    eyebrow: JSON.parse('"' + m[3] + '"'),
    description: JSON.parse('"' + m[4] + '"'),
    status: m[5] === undefined ? null : JSON.parse('"' + m[5] + '"'),
  }));
  // Guard against a parse that silently matches nothing, which would make every
  // assertion below vacuous.
  assert.ok(
    entries.length > 100,
    `parsed only ${entries.length} entries from src/content/page-index.ts — ` +
      "either the generator's output shape changed or this parse broke",
  );
  const byPath = new Map(entries.map((e) => [e.path, e]));
  assert.equal(
    byPath.size,
    entries.length,
    "src/content/page-index.ts contains a duplicate path",
  );
  for (const p of paths) {
    const h = readFileSync(OUTPUT_DIR + p + "index.html", "utf8");
    const payload = JSON.parse(
      h.match(/id="zf-route-payload">([\s\S]*?)<\/script>/)[1],
    );
    const e = byPath.get(p);
    assert.ok(
      e,
      `${p} renders but is missing from the client search index — ` +
        "run `node scripts/gen-page-index.mjs`",
    );
    for (const f of ["title", "eyebrow", "description"]) {
      assert.equal(
        e[f],
        payload.page[f],
        `${p} search-index ${f} disagrees with the rendered payload`,
      );
    }
  }
});
/**
 * The regression guard for the split above.
 *
 * It is expressed as an **eager byte budget** rather than as "must not import
 * the `pages` chunk", because that chunk no longer exists — the split removed
 * it from the client build entirely. Naming a chunk that is gone would be a
 * check that can never fail, and naming a size is a check that fails the moment
 * the corpus creeps back in through any route.
 *
 * Measured 2026-09-28 (entry `index` = 198.3 kB, shared by every route):
 *
 *   Discovery (search/gallery/faq/compare)  eager 257.2 kB  budget 400 kB
 *   AssistantShell (/assistant/)            eager 239.9 kB  budget 400 kB
 *
 * Before the split the same two routes paid ~2,266 kB, because `pages`
 * (1,277 kB) and its `docs-articles` dependency (731 kB) entered their graph.
 */
test("the search surfaces stay within their eager byte budget", () => {
  const assets = `${OUTPUT_DIR}/assets`;
  const chunks = readdirSync(assets).filter((f) => f.endsWith(".js"));
  /** Static edges only. `import("./x")` is deferred and must not be counted. */
  const staticDeps = (f) => {
    const src = readFileSync(resolve(assets, f), "utf8");
    return [
      ...new Set(
        [...src.matchAll(/from"\.\/([A-Za-z0-9_.-]+\.js)"/g)].map((m) => m[1]),
      ),
    ];
  };
  const closure = (start) => {
    const seen = new Set([start]);
    const stack = [start];
    while (stack.length)
      for (const d of staticDeps(stack.pop()))
        if (!seen.has(d)) {
          seen.add(d);
          stack.push(d);
        }
    return seen;
  };
  const budget = 400 * 1024;
  const surfaces = chunks.filter(
    (f) => f.startsWith("Discovery-") || f.startsWith("AssistantShell-"),
  );
  // A rename would otherwise make this pass by finding nothing to check.
  assert.equal(
    surfaces.length,
    2,
    `expected exactly one Discovery and one AssistantShell chunk, found ${surfaces.length} — ` +
      "if the modules were renamed, update this check rather than deleting it",
  );
  const indexChunk = chunks.find((f) => f.startsWith("page-index-"));
  assert.ok(
    indexChunk,
    "the generated page-index chunk is missing — the search surfaces cannot " +
      "be reading the split index",
  );
  for (const chunk of surfaces) {
    const c = closure(chunk);
    assert.ok(
      c.has(indexChunk),
      `${chunk} does not use the generated search index`,
    );
    const bytes = [...c].reduce(
      (a, f) => a + statSync(resolve(assets, f)).size,
      0,
    );
    assert.ok(
      bytes <= budget,
      `${chunk} eagerly loads ${(bytes / 1024).toFixed(1)} kB, over the ` +
        `${budget / 1024} kB budget — the content corpus has re-entered a ` +
        `search route. Chunks: ${[...c].sort().join(", ")}`,
    );
  }
});
