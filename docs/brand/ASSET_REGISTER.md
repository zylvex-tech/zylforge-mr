# Brand Asset Register

Subordinate to [BRAND.md](BRAND.md). Repository presence does not establish production approval. No artwork or binaries are changed by this register.

## Owner-approved logo v1

The owner approved the R1 logo in the subsequent conversation and requested final exports. [Approved logo v1](logo/approved-v1/README.md) records that design approval and contains the preserved vector geometry, color and single-color variants. Use this package for new logo artwork instead of reconstructing lettering from concept boards. Earlier proposal files and runtime assets remain unchanged. Physical color matching and manufacturing proofs remain subject to sampling; design approval establishes neither trademark registration nor runtime token validation.

| Existing asset | Observed role | Approval/provenance status |
|---|---|---|
| [Brand mark](logo/zylforge-mark.svg) | Brand-directory SVG | Existing; production-master status NOT YET VERIFIED |
| [Desktop mark](../../apps/desktop/src/assets/zylforge-mark.svg) | Runtime SVG | Existing; differs in file hash from brand-directory mark |
| [Full logo](../../apps/desktop/src/assets/zylforge-logo-full.svg) | Desktop mark/wordmark | Existing; geometry/lettering not approved by Concept Study 01 |
| [Watermark](../../apps/desktop/src/assets/zylforge-watermark.svg) | Desktop watermark | Existing; production suitability NOT YET VERIFIED |
| [Web favicon](../../apps/web/public/favicon.svg) | Website icon | Existing implementation; unchanged |
| [Windows icon](../../apps/desktop/src-tauri/icons/icon.ico) | Application icon | Existing implementation; unchanged |
| [Android logo](../../app/src/main/res/drawable-xxhdpi/zylforge_logo.jpg) | Android raster | Existing implementation; unchanged |
| [Android light logo](../../app/src/main/res/drawable-xxhdpi/zylforge_logo_light.jpg) | Android raster | Existing implementation; unchanged |
| [Desktop icon directory](../../apps/desktop/src/assets/icons) | Engineering/navigation icons | Existing; full production review not performed |

The two mark hashes differed at audit; this alone does not establish the visual differences or which should become master. Do not replace either automatically.

## Unregistered references

- Concept Study 01: **SOURCE ASSET LOCATION: NOT YET REGISTERED**. See [classification and limits](concepts/CONCEPT_STUDY_01.md).
- Zylvex blue/orange production master: not located in the inspected repository inventory; exact colors remain unselected.
- Fonts: no license, embedding, or production binary review performed.

## Future registration requirements

For each proposed production asset, record actual path, source/creator, rights or license basis, file version/hash, product/parent ownership, intended application, approval evidence/reviewer, and production/export checks. Existing asset references and concept approval are not substitutes for these records. Do not invent paths for missing assets.

## Provisional local release-candidate exception — 2026-09-17

Development documentation notice only. Approval owner: **Haroon Ahmed Amin**. Status: **PROVISIONAL_LOCAL_RELEASE_CANDIDATE** for each file below. Production approval: **NOT GRANTED**. Trademark clearance: **NOT VERIFIED**. BRAND.md remains canonical. No approval text is embedded in the artwork.

Scope: branch `feat/zylforge-web-v1`, worktree `C:\Projects\zylforge-web-build`; local development, local production builds, screenshots/internal review, and draft PR review only. No production deployment, public publishing, main merge, DNS, hosting or cPanel changes. Production asset approval remains a release blocker.

Provenance: existing SVG source files introduced in the owner-accepted interim website work; scoped permission explicitly granted by Haroon Ahmed Amin in this task on 2026-09-17. Original artwork authorship, rights chain and trademark clearance are not independently verified. Source bytes must remain unchanged. Existing gradients and live text are intrinsic to the supplied files, not effects added by this exception.

| Exact repository path / filename | Intended use | SHA-256 | Status | Approval date / owner | Production / trademark |
|---|---|---|---|---|---|
| `apps/web/public/media/brand/zylforge-logo-full-dark.svg` | Full identity on dark surfaces; preserve original fonts and aspect ratio | `331a31e9c4ef6bd69cde67633379bfb2cb1235ee14c5c45b11412e14a8db435f` | PROVISIONAL_LOCAL_RELEASE_CANDIDATE | 2026-09-17 / Haroon Ahmed Amin | NOT GRANTED / NOT VERIFIED |
| `apps/web/public/media/brand/zylforge-logo-full-light.svg` | Full identity on light surfaces; preserve original fonts and aspect ratio | `590fb33c52a28f1799c994944996b33e0a616d63a5ec94f54788b10937082a57` | PROVISIONAL_LOCAL_RELEASE_CANDIDATE | 2026-09-17 / Haroon Ahmed Amin | NOT GRANTED / NOT VERIFIED |
| `apps/web/public/media/brand/zylforge-logo-monochrome.svg` | Monochrome internal review on dark ground with native white currentColor context only; black-on-light mark is not suitable | `038343508050dbdd496bcb75506dba690888d7f120d6bc6e4ebf6e5c756ab023` | PROVISIONAL_LOCAL_RELEASE_CANDIDATE | 2026-09-17 / Haroon Ahmed Amin | NOT GRANTED / NOT VERIFIED |
| `apps/web/public/media/brand/zylforge-mark-compact.svg` | Compact header/favicon identity at square aspect ratio; no color filter or reconstruction | `e6e839e6164926aa9cedd094c4d857d9e970e1527f30259cf6ddfb448b2fc533` | PROVISIONAL_LOCAL_RELEASE_CANDIDATE | 2026-09-17 / Haroon Ahmed Amin | NOT GRANTED / NOT VERIFIED |

Inspection: no script, event handlers, external resource URLs, raster payload, foreignObject, DTD/entity or metadata elements found. The SVG namespace URL is an identifier, not an external request. Local fragment gradients are present in three sources. Full viewBoxes are 0 0 380 64; compact is 0 0 64 64. All have role img and accessible names; consuming image elements still require alt text. Full wordmarks contain live text requiring Inter 900 and JetBrains Mono 600, not outlined artwork. No substitute-font reconstruction is authorized.

Browser render check: headless Microsoft Edge, original fonts loaded, all text within viewBox. Dark/light/compact render visually; monochrome renders on dark using its native currentColor but has an intrinsic black-on-black mark on a light background. Do not use that unsupported presentation. No SVG bytes changed. Evidence: [inspection and JPEG hash baseline](../website/evidence/provisional-logo-inspection.json), [internal render](../website/evidence/provisional-logo-review.png). Eighteen imported JPEGs are tracked by hash for preservation, not approved for product evidence.

Usage: serve unchanged SVGs, preserve aspect ratio and source colors, no added glow/outline/gradient/filter, no visible approval watermark. Use a plain accessible text identity when a selected asset cannot render. An ordinary fallback is not a substitute-font recreation of the wordmark. Production-approved exports and removal of font dependency remain future artwork work, requiring separate approval.

### Local derived raster media — 2026-09-18

`apps/web/public/media/brand/apple-touch-icon.png` is a 180 × 180 raster rendering of the unchanged provisional compact SVG. `apps/web/public/media/social/og-image.png` is a new typographic positioning image; it does not recreate the wordmark or represent a product capture. Both are private local-review output, with no production publication approval. The four registered source SVGs above remain the only SVG masters used. Reproduction script: `apps/web/scripts/generate-review-media.cjs`; provenance ledger: `apps/web/src/content/media-manifest.ts`.
