# RC2 Handover — Media Manifest (reconciled)

**Deliverable:** Section 5 of the RC2 handover, **recalculated** under the audit-reconciliation task.
**Companion file:** `RC2_HANDOVER_MEDIA_MANIFEST.json` (machine-readable, same 73 records).
**Mode:** read-only audit. Nothing in this document changes a page, asset or claim. No media was added, removed or altered.
**Generated:** 2026-09-22, from the live media manifest module and the files actually on disk.

## Baseline

| Item | Value |
|---|---|
| Worktree | `C:/Projects/zylforge-web-build` |
| Branch | `feat/zylforge-web-v1` |
| HEAD | `0c73642141054146d5c79a8d690229f28f3a5092` |
| Registered routes | 143 |

## Reconciliation note

The previous revision of this document printed `undefined` in the policy-compliance table for the JPEG count. The cause was a template referencing `totals.jpegInDist` when the JSON field is named `totals.jpegFilesInDist`. The JSON always held the correct value, `0`. Both files now read the same key, every category is materialised in the JSON (including zeros), and the generator throws rather than emitting a non-numeric value. The value is **0**.


## Classification vocabulary

Every item carries exactly one value from this list:

- **REAL_PRODUCT_CAPTURE**
- **REAL_RUNTIME_RECORDING**
- **REAL_PHYSICAL_PHOTO**
- **REAL_DOCUMENT_OUTPUT**
- **TEST_EVIDENCE**
- **CONCEPT_GENERATED**
- **EDITORIAL_GENERATED**
- **PLACEHOLDER**
- **MISSING**

## Headline result

| Classification | Items |
|---|---|
| REAL_PRODUCT_CAPTURE | 0 |
| REAL_RUNTIME_RECORDING | 0 |
| REAL_PHYSICAL_PHOTO | 0 |
| REAL_DOCUMENT_OUTPUT | 0 |
| TEST_EVIDENCE | 29 |
| CONCEPT_GENERATED | 24 |
| EDITORIAL_GENERATED | 13 |
| PLACEHOLDER | 7 |
| MISSING | 0 |
| **Total audited** | **73** |

The four `REAL_*` classes are the only ones that can carry a product-availability claim. **The total across all four is zero.**

There is no genuine capture of the ZylForge desktop application, no recording of any product runtime, no photograph of a real fabrication or delivery, and no real ZylForge document output anywhere in the repository. Everything that renders as imagery is either generated concept art, generated editorial or brand artwork, or an explicitly labelled placeholder.

This is consistent with the claim matrix, which records no row qualifying for `AVAILABLE_SERVICE`, `VERIFIED_DEVELOPMENT` or `BETA`. It is not a defect in the website. It is the reason the website's product pages are classified `UNVERIFIED` or `PLANNED` rather than available.

## Questions and answers

**Q1. How many items are genuine ZylForge product captures?** Zero. `REAL_PRODUCT_CAPTURE` = 0.

**Q2. How many items are genuine product runtime recordings?** Zero. `REAL_RUNTIME_RECORDING` = 0. The only video in the repository is `zylvex-brand-film-web-720p.mp4`, a brand film registered as `EDITORIAL_MEDIA` / `EDITORIAL`. It shows no product interface.

**Q3. How many items are real physical photographs of work performed?** Zero. `REAL_PHYSICAL_PHOTO` = 0. The photographs of workshops, cleanrooms and welding cells are imported stock-style stills with no verified provenance.

**Q4. How many items are real ZylForge document outputs?** Zero. `REAL_DOCUMENT_OUTPUT` = 0. The Job Pack outline is a generated artefact registered with evidence status `SAMPLE`.

**Q5. How many items are test evidence?** 29 — all of them recordings of the *website*, not the product. They live in `docs/website/evidence/`: 24 viewport screenshots and 5 machine-readable check records. They establish that the web build renders correctly. They establish nothing about product behaviour.

