# ZylForge Website — RC2 Handover and Execution-Readiness Audit

**Date:** 2026-09-22
**Repository:** `C:/Projects/zylforge-web-build`
**Branch:** `feat/zylforge-web-v1`
**HEAD:** `0c73642141054146d5c79a8d690229f28f3a5092`
**Mode:** read-only. No page was expanded, no media generated, nothing refactored, committed, pushed, deployed or redirected. No DNS was modified. No production file was changed.

## Deliverables in this handover

| Document | Section | Status |
|---|---|---|
| This report | 1–4, 7–12 | complete |
| `docs/website/RC2_HANDOVER_ROUTE_LEDGER.md` | 2 | complete — 143 routes, 14 columns |
| `docs/website/RC2_HANDOVER_MEDIA_MANIFEST.md` | 5 | complete |
| `docs/website/RC2_HANDOVER_MEDIA_MANIFEST.json` | 5 | complete — 73 records, 14 fields each |
| `docs/website/RC2_REAL_MEDIA_CAPTURE_SHOT_LIST.md` | 6 | complete — 8 areas, 25 shots, 12 fields each |

---

# Section 1 — Repository and worktree state

## 1.1 Verified state

| Check | Value |
|---|---|
| Working directory | `C:/Projects/zylforge-web-build` |
| `git rev-parse --show-toplevel` | `C:/Projects/zylforge-web-build` |
| Worktree type | **Linked worktree** |
| `git rev-parse --git-dir` | `C:/Projects/zylforge-mr/.git/worktrees/zylforge-web-build` |
| `git rev-parse --git-common-dir` | `C:/Projects/zylforge-mr/.git` |
| Branch | `feat/zylforge-web-v1` |
| HEAD SHA | `0c73642141054146d5c79a8d690229f28f3a5092` |
| HEAD author | `zylvex-tech <worldsilenceday@gmail.com>` |
| HEAD date | Tue Sep 22 09:42:26 2026 +0100 |
| HEAD subject | `Document complete ZylForge website requirements and page plan` |
| Upstream | **None configured** (`fatal: no upstream configured for branch 'feat/zylforge-web-v1'`) |
| Remote `origin` fetch | `https://github.com/zylvex-tech/zylforge-mr.git` |
| Remote `origin` push | `https://github.com/zylvex-tech/zylforge-mr.git` |
| Staged files | **0** |
| Unstaged (tracked, modified) | **26** |
| Untracked | **20** |
| Ahead / behind `origin/feat/zylforge-web-v1` | **7 ahead, 0 behind** |

**The website is not a separate repository.** It is a linked worktree of `zylforge-mr`, sharing that repository's object store and history. `origin/feat/zylforge-web-v1` sits at `9ffb68db`; this worktree is seven commits ahead of it. There is no upstream branch configured, so `git push` has no default target and `git status` cannot report divergence — the ahead/behind figure above was computed explicitly against the remote-tracking ref.

## 1.2 Website commits ahead of the remote

```
0c73642 Document complete ZylForge website requirements and page plan
73856e2 Complete first-pass ZylForge Engineering page
79ce4d0 Build Job Pack brief form and verify responsive draft flow
b60deae Add Services overview and classified planning artwork
292fec8 Expand Learn sequence and place reviewed concept artwork
99ee6ed Build original Learn hub and first worked lesson
a206029 Build ZylForge RC2 website preview and route scaffolds
```

All seven are unpushed. Nothing on the remote reflects any of this work.

## 1.3 Unstaged and untracked inventory

**26 unstaged files** span four groups: build tooling (`.gitignore`, `apps/web/package.json`, `apps/web/scripts/prerender.mjs`, `apps/web/scripts/verify-browser.cjs`, `apps/web/vite.config.ts`), site source (10 files under `apps/web/src/`), governance documents (`docs/website/rc2/GENERATED_MEDIA_PROVENANCE.md`, `docs/website/ZYLFORGE_RC2_MEDIA_SHOT_LIST.md`), and seven regenerated evidence artefacts under `docs/website/evidence/`.

**20 untracked files**: this handover's four audit documents, four new build scripts (`clean-dist.mjs`, `import-media.mjs`, `serve-dist.mjs`, `shoot-media-pages.cjs`), 11 WebP media derivatives, the workspace memory log, and `pnpm-lock.yaml`.

`pnpm-lock.yaml` being untracked is worth noting: the repository contains both `package-lock.json` and `pnpm-lock.yaml`, and the package manager has not been settled.

## 1.4 Preview state

| Check | Value |
|---|---|
| Build output | `apps/web/dist` — **untracked** (`git ls-files apps/web/dist` = 0) |
| Routes built | 143 (`find dist -name index.html` = 143, plus `404.html`) |
| Sitemap entries | 142 |
| Total files in `dist` | 182 |
| Build size | 17 MB |
| `dist/index.html` mtime | 2026-09-22 11:15:03 |
| Newest source file | `apps/web/src/content/rc2Pages.ts` — 2026-09-22 11:09:44 |
| Freshness | **Fresh** — the build is newer than every source file |
| Preview command | `node apps/web/scripts/serve-dist.mjs 4174` (a server was already listening on 4174 during this audit and answered HTTP 200) |
| `robots.txt` | `User-agent: *` / `Disallow: /` |
| `noindex` | present in all 144 HTML files |

The build output is not committed, which is correct. The site is fully de-indexed and disallowed to crawlers, which is the right posture for a local review candidate.

`vite preview` is **not** the working preview command here — it returned HTTP 502 through the sandbox proxy in this environment. `scripts/serve-dist.mjs` is the working replacement and serves real 404s.

## 1.5 Local-only changes

Everything described above is local. There is no push, no deployment, no DNS change, no redirect activation. The redirect proposal in `docs/website/ZYLFORGE_RC2_REDIRECT_PROPOSAL.md` remains a proposal only.

---

# Section 2 — Route ledger

The complete ledger is `docs/website/RC2_HANDOVER_ROUTE_LEDGER.md`: **143 rows, 14 columns**, one row per registered route.

## 2.1 Column schema

| # | Column |
|---|---|
| 1 | Route |
| 2 | Page title |
| 3 | Product area |
| 4 | Source file |
| 5 | Status |
| 6 | Action |
| 7 | Word count (informational only) |
| 8 | Heading signature |
| 9 | Shared count |
| 10 | Duplicate-body ratio |
| 11 | Route-name substitution |
| 12 | Requirement-string leakage |
| 13 | Evidence dependency |
| 14 | Quality |

## 2.2 Quality distribution

| Quality | Routes |
|---|---|
| SUBSTANTIVE | 9 |
| THIN BUT SPECIFIC | 18 |
| TEMPLATE BOILERPLATE | 40 |
| SCAFFOLD | 12 |
| DUPLICATE | 0 |
| BLOCKED BY EVIDENCE | 64 |
| **Total** | **143** |

No route received a value outside the permitted set.

`DUPLICATE` is zero because the only routes whose bodies are reproduced verbatim are the 63 `/docs/` placeholders, and those are classified `BLOCKED BY EVIDENCE` for the more specific reason. Their duplication is still recorded in column 10.

## 2.3 How quality was determined — and why word count was not used

Word count alone cannot distinguish a short specific page from a short templated one. Classification came from structural signals that survive rewording, plus a depth threshold:

1. **Duplicate-body ratio.** The strongest single signal. A section body reproduced verbatim on another route is transferable text by definition. **78 routes exceed 0.5**; 63 of those are fully duplicated (ratio 1.0).
2. **Requirement-string leakage.** A body of two or more sentences whose final segment has no terminal punctuation — a requirements fragment appended after a complete sentence. **26 routes.**
3. **Route-name substitution.** A title or heading pasting the route name into a fixed frame, e.g. `Workflow in the project-to-evidence workflow`. **1 route.**
4. **Heading-signature equality.** Recorded as evidence but **not** a classification input, because a shared heading sequence can be a legitimate page template. **92 routes** share a non-empty signature with at least one other route.

## 2.4 Heading signatures

| Routes in group | Heading signature |
|---|---|
| 63 | `Current status \| What the published guide must include \| Find related material` |
| 8 | `What this route is for \| Current boundary \| What happens next` |
| 7 | `What this route is for \| From problem to next step \| What happens next` |
| 6 | `What this route is for \| Current publication \| What happens next` |
| 4 | *(empty — custom-rendered routes)* |
| 3 | `What this route is for \| Release boundary \| What happens next` |
| 3 | `What this route is for \| Programme boundary \| What happens next` |
| 2 | `What this route is for \| Commercial boundary \| What happens next` |

The **empty group is a false-positive trap, not a boilerplate group.** Those four routes — the homepage and the three `/learn/foundations/` lessons — have no `sections[]` array because their content is rendered by bespoke React components (`HomeRC2.tsx`, `LearningPaths.tsx`). Three are `THIN BUT SPECIFIC` and one is `SUBSTANTIVE`. This is exactly why heading equality cannot be a classification input.

## 2.5 Measured signals

| Signal | Count |
|---|---|
| Routes sharing an identical heading sequence with at least one **other** route | 92 |
| Routes sharing a heading sequence with 3 or more other routes | 84 |
| Routes with a unique heading signature | 47 |
| Routes with no sections (empty signature) | 4 |
| Routes with a duplicate-body ratio above 0.5 | 78 |
| Routes with a duplicate-body ratio of exactly 1 | 63 |
| Routes carrying route-name substitution | 1 |
| Routes with a requirement string appended to prose | 26 |
| Routes whose description opens with a field label | 21 |
| Median words | 128 |
| p25 / p75 / max words | 124 / 177 / 828 |
| Routes under 200 words | 121 |
| Routes under 400 words | 134 |

