# ZylForge Web V1 — local implementation report

Review date: 2026-09-18. Approval date for the scoped logo exception remains 2026-09-17. Worktree: `C:\Projects\zylforge-web-build`; branch: `feat/zylforge-web-v1`. Original baseline: `15c212a`; inherited website continuation: `5cae625`; corrected audit: `bfaa164`; scoped logo registration: `2b41ff1`.

**Local release candidate only.** The four SVG logos are **PROVISIONAL_LOCAL_RELEASE_CANDIDATE**. Production asset approval: **NOT GRANTED**. Trademark clearance: **NOT VERIFIED**. Production asset approval is a release blocker. No deployment, merge, DNS, hosting, cPanel or credential changes were performed. Canonical BRAND.md and all four SVG source files remain unchanged.

## Inspection and evidence

The [baseline audit](WEBSITE_IMPLEMENTATION_BASELINE_2026-09-17.md) covers the complete inherited website, brand register, desktop/Android/iOS theme sources, planning/public-claim documents, public sitemap and PHP client contract. The [Public Claim Matrix](PUBLIC_CLAIM_MATRIX.md) contains 28 scoped claims and distinguishes source, tests, runtime and distribution. Historical reports and source presence were not promoted to current product proof.

No desktop/mobile product runtime was exercised here. The reviewed Android source includes service adapters but empty Google/GitHub UI handlers. iOS signed runtime/distribution evidence remains pending. Current ZylCode cross-platform CI was not independently established. The public `send_mail.php` client contract was read; its server implementation and delivery were not tested. No test messages were sent.

## Implemented routes

All 24 requested routes render substantive, distinct HTML at build time:

| Group | Routes |
|---|---|
| Home | `/` |
| Products | `/products/zylforge-engineering/`, `/products/zylcode/`, `/products/zylforge-learn/` |
| Learning | `/learn/android/`, `/learn/ios/` |
| Services | `/services/`, `/services/fabrication-job-pack/`, `/services/bom-cut-list/` |
| Audience and developer | `/solutions/`, `/developers/` |
| Status and evidence | `/releases/`, `/roadmap/`, `/evidence/`, `/trust/`, `/limitations/` |
| Company | `/company/`, `/company/zylvex-technologies/` |
| Enquiries | `/contact/`, `/request-quote/` |
| Legal review notes | `/legal/privacy/`, `/legal/terms/`, `/legal/eula/` |
| Missing page | `/404/`, with generated `404.html` alias |

The homepage follows the requested 14-part order including navigation/footer. It presents the Engineering and ZylCode workflows, learning status, human-delivered service scope, audiences, evidence, trust, Academy, availability and final CTA. No fake solver numbers, certificates, prices, store badges, testimonials or production-ready labels are used.

## Components and build

- `apps/web/src/site/Layout.tsx`: native disclosure navigation, Escape/focus handling, theme selector, accessible logo fallback, structured footer.
- `apps/web/src/site/Home.tsx`: homepage sections, exact conceptual SVG geometry, workflow sequences and sample-labelled document outline.
- `apps/web/src/site/Intake.tsx` and `enquiry.ts`: labelled contact/quote/access forms; validation; copy/save/mail-client draft actions; preserved inputs. No endpoint is configured. An optional future same-origin adapter prepares submitting, confirmed acceptance, server-failure and network-failure states without interpreting server HTML.
- `apps/web/src/site/Media.tsx`: local/provider boundary diagram, explicit Android/iOS pending-capture frames and evidence-category illustrations.
- `apps/web/src/content`: typed page content and media provenance. The static page ledger is the route authority.
- `apps/web/src/entry-server.tsx`, `scripts/prerender.mjs`: React server rendering during build, followed by client hydration. No framework migration or runtime server dependency.
- `apps/web/src/styles/site.css`, `themes.css`: responsive semantic styles, focus treatment and reduced-motion support.
- `apps/web/vite.config.ts`: allowlisted development logo serving and correct local-preview HTTP 404. Server deployment settings are not changed.

Retired unused components, custom router, duplicate theme provider and old CSS were removed. They contained stale claims, fake numerical decorations or substitute-font logo reconstruction. `npm run build` checks the immutable asset baseline, type-checks, builds browser/SSR bundles and emits the static directory. `dist-ssr` is a local build intermediate; `dist` is the prospective static output. Unreviewed JPEGs are never copied into it.

