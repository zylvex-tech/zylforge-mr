# ZylForge production web wave — 2026-09-28

**Status: LOCAL PRIVATE REVIEW ONLY. Not deployed. Not committed. Not pushed.**
`zylforge.com` is untouched. Indexing remains disabled (`noindex, nofollow` is still emitted on every
route, and `robots.txt` still reads `Disallow: /`). Nothing in this pass may be promoted without owner
authorisation.

This document now covers **two passes** over the same brief:

- **Part 1** — the media reconciliation (§10 of the brief) and the Job Pack revenue funnel (§8).
- **Part 2** — the continuation pass: information architecture, performance, media reproducibility,
  test-gate hardening, the documentation audit, resources, SEO readiness and product truth.

It is deliberately explicit about what it did *not* do. The brief spans eighteen sections, several of
which are large enough to need their own pass, and reporting them as complete would be the exact
failure this project is built to avoid.

---

## 1. Status of all eighteen brief sections

| Brief § | Section | State |
|---|---|---|
| 1 | Owner decisions resolved | **done** — H1 is `Engineering from intent to execution.`; eight themes kept; the service CTA stays primary |
| 2 | Do not repeat the completed pass | **honoured** — §8/§10 improvements preserved, no churn |
| 3 | Information architecture (brief §6) | **done** — reconciliation recorded; **no route changed**; one duplication for the owner |
| 4 | Home page (brief §7) | **done** — the approved H1 is applied, dual proposition intact |
| 5 | Gallery (brief §11) | **done** — taxonomy reconciled, browser tests cover every filter |
| 6 | Resources (brief §12) | **done** — 17 published resources, 8 subject filters, browser coverage added |
| 7 | Documentation (brief §13) | **done** — 49 routes audited; 9 duplicate headings fixed; regression gate added |
| 8 | Fabrication commercial family | **done** — all three routes complete and claim-disciplined |
| 9 | Media provenance / reproducibility | **done** — policy written, gate rewritten; **47 published derivatives still untracked** (owner) |
| 10 | Dead media governance code | **partial** — reconciled earlier; unused declarations remain (harmless) |
| 11 | Test-gate hardening | **done** — five mutation proofs, one new gate, one new mutation proof |
| 12 | Mobile and performance | **done** — two real defects fixed; doc routes −78.6% |
| 13 | SEO and private review | **done** — prepared, validated, **not activated** |
| 14 | Product truth | **done** — reconciled against engineering Wave B; **no claim changed**; two stale statements flagged |
| 15 | Real product capture plan | **done as a plan** — all captures remain **BLOCKED** on real products |
| 16 | Final verification | **done** — §10 below, run on the frozen tree |
| 17 | Update report | **this document** |
| 18 | Stop conditions | **honoured** — nothing deployed, published, committed or pushed |

**No route was added, removed or renamed in either pass.** The site builds 134 routes before and
after.

---

## 2. Before state (measured, not inherited)

Every figure below was re-derived from source during this pass. The previous media ledger described 13
routes for a 134-route site; it had drifted because nothing enforced it.

- **Routes:** 134 (`find dist -name index.html | wc -l`).
- **Ambient video:** 9 routes (`AMBIENT_ALLOWED_EXACT`), of which 4 are full-bleed
  (`AMBIENT_FULL_BLEED`: `/`, `/products/zylforge-engineering/`, `/services/`, `/aeri/`).
- **Drawn field:** `fieldAllowedOn` is everything except 13 prohibited prefixes, which cover **63**
  routes (49 under `/docs/`, 4 under `/legal/`, 10 singles). The field therefore ran on **71**.
- **Stills:** 22 routes (`conceptByPath` — 6 identity, 16 concept).
- **Diagrams:** 11 routes (`figureByPath`).
- **Inline clips:** 2 routes.
- **Motion registry:** 7 clips, of which **3 rendered nowhere** (§5).

---

## 3. Route changes

**None, in either pass.** 134 → 134. No path was added, removed, renamed or redirected.

The brief asks that useful legacy URLs be preserved. They are, and
`docs/website/LEGACY_REDIRECT_MAP.md` remains a **proposal**, because this build has no redirect
mechanism — a static prerendered site with no server-side rewrite cannot enforce one. Adding 26
redirects would be writing a promise the deployment cannot keep, so none were added.

The brief's information-architecture reconciliation is now **complete** and recorded in
`docs/website/INFORMATION_ARCHITECTURE_RECONCILIATION_2026-09-28.md`, with the full route ledger in
`docs/website/ROUTE_LEDGER_2026-09-28.md`. It concludes that **no route needs to be removed or
renamed**: every route has a semantic purpose, the sitemap is complete, and the one genuine
duplication (`/platform/` vs `/products/platform/`) is a positioning decision rather than a defect.

---

## 4. Job Pack revenue funnel (§8)

`apps/web/src/site/JobPackBuilder.tsx` renders on **two** routes: `/services/fabrication-job-pack/`
(the offer) and `/request-job-pack/` (the configure step).

Before this pass the form captured project type, fabrication type, dimensions, material, quantity,
process, deadline and notes. It was **missing seven of the fields the brief lists**. All seven are now
captured:

| Added field | Where | Note |
|---|---|---|
| Thickness or stock | Section 2 | Numeric input beside dimensions |
| Surface finish | New section 3 · Finish and process | 6 options + "Advise me" |
| Welding requirements | Section 3 | 5 options + "Not sure yet" |
| Machining requirements | Section 3 | 5 options + "Not sure yet" |
| Drawings available? | New section 4 · Drawings and references | 5 options + "Not sure yet" |
| Reference images or files | Section 4 | Free text |
| Location | Section 6 · Contact | Free text |