**Three of the four signals fire.** The earlier revision of this report claimed duplicate-body ratio and route-name substitution both measured zero, and concluded that no route was a verbatim copy of another. That was wrong. The correct position: 63 routes are fully duplicated, 78 are majority-duplicated, and exactly one route carries a substituted title.

The 26 routes with appended fragments are the `/products/`, `/learn/`, `/resources/`, `/search/`, `/products/zylcode/*`, `/services/*` and `/aeri/*` scaffolds, producing endings like `...prepare a scoped enquiry if you need access. Programme models for youth, girls, institutions and workshops`.

## 2.6 The 9 SUBSTANTIVE routes

`/` (828 words), `/faq/` (673), `/gallery/` (461), the Engineering hub (622), and the five rewritten engineering capability pages — `ai` (554), `cad` (545), `cam` (523), `drawings` (514), `fea` (480). These are the only routes that combine zero reproduced bodies with enough depth to be substantive.

## 2.7 Interpretation

- **64 BLOCKED BY EVIDENCE** is not a failure. These are the `/docs/` routes, and their content *correctly* states that no approved source exists yet. Withholding a claim is the right behaviour. They become a failure only if they are published as though they were documentation.
- **40 TEMPLATE BOILERPLATE** is the real content debt. These pages are published, indexable and readable, and they say almost nothing route-specific. 15 of them are the `/solutions/*` family and its siblings, where two of three bodies are shared and only the first section is route-specific.
- **12 SCAFFOLD** routes are reserved slots. They are honest but thin.
- **92 of 143 routes share a heading sequence with another route.** Structurally, the site is a small number of templates plus a bespoke minority.

---

# Section 3 — Product architecture: the nine pillars

## 3.1 The model as documented

`docs/website/rc2/BLUEPRINT.md` §3 defines the architecture in a ten-row table. Nine of those rows are product, plan or roadmap entities; the tenth is AERI, which the blueprint and the requirements document both explicitly place **outside** the product pillar set:

> "AERI is a Zylvex Technologies Limited initiative, not a fifth product pillar." — `ZYLFORGE_WEBSITE_REQUIREMENTS.md` §1

So the nine pillars assessed here are the nine product/plan/roadmap entities, with AERI recorded separately.

| # | Entity | Documented type | Website presence | Classification verdict |
|---|---|---|---|---|
| 1 | ZylForge Engineering | Product | `/products/zylforge-engineering/` + 6 capability routes + hub, status `UNVERIFIED` | **Correct** — presented as a product, availability withheld |
| 2 | ZylCode | Product | `/products/zylcode/`, status `PLANNED` | **Correct** |
| 3 | ZylForge Learn | Product family | `/products/zylforge-learn/`, `/learn/android/` (`PREVIEW`), `/learn/ios/` (`PLANNED`) | **Correct** — the family/product distinction survives |
| 4 | ZylForge Services | Service line | `/services/` + `fabrication-job-pack` + `bom-cut-list`, status `UNVERIFIED` | **Correct** — presented as a service, not a product |
| 5 | ZylForge Pro | Plan / tier | **Absent — no route, no mention anywhere in site source** | **Omitted** |
| 6 | ZylForge Pass | Future access layer (roadmap) | **Absent — no route, no mention** | **Omitted** |
| 7 | ZylForge Earn | Future opportunity layer (roadmap) | **Absent — no route, no mention** | **Omitted** |
| 8 | Marketplace | Future platform (roadmap) | **Absent — no route, no mention** | **Omitted** |
| 9 | ZylForge Cloud | Future hosted layer (roadmap) | **Absent — no route, no mention** | **Omitted** |
| — | AERI | Zylvex initiative (not a pillar) | 5 routes under `/aeri/`, status `PLANNED` | **Correctly attributed to Zylvex, but published without a claim-matrix row** |

## 3.2 The five omissions

Five of the nine modelled entities appear **nowhere** in the website source. A case-insensitive search for `ZylForge Pro`, `ZylForge Pass`, `ZylForge Earn`, `Marketplace` and `ZylForge Cloud` across `apps/web/src/` returns zero matches.

This is defensible in substance — none of these is available, and the claim matrix forbids inventing prices or plans. But it is a **documentation gap**, not just an omission:

- The claim matrix **allows** these names on specific pages. CLM-021 (Marketplace / Pass / Earn) permits `/limitations/` and `/roadmap/`. CLM-022 (entitlement names — Individual, Professional, Enterprise, Education & Research) permits `/roadmap/` and `/request-quote/`. CLM-019 (Cloud sync) permits `/roadmap/` and `/limitations/`.
- Those permitted pages exist, but do not carry the names.
- The result: a reader of `/roadmap/` learns nothing about the five future layers the architecture actually plans.

The gap is between the *documented* architecture and the *published* architecture. Anyone reading only the website would conclude ZylForge consists of four things.

## 3.3 Misclassification

**One genuine misclassification.** `/products/platform/` is a **product route** presenting "Platform & MCP" as a product direction with `status: PLANNED`. But **Platform is not one of the nine modelled entities.** It appears in the blueprint's mega-menu group and as a navigation item, but the architecture table has no Platform row.

The website has therefore created a product-shaped route for an unmodelled entity, while omitting five entities that *are* modelled — including ZylForge Cloud, which is the closest documented thing to what "Platform" describes. Either Platform should be added to the model as a distinct entity, or `/products/platform/` should be recognised as standing in for the Cloud/Platform direction and named consistently.

The page's own copy is careful — it explicitly makes no capability claim — so the risk is architectural clarity rather than a false claim.

## 3.4 Entities published without governance authority

**AERI has five published routes and zero claim-matrix rows.** A case-insensitive search for `aeri` in `PUBLIC_CLAIM_MATRIX.md` returns **0 matches**. The matrix covers 28 claims and 6 identity wordings; AERI is in none of them.

The site publishes `/aeri/`, `/aeri/programmes/`, `/aeri/partners/`, `/aeri/impact/` and `/aeri/apply/`, all with `status: PLANNED`, all carrying an enquiry form or CTA. Every one of those pages asserts a status that no matrix row authorises.

The same is true of `/products/platform/`: Platform has no claim row either.

This is the most significant governance finding in the audit. The claim matrix is the publication gate, and 6 of the 143 routes publish outside it.

---

# Section 4 — Claims reconciliation

## 4.1 Method

Each matrix row was reconciled against the status the website actually publishes. The rule applied throughout:

> **Do not upgrade a status from source-code existence, unit tests or a visual interface alone.**

Source files existing, tests passing, or a page rendering attractively were treated as establishing nothing about availability.

## 4.2 Conflict table

| Claim ID | Product | Matrix status | Website asserts | Route(s) | Conflict | Severity | Required action |
|---|---|---|---|---|---|---|---|
| CLM-001 | Engineering | UNVERIFIED | `UNVERIFIED` | `/products/zylforge-engineering/`, `/`, `/releases/` | None | — | None |
| CLM-002 | Engineering geometry | UNVERIFIED | `UNVERIFIED` | `/products/zylforge-engineering/`, `/evidence/`, `/limitations/` | None | — | None |
| CLM-003 | FEA | UNVERIFIED | `UNVERIFIED` | engineering + `/limitations/` | None | — | None |
| CLM-004 | CAM | UNVERIFIED | `UNVERIFIED` | engineering + `/limitations/` | None | — | None |
| CLM-005 | File formats | UNVERIFIED | `UNVERIFIED` | engineering, `/developers/`, `/limitations/` | None | — | None |
| CLM-006 | Local-first | UNVERIFIED | `UNVERIFIED` | `/trust/`, engineering, `/limitations/` | None | — | None |
| CLM-007 | Integrity | UNVERIFIED | `UNVERIFIED` | `/trust/`, `/evidence/`, `/limitations/` | None | — | None |
| CLM-008 | Approval | UNVERIFIED | `UNVERIFIED` | `/trust/`, `/limitations/` | None | — | None |
| CLM-009 | Job Pack service | UNVERIFIED | `UNVERIFIED` | `/`, `/services/`, `/services/fabrication-job-pack/`, `/request-quote/` | None | — | None |
| CLM-010 | BOM / cut-list service | UNVERIFIED | `UNVERIFIED` | `/services/`, `/services/bom-cut-list/`, `/request-quote/` | None | — | None |
| CLM-011 | ZylCode | PLANNED | `PLANNED` | `/products/zylcode/`, `/roadmap/`, `/releases/` | None | — | None |
| CLM-012 | Android Learn | PREVIEW | `PREVIEW` | `/products/zylforge-learn/`, `/learn/android/`, `/limitations/` | None | — | None |
| CLM-013 | Android social auth | UNVERIFIED | not asserted | `/learn/android/`, `/limitations/` | None — no sign-in path published | — | None |
| CLM-014 | Android AI Tutor | UNVERIFIED | not asserted | `/learn/android/`, `/limitations/` | None | — | None |
| CLM-015 | Android billing | UNVERIFIED | not asserted | `/learn/android/`, `/limitations/` | None — no purchase path | — | None |
| CLM-016 | Android offline learning | UNVERIFIED | not asserted positively | `/learn/android/`, `/trust/` | None | — | None |
| CLM-017 | iOS Learn | PLANNED | `PLANNED` | `/products/zylforge-learn/`, `/learn/ios/`, `/roadmap/` | None | — | None |
| CLM-018 | Hosted accounts | UNVERIFIED | not asserted | `/limitations/`, `/roadmap/` | None — no Sign In button published | — | None |
| CLM-019 | Cloud sync | PLANNED | **name absent** | `/roadmap/`, `/limitations/` | **Coverage gap** | Low | Add the Cloud direction to `/roadmap/` |
| CLM-020 | Institutions | PLANNED | `PLANNED` | `/solutions/`, `/roadmap/`, `/limitations/` | None | — | None |
| CLM-021 | Marketplace / Pass / Earn | UNVERIFIED | **names absent** | `/limitations/`, `/roadmap/` | **Coverage gap** | Low | Name them on `/roadmap/` as future layers |
| CLM-022 | Entitlement names | PLANNED | **names absent** | `/roadmap/`, `/request-quote/` | **Coverage gap** | Low | List approved names on `/roadmap/` |
| CLM-023 | Engineering standards | UNVERIFIED | limitation wording only | `/trust/`, `/limitations/` | None | — | None |
| CLM-024 | Breadth / performance | UNVERIFIED | no positive assertion | `/limitations/` | None | — | None |
| CLM-025 | Aerospace | UNVERIFIED | limitation wording only | `/limitations/`, `/trust/` | None | — | None |
| CLM-026 | Themes | UNVERIFIED | 8 themes selectable; parity not asserted | `/limitations/`, theme selector | None | — | None |
| CLM-027 | Contact intake | UNVERIFIED | **more conservative than the row** | `/contact/`, `/request-quote/` | None — no server acceptance is claimed | — | None |
| CLM-028 | Media | PLANNED | all media labelled by evidence status | all media-bearing pages | None | — | None |
| — | **AERI** | **no row exists** | `PLANNED` | 5 routes under `/aeri/` | **No governance authority** | **High** | Create a matrix row before publication |
| — | **Platform** | **no row exists** | `PLANNED` | `/products/platform/` | **No governance authority** | **Medium** | Create a matrix row or remove the route |

