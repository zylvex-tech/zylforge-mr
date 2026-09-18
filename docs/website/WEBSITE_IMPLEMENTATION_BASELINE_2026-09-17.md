# Website implementation baseline — 2026-09-17

Audit record, not a release or completion claim. Original baseline: `15c212a`; continuation reviewed at `5cae625` on `feat/zylforge-web-v1` in `C:\Projects\zylforge-web-build`. Origin: `https://github.com/zylvex-tech/zylforge-mr.git`.

## Scope and authority

The owner authorized an audit, claim matrix, and incremental React/Vite implementation, with a stop before production-code changes if canonical assets are missing, the baseline build fails, or repository safety is uncertain. No deployment, DNS, cPanel, credentials, merge to main, or message submission is authorized.

This revision corrects unsupported statements in the inherited audit at `a04bc30`. Its invented component descriptions, test counts, numerical solver accuracy, runtime verification, and unconditional hosting/SEO guarantees must not be reused. Earlier revisions remain in Git history. User acceptance of the intervening commits authorizes continuation from them; it does not turn their claims into evidence.

`docs/brand/BRAND.md` is canonical identity governance; `ASSET_REGISTER.md`, `ENGINEERING_DOCUMENT_STANDARD.md`, and `docs/design/DESIGN_SYSTEM_SPEC.md` are subordinate. The owner's current task authorizes implementation beyond the historical Phase 34 documentation scope. The owner's missing-asset stop condition still applies.

## Workspace verification

At the original baseline all six requested Git checks succeeded: branch `feat/zylforge-web-v1`, HEAD `15c212a`, clean working tree, empty staged and unstaged diffs. `apps/web` exists. Registered worktrees were:

| Path | Branch | HEAD at initial check |
|---|---|---|
| `C:\Projects\zylforge-mr` | `main` | `15c212a` |
| `C:\Projects\zylforge-web-build` | `feat/zylforge-web-v1` | `15c212a` |

During the audit, intended external commits arrived: `a04bc30` (documents), `b112b24` (theme infrastructure), `5cae625` (shared components/router). The owner confirmed these were intended. Eighteen untracked JPEGs appeared under public media; leave them untouched and out of the audit commit. File names are not evidence of their origin, rights, generation method, or actual engineering results. The original worktree was not modified.

## Complete original web inventory and architecture

Inspected all original source/public files, package and lockfile metadata, Vite config, HTML entry, all three tsconfigs, and web gitignore. React 18 client rendering uses `createRoot`, StrictMode, CSS Modules, semantic CSS variables, local Fontsource imports, IntersectionObserver reveals, and SVG/CSS illustration. No router dependency, server, API, static generator, service worker, test runner or lint configuration existed in the web application at `15c212a`.

| Files / component | Actual baseline behavior |
|---|---|
| `src/main.tsx`, `src/vite-env.d.ts` | Client bootstrap, local Inter 400/500/600/700/800 and JetBrains Mono 400/500 imports, CSS and Vite types |
| `src/App.tsx` | One landing page, skip link, main landmark, reveal effect |
| `Nav.tsx`, `Nav.module.css` | Product, Idea → Manufacture, Universities, Sovereignty, Zylvex anchor links; access CTA; mobile toggle |
| `Hero.tsx`, `Hero.module.css` | Sovereign engineering headline, access/pipeline CTAs, unqualified CAD/FEA/CAM and air-gap wording |
| `HoloStage.tsx`, `HoloStage.module.css` | Procedural decorative rotating SVG gears and pointer parallax; fabricated diameter 42.00 mm, SF 2.5, abbreviated sha256 readouts |
| `TrustStrip.tsx`, `TrustStrip.module.css` | OCCT, air-gap, HMAC and Ed25519 badges presented as proof |
| `Pillars.tsx`, `Pillars.module.css` | Four pillars: geometry, governance, local-first, idea-to-manufacture |
| `Pipeline.tsx`, `Pipeline.module.css` | Five stages: Model, Analyse, Document, Machine, Release; all except Document labeled Shipped |
| `Governance.tsx`, `Governance.module.css` | Propose/approve/prove diagram; universal approval/sealing assertions |
| `Universities.tsx`, `Universities.module.css` | Campus deployment, academic integrity and institutional RBAC assertions |
| `Family.tsx`, `Family.module.css` | ZylForge, Eagle Rock, AERI cards, not commercial entitlement editions |
| `FinalCTA.tsx`, `FinalCTA.module.css` | Early-access mailto, no intake form or server confirmation |
| `Footer.tsx`, `Footer.module.css` | Anchor/company links and contact details; address/phone publication conflicts with canonical brand restrictions |
| `Logo.tsx`, `icons.tsx` | Inline SVG mark, text wordmark and currentColor decorative icons; repeated gradient IDs in marks |
| `styles/tokens.css`, `styles/global.css` | Single dark palette, layout, focus, reveals, reduced-motion rules; raw colors also occur in components |
| `public/favicon.svg` | Only original public asset; no genuine product captures or media provenance manifest |
| `index.html`, `vite.config.ts` | One generic empty root; ES2020 output, CSS splitting, no source maps; no prerendering |

