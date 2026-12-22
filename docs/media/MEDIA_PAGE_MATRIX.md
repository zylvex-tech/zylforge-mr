# ZylForge website media page matrix

Placement and intake matrix for the private-review site. **It changes no product claim.**

`CONCEPT` items are editorial visuals and are never runtime proof. `REAL` slots stay empty until a
capture is individually reviewed with provenance. Nothing here may be captioned as application UI.

Status vocabulary used below:

| Status | Meaning |
|---|---|
| `placed` | Rendered today, in the built HTML, with its caption. |
| `briefed` | An exact brief exists in `MEDIA_GENERATION_BRIEFS.md`; no file returned yet. |
| `blocked` | Cannot be produced locally — needs a runtime capture, an approval or a rights decision. |
| `gap` | No treatment exists and none is briefed. A decision is owed. |
| `none` | Deliberately carries no media. Recording the decision, not an omission. |

Every figure was re-derived from source, not from a previous ledger:
`find dist -name index.html | wc -l` → **134 routes**; `conceptByPath` → 22 entries;
`figureByPath` → 11 entries; `PAGE_MOTION` → 2 entries; `InlineMotion` call sites → 2.

---

## 1. How placement is decided

Four independent mechanisms. They do not reference each other, which is why a clip can be registered
and never rendered (§5).

| Mechanism | Source | Covers | Gate it enforces |
|---|---|---|---|
| `PageMedia` | `src/site/Media.tsx` `conceptByPath` | 22 routes — 6 identity, 16 concept | Caption must state what the image is not. |
| `PageFigure` | `src/site/PageFigure.tsx` `figureByPath` | 11 routes | Diagram built from the page's own labels; caption carries a limitation. |
| `InlineMotion` | `src/site/InlineMotion.tsx` | 2 routes | Owner intake `verdict` must permit the surface. Never autoplays; `preload="none"`. |
| Ambient layer | `src/site/AmbientBackground.tsx` + `EngineeringField.tsx` | every route, gated by path | `ambientAllowedOn` / `fieldAllowedOn` / `ambientFullBleedOn`. |

### The two policy functions, measured

`src/theme/motionPolicy.ts`:

- **Ambient video — `AMBIENT_ALLOWED_EXACT`, 9 routes.** `/`, `/products/zylforge-engineering/`,
  `/products/zylcode/`, `/products/zylforge-learn/`, `/services/`, `/services/fabrication-job-pack/`,
  `/learn/`, `/aeri/`, `/gallery/`.
  Of those, `AMBIENT_FULL_BLEED` — edge-to-edge rather than a bounded cinematic window — is **4
  routes**: `/`, `/products/zylforge-engineering/`, `/services/`, `/aeri/`.
- **Drawn field — `fieldAllowedOn` is everything except the prohibited prefixes.** The shared
  prohibition list is 13 prefixes: `/legal/`, `/docs/`, `/trust/`, `/evidence/`, `/limitations/`,
  `/accessibility/`, `/releases/`, `/release-evidence/`, `/contact/`, `/request-quote/`,
  `/request-job-pack/`, `/assistant/`, `/search/`.
  Those prefixes cover **63 of the 134 routes** (49 under `/docs/`, 4 under `/legal/`, 10 single
  routes), so the field runs on **71 routes**. It costs 0 network bytes — it is drawn in code.

**Coverage is therefore:** field 71/134 · ambient video 9/134 · still media 22/134 ·
explanatory diagram 11/134 · inline clip 6/134 (`job-pack` on 2 routes, `aeri`, `cad-to-physical`,
`learn`, `zylcode`). All four placement classes are in use and **all seven registered clips are now
placed** — two in the ambient layer, five inline.

---

## 2. Home, utility and error surfaces