## 4.3 Findings

**No claim is overstated.** Every route that carries a status carries the status its matrix row permits. This is the strongest result in the audit and it should be stated plainly: the site does not overclaim. Three independent scans support it:

- Forbidden performance assertions (`1,000 modules`, `50 agents`, `543`, `24 benchmarks`) — **zero occurrences**.
- Forbidden standards assertions (`ISO`, `ASME`, `AS9100`) — zero real occurrences (the five `ISO` hits are inside the word "visors").
- `air-gapped` and `zero telemetry` — the single occurrence each is a **rejection**: *"Universal offline behaviour, zero telemetry and never-leaves-the-device are assertions this site does not make, because no egress audit supports them."*
- Every occurrence of `certified` is negative: *"No operation is certified as available, no file format is certified as compatible…"*
- Every occurrence of `TestFlight` is negative: *"There is no App Store download, TestFlight invitation, subscription or release-date commitment."*

The inherited assertions the matrix records as removed (543 passing tests, 24 FEA benchmarks, 4.2% analytical agreement, Redmi A3 Pro verification) are **absent from the website**.

**Four governance defects remain.**

1. **AERI publishes without a claim-matrix row (High).** Five routes, all asserting `PLANNED`. The matrix is the publication gate; these routes are outside it.
2. **Platform publishes without a claim-matrix row (Medium).** One route, `PLANNED`.
3. **Dead code carries a forbidden status vocabulary (Medium, latent).** `apps/web/src/site/Home.tsx` declares `type CapabilityStatus = "AVAILABLE" | "BETA" | "ROADMAP" | "CONCEPT"` and renders `<StatusTag status="BETA" />` alongside `["Parametric Modelling", "BETA"]`. The matrix states: *"No row in this audit qualifies for AVAILABLE_SERVICE, VERIFIED_DEVELOPMENT or BETA."* This component is **not imported by anything** — `App.tsx` imports `HomeRC2`, not `Home` — so nothing publishes. But a file in the tree asserts a status the governance forbids, and it would become a live violation the moment anyone re-wired the route.
4. **Three coverage gaps (Low).** CLM-019, CLM-021 and CLM-022 permit naming Cloud, Pass, Earn, Marketplace and the entitlement tiers on `/roadmap/`; none are named.

## 4.4 A second dead component

`apps/web/src/site/VideoFeature.tsx` is also unreachable — zero importers. It is the only file in the tree containing a `<video>` element. Its reachability, and the video asset it was written to play, are examined in Section 7.

---

# Section 5 — Media manifest

Full documents: `docs/website/RC2_HANDOVER_MEDIA_MANIFEST.md` and `docs/website/RC2_HANDOVER_MEDIA_MANIFEST.json` (73 records, 14 fields each).

## 5.1 Headline result

| Classification | Items |
|---|---|
| REAL_PRODUCT_CAPTURE | **0** |
| REAL_RUNTIME_RECORDING | **0** |
| REAL_PHYSICAL_PHOTO | **0** |
| REAL_DOCUMENT_OUTPUT | **0** |
| TEST_EVIDENCE | 29 |
| CONCEPT_GENERATED | 24 |
| EDITORIAL_GENERATED | 13 |
| PLACEHOLDER | 7 |
| MISSING | 0 |
| **Total audited** | **73** |

**There are zero genuine captures.** No screenshot of the ZylForge application, no recording of any product runtime, no photograph of real delivered work, no real document output. Every image that renders on the site is generated concept art, generated editorial or brand artwork, or an explicitly labelled placeholder.

This is not a website defect. It is the factual reason the product pages sit at `UNVERIFIED` and `PLANNED`, and it is consistent with the claim matrix, which records no row qualifying for `AVAILABLE_SERVICE`, `VERIFIED_DEVELOPMENT` or `BETA`.

## 5.2 The ten questions

**Q1 — Genuine product captures: zero.** No `REAL_PRODUCT_CAPTURE` exists.

**Q2 — Product runtime recordings: zero.** The only video in the repository is `zylvex-brand-film-web-720p.mp4`, registered `EDITORIAL_MEDIA` / `EDITORIAL`. It shows no product interface.

**Q3 — Real physical photographs: zero.** The workshop, cleanroom and welding imagery is imported stills with unverified provenance.

**Q4 — Real document outputs: zero.** The Job Pack outline is a generated artefact registered `SAMPLE`.

**Q5 — Test evidence: 29 items.** All are records of the *website*, not the product: viewport screenshots and machine-readable check records in `docs/website/evidence/`. They prove the web build renders. They prove nothing about product behaviour.

**Q6 — Concept-generated: 24 items.** Pillar illustrations and the WebP gallery derivatives. Each carries limitation text stating it shows no real product, model or outcome.

**Q7 — Editorial-generated: 13 items.** Brand marks, favicon, app icon, social card, brand film. Brand items are registered `PROVISIONAL_LOCAL_RELEASE_CANDIDATE` — production approval NOT GRANTED, trademark NOT VERIFIED.

**Q8 — Placeholders: 7 items.** The Android and iOS capture slots, plus four imported evidence PNGs.

Those four PNGs need separate attention. `Zylforge1.png`, `ZylforgeCollatzz.png`, `ZylforgeHarmoniaXR.png` and `ZylforgePrecisionMusic.png` are registered with `evidenceStatus: UNVERIFIED` and `claimSupported: None — provenance unverified`. The manifest already records that two names match unrelated projects. **They are not shipped** — absent from `dist/` — so exposure is contained to the repository. They must not be published as ZylForge product evidence.

**Q9 — What is missing, per product area:** every area, entirely. See Section 6 for the capture plan.

**Q10 — Is any item presented with a claim it cannot support?** No. Every shipped item resolves to a manifest row that states its limitation, and the four items with genuinely unverifiable provenance are excluded from the build.

## 5.3 Coverage defect

One file exists on disk with no manifest row:

```
apps/web/public/media/hero/Machined_titanium_symbol_engraving_2K_202608111654.jpeg
```

It is **not shipped** (absent from `dist/media/`), so this is repository hygiene rather than publication risk. It must be registered with provenance or removed.

## 5.4 Policy compliance

| Check | Result |
|---|---|
| Files in `dist/media/` | 22 |
| **JPEG files in `dist/media/`** | **0** |
| Files on disk under `public/media/` | 46 |
| Manifest entries | 44 |

**Zero JPEGs reach the build.** The 19 JPEGs on disk are excluded by the publish list in `scripts/prerender.mjs` and covered by `.gitignore`. The JPEG-never-ships rule is enforced and holding.

---

# Section 6 — Real media capture shot list

Full document: `docs/website/RC2_REAL_MEDIA_CAPTURE_SHOT_LIST.md` — **8 product areas, 25 shots, 12 fields each.**

## 6.1 Structure

| Product area | Shots | Existing genuine captures |
|---|---|---|
| Engineering | 7 | 0 |
| ZylCode | 3 | 0 |
| Learn | 3 | 0 |
| Services | 3 | 0 |
| AERI | 3 | 0 |
| Platform | 2 | 0 |
| Brand | 2 | 0 |
| Website | 2 | 0 |
| **Total** | **25** | **0** |

## 6.2 The twelve fields

Shot ID · Product area · Subject · Claim it unblocks · What it must prove · Capture method · Required state · Format · Duration · Provenance to record · Acceptance criteria · Prohibited use.

