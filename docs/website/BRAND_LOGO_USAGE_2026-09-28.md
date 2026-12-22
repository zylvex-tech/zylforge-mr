# Brand and logo usage — 2026-09-28

**Scope:** `zylforge.com` (website repository `C:\Projects\zylforge-web-build`, branch
`feat/zylforge-web-v1`).
**Authority:** `docs/brand/BRAND.md` governs identity. `docs/brand/ASSET_REGISTER.md` governs asset
provenance. This document records the website's usage decisions.
**Publication state:** private review. Nothing deployed, no DNS or hosting change.

---

## 1. Status of the flagship-mark blocker

The earlier revision of this document recorded the flagship mark as **BLOCKED**: the 2026-09-28 brief
instructed the site to use the approved mark "if the actual approved source asset exists … Do not
recreate it from memory", and no approved source could be found in either repository. No mark was
drawn, and the provisional SVGs stayed in place.

**The owner has since supplied the source artwork.** On 2026-09-28 the following files were provided
from `C:\Users\MBARIESERVICESLTD\OneDrive\Documents\Zylvex-Company-Docs`:

| Supplied file | Dimensions | Content |
|---|---|---|
| `zylforge-logo.jpeg` | 1055 × 1491 | Vertical lockup: ZF chevron above the `ZylForge` wordmark, on a dark blueprint ground |
| `zylcode-logo.jpeg` | 1254 × 1254 | Vertical lockup: circuit-etched C monogram above the `ZylCode` wordmark, on a white ground |
| `zylvex-logo.jpeg` | 1230 × 1278 | Vertical lockup: circular Z monogram above the `Zylvex` wordmark, on a white ground |
| `zylvex-banner.png` | 2148 × 732 | A `zylvex.tech` header mock-up. **Reference only — not shipped.** It documents the intended horizontal lockup and the tagline "Engineering a brighter tomorrow", but it is a mock-up of a different site and is not a logo asset. |

The brief's rule was to use the approved asset and not recreate it. **Nothing in this work redraws,
retypes or reinterprets a mark.** Every web asset is a crop, a background key and a resize of the
supplied pixels, performed by `apps/web/scripts/derive-brand-logos.py`.

**The blocker is therefore cleared for the identity surfaces, and replaced by narrower, still-open
items** — recorded in §7. It is not cleared for production release.

---

## 2. The measured finding that determines placement

This is the fact that shapes every decision below, and it was measured rather than assumed.

Keying a ground out of artwork works when the subject is saturated and well separated from that
ground. It fails when the subject is a **metallic mid-tone** sitting close in value to its own
ground — which is exactly what all three wordmarks are.

| Asset | Ground | Keyed result | Verdict |
|---|---|---|---|
| Zylvex mark | white | Clean, no halo | Keyed and shipped |
| ZylCode mark | white | Clean, no halo | Keyed and shipped |
| ZylForge wordmark | dark blueprint | Dark residue; invisible on dark, plainly visible on white | Shipped keyed, **dark surfaces only** |
| Zylvex / ZylCode wordmarks | white | Light residue; invisible on white, plainly visible on dark | **Not shipped standalone** |
| ZylForge mark | dark blueprint | Drags a dark box; the chevron's own faces match the ground | **Not shipped keyed** |

The rule that follows is simple and is the reason the site does not look inconsistent:

> **Each asset is presented on a ground matching its own artwork.**
> ZylForge is drawn on dark, so it is shown on dark. Zylvex and ZylCode are drawn on white, so they
> are shown on white.

Where a light surface must carry the ZylForge identity — the single light theme — the artwork is
shown **on its own ground**, rounded into a plate, rather than keyed. That is a deliberate choice, not
a fallback: it keeps the artwork intact instead of degrading it.

---

## 3. Derived assets and where each one ships

All nine files are produced by `apps/web/scripts/derive-brand-logos.py` from the supplied sources.
Total payload: **615.8 KB**.

| Asset | Size | Ground | Served on |
|---|---|---|---|
| `zylforge-wordmark.webp` | 900 × 150 | transparent (keyed) | Header and footer identity, on the seven dark themes |
| `zylforge-wordmark-plate.webp` | 900 × 150 | artwork's dark ground, rounded | Header and footer identity, on the light theme (`precision`) |
| `zylforge-lockup.webp` | 560 × 466 | transparent (keyed) | `/products/zylforge-engineering/` |
| `zylforge-favicon.png` | 128 × 128 | artwork's dark ground, rounded | Browser tab |
| `apple-touch-icon.png` | 180 × 180 | artwork's dark ground, full bleed | Home-screen icon |
| `zylcode-lockup.webp` | 560 × 506 | transparent (keyed) | `/products/zylcode/`, on a white panel |
| `zylcode-mark.png` | 256 × 256 | transparent (keyed) | `/products/zylcode/{workflow,repository-intelligence,agents}/` |
| `zylvex-lockup.webp` | 560 × 535 | transparent (keyed) | `/company/zylvex-technologies/`, on a white panel |
| `zylvex-mark.png` | 256 × 256 | transparent (keyed) | Footer parent-company block, site-wide |

**Theme handling.** The ZylForge wordmark ships in two grounds and the site swaps them on the single
light theme using the existing `[data-theme="precision"]` pattern. Both images are marked so the
identity link carries the accessible name exactly once: the dark-ground image is `alt="ZylForge"` and
the plate is decorative (`alt=""`, `aria-hidden`).