| Route | Role | Ambient | Still | Diagram | Inline | Status | Release gate / next action |
|---|---|---|---|---|---|---|---|
| `/` | Dual proposition: service **and** platform | full-bleed video | — | — | — | placed | Hero still `home-hero-forge-to-reality-v1.webp` is **briefed**; needs owner visual review. The page currently opens on ambient motion only — §10's "hero video" decision is open. |
| `/404/` | Error | — | — | — | — | none | Exempt from the depth floor and from media by design. |
| `/search/` | Search entry | prohibited | — | — | — | none | Utility surface; a background would harm comprehension. |
| `/status/` | Release status | field | — | — | — | gap | A status surface with no diagram. Candidate: a `ladder` figure, as `/releases/` already has. |
| `/roadmap/` | Direction | field | — | — | — | gap | Same candidate as `/status/`. |
| `/downloads/` | Distribution | field | — | — | — | gap | Decide whether an OS/platform diagram earns its place. |
| `/examples/` | Worked examples | field | — | — | — | gap | Pairs naturally with `/services/sample-deliverables/`. |
| `/faq/` | Answers (`FaqPage`) | field | — | — | — | none | Text surface; the accordion is the interface. |
| `/support/` | Support entry | field | — | — | — | none | Routes to `/docs/support/*`. |
| `/security/` | Security posture | field | — | — | — | gap | A `boundary` figure would suit it, as `/trust/` has. |
| `/privacy/` | Privacy posture | field | — | — | — | none | Reading surface. |
| `/developers/` | Developer entry | field | — | — | — | none | Footer-reachable index. |

---

## 3. Engineering services — the revenue journey

| Route | Role | Ambient | Still | Diagram | Inline | Status | Release gate / next action |
|---|---|---|---|---|---|---|---|
| `/services/` | Services hub | full-bleed video | — | — | `job-pack` (service) | placed | Only route carrying both full-bleed ambient **and** an inline clip. |
| `/services/fabrication-job-pack/` | Job Pack offer | window video | — | — | `job-pack` (service) | placed | Briefed: `job-pack-process-loop-v1.mp4`. `job-pack` clip is `ACCEPTABLE_WITH_CROSSFADE`, not seamless — it must end, never loop. |
| `/request-job-pack/` | Configure a pack | **prohibited** | — | — | `job-pack` (service) | placed | The prohibition governs the **background** layer; the inline player never autoplays and is user-initiated, so this placement is permitted. Recorded as a decision, not a defect. |
| `/services/how-it-works/` | Process explainer | window | — | — | — | gap | Strongest `flow` figure candidate on the site — it is literally a process. |
| `/services/sample-deliverables/` | What a pack contains | window | — | — | — | gap | Needs a technical illustration of a pack's contents. Must not resemble a real issued pack. |
| `/services/bom-cut-list/` | BOM and cut list | window | `services/cnc-machining-coolant.webp` | — | — | placed | Caption already disclaims approved quantities. |
| `/services/engineering-documentation/` | Drawing sets | window | — | — | — | gap | Candidate: a `stack` figure for a drawing-set structure. |
| `/services/fabrication-planning/` | Planning | window | `services/institute-campus-prototyping.webp` | — | — | placed | Caption disclaims a planned sequence. |
| `/request-quote/` | Quote request | prohibited | — | — | — | none | Form-entry surface; form is the interface. |
| `/contact/` | Contact | prohibited | — | — | — | none | Carries `MapSection` instead of decorative media. |

---

## 4. Fabrication (added 2026-09-28)

| Route | Role | Ambient | Still | Diagram | Inline | Status | Release gate / next action |
|---|---|---|---|---|---|---|---|
| `/fabrication/` | Fabrication hub | window | — | — | — | gap | New surface with no media at all. Needs a hero decision and a process figure. |
| `/fabrication/material-estimation/` | Estimation | window | — | — | — | gap | Candidate: a `flow` figure from stock size to estimated mass. |
| `/fabrication/qa-documentation/` | QA records | window | — | — | — | gap | Candidate: a `register` figure. Must not depict a real inspection record. |

---

## 5. Product platform

