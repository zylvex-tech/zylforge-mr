# ZylForge website requirements and delivery plan

**Working document — 22 September 2026**

**Project root:** `C:\Projects\zylforge-web-build`

**Target property:** `zylforge.com`; technical documentation is currently routed under `/docs/` and may later move to `docs.zylforge.com`.
**Status:** Local review. This document specifies the intended site; it does not approve product capabilities, artwork, service terms or publication.

## 1. Purpose and current baseline

ZylForge needs an extensive, original product website for its Engineering, ZylCode, Learn and human-delivered Services pillars. It must help a visitor understand the work, inspect evidence and limitations, learn useful material, and take an honest next step. AERI is a Zylvex Technologies Limited initiative, not a fifth product pillar. The website must be related to the Zylvex corporate identity while retaining a distinct ZylForge product experience.

The local build currently prerenders **98 routes: 97 sitemap routes and a 404 page**. Route existence is not content completion. The homepage, Services hub, Job Pack draft flow, Learn hub and four worked lessons have substantive first passes. The main Engineering page now has a deeper first-pass narrative, and its five capability pages were rewritten to six sections each. Most capability, solution, AERI and resource detail routes remain brief outlines.

**Correction, 25 September 2026.** This document previously recorded 143 routes and 63 `/docs/` topic routes. Those 63 routes were a single template with the route name substituted, so they were withdrawn from the route table and replaced by 17 documentation articles drawn from `src/content/docs-articles.ts`, each with topic-specific structure. `src/content/documentationPages.ts` (63 entries, 1,390 lines) is now dead code and is scheduled for deletion. A further 47 articles are authored in `docs-articles.ts` but not routed: 31 are written (26 `CONCEPT`, 5 `PLANNED`) and 16 are correctly held back (9 `SCAFFOLD`, 7 `BLOCKED`). Section 8 below still lists the full intended 63-topic architecture as the target; **46 of those topics are not currently built.** Publishing a written article requires adding its slug to `PUBLISHED_DOC_SLUGS`.

Four generated concept illustrations are placed for Engineering, Learn, Services and AERI. Genuine product captures remain to be acquired. The site is not deployed or indexed.

**Source hierarchy:** `docs/brand/BRAND.md` governs identity; `docs/website/PUBLIC_CLAIM_MATRIX.md` governs public capability wording; `docs/website/rc2/BLUEPRINT.md` governs the approved architecture; this document is the practical page and media completion brief. If a claim lacks version-specific evidence, state the limit or leave the content unpublished.

## 2. Definition of a finished page

Every public page needs a clear audience and question, an original answer with useful detail, current scope/status, an appropriate next action, accessible media with provenance, related-page links, unique title and description, and a mobile layout. A route containing a hero and three generic paragraphs is **scaffold**, not finished. Product claims require a named release/build and source, test and runtime evidence. Examples must say when they are illustrative. Real client work requires approval, rights and redaction. A page may be complete as an honest status page even when its product is not released.

Documentation has a higher bar: supported product/version/platform; prerequisites; exact steps; expected result; failure cases; limitations; source/reviewer; and a date for the content review. Educational lessons need a concept, worked example with units, practice, answer/check, misconceptions and boundaries. Legal pages need owner/legal review. No invented certification, solver accuracy, machine readiness, availability, client results, prices or release dates.

**Owner decision, 25 September 2026 — the depth floor.** Every public route carries **at least 2,000 words of visible text inside `<main>`**. Three routes are exempt by this decision, and the exemption is recorded in the gate itself rather than left implicit: `/404/` (a not-found page is a signpost, not an article), and the two product pages `/products/zylforge-engineering/` and `/products/zylcode/`, whose status is being revised directly by the owner.

The floor is a **proxy for substance, not a substitute for it.** It does not repeal the paragraph above: padding a page to reach the count is still a defect, and a route that meets 2,000 words by restating its own hero in eight sections has not become finished. The floor is measured by `npm run check:depth`, which reads the built HTML rather than the content modules — text authored into a field the renderer ignores does not count, and that is the point of measuring it that way.

The floor also creates an obligation that runs the other way. A longer page has more room to overclaim, so the depth pass must **not** raise the confidence of any page. Every deepened route keeps a closing section stating what it does not establish, and the claim sweep in §3 continues to apply unchanged.