The deliverable list now names a neutral file — *"3D model or neutral file (STEP / DXF)"* — which is
the honest wording: it names a file format rather than promising a CAD system's output.

Sections were renumbered to nine. The draft-to-text output gained `-- Finish and process --` and
`-- Drawings and references --` sections, plus thickness under Dimensions and location under Contact,
so the brief the visitor copies out is complete.

**Two deliberate limits, both stated on the page rather than left implicit:**

- **Nothing is uploaded.** The drawings hint says so directly: *"Nothing is uploaded from this page,
  because no upload path is commissioned."* A reference-files field that silently discarded a file
  would be worse than no field.
- **Nothing is sent externally.** There is no submit-to-server path. The visitor prepares a brief and
  copies it; the brief's §8 requirement not to send externally without an explicit workflow and consent
  is satisfied by there being no send path at all.

**What this does not establish.** The funnel captures a brief; it does not establish that any named
deliverable can be produced, priced or scheduled. No cost, turnaround or acceptance is offered
anywhere, and the page says so. The claim matrix carries this as `AVAILABLE HUMAN SERVICE` — the only
row in the continuation ledger with that class, and the only row where it is justified.

---

## 5. Immersive media reconciliation (§10) — the main finding

### 5.1 The matrix was fiction

`docs/media/MEDIA_PAGE_MATRIX.md` described **13 routes** for a **134-route** site. It was not enforced
by any gate, so it drifted silently. It is now a genuine page-by-page reconciliation: **86 distinct
route rows**, organised by journey, each with its ambient treatment, still, diagram, inline motion,
status and release gate. The 49 `/docs/` routes are reconciled as a grouped family with per-group
counts that sum to 49.

`docs/media/MEDIA_GENERATION_BRIEFS.md` was rewritten alongside it: status of every brief, the
existing 22 briefs preserved unchanged, **5 new briefs** for the surfaces that have no treatment at all
(the 3 fabrication routes and the 2 product-family gaps), and an explicit blocked list.

### 5.2 Three registered clips rendered nowhere

This is the pass's substantive defect. **Three of the seven registered motion clips had no
`<InlineMotion>` call site anywhere in `src/`:**

| Clip | Verdict | Rendered on |
|---|---|---|
| `cad-to-physical` | `INLINE_CONCEPT` | nothing |
| `learn` | `INLINE_EDITORIAL` | nothing |
| `zylcode` | `GALLERY_ONLY` | nothing |

`GalleryPage` did not import `InlineMotion`, so the one clip whose verdict is *gallery-only* was the one
clip the gallery did not show. A plausible-looking alternative explanation was checked and eliminated:
`VideosIndex` renders `brand-film-web` from **`media-manifest.ts`**, a different registry — so `/videos/`
was never a placement for these clips, and my first draft of the matrix wrongly said it was.

All three are now placed where their owner verdict permits, and **all seven clips are placed**:

| Clip | Placed on | Surface |
|---|---|---|
| `cad-to-physical` | `/products/zylforge-engineering/cad/` | editorial |
| `learn` | `/learn/` | editorial |
| `zylcode` | `/gallery/` | gallery |

Verified by content in the built HTML, not by status code:
`data-motion-id="cad-to-physical"` on the CAD route, `data-motion-id="learn"` on `/learn/`,
`data-motion-id="zylcode"` on `/gallery/`.

### 5.3 The placement gate had no coverage at all

- `INLINE_MOTION_IDS` and `GALLERY_MOTION_IDS` are exported and **never consumed**.
- `playingInlineCount()` is exported with the comment *"Used by the verifier"* and **is called by no
  verifier**. The comment is false.
- `InlineMotion` emits `data-motion-id` and `data-motion-placement`; **nothing reads them.**

So the owner-verdict placement gate — the mechanism meant to stop a clip appearing where its verdict
forbids — was only as strong as the call sites someone remembered to write. It was untested.

### 5.4 The gate, and the vacuous check I nearly shipped

`apps/web/scripts/verify-docs.mjs` now checks both media documents, asserts **≥80 distinct route rows**
(actual: 86) with well-formed route cells, and asserts every clip in the registry has a call site.

**The first version of the clip check was vacuous.** It searched the source for the literal
`id="zylcode"` — which `HomeRC2.tsx` satisfies with `<h2 id="zylcode">`, an unrelated DOM anchor.
Deleting the gallery placement entirely still passed the gate. I found this only because I tested the
assertion by deleting the thing it was supposed to protect.

The check now parses the three real placement routes structurally: `<InlineMotion id="…" />` across
`src`, `PAGE_MOTION` entries in `App.tsx`, and the `AMBIENT_DARK`/`AMBIENT_LIGHT` constants in
`AmbientBackground.tsx`. **Proved to bite:** deleting the gallery placement produces
`registered motion clips with no call site anywhere in src: zylcode`; restoring it passes.

The lesson is recorded in the project memory: *a check a heading can satisfy is not a check — prove a
new assertion fails before trusting that it passes.*

### 5.5 Media generated: none, deliberately

No new asset was generated. The reasons are specific:

- The deficit is **structural**, not a shortage of images. Three clips unrendered, four gallery filters
  with no items, forty-eight doc routes with one diagram between them — a new picture closes none of
  those.
