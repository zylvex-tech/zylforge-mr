# ZylForge website — audit baseline

**Date:** 2026-09-26
**Repository:** `C:\Projects\zylforge-web-build` (this repository; the only one this work may modify)
**Inspected read-only:** `C:\Projects\zylforge-mr`, `C:\Projects\zylcode`, `C:\Projects\zylvex-website`
**Purpose:** the pre-implementation baseline required before any code change. Nothing in this
document is a claim that the site, or any product it describes, is released.

**Method.** Every figure below was measured in this session by running the command shown.
Where a figure is quoted from another repository's record rather than measured here, the record
is named. Where a command could not run, the row says **BLOCKED** and says why.

---

## 1. Git state — dirty work preserved

| Field | Observed |
|---|---|
| Branch | `feat/zylforge-web-v1` |
| HEAD | `0c73642141054146d5c79a8d690229f28f3a5092` |
| HEAD subject | `Document complete ZylForge website requirements and page plan` |
| HEAD date | Tue Sep 22 09:42:26 2026 +0100 |
| Staged files | 0 |
| Modified tracked | 39 |
| Untracked entries | 101 |
| Total porcelain entries | **140** |
| Stash | `stash@{0}: WIP on main: dff9876 style(fea, sync): apply cargo fmt to FEA IPC and sync commands` (preserved) |

No destructive command was run. No commit, push, reset, clean, merge, checkout or stash
operation was performed. The stash and all 140 dirty entries stand exactly as found.

**Untracked debris that is not source.** 15 `dist-*` snapshot directories, 17
`vite.config.ts.timestamp-*.mjs` files, `preview.log`, and 3
`zylforge-local-review-build-*.zip` files (≈ tens of MB) sit untracked under `apps/web/`.
They are build output, not deliverable. They are left in place; cleaning them is a separate,
explicitly-authorised action and is **not** taken here.

---

## 2. Route inventory — 98 built

Measured from `apps/web/dist/sitemap.xml` (97 `<loc>` entries) plus `/404/`
(`find dist -name index.html | wc -l` → 98). Canonical host in the sitemap is
`https://www.zylforge.com`.

By namespace:

| Namespace | Routes |
|---|---|
| `/` | 1 |
| `/products/` | 13 |
| `/services/` | 7 |
| `/solutions/` | 8 |
| `/learn/` | 12 |
| `/docs/` | 17 |
| `/aeri/` | 5 |
| `/company/` | 3 |
| `/legal/` | 4 |
| governance (`/trust/`, `/evidence/`, `/limitations/`, `/security/`, `/privacy/`, `/status/`, `/releases/`, `/roadmap/`, `/accessibility/`) | 9 |
| resources (`/resources/`, `/gallery/`, `/videos/`, `/examples/`, `/case-studies/`, `/faq/`, `/downloads/`, `/developers/`, `/support/`, `/search/`, `/assistant/`) | 11 |
| commercial (`/pricing/`, `/request-quote/`, `/request-job-pack/`, `/contact/`) | 4 |
| `/404/` | 1 |

### 2.1 Route count vs. the specification — the gap is real and large

`ZYLFORGE_WEBSITE_REQUIREMENTS.md` §8 specifies **63 `/docs/` topic routes**. **17 are built.**
46 are not. §5–§7 name every current non-documentation route, and those are all built.

So the specification's own architecture implies a target of roughly **98 − 17 + 63 = 144 routes**,
and `WEBSITE_COMPLETION_AUDIT_2026-09-25.md` §7.2 adds a further set not in the §5–§7 tables.
**The site is not "98 pages and done". It is 98 of a specified ~144–150.**

---

## 3. Gate battery — measured this session

| Gate | Command | Result |
|---|---|---|
| build | `npm run build` | **PASS** — 98 routes prerendered, `LOCAL REVIEW ONLY; indexing disabled` |
| typecheck | `npm run typecheck` | **PASS** — exit 0 |
| test:static | `npm run test:static` | **PASS** — 5/5 |
| test:unit | `npm run test:unit` | **PASS** — 4/4 |
| check:media | `npm run check:media` | **PASS** — 4 SVGs passive/accessible; 18 JPEG hashes unchanged |
| check:docs | `npm run check:docs` | **PASS** — 6 documents, 49 links, 4 asset records, 28 claim rows |
| format:check | `npm run format:check` | **PASS** — all files Prettier-clean |
| check:depth | `npm run check:depth` | **FAIL** — test 1 (2,000-word floor) red; test 2 (next action) green. Deliberately outside `test:static`. |
| test:browser | `npm run test:browser` | **NOT RUN this session** — requires a preview server; see §3.1 |

