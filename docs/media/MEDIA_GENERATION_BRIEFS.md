# ZylForge media generation briefs

Exact production briefs for media that cannot be produced locally. Each brief is written to be handed
to a photographer, a 3D artist or a generative tool without further interpretation.

**Every generated output is editorial concept art.** Do not create a readable product interface, a
third-party logo, a performance metric, or anything that looks like a screen capture or a delivered
result. Where a brief below cannot be satisfied without those, it is marked `blocked` instead — a
missing asset is recoverable, a misleading one is not.

**Video standard:** 8–15 seconds, silent, 16:9 master plus a matching mobile crop and a poster. It must
end naturally or loop seamlessly; it must preserve copy space; it must have a reduced-motion poster
fallback. `motionPolicy.ts` decides where it may run.

Placement decisions, per page, are in `MEDIA_PAGE_MATRIX.md`. This file is the *how*; that file is the
*where* and the *why*.

---

## 1. Status of every brief

| Brief | Status | Note |
|---|---|---|
| All seven motion clips | **placed** | Registered and rendered. Rights unresolved (`productionEligibility: false`) — local release candidate only. |
| `home-hero-forge-to-reality-v1.webp` | briefed | Highest-value outstanding still. The home page currently opens on ambient motion alone. |
| `job-pack-process-loop-v1.mp4` | briefed | Requires a pause control and a reduced-motion poster. |
| `learn-academy-intro-v1.mp4` | briefed | No autoplay audio. |
| `gallery-registry-cover-v1.webp` | briefed | Gallery overview only. |
| `docs-engineering-knowledge-v1.webp` | briefed | Must not impersonate a UI capture. |
| `resources-document-workbench-v1.webp` | briefed | Needs individual aesthetic review. |
| Fabrication family (3 routes) | **new** | Added this pass — see §4. |
| Product-family gaps (2 routes) | **new** | Added this pass — see §5. |
| `real-product/*` | **blocked** | See §6. Do not generate a substitute. |

---

## 2. Existing briefs (unchanged)

| Filename | Brief |
|---|---|
| `home-hero-forge-to-reality-v1.webp` | Wide cinematic workshop table, a real-looking measured steel bracket moving visually from handwritten requirement to restrained line drawing; dark negative space on left; credible metal, cyan/orange practical light; no text or logos. |
| `home-process-requirement-to-drawing-v1.mp4` | Slow overhead move over a sketch resolving into a clean drawing arrangement; paper and tools only, no interface; copy space left. |
| `home-process-drawing-to-part-v1.mp4` | Macro transition from dimensioned drawing texture to finished bracket on a bench; realistic machining marks, no claim labels. |
| `home-ecosystem-transition-v1.mp4` | Calm physical-to-digital-to-learning visual loop using abstract geometry, notebook and workshop context; no UI or third-party branding. |
| `job-pack-measured-steel-bracket-v1.webp` | Close measured bracket with caliper, scale and neutral drawing sheet; top-down practical composition. |
| `job-pack-drawing-cut-list-desk-v1.webp` | Fabrication planner desk with blank structured sheets, steel samples and ruler; no readable customer data. |
| `job-pack-material-inspection-v1.webp` | Material coupons, finish samples and inspection gauge in controlled workshop light; no certification markings. |
| `job-pack-process-loop-v1.mp4` | Slow sequence from requirement note to reviewable drawing set to physical part; editorial only, no delivery claim. |
| `engineering-cad-to-physical-v1.webp` | Machined component beside an abstract cyan geometry echo and reference construction marks; not a software screenshot. |
| `engineering-reference-planes-sketch-v1.webp` | Premium physical-model study with translucent plane-like overlays and a simple sketch motif; no UI. |
| `engineering-feature-tree-v1.webp` | Abstract dependency structure represented as labels-free layered tags beside a metal part; no fake product UI. |
| `engineering-inspection-and-measurement-v1.webp` | Caliper and sectioned component under inspection light; credible workshop materials. |
| `zylcode-mission-canvas-v1.webp` | Spatial code-workflow editorial scene with abstract dependency paths and evidence cards containing no readable text. |
| `zylcode-repository-graph-v1.webp` | Dark, restrained node-and-connection study suggesting repository structure, no literal UI or code. |
| `zylcode-agent-evidence-loop-v1.mp4` | Quiet loop of abstract requirement, review, test and evidence markers passing through a physical-digital workspace. |
| `learn-materials-bench-v1.webp` | Adult learners comparing metal samples, ruler, caliper and material notes in a real workshop setting. |
| `learn-cad-concepts-v1.webp` | Hands-on learning scene with cardboard planes, geometry models and neutral drafting tools; no application screen. |
| `learn-job-pack-lesson-v1.webp` | Instructor-style desk setup explaining a fabrication brief with generic blank documents. |
| `ecosystem-zylvex-product-family-v1.webp` | Distinct but connected physical fabrication, abstract software workflow and learning materials around a central engineering object; no logos. |
| `gallery-registry-cover-v1.webp` | Curated wall of engineering concept studies in a dark gallery setting, with clear blank frames and copy space. |
| `docs-engineering-knowledge-v1.webp` | Engineering reference books, drawing tools and a neutral component under controlled desk light. |
| `resources-document-workbench-v1.webp` | Clean resource-library workbench with generic guides, worksheet grids and measuring tools; no readable branded document. |