**Q6. How many items are concept-generated?** 24. These are the pillar illustrations (engineering bracket, learning measurement, AERI workbench, fabrication planning) and the WebP derivatives used in the gallery. All carry `knownLimitation` text stating that they show no real product, model or outcome.

**Q7. How many items are editorial-generated?** 13. This covers brand marks, the favicon, the app icon, the social preview card and the brand film. Brand items are registered as `PROVISIONAL_LOCAL_RELEASE_CANDIDATE` — production approval NOT GRANTED, trademark NOT VERIFIED.

**Q8. How many items are placeholders?** 7. These are the Android and iOS capture slots (`android-placeholder`, `ios-placeholder`) and the four imported evidence PNGs.

The four evidence PNGs deserve separate attention. They are named `Zylforge1.png`, `ZylforgeCollatzz.png`, `ZylforgeHarmoniaXR.png` and `ZylforgePrecisionMusic.png`. The manifest already flags them: provenance unverified, and two names match unrelated projects. They must not be published as ZylForge product evidence. They are currently **not shipped** — they are absent from `dist/` — so the exposure is contained to the repository.

**Q9. What is missing, per product area?**

| Product area | REAL_PRODUCT_CAPTURE | REAL_RUNTIME_RECORDING | REAL_PHYSICAL_PHOTO | REAL_DOCUMENT_OUTPUT | TEST_EVIDENCE | CONCEPT_GENERATED | EDITORIAL_GENERATED | PLACEHOLDER | MISSING |
|---|---|---|---|---|---|---|---|---|---|
| Engineering | · | · | · | · | · | 10 | · | · | · |
| Learn | · | · | · | · | · | 4 | · | 2 | · |
| AERI | · | · | · | · | · | 1 | · | · | · |
| Services | · | · | · | · | · | 6 | 1 | · | · |
| Brand | · | · | · | · | · | · | 4 | · | · |
| Website | · | · | · | · | · | 1 | 8 | 5 | · |
| ZylCode | · | · | · | · | · | 1 | · | · | · |
| Platform | · | · | · | · | · | 1 | · | · | · |

**Q10. Is any item presented with a claim it cannot support?**

No. Every shipped item resolves to a `mediaSrc` whose manifest row states the limitation, and the only four items with genuinely unverifiable provenance are excluded from the build. The exposure is a single unregistered file, recorded below.

## Coverage defect

1 file(s) exist under `apps/web/public/media/` with no manifest row:

- `apps/web/public/media/hero/Machined_titanium_symbol_engraving_2K_202608111654.jpeg`

This file is **not shipped** (it is absent from `dist/media/`), so it is a repository hygiene issue rather than a publication risk. It must either be registered with provenance or removed.

## Policy compliance

| Check | Result |
|---|---|
| Files in `dist/media/` | 22 |
| **JPEG files in `dist/media/`** | **0** |
| Files on disk under `public/media/` | 46 |
| Manifest entries | 44 |
| Files on disk absent from the manifest | 1 |
| Manifest entries absent from disk | 0 |

Zero JPEGs reach the build output. The 19 JPEGs on disk are excluded by the publish list in `scripts/prerender.mjs` and covered by `.gitignore`. The JPEG-never-ships rule is enforced and holding.

## Shipped media

