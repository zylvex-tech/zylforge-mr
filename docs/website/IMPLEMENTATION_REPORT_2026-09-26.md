# ZylForge.com — Implementation Report

**Date:** 2026-09-26
**Repository:** `C:\Projects\zylforge-web-build`
**Branch:** `feat/zylforge-web-v1` · **HEAD:** `0c73642` (unchanged — nothing committed)
**Baseline read:** `docs/website/BASELINE_REPORT_2026-09-26.md`
**Mode:** private review candidate. `noindex, nofollow` retained. Nothing deployed, published,
pushed, merged, redirected or indexed. No DNS, cPanel, form endpoint or live enquiry was touched.
No file in the ZylForge or ZylCode source repositories was modified.

---

## 0. Status in one line

**Phases 1–3 of the ten-phase mandate are complete and independently verified. Phases 4–10 have
not been started.** This report therefore describes a genuine, measured increment — not a finished
website — and the completion requirements in the brief are **not yet met**.

---

## 1. What changed, by phase

### Phase 1 — client bundle (complete)

**Measured before touching anything.** A throwaway build with chunk splitting revealed that the
content modules were **1,260.03 kB of the 1,552 kB bundle — 81%**. Every route shipped every
article's prose to every visitor.

Two changes, both required:

1. **Route payload.** The server resolves `{page, article}` once per route and embeds it in the
   HTML as `<script type="application/json" id="zf-route-payload">`. The client reads it from the
   DOM instead of importing `content/pages`.
2. **Lazy route components.** `Discovery` and `AssistantShell` both import `content/pages`, so the
   payload change alone was not sufficient — those components had to be split behind
   `React.lazy`.

**Trap hit and solved.** `renderToStaticMarkup` cannot resolve a Suspense boundary: it emits the
fallback, which here is `null`, silently stripping page content while the build still succeeds. The
server now uses `renderToPipeableStream` + `onAllReady`, and `render` became async. (React 18.3.1's
Node build has no `renderToReadableStream`.) That this did not go unnoticed is checked by the depth
floor: it stayed at 77 routes at floor, proving no content was stripped.

| | Raw | Gzip |
|---|---:|---:|
| Before | 1,553.08 kB | 437.32 kB |
| After Phase 1 | 197.53 kB | 62.29 kB |
| After Phase 3 | **197.19 kB** | **62.26 kB** |

**−87.3% raw, −85.8% gzip on the entry chunk.**

### Phase 2 — the 18 shallow routes (complete)

**Root cause found, not guessed.** `App.tsx` held a `customEditorialRoutes` `Set` whose members
**suppress the generic section renderer**. Authored `sections` on those 18 routes were silently
discarded — that is how they sat at 153–942 words while depth content existed for them.

Fix: author depth content *and* retire the route from the set. **18 entries → 1**
(`/products/zylforge-engineering/`, owner-exempt).

Result: **95 of 98 routes at the floor**; the only three below are exactly the three owner-exempt
routes (`/404/` 105, `/products/zylcode/` 263, `/products/zylforge-engineering/` 583).

### Phase 3 — documentation expansion (complete)

**Scope was measured, not assumed.** `docs-articles.ts` holds 64 topics; `PUBLISHED_DOC_SLUGS`
published 17. Of the 47 unpublished, **31 are authorable** (`CONCEPT`/`PLANNED`) and 16 are not
(9 `SCAFFOLD`, 7 `BLOCKED`). The 31 "written" articles averaged only ~93 words — they were sketches.
Phase 3 was therefore ~62,000 words of authoring, not a slug flip.

**Authored all 31** as six new depth modules (6,147 lines). Each article carries 11–13 sections of
`body` + 3 paragraphs + 3–5 bullets, and a closing section with links. Verified independently:
31/31 slugs present, zero missing or duplicate, zero prohibited vocabulary, and **zero duplicated
prose across 2,394 long strings** (checked against the existing published corpus as well).

