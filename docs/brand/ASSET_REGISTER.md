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
