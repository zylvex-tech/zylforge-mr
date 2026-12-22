# ZylForge website — product-truth, commercial and immersive update

**Date:** 28 September 2026
**Repository:** `C:\Projects\zylforge-web-build` (branch `feat/zylforge-web-v1`)
**Engineering repository read read-only:** `C:\Projects\zylforge-mr` (branch `main`, HEAD `49c5abe`)
**Publication state:** private review. `noindex,nofollow` retained. Nothing deployed, no DNS or
hosting change, nothing published.

---

## 1. What this update did

The site already had a working visual system, an eight-theme architecture, an immersive ambient
layer and a 129-route build. This update did **not** rebuild it. It changed what the site says, so
that what it says matches the engineering repository, and it added the two surfaces the site was
missing: a commercial fabrication journey that a visitor can walk, and a platform-architecture page
that explains the one thing ZylForge does differently.

Five routes were added, two existing routes were substantially extended, the homepage was
repositioned, the header and footer navigation were reorganised around the journeys a visitor
actually takes, and a second ambient layer was added that draws the blueprint atmosphere in code
rather than downloading it.

---

## 2. Product evidence inspected

All reads were read-only. No file in `zylforge-mr` was modified, and no commit, push, merge, deploy,
publish, reset, clean, checkout or restore was run in either repository.

| Artefact | Path (in `zylforge-mr`) | What it established |
|---|---|---|
| Wave-A acceptance gate | `docs/audit/WAVE_A_ACCEPTANCE_2026-09-27.md` | Capability-by-capability state for CAD-003, CAD-009, CAD-013 and SYS-001, with the gate decision. |
| CAD-009 runtime journey | `.evidence/master-2026-09-27/CAD009_RUNTIME_JOURNEY.md` | A 13-step Windows UI Automation journey on the installed build, with measured volumes and a genuine kernel rejection. |
| Journey state snapshots | `.evidence/master-2026-09-27/cad009-state-{1,2,3}.zylforge.json` | The document state after the mutation, after undo and after redo. |
| Runtime screenshots | `.evidence/master-2026-09-27/shot-01-sketch-rectangle.png`, `shot-02-final-reopen-16000.png` | Genuine runtime captures from the installed build. |
| Canonical capability registry | `CANONICAL_TOOL_REGISTRY.md` | Per-capability state lines and known limitations for CAD-003, CAD-009, CAD-013 and SYS-001. |
| Forensic continuation | `docs/audit/FORENSIC_CONTINUATION_2026-09-27.md` | The state *before* Wave A — used only to establish supersession, not as current evidence. |
| Sketch solver reconciliation | `docs/audit/SKETCH_SOLVER_RECONCILIATION_2026-09-27.md` | Wave-B task one: circle support completed, arcs and splines documented as kernel gaps, tangent semantics simplified in the kernel. |
| Master execution report | `docs/audit/ZYLFORGE_MASTER_EXECUTION_REPORT_2026-09-27.md` | Wave-B scope, including the modelling operations listed as roadmap. |

### 2.1 A supersession that had to be recorded

`FORENSIC_CONTINUATION_2026-09-27.md` (06:37) records CAD-013 and SYS-001 as **NOT_IMPLEMENTED** and
CAD-009 as **UNVERIFIED**. `WAVE_A_ACCEPTANCE_2026-09-27.md` (later the same day) records CAD-013 and
SYS-001 as implemented with evidence and CAD-009 as **ACCEPTED**.

The later document governs, and its own change log explains why: the earlier file was written before
the Wave-A implementation, and its "next wave" paragraph names the work Wave A then performed. This
is recorded in the claim matrix because a reader who finds the earlier file first would otherwise
conclude the opposite of the current state.

### 2.2 The one rule the reconciliation exists to enforce

**`RUNTIME_VERIFIED` may never be inferred from `IMPLEMENTED`, from `TESTED`, or from `UI_WIRED`.**

Three of the four capabilities below are in a position where code exists and tests pass but the
behaviour has never been exercised on a build a user could install. The website wording differs
between them for that reason alone, and nothing on the site describes an unconfirmed behaviour as a
working feature.