- The highest-risk gap is `/products/zylforge-engineering/fea/`. It is an analysis surface. A generated
  "analysis result" is the most damaging asset this site could publish. It stays empty.
- Every asset needs a provenance record in `media-manifest.ts` before it is referenced, and the rights
  position for the existing motion set is still unresolved (`productionEligibility: false` for all
  seven clips). Adding more unprovenanced media would deepen that problem.

Five exact briefs were written instead, and the blocked slots are recorded as blocked.

---

## 6. Home page dual proposition (§7)

The page **already satisfies most of §7**. The payload description reads:

> *"Fabrication job packs you can commission today, and a deterministic engineering platform in active
> development: intent, approval, kernel execution, measurement and evidence."*

That is the two-proposition structure the brief asks for, stated in one sentence. The primary CTA is a
`className="button"` link to `/request-job-pack/` (three placements: hero, mid-page, final CTA). The
secondary route to the product is a text link, *"Explore Engineering →"*, to
`/products/zylforge-engineering/`.

**Two things need your decision, and I did not change either:**

1. **H1 conflict.** The brief's §7 suggests `ENGINEERING FROM INTENT TO EXECUTION`. The page currently
   renders the wording from the *previous* brief: `Engineering Intelligence. / From fabrication
   requirement to verified engineering output.` These are different claims about what the company is.
   I left the existing H1 in place rather than silently override a deliberate earlier decision, but
   this needs one owner call.
2. **Secondary CTA weight.** The product route is a text link while the service route is a button. If
   the dual proposition is meant to read as genuinely dual, the secondary may deserve button weight —
   or the asymmetry may be intentional, since the service route is the one that reaches a person today.

---

## 7. Claim discipline

No claim was upgraded anywhere in this pass. Specifically:

- Nothing was promoted from `IMPLEMENTED`, `TESTED` or `UI_WIRED` to `RUNTIME_VERIFIED`.
- **No test count is published**, and none was added. Two 2026-09-27 records disagree (868 vs 793), so
  a count is not a claim.
- `PUBLIC_CLAIM_MATRIX.md` is untouched: the frozen 2026-09-17 ledger remains exactly 28 rows, and the
  continuation remains 13 rows.
- New page copy added in this pass was checked against the site-wide banned-vocabulary test before it
  was written. Note that `MEDIA_PAGE_MATRIX` is itself on that banned list — it must never reach page
  copy, and it does not.

---

## 8. Themes (§5) — audited, decision owed

**Eight themes exist** in `themeRegistry.ts`: `zylforge`, `forge`, `precision`, `blueprint`, `alloy`,
`field`, `midnight`, `ocean`. Only `precision` declares `colorScheme: "light"`.

Each is more than a colour swap — the registry drives background, surface, accent, glow, grid and media
treatment, and the browser gate asserts body, muted and button contrast on all eight.

The brief's §5 says to expose **six** polished production themes *"if six is now the intended production
set"*. That conditional is the owner's to resolve. Retiring two themes would need a decision on which
two, and would invalidate the eight-theme contrast matrix. **No theme was changed.**

---

## 9. Part 2 — the continuation pass

Part 1 recorded the gallery, resources and documentation as *audited, not rebuilt*. Part 2 rebuilt
what could be rebuilt without inventing evidence, and recorded precisely what could not.

### 9.1 Information architecture (brief §3)

`docs/website/ROUTE_LEDGER_2026-09-28.md` — 134 rows, ten groups, with title, kind, navigation and
footer exposure, sitemap status, inbound count and word count. Generated, not hand-written, so it
cannot drift from the build without the gate noticing.

`docs/website/INFORMATION_ARCHITECTURE_RECONCILIATION_2026-09-28.md` — findings and decisions.

**No route was added, removed, renamed or redirected.** Three findings are worth the owner's time:

- **`/platform/` (3,187 words) and `/products/platform/` (2,258 words) are a genuine duplication.**
  Both carry 134 inbound links and both appear in navigation. Establishing which is canonical requires
  a positioning decision, so **nothing was deleted** and the finding is recorded as
  `OWNER_INPUT_REQUIRED`.
- **`/accessibility/` and `/company/team/` are genuinely orphaned** — verified by grepping the built
  HTML for `href=` occurrences: zero. They are in the sitemap but reachable from nowhere.
- **The 26 proposed legacy redirects cannot be enforced.** This is a static prerendered build with no
  server-side redirect mechanism, so adding them would be writing a promise the deployment cannot
  keep. **None were added.**

### 9.2 Gallery (brief §5)

The gallery previously declared 12 filters of which 4 — `Android`, `iOS`, `Documents`, `Evidence` —
could only ever render the empty state, because nothing tested the surface.

It now carries **9 categories across 28 items, every one of them populated**. The browser gate walks
every filter and asserts each returns items *and* changes the result set, so an empty or inert filter
fails the build. The gate also asserts the `zylcode` clip's owner verdict (`GALLERY_ONLY`) is honoured
on this surface and nowhere else, exercises the keyboard dialog open/close path, and checks the
390px layout for overflow.

### 9.3 Resources (brief §6)

**17 published resources across 7 categories**, all pointing at real built routes, all with a
`Published` availability — no placeholder file is advertised. Search and subject filtering already
existed; what was missing was coverage. A **browser check was added** that mirrors the gallery block:
every subject filter must return items and change the result set, a no-match search must render the
empty state, clearing the search must restore the full set, and the layout must not overflow at 390px.
It reports: *17 resources, 8 subject filters, every one returns items and changes the result set.*

