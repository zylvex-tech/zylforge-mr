# ZylForge Website — RC2 Implementation Plan

Status: LOCAL RELEASE CANDIDATE on `feat/zylforge-web-v1` in `C:\Projects\zylforge-web-build`. Noindex is active in the build pipeline (`<meta name="robots" content="noindex,nofollow">`); nothing here is approved for public publication. This plan governs RC2 work under the staged acceptance rules; it does not upgrade any product claim.

## 1. Verified baseline (2026-09-18)

Commands run from `apps/web` on a clean dependency install:

| Gate | Command | Result |
|---|---|---|
| Clean install | `npm ci` | PASS (after stopping a stale `vite preview` on port 4174 that locked `rollup.win32-x64-msvc.node`; no files deleted) |
| Production build | `npm run build` | PASS — media hashes checked, `tsc -b`, client + SSR bundles, 24 routes prerendered |
| Static documents | `npm run test:static` | PASS (3 tests) |
| Enquiry adapter unit tests | `npm run test:unit` | PASS (4 tests) |
| Documentation links | `npm run check:docs` | PASS — 6 docs, 49 local links, 4 asset records, 28 claim rows |
| Formatting | `npm run format:check` | PASS |
| Browser suite | `node scripts/verify-browser.cjs` | PASS — all routes × viewports, 8 themes + contrast, keyboard nav, no-JS, reduced motion, 200% zoom, zero console errors/POSTs (needs the local preview server on 127.0.0.1:4174) |
| Video feature suite | `node scripts/verify-video.cjs` | PASS — poster/modal/focus/scroll-lock/overflow/reduced-motion/no-JS fallback; headless playback recorded as "Not yet verified." |

Untracked imported media (18 JPEGs, `apps/web/public/media/{hero,engineering,learn,services,evidence}`) is preserved byte-for-byte; `check-media.mjs` hashes pass. They are build-external by design.

## 2. Architecture reconciliation

Preserved without migration: React 18 + Vite 5 static/hydration architecture, prerender to `dist/` per route, SSR entry, eight-theme registry + tokens, `<details>`-based navigation fallback, local-draft enquiry model, Public Claim Matrix as publication gate. No new runtime dependency is planned; interaction upgrades are progressive enhancements over server-rendered HTML so no-JS visitors keep full content and native controls.

### Route architecture

Existing 24 routes are preserved. RC2 adds or expands:

| Route | Current | RC2 target |
|---|---|---|
| `/gallery/` | absent | New first-class gallery with filters, lightbox, provenance |
| `/faq/` | absent | New FAQ hub with search + category filters |
| `/products/platform/` | absent | New Platform & MCP page (PLANNED wording only) |
| `/` | 11 sections | 17-section flagship homepage per §10 |
| Product pages | short audit-toned | Expanded per §11 with verified-feature framing |
| `/contact/` | form only | Add address block, privacy-conscious static map preview, verified-channel section |
| Mega-menu | hidden `Explore+` | Visible primary nav + accessible Products mega-menu |

Canonical-route rule: if a required route already exists under a different path, redirect rather than duplicate; no legacy route is dropped.

### Claim-compliance rules for new copy

- Status vocabulary stays within the matrix: Engineering UNVERIFIED (in development), ZylCode PLANNED, Android Learn PREVIEW, iOS PLANNED, Services UNVERIFIED (scope review required).
- New pages may restate existing matrix wording; new positive assertions require a matrix row first. `/products/platform/` needs a CLM row (MCP/integration is currently only implied inside CLM-002/005/006 scope) before publication wording is written.
- Restrictive claims ("48-hour" name is not an SLA; no prices; no downloads; educational geometry is not kernel-validated) carry over verbatim in meaning.
- The four SVG logos remain PROVISIONAL_LOCAL_RELEASE_CANDIDATE; imported JPEGs are CONCEPT_ILLUSTRATION and must never be captioned as product captures.

## 3. Media position

- 18 imported JPEGs: classified CONCEPT_ILLUSTRATION / EDITORIAL_MEDIA with a MISSING_EVIDENCE field naming the genuine capture that must replace each. Integrated as clearly-labelled editorial art; no fabricated UI, results, clients or certifications are depicted by their captions.
- Genuine desktop, Android, iOS captures: still missing; runtime placeholders state exactly what must be captured (existing RC1 pattern, extended to the gallery).
- Generated video: none exists; production brief governs future generation, poster frames and captions. RC2 ships accessible video slots, not fake footage.

## 4. Phases

- **Phase B — navigation & shared components:** visible primary nav (Products, Solutions, Services, Learn, Developers, Gallery, Company), Products mega-menu (Engineering, ZylCode, Learn, Platform & MCP, Releases, Roadmap) with keyboard/focus/ARIA/Escape/click-outside behaviour, permanent Request a Job Pack + Get ZylForge actions, expanded footer (Gallery, FAQ, address, origin statement), status badges, media/figure components, FAQ accordion primitives, static map component.
- **Phase C — homepage:** 17 required sections incl. four-pillar overview, showcases, workflow explorer, capability explorer (all statuses ≤ PLANNED/PREVIEW), comparison, gallery preview, Job Pack section, trust, FAQ preview, contact/map, complete footer.
- **Phase D — product pages:** Engineering, ZylCode, Learn (+ Android/iOS), Platform & MCP; distinct identities, audiences, workflows, feature groups with verified status, capture slots, contextual CTAs, contextual FAQ.
- **Phase E — services & conversion:** Services, Fabrication Job Pack, BOM & cut-list, Job Pack configurator (local draft, no upload, preserved inputs, confidentiality warning), contact routing.
- **Phase F — gallery, FAQ, location:** gallery manifest + filters + lightbox with shareable URLs, FAQ hub with search + deep links, contact location experience with user-activated map/directions.
- **Phase G — verification & reporting:** extend verify-static (new routes, link graph), extend verify-browser (mega-menu, gallery, FAQ, configurator, map fallback, reduced motion, all 8 themes on principal routes), RC2 report + draft PR body.

Each phase ends with a small reviewable commit; every commit re-runs the smallest relevant gates.

## 5. Risks and stop conditions

- Mega-menu requires JS enhancement; the `<details>` fallback keeps it functional without JS. If this proves insufficient, that triggers the framework-change stop condition, not a silent migration.
- Any copy that would need a new positive claim, a production logo decision, credentials, deployment, or fabricated evidence stops for direction per §25.
- The browser suite must pass before any phase is reported complete; results are never fabricated — unrun checks are recorded as "Not yet verified."