### 3.1 `test:browser` is reported as not run, not as passed

`test:browser` drives Playwright against port 4174 and **stops at its first failure**. It was not
executed in this audit pass. It is therefore recorded as **NOT RUN**, and the site's browser
behaviour is **unverified** as of this baseline. Recording it as passing would be exactly the
error this project has already made once.

### 3.2 Depth floor progress — the measured meter

Measured directly from the built HTML (`<main>` text, whitespace-delimited tokens containing a
letter or digit), excluding the three routes exempted by the owner decision recorded in
requirements §2.

| Measure | Count |
|---|---|
| Routes built | 98 |
| At or above 2,000 words | **77** |
| Below the floor, non-exempt | **18** |
| Exempt (`/404/`, `/products/zylforge-engineering/`, `/products/zylcode/`) | 3 |

The 18 below the floor, ascending:

| Words | Route |
|---:|---|
| 153 | `/services/sample-deliverables/` |
| 156 | `/services/engineering-documentation/` |
| 163 | `/services/how-it-works/` |
| 172 | `/services/bom-cut-list/` |
| 175 | `/services/fabrication-planning/` |
| 215 | `/videos/` |
| 268 | `/learn/courses/` |
| 286 | `/learn/foundations/mass-and-weight/` |
| 295 | `/learn/paths/` |
| 318 | `/learn/foundations/units-and-estimation/` |
| 322 | `/learn/foundations/tolerance-range/` |
| 350 | `/learn/foundations/coordinates-and-clearance/` |
| 426 | `/services/` |
| 513 | `/learn/` |
| 567 | `/resources/` |
| 775 | `/` |
| 938 | `/services/fabrication-job-pack/` |
| 942 | `/request-job-pack/` |

Every one of the 18 is a **component-rendered** route, which is why the generic depth mechanism
has not reached them.

---

## 4. The bundle regression — the largest single defect on the site

| Measure | Value |
|---|---|
| Client JS, current build | **1,552.70 kB** (gzip 436.74 kB) |
| Client CSS | 62.21 kB (gzip 12.30 kB) |
| SSR bundle | 1,627.03 kB |
| Client JS before the depth pass (recorded) | ~480 kB |

**Cause:** `App.tsx` imports `pageFor` from `content/pages`, so **all content for all 98 routes
ships to every visitor's browser** when only the current route is needed. The depth pass grew the
bundle roughly 1:1 with the prose it added. This is a correctness-of-delivery defect, not a
cosmetic one: it is the difference between a static site and a 1.5 MB JavaScript download.

Vite emits its own warning: `Some chunks are larger than 500 kB after minification`.

**Fix designed, not written:** embed the resolved route's data as JSON in the prerendered HTML and
read it in `main.tsx`, keeping a dev-only fallback. Not implemented in this baseline.

---

## 5. Media inventory — measured

89 files across 12 directories under `apps/web/public/media/`:

| Directory | Files |
|---|---:|
| `brand/` | 8 |
| `editorial/` | 4 |
| `engineering/` | 10 |
| `evidence/` | 4 |
| `generated/` | 16 |
| `hero/` | 8 |
| `learn/` | 4 |
| `logo-candidates/` | 3 |
| `motion/` | 21 |
| `services/` | 7 |
| `social/` | 1 |
| `video/` | 3 |

**`real-product/` does not exist.** There are **zero genuine product captures** in this
repository. Requirements §4 names **R-DESK** (installed desktop workbench captures) the
highest-priority missing media, and R-DESK is precisely the asset that must not be generated.

11 routes carry a hand-built diagram (`PageFigure`); the remainder carry an editorial image or
none. `docs/media/MEDIA_PAGE_MATRIX.md` records 12 placements: 6 `placed`, 6 `briefed`, and
**2 `blocked`** (the two R-DESK/R-ZC runtime-proof slots).

`docs/media/MEDIA_GENERATION_BRIEFS.md` holds 22 briefs. `docs/media/MEDIA_INTAKE_LOG.md` tracks
8 assets: 6 `awaited`, 2 `blocked`.

---

## 6. Theme system — 8 themes, all provisional

`apps/web/src/theme/themeRegistry.ts` defines 8 theme IDs: `zylforge`, `forge`, `precision`,
`blueprint`, `alloy`, `field`, `midnight`, `ocean`. One is light (`precision`), seven dark.
Default is `zylforge`; storage key `zf-theme`.

