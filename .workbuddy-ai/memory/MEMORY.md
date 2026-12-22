# ZylForge Website — durable notes

Dated detail lives in `2026-09-*.md` beside this file. This file holds only what must survive.

## Build & gates
- Site `apps/web` (`C:\Projects\zylforge-web-build`, branch `feat/zylforge-web-v1`); product repo
  `C:\Projects\zylforge-mr` is read-only for website work — never merge.
- `npm run build` = clean-dist → check-media → tsc -b → vite build → ssr build → prerender.
  **134 prerendered routes.** Never pipe the build to `head`/`tail` (SIGPIPE → partial `dist`).
- **Never trust `dist/`** — rebuild first. Gate set: `typecheck`, `test:static`, `test:unit`,
  `check:media`, `check:docs`, `format:check`, `check:depth`, `test:browser`.
- `test:browser` **stops at its first failure** and starts no server — `node scripts/serve-dist.mjs`
  must already listen on 4174. Stop it before rebuilding. **Never verify a preview by status code**
  (an SPA returns 200 for every path) — assert on content.

## Environment limits (this machine)
- **npm wrapper intermittently blocked**; invoke gates with the bundled node:
  `C:/Users/MBARIESERVICESLTD/.workbuddy-ai/binaries/node/versions/22.22.2-3/node.exe`.
  Bundled python: `.../python/versions/3.13.12/python.exe`.
- **Node cannot spawn any child process** (`EBUSY`, including `process.execPath`). Any gate that
  shells out must report **NOT RUN**, never PASS. Do the work in-process instead.
- **Directory `renameSync` is blocked (`EPERM`)**, so `clean-dist.mjs` cannot move `dist/` aside;
  builds run in place (`emptyOutDir: false`) and stale hashed chunks are pruned manually.
- `/tmp` differs between bash and node (node → `C:\tmp`); use project-relative temp paths.
- Build logs carry ANSI codes; strip with `sed 's/\x1b\[[0-9;]*m//g'`. PowerShell output is swallowed — use bash.

## Browser gate traps (`scripts/verify-browser.cjs`)
- **Never assert on a CSS-module class name** (`styles.draft` → `_draft_hash`): the locator never
  matches and the assertion passes vacuously. Use a real `id`.
- `getByLabel(x, {exact:true})` returns 0 for a `<label>` that **wraps** a `<select>`; give the control
  an explicit `aria-label`. The sweep asserts every `<select>` has an accessible name.
- `body.style.zoom` does not shrink `innerWidth`; test reflow by halving the viewport.
- **Never hardcode an asset filename in `route(...).abort()`** — read the `src` off the page, or the
  check fails while testing nothing.

## SSR & bundle (fixed 2026-09-26 — do not regress)
- **Entry ~197 kB / gzip 62 kB** (was 1,553 kB; content modules were 81% of it).
- `prerender.mjs` embeds route data as `<script id="zf-route-payload">`; `main.tsx` reads it, `App.tsx`
  takes `page`/`article`/`relatedDocs` as **props** and must never import `content/pages`. Route
  components are lazy (`src/site/lazyRoutes.ts`) — required, because `Discovery` and `AssistantShell`
  both import `content/pages`. Content growth now lands in the lazy chunk, not the entry.
- **`renderToStaticMarkup` cannot resolve a Suspense boundary** — it emits the fallback and strips the
  route, collapsing `check:depth`. `entry-server.tsx` uses `renderToPipeableStream` + `onAllReady`;
  `render` is async. **`check:depth` is the regression signal for this path.**
- `verify-static.mjs` guards: payload title == rendered `<h1>`; `pages`/`docs-articles` chunks not
  reachable from the entry document; client search index matches every route's payload; search surfaces
  stay inside a 400 kB eager budget. `gen-page-index.mjs` emits `src/content/page-index.ts` (134 entries,
  Prettier-shaped; `--check` mode).