## 3. Global experience requirements

- **Identity and navigation:** ZylForge — Engineering OS by Zylvex Technologies; primary navigation `Products | Solutions | Services | Learn | Developers | Resources | Company`; persistent Job Pack, release/access, search, theme and assistant actions. The logo must use reviewed source artwork, not a newly generated wordmark.
- **Interaction:** Keyboard-operable menus and disclosures, visible focus, skip link, meaningful breadcrumbs, accessible search/filter states, useful 404, no dead CTAs, reduced-motion behavior, mobile and 200% zoom reflow.
- **Honest status:** Development, preview and planned states must be visible beside the relevant claim. A page, build or source file does not imply a released capability. Themes cannot change status.
- **Forms:** Current forms prepare local drafts and allow a user-initiated email draft. No submission, order, payment, upload, acceptance reference or delivery timer is implied. A live endpoint needs a reviewed server contract, consent, spam/rate controls, retention policy, mailbox verification and failure handling.
- **Assistant:** Until a reviewed provider and retrieval boundary exist, the assistant is a source-finding shell. It must cite approved pages, admit uncertainty and avoid certifying designs or inventing engineering results.
- **Media:** Every published asset needs a ledger entry, classification, rights/consent, date, source/version, alt text/caption and limitation. Generated art is labelled **Concept** or **Editorial**. Only actual captured runtime may appear as a product screenshot. Videos need posters, controls, transcripts/captions where meaningful, and reduced-motion treatment.
- **Findability:** Unique metadata, canonical URLs, semantic headings, internal links, sitemap, useful search, and structured data only for facts actually established. Keep `noindex` until publication gates pass.
- **Performance and quality:** Static-first rendering, image dimensions and appropriate formats, lazy loading below the fold, keyboard/no-JS fallbacks, automated link/asset/metadata checks, browser checks at mobile/tablet/desktop widths, and manual assistive-technology review before launch.

## 4. Media register used by the page matrix

| Code | Required media | Source and publication rule |
|---|---|
| **C-ENG** | Engineering concept illustration, responsive crop | Generated editorial image already placed; label as concept, never a product output. |
| **C-LEARN** | Measurement/learning concept illustration | Generated editorial image already placed; no claim of app runtime or approved measurement. |
| **C-SVC** | Fabrication planning concept illustration | Generated editorial image already placed; not a customer document or delivered service. |
| **C-AERI** | Learning workbench concept illustration | Generated editorial image already placed; not an event/participant/impact record. |
| **R-DESK** | Installed desktop workbench, modelling, report/BOM and version captures | Genuine runtime only; record build, platform, date, workflow, limits and consent. Highest-priority missing media. |
| **R-ZC** | ZylCode project-to-evidence runtime sequence | Genuine runtime only if a product build exists; otherwise use a labelled workflow diagram. |
| **R-AND / R-IOS** | Android and signed iOS device/simulator learning captures | Genuine runtime with build/device/version; no store badge without a verified listing. |
| **S-PACK** | Reviewable sample Job Pack pages | Approved, redacted real sample or explicitly labelled illustrative sample; include revision, units and assumptions, never fake approval. |
| **R-SHOP** | Workshop/process and location photographs | Real photographs with location/context and rights clearance; never relabel a generated scene as a facility. |
| **R-AERI** | Programme/event photographs and outcome evidence | Consent, event/date and attributable evidence required; no invented attendance or impact. |
| **D-WORK / D-BOUND** | Original workflow and data-boundary diagrams | Explicitly conceptual until tied to a verified build; text alternative required. |
| **V-EDITORIAL** | Homepage/editorial or product story films | Poster, sound-free default, controls, captions/transcript as needed; no fake UI or client work. |
| **R-EVID** | Release logs, test artifacts, version captures and evidence thumbnails | Link to reproducible, scoped records. Never use a decorative visual as proof. |
| **OG** | Social preview artwork | Approved identity and route-specific title, no invented interface/results. |
| **NONE** | Text, tables or structured UI are better | Do not add filler imagery. |