Original local anchors: `#top`, `#main`, `#trust`, `#product`, `#pipeline`, `#governance`, `#universities`, `#zylvex`, `#request`. These are sections, not independent pages. No literal empty `href="#"` was observed in original components. Legal, releases, evidence, services, ZylCode, Android and iOS addressable pages are absent from the rendered original app.

At `5cae625`, theme files, router definitions, and shared Header/Footer/SEOHead/StatusBadge/EvidenceCard exist, but `App.tsx` still composes the original landing page. There is no `apps/web/scripts` static generator. Component presence must not be reported as a completed visitor journey. `StatusBadge` introduces `LIMITATION` and omits required `UNVERIFIED`; the theme registry labels several provisional website adaptations as non-provisional. Those are proposed corrections, not changes performed in this documentation phase.

## Dependencies and build evidence

| Dependency | Manifest range | Lockfile version |
|---|---|---|
| react / react-dom | ^18.3.1 | 18.3.1 |
| vite | ^5.4.11 | 5.4.21 |
| typescript | ^5.6.3 | 5.9.3 |
| @vitejs/plugin-react | ^4.3.3 | 4.7.0 |
| @fontsource/inter | ^5.1.0 | 5.3.0 |
| @fontsource/jetbrains-mono | ^5.1.1 | 5.3.0 |

React type packages are also present. Strict TypeScript uses project references and noEmit. Build info stays under ignored node_modules. No new dependencies or lockfile changes were required for this audit.

Commands run from `apps/web`, Node `v24.21.0`, npm `12.0.1`:

- `npm ci --no-audit --no-fund`: successful; 70 packages installed. npm warned that esbuild's postinstall was blocked by its install-script policy. No policy override was applied; subsequent build succeeded. Security advisory audit was not performed by this command.
- An early build attempt before dependencies were available failed: `'tsc' is not recognized as an internal or external command, operable program or batch file.` This was an environment prerequisite failure, not a demonstrated source failure.
- After installation, `npm run build`: exit 0; 63 modules; Vite stage 14.49 seconds. HTML 1.94 kB (gzip 0.94), CSS 66.83 kB (gzip 22.40), JS 176.47 kB (gzip 56.37). These are build-reported bundle sizes, not measured page performance.
- `npm run typecheck`: exit 0, `tsc -b`, no diagnostics.
- `npm run dev` / `npm run preview` are configured. No web lint, unit, component or browser-test scripts are configured.

`dist/index.html` was inspected and still contains an empty root before JavaScript. Thus a passing build does not satisfy substantive no-JS HTML or release-route requirements. Fonts are bundled locally, but that alone is not an offline product capability or cache guarantee. Runtime keyboard, 200% zoom, contrast, console, motion and overflow verification at 320/360/390/430/768/1024/1440/1920 pixels: **Not yet verified** in this audit. LCP, CLS, INP: **Not yet verified**. Historical 2026-09-14 browser results are not current runtime evidence.

## Responsive and accessibility source review

