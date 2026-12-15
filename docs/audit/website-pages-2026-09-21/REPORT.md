# Zylvex website audit and both ZylForge page inventories

Audit date: 21 September 2026. Scope: local working trees, generated website exports, source registries, selected user interfaces, and executable checks. This is an audit, not a repair or deployment.

## Assessment

**The existing Zylvex website is buildable, but should not be treated as production-ready.** Its export succeeds while type and lint gates are disabled. Lead capture and demo AI depend on endpoints absent from the static export; documentation links, canonical metadata, and several capability claims need correction.

**`zylforge-web-build/apps/web` is the stronger current website baseline.** It builds, prerenders 27 registered routes, passes its static/unit/documentation checks, and rendered all 28 output HTML documents in the browser at 390 and 1440 pixels without detected horizontal overflow. It remains a local-review website: enquiry forms prepare drafts, distribution is not established, indexing is deliberately disabled, and product-proof slots are still placeholders.

**`zylforge-mr/apps/web` has the same 27-page content registry, but its build is BLOCKED by a media-integrity failure.** Its homepage also contains links to two routes absent from that registry. Extra component files in this working tree are not proof of extra routed pages.

**The desktop applications contain substantially more screens than either website.** The newer `zylforge-mr` route source adds Learn home, path, and lesson views. The report inventories source and wiring; it does not certify installed desktop workflows as LIVE. I have not run these journeys against the installed app during this audit.

See [PAGES.md](PAGES.md) for the complete website outlines and desktop route tables. Machine-readable CSV/JSON files and raw logs are in this folder.

## Baselines and scope boundaries

| Project | HEAD inspected | Working tree |
|---|---|---|
| `C:/Projects/zylvex-website` | `8596a84` | Clean at audit start |
| `C:/Projects/zylforge-mr` | `49c5abe` | Pre-existing desktop/kernel changes, web components, reports and media |
| `C:/Projects/zylforge-web-build` | `9ffb68d` | Modified web homepage and untracked media/lockfile |

The captured [repository snapshot](repository-snapshot.json) records full commit hashes and working-tree changes. Results describe these working trees, not pristine commits. No production source was edited, no dependencies installed or upgraded, and no external form was submitted. Build outputs and audit artifacts were generated locally.

All Zylvex source page routes and exported HTML were enumerated. All new website registry pages were extracted directly from their TypeScript exports. Both desktop route files and their generated education registries were inspected. Desktop backend checks were run only in `zylforge-mr`; results must not be transferred to the other checkout.

Browser evidence uses isolated headless Microsoft Edge 153 against local static servers. External browser requests were blocked, so external media, map services and form delivery are not certified. Browser coverage: eight representative Zylvex pages, all 28 `zylforge-web-build` HTML documents, and only the pre-existing root artifact in the blocked `zylforge-mr` website. That last artifact is stale and is not evidence of a successful current build. No production server headers, DNS, email delivery, payment processing, signed mobile builds or installed desktop behavior were tested. Accessibility checks are structural and sampled, not a WCAG certification. No field Core Web Vitals or exhaustive interaction test was performed.

## Executed checks

| Target/check | Result | Evidence |
|---|---|---|
| Zylvex production export | Passed; quality gates bypassed | [Build log](website-build.log) |
| Zylvex TypeScript | Failed: 24 errors | [Type log](website-types.log) |
| Zylvex lint | Failed: 159 errors, 10 warnings | [Lint log](website-lint.log) |
| Zylvex dependency audit | 9 affected packages: 1 critical, 6 high, 1 moderate, 1 low | [Registry audit output](website-dependencies.json) |
| Zylvex unit/E2E infrastructure | Test files/configs exist; required runners absent from package manifest; no `test` script | `package.json`, `vitest.config.ts`, `playwright.config.ts` |
| MR website build | Failed before compilation: logo hash mismatch | [Build log](mr-web-build.log) |
| MR website static tests | Failed; output incomplete/stale after blocked build | [Static log](mr-web-static.log) |
| MR website enquiry unit tests | 4 passed | [Unit log](mr-web-unit.log) |
| MR website documentation check | Passed: 6 documents, 50 links, 4 asset records, 28 claim rows | [Docs log](mr-web-docs.log) |
| Web-build website build | Passed: 27 prerendered routes | [Build log](web-build-build.log) |
| Web-build website static tests | 3 passed | [Static log](web-build-static.log) |
| Web-build website enquiry tests | 4 passed | [Unit log](web-build-unit.log) |
| Web-build website documentation check | Passed: 6 documents, 49 links, 4 asset records, 28 claim rows | [Docs log](web-build-docs.log) |
| MR desktop frontend build | Passed; main chunk 1,660.07 kB / 444.90 kB gzip | [Build log](desktop-build.log) |
| MR desktop full frontend tests | 591 passed, 2 failed by 5-second timeout, 83 files | [Full test log](desktop-tests.log) |
| Both timed-out suites, focused rerun | 6 tests passed; no changes between runs | [Rerun log](desktop-failure-rerun.log) |
| MR Rust workspace compile check | Passed, exit 0; 29.97 seconds; warnings remain | [Rust check log](rust-check.log) |
| MR Rust workspace tests | Incomplete: manually stopped after approximately 15 minutes while computational tests were still progressing | [Partial Rust test log](rust-tests.log) |
| Local browser inspection | No captured page exceptions; mobile IDE overflow on old website | [Browser observations](browser-results.json) |

