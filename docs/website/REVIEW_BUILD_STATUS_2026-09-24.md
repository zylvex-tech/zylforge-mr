# ZylForge customer-pass local review build — 2026-09-24

## Build identity

- **Repository:** `C:/Projects/zylforge-web-build`
- **Branch:** `feat/zylforge-web-v1`
- **HEAD:** `0c73642141054146d5c79a8d690229f28f3a5092`
- **Output:** `apps/web/dist-customer-pass-20260924/`
- **Build class:** clean, separately generated customer-pass production output.
- **Route documents:** 96 directory-route `index.html` documents; 98 HTML files
  in total when the root `404.html` and `/404/index.html` are included.
- **Output inventory:** 168 files; 26,079,279 bytes.
- **Preview:** `http://127.0.0.1:4174/` continues to serve the current private
  review output. The customer-pass output is packaged for review and was not
  deployed.
- **Indexing:** `robots.txt` disallows crawling and every prerendered HTML page
  retains `noindex,nofollow`.

The previous 143-route statement was stale and has been superseded by this
measured 96-route build identity.

## Included customer-pass changes

- The homepage leads with the immediate Fabrication Job Pack offer.
- The Job Pack page has expanded part, material, fabrication-process,
  deliverable and inspection choices, plus detailed illustrated guidance.
- Gallery and ZylCode presentation use public-facing language; internal media
  provenance remains internal.
- Public Docs exposes only substantive published articles instead of scaffold
  routes.
- Generated visual assets remain concept/editorial artwork in the media
  manifest and do not represent runtime proof or customer work.
- The supplied Windows v0.1.0 installed-app review is recorded internally in
  `docs/website/evidence/ZYLFORGE_INSTALLED_APP_REVIEW_2026-09-24.md`; its four
  screenshots are excluded from public pages pending defect fixes and clean
  individual recaptures.

## Verification

| Check | Result |
|---|---|
| TypeScript (`tsc -b`) | pass |
| Prettier (`src`, `index.html`, `vite.config.ts`, `scripts`) | pass |
| Unit enquiry contract tests | pass — 4/4 |
| Documentation checks | pass — 6 documents, 49 local links, four asset records, 28 claim rows |
| Media integrity check | pass — four SVGs and 18 imported JPEG hashes unchanged |
| Clean customer-pass browser + SSR build | pass |
| Prerender | pass — 96 route documents |
| Static output checks | pass — 4/4 |
| `noindex,nofollow` spot check | pass — Home, Job Pack, Docs and Gallery |
| Browser review | pass — Home, Job Pack, Gallery and Docs at desktop and 390px with no horizontal overflow; local brief preparation remains local-only |

## Content and evidence boundaries

The Public Claim Matrix is unchanged. G1 remains conditionally closed and G2
Core CAD Tool Universe remains proposed. The build does not claim a public
product release, signed installer, chamfer operation, sketch persistence, AI
availability, or audit-chain verification.

`Media/REAL_PRODUCT` remains empty. Real runtime captures are not replaced by
generated mockups. Intake and individual-review requirements are in
`docs/website/MEDIA_ACQUISITION_CHECKLIST.md`.

## Package contents

`zylforge-local-review-build-2026-09-24-customer-pass.zip` contains this report,
the 96-route production output, current media manifest, browser/media reports,
the installed-app review intake, the content backlog, and the static/media
verification scripts. The package is for private local review only.

No deployment, push, merge, indexability change, claim promotion, or live
enquiry submission was performed.
