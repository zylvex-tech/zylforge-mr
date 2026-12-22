# ZylForge website — completion audit

**Date:** 25 September 2026
**Scope:** `apps/web` (Vite + React 18 + SSR prerender)
**Build audited:** source at HEAD `0c73642` + uncommitted working tree, built fresh this pass
**Posture:** read-only with respect to tracked source. The only source file written is one new diagnostic script (see §10).

---

## 0. The headline

The site is **98 routes, not 143**.

`dist/` on disk was **stale** and had been for at least a day. It contained 143 prerendered
routes. Building the current source produces **98**. The 63 `/docs/` topic routes are gone,
replaced by 17 published documentation articles plus the `/docs/` index.

The cause is a single uncommitted change: `src/content/pages.ts` no longer imports
`documentationPages.ts`. That removes 63 routes and adds 17 from the newer
`docs-articles.ts`. Nothing else in the route table moved.

This matters because every artefact and every previous audit that read `dist/` — including the
route ledger and the browser evidence file — describes a site that no longer builds. The number
143 appears in `ZYLFORGE_WEBSITE_REQUIREMENTS.md` §1 and §9, in the sitemap, and in the
143 × 8 = 1,144 responsive cases recorded in `website-browser-checks.json`. All of those are now
wrong. That is the first thing to fix.

| | Stale `dist/` | Fresh build |
|---|---|---|
| Prerendered routes | 143 | **98** |
| Routes sharing a heading signature | 90 | 26 |
| `/docs/` routes | 64 | **18** |
| Images with no `width`/`height` | 0 | **8** |
| Responsive gate | passed | **FAILS** |

The good news is that the 98-route build is materially better than the 143-route one: the
documentation boilerplate is gone and the surviving routes have genuine topic-specific structure.

---

## 1. Method

Everything below is measured, not estimated.

- Built the current source with `npm run build` (exit 0). `clean-dist.mjs` moved the previous
  output to `dist.stale-1790323932728/`, so the old build is preserved, not destroyed.
- Parsed all 98 prerendered HTML files: word count inside `<main>`, `<h2>`/`<h3>` sequences,
  image and video counts, internal `href` targets.
- Built the internal link graph across `main` + `header` + `footer` to find orphans.
- Diffed the route table against the 143 routes specified in `ZYLFORGE_WEBSITE_REQUIREMENTS.md`
  §5–§8.
- Diffed the shipped media set against the set actually referenced by HTML/CSS/JS.
- Imported `docs-articles.ts` and `media-manifest.ts` directly under Node 22 with
  `--experimental-strip-types` to get authoritative counts rather than regex estimates.
- Ran every gate the project defines, plus one new diagnostic (§10).

---

## 2. All 98 pages — current state

Word counts are visible text inside `<main>`. Bands follow the requirements doc's own
definition of scaffold: *"A route containing a hero and three generic paragraphs is scaffold,
not finished."*

### 2.1 Depth distribution

| Band | Routes | Share |
|---|---|---|
| under 200 words | 72 | 73% |
| 200–400 | 12 | 12% |
| 400–700 | 11 | 11% |
| over 700 | 3 | 3% |

Only three routes exceed 700 words: `/request-job-pack/` (972), `/` (846), `/faq/` (663).

### 2.2 By segment

| Segment | n | avg | min | max | routes sharing a heading signature | images |
|---|---|---|---|---|---|---|
| `/` | 1 | 846 | 846 | 846 | 0 | 7 |
| `request-job-pack` | 1 | 972 | 972 | 972 | 1 | 5 |
| `resources` | 1 | 580 | 580 | 580 | 0 | 0 |
| `faq` | 1 | 663 | 663 | 663 | 0 | 0 |
| `products` | 14 | 325 | 137 | 610 | 3 | 8 |
| `services` | 7 | 319 | 161 | 967 | 1 | 9 |
| `contact` | 1 | 303 | 303 | 303 | 0 | 0 |
| `gallery` | 1 | 286 | 286 | 286 | 0 | 19 |
| `learn` | 13 | 254 | 123 | 429 | 4 | 2 |
| `evidence` | 1 | 222 | 222 | 222 | 0 | 0 |
| `trust` | 1 | 199 | 199 | 199 | 0 | 0 |
| `request-quote` | 1 | 195 | 195 | 195 | 0 | 0 |
| `solutions` | 8 | 170 | 141 | 175 | **7** | 5 |
| `limitations` | 1 | 162 | 162 | 162 | 0 | 0 |
| `aeri` | 5 | 161 | 119 | 212 | 2 | 3 |
| `privacy` | 1 | 159 | 159 | 159 | 1 | 0 |
| `videos` | 1 | 159 | 159 | 159 | 1 | 0 |
| `case-studies` | 1 | 155 | 155 | 155 | 1 | 0 |
| `examples` | 1 | 155 | 155 | 155 | 1 | 0 |
| `docs` | 18 | 155 | 106 | 565 | 0 | 0 |
| `developers` | 1 | 149 | 149 | 149 | 0 | 0 |
| `assistant` | 1 | 148 | 148 | 148 | 0 | 0 |
| `support` | 1 | 147 | 147 | 147 | 1 | 0 |
| `accessibility` | 1 | 147 | 147 | 147 | 1 | 0 |
| `releases` | 1 | 146 | 146 | 146 | 0 | 0 |
| `legal` | 4 | 146 | 124 | 174 | 1 | 0 |
| `security` | 1 | 143 | 143 | 143 | 0 | 0 |
| `search` | 1 | 143 | 143 | 143 | 0 | 0 |
| `company` | 3 | 140 | 131 | 155 | 1 | 2 |
| `roadmap` | 1 | 134 | 134 | 134 | 0 | 0 |
| `downloads` | 1 | 133 | 133 | 133 | 1 | 0 |
| `pricing` | 1 | 130 | 130 | 130 | 0 | 0 |
| `status` | 1 | 123 | 123 | 123 | 0 | 0 |
| `404` | 1 | 109 | 109 | 109 | 0 | 0 |