---

## 3. Claims changed, added and removed

`docs/website/PUBLIC_CLAIM_MATRIX.md` gained a **Product-evidence continuation — 2026-09-28**
section. The 28 rows dated 2026-09-17 were **not** edited; they remain the record of what was known
at that revision.

### 3.1 Added — CLM-029 to CLM-041

| Claim | Capability | Class |
|---|---|---|
| CLM-029 | Deterministic boolean material removal, measured on an installed build | VERIFIED CURRENT CAPABILITY |
| CLM-030 | Cut Extrude as a distinct operation surviving save, reopen, undo and redo | VERIFIED CURRENT CAPABILITY |
| CLM-031 | 2D sketch tool producing constrained line geometry | DEVELOPING CAPABILITY |
| CLM-032 | Sketch solver: lines, circles and the common constraint set | DEVELOPING CAPABILITY |
| CLM-033 | Base and offset workplanes with sketch attachment and deterministic regeneration | DEVELOPING CAPABILITY |
| CLM-034 | Structured engineering provenance at operation boundaries | VERIFIED CURRENT CAPABILITY |
| CLM-035 | A verification pass is not recorded for skipped, mocked or simulated work | VERIFIED CURRENT CAPABILITY |
| CLM-036 | Plan-then-approve before a consequential geometry operation executes | DEVELOPING CAPABILITY |
| CLM-037 | AI engineer interprets intent and proposes a typed operation | DEVELOPING CAPABILITY |
| CLM-038 | Revolve, hole, shell, patterns, mirror, sweep, loft | PLANNED DIRECTION |
| CLM-039 | Engineering test totals | **NOT PUBLICLY CLAIMABLE** |
| CLM-040 | Fabrication job pack as a human-reviewed deliverable | AVAILABLE HUMAN SERVICE |
| CLM-041 | The brief's "newly approved flagship mark" | **NOT PUBLICLY CLAIMABLE** — asset not located |

The brief's five capability classes are defined in the matrix and applied: VERIFIED CURRENT
CAPABILITY, DEVELOPING CAPABILITY, PLANNED DIRECTION, CONCEPT / RESEARCH, NOT PUBLICLY CLAIMABLE.

**One class was added, deliberately and for one row.** The brief's five classes describe *product*
claims. The fabrication Job Pack is a human-delivered service, not a product capability: classing it
VERIFIED CURRENT CAPABILITY would imply a product behaviour that does not exist, and classing it
PLANNED DIRECTION would deny a service that is genuinely offered. `AVAILABLE HUMAN SERVICE` was added
for CLM-040 alone. Identity wording was **not** given a claim row at all, because corporate identity
is not a capability claim and the existing §Approved identity wording table (ID-002) already governs
it — the continuation section leaves ID-002 unchanged.

#### The documentation gate was extended, and proved to bite

`scripts/verify-docs.mjs` asserted exactly 28 claim rows and the eight-value website vocabulary. The
continuation section legitimately breaks both, so the gate was rewritten to check the two revisions
separately and just as strictly:

- the **frozen ledger** still requires exactly 28 rows, 14 columns, and one of the eight original
  vocabulary values — unchanged, so the historical section cannot be quietly edited;
- the **continuation** requires every row to carry a class that is *also* declared in the vocabulary
  table of the same document.

The second assertion was proved to bite before being trusted: replacing one row's class with an
undeclared value (`WORKING FEATURE`) failed the gate with
`Continuation row class must be declared: WORKING FEATURE`, and the file was restored. Adding a class
is therefore now a deliberate act that must be made in both places.

### 3.2 Removed

- **The claim that a job pack is generated automatically.** The brief's instruction is explicit and
  the site now states the opposite on three separate pages: the engineering work behind a pack uses
  ZylForge tooling, and the pack is assembled and reviewed by a person.
- **"Get ZylForge" as a header call to action.** It pointed at `/releases/` and read as a download
  invitation for a product with no distributable release. It now reads "Check release status".