---

## 3. What this pass did not generate, and why

No new asset was generated in this pass. The reasons are specific, not a matter of effort:

- **The site's deficit is not image count.** 22 routes carry a still, 11 carry a diagram and 9 carry
  ambient video. The gaps the reconciliation found are **structural** (three clips registered and
  rendered nowhere; 4 gallery filters with no items; 48 doc routes with no diagram), and a new
  picture does not close a structural gap.
- **The highest-risk gaps are the ones where generating an image is the wrong move.** `/products/zylforge-engineering/fea/`
  is an analysis surface. A generated "analysis result" is the single most damaging asset this site
  could publish. It stays empty until a real capture exists.
- **Every generated asset must be registered in `media-manifest.ts` with a provenance record before it
  is referenced**, and the rights position for the existing motion set is still unresolved. Adding
  more unprovenanced media would deepen that problem rather than relieve it.

---

## 4. New briefs — fabrication family

Three routes added 2026-09-28 currently carry no media at all.

| Filename | Route | Brief |
|---|---|---|
| `fabrication-hub-intent-to-part-v1.webp` | `/fabrication/` | Wide bench scene: a handwritten requirement note, a dimensioned sketch on graph paper and a finished machined bracket laid in a left-to-right reading order. Neutral workshop light, one cyan practical accent. No text legible, no logos, no interface. |
| `fabrication-material-estimation-v1.webp` | `/fabrication/material-estimation/` | Top-down flat lay: stock bar and plate offcuts beside a scale rule, a vernier caliper and a blank tabular worksheet grid. Emphasise mass and stock allowance as physical facts. No readable figures, no certification marks. |
| `fabrication-qa-record-stack-v1.webp` | `/fabrication/qa-documentation/` | A short stack of blank inspection sheets clipped to a clipboard beside a surface gauge and a comparator stand. Must look like stationery, not a record — every field empty. No stamps, no signatures, no readable text. |

All three are `CONCEPT`. None may be captioned as a real project, a delivered pack or an inspection
result.

---

## 5. New briefs — product-family gaps

| Filename | Route | Brief |
|---|---|---|
| `engineering-analysis-review-v1.webp` | `/products/zylforge-engineering/fea/` | A sectioned aluminium component under raking inspection light on a neutral surface, with a plain translucent overlay sheet resting beside it — physical, not on-screen. **The overlay must be unmarked.** The image may suggest that analysis is reviewed by a person; it may not suggest a computed result. |
| `engineering-ai-review-boundary-v1.webp` | `/products/zylforge-engineering/ai/` | Two hands at a bench: one holding a printed drawing, one resting beside a plain keyboard, with a single blank card between them. The composition should read as a handover between a person and a tool. No screen content, no chat interface, no text. |

Both are `CONCEPT`. Neither may be captioned as an AI output, a verified result or a product feature.

---

## 6. Blocked — never generate a substitute

| Slot | Route | Blocked on |
|---|---|---|
| `real-product/engineering-runtime-*.png` | `/products/zylforge-engineering/` | A running build, with platform, journey, build hash and individual approval recorded. |
| `real-product/zylcode-runtime-*.png` | `/products/zylcode/` | Current runtime evidence. None exists. |
| A real issued example pack | `/services/sample-deliverables/` | An actual issued pack with customer data removed. |
| Team photography | `/company/team/` | Real people. A generated "team member" is a fabricated person. |
| Workshop or fabrication photography | `/`, `/services/*` | An owner-approved capture. |

**A blocked slot is a correct outcome.** It records that the evidence does not exist yet. Filling it
with generated art would convert a visible gap into an invisible false claim.

---

## 7. Returned-asset destinations

- Concept stills: `apps/web/public/media/generated/{home,job-pack,engineering,zylcode,learn,ecosystem,fabrication,gallery,docs}/`
- Genuine captures: `apps/web/public/media/real-product/` — **not referenced until approved**.
- Video: `apps/web/public/media/motion/`; posters: `apps/web/public/media/motion/*-poster.webp`.
- Reviewed educational files: `apps/web/public/media/resources/`.

Every returned file must have a `media-manifest.ts` record before it is referenced. In that record,
`source` must be a **bare repo path** when it starts with `apps/` — `verify-static.mjs` does
`existsSync("../../" + entry.source)`. Derivation prose belongs in `version`.