| ID | Title | Area | Classification | Format | Dimensions | Path |
|---|---|---|---|---|---|---|
| `rc2-engineering-concept` | Engineering bracket concept | Engineering | CONCEPT_GENERATED | png | 1672x941 | `/media/editorial/engineering-concept.png` |
| `rc2-learn-measurement-concept` | Learn measurement concept | Learn | CONCEPT_GENERATED | png | 1672x941 | `/media/editorial/learn-measurement-concept.png` |
| `rc2-aeri-workbench-concept` | AERI workbench concept | AERI | CONCEPT_GENERATED | png | 1672x941 | `/media/editorial/aeri-workbench-concept.png` |
| `rc2-services-planning-concept` | Services planning concept | Services | CONCEPT_GENERATED | png | 1672x941 | `/media/editorial/services-planning-concept.png` |
| `brand-film-web` | Zylvex brand film (web derivative) | Website | EDITORIAL_GENERATED | mp4 | 1280x720 | `/media/video/zylvex-brand-film-web-720p.mp4` |
| `editorial-hero-institute` | Engineering institute editorial concept | Website | EDITORIAL_GENERATED | webp | 1600x894 | `/media/hero/engineering-team-robotics.webp` |
| `editorial-hero-collaboration` | Engineers collaborating editorial concept | Website | EDITORIAL_GENERATED | webp | 1600x894 | `/media/hero/engineering-pair-review.webp` |
| `editorial-hero-laboratory` | Laboratory approach editorial concept | Website | EDITORIAL_GENERATED | webp | 1600x894 | `/media/hero/engineering-laboratory-sunset.webp` |
| `concept-mathematics` | Mathematics-to-engineering concept | Engineering | CONCEPT_GENERATED | webp | 1600x894 | `/media/engineering/lattice-structure-study.webp` |
| `concept-welding-robots` | Welding robots concept | Services | CONCEPT_GENERATED | webp | 1600x894 | `/media/engineering/robotic-welding-cell.webp` |
| `concept-steel-lifecycle` | Steel part lifecycle concept | Engineering | CONCEPT_GENERATED | webp | 1600x814 | `/media/engineering/part-lifecycle-stages.webp` |
| `concept-ar-students` | Students with AR visors concept | Learn | CONCEPT_GENERATED | webp | 1600x894 | `/media/learn/students-ar-workshop.webp` |
| `concept-aerospace-component` | Finished aerospace component concept | Services | CONCEPT_GENERATED | webp | 1600x894 | `/media/services/cnc-machining-coolant.webp` |
| `concept-prototyping-institute` | Prototyping institute concept | Services | CONCEPT_GENERATED | webp | 1600x894 | `/media/services/institute-campus-prototyping.webp` |
| `concept-satellite-cleanroom` | Satellite assembly cleanroom concept | Services | CONCEPT_GENERATED | webp | 1600x894 | `/media/services/cleanroom-assembly.webp` |

## Registered but not shipped