**Every entry carries `isProvisional: true`.** The file's own header states there is *"no canonical
eight-theme parity"*. Sources are `brand`, `desktop-source` and `android-source` — i.e. the values
were mapped from other platforms, not validated against them. `PUBLIC_CLAIM_MATRIX.md` **CLM-026**
records this as **UNVERIFIED**.

This is a theme system to **retain**, not rebuild — but its provisional status is a real
limitation that the site must not paper over.

---

## 7. Job Pack builder — present

`apps/web/src/site/JobPackBuilder.tsx` (+ `.module.css`) and `JobPackGuidance.tsx` exist as
untracked source. The `App.tsx` guard
`{page.form && path !== "/request-job-pack/" && <Intake kind={page.form} />}` is load-bearing:
removing it renders two enquiry forms. `/request-job-pack/` currently measures **942 words**.

---

## 8. Capability evidence baseline — the neighbour repositories

This is the part of the audit that decides what the website may say. The brief forbids claiming
AI vision, geometry generation, FEA, CAM, telemetry, `.zlf` persistence, real-time voice or
ZylCode integrations without approved runtime evidence. Here is what the evidence actually is.

### 8.1 ZylForge Engineering (`zylforge-mr`) — from its own records

Source: `docs/audit/G2_CAPABILITY_MATRIX.md` (baseline `49c5abe`, 2026-09-25),
`docs/audit/G1_FINAL_EVIDENCE_LEDGER_2026-09-23.md`,
`docs/audit/FORENSIC_BASELINE_2026-09-26.md`.

| Fact | Value |
|---|---|
| Tool census | 399 records |
| Workspace tests | 842 passed / 0 failed (2026-09-25) |
| Kernel lib tests | 721/721; with `cloud-http` 739/739 |
| Desktop vitest | 775/775 (91 files) |
| Individually RUNTIME VERIFIED operations | **8** from the 2026-09-06 walkthrough: B-01 box, B-02 cylinder, B-05 extrude, B-09 boolean, C-01 fillet, D-01 translate, H-01 STEP import, H-02 STEP export |
| Further RUNTIME VERIFIED on the post-fix build (2026-09-25) | extrude + chamfer (stage2b), sketch entry/draw/bridge/persist/reopen (stage3) |
| ABSENT capabilities | direct modelling, GD&T/PMI/MBD, sheet metal, weldments, frame, fasteners, **cut-extrude** (B-15), **sketch rectangle** (A-35) |
| SCAFFOLD | automation & extensibility — *"no behaviour behind the menu"* |
| WIRED (not runtime-proven) | drawings, measurement, multibody, undo/redo |
| Open UI defects | 14 filed (D-01…D-14); D-06 and D-07 closed |
| Public Claim Matrix | **NO CHANGE** — *"nothing here licenses an AVAILABLE claim"* |

**The 2026-09-26 baseline regresses the evidence, not the code.** In it: `npm test` is
**BLOCKED** (`spawn EPERM` before collection — *no test file ran*), `cargo check --workspace
--locked` took **14m01s**, and its own conclusion is: *"No installed-app journey was run. No
capability may be labelled runtime verified, commissioned, or publicly claimable from this
baseline."* Historical totals in the audit documents do **not** certify the current dirty tree.

### 8.2 ZylCode (`zylcode`) — from its own records

Source: `docs/governance/TOOL_CATALOGUE_TRUTH_TABLE.md` (verified commit `aa90062`),
`docs/governance/ZYLCODE_PUBLIC_COMMUNICATION_POLICY.md`,
`docs/capability-registry.json`.

| Metric | Value |
|---|---|
| `definition_count` | 38 |
| `executable_count` | **12** |
| `tested_execution_count` | **2** (`fs.read`, `shell.execute`) |
| `product_reachable_count` | 11 |
| `r3_verified_count` | **0** |
| Workspace tests | 416 passed / 0 failed |
| CI | **NOT green.** Remote untouched at `1338d0b`, which fails CI step 8. No push attempted. |

**Three findings the website must respect.**

1. **The "100+ tools" claim was a fabricated historical claim.** The truth table records that
   `assert!(count > 100)` and `assert!(dev_tools.len() >= 25)` arrived together with eight
   `get_more_*_tools()` call sites *whose implementations were never committed*. The assertions
   were calibrated to an uncommitted surface of 113 tools. Two of the four assertions **could not
   fire at all** — `tests/integration_test.rs` declared `#[tokio::main] async fn main()` and no
   `#[test]` functions, so `cargo test` registered **0 tests**. The file's own header now says:
   *"An assertion that cannot fire is worse than a failing one: it looks like coverage and
   enforces nothing."*