Hero switches to one column at 980px with illustration before text. Navigation switches at 900px; pillars use two columns at 900px and one at 560px; governance/university sections stack at 900px; family stacks at 860px; pipeline becomes vertical at 760px; footer changes at 900px and 560px. Fluid clamp spacing and wrapping are present.

Skip link, main landmark, labeled toggle and focus-visible rules are useful foundations. The menu button is 42px, below the requested 44px target. There is no explicit Escape/focus-return handling. `.reveal` hides content until the client effect runs; prerendering must make content visible without JavaScript. Decorative spans are direct children of the pipeline ordered list. Fixed nav/mobile offsets and small-screen text need browser checks. Reduced-motion CSS and initial JS preference checks exist; live preference changes are not handled by the parallax listener. No WCAG conformance is established.

## Brand and asset gate — BLOCKING

The canonical register selects no production master. `docs/brand/logo/approved-v1/`, `docs/brand/logo/zylforge-approved-logo-v1.zip`, and `docs/brand/proposals/` are absent. The supplied review-board image explicitly states proposed master and no production approval implied. It cannot be used as approved artwork.

The brand mark SHA-256 is `DBAC9A0A6143214CF0670BC41AB62C04711E9981F2439EC308DC37F6EEA33C14`; desktop mark is `06BF2E9698D95FEA307AAE865825709EAC7F37D4C10A5F1DD714C686ADFC2B9D`. Different hashes establish different files, not approval. New full-dark/full-light/monochrome/compact SVGs in `public/media/brand` at `5cae625` have no approval entry in the register. Do not silently register or promote them.

Required next asset evidence: selected files, owner/reviewer approval, rights/provenance, version/hash, dark/light/monochrome/compact uses and favicon/application/OG export suitability. Typography and accessibility values remain proposed in BRAND.md. Brand identity wording is approved, but artwork approval and capability status are separate.

## Theme source comparison

| Source | What exists | Representative values / mismatch |
|---|---|---|
| `apps/desktop/src/domain/theme.ts` | Six complete runtime sets: Forge, Precision Light, Blueprint, Alloy, Field, Aurora | Canvas/accent: forge #1e1e20/#d97706; precision #f5f7fa/#2563eb; blueprint #0c1e38/#60a5fa; alloy #2e3238/#64748b; field #2d2820/#f59e0b; aurora #16162e/#22d3ee |
| Desktop `contexts/ThemeContext.tsx`, `components/ThemeSelector.tsx`, `domain/theme.test.tsx` | Local storage zf-theme; legacy-ID migrations; runtime semantic token bridge; tests assert six themes | Effects apply theme after render; theme tests are source evidence, not executed in this audit |
| Desktop `styles.css`, `industrial.css` | Forge CSS defaults plus legacy --ind-* palette bridged by provider | Industrial fallback #06090f/#22d3ee differs from Forge; not additional canonical themes |
| Android `ui/theme/Color.kt`, `Theme.kt`, `data/PreferencesRepository.kt` | Default (label ZylForge), Midnight, Ocean, Forest, Sunset, Rose; each has light/dark schemes and independent system/light/dark mode | Dark canvas/accent: Default #09090B/#00D4C8; Midnight #0F0F23/#6366F1; Ocean #0C1222/#06B6D4; Forest #0A1A14/#10B981; Sunset #1C1114/#F59E0B; Rose #1A0F17/#EC4899 |
| Android `res/values/styles.xml` | Platform light base and fixed dark splash | Splash #09090B; no eight-theme registry |
| iOS `Theme/ZylForgeTheme.swift`, `ZylForgeColors.swift`, `ZylForgeTypography.swift` | One adaptive zinc/teal palette; three appearance modes; native Dynamic Type | Swift background white/#09090B; teal #00D4C8 |
| iOS `Resources/Assets.xcassets/ZfBackground.colorset/Contents.json`, `ZfTeal.colorset/Contents.json` | Adaptive asset colors | Background asset ~#FCFCFC/#1C1C1C differs from Swift palette; teal approximately matches |
| `docs/design/THEME_SYSTEM.md`, desktop help `themes.md` | Historical six names and old IDs | core/arctic/graphite/light migrate to forge/aurora/alloy/precision; display names differ from runtime |
| `docs/brand/tokens/brand.tokens.proposed.json` | Locked semantic architecture, null PROPOSED visual values, productionReady false | Neither exact values nor eight-theme parity approved |
| Web at `15c212a` | Single zinc/teal palette | Canvas #09090B, raised #18181B, text #FAFAFA |
| Web at `5cae625` | Eight-entry adaptation: zylforge, forge, precision, blueprint, alloy, field, midnight, ocean | Omits desktop Aurora; Midnight and Ocean values do not match Android directly; names are adaptations, not canonical parity |