The page states the honest future slot — *"New formats such as PDFs, worksheets and datasets appear
only when their reviewed files are ready"* — rather than showing an empty shell.

### 9.4 Documentation (brief §7)

`docs/website/DOCUMENTATION_AUDIT_2026-09-28.md` is the full audit. Headline result:

- **All 49 doc routes clear the 2,000-word floor** — minimum 2,110 (`/docs/zylcode/projects/`),
  maximum 3,294 (`/docs/`), median 2,573. No route is thin, so no content was written to raise a
  count.
- **A real defect was found and fixed: nine headings were rendered twice on a single page, across
  seven routes.** The cause is structural — a page renders both its short `concepts` summary and its
  long-form `sections` as `<h2>`, so a shared idea produced two identical anchors. The section heading
  was disambiguated in each case; **no paragraph was changed**. A seventh route,
  `/services/how-it-works/`, had the same class of defect for an unrelated reason: its four-stage
  process read Prepare → Review → Agree → **Prepare**, which also produced duplicate React keys.
- **A regression gate was added** — *no route repeats a heading, so each heading text is a unique
  anchor* — and **proved to bite** by reintroducing the collision and observing the exact failure
  (`/services/how-it-works/ -> "Prepare" x2`).
- **Eight routes are flagged `NEEDS_FIGURE` as a recommendation only.** No figure was drawn: a
  published figure needs a provenance record first, and the brief's own "do not mechanically add
  diagrams" and "no filler" point the same way. `/docs/engineering/fea/` is deliberately excluded
  from the list — an illustration of an analysis result is the most damaging asset the site could
  publish.
- **Four of the brief's "prioritise" topics cannot be strengthened at all.** System Requirements,
  Troubleshooting, Getting Started (install) and Releases are among the 16 unpublished topics,
  blocked on evidence that does not exist. Publishing them would produce the empty scaffold pages the
  brief forbids.

### 9.5 Fabrication commercial family (brief §8)

All three routes are complete and live: `/fabrication/`, `/fabrication/material-estimation/` and
`/fabrication/qa-documentation/`. They carry the strictest claim discipline on the site — no job pack
is described as generated automatically, no price, turnaround or acceptance appears, and no
certification or inspection authority is claimed. They link into the Job Pack, BOM/cut list and
engineering-documentation routes rather than restating them.

### 9.6 Media reproducibility (brief §9)

`docs/media/MEDIA_REPRODUCIBILITY_POLICY.md`. This section contains the pass's most uncomfortable
finding.

**The media gate was passing vacuously.** `check-media.mjs` shelled out to `git check-ignore` and
swallowed the error, so the "published assets are not ignored" assertion compared against an
always-empty set. It had never tested anything. The cause is environmental — Node cannot spawn a
child process here at all — but the effect was a green check protecting nothing.

The gate now computes the ignore decision **in process** from the rule text, asserts the parsed
published set is non-trivial before using it, and reports **`NOT RUN`** rather than `PASS` when git is
unavailable.

Measured truth: **94 files under `public/media`; 55 published; only 8 published assets tracked; 47
published-but-untracked; 32 ignored; ≈130 MB ignored.** A fresh clone therefore **cannot rebuild the
site.** `.gitignore` was reworked and the rebuilt gate immediately found a real defect — the social
card `social/og-image.png` is published and shipped in every page head, yet was caught by a blanket
`*.png` rule. Fixed.

**The 47 untracked derivatives remain untracked.** Committing them is a repository-policy decision,
not a website one, and nothing was committed.

### 9.7 Dead media governance code (brief §10)

`INLINE_MOTION_IDS`, `GALLERY_MOTION_IDS` and `playingInlineCount()` are exported, documented as
"used by the verifier", and consumed by nothing. The `data-motion-*` attributes emitted by
`InlineMotion` were read by no test.

Three of seven registered clips previously rendered nowhere; all seven are now placed, and
`verify-docs.mjs` asserts every registered clip has a structural call site. The declarations remain —
removing them is safe but touches the motion registry, and they are now harmless. Recorded, not
churned.

### 9.8 Test-gate hardening (brief §11)

`docs/website/TEST_GATE_HARDENING_2026-09-28.md`. The `id="zylcode"` lesson — a check a heading can
satisfy is not a check — was applied across the verification scripts, and **five mutation proofs**
were run: each break produced the expected failure and each restore the expected pass.

New assertions this pass: the client search index must agree with every route's embedded payload; the
search surfaces must stay inside a 400 kB eager budget; packaged media must be both present **and**
referenced by at least one built page; `check:depth` must see at least 120 routes; and no route may
repeat a heading. The last of these was itself proved by mutation.

### 9.9 Mobile and performance (brief §12)

`docs/website/MOBILE_AND_PERFORMANCE_2026-09-28.md`. Two real defects, both fixed:

- **The `pages` chunk (1,307.54 kB) was reachable from the client** through the search surfaces. It
  was removed from the client entirely and replaced by a generated route index (43 kB).
- **Doc routes downloaded the whole article corpus.** Splitting `DocArticlePage` out of
  `DocsExperience` and resolving related-doc titles on the server cut doc-route weight from
  **933.7 kB to 199.9 kB — a 78.6% reduction on 49 of 134 routes.**

**No route now exceeds 258 kB of JavaScript.** Lazy media loading is preserved, nothing autoplays, and
reduced-motion behaviour is unchanged.

