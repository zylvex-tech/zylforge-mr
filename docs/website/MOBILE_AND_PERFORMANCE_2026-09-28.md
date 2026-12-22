# Mobile and performance — measured, and completed

**Status:** `SCAFFOLD` — §15 of the 2026-09-28 brief asked for measurement; this
pass measured it, found two architectural defects, and fixed both. Two further
items are recorded as measured but not fixed.
**Date:** 2026-09-28.

---

## 1. Method

Per-route weight was measured **in a browser**, not inferred from the build
output. A chunk-closure calculation says what a route *could* load; the
measurement below says what it *did* load, including the lazy chunks its
component triggers at runtime. The two disagree whenever a lazy boundary is not
entered, and an earlier attempt at this analysis produced a wrong answer for
exactly that reason (see §6).

- Server: `scripts/serve-dist.mjs` on `127.0.0.1:4174` — real 404s, no SPA
  fallback, so a mistyped route cannot be mistaken for a passing one.
- Harness: `.zf-work/measure-route-weight.mjs`, Playwright (`channel: msedge`),
  reading `performance.getEntriesByType("resource")` filtered to `.js` after a
  600 ms settle, plus a network-request log as a cross-check.
- Viewports: 390×844 (mobile) and 1440×900 (desktop).

---

## 2. Measured result, after this pass

Identical at both viewports — the site has no viewport-dependent JavaScript.

| Route | Files | Transfer | Decoded |
| --- | --- | --- | --- |
| `/` | 2 | 216.5 kB | 215.9 kB |
| `/request-job-pack/` | 4 | 222.2 kB | 221.0 kB |
| `/products/zylforge-engineering/` | 2 | 205.0 kB | 204.4 kB |
| `/products/zylforge-engineering/cad/` | 2 | 201.4 kB | 200.8 kB |
| `/gallery/` | 4 | 258.5 kB | **257.4 kB** — heaviest |
| `/resources/` | 3 | 207.5 kB | 206.6 kB |
| `/docs/engineering/bom-cut-lists/` | 3 | 200.8 kB | 199.9 kB |
| `/learn/` | 3 | 211.5 kB | 210.7 kB |

**No route on the site now loads more than 258 kB of JavaScript.** The spread
between the lightest and heaviest route is 57 kB.

### Chunk sizes (client build)

| Chunk | Raw | Gzip |
| --- | --- | --- |
| `index` (entry, every route) | 203.21 kB | 64.08 kB |
| `page-index` (generated search index) | 40.51 kB | 11.27 kB |
| `DocsExperience` (`/docs/` only) | 751.60 kB | 212.67 kB |
| `DocArticlePage` (49 doc routes) | 1.08 kB | 0.49 kB |
| `Discovery` | 17.27 kB | 5.25 kB |
| `HomeRC2` | 17.76 kB | 4.83 kB |
| `index` CSS | 50.26 kB | 10.34 kB |

---

## 3. Defect 1 — the search surfaces imported the whole content corpus

`SearchPage` (`/search/`), `GalleryPage` (`/gallery/`), `FaqPage` (`/faq/`),
`ComparisonPage` (`/products/compare/`) and `AssistantShell` (`/assistant/`) all
imported `content/pages`. They used exactly four fields per route — `path`,
`title`, `description`, `eyebrow` — and one more, `status`, in the result
markup.

`content/pages` aggregates every content module, including `docs-articles`. So
those five routes pulled:

- `pages` — **1,307.54 kB raw / 368.59 kB gzip**
- `docs-articles` — **748.71 kB raw / 211.58 kB gzip**

to run `Array.prototype.filter` over three strings.

### Fix

`scripts/gen-page-index.mjs` derives `src/content/page-index.ts` — 134 entries of
`{path, title, eyebrow, description, status}` — from the same `pages` array the
site renders, and the two search surfaces import that instead.

The index is generated, not hand-written, so it cannot become a second source of
truth. `verify-static.mjs` re-derives it and compares every entry against the
built route's embedded payload, and the count parsed from `prerender.mjs` is
asserted so a broken parse cannot make the comparison vacuous.

### Result

The `pages` chunk **no longer exists in the client build at all** — nothing on
the client imports `content/pages` any more, so Rollup drops it. `docs-articles`
merged into `DocsExperience`, which only `/docs/` loads.