| Route | Role | Ambient | Still | Diagram | Inline | Status | Release gate / next action |
|---|---|---|---|---|---|---|---|
| `/products/` | Product family index | window | `hero/engineering-team-robotics.webp` | — | — | placed | Caption: "does not depict a released ZylForge product". |
| `/products/zylforge-engineering/` | Flagship product | **full-bleed** | `brand/zylforge-lockup.webp` (dark ground) | — | — | placed | Owner-exempt from the depth floor; the only route in `customEditorialRoutes`. |
| `/products/zylforge-engineering/cad/` | CAD direction | window | `engineering/lattice-structure-study.webp` | — | — | placed | Caption disclaims a modelling capture or validated model. |
| `/products/zylforge-engineering/cam/` | CAM direction | window | `engineering/robotic-welding-cell.webp` | — | — | placed | Caption disclaims a toolpath or machine verification. |
| `/products/zylforge-engineering/drawings/` | Drawings | window | `engineering/part-lifecycle-stages.webp` | — | — | placed | Caption disclaims a drawing, revision register, BOM or cut list. |
| `/products/zylforge-engineering/fea/` | Analysis | window | — | — | — | gap | Sibling pages have stills; this one does not. Briefed candidate: `engineering-inspection-and-measurement-v1.webp`. **Highest-priority gap in this family** — analysis is where an unhedged image would over-claim most. |
| `/products/zylforge-engineering/ai/` | AI Engineer | window | — | — | — | gap | Needs a diagram of the human-review boundary, not a screenshot. |
| `/products/zylforge-learn/` | Learn product | window | `generated/learn-workshop-editorial-v2.webp` | — | — | placed | Caption is the bare string "Concept illustration" — thinner than its siblings. Worth bringing up to the same standard. |
| `/products/zylcode/` | ZylCode product | window | `brand/zylcode-lockup.webp` (light ground) | — | — | placed | Identity only; no runtime capture exists. |
| `/products/zylcode/workflow/` | Workflow | window | `brand/zylcode-mark.png` (compact) | — | — | placed | Compact identity panel, `.identity-compact`. |
| `/products/zylcode/repository-intelligence/` | Repository intelligence | window | `brand/zylcode-mark.png` (compact) | — | — | placed | As above. |
| `/products/zylcode/agents/` | Agents | window | `brand/zylcode-mark.png` (compact) | — | — | placed | As above. |
| `/products/compare/` | Comparison (`ComparisonPage`) | window | — | — | — | none | The table is the interface. |
| `/products/platform/` | Platform framing | window | — | — | — | gap | Overlaps `/platform/`; confirm which is canonical before adding media. |
| `/platform/` | Platform pipeline (`PlatformPipeline`) | window | — | — | — | placed | The bespoke component is the treatment. |
| `/capabilities/` | Capability matrix (`CapabilityMatrix`) | window | — | — | — | placed | The matrix is the treatment. |

---

## 6. Learn and education

| Route | Role | Ambient | Still | Diagram | Inline | Status | Release gate / next action |
|---|---|---|---|---|---|---|---|
| `/learn/` | Learn hub (`LearnHub`) | window video | — | `flow` | — | placed | Briefed: `learn-academy-intro-v1.mp4`. The registered `learn` clip is **unplaced** (§7). |
| `/learn/courses/` | Catalogue | window | — | — | — | none | Catalogue is the interface. |
| `/learn/paths/` | Learning paths | window | — | — | — | gap | Candidate: a `flow` figure of a path's sequence. |
| `/learn/foundations/units-and-estimation/` | Lesson | window | — | — | — | placed | `UnitsLesson` renders its own worked examples. |
| `/learn/foundations/coordinates-and-clearance/` | Lesson | window | — | — | — | placed | As above. |
| `/learn/foundations/mass-and-weight/` | Lesson | window | — | — | — | placed | As above. |
| `/learn/foundations/tolerance-range/` | Lesson | window | — | — | — | placed | As above. |
| `/learn/institutions/` | Institutions | window | `learn/students-ar-workshop.webp` | — | — | placed | Caption: "No institution, pilot or deployment is represented." |
| `/learn/educators/` | Educators | window | — | — | — | gap | Shares `/learn/institutions/`'s audience; decide whether it shares the still. |
| `/learn/android/` | Android track | window | — | — | — | gap | The `learn` clip's own caption says it is not an Android or iOS capture — so it cannot stand in here. |
| `/learn/ios/` | iOS track | window | — | — | — | gap | As above. |
| `/learn/ai-tutor/` | AI tutor | window | — | — | — | gap | Candidate: a `boundary` figure, as `/assistant/` has. |
| `/learn/tools/` | Tools | window | — | — | — | gap | Candidate: a `stack` figure. |

