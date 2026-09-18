# Media Production Brief — ZylForge Website RC2

Owner: Media owner — assignment pending. Version: 2026-09-18. This brief governs externally generated media so it can be published without fabricating evidence. Generated media is decoration and narrative, never proof of capability.

## 1. Global rules

- Identity: never generate the ZylForge wordmark or Z mark inside footage or stills; overlay the exact provisional SVG (`zylforge-logo-full-dark.svg` / `zylforge-logo-full-light.svg` / `zylforge-mark-compact.svg`) during editing. The mark may only appear in its approved variants — no redraw, stretch, outline, glow or recolour.
- Interfaces: do not generate readable fake interfaces, fake CAD readouts, fake solver results, fake code, fake clients or fake physical products. Abstract, blurred or diagrammatic visuals only.
- Labelling: every generated asset is labelled Concept or Editorial on-screen or in its caption, and carries type GENERATED_ARTIFACT or CONCEPT_ILLUSTRATION in the manifest.
- Formats: deliver desktop 16:9 plus mobile 9:16 or 4:5 crops, poster frames (WebP/JPEG), and captions or transcripts for anything with narrative meaning.
- Motion: respect `prefers-reduced-motion`; no autoplay with sound anywhere; hero video is muted, poster-first, lazy-loaded on constrained connections.
- Delivery: staged locally for review first; nothing is published while `noindex` and the claim-matrix publication gate are active.

## 2. Pieces

| # | Piece | Duration/size | Treatment | Poster | Captions |
|---|---|---|---|---|---|
| 1 | Homepage hero film | 8–12 s loop | Abstract engineering-material visuals (metal, light, precision motion); no interfaces | Yes, muted, poster-first | Not needed (ambient) |
| 2 | Engineering product film | 20–40 s | Workflow storytelling with diagram overlays; no fake UI | Yes | Transcript |
| 3 | ZylCode product film | 20–40 s | Abstract repo/flow visuals; workflow diagrams, no fake terminal output | Yes | Transcript |
| 4 | Learn mobile film | 15–30 s | Device silhouettes and educational-geometry motifs; no fabricated app screens | Yes | Transcript |
| 5 | Services film | 20–30 s | Document/workshop narrative; explicitly not a record of delivered work | Yes | Transcript |
| 6 | Location film | 20–30 s | Nigeria-to-global framing; editorial, no client premises | Yes | Transcript |
| 7 | Logo ident | 2–3 s | Mark builds in from geometry; exact SVG overlay; dark + light variants | n/a | n/a |
| 8–10 | Genuine desktop / Android / iOS screenshots | stills | NOT generatable — see MEDIA_ACQUISITION_CHECKLIST.md; slots remain honest placeholders until real captures exist | n/a | alt text required |
| 11 | Real fabrication photographs | stills | NOT generatable; must be real photography with cleared rights | n/a | alt + provenance |
| 12 | Sample job-pack documents | PDF/HTML | Produced as SAMPLE artifacts with explicit "no validated quantities" marking | n/a | n/a |
| 13 | Open Graph artwork | 1200×630 | Template-based lockups from approved identity; no claims, no fake UI | n/a | n/a |

## 3. Acceptance checks

Before any generated asset is accepted: manifest entry present with honest type and MISSING_EVIDENCE note; poster + reduced-motion + mobile crop verified in the local build; caption naming it Concept/Editorial; no prohibited content (wordmark generation, fake UI, fake results, fake clients); file lives outside `dist/` until the manifest gate passes.

## 4. Explicit non-goals

No stock "engineer at screen pretending to be our product" shots captioned as product use; no invented customer logos, testimonials or benchmarks; no certification stamps or ISO/ASME marks; no geographic coordinate fabrication for the location film; no audio requiring listening to understand.