2. **The bridge executor was a simulator.** `BuiltinTool::call()` slept 10 ms and returned
   `"success": true` for every tool regardless of input. The post-consolidation state dispatches
   a real executor or returns `NotImplemented`. A fabricated count (`count + 50`) was also
   removed — *"a fabricated count is the same defect as a fabricated success."*

3. **The skills and plugins are stubs.** `skills_system.rs` and `plugin_marketplace.rs` contain
   only `"Sample analysis output"` / `"Sample output data"`. `IMPLEMENTATION_STATUS.md` nonetheless
   claims "5 pre-built skills", "5 pre-shipped plugins", "end-to-end testing coverage",
   "8 premium themes", and competitor comparisons — while its **own** Next Steps say *"Run Phase 1
   tests to verify implementation"* and *"Build the project to ensure compilation"*. The document
   asserts a completion it had not verified. **Nothing in it may reach the website.**

### 8.3 A conflict inside ZylCode's own records

`docs/capability-registry.json` (version `1.4.1-audited`, timestamp **2026-09-16**) marks
`mcp_tool_registration`, `tool_runtime`, `approval_enforcement` and others **`GREEN`**. The truth
table (verified later, at `aa90062`) records the bridge as **0 REAL / 27 SIMULATED** and
`r3_verified_count: 0`.

The registry predates the consolidation and is stale. It also uses `GREEN`, which is **not a
permitted public term** in the repository's own communication policy. Neither document may be
lifted onto the website without the mapping in §8.4.

### 8.4 Four competing status vocabularies — the governance finding of this audit

| Source | Vocabulary |
|---|---|
| Brief's mandated ladder | PROPOSED · SPECIFIED · IMPLEMENTED · TESTED · UI_WIRED · RUNTIME_VERIFIED · EVIDENCE_RECORDED · AUDITED · ACCEPTED · PUBLIC_CLAIMABLE · BLOCKED · UNVERIFIED |
| `zylforge-web-build/docs/website/PUBLIC_CLAIM_MATRIX.md` | AVAILABLE_SERVICE · VERIFIED_DEVELOPMENT · BETA · PREVIEW · PLANNED · RESEARCH · RETIRED · UNVERIFIED |
| `zylforge-mr/docs/STATUS_VOCABULARY.md` | public: AVAILABLE · BETA · ROADMAP · CONCEPT; internal: IMPLEMENTED · TESTED · VERIFIED · PRODUCTION-READY · LIVE |
| `zylcode/docs/governance/ZYLCODE_PUBLIC_COMMUNICATION_POLICY.md` | AVAILABLE · VERIFIED · DEVELOPER PREVIEW · IN DEVELOPMENT · PROPOSED · CONCEPT · HISTORICAL · SERVICE-DELIVERED |

These are **four different ladders with four different mappings**, and none is a superset of
another. `zylforge-mr` maps `TESTED → ROADMAP` and `IMPLEMENTED → CONCEPT`;
`zylcode` maps `R2 → IN DEVELOPMENT` and `R0 → PROPOSED`; the website's matrix has terms
(`AVAILABLE_SERVICE`, `VERIFIED_DEVELOPMENT`, `RESEARCH`, `RETIRED`) that appear in neither.

**This is a decision the owner must make, not one I may make.** The brief instructs that the
Public Claim Matrix must not be changed without authorisation, *and* mandates a specific 11-state
ladder. Those two instructions cannot both be satisfied silently. **§13 records this as an open
question blocking step 4 of the execution order.**

Two further constraints from `zylcode`'s policy that govern website media, if that policy is
taken as governing the website (it says it does):

- **§2 Screenshot Rule:** any non-implementation visual must carry a **visible status label
  inside the image itself**, not only in surrounding prose. The current `PageFigure` system
  labels in its **caption**, which is surrounding prose. **Gap.**
- **§6:** never fabricate user counts, downloads, stars, testimonials, performance measurements,
  comparisons, security/compliance/certification claims, or pricing availability.

---

## 9. Documents the brief named — existence check