### 2.3 Structural duplication that survives

78 distinct heading signatures for 98 routes. 26 routes still share a signature with at least
one other. The remaining clusters, largest first:

| Routes | Signature |
|---|---|
| 8 | `What this route is for \| Current boundary \| What happens next` |
| 7 | `What this route is for \| From problem to next step \| What happens next` |
| 4 | `What this route is for \| Current publication \| What happens next` |
| 3 | `What this route is for \| Release boundary \| What happens next` |
| 2 | `What this route is for \| Programme boundary \| What happens next` |
| 2 | `Build the brief before you send it. \| More than a form…` |

The pattern is unchanged: `rc2Pages.ts` holds 49 entries, five of which (the engineering
capability pages) were rewritten to six substantive sections. The remaining 44 are still
`What this route is for / <middle> / What happens next` with the route name substituted. The
eight-route cluster — `/accessibility/`, `/case-studies/`, `/company/team/`, `/examples/`,
`/legal/cookies/`, `/privacy/`, `/support/`, `/videos/` — is the strongest evidence that these
pages are one template with eight labels.

**The `/solutions/` cluster is the worst of it:** seven of eight routes are structurally
identical, all 141–175 words.

### 2.4 Pages that are genuinely good

These meet the requirements doc's own bar and need no structural work:

- **`/`** (846 w, 7 images) — real four-pillar proposition with statuses.
- **`/faq/`** (663 w) — direct questions with direct answers; best editorial writing on the site.
- **`/request-job-pack/`** (972 w) — the Job Pack builder plus four guidance cards with imagery.
- **`/services/`** (622 w) and **`/services/fabrication-job-pack/`** (967 w) — coherent commercial journey.
- **`/resources/`** (580 w) — 17 resources, search + subject filter. *(But see §4.1 — it is broken at three widths.)*
- **`/products/zylforge-engineering/`** (610 w) — the flagship narrative.
- The five engineering capability pages (`cad`, `fea`, `cam`, `drawings`, `ai`) — 480–554 w, six sections each, each closing with "what this page does not establish".
- **`/learn/`** (429 w) — six sections, three lesson features.
- **`/gallery/`** (286 w, 19 images) — every caption states what the image is not.
- **`/evidence/`**, **`/trust/`**, **`/limitations/`** — the honesty machinery, written properly.
- All four **Learn lessons** — see §6.

---

## 3. What is missing that should not be missing

### 3.1 Defects in the built output (all reproducible)

| # | Defect | Evidence | Severity |
|---|---|---|---|
| 1 | **`/resources/` overflows horizontally at 320px, 768px and 1024px** | `verify-browser.cjs` exits 1 on `/resources/ overflow 320`. Full enumeration: 3 of 784 cases fail, all on this one route. Widest offender is the native `<select>` whose longest option (`Software development for engineering systems`) sets an intrinsic min-width the 2-column `.controls` grid cannot accommodate. | **High** — the project's own gate fails |
| 2 | **8 images ship without `width`/`height`** | `JobPackGuidance.tsx:75` renders `<img src={item.image} alt={item.alt} loading="lazy" />`. Four images × two routes (`/request-job-pack/`, `/services/fabrication-job-pack/`). The four files are `job-pack-hero-editorial-v2.webp`, `job-pack-journey-concept.webp`, `engineering-workspace-editorial-v2.webp`, `cnc-machining-coolant.webp`. | **Medium** — CLS regression against the previously-verified 0 |
| 3 | **4.5 MB of unreferenced media ships** | 6 of 54 shipped media files are referenced by nothing: the brand film `zylvex-brand-film-web-720p.mp4` (4,410 KB = 18% of the entire build), `zylcode-spatial-concept.webp` (106 KB), `zylforge-fabrication-hero-concept.webp` (99 KB), and three logo SVGs (1 KB each). | **Medium** |
| 4 | **19 routes have zero inbound internal links** | Link-graph over `main` + `header` + `footer`. Verified by direct `grep` — each returns 0 pages. | **High** — orphaned content |
| 5 | **`<track kind="captions"/>` with no `src`** | `InlineMotion.tsx:181`. The video declares a caption track that does not exist, so the browser offers a captions control that does nothing. Worse than omitting the element. | **Medium** |
| 6 | **`robots.txt` blocks the whole site while `sitemap.xml` advertises 97 URLs** | `Disallow: /` + a complete sitemap. Correct for a pre-release, but the pair should be deliberate and documented, not incidental. | **Low** (intentional) |
| 7 | **`format:check` fails** | `LearningExperience.tsx`, `LearningPaths.tsx`, `site.css`, `verify-media-routes.mjs` have Prettier drift. | **Low** |
| 8 | **JSON-LD asserts `"@type": "Product"` for unreleased products** | `prerender.mjs:56–69` emits a schema.org `Product` node for every `/products/*` route. `Product` markup is a machine-readable capability statement on a site that is otherwise scrupulous about withholding one. | **Low** — governance, not rendering |
| 9 | **`twitter:card` is `summary`, but the OG image is 1200×630** | Every route. Should be `summary_large_image` for the aspect ratio being supplied. | **Low** |
| 10 | **~500 MB of stale build directories** | 25 `dist-*` directories in `apps/web/`, several ~26 MB. `apps/web` totals 719 MB; the C: drive is at 92%. Gitignored but never reclaimed. | **Low** — housekeeping |

### 3.2 The 19 orphaned routes

These are built, prerendered, in the sitemap, and unreachable by any visitor:

```
/accessibility/     /aeri/apply/       /aeri/impact/      /aeri/partners/
/aeri/programmes/   /case-studies/     /company/team/     /downloads/
/examples/          /learn/ai-tutor/   /learn/educators/  /legal/cookies/
/privacy/           /products/zylcode/agents/
/products/zylcode/repository-intelligence/    /security/
/services/sample-deliverables/  /status/  /videos/
```