---

## 7. Solutions

| Route | Role | Ambient | Still | Diagram | Inline | Status | Release gate / next action |
|---|---|---|---|---|---|---|---|
| `/solutions/` | Solutions index | window | — | `gate` | — | placed | The gate figure shows which conditions a solution must meet. |
| `/solutions/engineers/` | Engineers | window | `hero/engineering-pair-review.webp` | — | — | placed | Caption disclaims a verified analysis result. |
| `/solutions/manufacturers/` | Manufacturers | window | `services/cleanroom-assembly.webp` | — | — | placed | Caption disclaims a customer handoff. |
| `/solutions/workshops/` | Workshops | window | `services/cnc-machining-coolant.webp` | — | — | placed | Caption disclaims a delivered job pack. |
| `/solutions/universities/` | Universities | window | `learn/students-ar-workshop.webp` | — | — | placed | Caption disclaims a real teaching deployment. |
| `/solutions/students/` | Students | window | `learn/students-ar-workshop.webp` | — | — | placed | Caption notes lessons are text and diagram based. |
| `/solutions/software-teams/` | Software teams | window | — | — | — | gap | Needs a still; the ZylCode identity is not appropriate here. |
| `/solutions/government-programmes/` | Government programmes | window | — | — | — | gap | Needs a still. Must not imply a real programme. |

---

## 8. Evidence, trust and governance

These surfaces are on the prohibition list for ambient video **and** the drawn field, by design.

| Route | Role | Ambient | Still | Diagram | Inline | Status | Release gate / next action |
|---|---|---|---|---|---|---|---|
| `/evidence/` | Evidence standard | prohibited | — | `ladder` | — | placed | The figure is the treatment. |
| `/trust/` | Trust boundary | prohibited | — | `boundary` | — | placed | The figure is the treatment. |
| `/limitations/` | Known limitations | prohibited | — | `register` | — | placed | The figure is the treatment. |
| `/releases/` | Release status | prohibited | — | `ladder` | — | placed | The figure is the treatment. |
| `/accessibility/` | Accessibility | prohibited | — | `register` | — | placed | The figure is the treatment. |
| `/assistant/` | AI assistant (`AssistantShell`) | prohibited | — | `boundary` | — | placed | The figure is the treatment. |
| `/pricing/` | Pricing | prohibited | — | `flow` | — | placed | The figure is the treatment. |
| `/case-studies/` | Case studies | prohibited | — | `gate` | — | placed | The figure is the treatment. |
| `/docs/` | Documentation hub (`DocsExperience`) | prohibited | — | `gate` | — | placed | The figure is the treatment. |

**This is the model the rest of the site should follow.** Nine of the eleven figures live here, on the
surfaces where decoration would be actively harmful and a diagram is genuinely informative.

---

## 9. Company

| Route | Role | Ambient | Still | Diagram | Inline | Status | Release gate / next action |
|---|---|---|---|---|---|---|---|
| `/company/` | Company | window | `hero/engineering-laboratory-sunset.webp` | — | — | placed | Caption: not a photograph of a real workplace or team member. |
| `/company/team/` | Team | window | — | — | — | gap | No team photography exists and none should be generated — a generated "team" would be a fabricated person. Decision owed: leave it text-only and say so. |
| `/company/zylvex-technologies/` | Parent company | window | `brand/zylvex-lockup.webp` (light ground) | — | — | placed | Owner-supplied parent artwork. |