Each route has a unique title/description, proposed HTTPS www canonical, Open Graph metadata and structured WebPage data. Publisher organization, product descriptions and breadcrumbs are included without offers, reviews or availability claims. The social image is local and sample-oriented. All pages remain `noindex,nofollow`; robots disallows crawling. The sitemap is generated for review. The [26-route legacy map](LEGACY_REDIRECT_MAP.md) remains a proposal; no redirects or PHP replacement were activated.

## Brand, themes and media

The [asset register](../brand/ASSET_REGISTER.md) records each exact SVG path, filename, use, provenance, SHA-256, scope, owner Haroon Ahmed Amin, approval date, production status and trademark status. Original live text and intrinsic gradients are preserved; no new logo effects, recolouring or substitute wordmark were applied. Full dark/light variants use their original Inter 900 and JetBrains Mono 600 faces; ordinary accessible text remains when fonts cannot load. The compact mark is square. Monochrome is restricted to its documented dark-ground internal review rendering because its original black mark is unsuitable on black currentColor/light ground.

The [inspection record](evidence/provisional-logo-inspection.json) and [render sheet](evidence/provisional-logo-review.png) show source security inspection and viewBox/text checks. The build guard verifies immutable SVG hashes and any present imported JPEGs. All 18 imported JPEGs remain unchanged and untracked; they are neither product evidence nor build dependencies. A fresh checkout does not require those JPEGs.

All eight website themes are explicitly provisional: ZylForge, Forge, Precision Light, Blueprint, Alloy, Field, Midnight and Ocean. Desktop supplies six source themes, Android six selectable source palettes, and iOS one adaptive palette; no shared canonical eight-theme system was found. The website uses five desktop-derived palettes, two Android-derived palettes and the provisional brand base. Aurora and the other Android themes are not silently claimed as equivalent. Surface mappings and lighter Android interaction colors are website contrast adaptations. They do not alter logo artwork or canonical brand authority.

The [media manifest source](../../apps/web/src/content/media-manifest.ts) and [review JSON](evidence/media-manifest.json) contain 14 entries with all required provenance fields. Prepared media includes the hero concept, seven-stage Engineering sequence, nine-stage ZylCode sequence, sample job-pack structure, local/provider diagram, evidence-category illustrations, social PNG and compact PNG icon derivative. Android and iOS frames clearly state that captures are pending. Genuine product captures/benchmarks and reviewed service samples are still required before claiming product evidence. The four provisional logos and all derived media remain private local-review material.

## Verification

Dependencies installed successfully with `npm ci` for the baseline and `npm install --save-dev @types/node@22 prettier@3 --no-audit --no-fund` for the Node configuration types and formatting tool. Node: 24.21.0. Locked Vite: 5.4.21. npm blocked esbuild's postinstall under its existing policy; no policy override was applied and builds succeeded. The website runtime gains no new production package.

| Check | Result / exact output artifact |
|---|---|
| `npm run build` | Passed; [complete output](evidence/IMPLEMENTATION_BUILD_2026-09-18.txt) |
| `npm run typecheck` | Passed; [output](evidence/TYPECHECK_OUTPUT_2026-09-18.txt) |
| `npm run test:static` | 3 tests passed: substantive routes/metadata, packaged media/fonts, internal links/assets; [output](evidence/STATIC_TEST_OUTPUT_2026-09-18.txt) |
| `npm run test:unit` | 4 tests passed against fake responses, covering successful HTTP plus PASS, rejection, malformed response, network failure and endpoint restriction; [output](evidence/UNIT_TEST_OUTPUT_2026-09-18.txt) |
| `npm run format:check` | Passed; [output](evidence/FORMAT_CHECK_OUTPUT_2026-09-18.txt). No ESLint configuration exists. |
| `npm run check:media` | Four SVG hashes/security/viewBoxes/accessibility checks and 18 present JPEG hashes passed. |
| `npm run test:browser` | Passed in isolated Microsoft Edge 153.0.4234.32; [JSON results](evidence/website-browser-checks.json), [command output](evidence/BROWSER_CHECK_OUTPUT_2026-09-18.txt) |
| `node scripts/verify-dev.cjs` | Development mode and direct HTML route passed without console/page errors; [results](evidence/development-checks.json) |
| `npm run check:docs` | Passed: six documents, required asset records, 28 claim rows and local document links; [output](evidence/DOCUMENT_CHECK_OUTPUT_2026-09-18.txt). |
| `git diff --check` | Passed before scoped commits. |

