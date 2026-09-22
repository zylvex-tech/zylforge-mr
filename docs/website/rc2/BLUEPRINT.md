# ZylForge Web Ecosystem Blueprint v4.0

**Date:** 21 September 2026
**Owner:** Zylvex Technologies Limited
**Authoritative implementation:** `C:\Projects\zylforge-web-build`
**Branch:** `feat/zylforge-web-v1`

## 1. Executive decision

Zylvex and ZylForge are separate but connected web properties.

- `zylvex.tech` remains the corporate and ecosystem website. Preserve its recognizable visual language and information density while correcting unsupported, inaccurate, stale or overstated claims.
- `zylforge.com` becomes the flagship commercial product website: products, services, learning, downloads, evidence, media, support and conversion.
- `docs.zylvex.tech` becomes the company/ecosystem documentation property.
- `docs.zylforge.com` becomes the extensive technical documentation property for ZylForge Engineering, ZylCode, ZylForge Learn, services, releases and developer interfaces.
- AERI remains a Zylvex initiative. It receives a meaningful presence on both appropriate sites without being misclassified as a ZylForge product.

The existing `zylforge-web-build` release candidate is the baseline. Do not replace it with the older Zylvex codebase or the drifting `zylforge-mr/apps/web` checkout.

## 2. Brand and visual relationship

ZylForge should feel unmistakably related to Zylvex, but more product-focused and interactive.

### Inherit from Zylvex

- dark, high-contrast industrial presentation;
- large editorial typography;
- restrained cyan/teal engineering accents;
- numbered sections and technical labels;
- grid lines, measured spacing and engineering-diagram motifs;
- full-width cinematic product sections;
- dense but ordered mega-navigation;
- evidence, documentation, gallery and downloads as first-class resources;
- confident Africa-led, global engineering identity.

### Improve for ZylForge

- retain the existing eight ZylForge themes;
- use richer genuine product media and demonstrations;
- add status-labelled product cards and workflows;
- provide clear commercial actions;
- give each pillar a distinct identity without fragmenting the brand;
- use accessible motion, keyboard navigation and responsive layouts;
- remove claims that are not supported by version-specific evidence.

Theme changes may alter colours, surfaces and visual accents. They must never change content, evidence, status or functionality.

## 3. Product and initiative model

| Name | Type | Website role | Launch treatment |
|---|---|---|---|
| ZylForge Engineering | Product | Desktop Engineering OS | Primary pillar |
| ZylCode | Product | AI-assisted software engineering and verification | Primary pillar |
| ZylForge Learn | Product family | Android and iOS engineering education | Primary pillar |
| ZylForge Services | Service line | Human-delivered engineering and fabrication documentation | Primary pillar and immediate revenue |
| ZylForge Pro | Plan/tier | Paid entitlement across eligible products | Pricing context only |
| ZylForge Pass | Future access layer | Identity, access and credentials | Roadmap |
| ZylForge Earn | Future opportunity layer | Work, rewards or contribution mechanisms | Roadmap |
| Marketplace | Future platform | Extensions, templates, content and services | Roadmap |
| ZylForge Cloud | Future hosted layer | Sync, collaboration and managed compute | Roadmap |
| AERI | Zylvex initiative | Education, inclusion, workshops and institutional programmes | Dedicated initiative cross-link |

## 4. Global navigation

### Primary navigation

`Products | Solutions | Services | Learn | Developers | Resources | Company`

### Persistent actions

- `Request a Job Pack`
- `Get ZylForge` (must lead to release/status information until a verified download exists)
- theme selector;
- search;
- AI assistant launcher.

### Mega-menu groups

**Products:** ZylForge Engineering, ZylCode, ZylForge Learn, Platform, Compare, Releases.
**Solutions:** Workshops, engineers, manufacturers, institutions, students, software teams.
**Services:** Fabrication Job Pack, BOM & Cut List, Fabrication Planning, Engineering Documentation, Request a Quote.
**Resources:** Documentation, Gallery, FAQ, Evidence, Roadmap, Downloads, Support.
**Company:** About ZylForge, Zylvex Technologies, AERI, Contact, Trust.

## 5. Complete ZylForge route architecture