Media codes are requirements, not assertions that the asset is available. Details and acquisition order live in `docs/website/MEDIA_ACQUISITION_CHECKLIST.md`, `docs/website/MEDIA_PRODUCTION_BRIEF.md` and `docs/website/ZYLFORGE_RC2_MEDIA_SHOT_LIST.md`.

## 5. Page requirements: product and discovery

The table names **every current non-documentation route**. “Content” is the minimum editorial scope; “Media” identifies planned slots and may remain an honest labelled placeholder until acquired.

| Route | Required information and visitor outcome | Media |
|---|---|---|
| `/` | Four-pillar proposition, who it serves, distinct product/service statuses, workflow, evidence, Learn, AERI context and clear Job Pack/product actions. | C-ENG, C-LEARN, C-SVC, C-AERI, V-EDITORIAL; replace product-proof slots with R-DESK/R-AND only when acquired. |
| `/products/` | Product-family directory: Engineering, ZylCode, Learn, Platform; audience, status, comparison and next links. | Four labelled editorial tiles; R-DESK/R-ZC/R-AND only when genuine. |
| `/products/zylforge-engineering/` | Purpose, audience, requirement-to-review workflow, concrete illustrative scenario, five directions, access/release limits and enquiry. Current first-pass content exists; complete with build-specific proof and FAQ later. | C-ENG now; R-DESK and product film when verified. |
| `/products/zylforge-engineering/cad/` | Geometry tasks, supported operations/formats by release, input/output example, failure/precision limits and verification method. | R-DESK modelling sequence; D-WORK until verified. |
| `/products/zylforge-engineering/fea/` | Analysis setup, loads, constraints, mesh, convergence, benchmark scope, interpretation and responsible-use limits. | R-DESK and R-EVID benchmarks; no fabricated colour plots. |
| `/products/zylforge-engineering/cam/` | Stock/setup, toolpath and post-processing boundary, target machine/simulator review, safety responsibilities. | R-DESK verified workflow; R-SHOP where cleared. |
| `/products/zylforge-engineering/drawings/` | Drawing revisions, dimensions, BOM, cut lists, reports, export scope and reviewer handoff. | R-DESK genuine output; S-PACK for document relationship. |
| `/products/zylforge-engineering/ai/` | Introduce ZylMind, provider/permission boundaries, proposed vs validated output, approval and privacy. | D-BOUND; genuine runtime only after provider verification. |
| `/products/zylcode/` | Independent product purpose, project-to-evidence workflow, intended users, actual development/release status, limitations and access. | D-WORK now; R-ZC and film only after captured journey. |
| `/products/zylcode/workflow/` | Understand → plan → build → run → inspect → repair → verify → evidence, with sample artifacts and human checkpoints. | D-WORK; R-ZC when genuine. |
| `/products/zylcode/repository-intelligence/` | Repository context, provenance, scope and privacy, example questions and unsupported claims. | D-WORK; R-ZC if verified. |
| `/products/zylcode/agents/` | Agent roles, permissions, tool boundaries, failure/rollback, evidence and human review. | D-BOUND; real sequence R-ZC when verified. |
| `/products/platform/` | Planned local/remote platform relationship, daemon/MCP/cloud boundaries, status and developer links. | D-BOUND; no fake architecture certification. |
| `/products/zylforge-learn/` | Learn workspace vs Academy distinction, Android/iOS status, learning approach, curriculum and access. | C-LEARN; R-AND/R-IOS when captured. |
| `/products/compare/` | Side-by-side audience, job, status, platform, evidence and next action for each pillar; no fabricated feature parity. | NONE; accessible comparison table. |
| `/pricing/` | Explain quote-led Services and unverified product entitlements; show actual prices only after approval. | NONE. |
| `/solutions/` | Route visitors by work and role to appropriate product/service, with current status and evidence. | Editorial role images only with provenance; D-WORK preferable. |
| `/solutions/workshops/` | Brief-to-BOM/cut-list workflow, required inputs, human approval, service path and realistic output. | C-SVC; S-PACK/R-SHOP once approved. |
| `/solutions/engineers/` | Requirements, geometry, analysis/drawing review and evidence by build. | C-ENG; R-DESK when genuine. |
| `/solutions/manufacturers/` | Manufacturing preparation, revision control, material/quantity handoff and machine-specific limits. | C-SVC; R-SHOP/S-PACK once approved. |
| `/solutions/software-teams/` | Project-to-evidence software workflow, permissions, CI/run evidence and ZylCode status. | D-WORK; R-ZC if verified. |
| `/solutions/universities/` | Learning outcomes, pilot scope, educator needs, accessibility and institution enquiry. | C-LEARN; R-AND/R-AERI when appropriate and approved. |
| `/solutions/students/` | Start paths, three available worked lessons, practice approach and platform boundaries. | C-LEARN; real learning capture later. |
| `/solutions/government-programmes/` | Programme scope, procurement/participation questions, measured outcomes and AERI relationship; no invented partners. | C-AERI; R-AERI only with consent/evidence. |
| `/search/` | Search scope, query, results, empty state, status labels and source links; no private-project search claim. | NONE. |