Browser coverage includes all 24 routes at 320, 360, 390, 430, 768, 1024, 1440 and 1920 pixels: **192 route/width combinations**. No horizontal overflow was observed. All eight themes switched and persisted after reload. Body, muted and button text token pairs exceed 4.5:1 in every theme; this is not a full accessibility certification. Keyboard disclosure open/close/focus, no-JS content/navigation, disabled no-JS forms, blocked storage, font failure fallback, reduced motion and useful HTTP 404 passed. No external requests, POSTs or unexpected browser errors occurred in the checked production flows.

The quote page passed 200% CSS zoom reflow. Native browser zoom, real assistive-technology review, physical Android/iOS devices and other browser engines are **Not yet verified**. Mail-client delivery, live server acceptance, spam controls and retention are **Not yet verified**. No success is shown from a mere local draft.

Screenshots: [desktop first screen](evidence/website-desktop-first-screen.png), [mobile first screen](evidence/website-mobile-first-screen.png), [full desktop](evidence/website-home-1440.png), [full mobile](evidence/website-home-390.png), [light theme](evidence/website-light-1440.png), [prepared quote draft](evidence/website-quote-draft.png), [200% CSS zoom](evidence/website-quote-css-zoom-200.png). These show this website only, not desktop/mobile product capability.

Performance evidence is limited to emitted bundle sizes in the build log. LCP, CLS, INP, Lighthouse scoring and field performance are **Not yet verified**. The stated targets remain targets. Fonts use local Latin subsets, and there is no autoplay or background animation.

During implementation, checks caught and resolved a JSX delimiter error, missing Node types, an ambiguous draft-field label, a test's absolute CSS URL resolution bug, and development hydration against an empty comment placeholder. The report does not count those failed attempts as passes. The [superseded failed build attempt](evidence/IMPLEMENTATION_BUILD_2026-09-17.txt) is retained separately from the passing build log.

## Release blockers and prerequisites

1. **Production asset approval NOT GRANTED; logos remain provisional.** Obtain approved canonical production artwork and its rights/provenance record before publication. Trademark clearance is **NOT VERIFIED**.
2. Review and approve final privacy/terms/EULA and operational contact details. Existing pages are implementation review notes, not legal approval.
3. Verify service capacity, accepted scope, turnaround rules, deliverable samples, prices and payment arrangements separately. The 48-hour name is not an automatic SLA.
4. Review a real enquiry endpoint, server validation/abuse controls, routing, retention and delivery before enabling server submissions. Public mailboxes have not been delivery-tested.
5. Complete native zoom/assistive-technology and target-browser/device review; measure performance under agreed conditions. Do not claim WCAG certification or Web Vitals results from token/reflow checks alone.
6. Obtain genuine versioned product captures and runtime/release evidence before adding positive capability or distribution claims.
7. Approve the provisional website theme mapping if it is to become canonical. Do not claim eight-theme cross-platform parity.
8. At a separately authorized deployment gate, validate cPanel DirectoryIndex, real HTTP 404, canonical host behavior, caching, PHP coexistence and legacy redirects. Inventory `/blog.html` before redirecting it. Remove indexing restrictions only with publication authorization.

## Commits, remote review and rollback

Commits created: `bfaa164` (audit reconciliation), `2b41ff1` (provisional SVG registration), `792f317` (website implementation), `76d89a8` (verification and artifacts). The accompanying documentation commit records this report and the local draft PR body. Only `feat/zylforge-web-v1` is eligible for push; no merge is authorized.

GitHub CLI 2.86.0 is present, but the read-only draft-PR lookup returned **HTTP 401: Bad credentials** on 2026-09-18. No login, token inspection or credential changes were attempted. Remote draft PR creation is unavailable with that CLI authentication. A [local draft PR body](DRAFT_PR_BODY.md) records the scope and blockers for later authenticated review. PR URL: not created. A noninteractive `git push --dry-run origin HEAD:refs/heads/feat/zylforge-web-v1` also failed because Git could not obtain a username with prompts disabled. **Branch not pushed.** No authentication changes were attempted.

Rollback for local review: retain original audit baseline `15c212a` and the scoped branch commits; revert specific website commits in a separate approved change if needed. Do not reset the original main checkout or destroy the owner's untracked JPEGs. No production rollback is necessary because nothing was deployed. A future deployment would need an independently verified backup and PHP/legacy-path preservation plan.

Exact next action: review this local candidate and its screenshots; complete the remaining manual/operational acceptance checks. Restore GitHub authentication outside this task if remote draft review is desired. Production publication remains blocked by asset approval and the release prerequisites above.