### 9.10 SEO readiness (brief §13)

`docs/website/SEO_READINESS_2026-09-28.md`. The SEO layer was **already production-ready and merely
gated**; nothing needed building. Validated: unique titles and descriptions across all 134 routes,
canonical on every route, OpenGraph and Twitter cards with a shipping 1200×630 image, parseable
JSON-LD on every route, a well-formed 133-entry sitemap, and a `robots.txt` that blocks all crawling.

**Indexing was not switched on, and must not be.** The document records the exact three-line diff
that would enable it, and one decision the owner has to make first: **the canonical host is
`www.zylforge.com` while the brief refers to `zylforge.com`** — one must 301 to the other, and that
choice must be made before indexing, not after.

### 9.11 Product truth (brief §14)

`docs/website/PRODUCT_TRUTH_RECONCILIATION_WAVE_B_2026-09-28.md`. The engineering repository has
moved past the commit the website was reconciled against:

| | |
|---|---|
| Website reconciled against | `49c5abe` (Wave A, 2026-09-27) |
| Engineering HEAD now | **`feaf8f3`** — *feat(cad): checkpoint Wave B parametric modelling and solver work* |

Wave B adds Revolve Cut, fixes a hole-placement defect (the replay bridge had discarded `position`
and `direction` and drilled at the origin), and reports solver DOF diagnostics and a CAD-013 mirror
extension.

**No published claim was changed.** Two website statements are now stale — *in the understating
direction* — and both would be **upgrades**, which `RUNTIME_VERIFIED` discipline forbids on kernel and
unit tests alone. One of them (`planar-face attachment`) is genuinely ambiguous in the engineering
record: Wave B exercises CAD-013 through a **named work plane**, not through a **face of a body**,
and the website's claim is specifically about the face-derived case. Both are recorded as owner
decisions rather than guessed at.

Claims that remain **confirmed** by Wave B: arcs and splines are a documented kernel gap; kernel
tangency is simplified; installed-runtime confirmation is still absent; every claim-matrix row stays
"in development".

### 9.12 Real product capture plan (brief §15)

`docs/media/REAL_PRODUCT_CAPTURE_PLAN.md` specifies eleven captures — eight ZylForge (ZF-01…ZF-08) and
three ZylCode (ZC-01…ZC-03) — each with route, required state, window size, sensitive-data exclusions,
caption, the claim it would support, and an approval requirement. **Every capture remains BLOCKED.**
No substitute was generated, and none will be.

---

## 10. Test results (brief §16)

Every command below was run against **this working tree, after a full rebuild**. Results are exact and
current — no figure is carried over from an earlier pass.

The gates were invoked with the repository's bundled Node binary rather than through `npm run`,
because the npm wrapper is intermittently blocked in this environment. The scripts executed are
identical; only the launcher differs.

| Gate | Command | Result |
|---|---|---|
| Typecheck | `tsc -b` | **pass** — exit 0, no diagnostics |
| Build | `vite build` → `vite build --ssr` → `prerender.mjs` | **pass** — exit 0, **134 routes prerendered**, `LOCAL REVIEW ONLY; indexing disabled` |
| Static | `node --test verify-static.mjs verify-media-routes.mjs verify-depth.mjs` | **pass** — **13 tests, 13 pass, 0 fail** |
| Unit | `node --test verify-enquiry.ts` | **pass** — 4 tests, 4 pass, 0 fail |
| Media | `check-media.mjs` | **pass** — 4 unchanged SVGs; 18 present JPEG hashes unchanged; **55 published assets exist, are referenced and are not git-ignored; 54 references all resolve and all ship** |
| Docs | `verify-docs.mjs` | **pass** — 6 documents, 50 local links, four asset records, 28 frozen claim rows, 13 continuation claim rows, 2 media documents, 86 distinct matrix routes, 7 placed motion clips |
| Depth | `node --test verify-depth.mjs` | **pass** — 2 tests, 2 pass (the 2,000-word `<main>` floor) |
| Format | `prettier --check src index.html vite.config.ts scripts` | **pass** — all matched files use Prettier code style |
| Browser | `verify-browser.cjs` | **pass** — exit 0, **134 routes × 8 widths = 1,072 cases**, **16 checks**, 8 themes ≥ AA, **min button contrast 5.17**, zero console errors |

### 10.1 What moved since Part 1

| Gate | Part 1 | Now | Why |
|---|---|---|---|
| Static | 10 tests | **13 tests** | The heading-uniqueness gate, the search-index agreement check and the eager byte budget were added. |
| Browser | 14 checks | **16 checks** | The Resources block and the gallery filter sweep. |
| Media | `PASS` (vacuous) | **`PASS` (real)** | The gate previously compared against an always-empty set. |

`test:browser` **stops at its first failure**, so a pass means every one of the 1,072 responsive cases
ran. The gate is a two-minute run and was executed twice on this tree — once after the code froze and
once again for this record — with identical results.

### 10.2 One result is deliberately not a pass

`check:media` reports:

```
NOT RUN: git cross-check (git could not be spawned from this process).
```

This is not a failure and it is **not reported as a pass**. Node cannot spawn a child process in this
environment, so the `git check-ignore` cross-check cannot run here. The gate computes the ignore
decision in-process instead, and states plainly which half of its evidence is missing. Re-running in a
normal shell or CI will fill it in.

### 10.3 Environment notes

- The build was written to a log file, never piped to `head`/`tail` — SIGPIPE can leave a partial
  `dist`.