Searched theme/Theme/tokens/ZfDesignTokens/Forge Core/Midnight/Ocean/Forest/Sunset through relevant runtime and design documents. No common canonical eight-theme source or ZfDesignTokens definition was established. Preserve this as a discrepancy; do not create missing names/values to claim parity. After asset resolution, correct the inherited registry to mark the entire website mapping provisional, preserve source references, and explicitly document any contrast-driven adaptation. Do not promote brand token values by inference.

## Public site and PHP migration evidence

Read-only public GETs on 2026-09-17 confirmed the home, sitemap, contact HTML and controller. The web-reader initially failed on zylforge.com; direct public GET succeeded. No forms, authentication, cPanel or DNS were exercised.

- [Home](https://www.zylforge.com/): separate HTML, style.css/app.js, 11 main navigation entries plus account actions. It differs from the React build.
- [Sitemap](https://www.zylforge.com/sitemap.xml): 26 legacy .html routes, all loc values use HTTP. Presence is verified; this audit did not request all 26 pages or establish all their current HTTP statuses.
- [Contact](https://www.zylforge.com/contact.html) and [controller](https://www.zylforge.com/app.js): form fields name, email, company, inquiry_type, message; name/email/message required in browser. Relative POST `send_mail.php`, JSON content type. Success requires HTTP success and JSON status PASS; message and ticket_id are rendered, then form resets. On server/network failure input is preserved; malformed JSON and network failure share the catch branch. No timeout or visible anti-spam token in this client. Response values are interpolated into innerHTML, which should be replaced by text rendering in a new client.
- Endpoint resolves to `https://www.zylforge.com/send_mail.php` from the current root contact page. Relative resolution would be wrong from new nested routes; use an explicitly reviewed endpoint contract.
- Server-side fields/validation, spam controls, storage, delivery, operational owner, status semantics and retention: **Not yet verified**. No server implementation was retrieved and no test message sent. Browser PASS acceptance does not itself prove mail delivery.
- [Parent home](https://zylvex.tech/) and [product page](https://zylvex.tech/products/zylforge/) provide industrial hierarchy and narrative references, not capability proof. Parent copy includes numerical performance, module/agent breadth, standards and aerospace statements that must not be inherited.

Historical `docs/planning/2026-09-14-website-redesign.md` records earlier hosting observations and all-route checks; its `.evidence/website-2026-09-14/` artifacts are absent here. Preserve its dependency warnings without reporting its checks as newly executed. Keep mail/PHP infrastructure unchanged. Subdirectory index files are a viable static-hosting approach, not a guarantee of indexing or server configuration.

## Claim and product evidence boundaries

See PUBLIC_CLAIM_MATRIX.md. No desktop, Android or iOS installed runtime was exercised in this audit. Source exists for OCCT geometry, approval, FEA, CAM, manufacturing and release modules; this does not justify feature counts, production readiness, universal human approval, air-gap absolutes or certified results. Prior audit files contain differing scopes and dates.

Android source now contains Firebase, Play Billing and LLM adapters, so older reports saying no such code exists are stale. However `AuthScreen.kt:331` and `:338` are empty Google/GitHub click handlers. Runtime configuration, external services and distribution remain unverified. iOS readiness documentation reports simulator/device/distribution gates pending. Repository searches did not establish a ZylCode-specific implementation or current cross-platform CI result; retain the owner's release restriction without inventing CI run evidence.

The document standard defines a Fabrication Job Pack family. It does not prove service availability, turnaround, approved sample deliverables, pricing, staff capacity or payment readiness. Commercial CTA wording may invite a request subject to scope/acceptance; it must not guarantee 48-hour delivery before service terms are approved.

## Missing requirements and proposed incremental file map

1. Resolve production asset selection and register its evidence. Keep brand governance/artwork unchanged until that decision.
2. Correct `src/theme/themeRegistry.ts`, `styles/themes.css`, `ThemeProvider.tsx`, `ThemeSelector.tsx`: source-accurate provisional mapping, semantic tokens, before-render bootstrap, storage failure handling, system fallback, contrast review.
3. Correct shared StatusBadge vocabulary and build typed claim/media content ledgers; reject unsupported statuses and evidence. Add `src/content/media-manifest.ts`. Review imported JPEGs before any use; no fabricated screenshot/solver result.
4. Add static generation under `scripts/`, route/page components, HTML metadata and hydration. Retain Vite/React; use React server rendering at build time. Generate meaningful HTML for each of the 24 requested routes, including 404. Browser effects must be isolated from server rendering; output must remain visible with JavaScript disabled.
5. Rebuild homepage in the owner's 14-section order, using genuine captures or clearly labeled concepts. Remove decorative numerical proof, shipped badges and unrestricted claims. Add Engineering, ZylCode, Learn/Android/iOS pages and explicit status/limitations.
6. Add service pages and intake with reviewed contract: idle, validation, submitting, accepted, server failure, network failure. Keep user input on failure; no payment processing or fabricated acceptance.
7. Add trust, evidence, releases, roadmap, company, contact and legal pages. Privacy/terms/EULA need review against actual service/data handling; do not claim legal review has occurred.
8. Generate metadata, sitemap, robots and proposed legacy redirect mapping. No hosting configuration is changed by documentation. Avoid homepage redirects for unrelated retired material.
9. Add focused route/content, asset/link, theme/persistence and form-state checks; browser checks at all eight required widths, keyboard, zoom and reduced motion. Record actual outputs, leave unavailable checks Not yet verified.
10. Create implementation report, review each scoped diff and commit. Push only the named branch and create a draft PR only after acceptance gates pass. No merge or deployment.

Required media still needing provenance/approval: genuine hero capture, Engineering and ZylCode workflow diagrams, Android device capture, iOS development evidence, sample-labeled job pack, local-first boundary diagram, evidence thumbnails, OG image and approved icons. Existing imported artwork has no established evidence classification yet.

## Current decision

Audit corrections may be committed as documentation only. Production-code implementation remains stopped by the owner's explicit missing-canonical-asset condition. The intended interim SVGs do not satisfy the unchanged asset register. The exact next decision is production artwork selection/approval with provenance, or an explicit owner-authorized provisional-artwork exception. Eight-theme parity remains unverified; the master task already permits a clearly provisional mapping for that discrepancy.

## Continuation build at 5cae625

The inherited code was rebuilt after the owner accepted the interim commits. `npm run build` and `npm run typecheck` both exited 0. Vite 5.4.21 transformed 63 modules in a reported 6.08-second Vite stage. HTML: 2.62 kB / gzip 1.04; CSS: 74.91 kB / gzip 24.03; JS: 177.04 kB / gzip 56.55. Full returned build/typecheck output is preserved in [baseline build evidence](evidence/BASELINE_BUILD_2026-09-17.txt). Build output is local and ignored, not deployed. Vite can copy files from public regardless of their provenance; imported media in a build is not approved publication evidence.

## Provisional continuation — 2026-09-18

The 2026-09-17 decision above records the original audit stop. It was superseded only by Haroon Ahmed Amin's explicit local release-candidate exception, recorded in [ASSET_REGISTER.md](../brand/ASSET_REGISTER.md), commit `2b41ff1`. No production logo approval or canonical brand change followed. The website implementation proceeded locally with unchanged sources, font-dependent fallback handling and no publication authority. See the [implementation report](ZYLFORGE_WEB_V1_IMPLEMENTATION_REPORT.md) for the actual verification results and remaining release blockers.