The Rust log contains completed passing groups of 6 and 58 tests, followed by a 692-test group that had not finished when stopped. There is no aggregate Rust test pass to report. The stop was an audit time boundary, not evidence of a failing assertion or a diagnosed hang. The two frontend timeout failures make the initial full run red; passing focused reruns suggest timing sensitivity under concurrent workload, not proof of a deterministic application defect. Do not silently rewrite the full-suite result as green.

## Prioritized findings

### W01 — High: static-host deployment cannot serve the API journeys

`next.config.ts` sets `output: 'export'`. `components/forms/LeadCaptureForm.tsx` posts to `/api/leads`; it is used by `/early-access/`. The IDE `AICoPilot.tsx` posts to `/api/ai`. The pricing form posts to `/api/contact`. The export has no executing Node backend for these handlers; the local static-host check returned 404 for `/api/leads`.

Choose and wire a real supported delivery/runtime boundary before presenting these journeys as available. The existing contact/support/waitlist pages use a separate configurable endpoint, so they should not be conflated with the lead form. Their actual delivery was not tested.

### W02 — High: pricing submission has a second, independent contract error

`app/pricing/page.tsx` uses a native HTML `method="POST"` form, while `app/api/contact/route.ts` calls `req.json()`. Default HTML form encoding does not satisfy that contract. Even on a Node deployment this path would fail unless the submission or parser is changed. Acceptance: validate fields and prove a real receipt without false success.

### W03 — High: export success hides failed engineering gates

`typescript.ignoreBuildErrors` and `eslint.ignoreDuringBuilds` are both true. Current checks reproduce **24 type errors and 169 lint findings**. Production-source errors include three diagnostics in `Architecture.tsx`, the nonexistent `EmbeddingsService` export, and `KnowledgeGraph.getAllNodes`. Missing test dependencies account for much of the remaining failure. These are not merely historical notes.

Repair production types and test infrastructure, run the gates independently, then remove suppressions. The existing debt register miscounts shipped-code errors in its prose: the current log contains five diagnostics across those three production files.

### W04 — High: dependency audit reports unresolved security advisories

The fresh npm registry response reports nine affected packages, including critical severity for direct dependency `next`. Preserve and review the individual advisory URLs and affected ranges in `website-dependencies.json`. These are package-level findings; runtime reachability was not established, and a static deployment has a different exposure from a running Next server. Upgrade with compatibility checks and regenerate the lockfile in a dedicated repair task. No automatic audit fix was applied.

### W05 — High: simulated engineering output is presented with authoritative language

`app/api/ai/route.ts` returns fixed stress, safety-factor, machining-time and collision statements selected by keywords. It does not compute those results. The IDE hardcodes `CPU: 42%`, `GPU: 88%` and `Engine v4.2`; its “Deploy to Manufacture” button has no action. The global `ZylForgeAssistantEngine.ts` chooses among three local knowledge entries and fabricates a seven-step verification narrative including capability-registry and evidence-graph checks.

These are MOCK surfaces, not evidence of engineering execution. Label them consistently, remove unsupported guarantees, and replace claims with version-specific evidence. The report does not infer that the desktop product lacks features just because this website demo is simulated.

### W06 — High if promoted as verification: provenance hash is not cryptographic

`services/provenance/proof-generator.ts` uses a 32-bit djb2-style hash repeated eight times to resemble 64 hexadecimal characters; `forge` sets `verified: true`. Existing concept-verifier labeling reduces presentation risk but does not make the mechanism tamper-resistant. Retain explicit demonstration boundaries or implement and test the intended cryptographic protocol before offering verification.