### Core and discovery

| Route | Purpose | Primary CTA |
|---|---|---|
| `/` | Flagship homepage and four-pillar overview | Request a Job Pack / Explore products |
| `/products/` | Product family directory | Compare products |
| `/solutions/` | Audience and use-case directory | Choose a solution |
| `/services/` | Commercial services directory | Request a quote |
| `/learn/` | Learning hub | Explore learning paths |
| `/developers/` | Developer hub | Read documentation |
| `/resources/` | Documentation, media, evidence and support directory | Browse resources |
| `/search/` | Site-wide accessible search | Open result |

### Products

| Route | Required content |
|---|---|
| `/products/zylforge-engineering/` | Problem, users, desktop workflow, modules, platforms, formats, evidence, limitations, screenshots, film, releases, FAQ |
| `/products/zylforge-engineering/cad/` | Geometry/model workflow, verified operations, supported formats by release |
| `/products/zylforge-engineering/fea/` | Solver scope, validation evidence, limitations and responsible-use boundaries |
| `/products/zylforge-engineering/cam/` | Manufacturing preparation scope, machine/post boundaries and evidence |
| `/products/zylforge-engineering/drawings/` | Drawings, BOM, cut lists, reports and document outputs |
| `/products/zylforge-engineering/ai/` | AI assistant model, providers, permissions, evidence and human approval |
| `/products/zylcode/` | Independent ZylCode product overview and status |
| `/products/zylcode/workflow/` | Understand → Plan → Build → Run → Inspect → Repair → Verify → Evidence |
| `/products/zylcode/repository-intelligence/` | Current and planned repository understanding capabilities |
| `/products/zylcode/agents/` | Agent boundaries, tools, approvals and evidence ledger |
| `/products/zylforge-learn/` | Learn family comparison and mobile availability |
| `/products/platform/` | Local platform, daemon, MCP and future cloud boundary |
| `/products/compare/` | Product and service comparison |
| `/pricing/` | Available service prices/quotations and future software plans without invented prices |

### Solutions

`/solutions/workshops/`, `/solutions/engineers/`, `/solutions/manufacturers/`, `/solutions/software-teams/`, `/solutions/universities/`, `/solutions/students/`, `/solutions/government-programmes/`.

Each solution page must connect a real audience problem to one or more products/services, show a realistic workflow, state availability, include proof and end with one relevant action.

### Services and immediate revenue

| Route | Purpose |
|---|---|
| `/services/fabrication-job-pack/` | Flagship commercial offer |
| `/services/bom-cut-list/` | BOM and cut-list preparation |
| `/services/fabrication-planning/` | Sequence, materials, inspection and production planning |
| `/services/engineering-documentation/` | Drawings, reports and controlled documentation |
| `/services/how-it-works/` | Enquiry → review → quote → payment → work → client review → delivery |
| `/services/sample-deliverables/` | Redacted, approved examples labelled by status |
| `/request-quote/` | Working quotation intake |
| `/request-job-pack/` | Guided Job Pack configurator |

The forms must send through a commissioned backend and return a reference number. Until that backend is tested, retain the explicit draft-only disclosure.

### Learn and mobile apps

| Route | Purpose |
|---|---|
| `/learn/android/` | Android app features, requirements, real captures, release status and Play Store link when approved |
| `/learn/ios/` | iPhone/iPad features, requirements, real captures, TestFlight/App Store status |
| `/learn/paths/` | Learning-path directory |
| `/learn/courses/` | Course directory |
| `/learn/tools/` | Educational calculators, materials and engineering tools |
| `/learn/ai-tutor/` | Tutor scope, privacy, limitations and demo status |
| `/learn/institutions/` | Institution programme and pilot enquiries |
| `/learn/educators/` | Teaching use cases and resources |

Educational simulation must never be presented as validated desktop-kernel output.

### AERI

| Route | Purpose |
|---|---|
| `/aeri/` | ZylForge-facing AERI introduction with clear Zylvex ownership |
| `/aeri/programmes/` | Programme models for youth, girls, institutions and workshops |
| `/aeri/partners/` | Government, university, industry and NGO partnership routes |
| `/aeri/impact/` | Evidence-based results only; no invented impact numbers |
| `/aeri/apply/` | Expression of interest for learners/institutions/partners |

