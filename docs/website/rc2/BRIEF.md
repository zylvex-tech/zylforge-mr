# Codex Master Prompt — ZylForge Web RC2 Architecture and Scaffold

You are working in the isolated repository worktree:

```text
C:\Projects\zylforge-web-build
branch: feat/zylforge-web-v1
```

## Mission

Design and safely scaffold the next ZylForge website release. Preserve the visual DNA of `zylvex.tech`, retain the eight existing ZylForge themes, expand ZylForge into a complete flagship product/services/documentation website, and prepare—but do not falsely simulate—the production integrations for email, forms, AI assistance, maps, accounts, payments and downloads.

The four launch pillars are:

1. ZylForge Engineering
2. ZylCode
3. ZylForge Learn (Android and iOS)
4. ZylForge Services, led by the Fabrication Job Pack

AERI is a Zylvex initiative. It must be represented prominently and accurately, but not misclassified as a fifth ZylForge product.

## Authoritative inputs

Read before changing production code:

- `docs/website/WEBSITE_IMPLEMENTATION_BASELINE_2026-09-17.md`
- `docs/website/PUBLIC_CLAIM_MATRIX.md`
- `docs/website/LEGACY_REDIRECT_MAP.md`
- `docs/website/ZYLFORGE_WEB_V1_IMPLEMENTATION_REPORT.md`
- `docs/website/DRAFT_PR_BODY.md`
- the current `apps/web` source, tests and asset manifests;
- current brand asset register and approved/provisional status;
- the supplied `ZYLFORGE_WEB_ECOSYSTEM_BLUEPRINT_V4_2026-09-21.md`;
- relevant source material in `C:\Projects\zylvex-website`, `C:\Projects\zylforge-mr`, the ZylCode repository, Android and iOS sources.

Treat `C:\Projects\zylvex-website` as a content and visual reference, not as code to merge wholesale. Do not change it during this task.

## Non-negotiable safety rules

1. Inspect and report `pwd`, branch, HEAD, worktree status and remote before editing.
2. Stop if the worktree is not the named isolated branch or contains unexpected changes.
3. Preserve user work. Never reset, clean, overwrite or delete unrelated files.
4. Do not deploy, publish, merge or modify DNS/cPanel.
5. Do not disable media-integrity, claim, test or accessibility gates.
6. Do not claim that a product, download, backend, email, map, account, payment, AI provider or mobile release works unless tested evidence proves it.
7. Do not present generated concept media as a real screenshot or runtime result.
8. Do not invent prices, release dates, certifications, supported formats, performance results or standards compliance.
9. Do not copy secret values, credentials, private customer data or confidential engineering files.
10. Commit only reviewed, task-related files in logical commits. Do not push unless explicitly authorized.

## Stage 1 — Reconcile architecture before implementation

Produce `docs/website/ZYLFORGE_RC2_GAP_AND_PAGE_MATRIX.md` containing:

- every current registered route;
- every required route from the v4 blueprint;
- keep, revise, add, redirect or defer decision;
- owning pillar;
- audience and user task;
- required sections;
- CTA;
- evidence/claim dependencies;
- media required and its classification;
- form/integration dependencies;
- SEO metadata requirements;
- implementation priority and acceptance test.

Also produce:

- `docs/website/ZYLFORGE_RC2_CONTENT_OWNERSHIP_MAP.md` distinguishing `zylvex.tech`, `zylforge.com`, `docs.zylvex.tech` and `docs.zylforge.com`;
- `docs/website/ZYLFORGE_RC2_MEDIA_SHOT_LIST.md` for desktop, ZylCode, Android, iOS, services, AERI, gallery and video;
- `docs/website/ZYLFORGE_RC2_EMAIL_FORM_MAP.md` mapping each form to recipient, acknowledgement, data fields, consent, failure behaviour and backend dependency;
- an updated route/redirect registry proposal.

Do not begin broad page implementation until these documents are internally consistent and the build baseline is reverified.

## Stage 2 — Scaffold the route and content system

Implement the approved information architecture using the existing React/Vite/static-prerender approach. Reuse and extend established components. Do not perform a framework rewrite.

Required top-level navigation:

```text
Products | Solutions | Services | Learn | Developers | Resources | Company
```

Required persistent actions:

```text
Request a Job Pack | Get ZylForge | Search | Theme | AI Assistant
```

Create scalable page templates/data models for:

- product pages;
- product capability detail pages;
- solution pages;
- service pages;
- Learn/mobile pages;
- AERI pages;
- gallery/media records;
- FAQ records;
- releases and evidence;
- documentation entry points;
- forms and map fallbacks.

Implement the routes in phased groups. If content or evidence is missing, create an explicit reviewed placeholder with status and acquisition requirement—not marketing filler.

## Stage 3 — Homepage and pillar experiences