### W07 — Medium: broken documentation navigation and one product link

The fresh export contains **21 broken root-relative link occurrences**: 20 on `/docs/`, covering architecture, verification, capability, policy, SDK and manufacturing pages; one on the homepage points to nonexistent `/products/music-blockchain/` rather than the existing `/products/music/`. The full list is in [inventory-summary.json](inventory-summary.json). These are missing export targets, not a claim about every externally hosted URL.

### W08 — Medium: canonical and sitemap metadata undermines page discovery

**89 of 90 exported HTML documents use a homepage canonical.** The shared layout sets `alternates.canonical: '/'`; per-page titles generally do not override it. The sitemap has only 28 fixed entries, while source contains 79 page files, including a dynamic documentation route. Layout metadata uses the apex host while the sitemap uses `www`. Set route-specific canonical URLs, choose one host consistently, and generate the sitemap from the intended indexable route set. Demo/admin surfaces need an explicit indexing policy rather than inclusion by accident.

### W09 — Medium: missing media and mobile layout failure

`/media-centre/` references missing `/images/zylforge/digital-twin-diagram.png`. The sampled IDE horizontally overflows at 390 pixels. Seven static pages lack an H1: the four admin pages, customer dashboard, Harmonia XR viewer and provenance audit. H1 absence is a structural finding, not proof those screens are blank. Prioritize navigable mobile layout and meaningful headings; audit label associations and keyboard operation beyond this sample.

### W10 — Medium: offline installation contains a nonexistent precache target

`public/service-worker.js` calls `cache.addAll` with `/products/harmoniaxr`, while the actual route is `/products/harmonia-xr/`. A failed precache response can reject installation. Separately, `PwaRegistry` registers only from a newly attached `window.load` listener, which can be missed if mounting happens after the load event. Verify offline installation, refresh and cache invalidation in a dedicated browser test before claiming offline support. The local audit did not certify offline behavior.

### W11 — Medium: delivery success can be reported without delivery

`app/api/contact/route.ts` returns success when no webhook is configured and does not check a webhook HTTP failure. The leads handler fires webhooks without awaiting completion and still reports that a sequence was initiated. These are latent backend defects even after hosting is corrected. Require acknowledged, durable submission handling and honest failure states.

### W12 — Medium: test and deployment configuration is inconsistent

Vitest, its React plugin, and Playwright test imports are present but missing from Zylvex's dependency manifest. CI invokes those tools through `npx`, which can resolve an undeclared tool rather than run a locked dependency. `build.yml` passes `node-style` to setup-node; that is an unsupported action input, not evidence that GitHub rejects the entire YAML workflow. Earlier reports overstate that detail. The static-export target also cannot be treated as a normal `next start` production server.

### N01 — High: MR website media gate blocks the current build

`apps/web/scripts/check-media.mjs` rejects `zylforge-logo-full-dark.svg`: expected SHA-256 `331a31e9c4ef6bd69cde67633379bfb2cb1235ee14c5c45b11412e14a8db435f`, actual `03b6ba9c7746f9641a63589bc0afea2ec7f3c2c686f83a80f5f8b7830956ec6e`. Reconcile the intended brand asset and provenance manifest; do not simply disable the integrity check. The static-test missing-page errors are downstream consequences of incomplete output, not 26 independently missing source pages.

### N02 — Medium: new-homepage route drift

MR's `site/Home.tsx` links to `/early-access/` and `/institution/`, neither of which exists in the 27-page registry. The other checkout redirects those calls to action to `/contact/` and points its Learn hero link at `/learn/android/`. After normalizing line endings, `Home.tsx` is the only differing shared web source file; MR additionally contains 20 untracked modular component/style files and a help Markdown file. These components are not imported by the current App/Home route tree.

### N03 — High before public launch: claims and proof do not agree

Both homepages label Learn “AVAILABLE” and Engineering “BETA”; product pages describe Learn as “PREVIEW” and Engineering as “UNVERIFIED”, while `/releases/` offers no verified public download. The homepage says “Real screenshots, real workflows, real results. No concept art.” directly above “Coming soon” screenshot placeholders. The decorative hero includes engineering-style numerical annotations without linked runtime evidence. Establish one claim authority and connect availability badges to actual release/evidence records.

### N04 — Medium/product gap: enquiry pages are draft tools

