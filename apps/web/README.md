# ZylForge website — local release candidate

Worktree: `C:\Projects\zylforge-web-build`. Branch: `feat/zylforge-web-v1`.

This candidate is for local development, local production builds, internal screenshots and draft review only. The four SVG logos are **PROVISIONAL_LOCAL_RELEASE_CANDIDATE**. Production asset approval is **NOT GRANTED** and trademark clearance is **NOT VERIFIED**. The [asset register](../../docs/brand/ASSET_REGISTER.md) records the 2026-09-17 exception from Haroon Ahmed Amin. Canonical [BRAND.md](../../docs/brand/BRAND.md) is unchanged. Do not deploy or merge this candidate.

## Local use

Use Node 24 for the TypeScript unit-test runner; npm dependencies are locked.

```powershell
npm ci --no-audit --no-fund
npm run build
npm run test:static
npm run test:unit
npm run typecheck
npm run format:check
npm run preview -- --host 127.0.0.1 --port 4174
```

`npm run dev` starts Vite development mode. `build` type-checks, builds the browser bundle, builds a temporary server-rendering bundle, and renders 24 complete HTML documents under `dist`. Only `dist` is static website output; `dist-ssr` is a build intermediate. No Node server is required to serve the generated pages. Preview middleware supplies HTTP 404 locally; production server behavior requires separate approval and validation.

Fonts are local Latin subsets of Inter and JetBrains Mono. The unchanged live-text SVGs are inlined only after their original font faces load. Until then, or on failure, ordinary text identifies the website. Dark and light variants follow the background; compact artwork provides the favicon and footer mark. Monochrome is limited to its documented internal review presentation. No logo source is altered.

## Verification tools

The browser and image-generation checks use the existing Codex bundled `playwright` and `sharp` modules via `NODE_PATH`; they are not website production dependencies. Set `NODE_PATH` to the Node dependency directory returned by the workspace dependency tool. An installed Microsoft Edge is required. Then run `npm run test:browser` against port 4174. This starts a fresh isolated browser context, not a signed-in browser profile. `node scripts/inspect-logos.cjs` renders the source asset review; `node scripts/generate-review-media.cjs` reproduces the social image and compact raster icon. The checked-in hash baseline must not be silently regenerated to accept changed source assets.

No ESLint configuration or original unit suite existed. The new Node tests cover static routing/assets and the prepared enquiry contract. Browser checks cover routes, responsive overflow, themes, contrast token pairs, keyboard menu, local draft validation, no-JS content, storage/font failure and network isolation. See the [implementation report](../../docs/website/ZYLFORGE_WEB_V1_IMPLEMENTATION_REPORT.md) for exact evidence and remaining checks.

## Publication and data boundaries

- `publicDir` is disabled. The build explicitly copies the four registered SVGs, the local social image and the compact icon derivative. The 18 imported JPEGs remain unchanged and are not shipped.
- The media provenance ledger is `src/content/media-manifest.ts`; the build exports a private review JSON under `docs/website/evidence`, outside `dist`.
- `robots.txt` disallows crawling and every page carries `noindex,nofollow`. These are local-candidate safeguards, not an authorization to publish.
- No form endpoint is configured. Forms prepare a local draft with copy/save and explicit mail-client actions. Nothing is submitted automatically. Without JavaScript, form controls stay disabled so a native GET cannot expose entered details.
- `deliverEnquiry` and the optional form endpoint support a future reviewed same-origin JSON/PASS contract. Fake-response tests cover acceptance, server errors, malformed responses and network failures. Enabling an endpoint requires reviewed server validation, abuse controls, routing, retention and delivery evidence. Server acceptance is not proof of mail delivery. No test messages were sent.
- Site legal pages are review notes. Final privacy, terms, EULA, service capacity, scope and turnaround require owner/legal/operational review.
- Redirects remain proposals in the [legacy map](../../docs/website/LEGACY_REDIRECT_MAP.md). No DNS, cPanel, PHP, hosting or production files are changed.