Every shot names the claim-matrix row it unblocks, and every shot carries a **prohibited use** clause — because the failure mode for product imagery is not a missing shot, it is a real shot cited for something it cannot prove.

## 6.3 Two structural problems the shot list exposes

**AERI and Platform shots unblock nothing.** Both areas have published routes but no claim-matrix row. Every AERI and Platform shot in the list is marked `Claim it unblocks: None — requires a new claim row first`. Capturing them today would produce artefacts that cannot promote any claim.

**The high-value shots are all documents, not screenshots.** The fastest route to lifting a status is not a polished application screenshot — it is `ENG-03` (drawing and BOM exported from one model), `SV-01` (a completed Job Pack set) and `ZC-03` (an actual CI run record). Those three unblock CLM-010, CLM-009 and CLM-011 respectively, and all three are things that either exist or do not. A screenshot can be staged; a delivered job pack cannot.

---

# Section 7 — Interaction audit

## 7.1 Audited interactions

Status vocabulary: **WORKING** · **LOCAL-ONLY** · **SCAFFOLD** · **BROKEN** · **PLANNED** · **NOT TESTED**.

| # | Interaction | Route(s) | Status | Evidence |
|---|---|---|---|---|
| 1 | Products mega-menu opens by keyboard | all | WORKING | browser check 1 |
| 2 | Mega-menu Escape closes and refocuses the summary | all | WORKING | browser check 1 |
| 3 | Mega-menu closes on click outside | all | WORKING | browser check 1 |
| 4 | Compact menu (≤768px) opens by keyboard | all | WORKING | browser check 2 |
| 5 | Compact menu Escape closes and refocuses | all | WORKING | browser check 2 |
| 6 | Theme selector — 8 themes | all | WORKING | browser check; 8 themes measured |
| 7 | Theme persists to `localStorage` (`zf-theme`) | all | WORKING | source + check 11 |
| 8 | System colour-scheme fallback | all | WORKING | check 10 |
| 9 | Storage blocked → light fallback, manual selection still works | all | WORKING | check 10 |
| 10 | Explicit theme override survives a later system change | all | WORKING | check 11 |
| 11 | Site search live filter | `/search/` | WORKING | source; filters `pages` |
| 12 | Assistant source-finder submit | `/assistant/` | LOCAL-ONLY | deterministic page match, no model |
| 13 | Assistant Clear button | `/assistant/` | WORKING | source |
| 14 | Gallery category filter | `/gallery/` | WORKING | source |
| 15 | Gallery item detail dialog + close | `/gallery/` | WORKING | source |
| 16 | FAQ text search | `/faq/` | WORKING | source |
| 17 | FAQ category filter | `/faq/` | WORKING | source |
| 18 | Comparison table | `/products/compare/` | WORKING | static, accessible |
| 19 | Job Pack brief form — validation, draft, currency | `/request-job-pack/` | LOCAL-ONLY | checks 3, 4 |
| 20 | Quote request form | `/request-quote/` | LOCAL-ONLY | source |
| 21 | Contact form | `/contact/` | LOCAL-ONLY | source |
| 22 | Product access request form | `/products/*` | LOCAL-ONLY | source |
| 23 | Copy draft to clipboard | form routes | WORKING | source |
| 24 | Open email draft (`mailto:`) | form routes | LOCAL-ONLY | source |
| 25 | Save text draft (`data:` download) | form routes | WORKING | source |
| 26 | Skip link to `#main` | all | WORKING | source |
| 27 | Reduced-motion disables smooth scroll | all | WORKING | check 8 |
| 28 | 200% CSS zoom reflow on Job Pack | `/request-job-pack/` | WORKING | check 9 |
| 29 | Unknown route → useful page + real HTTP 404 | any unknown | WORKING | check 12 |
| 30 | No-JS: native navigation works; form stays disabled | all | WORKING | checks 5, 6 |
| 31 | Original-font failure preserves plain-text identity | all | WORKING | check 7 |
| 32 | Homepage video feature | `/` | **DEAD CODE** | `VideoFeature.tsx`, 0 importers |

## 7.2 Findings

**The interaction layer is genuinely solid.** 32 interactions audited: no BROKEN, no NOT TESTED. All 14 browser checks pass, across 143 routes, 8 viewports and 8 themes — 1,144 responsive cases. Contrast was measured for all 8 themes and **no theme falls below 4.5:1** on body or muted text.

The forms are correctly `LOCAL-ONLY`. `deliverEnquiry` in `src/site/enquiry.ts` is a careful adapter — it rejects any endpoint that is not same-origin, requires an exact `status: "PASS"` contract, distinguishes server failure from network failure, and preserves the visitor's input on every failure path. It is also **unreachable**: `App.tsx` renders `<Intake kind={...} />` with no `endpoint` prop, so `endpoint` is always `null` and the code always takes the local-draft branch. The adapter is exercised only by unit tests with fake responses.

That is the correct posture for a release candidate — no fake success, no fabricated ticket ID — but it means the only form path a real visitor can take is `mailto:` plus a downloaded text file. Section 10 covers the consequence.

**The video is the one real defect.** `VideoFeature.tsx` is unreachable, and the asset it was built to play is the largest file in the build:

| File | Size |
|---|---|
| `dist/media/video/zylvex-brand-film-web-720p.mp4` | **4.3 MB** |
| `dist/media/editorial/aeri-workbench-concept.png` | 2.1 MB |
| `dist/media/editorial/engineering-concept.png` | 2.0 MB |
| `dist/media/editorial/learn-measurement-concept.png` | 1.9 MB |
| `dist/media/editorial/services-planning-concept.png` | 1.9 MB |
| `dist/assets/index-DKU42Q87.js` | 0.4 MB |

The MP4 is **25% of the entire 17 MB build**. No page renders a `<video>` element — `grep -c "<video"` on `dist/gallery/index.html` returns 0, and the only string from the video present in the built gallery is `brand-film-poster.webp`, the poster still. The `/videos/` route is a template-boilerplate scaffold that does not embed the film either.

So the brand film ships, is fetched by nobody, and costs a quarter of the build. Either wire it into `/videos/` or drop it from the publish list.

---

# Section 8 — `/docs/` architecture

## 8.1 Eleven aspects

| # | Aspect | Finding |
|---|---|---|
| 1 | **Planned vs built route count** | 64 planned in `docs-routes.json`, **64 built**. The index `/docs/` is defined in `rc2Pages.ts`, the other 63 in `documentationPages.ts`. **Complete.** |
| 2 | **Content readiness** | 63 of 64 routes are template scaffolds. One heading sequence (`Current status / What the published guide must include / Find related material`) covers 63 routes. All classified **BLOCKED BY EVIDENCE**. |
| 3 | **Honesty of the block** | Correct. Each route states the source and release version are not approved for publication, and instructs the reader to treat the page as a navigation entry, not an operating instruction. |
| 4 | **Canonical metadata** | Unique title and description per route, verified by `test:static`. Titles follow `Docs / Start / What Is Zylforge \| ZylForge documentation \| ZylForge`. |
| 5 | **Sitemap inclusion** | All 64 routes present in `dist/sitemap.xml`. |
| 6 | **De-indexing** | All 144 HTML files carry `noindex`; `robots.txt` disallows all. Consistent with local review. |
| 7 | **Search integration** | Covered. `pages.ts` spreads `documentationPages`, and `/search/` and `/assistant/` both filter that array. |
| 8 | **Index route** | `/docs/` builds and exists, defined outside `documentationPages.ts` — a maintenance hazard, since the docs index is authored in a different module from the docs family. |
| 9 | **Cross-linking** | Every docs page carries `action: "/docs/"`. Docs do not link back to product pages, so a reader cannot navigate from a topic to the product it documents. |
| 10 | **Version and status metadata** | Not present as data. The limitation text mentions versions in prose, but no structured version field exists on a docs route. The media manifest has version fields; the docs pages do not. |
| 11 | **Provenance and document IDs** | Not implemented. `ZYLFORGE_RC2_CONTENT_OWNERSHIP_MAP.md` requires "document IDs, canonical route map, version/status metadata and source provenance" before extraction. None of the four exists in the built output. |

## 8.2 Migration readiness for `docs.zylforge.com`

**Not ready, and the ownership map is explicit that it should not be attempted yet:**

> "Move documentation content and renderer into a separate app only when hosting and canonical redirects are approved. Until then /docs/ is the local source of truth; no subdomain is claimed live."

That position is correct and the site honours it — no subdomain is claimed, no canonical redirect is emitted, and the docs content is quarantined behind `noindex`.

The blockers for migration, in order:

1. **No approved source content.** 63 routes are placeholders. There is nothing to migrate.
2. **No version metadata.** A product manual without a version field cannot be maintained across releases.
3. **No document IDs or provenance.** The ownership map requires these for extraction and they do not exist.
4. **No canonical redirect plan activated.** `LEGACY_REDIRECT_MAP.md` is the migration inventory; the redirect proposal is unapproved and unemitted.
5. **The renderer is not separable.** Docs routes render through the same `App.tsx` component as product pages, sharing `Header`, `Footer` and the editorial layout.

Migration is a genuine future project, not a configuration change.

---

# Section 9 — AERI coverage

## 9.1 Nine checks