Two sub-patterns:

- **Whole clusters orphaned.** All four `/aeri/*` children, both remaining `/products/zylcode/*`
  children, three of four `/learn/*` children. The parent hubs link to none of their children.
- **Duplicate surfaces orphaned.** `/privacy/` and `/legal/privacy/` both exist; only the legal
  one is linked. `/security/` and `/docs/security/`; `/support/` and `/docs/support/`.

Nothing in the build enforces nav wiring, which is exactly how this arose. A page can be
added to a content module and ship permanently unlinked.

### 3.3 Routes specified but not built — 46

All 46 are `/docs/`:

```
/docs/start/                     /docs/start/what-is-zylforge/     /docs/start/system-requirements/
/docs/start/install-desktop/     /docs/start/first-project/        /docs/engineering/workspaces/
/docs/engineering/sketching/     /docs/engineering/assemblies/     /docs/engineering/materials/
/docs/engineering/drawings/      /docs/engineering/bom-cut-lists/  /docs/engineering/reports/
/docs/engineering/import-export/ /docs/engineering/ai-assistant/   /docs/engineering/troubleshooting/
/docs/zylcode/getting-started/   /docs/zylcode/agents/             /docs/zylcode/tools/
/docs/zylcode/providers/         /docs/zylcode/security/           /docs/learn/ios/
/docs/learn/content-model/       /docs/learn/ai-tutor/             /docs/learn/accessibility/
/docs/developers/                /docs/developers/mcp/             /docs/developers/daemon/
/docs/developers/local-api/      /docs/developers/ipc/             /docs/developers/file-formats/
/docs/developers/schemas/        /docs/developers/examples/        /docs/developers/changelog/
/docs/releases/                  /docs/releases/desktop/           /docs/releases/android/
/docs/releases/ios/              /docs/evidence/                   /docs/evidence/claim-status/
/docs/evidence/test-methods/     /docs/evidence/known-limitations/ /docs/security/
/docs/support/                   /docs/support/troubleshooting/    /docs/support/report-a-bug/
/docs/glossary/
```

**One route is built but not specified:** `/learn/foundations/tolerance-range/` — a fourth
lesson added after the requirements doc was written. The doc is one revision behind the code.

---

## 4. Documentation — state and extensibility

### 4.1 State

`docs-articles.ts` holds **64 authored articles**. **17 are published**, **47 are held back**:

| Status | Published | Unpublished |
|---|---|---|
| CONCEPT | 16 | 26 |
| PLANNED | 1 | 5 |
| SCAFFOLD | 0 | 9 |
| BLOCKED | 0 | 7 |
| **Total** | **17** | **47** |

**31 of the 47 unpublished articles are already written** (26 CONCEPT + 5 PLANNED). They are
prose, reviewed, and routed by nothing. Publishing them is a two-line change per article.

**The real problem is depth.** Article bodies run **84–153 words** when published (avg 115) and
**56–127 words** when unpublished (avg 91). The structure is consistent and honest — two or
three topic sections, a "Before you rely on this" list, related links — but a 100-word page is a
definition, not a guide.

Measured against the requirements doc's own documentation bar (§2), **not one article meets it**:

| Required by §2 | Present |
|---|---|
| Supported product / version / platform | ✗ |
| Prerequisites | ✗ |
| Exact steps | ✗ |
| Expected result | ✗ |
| Failure cases | ✗ |
| Limitations | ✓ ("Before you rely on this") |
| Source / reviewer | ✗ |
| Date of content review | ✗ |

And the §8 documentation features:

| Feature | Status |
|---|---|
| Search | ✓ — index only, not on article pages |
| Print styles | ✓ — `@media print` in `site.css` |
| Product / version selector | ✗ |
| Left navigation | ✗ |
| Table of contents | ✗ |
| Stable anchors | ✗ — article `<h2>`s carry no `id` |
| Previous / next links | ✗ — only "Related guides" |
| Feedback route | ✗ |

The header search **does** cover docs: `SearchPage` filters the `pages` array, which includes the
17 published articles. The 47 unpublished ones are correctly excluded.

**Honest assessment:** the documentation is a well-governed topic index with correct status
labels, not a documentation set. It is correctly labelled as such and does not overstate
anything. It should not be called complete.

### 4.2 Extensibility — the honest verdict

**Documentation is the best-extensibility part of the site.** Adding an article requires two
edits, both in one file:

1. Add a `DocArticle` object to `DOC_ARTICLES` in `docs-articles.ts`.
2. Add its slug to the `PUBLISHED_DOC_SLUGS` set in the same file.

Route, prerender, sitemap entry, canonical, OG tags, JSON-LD, docs-index card and site-search
entry all derive automatically. `familyFor()` assigns the family by longest-prefix match, so a
new topic under an existing prefix needs no taxonomy work. This is genuinely good design and
is why the 98-route build is coherent despite the churn.

**Everything else is fragile.** A new non-doc page requires:

1. A `PageContent` entry in `products.ts` / `information.ts` / `rc2Pages.ts` / `learningPages.ts`.
2. If it needs custom UI: an import in `App.tsx`, a render condition in `App.tsx`, **and** an
   entry in the `customEditorialRoutes` set in `App.tsx` — three edits in one file, and forgetting
   the third silently renders the boilerplate sections *and* the custom component.
3. Imagery: an entry in `conceptByPath` in `Media.tsx`.
4. Navigation: a hand-edit in `Layout.tsx`.

Steps 3 and 4 are unenforced. That is the mechanical cause of the 19 orphans.

**Two structural liabilities:**

- **`documentationPages.ts` is dead code — 1,390 lines, 63 entries, zero importers.** It is a
  stale parallel copy of the docs dataset from before `docs-articles.ts` existed. It still
  builds into nothing, but any future reader will find two conflicting documentation sources.
  Delete it.