Canonical institutional information should live on `zylvex.tech/aeri/` or a future AERI property. ZylForge pages explain how the products and learning tools support delivery.

### Resources, trust and conversion

`/gallery/`, `/videos/`, `/case-studies/`, `/examples/`, `/faq/`, `/evidence/`, `/releases/`, `/downloads/`, `/roadmap/`, `/status/`, `/trust/`, `/security/`, `/privacy/`, `/limitations/`, `/support/`, `/contact/`, `/company/`, `/company/zylvex-technologies/`, `/company/team/`, `/legal/privacy/`, `/legal/terms/`, `/legal/eula/`, `/legal/cookies/`, `/accessibility/`, `/404/`.

## 6. Homepage composition

1. Header, search, theme and AI assistant.
2. Media-led hero: “Build software. Engineer the physical world.”
3. Clear availability strip: available services, verified development, previews and roadmap.
4. Four-pillar product/service selector.
5. ZylForge Engineering cinematic workflow.
6. ZylCode independent software-development workflow.
7. Learn section with Android and iOS device media.
8. Services section led by the Fabrication Job Pack.
9. Interactive requirement-to-evidence journey.
10. Verified capability explorer with status filters.
11. Product comparison.
12. Genuine media gallery preview.
13. AERI education and impact section.
14. Audience/industry routes.
15. Evidence and trust.
16. FAQ preview.
17. Port Harcourt contact and user-activated map.
18. Extensive footer with product, docs, support, company and legal links.

## 7. Documentation properties

### `docs.zylforge.com`

This is a separate documentation application sharing ZylForge tokens, themes, header identity and search infrastructure. It needs version selection, product selection, full-text search, table of contents, previous/next navigation, copyable code, edit/report links, print styles, responsive tables, anchors and status banners.

#### Documentation route tree

```text
/
/start/
/start/what-is-zylforge/
/start/system-requirements/
/start/install-desktop/
/start/first-project/
/engineering/
/engineering/concepts/
/engineering/workspaces/
/engineering/geometry/
/engineering/sketching/
/engineering/assemblies/
/engineering/materials/
/engineering/fea/
/engineering/cam/
/engineering/drawings/
/engineering/bom-cut-lists/
/engineering/reports/
/engineering/import-export/
/engineering/ai-assistant/
/engineering/troubleshooting/
/zylcode/
/zylcode/getting-started/
/zylcode/projects/
/zylcode/agents/
/zylcode/tools/
/zylcode/memory-evidence/
/zylcode/providers/
/zylcode/security/
/learn/
/learn/android/
/learn/ios/
/learn/content-model/
/learn/ai-tutor/
/learn/accessibility/
/services/
/services/job-pack-guide/
/services/input-checklist/
/services/deliverables/
/services/review-acceptance/
/developers/
/developers/mcp/
/developers/daemon/
/developers/local-api/
/developers/ipc/
/developers/file-formats/
/developers/schemas/
/developers/examples/
/developers/changelog/
/releases/
/releases/desktop/
/releases/android/
/releases/ios/
/evidence/
/evidence/claim-status/
/evidence/test-methods/
/evidence/known-limitations/
/security/
/privacy/
/support/
/support/faq/
/support/troubleshooting/
/support/report-a-bug/
/glossary/
```

Documentation must be generated from reviewed source and release manifests where practical. Never publish invented commands, APIs, file formats, supported platforms or engineering results.

### `docs.zylvex.tech`

Company-level documentation should cover the ecosystem, company principles, research boundaries, initiatives, governance, public technical decisions, AERI programme documentation, trust/security statements and links to each product’s canonical documentation. It must not duplicate product manuals.

## 8. AI website assistant

The website assistant is a navigation, product-information, documentation and enquiry assistant—not an engineering authority.

### Allowed in first release

- answer from approved website and documentation sources;
- cite the page or document supporting each substantive answer;
- help visitors choose Engineering, ZylCode, Learn or Services;
- guide users through Job Pack requirements;
- search FAQs, releases, documentation and limitations;
- collect a draft enquiry after consent;
- escalate to a human contact channel;
- identify when information is unavailable or unverified.