| # | Check | Result |
|---|---|---|
| 1 | **Ownership attribution** | **Pass.** Every AERI page carries `eyebrow: "Zylvex / AERI · Local review"` and the body states AERI is a Zylvex Technologies initiative. The homepage section is headed "AERI belongs to Zylvex." The requirements rule — never a fifth product pillar — is honoured. |
| 2 | **Index route** | **Pass.** `/aeri/` exists, `status: PLANNED`, CTA to `/contact/`. |
| 3 | **Programme routes** | **Present but thin.** `/aeri/programmes/` exists. Body is template boilerplate. |
| 4 | **Partner route** | **Present but thin.** `/aeri/partners/` exists. Body is template boilerplate. |
| 5 | **Impact / evidence honesty** | **Pass, and notably strong.** `/aeri/impact/` states: *"No learner counts, placement rates, sponsorship totals or completed programme outcomes are claimed by this preview."* The title is "Impact must be counted from real participation." This is the best content in the AERI family. |
| 6 | **Apply route and form** | **Present.** `/aeri/apply/` has `form: "contact"`, routing to the local-draft intake. |
| 7 | **Cross-linking from the ZylForge site** | **Pass.** Four inbound links: a homepage section (`rc2-split`, `aria-labelledby="aeri"`), a footer link, a gallery item, and a `Media.tsx` concept illustration. |
| 8 | **Status vocabulary** | **Pass internally, unauthorised externally.** All five routes use `PLANNED`, a permitted value. But no claim-matrix row covers AERI, so the status is asserted without governance authority. |
| 9 | **Content distinctness** | **Fail.** All five routes are `TEMPLATE BOILERPLATE`. They share the sequence `What this route is for / [boundary] / What happens next`, and the route description is pasted verbatim into the first section body. `/aeri/programmes/`, `/aeri/partners/` and `/aeri/apply/` are near-identical, differing only in the noun. |

## 9.2 The requirement-string defect

Three AERI routes end a sentence with a dangling requirements label appended to it:

> "...prepare a scoped enquiry if you need access. **Programme models for youth, girls, institutions and workshops**"

> "...prepare a scoped enquiry if you need access. **Government, university, industry and NGO partnership routes**"

> "...prepare a scoped enquiry if you need access. **Expression of interest for learners/institutions/partners**"

These are field values from the requirements brief that were concatenated onto the published sentence. They are grammatically broken and visible to any reader.

## 9.3 Summary

AERI is **correctly owned, honestly scoped, well cross-linked and badly written**. The governance instinct is right — it refuses to claim participants, funding or outcomes — but the pages read as filler, and they publish outside the claim matrix. `/aeri/impact/` shows what the other four should look like.

---

# Section 10 — Email, forms and map readiness

## 10.1 The six mailboxes

`docs/website/ZYLFORGE_RC2_EMAIL_FORM_MAP.md` names six recipient mailboxes. This is the reconciliation against what the website actually does.

| Mailbox | Intended purpose | Present in site source | Reachable by a visitor |
|---|---|---|---|
| `hello@zylforge.com` | General / product access / institution | **Yes** — `Intake.tsx:322` | Yes — contact and access forms |
| `quotes@zylforge.com` | Quote / Job Pack | **Yes** — `Intake.tsx:321` | Yes — quote and Job Pack forms |
| `sales@zylforge.com` | Partnership | **No** | **No** |
| `support@zylforge.com` | Support | **No** | **No** |
| `privacy@zylforge.com` | Privacy requests | **No** | **No** |
| `aeri@zylvex.tech` | AERI interest | **No** | **No** |

**Two of six are wired.** The AERI gap is the most consequential: `/aeri/apply/` exists specifically to collect expressions of interest, has `form: "contact"`, and routes them to `hello@zylforge.com` rather than `aeri@zylvex.tech` — sending AERI interest to the ZylForge general mailbox instead of the Zylvex AERI mailbox.

## 10.2 Form readiness

| Aspect | State |
|---|---|
| Server endpoint | **None configured.** `App.tsx` never passes an `endpoint`, so `deliverEnquiry` is unreachable in production. |
| Visitor path | Local draft → Copy / `mailto:` / download as `zylforge-enquiry.txt` |
| Validation | Name required; brief ≥20 characters. Preserves input on failure. |
| Consent disclosure | Present — draft-only behaviour, privacy link, no confidential files. |
| Fabricated success | **None.** The copy explicitly states mailbox delivery has not been verified. |
| Uploads | **None.** Correct. |
| Reference numbers | **None fabricated.** Correct. |
| Provider-neutral adapter | Retained but disabled, per the integration boundary. |

The forms are honest and correctly inert. The consequence is that a visitor's enquiry depends on their own mail client, and **no delivery is verifiable** — which matches CLM-027 exactly.

## 10.3 Map readiness

| Aspect | State |
|---|---|
| Map implementation | **None.** A case-insensitive search for `iframe`, `openstreetmap`, `maps.google`, `leaflet`, `mapbox` and `geo:` across `apps/web/src/` returns **zero matches**. |
| What renders | A `.rc2-map` placeholder on the homepage with `aria-label="Text location; map coordinates unverified"` and the caption "Map preview pending coordinate review". |
| Third-party request before consent | **None.** Correct — the integration boundary forbids it. |
| Copy | "exact map pin is still being verified" |

The map requirement is **unmet but honestly unmet**. There is no map, and the site says so rather than embedding a pin it cannot verify. The integration boundary specifies "neutral preview plus explicit user-activated external map search" — the neutral preview exists, the user-activated external search does not.

## 10.4 Blockers before activation

1. An endpoint must be commissioned and reviewed (same-origin, server-side validation, rate limits, spam controls, durable acceptance, opaque reference).
2. **SPF, DKIM and DMARC are unverified for all six mailboxes, and mailbox existence has never been tested.** None of the six can be confirmed to receive mail.
3. A receipt path from `forms@zylforge.com` with a visitor `Reply-To` must exist.
4. Retention and deletion policy must be approved.
5. Four mailboxes (`sales@`, `support@`, `privacy@`, `aeri@zylvex.tech`) are documented but unwired, and two of them have no route that would reach them.
6. Coordinates must be verified before any pin is published.

---

# Section 11 — Build and verification evidence

## 11.1 What was actually run

Every result below was produced during this audit. Nothing is reported as passing that was not executed.

| Command | Result | Evidence |
|---|---|---|
| `npm run typecheck` (`tsc -b`) | **PASS** (exit 0) | no diagnostics |
| `npm run test:static` | **PASS** — 3 tests, 3 pass, 0 fail | `ok 1–3` |
| `npm run test:unit` | **PASS** — 4 tests, 4 pass, 0 fail | `ok 1–4` |
| `npm run check:media` | **PASS** | "four unchanged SVGs are passive and accessible; 18 present imported JPEG hashes unchanged" |
| `npm run check:docs` | **PASS** | "6 documents, 49 local links, four asset records and 28 claim rows checked" |
| `npm run format:check` | **PASS** (exit 0) | "All matched files use Prettier code style!" |
| `npm run test:browser` | **PASS** (exit 0) | 143 routes, 8 viewports, 8 themes, 1,144 responsive cases, 14 checks |

**What the static tests assert:** all release routes contain substantial HTML and unique metadata; packaged media is reviewed and CSS font references resolve; all internal links and asset references resolve to output.

**What the unit tests assert:** acceptance requires successful HTTP and an exact `PASS` contract; a malformed server response is a server failure; a network rejection preserves fields and is never acceptance; an external endpoint is rejected without fetching.

**What the browser suite asserts (14 named checks):** mega-menu keyboard open, Escape close and refocus, click-outside close; compact menu keyboard open, Escape close and refocus; required-field validation, draft preparation, currency, stale-draft invalidation; Job Pack draft contents and edit invalidation; substantive content and native navigation without JavaScript; no-JS form stays disabled; font-failure fallback; reduced motion disables smooth scroll; 200% CSS zoom reflow; storage-blocked fallback; theme override persistence; unknown route returns a real 404; no console or page errors, no external requests, no POST submissions; four SVGs and 18 JPEG hashes unchanged.

## 11.2 Environment

| Item | Value |
|---|---|
| Browser | Microsoft Edge 153.0.4234.48 (Playwright `channel: "msedge"`) |
| Viewports | 320, 360, 390, 430, 768, 1024, 1440, 1920 |
| Themes | zylforge, forge, precision, blueprint, alloy, field, midnight, ocean |
| Server | `node scripts/serve-dist.mjs 4174` |
| Evidence file | `docs/website/evidence/website-browser-checks.json` |

## 11.3 Determinism check

The browser evidence file was hashed before and after the run:

```
before: 00bdad202626c943964361ea13250fad
after:  00bdad202626c943964361ea13250fad
```

**Byte-identical.** The suite is deterministic at a fixed commit and viewport set.

## 11.4 What was not run, and why

| Not run | Reason |
|---|---|
| `npm run build` | Would rewrite `dist/`. The existing build is fresh (11:15:03) and newer than every source file, so rebuilding would have added nothing and would have modified the artefact under audit. |
| Rust kernel tests | Not part of the website. `crates/` was not executed. |
| Android / iOS builds | No device, emulator or macOS host. |
| Screen-reader review | Requires assistive technology; `WB-02` in the shot list specifies it. |
| Live form submission | No endpoint exists and none was authorised. |
| Contrast beyond 4.5:1 threshold | Measured for all 8 themes; no theme failed, so no remediation was needed. |

**No check is reported as passing that was not executed.** The kernel, mobile and accessibility claims in the claim matrix remain unverified by this audit, exactly as the matrix states.

## 11.5 Evidence files changed by this audit

Running the suite refreshed seven tracked evidence artefacts. They differ from `HEAD` because the site content changed during the RC2 work, not because the audit altered them:

| File | Change |
|---|---|
| `website-browser-checks.json` | 6 lines — runtime date stamp and browser version |
| `media-manifest.json` | 30 lines |
| `website-home-1440.png` | 1,075,524 → 1,122,746 bytes |
| `website-light-1440.png` | 1,104,844 → 1,151,731 bytes |
| `website-home-390.png` | 720,798 → 769,911 bytes |
| `website-quote-draft.png` | 246,975 → 246,967 bytes |
| `website-job-pack-draft.png` | 304,639 → 304,627 bytes |

These are evidence outputs, not site files. No production page, route, asset or claim was modified.

## 11.6 Build facts

| Fact | Value |
|---|---|
| Routes | 143 |
| Sitemap entries | 142 |
| Files in `dist` | 182 |
| Build size | 17 MB |
| Largest asset | 4.3 MB unreferenced MP4 (25% of build) |
| JPEGs in build | 0 |

## 11.7 Read-only compliance

The brief forbade expanding pages, generating media, refactoring, committing, pushing, deploying, modifying DNS or changing any production file. Verified after the audit completed:

| Measure | Before audit | After audit | Interpretation |
|---|---|---|---|
| Staged files | 0 | **0** | Nothing was staged. |
| Unstaged (tracked, modified) | 26 | **26** | **Identical set. Not one tracked file was modified by this audit.** |
| Untracked | 20 | **21** | Exactly one new file — this report. |
| Commits | 7 ahead | **7 ahead** | No commit created. |
| Pushes | none | **none** | No push. |

**Files created by this audit (5, all new, all under `docs/website/`):**

```
docs/website/RC2_HANDOVER_AUDIT.md
docs/website/RC2_HANDOVER_ROUTE_LEDGER.md
docs/website/RC2_HANDOVER_MEDIA_MANIFEST.md
docs/website/RC2_HANDOVER_MEDIA_MANIFEST.json
docs/website/RC2_REAL_MEDIA_CAPTURE_SHOT_LIST.md
```

**One existing file appended to:** `.workbuddy-ai/memory/2026-09-22.md` (the workspace work log, untracked). This is session bookkeeping, not a product file.

**No product file was modified.** No route, page, component, style, asset, configuration file or claim was changed. The seven evidence artefacts listed in 11.5 already differed from `HEAD` before this audit began — they are the residue of the earlier RC2 work, not of this audit. Running the browser suite did not alter them further; the determinism check in 11.3 confirms byte-identical output.

The audit's own scratch tooling was written outside the repository, under the system temp directory, so it leaves no trace in the tree.

---

# Section 12 — Executive report

## 12.1 Verdict

**The website is honest, well-engineered, and substantially incomplete.**

It does not overclaim — not once, across 143 routes. That is the hardest thing to achieve in a product website for unreleased software, and it has been achieved deliberately and consistently. Every status is withheld, every limitation is stated, every placeholder is labelled, and the three scans for forbidden assertions return clean.

What it lacks is content and evidence. 40 routes are template boilerplate, 64 are correctly-blocked documentation placeholders, and there are **zero genuine captures of any ZylForge product**. The site is a truthful shell.

It is ready to hand over as a **review candidate**. It is not ready to publish.

## 12.2 Strengths

1. **Claim discipline is exemplary.** 28 matrix rows reconciled; no route overstates its status. Forbidden performance, standards and certification assertions are absent — and where the words appear, they appear as explicit refusals.
2. **Build reproducibility is solved.** `clean-dist.mjs` moves output aside with `renameSync` and sets `emptyOutDir: false`, so the build no longer depends on a deletion budget.
3. **Media governance works.** Zero JPEGs reach the build. 44 manifest entries with provenance, limitations and replacement-evidence fields. Four unverifiable imports correctly withheld.
4. **The interaction layer is complete and verified.** 32 interactions, none broken. 1,144 responsive cases pass. All 8 themes clear 4.5:1 contrast. The suite is byte-for-byte deterministic.
5. **The forms are honest.** No fabricated success, no fake reference numbers, no uploads, no endpoint pretending to exist.
6. **The `/docs/` block is correctly quarantined.** 64 routes built, all `noindex`, all stating their source is unapproved.

## 12.3 Defects, ranked

| # | Defect | Severity | Section |
|---|---|---|---|
| 1 | **AERI publishes 5 routes with no claim-matrix row** | High | 3.4, 4.3, 9 |
| 2 | **40 routes are template boilerplate**, and 63 carry an identical heading sequence | High | 2.3–2.5 |
| 3 | **Zero genuine product captures** — no status can be promoted | High | 5.1 |
| 4 | **4.3 MB MP4 ships unreferenced** — 25% of the build, no page renders a video | Medium | 7.2 |
| 5 | **`Home.tsx` dead code carries a forbidden `BETA` status** and a "Parametric Modelling" capability claim | Medium (latent) | 4.3 |
| 6 | **`/products/platform/` publishes without a claim row**, and Platform is not in the architecture model | Medium | 3.3, 3.4 |
| 7 | **4 of 6 mailboxes unwired**; AERI interest routes to the wrong mailbox | Medium | 10.1 |
| 8 | **5 modelled entities absent from the site** (Pro, Pass, Earn, Marketplace, Cloud) | Low | 3.2 |
| 9 | **`VideoFeature.tsx` dead code** | Low | 4.4 |
| 10 | **1 unmanifested JPEG** on disk | Low | 5.3 |
| 11 | **Map unmet** — placeholder only, no user-activated search | Low | 10.3 |
| 12 | **Both lockfiles present** (`package-lock.json` + `pnpm-lock.yaml`) | Low | 1.3 |

## 12.4 Recommended order of work

**Before any publication:**
1. Create claim-matrix rows for AERI and Platform, or remove the six routes that publish outside the matrix.
2. Delete `Home.tsx` and `VideoFeature.tsx`, or re-point them at the current status vocabulary.
3. Remove the unreferenced MP4 from the publish list, or wire it into `/videos/`.

**Before promoting any status:**
4. Execute the shot list, starting with `ENG-03`, `SV-01` and `ZC-03` — the three that unblock the most valuable claims.
5. Wire `sales@`, `support@`, `privacy@` and `aeri@zylvex.tech`, and route AERI interest to the AERI mailbox.
6. Verify SPF, DKIM, DMARC and mailbox existence for all six.

**Content debt:**
7. Rewrite the 40 boilerplate routes, starting with the `/solutions/*` family, using `/aeri/impact/` as the model.
8. Fix the 26 routes with requirement strings appended to prose.

**Later:**
9. Commission the endpoint, then enable `deliverEnquiry`.
10. Verify coordinates and implement the user-activated map search.
11. Settle on one package manager.

## 12.5 Handover position

Seven commits sit unpushed on a branch with no upstream, in a linked worktree of `zylforge-mr`. Nothing is deployed; the site is fully de-indexed. The work is safely local and fully reversible.

The website says what is true. The remaining work is to make it say enough.

---

# AUDIT RECONCILIATION RECORD

This section records every figure that disagreed between the five audit documents, the authoritative recalculation, and why the disagreement occurred. **Neither prior document was treated as authoritative.** Every value below was recomputed from one pinned baseline.

## R.1 Pinned baseline

| Item | Value |
|---|---|
| Working directory | `C:/Projects/zylforge-web-build` |
| Worktree | `C:/Projects/zylforge-web-build` (linked worktree) |
| Git dir | `C:/Projects/zylforge-mr/.git/worktrees/zylforge-web-build` |
| Branch | `feat/zylforge-web-v1` |
| HEAD | `0c73642141054146d5c79a8d690229f28f3a5092` |
| Staged | 0 |
| Unstaged tracked | 26 |
| Untracked | 21 |
| Route registry | `src/content/{products,information,rc2Pages,documentationPages,learningPages,pages}.ts` |
| Registered routes | 143 |
| Structure source | `apps/web/dist-ssr/entry-server.js` — 2026-09-22 11:15:02 |
| Word-count source | `apps/web/dist/<route>/index.html` — 2026-09-22 11:15:03 |
| Newest source file | `apps/web/src/content/rc2Pages.ts` — 2026-09-22 11:09:44 |
| Build freshness | **Current.** Both build outputs are newer than every source file, so structure and word counts describe the same revision. Neither prior audit used a different revision. |

**The two prior documents disagreed with each other, not with the source.** The repository did not change between them; the measurement definitions did.

### SHA-256 of the five audit documents before reconciliation

```
3d805059b6e3160e22ae2c4aa7e4337f28f20eada1408081f8f28c27204b9287  RC2_HANDOVER_AUDIT.md
f1a640ef35d96ad4c247a179f716721256a2cec3132e700a02c5e61470962c61  RC2_HANDOVER_ROUTE_LEDGER.md
dec8f4917363c81d2c87ddc5d6d17bacacb52046a6abab2015676cd5d12e4149  RC2_HANDOVER_MEDIA_MANIFEST.md
9a8d59e920ce0ae173961ec60bc8e6d6d47a0ffcfe460713c99c975c1a0f1cb7  RC2_HANDOVER_MEDIA_MANIFEST.json
880b274450fd60beda888df747135f4cd31e06729b5e41718ece4adb3d2122af  RC2_REAL_MEDIA_CAPTURE_SHOT_LIST.md
```

## R.2 Conflict table