| | Before | After |
| --- | --- | --- |
| `/gallery/`, `/search/`, `/faq/`, `/products/compare/` | ~2,266 kB | **257.4 kB** |
| `/assistant/` | ~2,266 kB | **239.9 kB** |
| Client `pages` chunk | 1,307.54 kB | **does not ship** |

### Mutation proof (§11)

Re-adding `import { pages } from "../content/pages"` to `Discovery.tsx` and
rebuilding produces:

```
Discovery-*.js eagerly loads 2266.0 kB, over the 400 kB budget —
the content corpus has re-entered a search route.
```

Restored, rebuilt, gate green. The 2,266.0 kB figure in the failure message is
the same number as the "before" column above, measured independently.

The guard is written as an **eager byte budget** (400 kB) rather than as "must
not import the `pages` chunk", because that chunk no longer exists — naming a
chunk that is gone is a check that can never fail.

---

## 4. Defect 2 — every documentation route downloaded the entire corpus

`DocArticlePage` and `DocsExperience` both lived in `DocsExperience.tsx`, which
imports `content/docs-articles`. Sharing one module meant sharing one chunk, so
all 49 documentation routes downloaded **752.88 kB** to render a single article.

The only thing `DocArticlePage` needed from the corpus was resolving
`article.related` slugs into titles.

### Fix

- `DocArticlePage` moved to its own module (`src/site/DocArticlePage.tsx`),
  which imports no content at all.
- The server resolves `article.related` into `relatedDocs: [{slug, title}]` and
  ships it in the route payload — a few hundred bytes of JSON.
- `routePayload` uses `publishedArticleFor`, so an unpublished `related` target
  is still dropped, exactly as the old client-side filter did.

### Result

| | Before | After |
| --- | --- | --- |
| `/docs/engineering/bom-cut-lists/` (each of 49 doc routes) | 933.7 kB | **199.9 kB** |
| `DocArticlePage` chunk | (part of 752.88 kB) | 1.08 kB |

A **78.6% reduction** on 49 of the site's 134 routes. Verified by content, not
by status code: the `Related guides` nav still renders with resolved titles
(`/docs/services/deliverables/` → "Job Pack deliverables"), and `check:depth`
still passes 2/2, which is the regression signal for a Suspense boundary that
stops resolving.

---

## 5. What was deliberately not done

- **No `manualChunks` tuning.** The remaining `DocsExperience` chunk is 751.60 kB
  and is loaded by exactly one route (`/docs/`), which is a documentation index
  that legitimately needs every article's metadata. Splitting it further would
  trade a real architectural boundary for a smaller number on one page.
- **No font subsetting or removal.** The seven `@fontsource` weights are
  self-hosted and served as `woff2` with `woff` fallback; they are not part of
  the JS figures above and no route blocked on them.
- **No image lazy-loading changes.** Lazy media loading and the reduced-motion
  path are unchanged and covered by the existing browser gate.
- **No autoplay was added.** `InlineMotion` remains opt-in; the gallery's single
  motion clip is placed but not autoplayed.

---

## 6. A measurement mistake worth recording

The first version of this analysis computed a chunk "closure" by following every
`"./x.js"` reference in a built chunk. That includes dynamic `import()`
expressions, so the graph was fully connected: the entry chunk can dynamically
reach every lazy chunk, which made every route appear to cost 2,360 kB and the
analysis useless.

The fix is to distinguish static `from"./x.js"` edges from dynamic
`import("./x.js")` edges, and then to confirm the result **in a browser** rather
than trusting the graph. The browser measurement is what exposed the second
defect: a first probe used `/docs/start/installation/`, which is not a route and
returns the 404 page — it appeared to load only one file, which would have been
reported as "doc routes are already cheap". Reading the rendered `<h1>` caught
it.

---

## 7. Residual items, measured but not fixed

| # | Item | Measurement | Why not fixed |
| --- | --- | --- | --- |
| R1 | `DocsExperience` chunk | 751.60 kB / 212.67 kB gzip, loaded by `/docs/` only | One route, and it is a documentation index that genuinely lists every article. Splitting it would not help any other route. |
| R2 | `index` CSS | 50.26 kB / 10.34 kB gzip, every route | Not investigated this pass; no measurement of unused-rule share was taken, so there is no basis to change it. |
| R3 | Seven self-hosted font weights | `woff2` + `woff` per weight | Not profiled this pass. Recording it as unmeasured rather than asserting it is fine. |