## 6. Page requirements: Services and Learn

| Route | Required information and visitor outcome | Media |
|---|---|---|
| `/services/` | Service directory, four-stage enquiry/review/agreement/delivery process, offer boundaries and Job Pack action. Substantive first pass exists. | C-SVC; R-SHOP/S-PACK when approved. |
| `/services/fabrication-job-pack/` | Job Pack purpose, inputs, possible sections, revision/acceptance responsibilities, conditional turnaround and commercial boundary. | C-SVC now; S-PACK required for real sample. |
| `/services/bom-cut-list/` | Drawing revision, units, parts/quantities, stock, allowances, checks, procurement boundary and request action. | S-PACK; C-SVC editorial. |
| `/services/fabrication-planning/` | Sequence planning, process assumptions, tooling/inspection questions and deliverable review. | D-WORK; R-SHOP when real and cleared. |
| `/services/engineering-documentation/` | Drawings, reports, revision register, assumptions and customer review/acceptance. | S-PACK. |
| `/services/how-it-works/` | Detailed enquiry → human review → quote/terms → work → revision/acceptance sequence; define when any turnaround starts. | D-WORK. |
| `/services/sample-deliverables/` | Annotated sample sections, what each contains, omissions and how to review; no invented production quantities. | S-PACK. |
| `/request-job-pack/` | Guided brief for source drawing, units, material, quantity, date and desired documents; clear draft-only behavior. Form first pass exists. | NONE; form UI and optional S-PACK example. |
| `/request-quote/` | Scope/currency/contact draft, validation and no-commitment explanation. | NONE. |
| `/learn/` | Original Learn promise, available lessons, curriculum map, platform status and educator path. Substantive first pass exists. | C-LEARN; R-AND/R-IOS later. |
| `/learn/paths/` | Eight tracks, sequence, prerequisites and clear published-vs-planned lesson status. | D-WORK or simple curriculum diagram. |
| `/learn/foundations/units-and-estimation/` | Units/volume/mass worked example, assumptions, practice, answer and checks. Existing complete first-pass lesson. | Original dimension diagram; no product-proof imagery required. |
| `/learn/foundations/coordinates-and-clearance/` | Coordinate datum, plate/hole edge-distance calculation, second case and practice/check. Existing complete first-pass lesson. | Original labelled plate diagram. |
| `/learn/foundations/mass-and-weight/` | Kilograms vs newtons, worked conversion, proportional check, practice and limits. Existing complete first-pass lesson. | Original force/quantity diagram. |
| `/learn/courses/` | Course catalogue with real lesson/module counts, prerequisites, learning outcomes and progress only when implemented; otherwise honest roadmap. | C-LEARN; lesson thumbnails generated as editorial, never fake app screens. |
| `/learn/tools/` | Educational tools, Android/iOS differences, accessibility and calculation/validation boundary. | R-AND/R-IOS when genuine; D-WORK meanwhile. |
| `/learn/ai-tutor/` | Tutor scope, source/citation method, provider dependence, privacy, wrong-answer handling and human review. | D-BOUND; genuine tutor capture only if verified. |
| `/learn/institutions/` | Pilot objectives, audience, device/access requirements, data/consent, evaluation and enquiry. | R-AERI or real institution media with consent; C-LEARN editorial. |
| `/learn/educators/` | Lesson use, facilitator notes, answer checking, accessibility and class feedback; no invented classroom deployment. | Original teaching diagrams; real class photo only with consent. |
| `/learn/android/` | Actual build scope, bundled lessons, educational geometry, device requirements, availability and limitations. | R-AND required; current capture slot stays labelled pending. |
| `/learn/ios/` | SwiftUI direction, verified build/device scope, availability and distribution status. | R-IOS required; current capture slot stays labelled pending. |