**Failure handling.** The header keeps its pre-hydration failure detection — a prerendered `<img>`
that fails before hydration never delivers `onError`, so the fallback is checked on mount rather than
assumed. The footer hides the artwork on error; its tagline carries the identity regardless.

**Panel grounds follow the artwork, not the theme.** The identity panels on the product and company
pages set their background from the asset's own ground — `#ffffff` for the white-ground Zylvex and
ZylCode lockups, `#05090f` for the dark-ground ZylForge lockup — on every theme.

That rule was not obvious until it failed. The first implementation let the panel inherit the theme,
and a screenshot of `/products/zylforge-engineering/` on the light theme showed the ZylForge lockup's
keying residue as a grey haze, because dark-ground artwork had been placed on a light panel. The
original verification pass missed it for a specific reason worth recording: **the screenshot run had
defaulted to the light theme without asserting which theme was actually applied**, so it looked like a
dark-theme capture. The script now sets `colorScheme` explicitly, asserts
`documentElement.dataset.theme` matches the requested theme, and captures every surface on **both**
themes. A capture whose theme is unverified is not evidence.

**No filter, glow, gradient, outline or watermark is applied to any mark.** The only transformation is
`border-radius`, used on the two ZylForge plates so that the artwork's own rectangular ground reads as
a deliberate plate rather than a stray box.

---

## 4. Superseded assets

| Removed | Why |
|---|---|
| `zylforge-official-wordmark.jpg` | Superseded by `zylforge-logo.jpeg`. It was a different mark (a flat metallic Z with a blueprint circle), not an earlier export of the supplied artwork. |
| `zylcode-official-wordmark.jpg` | Superseded by `zylcode-logo.jpeg`. Also a different mark. |
| `zylvex-official-logo.png` | Superseded by `zylvex-logo.jpeg` — and it carried a visible **third-party generator watermark** ("Genspark") in its lower-right corner. That is a defect on a brand asset and it is why the replacement matters beyond fidelity. |

The four provisional SVGs (`zylforge-logo-full-{dark,light}.svg`, `-monochrome.svg`,
`-mark-compact.svg`) remain in `public/media/brand/` and are still validated for passivity and
accessibility by `check-media.mjs`, but **nothing renders them and they are no longer copied into the
build**. The favicon previously pointed at `zylforge-mark-compact.svg`; it now points at
`zylforge-favicon.png`.

A consequence worth stating: the build previously shipped **exactly two JPEGs**, both brand wordmarks,
and `verify-static.mjs` asserted that exact list. No JPEG reaches the build now, so the assertion was
tightened from an exception list to `assert.deepEqual(shippedJpegs, [])`. That is a stronger check
than the one it replaces.

---

## 5. ZylForge and Zylvex

The relationship is stated on the site consistently and without overclaim:

| Surface | Wording |
|---|---|
| Homepage eyebrow | `ZylForge · A Zylvex Technologies product` |
| Footer identity paragraph | `ZylForge — Engineering OS by Zylvex Technologies.` |
| Footer parent-company block | Zylvex mark + `Zylvex Technologies Limited` / `Parent company` |
| Footer legal line | `ZylForge is a product of Zylvex Technologies Limited.` |
| `/company/zylvex-technologies/` | The parent-company page, carrying the Zylvex lockup and linked from the footer as "Parent company — zylvex.tech" |

`zylvex.tech` is linked as the corporate parent from the footer and from the company pages. The
website does **not** duplicate the corporate site: `zylvex.tech` is the company and the ecosystem,
`zylforge.com` is the flagship engineering product and the fabrication service.

**No trademark registration is claimed** on any page, in any metadata and in any structured data.

---

## 6. Product identity inside the site

| Product | Treatment |
|---|---|
| ZylForge | The primary identity: header, footer, favicon, home-screen icon and the Engineering product page. |
| ZylCode | Carries its own lockup on `/products/zylcode/` and its compact mark on the three ZylCode directions, so the cluster reads as one product. The static gate asserts the ZylCode treatment carries no internal vocabulary. |
| ZylForge Learn | No separate mark. Presented as a direction within ZylForge, with the Android and iOS previews carrying pending-capture frames rather than a mark. |
| AERI | No mark of its own. Presented as a Zylvex initiative connected to ZylForge through learning. Generated concept artwork referencing Zylvex garment marks is labelled as a concept illustration on the homepage and in the media register. |
| Zylvex Technologies | The parent-company mark in the footer, on `/company/zylvex-technologies/`. |

---

## 7. What this document does not establish

It does **not** approve any asset for production, and clearing the flagship-mark blocker did not
change that. Specifically it does not establish:

- **Rights or trademark clearance.** The artwork is owner-supplied. Whether it is the registered
  master, and whether it is cleared for public use, is not established here. The 2026-09-24 entries
  in `src/content/media-manifest.ts` carried the same open item and the new entries carry it forward.
- **An editable canonical source.** All nine shipped files are raster derivatives. There is no vector
  master in the repository, so the marks cannot be rescaled without quality loss or recoloured for a
  new surface without re-deriving from the JPEG.
- **A carried-forward approval.** The superseded home-screen icon was approved by a named individual.
  That approval named a **different file**, so it is **not** transferred to the new icon; the manifest
  entry records the new asset's approval as pending rather than inheriting a signature.
- **That the supplied artwork is the final wordmark.** `zylvex-banner.png` shows a horizontal Zylvex
  lockup and a tagline that no supplied logo file contains, which suggests further brand assets exist
  outside the set provided. The site ships only what was supplied.