`App.tsx` renders `Intake` without an endpoint; its default endpoint is null. Contact, quote and product-access forms validate and prepare a copyable local draft and explicitly say nothing has been sent. This is honest SCAFFOLD for lead delivery, not a working contact channel. Keep the disclosure, but complete a reviewed submission/receipt path before relying on the website to capture enquiries.

### N05 — Release constraint: new website deliberately blocks indexing

`scripts/prerender.mjs` emits `noindex,nofollow` metadata and describes the build as local review only. This is appropriate for staging. Production publication needs a deliberate indexing decision, verified canonical domain, real release/contact links and evidence media; passing static tests does not resolve those business gaps.

### D01 — Desktop state: substantial implementation, incomplete runtime certification

Current desktop source includes workbench, parametric modelling, sketch, assembly, evaluation, decisions, release, FEA, CAM, production/package, materials, machines, standards, AI, education, institution, collaboration, integrations and settings surfaces. FEA/CAM panels have typed domain calls and loading/error phases; they are not merely titles. Some domain features use local storage. Source-defined “live” badges are claims, not independent evidence. Treat native workflows as PARTIAL until installed-app user-to-result journeys are captured.

The main eager desktop bundle is 1.66 MB, a concrete performance review target; it is not a measured startup-time regression. Route aliases reuse components, so raw route counts must not be presented as counts of independent finished features.

## Security posture and historical-report reconciliation

The limited repository hygiene check found no tracked `.env`, `.env.local` or `.env.production` files, no tracked `unzip.php`/`unzip_clean.php`, and no user:password embedded HTTP remote in the three inspected Git configs. This was not a full secret-history scan. Local secret values were not reproduced.

Zylvex now includes a hardened PHP mailer and repository-managed Apache headers. The PHP source validates email and restricts header fields; it explicitly lacks rate limiting/CAPTCHA, and host mail delivery remains unverified. The old debt register's statement that unauthenticated unzip helpers remain tracked is stale for HEAD `8596a84`; whether old copies remain on the public host is outside this local audit. Apache deployment, rollback and actual response headers need separate host-level verification. No legal sufficiency conclusion is made about privacy, terms or licensing text.

The three repositories should not be merged indiscriminately. The page registries agree between the new websites, the home navigation differs, MR has additional unintegrated components, and MR desktop has newer Learn routes. Choose one website source of truth and integrate reviewed differences explicitly.

## Repair order and acceptance criteria

1. **Make public journeys honest and functional:** fix static/API deployment boundaries, pricing encoding and delivery acknowledgements; remove or clearly bound simulated engineering claims. Prove receipt/error handling without sending real confidential data.
2. **Restore engineering gates:** correct types, declare test runners, resolve lint errors, review dependency advisories, and disable build suppressions. Require reproducible clean CI with locked dependencies.
3. **Choose the new website baseline:** reconcile the MR logo manifest and homepage routes, then re-run build/static checks. Keep generated or placeholder media distinct from product evidence.
4. **Repair discovery and usability:** route-specific canonicals, authoritative sitemap, broken documentation/product links, missing media, mobile IDE layout, headings and keyboard/form-label checks.
5. **Complete launch prerequisites:** submission delivery, release links, claim consistency, evidence captures and deliberate indexing. Verify the deployed host separately.
6. **Commission desktop journeys:** installed-app tests for import → inspect → edit → save/reopen → export; FEA/CAM inputs/results; Learn progression; provider failure; institution/local collaboration boundaries. Attach exact build/version and artifacts before assigning LIVE.

## Evidence files and reproducibility

- [Complete page and screen outlines](PAGES.md)
- [Zylvex exported-page CSV](zylvex-pages.csv)
- [New web-build exported-page CSV](web-build-pages.csv)
- [MR source page registry](mr-web-source-pages.json) and [web-build registry](web-build-source-pages.json)
- [MR desktop routes](mr-desktop-routes.json) and [other desktop routes](web-build-desktop-routes.json)
- [Static link/asset findings](inventory-summary.json) and [browser observations](browser-results.json)
- [New website desktop screenshot](web-build-1440.png) and [mobile screenshot](web-build-390.png)
- [Zylvex desktop screenshot](zylvex-1440.png) and [mobile screenshot](zylvex-390.png)

The inventory scripts and browser runner are included alongside the results. Static link checking covers root-relative anchor destinations and selected asset `src` references; it does not validate every external URL, fragment, CSS background, runtime-generated link or network-dependent interaction. Source status labels in inventories are transcribed and explicitly distinguished from this audit's assessment.