- A prerendered `<img>` that fails **before hydration** never fires `onError`; re-check
  `img.complete && img.naturalWidth === 0` on mount. Never issue parallel `Edit` calls on one file.

## Content architecture
- **Depth content lives in `src/content/depth/*.ts` and overrides the generated stub for the same
  path**; a depth path with no stub becomes a new route. Never rewrite `rc2Pages.ts`/`information.ts`.
- **`customEditorialRoutes` in `App.tsx` suppresses the generic section renderer** — a route listed
  there silently discards authored `sections`. Only `/products/zylforge-engineering/` remains.
- `PageSection`: `body`, optional `paragraphs`, `items` (plain text), `links` (child routes, **not
  filtered** — each must be a built route or the static gate fails).
- Docs: 64 topics, `PUBLISHED_DOC_SLUGS` publishes 48. Publishing needs **two** edits — prose in
  `depth/docs*.ts` **and** the slug; publication follows `status`, so `CONCEPT`/`PLANNED` publish and
  `SCAFFOLD`/`BLOCKED` do not. 16 stay unpublished. `depth/docs.ts` spreads family modules.
- A non-doc page also needs a `conceptByPath` entry in `Media.tsx` and a `Layout.tsx` hand-edit; both
  are unenforced — that produced 19 orphan routes.

## Media
- Four mechanisms: `PageMedia` (`conceptByPath`, 22 routes), `PageFigure` (11), `PAGE_MOTION` in
  `App.tsx` + `JobPackBuilder` (`InlineMotion`), and the ambient layer.
- `src/content/motion-manifest.ts` mirrors `docs/website/evidence/motion-manifest.json` (7 clips).
  `verdict` is a hard placement constraint. `productionEligibility` is **false for every clip**:
  rights unresolved, local RC only. **All 7 clips are placed** (fixed 2026-09-28).
- Ambient: `AmbientBackground` (video on 9 routes, 4 full-bleed) + `EngineeringField` (canvas, **0
  network bytes**, runs on 71 of 134 routes).
- **`PAGE_MOTION` copy lives in `App.tsx`, so it is entry-bundle copy** — keep that block small.
- **Media reproducibility (2026-09-28).** `check-media.mjs` parses the published set from
  `prerender.mjs`, asserts published exist on disk, are referenced, ship, and are **not git-ignored**
  (ignore decision computed **in-process** from rule text — git cannot spawn). Measured: **94 files on
  disk, 55 published, only 8 published tracked, 47 untracked, 32 ignored, ≈130 MB ignored.** Policy:
  `docs/media/MEDIA_REPRODUCIBILITY_POLICY.md`. **A fresh clone cannot rebuild the site** — unfixed.
- `docs/media/MEDIA_PAGE_MATRIX.md` = placement/intake; `MEDIA_GENERATION_BRIEFS.md` = briefs.
  `verify-docs.mjs` gates both: ≥80 distinct route rows (actual 86) and every registered clip must have
  a structural call site. **Never assert a bare `id="x"` token** — `HomeRC2.tsx`'s `<h2 id="zylcode">`
  satisfied a first version and made it vacuous.

## Claims & governance
- Page claims `UNVERIFIED | PLANNED | PREVIEW`; docs `CONCEPT | SCAFFOLD | BLOCKED | PLANNED`. Never
  upgrade a status from code existing, a test file being present, or a UI rendering.
- `docs/website/PUBLIC_CLAIM_MATRIX.md`: the 2026-09-17 ledger is **frozen** (28 rows). The 2026-09-28
  continuation (CLM-029…041) uses capability classes plus `AVAILABLE HUMAN SERVICE` for the job-pack
  row only; a continuation class must also be declared in the vocabulary table.
- **`RUNTIME_VERIFIED` may never be inferred from `IMPLEMENTED`, `TESTED` or `UI_WIRED`.**
  **Never publish a test count** — two 2026-09-27 records disagree (868 vs 793).