## 7. Page requirements: AERI, resources, trust and company

| Route | Required information and visitor outcome | Media |
|---|---|---|
| `/aeri/` | Zylvex initiative purpose, audience, proposed programmes, participation paths and evidence boundaries. | C-AERI now; R-AERI after real activity. |
| `/aeri/programmes/` | Each actual/proposed programme, eligibility, location, format, learning goals and status. | C-AERI; R-AERI only for real programmes. |
| `/aeri/partners/` | Institution/industry/government roles, proposed collaboration process, governance and enquiry. | NONE or approved partner marks only with written rights. |
| `/aeri/impact/` | Method for counting participation/outcomes, date ranges and source records; publish numbers only when audited. | R-AERI/R-EVID; no invented charts. |
| `/aeri/apply/` | Role-specific expression of interest, criteria, privacy, draft/submit status and response expectations. | NONE. |
| `/resources/` | Resource directory linking docs, gallery, examples, releases, evidence, support and FAQ. | Editorial thumbnails drawn from registered assets. |
| `/gallery/` | Filterable media by product/type/status; per-item provenance, caption, limitation, accessible lightbox. | Registered assets only. |
| `/videos/` | Film index with poster, purpose, transcript/captions, controls and editorial/product classification. | V-EDITORIAL; real runtime film only with evidence. |
| `/case-studies/` | Approved customer problem, scope, method, measured result, limitations, consent and date; show “none published” until approved. | Real approved customer images/results only. |
| `/examples/` | Clearly labelled educational/illustrative examples with inputs, steps, expected outputs and boundaries. | Original diagrams/S-PACK as appropriate. |
| `/faq/` | Searchable topic categories, direct answers, source/status links and accessible accordions. | NONE. |
| `/assistant/` | Source-finder capabilities/limits, cited answers, uncertainty, escalation and privacy. | NONE; do not fabricate a model conversation. |
| `/downloads/` | Product/build/platform/version, checksum, instructions and limitations only for verified distributions; otherwise status links. | R-EVID release artifacts; approved icons. |
| `/releases/` | Per-product release status, version/date/platform, evidence and known issues. | R-EVID. |
| `/roadmap/` | Planned directions, dependencies, uncertainty and last review date; no dates without commitment. | D-WORK optional. |
| `/status/` | Current service/product status, dated incidents/maintenance only if monitored, links to releases. | NONE. |
| `/evidence/` | Evidence types, source→test→runtime distinction, review scope and how to inspect an actual record. | R-EVID; conceptual evidence icons clearly labelled. |
| `/trust/` | Data/provider/local boundaries, approval roles, scope of verified claims and links to security/privacy. | D-BOUND. |
| `/limitations/` | Product-by-product known limitations, affected versions and safe next steps. | NONE. |
| `/security/` | Threat/reporting contact, actual controls by scope, disclosure process and dated policy. | D-BOUND, only if it clarifies a verified architecture. |
| `/privacy/` | Plain-language privacy summary with data categories, forms, provider boundaries, retention and policy link. | NONE. |
| `/support/` | Contact channels, product/version info to include, troubleshooting and response scope. | NONE. |
| `/developers/` | Integration entrypoint, supported vs planned interfaces, versioning, examples and docs links. | D-BOUND/R-EVID if verified. |
| `/company/` | Product/parent distinction, mission, origin and links to people/AERI/contact. | Approved identity and real company photography if cleared. |
| `/company/zylvex-technologies/` | Parent company identity, legal/public facts, portfolio relationship and corporate contact. | Approved parent artwork; no private registration documents. |
| `/company/team/` | Named roles and biographies only with consent/approval; current responsible contacts if approved. | Real portraits only with consent. |
| `/contact/` | Public contact methods, purpose-specific routes, draft-only form and verified location information. | R-SHOP location photo only if cleared; map only after coordinates verified. |
| `/legal/privacy/` | Reviewed privacy policy: controller, data categories, purposes, retention, rights, processors and contact. | NONE. |
| `/legal/terms/` | Reviewed website/product terms, scope, jurisdiction, changes and contact. | NONE. |
| `/legal/eula/` | Versioned licence terms only when legal owner approves relevant product distribution. | NONE. |
| `/legal/cookies/` | Actual cookie/storage inventory and choices matched to implementation. | NONE. |
| `/accessibility/` | Accessibility approach, verified scope, known gaps, feedback path and last review date. | NONE. |
| `/404/` | Helpful missing-page explanation, search, primary routes and correct HTTP status. | NONE. |