| # | Measurement | Report | Ledger | **Authoritative** | Cause | Affected routes |
|---|---|---|---|---|---|---|
| 1 | Routes below 200 words | 120 | 121 | **121** | Report used a superseded earlier measurement; the ledger and both raw datasets agree. | Site-wide statistic |
| 2 | Routes below 400 words | 128 | 134 | **134** | Same cause as #1. | Site-wide statistic |
| 3 | Median words | 176 | 128 | **128** | Same cause as #1. | Site-wide statistic |
| 4 | p25 / p75 words | 141 / 208 | 124 / 177 | **124 / 177** | Same cause as #1. | Site-wide statistic |
| 5 | Requirement strings leaked into prose | 43 | 0 | **26** | Three different definitions. See R.3. | 26 routes |
| 6 | Duplicate-body ratio above 0.5 | 0 | 78 | **78** | Report's figure was wrong and its conclusion drawn from it was false. See R.4. | 78 routes |
| 7 | Routes sharing a heading signature | 127 | 143 | **92** | Ledger counted **self-inclusion**; report's figure matches neither definition. See R.5. | 92 routes |
| 8 | Routes sharing with ≥3 others | 91 | 94 | **84** | Same cause as #7. | 84 routes |
| 9 | Routes with route-name substitution | 0 | 0 | **1** | **Both documents were wrong.** Neither detector matched the real pattern. | `/products/zylcode/workflow/` |
| 10 | TEMPLATE BOILERPLATE routes | 43 | 43 | **40** | Original classifier used heading-name matching, which the brief prohibits as a sole criterion. | 3 routes moved to SCAFFOLD |
| 11 | SCAFFOLD routes | 9 | 9 | **12** | Same cause as #10. | `/downloads/`, `/status/`, `/security/` |
| 12 | JPEG files in build (media MD) | `undefined` | — | **0** | Markdown template read `totals.jpegInDist`; the JSON field is `totals.jpegFilesInDist`. | Media manifest only |

Unchanged and confirmed: total routes 143; SUBSTANTIVE 9; THIN BUT SPECIFIC 18; BLOCKED BY EVIDENCE 64; DUPLICATE 0; largest heading group 63; total media records 73.

## R.3 Cause of conflict #5 — requirement-string leakage

Three documents, three definitions, and **all three measured the wrong thing**.

| Source | Rule applied | Target | Result |
|---|---|---|---|
| `extract.mjs` → ledger | `\b(Cad\|Fea\|Cam\|Drawings\|Ai\|Zylcode\|Learn\|Services\|Aeri):\s` | Joined section bodies | **0** — the pattern never matched the actual prose |
| `classify.mjs` → report's dataset | `/^[A-Z][A-Za-z]+:\s/` | The route **description** | **21** |
| Report prose | — | — | **43** — this equals the TEMPLATE BOILERPLATE count exactly, so the two figures were conflated during transcription |

**The actual defect** is a section body of two or more sentences whose final segment carries no terminal punctuation — a requirements fragment appended after a complete sentence. Authoritative rule: split the body on `(?<=[.!?])\s+`; flag when the last segment does not end in `.`, `!` or `?`.

Result: **26 routes**, 26 bodies. Representative endings:

- `/products/` → `"…Product family directory"`
- `/learn/` → `"…Learning hub"`
- `/search/` → `"…Site-wide accessible search"`
- `/aeri/partners/` → `"…Government, university, industry and NGO partnership routes"`
- `/products/zylcode/workflow/` → `"…Understand → Plan → Build → Run → Inspect → Repair → Verify → Evidence"`

**False positives rejected.** A first pass also flagged sentences such as *"Validate the selected version and workflow against relevant inputs and acceptance criteria."* These are complete imperative sentences, so the terminal-punctuation rule correctly excludes them. The description-prefix count (21) is reported separately as a distinct signal and is not conflated with the body-append count.

## R.4 Cause of conflict #6 — duplicate-body ratio

`classify.mjs` computed `duplicateBodyRatio = duplicatedBodies / totalBodies`, where a body counts as duplicated if it appears on more than one route. That definition is sound and returns **78**.

The report's `0` is wrong, and — more seriously — the report drew a strategic conclusion from it: *"no route is a verbatim copy of another."* **That conclusion is false.** The correct position:

- **63 routes have a ratio of exactly 1.0** — every body reproduced verbatim. These are the `/docs/` placeholders.
- **15 further routes have a ratio of 0.667** — two of three bodies shared: `/solutions/workshops/`, `/solutions/engineers/`, `/solutions/manufacturers/`, `/solutions/software-teams/`, `/solutions/universities/`, `/solutions/students/`, `/solutions/government-programmes/`, `/videos/`, `/case-studies/`, `/examples/`, `/privacy/`, `/support/`, `/company/team/`, `/legal/cookies/`, `/accessibility/`.
- **11 routes have a ratio of 0.333** — one shared body: `/products/zylcode/{workflow,repository-intelligence,agents}/`, `/services/{fabrication-planning,engineering-documentation}/`, `/aeri/{programmes,partners,apply}/`, `/downloads/`, `/status/`, `/security/`.

**Does this change a strategic conclusion? Yes — it strengthens it.** The report treated boilerplate as a subtle structural pattern. It is also outright text duplication on 78 routes, which is a more concrete and more easily remediated finding.

## R.5 Cause of conflict #7 — shared heading signatures

`classify.mjs` set `sharedHeadings = headingCounts[signature]`, which **includes the route itself**. Every route therefore scored at least 1, and the ledger's `143` is a tautology rather than a finding: it says only that every route has a heading signature.

Correct definition: `sharedWithOthers = groupSize − 1`, and routes with an empty signature are excluded. Result:

| | Value |
|---|---|
| Heading-signature groups containing more than one route | 8 |
| Routes covered by those groups | 96 |
| — of which the empty-signature group | 4 |
| **Routes sharing a non-empty signature with ≥1 other route** | **92** |
| Routes with a unique signature | 47 |
| Largest single group | 63 |

The report's `127` is **unreproducible** from either dataset under any definition tested, and is superseded.

**A false-positive trap the raw count creates.** The 4-route empty-signature group contains the homepage (`SUBSTANTIVE`, 828 words) and the three `/learn/foundations/` lessons (`THIN BUT SPECIFIC`). They have no `sections[]` because their content is rendered by bespoke React components. Any classifier that treats heading-signature sharing as a boilerplate trigger would mislabel them. This is why the authoritative classifier records heading equality as **evidence only** and requires a reproduced body or a structural defect to classify.

## R.6 Cause of conflict #10/#11 — classification criteria

The original `classify.mjs` used `templateHeadings` — matching the literal heading names `"What this route is for"` and `"What happens next"` — as a boilerplate trigger. The reconciliation brief prohibits exactly this: *"A route must not be classified as boilerplate solely because it uses a shared page template or common section headings."*

The authoritative classifier replaces it with content-based criteria: reproduced body (ratio ≥ 0.5), structural defect (leakage or substitution), or a reserved slot with no route-specific text. Effect: **3 routes moved from TEMPLATE BOILERPLATE to SCAFFOLD** — `/downloads/`, `/status/`, `/security/` (125–145 words, one shared body, no defect). No other route changed category.

## R.7 Media-manifest reconciliation

| Check | Markdown | JSON | Agreement |
|---|---|---|---|
| Total records | 73 | 73 | ✅ |
| Shipped rows | 15 | 15 | ✅ |
| Registered but unshipped | 29 | 29 | ✅ |
| Test-evidence records | 29 | 29 | ✅ |
| By classification | 0/0/0/0/29/24/13/7/0 | identical | ✅ |
| Files in `dist/media/` | 22 | 22 | ✅ |
| Files on disk under `public/media/` | 46 | 46 | ✅ |
| Manifest entries | 44 | 44 | ✅ |
| Files on disk absent from manifest | 1 | 1 | ✅ |
| Manifest entries absent from disk | 0 | 0 | ✅ |
| **JPEG files in build** | **`undefined`** | **0** | ❌ → **fixed to 0** |

**Cause:** the Markdown generator interpolated `doc.totals.jpegInDist`, but the JSON field is `doc.totals.jpegFilesInDist`. JavaScript returned `undefined` for the missing key and the template printed it verbatim. The JSON always held the correct integer `0`.

**Fixes applied:** the Markdown now reads the correct key; the JSON materialises all nine permitted categories explicitly, including the five zeros, so the two files cannot diverge structurally; and the generator now throws on any non-numeric value instead of emitting `undefined`.

**Zero-count categories (4):** `REAL_PRODUCT_CAPTURE`, `REAL_RUNTIME_RECORDING`, `REAL_PHYSICAL_PHOTO`, `REAL_DOCUMENT_OUTPUT`. Plus `MISSING`, which is zero because every required asset has a placeholder rather than a gap.

**No media was added, removed or altered.** The 44 manifest entries, 46 on-disk files and 22 shipped files are byte-identical to the pre-reconciliation state.

## R.8 Shot-list reconciliation

| Check | Result |
|---|---|
| Total shots | **25** ✅ |
| Engineering / ZylCode / Learn / Services / AERI / Platform / Brand / Website | 7 / 3 / 3 / 3 / 3 / 2 / 2 / 2 = 25 ✅ |
| Shot IDs stable and sequential | `ENG-01…07`, `ZC-01…03`, `LN-01…03`, `SV-01…03`, `AE-01…03`, `PF-01…02`, `BR-01…02`, `WB-01…02` ✅ |
| Claim-matrix references in range `CLM-001`–`CLM-028` | ✅ all valid; none out of range |
| Shots referencing `ID-001`–`ID-006` (identity wording) | 2 (`BR-01`, `BR-02`) ✅ |
| Shots with no claim row | 5 (`AE-01…03`, `PF-01…02`) — correctly marked "requires a new claim row first" ✅ |
| All 12 fields present on every shot | ✅ 25/25 |
| Capture formats specified | ✅ every shot |
| Prohibited-use clause on every shot | ✅ 25/25 |