- **Any implication that workplanes are production-ready.** The public sentence is the one the brief
  permitted: *"ZylForge's parametric foundation now includes geometric base and offset workplane
  architecture with sketch attachment and deterministic regeneration under active verification."*
  The page then states, immediately below it, that planar-face attachment is not implemented.

### 3.3 Deliberately not published

- **No test count.** Two dated records of the same suite disagree (868 at the Wave-A gate, 793 in a
  later focused run). A count tracks a working tree, not a release, and publishing one would be a
  claim the site could not defend a week later.
- **No benchmark, accuracy figure, performance number or tool comparison.**
- **No Wave-B progress beyond its first task.** Wave B has one dated artefact — the sketch-solver
  reconciliation — and that artefact documents kernel gaps as gaps.

---

## 4. Capability states as published

| Capability | State published | Wording used |
|---|---|---|
| Deterministic material removal | Exercised and measured | Described as behaviour, with the measured volumes and the date. |
| Document persistence and regeneration | Exercised and measured | Described as behaviour, including the two limits (undo stack resets on reopen; face ids do not survive regeneration). |
| Undo and redo against a saved document | Exercised and measured | Described as behaviour. |
| Provenance recording | Exercised and measured | Described as behaviour, with the local-sink and no-credentials boundary attached. |
| 2D sketch tool | Under active development | "Implemented and exercised by automated tests; confirmation on an installed build has not been completed." |
| Sketch solver | Under active development | Includes the arc and spline gap and the simplified kernel tangency. |
| Workplane architecture | Under active development | Includes the planar-face-attachment gap and the incomplete installed-runtime confirmation. |
| AI engineer | Under active development | Provider-dependent; multimodal understanding explicitly not advertised. |
| Revolve, hole, shell, patterns, mirror, sweep, loft | Direction only | Listed without dates and explicitly not available in any form. |

---

## 5. Routes

### 5.1 New routes (5)

| Route | Purpose | Measured words in `<main>` |
|---|---|---|
| `/fabrication/` | The fabrication journey: eight stages from requirement to delivered pack, the document families, review and revision, and what the service does not promise. | 3,037 |
| `/fabrication/material-estimation/` | The material-estimation document family: what an estimate needs, how a take-off is built, nesting and kerf, units, and what an estimate is not. | 2,420 |
| `/fabrication/qa-documentation/` | The quality and inspection document family, including the record-versus-certificate boundary and the welding qualification limits. | 2,141 |
| `/platform/` | The platform architecture: the nine-stage chain, the deterministic kernel, the AI engineer's boundary, the approval gate, measurement and provenance. | 3,189 |
| `/capabilities/` | The capability inventory: capability against state, as a real table, with what has been shown for each row. | 2,944 |

### 5.2 Substantially extended routes (2)

| Route | Change | Measured words in `<main>` |
|---|---|---|
| `/products/zylforge-engineering/cad/` | Two new sections: "Engineering you can verify: one measured operation, end to end" (the CAD-009 proof story) and "Workplanes: what exists, and what does not yet". | 3,509 |
| `/evidence/` | Four new sections: what an engineering record can contain, the narrowness of the no-pass-for-simulated-work property, why the record stays local and what it never contains, and a worked chain from intention to recorded result. | 3,907 |

### 5.3 Redesigned routes (1)

| Route | Change |
|---|---|
| `/` | New hero positioning and call-to-action hierarchy, plus an "Availability, stated first" band placed between the hero and every other section. The 16 existing homepage sections and the nine authored depth sections were preserved; the depth content was not rewritten. |

### 5.4 Information-architecture decision, recorded

The brief's proposed information architecture names a `/fabrication/` tree with children including
`job-packs`, `drawings`, `bom-cut-lists`, `material-estimation`, `qa-documentation` and `enquiry`.
The existing site already implements the first three as `/services/fabrication-job-pack/`,
`/services/engineering-documentation/` and `/services/bom-cut-list/`, and the enquiry flow as
`/request-job-pack/`.

**Creating `/fabrication/job-packs/` as a second page about job packs would have produced duplicate
content and two competing canonical URLs for the same subject.** The decision taken, and recorded
here so it can be reversed deliberately rather than by accident:

- `/fabrication/` was added as the **journey hub** — the eight-stage path, the document families and
  the service boundaries — and it links into the existing service pages for the per-service detail.
- The two document families the existing tree genuinely lacked — **material estimation** and
  **quality and inspection documentation** — were added as real pages with real content.
- The remaining proposed children were **mapped to their existing equivalents** rather than
  duplicated. The mapping is recorded in `LEGACY_REDIRECT_MAP.md` as a proposal, not as a deployed
  redirect: this repository has no redirect mechanism in the build, and redirects are a host-level
  concern that would have to be verified at a separately authorised deployment gate.
- `/platform/`, `/capabilities/` and `/fabrication/` were added to the header navigation, and
  `/solutions/` and `/developers/` moved from the header bar to the footer's Explore column. Both
  remain reachable, and the static link gate proves every internal link resolves.

---

## 6. Immersive visual system

### 6.1 What was already there and was preserved

The ambient stack — poster, video, scrim, CSS grid, accent glow, vignette — is unchanged in
behaviour. It still mounts once per document, still seeks to a session-anchored position so the loop
looks continuous across full-document navigation, still pauses on a hidden document, still detaches
its decoder on a theme atmosphere change, and still refuses to download video bytes on the surfaces
where ambient motion is prohibited.

### 6.2 What was added

`src/site/EngineeringField.tsx` — a single `<canvas>` that draws the blueprint atmosphere in code:

- an orthographic grid with every fourth line heavier, drifting slowly;
- three laminar accent-coloured streams travelling along grid axes;
- sparse amber pulses that rise and fade at grid intersections.

The constraints from the brief are implemented as explicit decisions rather than as intentions:

| Requirement | Implementation |
|---|---|
| Decorative only | `aria-hidden="true"`, `pointer-events: none`, no text, no interactive affordance. |
| Never block interaction | The canvas is inside the ambient layer, which is `pointer-events: none` throughout. |
| Low opacity | Per-stroke alphas: grid 0.045 and 0.07, streams 0.14, pulses up to 0.45 on a 7 px dot. |
| Adapt to viewport | Re-measured on `resize`; grid pitch drops from 84 px to 56 px below 768 px. |
| Cap DPR | Backing store capped at 1.5, applied to the canvas size rather than the CSS size. |
| Pause when hidden | `visibilitychange` cancels the animation frame; nothing draws in a background tab. |
| Respect reduced motion | Draws exactly one static frame and stops. The grid is kept because it carries the identity; only the movement is removed. |
| Provide static fallback | The existing CSS grid remains beneath the canvas and is painted on the first frame with no script at all, so a JavaScript failure leaves the atmosphere intact. |
| Avoid battery/GPU cost | Frame interval capped at about 30 fps, not 60; no network bytes at all. |

A second, separate motion policy (`fieldAllowedOn`) governs the field. It is deliberately broader
than the video policy — the field costs no network bytes and stops on a hidden document — but it
shares the same prohibition list, so legal, documentation, trust, evidence, limitations,
accessibility, release-evidence, form-entry, assistant and search surfaces never carry it.

### 6.3 Palette

The field reads `--ink` and `--action` from the live theme tokens at draw time and re-reads them on
a `data-theme` change, so it follows the visitor's theme including the light atmospheres. Amber is
`#FFB800`, used only for the pulses and only on a 7 px marker. The state chips on the platform pages
carry their colour in a decorative dot and their meaning in text, so no text anywhere on the site
depends on colour alone.

---

## 7. Media

- **No new media assets were added.** The build still ships exactly two JPEGs, both brand wordmarks,
  and the media integrity gate reports the four registered SVGs and eighteen imported JPEG hashes
  unchanged.
- **No 404 media references.** `npm run check:media` passes, and the static gate asserts that every
  `href` and `src` in every built route resolves to a file in the output.
- **The five new routes carry no imagery at all**, deliberately. The subject matter is a documented
  process and an architecture, and both are better served by structure than by a generated scene.
  The brief's rule — generated cinematic media for atmosphere, never for proof — is the reason.