`depth/docs.ts` now keeps the original 17 as `publishedDocSections` and **spreads the six family
modules** over it, so a family can be reviewed as a unit and the two authoring passes stay
distinguishable.

**Routes: 98 → 129. Docs routes: 18 → 49.** The ~470 kB of new prose landed entirely in the lazy
chunks — the entry chunk did not move (197.53 → 197.19 kB), which is the Phase 1 fix still working.

### Compliance fix found during Phase 3 (complete)

`VideosIndex.tsx` rendered `film.version`, `film.knownLimitation` and `film.approvalOwner` straight
from the media ledger. That put **"owner-supplied master"**, the internal filename
**`MEDIA_PRODUCTION_BRIEF.md`**, and **a named individual** on a page any visitor could read.

It survived because the only banned-phrase test in `verify-static.mjs` was scoped to
`/products/zylcode/`. Fixed at source (manifest wording), in the component (`approvalOwner` is no
longer rendered — a person's name belongs in the ledger, not on a page), and **in the gate**: a new
site-wide test sweeps every route's `<main>` text. It was **proved to bite before being trusted** —
run against the still-leaky build it reported exactly `/videos/ -> "owner-supplied"` — and only then
was the build made green.

Also removed: `owner-supplied`/`owner reports` in `docs-articles.ts` and `depth/docs.ts`, and
`claim matrix` in `docs-articles.ts` and `depth/template-cluster.ts`.

**Deliberate non-change.** The word `provenance` was **not** mass-replaced. It is established domain
vocabulary on this site — 20 visitor-facing instances meaning "the recorded origin of a claim",
including on already-published routes. The brief bans *internal* provenance, not the domain term.
The page-scoped test keeps the stricter list. This is a judgement call and is flagged for the owner.

---

## 2. Files changed

**New — content modules (10)**

```
apps/web/src/content/route-payload.ts
apps/web/src/content/depth/docs-engineering-core.ts        (5 articles)
apps/web/src/content/depth/docs-engineering-downstream.ts  (4 articles)
apps/web/src/content/depth/docs-developers.ts              (6 articles)
apps/web/src/content/depth/docs-platform.ts                (5 articles)
apps/web/src/content/depth/docs-zylcode-learn.ts           (6 articles)
apps/web/src/content/depth/docs-governance-aeri.ts         (5 articles)
apps/web/src/site/lazyRoutes.ts
docs/website/BASELINE_REPORT_2026-09-26.md
docs/website/STATUS_MAPPING.md
```

**New — evidence**

```
docs/website/evidence/BROWSER_CHECK_OUTPUT_2026-09-26.txt
```

**Modified — application (11)**

```
apps/web/src/App.tsx                      page/article are now props; EditorialSections extracted;
                                          customEditorialRoutes 18 -> 1
apps/web/src/entry-server.tsx             streaming render; exports routePayload
apps/web/src/main.tsx                     reads the embedded payload
apps/web/src/content/depth/docs.ts        spreads six family modules
apps/web/src/content/docs-articles.ts     PUBLISHED_DOC_SLUGS 17 -> 48; status-driven comment
apps/web/src/content/media-manifest.ts    removed internal wording from a published caption
apps/web/src/content/depth/template-cluster.ts  removed "claim matrix"
apps/web/src/site/VideosIndex.tsx         no longer renders approvalOwner
apps/web/index.html                       payload placeholder
apps/web/scripts/prerender.mjs            injects the payload; awaits render
apps/web/scripts/verify-static.mjs        +1 site-wide vocabulary test; +depth gate
apps/web/package.json                     test:static includes verify-depth.mjs
```

Phase 2's modules (`depth/service-routes.ts`, `learn-routes.ts`, `resource-routes.ts`, `home.ts`)
and `depth/index.ts` were also changed and are recorded in the workspace log.

---

## 3. Routes

| | Before | After |
|---|---:|---:|
| Prerendered routes | 98 | **129** |
| Sitemap URLs | 97 | **128** |
| `/docs/` routes | 18 | **49** |
| Routes at the 2,000-word floor | 95 | **126** |
| Exempt from the floor | 3 | 3 |

Routes by namespace after the change: `/docs/` 49 · `/products/` 14 · `/learn/` 13 · `/solutions/` 8
· `/services/` 7 · `/aeri/` 5 · `/legal/` 4 · `/company/` 3 · 27 single-route namespaces · `/404/`.

**Routes added (31)** — all `/docs/`, all previously authored but unrouted:

`engineering/{workspaces,sketching,assemblies,materials,drawings,bom-cut-lists,reports,import-export,ai-assistant}/`
· `developers/{,mcp,daemon,local-api,ipc,file-formats}/`
· `evidence/{,claim-status,test-methods,known-limitations}/`
· `zylcode/{agents,providers,security}/` · `learn/{ios,content-model,ai-tutor}/`
· `start/what-is-zylforge/` · `security/` · `support/{,report-a-bug}/` · `glossary/` · `aeri/`

**Routes deferred (16) — deliberately not published.** Every one needs evidence that does not exist:
a released version, an install capture, a platform requirement or a versioned contract. Publishing
them would be exactly the empty-scaffold defect the brief forbids.

| Route | Status | Why it stays unpublished |
|---|---|---|
| `/docs/start/system-requirements/` | `BLOCKED` | requires a release to state requirements for |
| `/docs/start/install-desktop/` | `BLOCKED` | an install procedure for unreleased software is invented procedure |
| `/docs/start/first-project/` | `BLOCKED` | depends on an install that does not exist |
| `/docs/releases/` and `{,desktop,android,ios}/` | `BLOCKED` | no release, so no version history to record |
| `/docs/developers/schemas/` | `SCAFFOLD` | no finalised schema |
| `/docs/developers/examples/` | `SCAFFOLD` | runnable examples need a published API |
| `/docs/developers/changelog/` | `SCAFFOLD` | a changelog needs releases |
| `/docs/start/` | `SCAFFOLD` | index for the two blocked topics above |
| `/docs/engineering/troubleshooting/` | `SCAFFOLD` | troubleshooting needs a build to troubleshoot |
| `/docs/zylcode/getting-started/` | `SCAFFOLD` | needs an install |
| `/docs/zylcode/tools/` | `SCAFFOLD` | needs a verified tool catalogue |
| `/docs/learn/accessibility/` | `SCAFFOLD` | reserved topic, guide unwritten |
| `/docs/support/troubleshooting/` | `SCAFFOLD` | reserved topic, guide unwritten |

---

## 4. Depth floor

Measured from built HTML by `scripts/verify-depth.mjs`, which counts whitespace-delimited tokens
containing a letter or digit inside `<main>`.

| | Before | After |
|---|---:|---:|
| Routes measured | 98 | 129 |
| At or above 2,000 words | 95 | **126** |
| Below (all three owner-exempt) | 3 | 3 |
| Minimum across `/docs/` | 2,122 | 2,122 |
| Maximum across `/docs/` | 2,668 | 3,295 |

The 31 new articles measure **2,206–2,829 words**. Gate result: `check:depth` **2/2 pass**.

---

## 5. Bundle

| Chunk | Before | After |
|---|---:|---:|
| Entry (`index-*.js`) | 1,553.08 kB | **197.19 kB** (62.26 kB gzip) |
| Lazy `docs-articles` | — | 748.71 kB |
| Lazy `pages` | 944.60 kB | 1,214.24 kB |

Total JS on disk is 2,248.66 kB across 20 files, but a visitor downloads only the entry chunk plus
the chunks the route they asked for needs. **Entry size is now decoupled from content size**: 470 kB
of new prose moved the entry chunk by −0.34 kB.

---

## 6. Gates — exact results

| Gate | Result |
|---|---|
| `npm run build` | **PASS** — 129 routes prerendered |
| `npm run typecheck` | **PASS** — `tsc -b` clean |
| `npm run test:static` | **PASS — 10/10** |
| `npm run test:unit` | **PASS — 4/4** |
| `npm run check:media` | **PASS** |
| `npm run check:docs` | **PASS** — 6 documents, 49 local links, 4 asset records, 28 claim rows |
| `npm run format:check` | **PASS** — all files match Prettier |
| `npm run check:depth` | **PASS — 2/2** |
| `npm run test:browser` | **PASS** |

`test:static`'s 10 tests include the three that matter most here: **"all internal links and asset
references resolve to output"** (every `href`/`src` on all 129 routes), **"every route embeds a
payload that matches its rendered HTML"**, and the new **"no route exposes internal process
vocabulary"**.

---

## 7. Browser verification

Run against the built output via `scripts/serve-dist.mjs` on port 4174. Raw output:
`docs/website/evidence/BROWSER_CHECK_OUTPUT_2026-09-26.txt`.

| | Result |
|---|---|
| Routes swept | **129** |
| Widths | 320, 360, 390, 430, 768, 1024, 1440, 1920 |
| **Responsive cases** | **1,032** (was 784) |
| Themes exercised | 8 — zylforge, forge, precision, blueprint, alloy, field, midnight, ocean |
| Interaction checks | 14 |
| Console / hydration errors | **0** |

Lowest measured contrast across all eight themes: **5.17** (button, `precision`) — above WCAG AA
4.5:1. Lowest body-text contrast 10.69 (`alloy`); lowest muted-text contrast 5.47 (`alloy`).

Interaction checks that passed include: mega-menu keyboard open / Escape-close-and-refocus /
click-outside; compact menu at 768 px; required-field validation and stale-draft invalidation on the
quote form; the Job Pack draft requiring a name and valid email and being discarded when an input
changes; **substantive content and native navigation with JavaScript disabled**; the no-JS form
staying disabled to prevent native GET submission; webfont and wordmark failure fallbacks; reduced
motion disabling smooth scroll; 200% reflow checked as a halved viewport; storage-blocked fallback;
explicit theme overriding a later system-colour change; and a useful 404 page.

---

## 8. Media

**No media was added in Phases 1–3, and none was removed.** The site still has **89 media files
across 12 directories with zero `REAL_PRODUCT` captures** — unchanged from the baseline. Every
product-looking image on the site remains editorial or generated concept art, labelled as such.

One media-record change: the `brand-film-web` ledger entry's `version` and `knownLimitation` were
reworded to remove internal phrasing (see §1). No asset file changed; `check:media` confirms the
four unchanged SVGs and 18 present JPEG hashes are untouched.

**Media is the largest outstanding gap.** The brief's Phase 6 requires per-asset records for every
missing asset, and the gallery/media system is not yet rebuilt.

---

## 9. Status separation

Per the brief, every claim is classified by how far it has actually been established.

### Implemented (code exists and the build renders it)
- Route payload embedding; streaming SSR render; lazy route components
- 31 new documentation routes with authored prose; 129 routes total
- Site-wide internal-vocabulary gate; depth gate folded into `test:static`

### Tested (a gate exercises it and passes)
- Link resolution across all 129 routes; payload/HTML agreement; code-splitting invariant
- Depth floor at 2,000 words; next-action check
- Media integrity; document and claim-row consistency; formatting; type checking
- Browser: 1,032 responsive cases, 8 themes, 14 interaction checks, 0 console errors

### Runtime-verified
**Nothing new.** No product capability on this site has reached runtime-verified status. The
browser evidence verifies *the website*, not ZylForge, ZylCode, ZylMind, ZylLearn or any service.

### Proposed (direction stated, nothing built)
- MCP server, local API, background service, IPC, file formats and schemas
- `/docs/learn/{ios,ai-tutor}/`, `/docs/engineering/ai-assistant/`, `/docs/aeri/`
- All eight held-back documentation topics

### Blocked (cannot be completed without something that does not exist)
- The 16 deferred routes (§3) — no release, install capture or versioned contract
- Phase 6 media: no real product captures exist to publish
- Phase 7's promise of install/CAM/inspection guides — same missing release

### Unverified
- ZylCode's neighbour-repository figures (12 executable tools, 2 tested, 0 R3-verified, CI not
  green) are **reported, not independently verified here**. They are recorded in
  `STATUS_MAPPING.md` as figures that may not be published.