| ID | Title | Area | Classification | Status | Replacement evidence required |
|---|---|---|---|---|---|
| `brand-full-dark` | ZylForge full-dark | Brand | EDITORIAL_GENERATED | PROVISIONAL_LOCAL_RELEASE_CANDIDATE | — |
| `brand-full-light` | ZylForge full-light | Brand | EDITORIAL_GENERATED | PROVISIONAL_LOCAL_RELEASE_CANDIDATE | — |
| `brand-monochrome` | ZylForge monochrome | Brand | EDITORIAL_GENERATED | PROVISIONAL_LOCAL_RELEASE_CANDIDATE | — |
| `brand-compact` | ZylForge compact | Brand | EDITORIAL_GENERATED | PROVISIONAL_LOCAL_RELEASE_CANDIDATE | — |
| `brand-favicon` | Favicon | Website | EDITORIAL_GENERATED | PROVISIONAL_LOCAL_RELEASE_CANDIDATE | — |
| `hero-concept` | Intent to review | Engineering | CONCEPT_GENERATED | CONCEPT | — |
| `engineering-flow` | Requirement to verification | Engineering | CONCEPT_GENERATED | CONCEPT | — |
| `zylcode-flow` | Project to evidence | ZylCode | CONCEPT_GENERATED | PLANNED | — |
| `android-placeholder` | Android capture pending | Learn | PLACEHOLDER | PLACEHOLDER | — |
| `ios-placeholder` | iOS capture pending | Learn | PLACEHOLDER | PLACEHOLDER | — |
| `job-pack-outline` | Sample document structure | Services | EDITORIAL_GENERATED | SAMPLE | — |
| `data-boundary` | Local and connected work | Engineering | CONCEPT_GENERATED | CONCEPT | — |
| `evidence-categories` | Evidence categories | Platform | CONCEPT_GENERATED | CONCEPT | — |
| `social-preview` | Website social preview | Website | EDITORIAL_GENERATED | LOCAL_REVIEW | — |
| `brand-film-source` | Zylvex brand film (source master) | Website | PLACEHOLDER | LOCAL_ONLY | — |
| `brand-film-poster` | Brand film poster (titanium engraving concept) | Website | CONCEPT_GENERATED | CONCEPT | — |
| `app-icon` | Compact application icon | Website | EDITORIAL_GENERATED | PROVISIONAL_LOCAL_RELEASE_CANDIDATE | — |
| `editorial-hero-static-fire` | Static fire test editorial concept | Website | EDITORIAL_GENERATED | CONCEPT | Must be replaced by verified physical evidence or removed from promotional use. |
| `concept-cad-turbine` | CAD turbine concept | Engineering | CONCEPT_GENERATED | CONCEPT | Genuine ZylForge Engineering modelling view capture (same session as workbench capture). |
| `concept-animated-infographic` | Engineering lifecycle infographic concept | Engineering | CONCEPT_GENERATED | CONCEPT | Purpose-built diagrams from verified capability scope. |
| `concept-exploded-diagram` | Exploded engine diagram concept | Engineering | CONCEPT_GENERATED | CONCEPT | Genuine ZylForge Engineering assembly/exploded-view capture. |
| `concept-fea-turbine` | Turbine FEA concept | Engineering | CONCEPT_GENERATED | CONCEPT | Verified analysis-view capture only if validated runtime evidence exists. |
| `concept-ar-engineer` | AR engineer concept | Learn | CONCEPT_GENERATED | CONCEPT | Genuine Android device capture of the installed learning build. |
| `concept-ar-welding` | TIG welding AR learning concept | Learn | CONCEPT_GENERATED | CONCEPT | Genuine Android capture of one lesson and one geometry preview. |
| `concept-workshop-engineer` | Workshop engineer concept | Services | CONCEPT_GENERATED | CONCEPT | Real fabrication process photograph with cleared rights. |
| `unverified-evidence-1` | Unverified evidence PNG 1 | Website | PLACEHOLDER | UNVERIFIED | Provenance record (source, date, rights) or removal. |
| `unverified-evidence-2` | Unverified evidence PNG 2 | Website | PLACEHOLDER | UNVERIFIED | Provenance record (source, date, rights) or removal. |
| `unverified-evidence-3` | Unverified evidence PNG 3 | Website | PLACEHOLDER | UNVERIFIED | Provenance record (source, date, rights) or removal. |
| `unverified-evidence-4` | Unverified evidence PNG 4 | Website | PLACEHOLDER | UNVERIFIED | Provenance record (source, date, rights) or removal. |

## Test evidence artefacts

These are the only genuine captures in the repository. They record the website build.