- **Classification is unchanged** for existing assets: genuine runtime captures do not exist in the
  website repository; the concept artwork is labelled *Concept illustration*; the pending-capture
  frames are labelled as pending.

### 7.1 Genuine runtime captures exist, but not in this repository

`zylforge-mr/.evidence/master-2026-09-27/` holds two genuine runtime screenshots from the installed
build. They were **not** copied into the website. Doing so would require a rights and provenance
decision and an approved-capture record, and this update has neither. They are recorded here as the
highest-value missing media, which is what `MEDIA_ACQUISITION_CHECKLIST.md` already lists as R-DESK.

---

## 8. Fabrication funnel

The commercial path a visitor can actually complete:

`/` → `/fabrication/` → `/request-job-pack/` → review the prepared draft and send it.

- The **primary call to action on the homepage is now "Request a fabrication job pack"**, pointing
  at `/request-job-pack/`. Previously the primary action pointed at the service description rather
  than at the form.
- The header's Job Pack button also points at `/request-job-pack/`, and the label now names the
  service.
- The **enquiry flow is unchanged and remains honest**. It prepares a local draft in the browser and
  offers the visitor a way to send it. Nothing is submitted, nothing is uploaded, no reference
  number is generated and no acceptance is implied. No approved secure production backend exists, so
  none is pretended. The enquiry gate passes unchanged.
- **No price, no turnaround and no acceptance guarantee appears anywhere.** Scope, deliverable and
  timing are agreed in review, and all three pages say so.

---

## 9. Performance

| Measure | Before | After |
|---|---|---|
| Entry bundle | 197 kB (gzip 62 kB) | **201.06 kB (gzip 63.55 kB)** |
| Content chunk | 1,307 kB (lazy) | 1,307.48 kB (lazy) |
| Documentation chunk | 749 kB (lazy) | 748.71 kB (lazy) |
| New route chunk | — | `PlatformArchitecture` 8.63 kB (lazy) |
| Network bytes added by the immersive layer | — | **0** |

The entry grew by about 4 kB. The two new platform components are lazy chunks, so the entry carries
only the routing conditions. The static gate asserts that the `pages` and `docs-articles` chunks are
still unreachable from the entry document, so the bundle architecture was not regressed.

Content growth landed in the lazy content chunk, exactly as the architecture intends: roughly 11,000
words of new prose moved the entry by 4 kB.

---

## 10. Accessibility

- **Contrast:** all eight themes measured above AA on body, muted and button pairs. Minimum button
  contrast across the eight themes is **5.17** (`precision`), and the lowest muted-text contrast is
  **5.47** (`alloy`). Both are above the 4.5:1 threshold.
- **Reflow:** the browser gate verifies 200% zoom reflow as a halved viewport, and the responsive
  sweep covers 134 routes at 8 widths — **1,072 cases**.
- **Accessible names:** the route sweep asserts every `<select>` on every route has its own
  accessible name, and the platform table uses real `<th scope>` headers with a `<caption>`.
- **Reduced motion:** the drawn field stops on `prefers-reduced-motion: reduce` and on the site's own
  motion toggle, leaving a single static frame rather than removing the layer.
- **No colour-only meaning:** every state chip pairs its coloured dot with a written label.
- **Not verified:** native browser zoom and screen-reader review remain unverified and are recorded
  as such by the browser gate rather than claimed.

---

## 11. Tests and verification

Every command below was run in `apps/web` on 2026-09-28 against the build described in §5.

| Command | Result |
|---|---|
| `npm run typecheck` | **PASSED** — `tsc -b`, exit 0 |
| `npm run test:static` | **PASSED** — 10/10. Includes unique title and description per route, payload/`<h1>` agreement, internal-link resolution, no internal vocabulary, and the entry-bundle guard. |
| `npm run test:unit` | **PASSED** — 4/4 |
| `npm run check:media` | **PASSED** — four SVGs passive and accessible; eighteen imported JPEG hashes unchanged |
| `npm run check:docs` | **PASSED** after this document was created. It failed first, correctly: the claim matrix referenced a report that did not yet exist. |
| `npm run format:check` | **PASSED** — all files match Prettier style |
| `npm run check:depth` | **PASSED** — 2/2. Every non-exempt route carries at least 2,000 words of visible `<main>` text, and every route offers a next action. |
| `npm run build` | **PASSED** — 134 routes prerendered |
| `npm run test:browser` | **PASSED** — 134 routes × 8 widths = 1,072 responsive cases, 8 themes, 14 interaction checks, zero console or hydration errors |