| Document named in the brief | Where it actually is | State |
|---|---|---|
| `docs/media/MEDIA_PAGE_MATRIX.md` | this repo | **present** |
| `docs/media/MEDIA_GENERATION_BRIEFS.md` | this repo | **present** |
| `docs/audit/G1_FINAL_EVIDENCE_LEDGER_2026-09-23.md` | **`zylforge-mr/docs/audit/`** | **present — not in this repo** |
| `docs/audit/G1_CLOSURE_AND_G2_HANDOVER_2026-09-23.md` | **`zylforge-mr/docs/audit/`** | **present — not in this repo** |
| ZylForge audit and capability reports | `zylforge-mr/docs/audit/`, `docs/architecture/` | present, read |
| ZylCode governance and implementation reports | `zylcode/docs/governance/` | present, read |

The two G1 documents are **not** in this repository's `docs/audit/` (which holds 43 unrelated
files dated 2026-09-17). They live in the neighbour repository. The brief's paths resolve against
`zylforge-mr`, not against this repository.

---

## 10. What this baseline establishes

**Measured and holding:** 98 routes build; eight gates green; the depth floor is at 77 of 95
non-exempt routes; the next-action test passes for all 98; the theme system works and is honestly
labelled provisional; the Job Pack builder exists; every route carries `noindex,nofollow`; nothing
is deployed.

**Measured and broken:** client JS is **1,552.70 kB**, the largest defect on the site; **18 routes**
are below the floor and all 18 are component-rendered; `test:browser` is **NOT RUN** and the site's
browser behaviour is unverified; **zero genuine product captures** exist; 46 of 63 specified
`/docs/` topics are unbuilt; **JSON-LD emits `"@type": "Product"` on 14 built routes**
(`/products/`, `/products/compare/`, `/products/platform/`, `/products/zylcode/`,
`/products/zylcode/agents/` and 9 more).

**Dead source — corrected during this audit.** An earlier figure of ~2,857 unreferenced lines was
**not reproducible** and is withdrawn. Measured properly (every module in `src/content/` checked
for an `import` of it from outside itself), exactly one module is unreferenced:
**`src/content/documentationPages.ts`, 1,390 lines, 0 importers.** Every other content module is
imported — `products.ts`, `information.ts`, `rc2Pages.ts`, `learningPages.ts`, `docs-articles.ts`,
`docs-taxonomy.ts`, `learn-resources.ts`, `media-manifest.ts`, `motion-manifest.ts`, `types.ts`.
The earlier error came from grepping `content/<name>"`, which cannot match the relative sibling
imports `pages.ts` actually uses.

**Established by the neighbour audit and binding on the website:** ZylForge Engineering has
**8 + 5** individually runtime-verified operations and a large ABSENT set; ZylCode has
**12 executable tools, 2 tested, 0 verified at R3, and red CI**; its "100+ tools" claim was
fabricated and its own tests now assert the opposite posture; its skills and plugins are stubs.

**Blocking, and requiring an owner decision:** the four-way status-vocabulary conflict in §8.4.

---

## 11. What this baseline does not establish

- It does **not** certify browser behaviour, accessibility conformance, or performance.
- It does **not** promote any product capability, media asset, or claim row.
- It does **not** authorise publication, deployment, indexing, DNS, or a live enquiry endpoint.
- It does **not** resolve the vocabulary conflict, the missing R-DESK captures, or the 18 routes
  below the floor.

---

## 12. Recommended execution order from this baseline

1. Resolve the status-vocabulary conflict (§8.4) — owner decision; blocks step 4.
2. Fix the bundle regression (§4) — highest severity, and it gates any further content pass,
   because more prose makes it worse.
3. Build the 18 component-rendered routes to the floor (§3.2), reusing the depth mechanism
   already proven on the 77.
4. Reconcile the route inventory against the specification's 63-topic `/docs/` architecture (§2.1).
5. Media: build the intake path and the label-in-image requirement (§5, §8.4), then pursue R-DESK.
6. Only then: new routes, gallery, and the remaining IA.

---

## 13. Open questions for the owner

1. **Which status vocabulary governs the website?** Four exist (§8.4). The brief mandates one and
   forbids changing the claim matrix, which contains another.
2. **Does `zylcode`'s Public Communication Policy govern this website?** It states that it does.
   If so, every concept visual needs a label **inside the image**, which changes the media
   pipeline.
3. **What is the target route count for release?** 98 built; the specification implies ~144–150.
4. **Is `apps/web` in `zylforge-mr` the same site?** The 2026-09-26 forensic baseline explicitly
   leaves `apps/web` untouched, implying a separate owner. This repository is the one appointed
   here; the relationship should be recorded.
