# Production SEO readiness — 2026-09-28

**Status: PREPARED, NOT ACTIVATED. Indexing is disabled and must stay disabled until the owner
authorises publication.**

This is the §14 deliverable of the production web wave brief: *"keep `noindex, nofollow`; do not
deploy; prepare production-ready titles, descriptions, canonical policy, OpenGraph, structured data,
sitemap, robots strategy; validate without switching public indexing on."*

Nothing in this document has been switched on. It records what already exists, what was validated,
and the exact change that would be made on authorisation — so that publication is a decision, not a
scramble.

---

## 1. Current state, measured from the built output

Everything below was read out of `dist/` after a full build of 134 routes.

### 1.1 Per-route head

`prerender.mjs` emits one head block per route. Every route carries all of the following:

| Element | Value | Validation |
|---|---|---|
| `<title>` | `page.title + " \| ZylForge"`; the home page uses the brand line `ZylForge — Build software. Engineer the physical world.` | **unique across all 134 routes**, asserted by `verify-static.mjs` |
| `<meta name="description">` | `page.description` | **unique across all 134 routes**, asserted |
| `<link rel="canonical">` | `https://www.zylforge.com` + path | present on every route, asserted |
| `<meta name="robots">` | `noindex,nofollow` | present on every route, asserted |
| `og:type` | `website` | present |
| `og:title`, `og:description` | mirror title and description | present |
| `og:url` | canonical URL | present |
| `og:site_name` | `ZylForge` | present |
| `og:image` | `https://www.zylforge.com/media/social/og-image.png` | **file ships** — 50,764 bytes in `dist/media/social/` |
| `og:image:width` / `:height` | `1200` / `630` | present |
| `og:image:alt` | `Build software. Engineer the physical world.` | present |
| `twitter:card` | `summary_large_image` | present |
| `twitter:image` | the same social image | present |
| `apple-touch-icon` | `/media/brand/apple-touch-icon.png` | **file ships** — 24,831 bytes |
| favicon | `/media/brand/zylforge-favicon.png` | **file ships** — 22,054 bytes |

### 1.2 Structured data

Each route embeds one JSON-LD block. `verify-static.mjs` asserts it parses on every route.

```
WebPage
├── name, description, url
├── isPartOf → WebSite "ZylForge" → publisher Organization "Zylvex Technologies Limited"
├── about → Product          (only on /products/* routes; ZylCode | ZylForge Learn | ZylForge Engineering)
└── breadcrumb → BreadcrumbList   (every route except the home page)
```

The `Organization` is the **parent company**, Zylvex Technologies Limited — not the product. That is
correct: ZylForge is a product line, and the publisher is the legal entity.

### 1.3 Sitemap and robots

| Artefact | State |
|---|---|
| `dist/sitemap.xml` | **133 `<loc>` entries**, XML declaration present, 133 opening and 133 closing `<url>` tags |
| Routes omitted from the sitemap | `/404/` only — correct |
| `dist/robots.txt` | `User-agent: *` / `Disallow: /` |

The sitemap covers every route except the 404 page. That is deliberate and is the right exclusion.

---

## 2. The one inconsistency to resolve before publication

**The canonical host is `www.zylforge.com`. The brief and the domain are `zylforge.com`.**

Every canonical, every `og:url` and the sitemap all use `https://www.zylforge.com`. The brief refers
to `zylforge.com`. Only one of the two can be canonical, and the other must redirect to it
permanently (301). This is a hosting and DNS decision, not a code decision, and it must be made
**before** indexing is enabled — a site that is indexed on one host and later canonicalised to the
other loses the accumulated signals.

The code side is a one-line change either way: the host is written once in `prerender.mjs` (`const url
= "https://www.zylforge.com" + page.path`) and once in the sitemap generator. It is internally
consistent today, so this is a decision to confirm, not a defect to fix.

---

## 3. What would change on authorisation

Publication is **three edits and a hosting decision**. Nothing else in the SEO layer needs to change,
because it was built production-ready and only gated.

| # | Change | File | Why |
|---|---|---|---|
| 1 | `<meta name="robots" content="noindex,nofollow">` → `index,follow` (or remove the tag) | `apps/web/scripts/prerender.mjs` | The single switch that permits indexing. |
| 2 | `robots.txt`: `Disallow: /` → `Allow: /` plus `Sitemap: https://<canonical-host>/sitemap.xml` | `apps/web/scripts/prerender.mjs` | Tell crawlers the sitemap exists. |
| 3 | Confirm the canonical host (§2) and apply it to both the canonical and the sitemap | `apps/web/scripts/prerender.mjs` | One host must win. |
| 4 | *(Hosting)* 301-redirect the losing host to the canonical one | hosting/DNS | Not a repo change. |

Optional, and explicitly **not** done because neither is required for correct indexing:

- `<lastmod>` in the sitemap. Without a real per-route modification date it would be a fabricated
  signal, which this project does not publish.
- `og:locale`, `hreflang`. The site is single-language; adding them would assert a translation that
  does not exist.

**A validation note.** The three edits above cannot be verified from this repository alone. Their
effect is only observable after deployment, against the live host, with a crawler. This document
therefore does not claim the switch works — it claims the layer is prepared and states the exact
diff.

---

## 4. What was validated, and how

| Claim | How it was checked | Result |
|---|---|---|
| Titles are unique | `verify-static.mjs`, all 134 routes | pass |
| Descriptions are unique | `verify-static.mjs`, all 134 routes | pass |
| Canonical on every route | `verify-static.mjs` | pass |
| `noindex,nofollow` on every route | `verify-static.mjs` | pass |
| JSON-LD parses on every route | `verify-static.mjs` (`JSON.parse`) | pass |
| Every internal link and asset reference resolves | `verify-static.mjs`, `href`/`src` against the output tree | pass |
| The social image and icons actually ship | `check-media.mjs` (55 published assets exist, are referenced, are not ignored) plus a direct `dist` listing | pass |
| Sitemap is well-formed and complete | direct parse of `dist/sitemap.xml`: 133 `<loc>`, balanced tags, XML declaration | pass |
| No fabricated metric in the head | `verify-static.mjs` bans `543 kernel tests`, `4.2%`, `Beta RC1`, `Ready-to-Manufacture`, `zero cloud IP leakage` | pass |

**What was not validated, and is not claimed:** that any search engine will index the site correctly,
that rich results will render, that the OpenGraph card previews as intended, or that the canonical
host is reachable. All four require a deployment and a live crawl, and the site is not deployed.

---

## 5. Deliberate omissions

- **No `keywords` meta tag.** Search engines have ignored it for over a decade; publishing one would
  be noise that looks like SEO work.
- **No `aggregateRating`, `review` or `offers` in the Product schema.** The site publishes no price,
  no rating and no customer, so there is nothing truthful to put there. Marking up an offer that
  cannot be made would be the fabricated-claim failure this project exists to prevent.
- **No `sitelinks searchbox`.** `/search/` is a client-side surface over a route index, not a search
  endpoint a crawler can query.
- **No breadcrumb on the home page.** A breadcrumb list of one item is noise; the schema omits it.

---

## 6. What this document does not establish

- **That the site may be published.** It may not. Indexing is disabled in two independent places
  (`<meta name="robots">` and `robots.txt`) and both are still set to block.
- **That the SEO layer is complete for a launch.** It is complete for *indexing*; a launch also needs
  the canonical-host decision in §2 and a deployment target.
- **That any capability is available.** Nothing here asserts that ZylForge is released, and the
  structured data deliberately carries no offer, price or rating.