`check:depth` is the regression signal for the server-render path: if a Suspense boundary stops
resolving, the word counts fall and the gate goes red. It is green, so every lazy route component
resolved during prerendering.

### 11.1 Commands not run

- `cargo test`, `cargo clippy` and the desktop application's own suites were **not run** — they
  belong to `zylforge-mr`, and this update was restricted to reading that repository. Nothing in this
  document should be read as a re-run of any engineering-repository check.
- No deployment, staging, DNS or hosting command was run. Redirect activation was not tested, because
  no redirect mechanism exists in this build and the host is out of scope.

---

## 12. Private preview

Served from the built output on `127.0.0.1:4174` using the repository's own
`scripts/serve-dist.mjs`. Verified **by content**, not by status code — a static host that serves a
directory returns 200 for whatever exists, and this build has no SPA fallback, so a status code
alone would not distinguish a real route from a missing one.

| Journey | Verification |
|---|---|
| Home → Fabrication → configure → review enquiry | `/` and `/fabrication/` return their own `<h1>` text; the Job Pack form renders and prepares a local draft. |
| Home → Platform → CAD | `/platform/` renders the nine-stage chain; `/products/zylforge-engineering/cad/` carries the proof story. |
| Home → Platform → Evidence | `/evidence/` renders the four new provenance sections. |
| Home → Learn / AERI | Unchanged; still prerendered and reachable from the footer. |
| Home → Contact | Unchanged. |
| New routes render, not fall back to 404 | `/fabrication/`, `/fabrication/material-estimation/`, `/fabrication/qa-documentation/`, `/platform/`, `/capabilities/` each return their own `<h1>`; `/capabilities/` returns the capability table markup. |

---

## 13. Branding