- A directory rename is blocked in this environment, so `clean-dist.mjs` cannot move `dist/` aside and
  builds run in place. Stale hashed chunks were pruned and the output verified to contain **44 assets,
  0 unreferenced**, before the gates were run.
- An earlier pruning script of mine was **wrong and destructive**: it treated "not named in an HTML
  file" as "unreachable", but Vite emits lazy route chunks as `import("./X.js")` inside other chunks,
  so only two assets are ever named in HTML. It deleted 61 live chunks. The mistake was caught
  immediately, the chunks were regenerated by a rebuild, and the replacement script resolves
  reachability properly. Recorded because it is exactly the class of error this pass exists to catch.

---

## 11. Performance (brief §12) — two defects found and fixed

Part 1 measured without changing anything. Part 2 found two real defects.

| Asset | Size | Gzip | Loaded by |
|---|---|---|---|
| Entry `index-*.js` | **203.21 kB** | 64.09 kB | every route |
| `index-*.css` | 50.26 kB | 10.34 kB | every route |
| `DocsExperience-*.js` (lazy) | 751.66 kB | 212.68 kB | `/docs/` and the search surfaces only |
| `page-index-*.js` (lazy) | 40.51 kB | 11.27 kB | the search surfaces |
| `VideosIndex-*.js` (lazy) | 32.53 kB | 8.05 kB | `/videos/` |
| `HomeRC2-*.js` (lazy) | 17.76 kB | 4.83 kB | `/` |
| `Discovery-*.js` (lazy) | 17.27 kB | 5.25 kB | `/gallery/`, `/search/`, `/faq/`, `/products/compare/` |
| `JobPackBuilder-*.js` (lazy) | 16.61 kB | 5.75 kB | the two Job Pack routes |
| `InlineMotion-*.js` (lazy) | 2.33 kB | 1.18 kB | routes with an inline clip |

### 11.1 The `pages` chunk was reachable from the client

The search surfaces (`Discovery`, `AssistantShell`) imported `content/pages` to build their index,
which pulled a **1,307.54 kB** chunk into the client graph. It is now removed from the client
entirely: a generated route index (`src/content/page-index.ts`, 40.51 kB) supplies the search corpus,
and `verify-static.mjs` asserts the index agrees with every route's embedded payload.

### 11.2 Doc routes downloaded the whole article corpus

`DocArticlePage` lived in `DocsExperience.tsx`, which imports `content/docs-articles`. Because they
shared a chunk, **every one of the 49 doc routes downloaded the entire article corpus to render one
article**. Splitting the component out and resolving related-doc titles on the server cut doc-route
weight from **933.7 kB to 199.9 kB — a 78.6% reduction on 49 of 134 routes.**

**No route now exceeds 258 kB of JavaScript.**

### 11.3 What did not change

The entry bundle moved 202.57 → 203.21 kB (+0.64 kB), the cost of two new `PAGE_MOTION` headings whose
copy lives in `App.tsx` and is therefore entry-bundle copy — unlike content modules, which land in the
lazy chunk. The three inline placements add no entry cost: `InlineMotion` was already imported and
every clip is `preload="none"`.

Lazy media loading is preserved, nothing autoplays, and reduced-motion behaviour is unchanged. The
browser gate asserts no horizontal overflow across 8 widths from 320px to 1920px.

---

## 12. Accessibility

No regression, and one inherited property worth restating:

- 8 themes pass AA for body, muted and button text; minimum button contrast **5.17**.
- Every `<select>` on every route has its own accessible name (asserted site-wide).
- Inline clips never autoplay, always carry a poster, a caption and an accessible name, and honour
  `prefers-reduced-motion` via the poster. No `<track>` is rendered, deliberately — these are wordless
  illustrations, and an empty caption track would advertise a control that does nothing.
- The drawn field renders one static frame under reduced motion and costs 0 network bytes.

---

## 13. Remaining blockers and owner decisions

### 13.1 Closed since Part 1

| Was a blocker | Now |
|---|---|
| H1 wording conflict | **Closed** — the page renders `Engineering from intent to execution.` |
| Gallery untested, 4 empty filters | **Closed** — 9 categories, 28 items, all populated; every filter browser-tested |
| Resources untested | **Closed** — browser coverage added for search and every subject filter |
| `check:depth` could fold into `test:static` | **Still open, deliberately** — it passes 2/2 and folding it in is a small governance change, not a defect |
| Gallery category axis | **Superseded** — the current 9 categories are all populated, so the brief's axis is a naming preference rather than a fix |

### 13.2 Open — owner input required

| # | Item | What is needed |
|---|---|---|
| 1 | **Canonical host** (`www.zylforge.com` vs `zylforge.com`) | Decide before indexing. One must 301 to the other. See `SEO_READINESS_2026-09-28.md` §2. |
| 2 | **47 published media derivatives are untracked** | Commit them, or add a deterministic regeneration step. **A fresh clone cannot rebuild the site today.** |
| 3 | **`/platform/` vs `/products/platform/` duplication** | Two live routes, 3,187 and 2,258 words, both in navigation. Nothing was deleted. |
| 4 | **Motion rights unresolved** | `productionEligibility: false` for all 7 clips. Generator, model, licence tier and commercial-use rights are unrecorded. |
| 5 | **Six-theme decision** | Eight themes exist. Confirm whether six is the production set, and which two retire. |
| 6 | **Solver-diagnostics wording** | Engineering now reports the kernel returns DOF analysis. The site says it does not. Soften now, or wait for runtime evidence. |
| 7 | **Planar-face attachment (CAD-013)** | Wave B exercises CAD-013 through a *named work plane*, not a *face of a body*. The site claims the face-derived case is not implemented. Needs an engineering read, not a summary. |
| 8 | **Eight `NEEDS_FIGURE` doc routes** | Approve or decline. No figure was drawn, because each needs a provenance record first. |
| 9 | **Whether the site should name specific operations** | A positioning decision: the site currently describes directions, not features. |