## 8. Documentation requirements — the index and all 63 topic routes

The `/docs/` routes are a content architecture, not published instructions. Each page must implement the documentation standard in section 2, with a product/version selector where relevant, left navigation, table of contents, stable anchors, previous/next links, search, print styles and a feedback route. **Media for every technical procedure must come from the same verified product version as the steps.** Diagrams may be original and conceptual, but may not impersonate a runtime screen. Code/API examples require a runnable, versioned contract. Until these prerequisites are met, the existing scaffold must remain labelled as such.

| Route | Required topic-specific information | Media/evidence |
|---|---|---|
| `/docs/` | Documentation home, product/version selector, topic map, status and search. | NONE; product marks only if reviewed. |
| `/docs/start/` | Start-here sequence, supported platforms and paths by user goal. | D-WORK; verified release links. |
| `/docs/start/what-is-zylforge/` | Product/workspace relationships and what is currently available. | D-WORK; current status record. |
| `/docs/start/system-requirements/` | Tested OS, hardware, storage, network/provider dependencies by release. | R-EVID test matrix. |
| `/docs/start/install-desktop/` | Download verification, install, first launch, failure/recovery, uninstall by version. | R-DESK install captures; signed artifact evidence. |
| `/docs/start/first-project/` | Exact first-project steps, sample inputs, expected result and safe rollback. | R-DESK same-version sequence and downloadable approved sample. |
| `/docs/engineering/` | Engineering documentation map, supported build and conceptual workflow. | D-WORK; R-DESK. |
| `/docs/engineering/concepts/` | Units, coordinates, model entities, revisions and evidence vocabulary. | Original technical diagrams. |
| `/docs/engineering/workspaces/` | The nine named workspaces, actual availability and navigation by release. | R-DESK same-version captures. |
| `/docs/engineering/geometry/` | Verified geometry operations, inputs/outputs, precision and failure examples. | R-DESK; test artifacts. |
| `/docs/engineering/sketching/` | Sketch creation, dimensions/constraints, edit and failure workflow if implemented. | R-DESK step captures. |
| `/docs/engineering/assemblies/` | Components, transforms, mates/interfaces, updates and known limits by build. | R-DESK assembly example. |
| `/docs/engineering/materials/` | Material source, units, assignment, uncertainty and analysis dependencies. | R-DESK; source-data citation. |
| `/docs/engineering/fea/` | Model setup, mesh, loads, constraints, solve, convergence, benchmarks and interpretation. | R-EVID benchmarks plus R-DESK; no generated result plots. |
| `/docs/engineering/cam/` | Stock/setup, toolpath, post, simulation, target machine review and safety. | R-DESK/R-EVID machine-specific evidence. |
| `/docs/engineering/drawings/` | Views, dimensions, revision metadata, export and inspection handoff. | R-DESK genuine drawing. |
| `/docs/engineering/bom-cut-lists/` | Parts/quantities, stock/allowances, revision checks and output validation. | R-DESK/S-PACK with explicit status. |
| `/docs/engineering/reports/` | Report types, source/provenance, interpretation and limitations. | Genuine same-version report. |
| `/docs/engineering/import-export/` | Per-format/version support matrix, representative files, expected loss and errors. | R-EVID round-trip cases. |
| `/docs/engineering/ai-assistant/` | ZylMind configuration, provider permissions, prompts, provenance and human approval. | D-BOUND; verified runtime capture only. |
| `/docs/engineering/troubleshooting/` | Symptoms, reproduction, diagnostic collection, safe recovery and escalation. | Real error captures/logs with secrets removed. |
| `/docs/zylcode/` | ZylCode topic map, supported build and workflow status. | D-WORK; R-ZC if available. |
| `/docs/zylcode/getting-started/` | Install/access, project open, first verified workflow and rollback. | R-ZC same-version sequence. |
| `/docs/zylcode/projects/` | Project boundaries, files, context refresh and privacy. | R-ZC and D-BOUND. |
| `/docs/zylcode/agents/` | Roles, scopes, permissions, approvals, failure/repair and audit trail. | D-BOUND; real run trace. |
| `/docs/zylcode/tools/` | Tool catalogue, contracts, side effects, denial and error behavior. | Versioned examples and test records. |
| `/docs/zylcode/memory-evidence/` | Retention, provenance, evidence storage, correction/deletion and review. | D-BOUND; real artifact examples. |
| `/docs/zylcode/providers/` | Provider setup, costs/limits, data sent, failure and local/remote distinctions. | D-BOUND; no secrets in screenshots. |
| `/docs/zylcode/security/` | Trust model, project permissions, prompt-injection boundary and reporting. | Threat model and verified controls. |
| `/docs/learn/` | Learn documentation index, Android/iOS separation and educational boundary. | C-LEARN editorial; R-AND/R-IOS as proof. |
| `/docs/learn/android/` | Supported Android build/device, lessons, local data and actual offline scope. | R-AND same-version captures. |
| `/docs/learn/ios/` | Signed iOS build/device, supported learning flows and distribution status. | R-IOS same-version captures. |
| `/docs/learn/content-model/` | Lesson schema, prerequisites, assessment, review and publication lifecycle. | Original schema diagram and validated example. |
| `/docs/learn/ai-tutor/` | Tutor sources, provider setup, uncertainty, moderation and escalation. | D-BOUND; tested example only. |
| `/docs/learn/accessibility/` | Text scaling, contrast, screen readers, input modes and tested devices. | R-AND/R-IOS accessibility evidence. |
| `/docs/services/` | Human service scope, enquiry path and document standards. | D-WORK/S-PACK. |
| `/docs/services/job-pack-guide/` | Scope, accepted inputs, stages, conditional turnaround and responsibilities. | S-PACK. |
| `/docs/services/input-checklist/` | Units, drawings/revision, material, quantity, process, deadline and unresolved questions. | Downloadable reviewed checklist; NONE otherwise. |
| `/docs/services/deliverables/` | Each potential document, purpose, fields, limitations and review owner. | S-PACK annotated sample. |
| `/docs/services/review-acceptance/` | Revision cycle, approval authority, acceptance criteria and change requests. | D-WORK/S-PACK; no fake sign-off. |
| `/docs/developers/` | Supported integration entrypoint, versions, auth/data boundaries and changelog. | D-BOUND/R-EVID. |
| `/docs/developers/mcp/` | Verified protocol/tool contract, permissions, examples and failure codes. | Runnable versioned examples. |
| `/docs/developers/daemon/` | Process lifecycle, configuration, local boundary, logs and recovery. | Real logs/architecture, secrets removed. |
| `/docs/developers/local-api/` | Supported endpoints, schema, auth, errors and runnable requests. | Tested examples and contract artifacts. |
| `/docs/developers/ipc/` | Message types, sequencing, timeouts, versioning and failure handling. | Sequence diagram and test trace. |
| `/docs/developers/file-formats/` | Supported formats by build, import/export caveats and fixture links. | R-EVID fixture matrix. |
| `/docs/developers/schemas/` | Versioned schema references, validation and migration rules. | Downloadable schemas and passing examples. |
| `/docs/developers/examples/` | Small reproducible projects with expected output and checks. | Verified artifacts/screens; no illustrative result presented as real. |
| `/docs/developers/changelog/` | Dated breaking/nonbreaking changes and migration links. | Release records. |
| `/docs/releases/` | Release-note index with platform/version/status selector. | R-EVID. |
| `/docs/releases/desktop/` | Desktop version, supported OS, installation, changes, tests and known issues. | Signed artifact and R-DESK version capture. |
| `/docs/releases/android/` | Android build/version, device scope, changes and known issues. | R-AND and distribution record. |
| `/docs/releases/ios/` | iOS signed build/version, device scope, changes and distribution. | R-IOS and distribution record. |
| `/docs/evidence/` | Evidence taxonomy, source/test/runtime/reviewer chain. | R-EVID examples. |
| `/docs/evidence/claim-status/` | Meaning and change criteria of statuses, with claim IDs and owners. | Claim matrix excerpts, dated. |
| `/docs/evidence/test-methods/` | Reproduction steps, environment, fixtures, pass criteria and limits. | Actual test reports. |
| `/docs/evidence/known-limitations/` | Versioned limitation register and workarounds. | Linked issue/test artifacts. |
| `/docs/security/` | Versioned security model, actual controls and disclosure channel. | D-BOUND plus reviewed evidence. |
| `/docs/privacy/` | Product-specific data flows, retention, providers and deletion routes. | D-BOUND plus policy links. |
| `/docs/support/` | Support routes, information to collect and escalation. | NONE. |
| `/docs/support/faq/` | Versioned operational answers linked to source procedures. | NONE. |
| `/docs/support/troubleshooting/` | Diagnostic decision tree, safe steps and escalation. | Real logs/screens redacted. |
| `/docs/support/report-a-bug/` | Repro template, expected/actual, version, attachments/privacy and submission status. | NONE. |
| `/docs/glossary/` | Alphabetical definitions, units/acronyms and links to authoritative topics. | Original diagrams only where needed. |