- **Seven more dead source files, ~2,857 lines total:** `Home.tsx` (253), `VideoFeature.tsx` (133),
  `Logo.tsx` (92), `icons.tsx` (216), `gallery-data.ts` (375), `HoloStage.tsx` + `.module.css`
  (398, reachable only from the dead `Home.tsx`). `Home.tsx` also carries a forbidden `"BETA"`
  string and an unhedged "Parametric Modelling" claim — a latent claims violation that only stays
  invisible because nothing imports it.

---

## 5. Media

### 5.1 What ships

- **54 media files**, 22.95 MB. Total build 24.95 MB / 170 files.
- JS bundle **427 KB** (121.6 KB gzip), CSS **55 KB** (11.3 KB gzip).
- **48 of 54 referenced; 6 unreferenced** (4.51 MB).

### 5.2 The manifest says the truth

`media-manifest.ts` holds 28 entries:

| Type | Count |
|---|---|
| `CONCEPT_ILLUSTRATION` | 14 |
| `GENERATED_ARTIFACT` | 12 |
| `PROTOTYPE` | 2 |
| `EDITORIAL_MEDIA` | 1 |
| `REAL_BUILD` | **0** |
| `REAL_PRODUCT_CAPTURE` | **0** |
| `RUNTIME_RECORDING` | **0** |
| `PHYSICAL_PHOTOGRAPH` | **0** |

**Zero real captures, across all four `REAL_*` classes.** 19 of the 28 entries carry
`evidenceStatus: CONCEPT`. Four carry an explicit `missingEvidence` field naming the genuine
capture that must replace them. The manifest is honest; the media is not there.

### 5.3 Coverage — 72 of 98 routes have no image at all

Only 26 routes carry imagery, and `/gallery/` alone holds 19 of the 60 in-main images. Every
`/docs/` route, every Learn lesson, `/contact/`, `/faq/`, `/pricing/`, `/status/`, `/roadmap/`,
`/videos/` and 40 more render with zero media.

`/videos/` is the sharpest case: a route named Videos, a 4.4 MB brand film shipped to the CDN
and referenced by no page, and `/videos/` itself has no video and no image.

### 5.4 Where the real assets are

`public/media/` holds **89 files, 133 MB**, of which **35 are never published**:

- 18 imported JPEG review sources (~2.5–3.1 MB each, ~48 MB) — correctly excluded from the
  build by the JPEG rule, correctly excluded on content grounds by the earlier review.
- `video/source/zylvex-brand-film-clean.mp4` — **57.78 MB** raw source.
- Four `evidence/*.png` and two `logo-candidates/*` — unreviewed.

Nothing is wrong here. It is 133 MB of review material sitting inside the repo, and it is the
reason the working tree is 719 MB.

---

## 6. Learn — the strongest and weakest surface

### 6.1 What works

`/learn/` is the best-built hub on the site: six sections, four purpose cards, three lesson
features, an explicit platform-status block. 429 words.

**Four complete lessons**, each with a learning-example notice, four numbered sections,
worked arithmetic with units kept visible, a proportional check, a limits list, and
previous/next navigation:

| Lesson | Sections | Diagram | Words |
|---|---|---|---|
| `/learn/foundations/units-and-estimation/` | 4 | ✗ | ~330 |
| `/learn/foundations/coordinates-and-clearance/` | 4 | ✗ | ~330 |
| `/learn/foundations/mass-and-weight/` | 4 | ✗ | ~300 |
| `/learn/foundations/tolerance-range/` | 4 | ✓ (inline SVG number line) | ~370 |

The tolerance lesson's SVG is the model the other three should follow — it makes the interval
visible before the numbers do, and it carries a `<title>` and `<desc>`.

`/resources/` is a real library: 17 resources, 7 subject categories, working search and filter,
honest "no match" empty state, and every card linking to a real page. All 17 `href`s resolve.

### 6.2 What is missing

| Gap | Evidence |
|---|---|
| **No lesson has a practice exercise or an answer.** §2 requires "concept, worked example with units, practice, answer/check, misconceptions and boundaries". Lessons deliver concept, worked example, check, and boundaries — but no practice with an answer. The hub admits this in future tense: *"Exercises **will** pair assumptions…"* | `LearningExperience.tsx:24` |
| **Three of four lessons have no diagram**, though §6 specifies one per lesson ("Original dimension diagram", "Original labelled plate diagram", "Original force/quantity diagram"). | `lesson-diagram` appears only in `LearningPaths.tsx` |
| **`/learn/paths/` claims eight tracks; one has no lessons.** "Educators and institutions" is `Coming online` with no links. Two further tracks have exactly one lesson each. | `LearningPaths.tsx:72–76` |
| **Two resources belong to no course track.** `LR-007` ("Evidence in engineering workflows") and `LR-015` ("Android learning boundary") are published in the library but appear in no track on `/learn/courses/`. | 15 of 17 IDs used |
| **Four Learn routes are boilerplate or orphaned.** `/learn/tools/` (127 w), `/learn/ai-tutor/` (123 w), `/learn/institutions/` (130 w), `/learn/educators/` (133 w) are all `What this route is for / Current publication / What happens next`. Three of the four have zero inbound links. | §2.3, §3.2 |
| **`/learn/courses/` is not a course catalogue.** It maps 15 resource IDs into 4 tracks; §6 asks for "real lesson/module counts, prerequisites, learning outcomes and progress". | `CourseCatalogue.tsx` |
| **`/learn/android/` and `/learn/ios/` are good but unbacked.** Both are well-written status pages with capture placeholders. Both are correctly `PREVIEW` / `PLANNED`. No `R-AND` or `R-IOS` capture exists. | media manifest |

---

## 7. Recommended new pages