### 13.3 Open — blocked on evidence that does not exist

| # | Item | Why it cannot proceed |
|---|---|---|
| 1 | **No runtime captures exist** | `/products/zylforge-engineering/` and `/products/zylcode/` blocked slots stay empty. See `docs/media/REAL_PRODUCT_CAPTURE_PLAN.md`. |
| 2 | **16 doc topics stay unpublished** | Install captures, requirement tables, release records and signed contracts do not exist. Publishing them would produce the empty scaffold pages the brief forbids. |
| 3 | **Four brief "prioritise" topics** | System Requirements, Troubleshooting, Getting Started (install) and Releases are among the 16 above. |
| 4 | **26 legacy redirects** | A static prerendered build has no server-side redirect mechanism, so they would be an unenforceable promise. None were added. |

### 13.4 Recorded, not fixed

- **Dead declarations** — `INLINE_MOTION_IDS`, `GALLERY_MOTION_IDS`, `playingInlineCount()` and the
  unused `data-motion-*` attributes. All seven registered clips are now placed and the placement is
  gated, so the declarations are harmless. Removing them is safe but touches the motion registry.

---

## 14. Files changed

### 14.1 Part 1 — media reconciliation and the Job Pack funnel

**Application code**

- `apps/web/src/App.tsx` — `PAGE_MOTION` gained two entries (`/products/zylforge-engineering/cad/` →
  `cad-to-physical`, `/learn/` → `learn`).
- `apps/web/src/site/Discovery.tsx` — imports `InlineMotion`; `GalleryPage` renders
  `<InlineMotion id="zylcode" surface="gallery" />`.

**Gates**

- `apps/web/scripts/verify-docs.mjs` — media-document checks: both media docs asserted to exist with
  titles; ≥80 distinct route rows in the matrix; every registered motion clip asserted to have a
  structural call site.

**Documents**

- `docs/media/MEDIA_PAGE_MATRIX.md` — rewritten. 13 rows → 86 distinct routes.
- `docs/media/MEDIA_GENERATION_BRIEFS.md` — rewritten. 22 briefs preserved, 5 new, blocked list added.

### 14.2 Part 2 — continuation

**Application code**

| File | Change |
|---|---|
| `src/App.tsx` | `relatedDocs` prop threaded to `DocArticlePage`. |
| `src/entry-server.tsx` | Resolves `relatedDocs` server-side; drops unpublished targets. |
| `src/main.tsx` | DEV fallback resolves `relatedDocs` identically. |
| `src/site/DocArticlePage.tsx` | **New.** Imports no content at all — the reason doc routes fell 78.6%. |
| `src/site/DocsExperience.tsx` | Trimmed to 98 lines; import narrowed to the taxonomy. |
| `src/site/lazyRoutes.ts` | `DocArticlePage` repointed to its own lazy chunk. |
| `src/content/route-payload.ts` | `RoutePayload` gained `relatedDocs`. |
| `src/content/page-index.ts` | **New, generated.** 134 route entries for the search corpus. |
| `src/content/depth/docs-developers.ts` | 1 section heading disambiguated. |
| `src/content/depth/docs-engineering-downstream.ts` | 1 section heading disambiguated. |
| `src/content/depth/docs-platform.ts` | 4 section headings disambiguated. |
| `src/content/depth/docs-zylcode-learn.ts` | 3 section headings disambiguated. |
| `src/site/ServiceDetail.tsx` | Stage 4 of `/services/how-it-works/` renamed `Prepare` → `Assemble`. |

**Gates**

| File | Change |
|---|---|
| `scripts/check-media.mjs` | Rewritten: ignore decision computed in-process; asserts a non-trivial published set; reports `NOT RUN` instead of `PASS` when git cannot spawn. |
| `scripts/verify-static.mjs` | Four new assertions — client search index vs payload, eager byte budget, **no route repeats a heading**, and the home-page `<h1>` exemption closed. |
| `scripts/verify-browser.cjs` | New Resources block: every subject filter returns items and changes the result set; empty search state; 390px overflow. |
| `scripts/verify-media-routes.mjs` | Now asserts packaged **and** referenced by a built page. |
| `scripts/verify-depth.mjs` | `MIN_ROUTES = 120` guard. |
| `scripts/gen-page-index.mjs` | **New.** Generates `page-index.ts`; `--check` mode; Prettier-shaped output. |
| `.gitignore` | Media block reworked; three negations added; the `generated/*.png` comment corrected; **`dist-*/` added**, which took 28 untracked-and-unignored build directories out of `git status`. |

**Documents**