---

## 10. Gallery, media and resources

| Route | Role | Ambient | Still | Diagram | Inline | Status | Release gate / next action |
|---|---|---|---|---|---|---|---|
| `/gallery/` | Engineering gallery (`GalleryPage`) | window video | 21 stills | — | `zylcode` (gallery) | placed | Briefed: `gallery-registry-cover-v1.webp`. The `zylcode` clip is `GALLERY_ONLY` and had no call site until this pass — see §14. **The gallery also declares 12 filters but only 7 have items**: `Android`, `iOS`, `Documents` and `Evidence` can only ever show the empty state. |
| `/videos/` | Video index (`VideosIndex`) | window | `video/zylvex-brand-film-poster.webp` | — | — | placed | Renders **one** film — `brand-film-web` from `media-manifest.ts`, the 4.4 MB parent-company brand derivative — and states its classification. It does **not** render the motion registry; the seven `motion-manifest.ts` clips appear nowhere on this route. Previously leaked internal filenames; now covered by the site-wide vocabulary test. |
| `/resources/` | Resource library (`ResourceLibrary`) | window | — | — | — | gap | Briefed: `resources-document-workbench-v1.webp`. |
| `/support/` | Support index | window | — | — | — | none | Routes into `/docs/support/*`. |

---

## 11. AERI

| Route | Role | Ambient | Still | Diagram | Inline | Status | Release gate / next action |
|---|---|---|---|---|---|---|---|
| `/aeri/` | Initiative | **full-bleed video** | — | — | `aeri` | placed | The only route carrying both full-bleed ambient and a page-specific inline clip. |
| `/aeri/programmes/` | Programmes | window | `services/institute-campus-prototyping.webp` | — | — | placed | Caption disclaims a real programme, location, format or participant. |
| `/aeri/partners/` | Partners | window | `services/institute-campus-prototyping.webp` | — | — | placed | Caption disclaims any partner, institution or government body. |
| `/aeri/impact/` | Impact | window | — | — | — | gap | An impact claim with no visual and no evidence. **Leave it without media until there is something true to show.** |
| `/aeri/apply/` | Apply | window | — | — | — | none | Form-entry surface. |

---

## 12. Documentation (49 routes)

All 49 are ambient-prohibited and field-prohibited. Only `/docs/` carries a figure. The other 48 are
reading surfaces with no diagram, which is a deliberate consequence of the prohibition — but it is
also the largest single block of the site with no explanatory visual.

| Group | Routes | Diagram | Status | Release gate / next action |
|---|---|---|---|---|
| Hub — the docs index itself | 1 | `gate` | placed | — |
| Engineering reference | 14 | — | gap | Candidates: a `flow` for `cam/`, a `stack` for `assemblies/` and `workspaces/`. |
| Services reference | 5 | — | gap | A `flow` for `job-pack-guide/` and `review-acceptance/`. |
| Developer reference | 6 | — | gap | A `stack` for `ipc/` and `local-api/`. |
| ZylCode reference | 6 | — | gap | A `stack` for `agents/` and `memory-evidence/`. |
| Learn reference | 5 | — | gap | Shares the `/learn/` flow. |
| Evidence reference | 4 | — | gap | Shares the `/evidence/` ladder. |
| Support reference | 3 | — | gap | Lower priority. |
| Getting started | 1 | — | gap | A `flow` for the first-run sequence. |
| Unfiled singles | 4 | — | gap | `aeri/`, `glossary/`, `privacy/`, `security/`. |

Counts: 1 + 14 + 5 + 6 + 6 + 5 + 4 + 3 + 1 + 4 = **49**, which is every route under `/docs/`.

**Decision owed:** whether 48 doc routes should each carry a diagram. My recommendation is **no** —
add figures only where a page describes a sequence, a boundary or a stack, and leave the rest as
clean reading surfaces. The brief's "no empty filler" cuts both ways.