None of these require product evidence to build. Each is either a route the requirements doc
already specifies, or a page that closes a structural gap identified above.

### 7.1 Build now — written content already exists

Publish from `docs-articles.ts` by adding slugs to `PUBLISHED_DOC_SLUGS`. **31 articles are
already written and reviewed.** Prioritise per §9 item 5 ("Start, Engineering, Services and
Support before the long tail"):

1. `/docs/start/` + `/docs/start/what-is-zylforge/` — the front door. Both written.
2. `/docs/engineering/workspaces/`, `/sketching/`, `/assemblies/`, `/materials/` — completes the Engineering family.
3. `/docs/engineering/drawings/`, `/bom-cut-lists/`, `/reports/` — pairs with the Job Pack service.
4. `/docs/evidence/` + `/claim-status/` + `/test-methods/` + `/known-limitations/` — the evidence machinery the site's whole argument rests on. All four written.
5. `/docs/security/`, `/docs/support/`, `/docs/support/report-a-bug/`, `/docs/glossary/`.
6. `/docs/developers/` + `/daemon/`, `/local-api/`, `/ipc/`, `/file-formats/`.
7. `/docs/zylcode/agents/`, `/providers/`, `/security/`.
8. `/docs/learn/content-model/`, `/docs/aeri/`.

**Caveat:** publishing these at their current 56–127 words turns 46 missing routes into 46 thin
routes. Better to deepen each to the §2 bar as it is published than to bulk-enable them.

### 7.2 New pages not in the current route table

| Proposed route | Why it should exist | Evidence it is missing |
|---|---|---|
| `/docs/toc/` or in-page TOC on every article | §8 requires a table of contents and stable anchors. Article `<h2>`s have no `id`. | `grep '<h2' dist/docs/engineering/cam/index.html` → 6 headings, 0 `id` |
| `/learn/foundations/` (hub) | Four lessons exist under `/learn/foundations/*` with no index page. `/learn/paths/` is the only way in. | No `/learn/foundations/` route |
| `/learn/practice/` | §2 requires practice + answer. No exercise exists anywhere on the site. | `grep -i practice src/site/*.tsx` → future-tense promises only |
| `/changelog/` or `/whats-new/` | A site with a roadmap, releases and status pages but no dated change log. | Not in route table |
| `/glossary/` (top-level) | `/docs/glossary/` is written but unpublished; a glossary is useful outside `/docs/`. | `/docs/glossary/` unpublished |
| `/sitemap/` (HTML) | 98 routes, no human-readable index. Helps discovery and the orphan problem. | Not in route table |
| `/accessibility/statement/` | §7 asks for "verified scope, known gaps, feedback path and last review date". The current page is 147 words of boilerplate and is orphaned. | §2.3, §3.2 |

### 7.3 Pages to fix rather than add

- **Deepen the 8-route `Current boundary` cluster** and the **7-route `/solutions/` cluster** —
  15 routes, one template. `/solutions/workshops/`, `/solutions/manufacturers/` and
  `/solutions/engineers/` are the commercial ones and deserve real writing first.
- **Wire the orphans.** 19 routes need a link from a parent or hub. This is a `Layout.tsx` and
  hub-component change, not new content.
- **Delete `documentationPages.ts`** before it is mistaken for the documentation source of truth.

---

## 8. Recommended media

### 8.1 Acquire (in this order)

The requirements doc's media register (§4) is right and the priority order is already stated.
Measured against it, the entire `R-*` class is absent:

| Code | Asset | Routes blocked | Priority |
|---|---|---|---|
| `R-DESK` | Installed desktop workbench, modelling, report/BOM, version captures | All 5 engineering capability pages, `/products/zylforge-engineering/`, `/docs/engineering/*` | **1 — "highest-priority missing media"** |
| `S-PACK` | One approved, redacted sample Job Pack | `/services/sample-deliverables/`, `/services/engineering-documentation/`, `/services/bom-cut-list/`, `/docs/services/*` | **2** |
| `D-WORK` / `D-BOUND` | Original workflow + data-boundary diagrams | `/products/zylcode/*` (3 orphans), `/learn/ai-tutor/`, `/trust/`, `/developers/`, `/docs/developers/*` | **3** — these are original artwork, no runtime needed |
| `R-AND` | Signed Android learning captures | `/learn/android/`, `/products/zylforge-learn/` | 4 |
| `R-IOS` | Signed iOS captures | `/learn/ios/` | 4 |
| `R-ZC` | ZylCode project→evidence runtime | `/products/zylcode/*` | 5 — only if a build exists |
| `R-SHOP` | Workshop / process / location photographs | `/contact/`, `/services/fabrication-planning/`, `/solutions/manufacturers/` | 6 |
| `R-AERI` | AERI programme photographs | All 5 `/aeri/*` | 7 |
| `R-EVID` | Release logs, test artefacts, version captures | `/evidence/`, `/docs/evidence/*`, `/releases/`, `/status/` | 8 |

### 8.2 Generate now — no evidence dependency

These are original diagrams the requirements doc explicitly permits ("Diagrams may be original
and conceptual, but may not impersonate a runtime screen"):

1. **Three lesson diagrams** — units/volume, coordinates/plate, mass/force. The tolerance
   lesson's SVG is the template. §6 requires all four.
2. **A `/docs/` documentation diagram** for the index and each family hub (`D-WORK`).
3. **Data-boundary diagrams** for `/trust/`, `/learn/ai-tutor/`, `/docs/privacy/`, `/products/platform/` (`D-BOUND`). `BoundaryDiagram()` already exists in `Media.tsx` — extend it.
4. **A workflow diagram for each ZylCode route** (`D-WORK`) — three orphaned routes currently have no imagery and no diagram.

### 8.3 Fix, don't add

| Action | Detail |
|---|---|
| **Delete or reference the brand film** | 4.41 MB shipped, referenced by nothing, on a route (`/videos/`) with no video. Either render it on `/videos/` with a poster, controls and a real caption track, or drop it from `prerender.mjs`'s `published` list. |
| **Reference or drop two orphaned WebPs** | `zylcode-spatial-concept.webp` (106 KB) and `zylforge-fabrication-hero-concept.webp` (99 KB) are in the manifest and the publish list but on no page. |
| **Remove the empty caption track** | `InlineMotion.tsx:181` — `<track kind="captions" />` with no `src`. |
| **Add `width`/`height` in `JobPackGuidance.tsx`** | The four guidance images. |
| **Three logo SVGs ship unreferenced** | `zylforge-logo-full-dark.svg`, `-light.svg`, `-monochrome.svg`. Either use them or stop copying them in `prerender.mjs:163–172`. |
| **Delete or publish the 35 never-published files** | 133 MB in `public/media/`, including a 57.78 MB raw film. |

---

## 9. Definition of "fully built"

The requirements doc already contains the ingredients (§2, §3, §10) but never reduces them to a
checkable test. Here is that reduction. **A route is fully built when all ten pass.**

| # | Test | How to check | Current |
|---|---|---|---|
| 1 | **Named audience and question** — the page states who it is for and what it answers in the hero. | Read the hero. A route whose hero works for any other route fails. | **hero data extracted, still needs a human read** — 98/98 unique `<h1>`, 0 generic, but only 48 distinct eyebrows for 98 routes, so the eyebrow is a category label rather than an audience statement |
| 2 | **Substantive answer** — ≥400 words of `<main>` text, or ≥200 plus a real interactive/table. | `dims.mjs` word count | **14 of 98 pass** on word count (11 at 400–700, 3 over 700); the 200–400 band can only pass via a real interactive |
| 3 | **Unique structure** — no other route shares its `<h2>` sequence. | Heading-signature grouping | **73 of 98 pass** — 25 routes still share a signature |
| 4 | **Unique metadata** — unique `<title>` and description, canonical, OG, JSON-LD, `noindex` until launch. | `test:static` | **98 of 98 pass** |
| 5 | **Honest status** — every capability statement is either evidenced or explicitly limited; a closing "what this page does not establish" section where a claim is near. | Claim sweep over the built HTML, read in context | **0 routes make an unhedged capability claim.** 55/98 carry a status badge and 65/98 a boundary statement. A keyword sweep flags 17 routes for `guarantee`/`certified`; reading every hit in context shows all 17 are *disclaimers* ("is **not** … a stock guarantee", "**No** … guarantee is offered", "They are **not** certified designs") |
| 6 | **Media with provenance** — every asset has a manifest entry, classification, alt text and caption; no asset is unreferenced. | `check:media` + referenced-set diff | **98 of 98 pass** — 51 shipped, 51 referenced, 0 unreferenced |
| 7 | **Zero layout defects** — no horizontal overflow at 320/360/390/430/768/1024/1440/1920; every `<img>` has `width`/`height` and `alt`. | `test:browser` + `diag-overflow.cjs` | **98 of 98 pass** — 0 of 784 overflow cases; 0 images missing dimensions or `alt` |
| 8 | **Reachable** — ≥1 inbound internal link from a hub, nav or sibling. | Link-graph orphan check | **98 of 98 pass** — 0 orphans, 0 unresolved targets |
| 9 | **Next action** — one clear, working next step. | Internal links + buttons inside `<main>` | **92 of 98 pass** — 6 routes offer only a breadcrumb to home: `/products/platform/`, `/docs/engineering/geometry/`, `/docs/engineering/fea/`, `/docs/zylcode/`, `/docs/privacy/`, `/docs/support/faq/` |
| 10 | **For `/docs/` only:** supported version, prerequisites, exact steps, expected result, failure cases, reviewer, review date, stable anchors, TOC, prev/next. | §2 + §8 | **0 of 18 pass** |

Tests 1, 5 and 9 are now measured. Test 5 turned out to be mechanically checkable once the
matches are read in context, and the result is the strongest single finding in this audit: the
site makes **no unhedged capability claim anywhere**. Test 1 remains the one test that cannot be
mechanised — the hero text for all 98 routes is in the accompanying table for a human read, and
the structural signal (unique `<h1>`, repeated eyebrows) is reported rather than scored.

**And the site is fully built when, in addition:**

- `npm run build` succeeds and the route count is **stable and recorded** — no build-to-build drift.
- Every gate passes: `typecheck`, `test:static`, `test:unit`, `test:browser`, `check:media`, `check:docs`, `format:check`.
- No dead source file remains in `src/`.
- The route table in `ZYLFORGE_WEBSITE_REQUIREMENTS.md` matches the build exactly, with no route specified-but-unbuilt and none built-but-unspecified.
- Every route's status is recorded as **scaffold → substantive draft → evidence reviewed → publication approved**, with the missing item named.
- `robots.txt`, `sitemap.xml` and the `noindex` meta agree with each other and with the publication decision.

**Where the site stands against that definition:** six of the ten tests now pass outright
(4, 5, 6, 7, 8, and 9 for 92 of 98 routes); three are partial (2 at 14/98, 3 at 73/98, 9 at
92/98); one fails completely (10, for `/docs/`); and one cannot be mechanised (1). By this
definition the site is **not fully built** — but every gate is green, so what remains is content
depth, structural variety and the `/docs/` documentation bar, not correctness or reachability.

---

## 10. Verification run this pass

All commands actually executed against the fresh 98-route build.

| Check | Result |
|---|---|
| `npm run build` | **PASS** — 98 routes prerendered |
| `npm run typecheck` | **PASS** |
| `npm run test:static` | **PASS** — 5/5 |
| `npm run test:unit` | **PASS** — 4/4 |
| `npm run check:media` | **PASS** — 4 SVGs passive; 18 JPEG hashes unchanged |
| `npm run check:docs` | **PASS** — 6 documents, 49 local links, 4 asset records, 28 claim rows |
| `npm run format:check` | **FAIL** — 4 files (`LearningExperience.tsx`, `LearningPaths.tsx`, `site.css`, `verify-media-routes.mjs`) |
| `npm run test:browser` | **FAIL** — `/resources/ overflow 320` |
| `scripts/diag-overflow.cjs` (new) | **3 of 784 cases fail**, all `/resources/` at 320/768/1024 |
| Route inventory | 98 routes; 0 duplicate titles; 0 duplicate descriptions; 100% canonical/OG/JSON-LD/`noindex` |
| Link graph | 0 unresolved internal targets; **19 orphans** |
| Sitemap | 97 URLs; 0 stale entries; only `/404/` correctly excluded |
| Media reference set | 54 shipped, 48 referenced, **6 unreferenced (4.51 MB)** |
| Image audit | 60 in `<main>`; 0 missing `alt`; **8 missing `width`/`height`** |
| Requirements diff | 143 specified, 98 built, **46 missing**, 1 extra |

**New file written:** `apps/web/scripts/diag-overflow.cjs` — enumerates every overflow failure
and names the offending element, where `verify-browser.cjs` stops at the first. No tracked
source file was modified.

---

## 11. Read-only compliance

| Measure | State |
|---|---|
| Tracked **source** files modified by this audit | **0** |
| Tracked **evidence** files modified by this audit | **1** — `docs/website/evidence/media-manifest.json`. `prerender.mjs:188` rewrites it on every build from `media-manifest.ts`, which was not touched. The file was already modified in the working tree before this audit began. |
| New files created | 3 — this document, `apps/web/scripts/diag-overflow.cjs`, and `.workbuddy-ai/memory/2026-09-25.md` |
| `dist/` | Rebuilt. Previous output preserved as `dist.stale-1790323932728/` |
| Commits / pushes / deploys | None |
| DNS / production / hosting touched | None |
| Pre-existing uncommitted work | 40 tracked files — all last modified 07:21–07:41, before this session started at 09:04. Read, not changed. |

Verified by mtime: every tracked source file carries a modification time between 07:21 and 07:41.
The only tracked file with a later timestamp is the regenerated media manifest above.

---

## 12. The five things to do first

1. **Reconcile the route count.** The site is 98 routes; every document, the sitemap and the
   browser evidence say 143. Decide whether the 46 unpublished `/docs/` routes come back, then
   update `ZYLFORGE_WEBSITE_REQUIREMENTS.md` §1 and §9 to match the build.
2. **Fix `/resources/` at 320/768/1024.** The project's own gate fails. Give the `<select>` a
   `min-width: 0` and a `max-width: 100%`, or move to `grid-template-columns: 1fr` below 1100px.
3. **Add `width`/`height` in `JobPackGuidance.tsx:75`.** Four images, two routes, one line.
4. **Link the 19 orphans.** No content required — nav and hub wiring only.
5. **Delete `documentationPages.ts` and the six other dead files.** ~2,857 lines of source that
   build into nothing, one of which still contains a forbidden `"BETA"` string.

---

## 13. Fixes applied after the audit

Section 10 above records what the audit **found**. This section records what was then
**changed**, so the two are not confused. Every figure below was re-measured after the change.

### Final gate state — all green

| Check | Audit pass | After fixes |
|---|---|---|
| `npm run build` | PASS — 98 routes | **PASS** — 98 routes |
| `npm run typecheck` | PASS | **PASS** |
| `npm run test:static` | PASS — 5/5 | **PASS** — 5/5 |
| `npm run test:unit` | PASS — 4/4 | **PASS** — 4/4 |
| `npm run check:media` | PASS | **PASS** |
| `npm run check:docs` | PASS | **PASS** |
| `npm run format:check` | **FAIL** — 4 files | **PASS** |
| `npm run test:browser` | **FAIL** — `/resources/ overflow 320` | **PASS** — 14 checks, 784 responsive cases |
| Responsive cases failing | 3 of 784 | **0 of 784** |
| Orphan routes | **19** | **0** |
| Unreferenced media | **6** (4.51 MB) | **0** (51 shipped, 51 referenced) |
| Images missing `width`/`height` | **8** | **0** |
| Duplicate titles / descriptions | 0 / 0 | 0 / 0 |
| Unresolved internal links | 0 | 0 |

Content depth moved as a side effect of linking the orphans: pages under 200 words went
72 → 69, and pages at 200–400 words went 12 → 15.

### The headline finding: the gate was hiding three regressions

`test:browser` stops at its **first** failure. It was failing in the route sweep at
`/resources/`, so **nothing after line 56 of the gate had ever run against this build**.
Repairing each failure simply exposed the next one. Four distinct defects were sitting behind
that first one, all introduced by the same unfinished migration — `tasks/learn-job-pack-completion-plan.md`
(drafted the same morning) replaced the Job Pack form and the site identity, and the gate was
never brought along.

**1. The Job Pack gate asserted a form that no longer exists.** `JobPackBuilder.tsx` (untracked,
new) replaced `Intake`'s `kind="jobpack"` branch on `/request-job-pack/`, but the gate still
asserted the old contract — `Name *`, `Email *`, `Unit system`, `Material or grade`, `Brief *`,
the button `Prepare draft`, a `.draft` element, and draft lines prefixed `Requested document:`.
Twelve mismatches. The new builder uses `Name`, `Email`, `Units`, a `Material` `<select>`,
`Notes`, the button `Prepare local brief`, and a `<pre>`.

**2. The identity fallback broke in two ways.** The identity was rewritten from
`document.fonts.load(...)` detection to an `<img>` with `onError`. That made the gate's
font-failure check stale — but worse, it introduced a real bug: a prerendered image that fails
**before hydration** never delivers `onError`, so the handler never ran and the header rendered
**no identity at all**. Measured with the wordmark blocked:

```
t+0ms     {"fallback":0,"img":1,"complete":true,"naturalWidth":0,"identityText":""}
t+2500ms  {"fallback":0,"img":1,"complete":true,"naturalWidth":0,"identityText":""}
```

The image had failed (`naturalWidth: 0`) and the brand name was gone. `Layout.tsx` now
re-checks `img.complete && img.naturalWidth === 0` on mount, and the same measurement returns
`"ZylForge Engineering OS by Zylvex Technologies"`.

**3. The `Intake` guard was load-bearing, not dead code.** `/request-job-pack/`'s content entry
carries `form: "quote"` (`rc2Pages.ts:815`), so `App.tsx`'s `path !== "/request-job-pack/"`
guard was what kept a **second** enquiry form off that page. Removing it as "dead" produced two
forms at once — caught by measuring `>Organisation<` occurrences in the built HTML (2 → 1 after
restoring). The genuinely dead part was only the `kind` ternary.

**4. Stale-draft invalidation was dropped.** The old form discarded a prepared draft on any
edit. The new one did not, so editing the quantity left a brief on screen built from the old
value — misleading in a commercial enquiry. Restored in `invalidate()`, with a visible
"Details changed" notice.

### Two test-integrity defects worth fixing on their own

**The stale-draft assertion was vacuous.** The gate asserted
`page.locator(".draft").count() === 0`, but `.draft` came from a CSS module and compiles to
`_draft_hash`. The selector never matched, so the assertion passed whether or not a stale draft
was present — which is precisely why dropping invalidation went unnoticed. It now asserts on a
real `#prepared-draft` element.

**The 200% zoom check measured an artefact.** It used `document.body.style.zoom = "2"`, which
scales elements without reducing `innerWidth`, so the width-based media queries that perform
the reflow never fire. Measured comparison:

| Condition | Viewport | scrollWidth | Result |
|---|---|---|---|
| 1440, no zoom | 1440 | 1440 | OK |
| 1440, `body{zoom:2}` | 1440 | **2758** | OVERFLOW |
| 720 (real 200% zoom) | 720 | 720 | **OK** |

The site reflows correctly under a real 200% zoom; the check was reporting a false positive.
It now tests a halved viewport, which is what real zoom does.

### An accessibility defect, fixed and still present elsewhere

A `<label>` that **wraps** a `<select>` absorbs every `<option>`'s text into the field's
accessible name. Measured on `/request-job-pack/`:

```
Material   exact=0  loose=4   label text: "MaterialChoose a materialMild steelCarbon steel sheet or plate…"
Units      exact=0  loose=1   label text: "UnitsMillimetres (mm)Centimetres (cm)Metres (m)Inches (in)"
```

A screen reader announces the whole option list as the field name. All six controls in
`JobPackBuilder` now carry an explicit `aria-label`, following the pattern already used by the
theme selector in `Layout.tsx:75`.

**The same defect was present in three other files, now fixed:** `Intake.tsx` (4 selects —
`Enquiry type`, `Preferred quotation currency`, `Drawing or dimension source`, `Unit system`),
`DocsExperience.tsx` (`Product area`) and `ResourceLibrary.tsx` (`Subject`). No gate exercised
those selects, so nothing failed; they had the same one-line treatment.

**A regression guard now prevents the class from returning.** The route sweep asserts that every
`<select>` on all 98 routes carries its own `aria-label` (or `aria-labelledby`, or a matching
`label[for]`) rather than relying on a wrapping label. Verified: 0 unnamed selects on `/`,
`/resources/`, `/docs/`, `/contact/`, `/request-quote/` and `/request-job-pack/`.

### One error of mine, for the record

I issued three **pairs of parallel `Edit` calls against the same file**. In each pair one write
clobbered the other, silently dropping 3 of the 6 `aria-label` edits — the tool reported success
for all six. It was caught only by grepping the built HTML and finding
`aria-label="Job type"` absent. Two edits to one file are not independent operations.

### Two decisions that are yours, not mine

1. **The draft-only acknowledgement was removed.** The old form required
   *"I understand this prepares a local draft and sends nothing. \*"* before the button worked.
   The new builder replaces that with a prominent notice paragraph, and the gate now asserts the
   notice text rather than a checkbox. The requirement in `ZYLFORGE_WEBSITE_REQUIREMENTS.md:104`
   is "clear draft-only behaviour", which the notice satisfies — but dropping a *required*
   affirmation is a behaviour change, so it should be a conscious one. Say the word and I will
   restore it as a required checkbox.
2. **Six recorded evidence dimensions are now stale.**
   `docs/website/RC2_HANDOVER_MEDIA_MANIFEST.json` is a dated snapshot — `generatedOn: 2026-09-22`,
   `mode: "read-only audit"`, baseline HEAD `0c73642`. The gate rewrites its evidence PNGs on
   every run, so six recorded `dimensions` no longer match disk
   (`website-home-1440`, `website-home-390`, `website-light-1440`, `website-quote-draft`,
   `website-job-pack-draft`, and `website-job-pack-css-zoom-200`, which my viewport correction
   changed from `1440x7956` to `720x9144`). I deliberately **did not** edit the manifest: it is a
   dated snapshot, and rewriting its measurements would falsify the record it exists to be. It
   needs re-generating as a new dated snapshot if it is to stay authoritative.

### Still outstanding from the audit

Unchanged and untouched: the ~2,857 lines of dead source (§3), the 46 unbuilt `/docs/` topics,
the 31 written-but-unrouted documentation articles, the 3 missing lesson diagrams, and the
JSON-LD `"@type": "Product"` question.

**Fixed since:** `twitter:card` was `summary` while `og-image.png` is genuinely 1200×630
(verified by reading the PNG header, not the declaration) — X would have rendered a small
thumbnail. Now `summary_large_image`.