| File | Status |
|---|---|
| `docs/website/DOCUMENTATION_AUDIT_2026-09-28.md` | **New** — the 49-route audit. |
| `docs/website/SEO_READINESS_2026-09-28.md` | **New** — prepared, not activated. |
| `docs/website/PRODUCT_TRUTH_RECONCILIATION_WAVE_B_2026-09-28.md` | **New** — no claim changed. |
| `docs/website/ROUTE_LEDGER_2026-09-28.md` | **New** — 134 generated rows. |
| `docs/website/INFORMATION_ARCHITECTURE_RECONCILIATION_2026-09-28.md` | **New** — no route changed. |
| `docs/website/MOBILE_AND_PERFORMANCE_2026-09-28.md` | **New** — two defects fixed. |
| `docs/website/TEST_GATE_HARDENING_2026-09-28.md` | **New** — five mutation proofs. |
| `docs/media/MEDIA_REPRODUCIBILITY_POLICY.md` | **New** — 94 files classified. |
| `docs/media/REAL_PRODUCT_CAPTURE_PLAN.md` | **New** — 11 captures, all BLOCKED. |
| `docs/website/ZYLFORGE_PRODUCTION_WEB_WAVE_2026-09-28.md` | **This document.** |

**Project memory**

- `.workbuddy-ai/memory/MEMORY.md` — consolidated and rewritten; the previous version had grown past
  the injection limit and was being truncated on load.
- `.workbuddy-ai/memory/2026-09-28.md` — appended with both continuation passes.

**Scratch, deleted before the pass finished.** Measurement scripts and logs lived in
`apps/web/.zf-work/` and were never part of the build or the repository.

---

## 15. Routes to review locally

Preview is served from `dist` on `127.0.0.1:4174`. **Verify by content, never by status code** — an SPA
returns 200 for every path, including routes it does not have.

| Route | What to look at |
|---|---|
| `/products/zylforge-engineering/cad/` | New inline clip `cad-to-physical` under "From a drawing plane to a machined part". |
| `/learn/` | New inline clip `learn` under "What engineering learning looks like". |
| `/gallery/` | New inline clip `zylcode` beneath the grid — the only surface its verdict permits. |
| `/services/` | Full-bleed ambient **and** the `job-pack` inline clip. |
| `/request-job-pack/` | The extended funnel: 9 sections, the 7 new fields, the "nothing is uploaded" hint. |
| `/services/fabrication-job-pack/` | The same builder on the offer route. |
| `/aeri/` | Full-bleed ambient and the `aeri` clip. |
| `/products/zylforge-engineering/fea/` | The highest-risk gap — still has no image, on purpose. |
| `/resources/` | 17 resources, search and subject filter, the honest future-formats line. |
| `/services/how-it-works/` | The four stages now read Prepare → Review → Agree → **Assemble**. |
| `/docs/evidence/known-limitations/` | Three section headings disambiguated from the concept summary above them. |
| `/docs/zylcode/security/` | Two section headings disambiguated. |
| `/` | The H1: `Engineering from intent to execution.` with the dual proposition beneath it. |

Suggested content assertions:

```
curl -s http://127.0.0.1:4174/products/zylforge-engineering/cad/ | grep -o 'data-motion-id="[^"]*"'
curl -s http://127.0.0.1:4174/learn/ | grep -o 'data-motion-id="[^"]*"'
curl -s http://127.0.0.1:4174/gallery/ | grep -o 'data-motion-id="[^"]*"'
curl -s http://127.0.0.1:4174/index.html | grep -o '<h1[^>]*>.*</h1>'
curl -s http://127.0.0.1:4174/services/how-it-works/ | grep -o '<h3>[^<]*</h3>'
curl -s http://127.0.0.1:4174/robots.txt
```

---

## 16. What this report does not establish

- **That the site is ready to publish.** It is not deployed, nothing was promoted out of private
  review, and indexing is disabled in two independent places.
- **That the media layer is complete.** All seven clips are placed and five briefs are written, but the
  rights position for the motion set is unresolved, no runtime capture exists, and 47 published
  derivatives are untracked so a fresh clone cannot rebuild the site.
- **That the documentation is finished.** The audit establishes that no published route is thin and
  that no heading collides. It does not establish that the topics are the right topics.
- **That the eight `NEEDS_FIGURE` routes should get figures.** That is a recommendation the owner may
  decline in full.
- **That the 16 unpublished doc topics are unnecessary.** They are blocked on evidence, not judgement.
- **That Wave B works.** The engineering repository reports its own kernel and unit test results. No
  test was re-run from the website repository and no runtime was exercised. Two website statements may
  be stale as a result, and **neither was changed.**
- **That any capability works.** No claim was upgraded anywhere, no runtime was exercised, and **no
  test count is published on the site** — two engineering records disagree on the number, which is
  exactly why a count is not a claim. The only open commercial route remains the human-delivered Job
  Pack brief.
- **That the environment's `NOT RUN` is a pass.** The `git check-ignore` cross-check inside
  `check:media` did not run here, and the gate says so rather than claiming success.

### 16.1 The three things most likely to be wrong in this report

Stated deliberately, because a report that only lists its strengths is not a finding:

1. **The duplicate-heading fix disambiguated headings rather than restructuring the pages.** A
   `concepts` summary and a long-form section still describe the same idea twice on seven routes. The
   headings no longer collide, but a reader still meets the topic twice. Fixing that properly is an
   editorial decision about whether the summary earns its place.
2. **`NEEDS_FIGURE` is a judgement, not a measurement.** The eight routes were chosen because their
   text describes a sequence, a boundary or a stack. Another reader could reasonably choose eight
   different routes, or none.
3. **The product-truth reconciliation read audit documents, not implementation.** Where the audit
   summary and the code disagree — and the CAD-013 case suggests they might — this report is wrong,
   and it says so rather than picking a side.