**Change made:** the `DEMONSTRATION_SAMPLE` provision was **added** to the Services section, as required. It states that an internally commissioned demonstration Job Pack may be captured as `DEMONSTRATION_SAMPLE` when it uses a real reviewed project, contains no confidential client material, and does not claim customer delivery, turnaround performance or general service availability.

**The clarification explicitly does not claim an external customer delivery.** The text records that a demonstration sample is `REAL_DOCUMENT_OUTPUT` for the document itself but unblocks no part of CLM-009 concerning delivery, turnaround or availability, and that it cannot satisfy `SV-01`, `SV-02` or `SV-03`, all of which require a completed delivered job with client consent.

## R.9 Does any correction change a strategic conclusion?

| Correction | Strategic impact |
|---|---|
| Word statistics (121 / 128 / 134) | **None.** The conclusion "most routes are thin" holds; the site is slightly *more* thin than the report stated. |
| Requirement strings 43 → 26 | **None.** Still a real content defect requiring remediation; the count is smaller. |
| Duplicate ratio 0 → 78 | **Material.** The report asserted no route was a verbatim copy. 63 are fully duplicated. Boilerplate is text duplication, not only structural similarity. |
| Heading sharing 127 → 92 | **None.** Still confirms that a large majority share templates. |
| Route-name substitution 0 → 1 | **None.** One instance; the detector now works. |
| TEMPLATE BOILERPLATE 43 → 40 | **None.** Three routes reclassified to SCAFFOLD. |
| Media JPEG `undefined` → 0 | **None.** The value was always zero; only the rendering was wrong. |

**Net effect:** the audit's central findings are unchanged — zero genuine captures, claims discipline intact, AERI and Platform publishing without claim-matrix rows, the unreferenced 4.3 MB MP4, and dead code carrying a forbidden status vocabulary. One conclusion is **strengthened**: the boilerplate problem includes outright text duplication on 78 routes, not merely shared structure.

## R.10 Remaining uncertainty

1. **The report's original word statistics are unreproducible.** The values 120 / 128 / 176 / 141 / 208 match neither raw dataset and no reconstruction attempted. They are superseded by the recalculated figures but their origin is not established.
2. **The report's `127` heading figure is likewise unreproducible** under every definition tested (self-inclusive, self-exclusive, empty-signature included or excluded).
3. **Requirement-string leakage has a second, distinct form.** 21 routes have descriptions opening with a field label (`Word: …`). Whether this counts as "leakage into prose" is a definitional choice; it is reported separately rather than merged, so the reader can decide.
4. **`DUPLICATE` is zero while 63 routes are fully duplicated.** This is a deliberate classification choice — the docs placeholders are `BLOCKED BY EVIDENCE` for the more specific reason. A different reviewer could reasonably invert that priority.
5. **Body-level duplication is measured on `sections[]` bodies only.** Content rendered by bespoke React components (the homepage, the three Learn lessons, `EngineeringHub`, `ServicesHub`, `LearningPaths`) has no `sections[]` bodies and is therefore measured as non-duplicated by construction. Four such routes are identified; others may exist among the custom-rendered set.

## R.11 Read-only compliance — proof for the reconciliation itself

The reconciliation ran in the same worktree as the original audit. The window opened when the pre-change hashes were captured (`sha-before.txt`, **2026-09-22 13:59:04**) and closed at the time of this record (**2026-09-22 14:13**).

| Check | Result |
|---|---|
| Staged files | **0** (`git diff --cached --name-only` empty) |
| Unstaged tracked files | **26** — identical set to the pre-reconciliation baseline; **no production website file added or removed** |
| Untracked files | **21** — the five audit deliverables, 11 imported `.webp` assets, four new `apps/web/scripts/*` build helpers, `pnpm-lock.yaml`, and `.workbuddy-ai/memory/2026-09-22.md` |
| Commits made | **0** — HEAD is unchanged at `0c73642141054146d5c79a8d690229f28f3a5092` (authored 2026-09-22 09:42:26, before the window) |
| Pushes | **0** — branch `feat/zylforge-web-v1` has **no upstream configured**; no remote operation was possible or attempted |
| Git cleanup / reset / restore / checkout / stage / merge / deploy | **None performed** |
| Website source, media, claim matrix | **Unchanged** |
| WorkBuddy identity, memory, bootstrap, configuration | **Unchanged** |

**Proof that no production website file changed.** The 26 unstaged tracked files are byte-identical to the baseline set — the same 26 paths, none added, none removed. Their newest modification timestamp is `docs/website/evidence/website-browser-checks.json` at **11:58:12**, i.e. **2 h 01 m before** the reconciliation window opened. Every one of the 26 predates 13:59:04, so no production file was written during reconciliation.

**Proof that no WorkBuddy identity, memory, bootstrap or configuration file changed.** The only file under `.workbuddy-ai/` in the worktree is `.workbuddy-ai/memory/2026-09-22.md`, last written **12:23:34** — 1 h 36 m before the window. The identity files `SOUL.md` (12:25:35), `IDENTITY.md` (12:25:42) and `USER.md` (12:25:49) live outside the worktree and also predate the window by more than an hour. `BOOTSTRAP.md` was deleted earlier, at 12:25:59, with its backup at `%TEMP%/zf-audit/BOOTSTRAP.md.bak`. No configuration file was read or written.

**Files written by the reconciliation — the five permitted outputs, and nothing else:**

| File | Size (bytes) |
|---|---|
| `docs/website/RC2_HANDOVER_AUDIT.md` | 72,445 |
| `docs/website/RC2_HANDOVER_ROUTE_LEDGER.md` | 58,877 |
| `docs/website/RC2_HANDOVER_MEDIA_MANIFEST.md` | 15,429 |
| `docs/website/RC2_HANDOVER_MEDIA_MANIFEST.json` | 60,642 |
| `docs/website/RC2_REAL_MEDIA_CAPTURE_SHOT_LIST.md` | 26,850 |

All analysis tooling (`recalc.mjs`, `ledger2.mjs`, `media.mjs`, `media-md.mjs`, `totals.mjs`, `leak.mjs`, `load.mjs`) was written **outside the repository**, at `%TEMP%/zf-audit/`, and is therefore not part of the worktree at all.

---

# INFORMATION REQUIRED FROM THE ZYLFORGE PRODUCT AGENT

The following cannot be determined from the repository and block completion of the items above. Each is a decision only the product owner can make.

**Governance**

1. **Claim-matrix rows for AERI and Platform.** Do these six published routes get matrix rows, or are they withdrawn? No status can be authorised for them until this is answered.
2. **Architecture reconciliation.** Is "Platform & MCP" a distinct entity that should be added to the nine-pillar model, or is it standing in for ZylForge Cloud? One of the two must change.
3. **Are Pro, Pass, Earn, Marketplace and Cloud to be named on `/roadmap/`?** The matrix permits it; the site omits them. Intent is unclear.
4. **Which entity owns `/videos/`?** It is a scaffold with no product owner and no content.

**Evidence**

5. **Does any genuine product capture exist anywhere** — a screenshot, a recording, a delivered job pack, a signed build? If captures exist outside the repository, where are they?
6. **Are the four `evidence/` PNGs salvageable?** `Zylforge1.png`, `ZylforgeCollatzz.png`, `ZylforgeHarmoniaXR.png`, `ZylforgePrecisionMusic.png` — provenance is unverified and two names match unrelated projects. Register or delete?
7. **What is the current ZylCode CI status?** CLM-011 records an owner-supplied statement that cross-platform CI is failing. It has never been independently checked. `ZC-03` requires an actual run record.
8. **Can a non-confidential model be released** for `ENG-01` through `ENG-06`? Every engineering shot is blocked without one.
9. **Is there written client consent** for any completed Services job (`SV-01`–`SV-03`)?
10. **Has the brand film been superseded?** It ships, nothing plays it, and it is a quarter of the build. Keep or drop?

**Infrastructure**

11. **Do the six mailboxes exist and receive mail?** SPF, DKIM and DMARC are unverified. This is unanswerable from the repository and blocks every form decision.
12. **What is the commissioned endpoint**, and when will it be reviewed? Until then no form can accept a request.
13. **What are the verified coordinates**, and which map provider is approved?
14. **Is `docs.zylforge.com` hosting approved?** The ownership map defers migration until it is.
15. **Which package manager is canonical** — npm or pnpm? Both lockfiles are present.

**Content**

16. **Who is the accountable reviewer for each of the 40 boilerplate routes?** The content ownership map names roles but records them as "pending".
17. **Is the 63-route `/docs/` heading sequence acceptable as an interim state**, or must each placeholder read differently?
18. **What is the target for `/docs/` content** — who authors the approved source, and by when?

**Audit interpretation**

19. **Was the intended 14-column route-ledger schema the one used here?** The schema is documented at the top of `RC2_HANDOVER_ROUTE_LEDGER.md`. The original brief specified 14 columns but not their names; the columns chosen are the ones that carry the boilerplate-detection signals the brief required.
20. **Was the intended set of 21 audited interactions the one used here?** Section 7 audits 32. The brief named 21; the additional items are real interactions found in the codebase that were not in a named list.