## 9. Delivery order — one coherent page group at a time

1. **Engineering flagship:** Main page first-pass is built; finish its five capability pages one by one. Acquire the genuine desktop/version captures before replacing proof placeholders or changing status. Start with CAD and geometry, then drawings, analysis, manufacturing and ZylMind. Each page needs a source/evidence review, useful example, media, mobile/browser check and editorial sign-off.
2. **Learn:** Make the Foundations track a complete learning sequence, then add Design Reasoning and later tracks one lesson at a time. Do not mark an outline as a course. Verify Android/iOS captures separately.
3. **Services:** Turn the Job Pack, BOM/cut-list, how-it-works and sample pages into a coherent commercial journey. Keep the form draft-only until real delivery, mailbox and service terms pass review.
4. **ZylCode, Solutions and AERI:** Deepen each pillar and audience path with original scenarios; acquire genuine product/programme evidence where claims require it.
5. **Resources and documentation:** Build navigation/search and replace documentation scaffolds in verified versioned batches. Prioritize Start, Engineering, Services and Support topics before the long tail.
6. **Launch preparation:** Finish media rights/provenance, legal review, accessibility/device testing, operational forms, release/download evidence, redirects, performance, analytics/privacy decisions and staging checks. Only then consider removing `noindex` or deploying.