- Product truth 2026-09-27 (`zylforge-mr` @ `49c5abe`): CAD-009/SYS-001 ACCEPTED; CAD-003/CAD-013
  DEVELOPING, installed runtime unverified; CAD-013 planar-face attachment NOT implemented.
- **Anything rendered from a manifest is visitor-facing** — `verify-static.mjs` tests every `<main>` for
  internal process vocabulary. `provenance` is *not* banned — it is established visitor vocabulary.
- `ZYLFORGE_WEBSITE_REQUIREMENTS.md`: 2,000-word visible-`<main>` floor, exempting `/404/` and the two
  owner-maintained product pages. `check:depth` **PASSES**; may fold into `test:static`.
  `RC2_HANDOVER_*` are read-only snapshots — append a dated delta, never edit their measurements.
- **Route ledger / IA (2026-09-28).** `docs/website/ROUTE_LEDGER_2026-09-28.md` (134 rows) and
  `INFORMATION_ARCHITECTURE_RECONCILIATION_2026-09-28.md`. Open: `/platform/` vs `/products/platform/`
  duplication (`OWNER_INPUT_REQUIRED`, nothing deleted); `/accessibility/` and `/company/team/` are
  genuinely orphaned. 26 legacy redirects are unenforceable on a static host — **none added**.

## The standing rule (owner, 2026-09-29) — do not break this
- **The website may not infer a capability from engineering source changes** — not from a diff, not
  from a passing test, not from an implementation existing. Only from *runtime* evidence supplied and
  approved. A Wave C commit landing is **not** a reason to reword a sentence on the site.
- **The website stays private.** Prepared SEO ≠ publication-ready. `noindex,nofollow` and
  `robots.txt Disallow: /` stay. Verified 2026-09-29: nothing staged, both blocks intact.
- **Green tests are not a reason to commit or push this wave.** Deliberately unresolved owner decisions
  and the media/provenance position travel with it.
- **Engineering (`C:\Projects\zylforge-mr`) and the website are separate tracks.**
- Product truth is **pinned to an engineering commit** — currently `feaf8f3` (Wave B). Re-reconciliation
  is required before Wave D, and before any change to a published capability statement.
- Method for this is the `website-claim-reconciliation` skill. The last reconciliation is
  `docs/website/PRODUCT_TRUTH_RECONCILIATION_WAVE_B_2026-09-28.md` (§8 records the owner decisions).

## Brand assets (owner-supplied 2026-09-28) — detail in `2026-09-28.md`
- **Never redraw a mark** — crop, key and resize only; `scripts/derive-brand-logos.py` is re-runnable
  from `…\OneDrive\Documents\Zylvex-Company-Docs`.
- **Keying works for saturated marks, fails for metallic wordmarks.** Rule: **present each asset on a
  ground matching its own artwork** — ZylForge dark-ground, Zylvex/ZylCode white-ground
  (`.identity-on-light`); on `precision` ZylForge is a plate swapped via `[data-theme="precision"]`.
  **Identity panels follow the artwork, not the theme.** Every gate was green while dark-ground residue
  showed as grey haze — only a screenshot caught it.
- **A screenshot whose theme is not asserted is not evidence** — an invalid `zf-theme` falls back to
  `matchMedia`, and Playwright's default `colorScheme` is light.
- No JPEG reaches the build (`shippedJpegs` asserted empty). In `media-manifest.ts`, `source` must be a
  **bare repo path** when it starts with `apps/`.

## Owner decisions still open (2026-09-28)
- Home `<h1>`: brief suggests `ENGINEERING FROM INTENT TO EXECUTION`; not silently applied.
- Eight themes: the brief's "six production themes" is conditional and unresolved.
- Media policy: 47 published-but-untracked assets; whether to commit the derivatives or add a
  deterministic regeneration step. **Not committed, not pushed.**