## Source evidence index

Line references were resolved against the audited working files. Raw build/browser outputs above establish observations separately from source inference.

| Finding | Source location |
|---|---|
| W01/W03 | [next.config.ts:4](C:/Projects/zylvex-website/next.config.ts:4) |
| W01 | [components/forms/LeadCaptureForm.tsx:49](C:/Projects/zylvex-website/components/forms/LeadCaptureForm.tsx:49) |
| W02 | [app/pricing/page.tsx:153](C:/Projects/zylvex-website/app/pricing/page.tsx:153) |
| W02/W11 | [app/api/contact/route.ts:5](C:/Projects/zylvex-website/app/api/contact/route.ts:5) |
| W03 | [next.config.ts:21](C:/Projects/zylvex-website/next.config.ts:21) |
| W05 | [app/api/ai/route.ts:41](C:/Projects/zylvex-website/app/api/ai/route.ts:41) |
| W05 | [app/products/zylforge/ide/page.tsx:33](C:/Projects/zylvex-website/app/products/zylforge/ide/page.tsx:33) |
| W05 | [components/ai/ZylForgeAssistantEngine.ts:58](C:/Projects/zylvex-website/components/ai/ZylForgeAssistantEngine.ts:58) |
| W06 | [services/provenance/proof-generator.ts:16](C:/Projects/zylvex-website/services/provenance/proof-generator.ts:16) |
| W07 | [app/docs/page.tsx:11](C:/Projects/zylvex-website/app/docs/page.tsx:11) |
| W08 | [app/layout.tsx:28](C:/Projects/zylvex-website/app/layout.tsx:28) |
| W08 | [app/sitemap.ts:9](C:/Projects/zylvex-website/app/sitemap.ts:9) |
| W10 | [public/service-worker.js:9](C:/Projects/zylvex-website/public/service-worker.js:9) |
| W10 | [components/PwaRegistry.tsx:8](C:/Projects/zylvex-website/components/PwaRegistry.tsx:8) |
| W11 | [app/api/leads/route.ts:36](C:/Projects/zylvex-website/app/api/leads/route.ts:36) |
| W12 | [package.json:6](C:/Projects/zylvex-website/package.json:6) |
| W12 | [.github/workflows/build.yml:19](C:/Projects/zylvex-website/.github/workflows/build.yml:19) |
| N01 | [apps/web/scripts/check-media.mjs:3](C:/Projects/zylforge-mr/apps/web/scripts/check-media.mjs:3) |
| N02 | [apps/web/src/site/Home.tsx:44](C:/Projects/zylforge-mr/apps/web/src/site/Home.tsx:44) |
| N02 | [apps/web/src/site/Home.tsx:45](C:/Projects/zylforge-web-build/apps/web/src/site/Home.tsx:45) |
| N03 | [apps/web/src/site/Home.tsx:68](C:/Projects/zylforge-web-build/apps/web/src/site/Home.tsx:68) |
| N03 | [apps/web/src/content/products.ts:5](C:/Projects/zylforge-web-build/apps/web/src/content/products.ts:5) |
| N03 | [apps/web/src/components/HoloStage.tsx:205](C:/Projects/zylforge-web-build/apps/web/src/components/HoloStage.tsx:205) |
| N04 | [apps/web/src/App.tsx:63](C:/Projects/zylforge-web-build/apps/web/src/App.tsx:63) |
| N04 | [apps/web/src/site/Intake.tsx:5](C:/Projects/zylforge-web-build/apps/web/src/site/Intake.tsx:5) |
| N05 | [apps/web/scripts/prerender.mjs:62](C:/Projects/zylforge-web-build/apps/web/scripts/prerender.mjs:62) |
| D01 | [apps/desktop/src/App.tsx:113](C:/Projects/zylforge-mr/apps/desktop/src/App.tsx:113) |
| D01 | [apps/desktop/src/components/engineering/FeaPanel.tsx:5](C:/Projects/zylforge-mr/apps/desktop/src/components/engineering/FeaPanel.tsx:5) |
| D01 | [apps/desktop/src/screens/learn/LearnHome.tsx:21](C:/Projects/zylforge-mr/apps/desktop/src/screens/learn/LearnHome.tsx:21) |
| Security | [public/send_mail.php:7](C:/Projects/zylvex-website/public/send_mail.php:7) |