There is no credible fixed completion date for all 98 built routes yet — nor for the 46 documentation topics still unbuilt: product captures, versioned procedures, legal review and service operations depend on accountable owners. Track each route as **scaffold → substantive draft → evidence reviewed → publication approved**, with the exact missing item recorded. Completing a page means satisfying its content and test criteria; it does not upgrade product availability.

## 10. Acceptance and tracking

For each page group, maintain a review row with route, content owner, editorial state, claim IDs, media IDs and rights, version/platform, last reviewed date, open questions and reviewer. Before calling a page finished: build and typecheck pass; static links/assets/metadata pass; browser interaction and 320/390/768/1440/1920-width checks pass; keyboard, reduced-motion, no-JS and focus behavior are checked where relevant; claims match the matrix; media is correctly classified; and a screenshot of the rendered page is retained. Native browser zoom and screen-reader checks require separate manual review. Public publication additionally needs legal/brand/media approval and verified hosting behavior.

**Useful working references:** `docs/website/rc2/BLUEPRINT.md`, `docs/website/ZYLFORGE_RC2_GAP_AND_PAGE_MATRIX.md`, `docs/website/PUBLIC_CLAIM_MATRIX.md`, `docs/website/MEDIA_ACQUISITION_CHECKLIST.md`, `docs/website/ZYLFORGE_RC2_EMAIL_FORM_MAP.md`, and `docs/website/rc2/LEARN_CURRICULUM.md`.
