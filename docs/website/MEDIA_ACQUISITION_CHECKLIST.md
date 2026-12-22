# Media Acquisition Checklist — ZylForge Website RC2

Owner: Media owner — assignment pending. Review date: 2026-09-18. Statuses follow the Public Claim Matrix vocabulary; nothing becomes evidence by appearing on this checklist. "Genuine" means captured from a running build on a stated platform with version, date and limitations recorded — not generated, not staged UI, not a mock-up.

## Priorities

P1 = blocks the flagship presentation. P2 = needed before product-focused publication. P3 = desirable.

## Genuine product captures (all P1 — currently missing)

- [ ] Desktop Engineering: main workbench, installed build, Windows, stated version — homepage hero, Engineering page.
- [ ] Desktop Engineering: modelling/assembly view, same session — Engineering page, gallery.
- [ ] Desktop Engineering: BOM/cut-list or report output, same session — Engineering + Services support.
- [ ] Desktop Engineering: release/about dialog proving the version — evidence trail.
- [ ] ZylCode runtime capture (only if a verified product runtime exists; none established) — ZylCode page. If no runtime exists, this stays unfilled and the page uses workflow diagrams only.
- [ ] Android: installed app on a physical device, stated device + build — Learn Android page, gallery.
- [ ] Android: one lesson and one geometry preview, same session — Learn page.
- [ ] iOS: signed simulator/device capture (release evidence still pending) — Learn iOS page; may remain a placeholder.
- [ ] Job pack sample: one approved sample document (client data redacted) — Services page.

## Physical / editorial photography (P2)

- [ ] Real workshop or fabrication process photograph with rights cleared for use — Services. The imported workshop/concept JPEGs are NOT a substitute and stay CONCEPT_ILLUSTRATION.
- [ ] Port Harcourt location photograph with rights cleared — Contact/company pages.
- [ ] Team or founder editorial photograph (optional, P3).

## Generated video (P2 — governed by MEDIA_PRODUCTION_BRIEF.md)

- [x] Brand film delivered 2026-09-18: owner-supplied Zylvex brand film master staged untracked at `apps/web/public/media/video/source/`; sound-free 720p web derivative + poster shipped from the homepage video feature (manifest `brand-film-web`, `brand-film-poster`). Editorial label applied; not product evidence. Genuine product films below remain open.
- [ ] Homepage hero film (8–12 s, sound-free, poster frame, captions).
- [ ] Engineering product film; ZylCode product film; Learn mobile film; Services film; location film (P3).
- [ ] Animated logo ident using the exact provisional SVG (no generated wordmark).
- Rules: label every generated asset Concept or Editorial; no readable fake interfaces, fake results, fake clients or fake physical products; desktop + mobile crops; poster frames; transcripts.

## Social / technical artwork (P2)

- [ ] Open Graph artwork per key route group (homepage, products, services) from approved templates — og-image.png is currently a LOCAL_REVIEW asset.
- [ ] Favicon set consistency check; Windows/Android/iOS icon derivations remain pending production logo approval (P3, blocked).

## Provenance gate (applies to every item)

Each acquisition must record: title, product, media type (REAL_PRODUCT_CAPTURE / RUNTIME_RECORDING / PHYSICAL_PHOTOGRAPH / GENERATED_ARTIFACT / CONCEPT_ILLUSTRATION / EDITORIAL_MEDIA / PROTOTYPE / TEST_EVIDENCE), status, source path, version/commit, capture date, platform, claim supported, known limitation, alt text, approval owner. Entries land in `apps/web/src/content/media-manifest.ts` with the honest classification before any page references them. Media without a manifest entry must not ship in `dist/`.

### Runtime capture intake — mandatory fields

The following fields are mandatory for every proposed real-product screenshot
or recording. A supplied image is held internally until every field is present
and the file passes individual review.

| Group | Required record |
|---|---|
| Build identity | Product name; displayed version; installer/package filename; source revision or commit when available; package hash; signing state. |
| Platform | OS edition and version/build; architecture; device or machine model; relevant graphics/runtime details where they affect the shown journey. |
| Capture facts | Local capture date/time with timezone; original filename; SHA-256; original pixel dimensions; operator; source folder/device; whether the file is original or an export. |
| Journey | Named start state; ordered steps; test model/project and its non-confidential origin; expected visible result; actual visible result; completion/failure state; related issue IDs. |
| Evidence boundary | The exact claim the capture may support; explicit non-claims; known defects in frame or present in the session; whether it is unsigned, development-only, or non-public. |
| Rights and review | Consent/redaction record; approval owner; reviewer; review date; target route if approved; natural caption and alt text written only after review. |

### Recapture rules

- Capture a full, uncropped application window at least once per journey, with
  build identity available in the same capture package.
- Retain the original files and hashes. Web derivatives may be made only after
  the original has been reviewed.
- Do not crop out relevant failures, errors, warnings, or application chrome in
  a way that changes the meaning of the journey.
- A clean runtime capture is not a general feature or release approval. Review
  every image independently and caption only what the image visibly shows.
- Screens containing stuck controls, contradictory state, misleading empty
  verification, or visible service errors stay out of public media until fixed
  and cleanly recaptured.

## Imported JPEG position (2026-09-18)

The 18 untracked JPEGs in `apps/web/public/media/{hero,engineering,learn,services,evidence}` remain untracked by policy, hash-locked by `check-media.mjs`, and classified CONCEPT_ILLUSTRATION/EDITORIAL_MEDIA with MISSING_EVIDENCE fields in the manifest. They may illustrate pages only with captions that identify them as conceptual/editorial; none may be captioned as a product capture, workshop record, physical result or customer work. Each entry names the genuine capture that must eventually replace it.