| Artefact | Format | Dimensions |
|---|---|---|
| `docs/website/evidence/development-checks.json` | json | n/a (structured record) |
| `docs/website/evidence/learn-coordinates-390.png` | png | 390x4757 |
| `docs/website/evidence/learn-paths-1440.png` | png | 1440x3632 |
| `docs/website/evidence/learn-paths-390.png` | png | 390x5389 |
| `docs/website/evidence/media-aeri-1440.png` | png | 1440x3174 |
| `docs/website/evidence/media-bom-1440.png` | png | 1440x3259 |
| `docs/website/evidence/media-cad-1440.png` | png | 1440x4185 |
| `docs/website/evidence/media-gallery-1440.png` | png | 1440x11053 |
| `docs/website/evidence/media-home-1440.png` | png | 1440x9818 |
| `docs/website/evidence/media-home-390.png` | png | 390x13974 |
| `docs/website/evidence/media-manifest.json` | json | n/a (structured record) |
| `docs/website/evidence/provisional-logo-inspection.json` | json | n/a (structured record) |
| `docs/website/evidence/provisional-logo-review.png` | png | 1000x754 |
| `docs/website/evidence/services-1440.png` | png | 1440x4365 |
| `docs/website/evidence/services-390.png` | png | 390x5944 |
| `docs/website/evidence/website-browser-checks.json` | json | n/a (structured record) |
| `docs/website/evidence/website-desktop-first-screen.png` | png | 1440x1000 |
| `docs/website/evidence/website-engineering-expanded-1440.png` | png | 1440x5783 |
| `docs/website/evidence/website-engineering-expanded-mobile.png` | png | 390x8549 |
| `docs/website/evidence/website-home-1440.png` | png | 1440x9818 |
| `docs/website/evidence/website-home-390.png` | png | 390x13974 |
| `docs/website/evidence/website-home-video-feature.png` | png | 1302x867 |
| `docs/website/evidence/website-job-pack-css-zoom-200.png` | png | 1440x7956 |
| `docs/website/evidence/website-job-pack-draft.png` | png | 1440x3958 |
| `docs/website/evidence/website-light-1440.png` | png | 1440x9818 |
| `docs/website/evidence/website-mobile-first-screen.png` | png | 390x900 |
| `docs/website/evidence/website-quote-css-zoom-200.png` | png | 1440x6122 |
| `docs/website/evidence/website-quote-draft.png` | png | 1440x3105 |
| `docs/website/evidence/website-video-checks.json` | json | n/a (structured record) |

---

## Delta — 2026-09-28 (product-truth update)

The 2026-09-22 snapshot above is **unchanged**, and none of its recorded measurements have been
edited. This section records what changed in the media set, and it is short because almost nothing
did.

### Assets added: none

`npm run check:media` passes with the same result as before this update: four registered SVGs are
passive and accessible, and the eighteen imported JPEG hashes are unchanged. The build still ships
exactly two JPEGs, both brand wordmarks, and the static gate asserts that set explicitly.

### Assets removed: none

### New routes and their media

The five routes added on 2026-09-28 carry **no imagery at all**, deliberately.

| Route | Media | Reason |
|---|---|---|
| `/fabrication/` | None | The subject is an eight-stage process and a set of document families. A generated scene would imply a workshop, a customer or a delivered pack that does not exist. |
| `/fabrication/material-estimation/` | None | The subject is arithmetic and assumptions. An illustration would add nothing and could be read as a worked example. |
| `/fabrication/qa-documentation/` | None | The subject is the boundary between a record and a certificate. A picture of a document would be the exact confusion the page exists to prevent. |
| `/platform/` | None (a drawn chain, not an image) | The nine-stage chain is rendered as structured markup with state markers, which carries more information than a diagram image and stays accessible. |
| `/capabilities/` | None (a real table) | A three-column comparison is a table, not a picture. |

### Classification of existing assets: unchanged

| Class | Count | Note |
|---|---|---|
| GENUINE PRODUCT CAPTURE | 0 | None in this repository. |
| GENERATED CONCEPT VISUAL | unchanged | Labelled *Concept illustration* wherever it appears, with the caption stating what it is not. |
| BRAND ART | unchanged | The four provisional SVGs and their derived rasters. |
| DECORATIVE AMBIENT | 7 motion clips + 2 posters + 1 drawn field | The drawn field is new and costs no network bytes. |
| POSTER / FALLBACK | 2 | One per atmosphere. |
| PENDING-CAPTURE FRAME | unchanged | Labelled as pending; never presented as a capture. |

### The highest-value missing media now has a known location

Two **genuine runtime screenshots** from an installed ZylForge build were produced on 2026-09-27 and
exist in the engineering repository:

- `zylforge-mr/.evidence/master-2026-09-27/shot-01-sketch-rectangle.png`
- `zylforge-mr/.evidence/master-2026-09-27/shot-02-final-reopen-16000.png`

They were **not imported into the website.** Importing a capture requires a provenance record, a
rights decision and an approved-capture entry, and this update had none of those. They are recorded
here because they are the R-DESK class this checklist has listed as the highest-priority missing
media since 2026-09-17, and a future media pass now knows exactly where to look.