- The "100+ tools" claim is **not published anywhere on this site** and must not be.
- Any inference from source code existing to a capability working.

---

## 10. Claims intentionally excluded

- No released version, download, install procedure or system requirement
- No tool count, module count, test count, benchmark, accuracy figure or performance gain
- No customer, partner, testimonial, price, turnaround time or delivery date
- No AI vision, geometry generation, FEA, CAM, telemetry, `.zlf` persistence, real-time voice or
  ZylCode-integration capability
- No security guarantee: no "air-gapped", "zero telemetry" or "never leaves your device"
- No certification or compliance claim of any kind
- No claim that any of the 31 new articles describes how the software behaves

---

## 11. Private preview

To view locally:

```
cd C:\Projects\zylforge-web-build\apps\web
node scripts/serve-dist.mjs
# then open http://127.0.0.1:4174/
```

The server was **stopped** at the end of this work, so `dist` is unlocked and a rebuild will not
fail with `EPERM`. `noindex, nofollow` is still in place; the preview is local-only.

---

## 12. Known defects and limitations

1. **Phases 4–10 are not started.** The ecosystem pages, the Job Pack flow's completion, the gallery
   and media system, and the accessibility pass remain. The brief's completion requirements are
   **not met**.
2. **Zero real product captures.** No image on this site is a capture of running software. This is
   the single largest gap between the brief's ambition and the available evidence.