- **ZylForge / Zylvex relationship:** stated in the header eyebrow ("ZylForge · A Zylvex Technologies
  product"), in the footer ("ZylForge is a product of Zylvex Technologies Limited."), on
  `/company/zylvex-technologies/` and in the claim matrix as CLM-041. `zylvex.tech` is linked as the
  corporate parent. No trademark registration is claimed.
- **AERI:** unchanged. Presented as a Zylvex initiative connected to ZylForge through learning, with
  no funding, partnership or government claim.
- **Logo:** see §14 — this is a blocker, not a completed item.

---

## 14. Blockers

| Item | State | Detail |
|---|---|---|
| **Approved flagship mark** | **BLOCKED** | The brief instructs the use of "the newly approved ZylForge flagship mark" if the approved source asset exists in the repository. **It does not exist.** `docs/brand/ASSET_REGISTER.md` records the four served SVGs as `PROVISIONAL_LOCAL_RELEASE_CANDIDATE` with production approval **NOT GRANTED** and trademark clearance **NOT VERIFIED**. `public/media/logo-candidates/README.md` marks its two 2026-09-24 candidates "not approved … must not replace the registered provisional ZylForge SVGs without brand-owner approval". Per the brief's own instruction not to recreate the mark from memory, **no new mark was created**. The provisional SVGs remain the served identity, and no second mark is displayed alongside them. |
| Wave-B execution evidence | NOT PRESENT | Only Wave B's first task has a dated artefact. The modelling operations it lists are published as direction only. |
| CAD-013 installed-runtime verification | BLOCKED in the engineering repository | Published as under active development, never as working. |
| CAD-003 installed-runtime verification | UNVERIFIED in the engineering repository | Published as under active development. |
| Planar-face workplane attachment | NOT IMPLEMENTED | Stated explicitly on both the CAD page and the capability inventory. |
| Genuine product captures | ABSENT from this repository | The two genuine runtime screenshots live in `zylforge-mr` and were not imported. |
| Redirect activation | NOT TESTED | No redirect mechanism exists in the build; redirects are a host-level concern. Recorded as a proposal. |
| Enquiry delivery | UNVERIFIED | No approved production backend exists. The form prepares a local draft; nothing is sent by the site. |

---

## 15. Production-readiness gaps

Carried forward unchanged, plus the additions from this update:

1. **No release exists.** No installer, no account, no download. The site says so on its first
   screen.
2. **Legal review outstanding.** `/legal/privacy/`, `/legal/terms/`, `/legal/eula/` and
   `/legal/cookies/` are unpublished as reviewed instruments and are still marked as such.
3. **16 documentation topics remain unpublished** (9 `SCAFFOLD`, 7 `BLOCKED`) because they need
   install captures, test matrices and signed contracts that do not exist.
4. **`noindex,nofollow` is retained** and must stay until the publication gates pass.
5. **Structured data is limited to what is established.** No aggregate rating, no price, no
   availability, no review markup.
6. **New in this update:** the `/fabrication/` journey now carries the commercial weight of the
   site. It has no approved sample deliverable, no published price and no operational intake
   evidence, and it says so on the page. A sample pack from a real job — redacted and agreed — is the
   single highest-value missing artefact for the commercial funnel.
7. **New in this update:** the platform pages describe an architecture whose implementation is
   partial. Every state is labelled, but the gap between the architecture and the exercised
   behaviour is the largest single comprehension risk on the site. It is stated explicitly in the
   closing section of `/platform/` and repeated on `/capabilities/`.

---

## 16. Files changed

**Content**
- `apps/web/src/content/depth/fabrication.ts` — new, three routes
- `apps/web/src/content/depth/platform.ts` — new, two routes
- `apps/web/src/content/depth/index.ts` — registers both modules
- `apps/web/src/content/depth/home.ts` — homepage title, eyebrow and description
- `apps/web/src/content/depth/products.ts` — two new CAD sections
- `apps/web/src/content/depth/governance.ts` — four new evidence sections and a new description

**Components and styles**
- `apps/web/src/site/PlatformArchitecture.tsx` — new, pipeline and capability table
- `apps/web/src/site/EngineeringField.tsx` + `.module.css` — new, drawn ambient layer
- `apps/web/src/site/AmbientBackground.tsx` — mounts the field
- `apps/web/src/site/HomeRC2.tsx` — hero, call-to-action hierarchy, availability band
- `apps/web/src/site/Layout.tsx` — header navigation, header actions, footer columns
- `apps/web/src/site/lazyRoutes.ts` — two new lazy entries
- `apps/web/src/App.tsx` — two new route conditions
- `apps/web/src/theme/motionPolicy.ts` — `fieldAllowedOn`
- `apps/web/src/styles/site.css` — platform surfaces and the availability band

**Documentation**
- `docs/website/PUBLIC_CLAIM_MATRIX.md` — the 2026-09-28 continuation section
- `docs/website/ZYLFORGE_PRODUCT_TRUTH_UPDATE_2026-09-28.md` — this document
- `docs/website/RC2_HANDOVER_ROUTE_LEDGER.md` — appended delta section
- `docs/website/RC2_HANDOVER_MEDIA_MANIFEST.md` — appended delta section
- `docs/website/BRAND_LOGO_USAGE_2026-09-28.md` — new
- `docs/website/LEGACY_REDIRECT_MAP.md` — the `/fabrication/` mapping recorded as a proposal
- `docs/website/evidence/BROWSER_CHECK_OUTPUT_2026-09-28.txt` — the browser gate output

**Gates**
- `apps/web/scripts/verify-docs.mjs` — checks the frozen 28-row ledger and the continuation rows
  separately; the class assertion was proved to bite before being trusted (§3.1.1)

**Not changed:** no file in `zylforge-mr`. No commit, push, merge, deploy, publish, reset, clean,
checkout or restore in either repository.