### Not allowed

- fabricate stress, safety-factor, machining, costing or certification results;
- claim a product is downloadable when it is not;
- accept confidential files before secure upload is commissioned;
- impersonate an engineer or provide safety approval;
- expose system prompts, secrets, internal repositories or private evidence;
- silently send messages or create accounts.

### Required controls

- visible “AI assistant” label;
- source links and product/status badges;
- privacy notice before collecting personal information;
- prompt-injection and content-boundary tests;
- abuse/rate controls;
- conversation reset and deletion;
- human escalation;
- fallback when model/provider is unavailable;
- analytics without storing sensitive engineering content by default.

## 9. Gallery, video and evidence media

Gallery filters: `All | Engineering | ZylCode | Android | iOS | Services | AERI | Documents | Videos | Concepts | Evidence`.

Each media record needs: title, product, type, real/concept classification, date, version/commit, caption, supported claim, limitation, alt text, rights/consent, approval and poster/thumbnail.

Priority media:

1. desktop workflow film and genuine screenshots;
2. geometry/import/export demonstrations;
3. FEA and CAM captures explicitly tied to validated test cases;
4. BOM, cut-list, drawing and report samples;
5. ZylCode project-to-evidence workflow;
6. Android real-device captures;
7. iOS simulator/device captures;
8. Job Pack samples and workshop photography;
9. AERI editorial/programme imagery;
10. labelled concept films for future products.

Generated media must be labelled **Concept** or **Editorial** and cannot be presented as runtime proof.

## 10. FAQ architecture

Create a searchable `/faq/` with categories: General, Engineering, ZylCode, Learn, Android, iOS, Services, Job Packs, Pricing, Accounts, AI, Data & Privacy, Releases, Institutions, AERI and Support.

Use accessible accordions, URL anchors, category filters and contextual FAQ subsets on product pages. FAQ structured data may describe only answers visibly rendered on the page.

## 11. Map and location

Display the approved address:

`74 KM 2 East West Road, Port Harcourt, Rivers State, Nigeria`

Use a privacy-conscious static map or neutral preview. Load Google Maps only after user action/consent. Verify the exact coordinates and marker before publication. Provide “Open in Google Maps” and text directions; the map must never be the only way to understand the location.

## 12. Email architecture

### Mailboxes to create first

| Address | Purpose | Handling |
|---|---|---|
| `hello@zylforge.com` | General enquiries | Shared inbox |
| `sales@zylforge.com` | Commercial and product enquiries | Shared inbox |
| `quotes@zylforge.com` | Job Pack and service quotations | Shared inbox or routed alias |
| `support@zylforge.com` | Product/help requests | Shared inbox/ticket destination |
| `privacy@zylforge.com` | Privacy and data requests | Restricted inbox |

### Useful aliases

| Address | Route to |
|---|---|
| `contact@zylforge.com` | `hello@zylforge.com` |
| `jobpacks@zylforge.com` | `quotes@zylforge.com` |
| `learn@zylforge.com` | `hello@zylforge.com` or education owner |
| `developers@zylforge.com` | `support@zylforge.com` |
| `partnerships@zylforge.com` | `sales@zylforge.com` |
| `security@zylforge.com` | restricted security contact |
| `legal@zylforge.com` | approved legal recipient |
| `press@zylforge.com` | approved marketing recipient |

AERI should use `aeri@zylvex.tech`, because AERI belongs to Zylvex. Corporate careers, investor and legal addresses may remain on `zylvex.tech` unless the request is specifically about ZylForge.

Use `forms@zylforge.com` or an equivalent non-public sender for automated receipts. Set the visitor address as `Reply-To`, never as the sending identity. Configure and verify SPF, DKIM and DMARC for `zylforge.com`; test inbound delivery, outbound delivery, spam placement, form acknowledgement, internal notification, failure handling and reference numbers.

## 13. Form and CRM behaviour

Forms required: general contact, quote, Job Pack, controlled product access, institution, AERI interest, partnership, media/press and support.