3. **Bundle total grew.** Entry shrank 87%, but total JS on disk is 2,248.66 kB because the lazy
   `pages` (1,214.24 kB) and `docs-articles` (748.71 kB) chunks grew. This is expected and correct —
   the chunks are route-scoped — but it is a real increase and is recorded rather than glossed.
4. **`renderToPipeableStream` in a static prerender** is used for correctness (Suspense resolution),
   not for streaming to a client. It buffers fully in memory. Fine at 129 routes; it would need
   revisiting at a much larger route count.
5. **A duplicated routing table risk remains.** `customEditorialRoutes` in `App.tsx` still exists
   with one entry. A payload guard test that restated it was deliberately removed rather than
   duplicated — but that means a new suppression entry would not be caught by a test.
6. **`/videos/` still carries `evidenceStatus` and `type` into a caption** by design. Those values
   are currently safe (`EDITORIAL`, `EDITORIAL_MEDIA`); the new gate will catch it if that changes.
7. **The `provenance` judgement call** (§1) is mine, not the owner's. If the owner wants the stricter
   reading, ~20 instances across six files need rewording.
8. **The four status vocabularies remain unmapped beyond `STATUS_MAPPING.md`.** The brief forbade
   silently merging them; the adapter maps conservatively, but the owner decision is still required.

---

## 13. Next recommended action

**Phase 4 — the product ecosystem pages.** They are the largest remaining substantive gap and the
brief places them immediately after documentation. `/docs/` now carries 48 real articles, so the
ecosystem pages finally have somewhere to send a reader who wants depth — which is what made the
documentation the right thing to do first.

The immediate blocker for Phase 6 is not effort but **evidence**: with zero real product captures,
the media work can produce per-asset records and generation briefs, but it cannot produce honest
product media. That constraint should be surfaced to the owner before Phase 6 begins.