Build the homepage composition defined in the blueprint. It must make the four pillars clear within the first two meaningful sections and visibly distinguish:

- Available Service;
- Verified Development;
- Beta;
- Preview;
- Planned;
- Research;
- Unverified.

Create full product experiences for Engineering, ZylCode and Learn, plus a commercial Services journey. Customer-facing content should be confident and useful; detailed forensic language belongs on Evidence, Releases, Trust and Limitations pages.

## Stage 4 — Gallery, FAQ, AERI, map and interaction

Implement:

- filterable gallery with provenance/status metadata and accessible lightbox;
- searchable categorized FAQ with accessible accordions and deep links;
- AERI introduction, programmes, partners, impact-evidence and expression-of-interest pages;
- text address plus privacy-conscious static map preview and user-activated external/Google map behaviour;
- product comparison;
- workflow explorer;
- capability/status filters;
- release timeline;
- Job Pack configurator shell;
- correct keyboard, focus, mobile, reduced-motion, error and empty states.

Use the approved address only after verifying the intended map coordinates:

```text
74 KM 2 East West Road, Port Harcourt, Rivers State, Nigeria
```

## Stage 5 — Documentation scaffold

Create a production-oriented plan and scaffold for `docs.zylforge.com` without inventing technical documentation. It must support:

- product and version selectors;
- full-text search;
- left navigation and on-page table of contents;
- previous/next navigation;
- anchors and copyable code;
- status/version banners;
- responsive tables and print styles;
- feedback/report links;
- documentation for Engineering, ZylCode, Learn, Services, Developers, Releases, Evidence, Security, Privacy, Support and Glossary.

Create a boundary document for `docs.zylvex.tech`: company/ecosystem, research, governance, AERI and public technical decisions. Do not duplicate detailed ZylForge manuals there.

If a second application is architecturally premature, implement documentation-ready routing/content schemas inside the present project and document the extraction path. Do not create competing sources of truth.

## Stage 6 — AI assistant foundation

Implement only a safe, visibly labelled assistant shell unless a reviewed backend/provider is already commissioned.

The assistant must:

- answer from approved public content and docs;
- cite its sources;
- understand product/status distinctions;
- guide product/service selection;
- guide Job Pack preparation;
- disclose uncertainty and unavailable information;
- support human escalation;
- refuse engineering certification, fabricated analysis and unsupported availability claims.

Do not recreate the old website’s keyword-based fake engineering results or simulated verification narrative.

Document provider boundary, retrieval source registry, privacy, retention, rate limiting, prompt-injection controls, outage behaviour and evaluation cases before enabling network calls.

## Stage 7 — Email and forms

Prepare the website for these addresses:

```text
hello@zylforge.com
sales@zylforge.com
quotes@zylforge.com
support@zylforge.com
privacy@zylforge.com
aeri@zylvex.tech
```

Useful aliases include `contact`, `jobpacks`, `learn`, `developers`, `partnerships`, `security`, `legal` and `press` at `zylforge.com`.

Until a backend is configured and tested, keep forms in truthful draft mode. Do not show “sent” or “received.” Define a provider-neutral interface for server submission, internal routing, visitor acknowledgement, unique references, validation, spam/rate controls and failure states. Do not accept uploads in this stage.

## Stage 8 — Media handling

Create exact media slots, aspect ratios, poster requirements, alt-text fields and filenames. Use real captures where evidence exists. Generated artwork must be labelled Concept or Editorial.

Do not generate fake UI screenshots. For missing media, create a shot-list record and a visually restrained placeholder that states what must be captured. Preserve asset hashes and registers.

## Stage 9 — Verification

Run and record:

- clean dependency install using the locked manifest where appropriate;
- build and TypeScript;
- formatting/linting available to this app;
- unit and static/document checks;
- all routes and redirects;
- internal links and asset references;
- every theme at representative desktop, tablet and mobile widths;
- keyboard navigation, focus trapping/restoration and skip links;
- reduced motion and contrast checks;
- gallery, FAQ, comparison, filters, configurator and map fallback;
- prerender metadata, canonicals, sitemap, robots and structured data;
- browser console/runtime errors;
- bundle/performance observations.

Do not report unrun checks as passed.

## Required final report

Return:

1. baseline and repository state;
2. audit/gap conclusions;
3. architecture and route decisions;
4. files created/changed;
5. pages implemented versus scaffolded/deferred;
6. media used, provenance and missing shot list;
7. form/email/AI/map status;
8. commands and test results with failures preserved;
9. claim/status discrepancies resolved or remaining;
10. accessibility/SEO/performance observations;
11. commits created;
12. blockers and exact next action.

Stop and request a decision if a missing brand approval, conflicting claim, unavailable evidence, destructive migration or integration credential would materially change the result.