---

## 13. Legal

| Route | Ambient | Still | Diagram | Status | Release gate |
|---|---|---|---|---|---|
| `/legal/terms/` | prohibited | — | — | none | Legal text. No media, ever. |
| `/legal/privacy/` | prohibited | — | — | none | As above. |
| `/legal/cookies/` | prohibited | — | — | none | As above. |
| `/legal/eula/` | prohibited | — | — | none | As above. |

---

## 14. Defect register — registered media with no call site

Measured, not inferred. When this pass began, three of the seven registered clips had **no call site
anywhere in `src/`**:

| Clip | Placement | Rendered on (before) | Cause |
|---|---|---|---|
| `cad-to-physical` | `INLINE_CONCEPT` | **nothing** | No `<InlineMotion id="cad-to-physical">` existed. |
| `learn` | `INLINE_EDITORIAL` | **nothing** | No call site existed. |
| `zylcode` | `GALLERY_ONLY` | **nothing** | No call site, and `GalleryPage` did not import `InlineMotion`. The one clip whose verdict is *gallery-only* was the one clip the gallery did not show. |

**All three are now placed**, each where its owner verdict permits and nowhere else:

| Clip | Now placed on | Surface |
|---|---|---|
| `cad-to-physical` | `/products/zylforge-engineering/cad/` | editorial |
| `learn` | `/learn/` | editorial |
| `zylcode` | `/gallery/` | gallery |

Two supporting declarations are still dead, and one comment still overstates:

- `INLINE_MOTION_IDS` and `GALLERY_MOTION_IDS` (`motion-manifest.ts`) are exported and **never
  consumed**. Now that every clip is placed, they are the natural input for the coverage gate
  described below.
- `playingInlineCount()` is exported with the comment *"Used by the verifier"* and **is called by no
  verifier**. `verify-browser.cjs` does not reference it.
- `InlineMotion` emits `data-motion-id` and `data-motion-placement`; **no verifier reads them**, so the
  owner-verdict placement gate has no test coverage at all.

**Why this happened, and the fix.** The media documents were not in the `check:docs` document set, so
nothing asserted that a registered clip is reachable or that the matrix describes the site. The
matrix had drifted to 13 rows for 134 routes without a single gate going red. This pass adds a
coverage assertion to `verify-docs.mjs` so the same drift cannot recur silently.

**Consequence to keep in view:** the intake-verdict gate — the mechanism meant to stop a clip
appearing where its owner verdict forbids — is only as strong as the call sites someone remembered to
write. It is untested. A clip added to the registry tomorrow can again render nowhere, or the
placement predicate can be widened, and every gate will stay green.

---

## 15. Blocked — `REAL` capture slots

These stay empty. No generated image may be substituted.

| Route | Slot | Blocked on |
|---|---|---|
| `/products/zylforge-engineering/` | `real-product/engineering-runtime-*.png` | Build, platform, journey, hash and individual approval. |
| `/products/zylcode/` | `real-product/zylcode-runtime-*.png` | Current runtime evidence. None exists. |
| `/` | Workshop or fabrication photography | Owner-approved capture. |
| `/services/` family | A real, issued example pack | An actual issued pack, with customer data removed. |

---

## 16. Destinations and the intake rule

- Concept stills: `apps/web/public/media/generated/{home,job-pack,engineering,zylcode,learn,ecosystem,gallery,docs}/`
- Genuine captures: `apps/web/public/media/real-product/` — **not referenced until approved**.
- Video: `apps/web/public/media/motion/`; posters: `apps/web/public/media/motion/*-poster.webp`.
- Brand: `apps/web/public/media/brand/`.
- Reviewed educational files: `apps/web/public/media/resources/`.

**Every returned file must have a `media-manifest.ts` record before it is referenced.** In that
record, `source` must be a bare repo path when it starts with `apps/` — `verify-static.mjs` does
`existsSync("../../" + entry.source)`. Derivation prose belongs in `version`.