All forms require server-side validation, spam protection, consent text, privacy link, rate limits, durable storage or acknowledged delivery, unique reference number, internal routing, visitor receipt, honest error state and retention policy. Do not accept engineering files until secure upload, malware scanning, access controls, encryption and deletion policies are commissioned.

## 14. Claim correction programme for `zylvex.tech`

Preserve the site and visual system. Do not rewrite it into the ZylForge site.

1. Inventory every public claim and its route.
2. Classify each as verified, partially verified, planned, research, incorrect or obsolete.
3. Replace guarantees with scoped, version-specific statements.
4. Remove unsupported certification, performance, availability and delivery language.
5. Correct broken links, canonicals, sitemap entries, missing media and API-dependent forms.
6. Separate real product evidence from concept demonstrations.
7. Retain working corporate/ecosystem content and approved media.
8. Add links to canonical ZylForge pages and documentation instead of duplicating manuals.
9. Keep a redirect and content-ownership map.
10. Require review before deployment.

Known examples requiring review include guaranteed physical validity, instant continuous FEA, certified/verified manufacturing outputs, fixed performance reductions, air-gap guarantees, large module/agent claims, unsupported standards compliance and public release dates.

## 15. Technical scaffold

```text
apps/web/
  public/
    media/{engineering,zylcode,learn,services,aeri,evidence}/
  src/
    app/                 # route registry and composition
    components/
      ai-assistant/
      cards/
      comparison/
      faq/
      forms/
      gallery/
      map/
      media/
      navigation/
      status/
      themes/
      workflow/
    content/
      pages/
      faq/
      releases/
      claims/
      media/
      redirects/
    data/
      claims.ts
      media.ts
      navigation.ts
      products.ts
      routes.ts
    integrations/
      assistant/
      forms/
      maps/
      search/
    styles/
      tokens/
      themes/
    tests/
docs-site/
  content/{start,engineering,zylcode,learn,services,developers,releases,evidence,support}/
  src/{components,search,versioning}/
```

This is a conceptual scaffold. Codex must first map it to the existing Vite/React source and reuse established components rather than performing a destructive rewrite.

## 16. Delivery phases

### Phase 0 — Decisions and governance

- lock source of truth;
- reconcile logo hash/provenance;
- approve route and redirect registries;
- correct availability/status taxonomy;
- define content owners and email recipients.

### Phase 1 — Information architecture and content scaffold

- implement navigation and route registry;
- create templates for products, solutions, services, resources and docs;
- preserve eight themes;
- keep new pages honest and media-aware.

### Phase 2 — Flagship product experience

- complete homepage and four pillars;
- add Engineering, ZylCode, Android and iOS media;
- build gallery, FAQ, comparison, evidence and AERI sections;
- add map and accessible interactions.

### Phase 3 — Commercial operations

- create mailboxes and DNS authentication;
- commission backend forms and receipts;
- connect enquiry routing/CRM;
- complete Job Pack configurator;
- test end-to-end lead handling.

### Phase 4 — Documentation

- launch `docs.zylforge.com` content shell;
- migrate only verified material;
- add search, versioning, feedback and release linkage;
- create `docs.zylvex.tech` corporate/ecosystem documentation boundaries.

### Phase 5 — AI assistant

- ingest approved public sources;
- implement citations, status awareness and safe refusal;
- connect navigation and enquiry assistance;
- complete privacy, security and evaluation gates.

### Phase 6 — Release

- genuine media and brand approval;
- accessibility, browser, performance and SEO verification;
- legal/privacy/cookie review;
- staging, backup and rollback;
- production cutover without modifying unrelated products.

## 17. Acceptance gates

No production launch until:

- logo and trademark status are documented;
- claims match the current claim matrix;
- all primary routes and redirects pass;
- eight themes pass responsive and contrast checks;
- documentation search/navigation/version labels work;
- genuine media is distinguished from concepts;
- form email delivery and failure states are proven;
- SPF, DKIM and DMARC pass;
- map location is verified;
- AI assistant answers from approved sources with citations and safe boundaries;
- keyboard, focus, screen-reader structure and reduced motion are checked;
- canonical URLs, sitemap, robots and structured data are correct;
- staging backup and rollback are demonstrated.

Anything not executed must be reported as **Not yet verified**.
