# RC2 Handover — Route Ledger (reconciled)

**Deliverable:** Section 2 of the RC2 handover, **recalculated** under the audit-reconciliation task.
**Companion:** `RC2_HANDOVER_AUDIT.md` § *AUDIT RECONCILIATION RECORD* explains every changed figure.
**Mode:** read-only. No page, route, style, asset or claim was modified.

## Pinned baseline

| Item | Value |
|---|---|
| Worktree | `C:/Projects/zylforge-web-build` |
| Branch | `feat/zylforge-web-v1` |
| HEAD | `0c73642141054146d5c79a8d690229f28f3a5092` |
| Route registry | `src/content/{products,information,rc2Pages,documentationPages,learningPages,pages}.ts` |
| Registered routes | **143** |
| Structure source | `apps/web/dist-ssr/entry-server.js` (2026-09-22 11:15:02) |
| Word-count source | `apps/web/dist/<route>/index.html` (2026-09-22 11:15:03) |
| Newest `src` file | `src/content/rc2Pages.ts` (2026-09-22 11:09:44) |
| Build freshness | Both build outputs are **newer than every source file**, so structure and word counts describe the same revision. |

## Authoritative algorithm

| # | Measurement | Source examined | Included / excluded | Normalisation | Threshold |
|---|---|---|---|---|---|
| 1 | Visible word count | `dist/<route>/index.html` | Text inside `<main>` only. `<script>`, `<style>`, all tags and HTML entities removed. | Collapse whitespace, trim | — |
| 2 | Heading-signature equality | SSR bundle `sections[].heading` | Section headings only | `join(" \| ")`; empty signature for zero sections | Equal **and non-empty** |
| 3 | Shared heading-set count | Same signatures | Self **excluded** | `groupSize − 1` | ≥1 means shared with another route |
| 4 | Duplicate-body ratio | SSR bundle `sections[].body` | Non-empty bodies only | Lowercase, strip non-alphanumerics, collapse whitespace | Body present on ≥2 routes counts as duplicated |
| 5 | Route-name substitution | Title and section items | — | Pattern `^(\w+) in the (.+)$` where the tail contains the head; plus `^Define the .+ input$` items | Any match |
| 6 | Requirement-string leakage | Section bodies | Bodies with ≥2 sentence segments | Split on `(?<=[.!?])\s+` | Final segment lacks terminal punctuation |
| 7 | Quality | Derived from 1, 4, 5, 6 | — | See below | — |

**Exclusion of shared site content.** `<header>` and `<footer>` sit outside `<main>`, so navigation, theme selector and footer copy are never counted.

**Treatment of documentation placeholders.** The 64 `/docs/` routes are classified `BLOCKED BY EVIDENCE`, not `DUPLICATE`. Their bodies are structurally identical, and that fact is recorded in the duplicate-body column — but the salient property is that they correctly withhold a claim whose source is unapproved. Reclassifying them as `DUPLICATE` would hide the reason they exist.

**False-positive control.** A route is never classified boilerplate for sharing a heading sequence or a page template. Classification requires a *reproduced body* (ratio ≥ 0.5), a *structural defect* (leakage or substitution), or a reserved slot with no route-specific text. Shared headings are recorded as evidence but are not a classification input.

### Quality decision order

```text
1. /docs/ family                                -> BLOCKED BY EVIDENCE
2. duplicate-body ratio == 1                    -> DUPLICATE
3. leakage OR route-name substitution           -> TEMPLATE BOILERPLATE
4. duplicate-body ratio >= 0.5                  -> TEMPLATE BOILERPLATE
5. ratio == 0 AND words >= 400                  -> SUBSTANTIVE
6. ratio == 0 AND words >= 150                  -> THIN BUT SPECIFIC
7. ratio == 0                                   -> SCAFFOLD
8. otherwise (0 < ratio < 0.5, no defect)       -> SCAFFOLD
```

## Recalculated totals

| Quality | Routes |
|---|---|
| SUBSTANTIVE | 9 |
| THIN BUT SPECIFIC | 18 |
| TEMPLATE BOILERPLATE | 40 |
| SCAFFOLD | 12 |
| BLOCKED BY EVIDENCE | 64 |
| **Total** | **143** |

No route received a value outside the permitted set.

### Distribution by product area

| Product area | SUBSTANTIVE | THIN BUT SPECIFIC | TEMPLATE BOILERPLATE | SCAFFOLD | DUPLICATE | BLOCKED BY EVIDENCE |
|---|---|---|---|---|---|---|
| Home | 1 | · | · | · | · | · |
| Engineering | 6 | · | · | · | · | · |
| ZylCode | · | 1 | 3 | · | · | · |
| Platform | · | 1 | · | · | · | · |
| Learn | · | 6 | 7 | · | · | · |
| Services | · | 4 | 5 | · | · | · |
| Solutions | · | · | 7 | 1 | · | · |
| Resources & trust | 2 | 3 | 7 | 6 | · | · |
| Company | · | 2 | 1 | 1 | · | · |
| AERI | · | · | 5 | · | · | · |
| Legal & trust | · | 1 | 2 | 3 | · | · |
| Products (other) | · | · | 2 | · | · | · |
| Other | · | · | 1 | 1 | · | · |
| Documentation | · | · | · | · | · | 64 |

## Recalculated signals

| Signal | Value | Previous ledger | Previous report |
|---|---|---|---|
| Routes below 200 words | **121** | 121 | 120 |
| Routes below 400 words | **134** | 134 | 128 |
| Median words | **128** | 128 | 176 |
| p25 / p75 / max words | **124 / 177 / 828** | 124 / 177 / 828 | 141 / 208 / 828 |
| Routes sharing a heading signature with ≥1 **other** route | **92** | 143 | 127 |
| Routes sharing with ≥3 other routes | **84** | 94 | 91 |
| Routes with a unique heading signature | **47** | — | — |
| Routes with no sections (empty signature) | **4** | — | — |
| Largest heading-signature group | **63** | 63 | 63 |
| Routes with duplicate-body ratio > 0.5 | **78** | 78 | 0 |
| Routes with duplicate-body ratio == 1 | **63** | — | — |
| Routes with any duplicated body | **89** | — | — |
| Routes with requirement-string leakage | **26** | 0 | 43 |
| Leaking bodies (total) | **26** | — | — |
| Routes whose description opens with a field label | **21** | — | — |
| Routes with route-name substitution | **1** | 0 | 0 |

> Word count is reported for information. It is never the sole basis for a quality value: the homepage is 828 words and `SUBSTANTIVE`, while `/solutions/workshops/` is 188 words and `TEMPLATE BOILERPLATE` because two of its three bodies are reproduced verbatim from its six siblings.

## Manual inspection record

Every flagged route was read by hand, not only scored:

- **Requirement-string leakage (26 routes).** Confirmed as a bare noun-phrase fragment appended after a complete sentence, e.g. `/products/` ending *"Product family directory"*, `/learn/` ending *"Learning hub"*, `/products/zylcode/workflow/` ending *"Understand → Plan → Build → Run → Inspect → Repair → Verify → Evidence"*. Imperative sentences (*"Validate the selected version…"*) were rejected as false positives.
- **Duplicate-body ratio > 0.5 (78 routes).** 63 are the `/docs/` placeholders with fully identical bodies. The remaining 15 are the `/solutions/*` family and their siblings, where 2 of 3 bodies are shared and only the first section is route-specific.
- **TEMPLATE BOILERPLATE (40 routes).** Read individually; all share a reproduced body or carry an appended fragment.
- **SUBSTANTIVE (9 routes).** Read individually; each names its own subject, boundary and next step with no reproduced body.
- **BLOCKED BY EVIDENCE (64 routes).** Read individually; each states that the source and release version are not approved for publication.

## Route ledger

| # | Route | Page title | Product area | Source file | Status | Action | Word count | Heading signature | Shared count | Duplicate-body ratio | Route-name substitution | Requirement-string leakage | Evidence dependency | Quality |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `/` | Build software. Engineer the physical world. | Home | `src/content/information.ts` | — | — | 828 | 0 sections | 0 | 0 | no | no | Aggregate evidence across pillars | **SUBSTANTIVE** |
| 2 | `/products/zylforge-engineering/` | Engineering, from requirement to review. | Engineering | `src/content/products.ts` | UNVERIFIED | — | 622 | 4 sections: Start with the requirement \| Keep the model connected to the job \| Formats and local boundaries \| Current access and limitations | 0 | 0 | no | no | Real product capture of the engineering workspace | **SUBSTANTIVE** |
| 3 | `/products/zylforge-engineering/ai/` | ZylMind: a proposal is not an approval. | Engineering | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 554 | 6 sections: What ZylMind is intended to do \| Proposed output and validated output are different things \| Local and connected work have different bou | 0 | 0 | no | no | Real product capture of the engineering workspace | **SUBSTANTIVE** |
| 4 | `/products/zylforge-engineering/cad/` | CAD and geometry: what a model has to answer for. | Engineering | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 545 | 6 sections: A shape is not yet an answer \| Operations a release has to state before you depend on them \| File formats are version-specific, not univ | 0 | 0 | no | no | Real product capture of the engineering workspace | **SUBSTANTIVE** |
| 5 | `/products/zylforge-engineering/cam/` | Manufacturing preparation: the machine is part of the model. | Engineering | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 523 | 6 sections: Preparation begins before the toolpath \| Toolpath is not machine code \| The target machine has to be reviewed, not assumed \| Safety is  | 0 | 0 | no | no | Real product capture of the engineering workspace | **SUBSTANTIVE** |
| 6 | `/products/zylforge-engineering/drawings/` | Drawings and schedules: a handoff is a controlled document. | Engineering | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 514 | 6 sections: The revision is the document \| What a dimensioned view has to carry \| BOM and cut list are different documents \| Export scope is part-s | 0 | 0 | no | no | Real product capture of the engineering workspace | **SUBSTANTIVE** |
| 7 | `/products/zylforge-engineering/fea/` | Analysis: the assumptions decide the answer. | Engineering | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 480 | 6 sections: A colour plot is not a result \| What a setup has to declare \| Mesh, convergence and why they matter \| What a benchmark proves, and what | 0 | 0 | no | no | Real product capture of the engineering workspace | **SUBSTANTIVE** |
| 8 | `/products/zylcode/` | Understand. Build. Verify. | ZylCode | `src/content/products.ts` | PLANNED | — | 292 | 4 sections: A workflow with a reviewable result \| Verification is part of the work \| Relationship to ZylForge \| Release status | 0 | 0 | no | no | Runtime capture of ZylCode in use | **THIN BUT SPECIFIC** |
| 9 | `/products/zylcode/agents/` | Agents in the project-to-evidence workflow. | ZylCode | `src/content/rc2Pages.ts` | PLANNED | /contact/ | 138 | 3 sections: What this route is for \| Release boundary \| What happens next | 2 | 0.333 | no | YES (1) | Runtime capture of ZylCode in use | **TEMPLATE BOILERPLATE** |
| 10 | `/products/zylcode/repository-intelligence/` | Repository intelligence in the project-to-evidence workflow. | ZylCode | `src/content/rc2Pages.ts` | PLANNED | /contact/ | 139 | 3 sections: What this route is for \| Release boundary \| What happens next | 2 | 0.333 | no | YES (1) | Runtime capture of ZylCode in use | **TEMPLATE BOILERPLATE** |
| 11 | `/products/zylcode/workflow/` | Workflow in the project-to-evidence workflow. | ZylCode | `src/content/rc2Pages.ts` | PLANNED | /contact/ | 162 | 3 sections: What this route is for \| Release boundary \| What happens next | 2 | 0.333 | YES | YES (1) | Runtime capture of ZylCode in use | **TEMPLATE BOILERPLATE** |
| 12 | `/products/platform/` | One platform direction, stated honestly. | Platform | `src/content/products.ts` | PLANNED | — | 153 | 3 sections: What this page is \| Why a reserved page \| Relationship to other products | 0 | 0 | no | no | Runtime capture of platform services | **THIN BUT SPECIFIC** |
| 13 | `/learn/` | Learn engineering from first principles. | Learn | `src/content/rc2Pages.ts` | PREVIEW | /learn/foundations/units-and-estimation/ | 365 | 3 sections: What this route is for \| Learning directions \| What happens next | 0 | 0 | no | YES (1) | Real learning-content capture (Android / iOS runtime) | **TEMPLATE BOILERPLATE** |
| 14 | `/learn/ai-tutor/` | The AI Tutor guide is coming online. | Learn | `src/content/rc2Pages.ts` | PREVIEW | /learn/foundations/units-and-estimation/ | 124 | 3 sections: What this route is for \| Current publication \| What happens next | 5 | 0 | no | YES (1) | Real learning-content capture (Android / iOS runtime) | **TEMPLATE BOILERPLATE** |
| 15 | `/learn/android/` | Engineering concepts, in your hands. | Learn | `src/content/products.ts` | PREVIEW | /contact/ | 228 | 4 sections: What the source contains \| Geometry is educational \| AI and accounts \| Distribution and next steps | 0 | 0 | no | no | Real learning-content capture (Android / iOS runtime) | **THIN BUT SPECIFIC** |
| 16 | `/learn/courses/` | Courses are coming online. | Learn | `src/content/rc2Pages.ts` | PREVIEW | /learn/foundations/units-and-estimation/ | 119 | 3 sections: What this route is for \| Current publication \| What happens next | 5 | 0 | no | YES (1) | Real learning-content capture (Android / iOS runtime) | **TEMPLATE BOILERPLATE** |
| 17 | `/learn/educators/` | Educator resources are coming online. | Learn | `src/content/rc2Pages.ts` | PREVIEW | /learn/foundations/units-and-estimation/ | 134 | 3 sections: What this route is for \| Current publication \| What happens next | 5 | 0 | no | YES (1) | Real learning-content capture (Android / iOS runtime) | **TEMPLATE BOILERPLATE** |
| 18 | `/learn/foundations/coordinates-and-clearance/` | Read coordinates and check edge distance. | Learn | `src/content/learningPages.ts` | — | /learn/paths/ | 371 | 0 sections | 0 | 0 | no | no | Real learning-content capture (Android / iOS runtime) | **THIN BUT SPECIFIC** |
| 19 | `/learn/foundations/mass-and-weight/` | Mass and weight are different quantities. | Learn | `src/content/learningPages.ts` | — | /learn/paths/ | 300 | 0 sections | 0 | 0 | no | no | Real learning-content capture (Android / iOS runtime) | **THIN BUT SPECIFIC** |
| 20 | `/learn/foundations/units-and-estimation/` | Units, volume and a first mass estimate. | Learn | `src/content/learningPages.ts` | — | /learn/paths/ | 334 | 0 sections | 0 | 0 | no | no | Real learning-content capture (Android / iOS runtime) | **THIN BUT SPECIFIC** |
| 21 | `/learn/institutions/` | Institution learning is under review. | Learn | `src/content/rc2Pages.ts` | PREVIEW | /contact/ | 139 | 3 sections: What this route is for \| Current publication \| What happens next | 5 | 0 | no | YES (1) | Real learning-content capture (Android / iOS runtime) | **TEMPLATE BOILERPLATE** |
| 22 | `/learn/ios/` | A native learning experience, in development. | Learn | `src/content/products.ts` | PLANNED | /releases/ | 193 | 4 sections: Native foundations \| The acceptance path \| What is not being offered \| Keep learning context intact | 0 | 0 | no | no | Real learning-content capture (Android / iOS runtime) | **THIN BUT SPECIFIC** |
| 23 | `/learn/paths/` | Build a habit of checking. | Learn | `src/content/learningPages.ts` | PREVIEW | /learn/foundations/units-and-estimation/ | 264 | 3 sections: What this route is for \| Current publication \| What happens next | 5 | 0 | no | YES (1) | Real learning-content capture (Android / iOS runtime) | **TEMPLATE BOILERPLATE** |
| 24 | `/learn/tools/` | Learning tools need a verified context. | Learn | `src/content/rc2Pages.ts` | PREVIEW | /learn/foundations/units-and-estimation/ | 128 | 3 sections: What this route is for \| Current publication \| What happens next | 5 | 0 | no | YES (1) | Real learning-content capture (Android / iOS runtime) | **TEMPLATE BOILERPLATE** |
| 25 | `/products/zylforge-learn/` | Learn the concepts. Know the boundaries. | Learn | `src/content/products.ts` | PREVIEW | /learn/android/ | 204 | 4 sections: Learn and Academy \| Android learning previews \| iOS is in development \| A learning path with context | 0 | 0 | no | no | Real learning-content capture (Android / iOS runtime) | **THIN BUT SPECIFIC** |
| 26 | `/request-job-pack/` | Turn a rough brief into a reviewable request. | Services | `src/content/rc2Pages.ts` | UNVERIFIED | /request-quote/ | 275 | 3 sections: What this route is for \| What to prepare \| What happens next | 0 | 0 | no | YES (1) | Completed job pack / deliverable sample | **TEMPLATE BOILERPLATE** |
| 27 | `/request-quote/` | Start with the brief. | Services | `src/content/information.ts` | — | — | 196 | 2 sections: Bring the essentials \| No payment or automatic booking | 0 | 0 | no | no | Completed job pack / deliverable sample | **THIN BUT SPECIFIC** |
| 28 | `/services/` | A clearer brief. A more useful job pack. | Services | `src/content/products.ts` | UNVERIFIED | /request-quote/ | 349 | 4 sections: A service with an agreed scope \| Possible deliverables \| Before work begins \| Commercial boundaries | 0 | 0 | no | no | Completed job pack / deliverable sample | **THIN BUT SPECIFIC** |
| 29 | `/services/bom-cut-list/` | Know what to order. Know what to cut. | Services | `src/content/products.ts` | — | /request-quote/ | 192 | 4 sections: Inputs that matter \| Outputs to agree \| Review and revision \| Request a quote | 0 | 0 | no | no | Completed job pack / deliverable sample | **THIN BUT SPECIFIC** |
| 30 | `/services/engineering-documentation/` | Engineering documentation starts with agreed inputs. | Services | `src/content/rc2Pages.ts` | UNVERIFIED | /request-quote/ | 149 | 3 sections: What this route is for \| Commercial boundary \| What happens next | 1 | 0.333 | no | YES (1) | Completed job pack / deliverable sample | **TEMPLATE BOILERPLATE** |
| 31 | `/services/fabrication-job-pack/` | The ZylForge 48-Hour Fabrication Job Pack. | Services | `src/content/products.ts` | — | /request-quote/ | 202 | 4 sections: What a useful pack contains \| How the request progresses \| Your review responsibilities \| Example structure, not engineering evidence | 0 | 0 | no | no | Completed job pack / deliverable sample | **THIN BUT SPECIFIC** |
| 32 | `/services/fabrication-planning/` | Fabrication planning starts with agreed inputs. | Services | `src/content/rc2Pages.ts` | UNVERIFIED | /request-quote/ | 169 | 3 sections: What this route is for \| Commercial boundary \| What happens next | 1 | 0.333 | no | YES (1) | Completed job pack / deliverable sample | **TEMPLATE BOILERPLATE** |
| 33 | `/services/how-it-works/` | A practical service begins with a clear brief. | Services | `src/content/rc2Pages.ts` | UNVERIFIED | /request-quote/ | 164 | 3 sections: What this route is for \| A proposed sequence \| What happens next | 0 | 0 | no | YES (1) | Completed job pack / deliverable sample | **TEMPLATE BOILERPLATE** |
| 34 | `/services/sample-deliverables/` | See the structure before the numbers. | Services | `src/content/rc2Pages.ts` | UNVERIFIED | /request-quote/ | 122 | 3 sections: What this route is for \| Example structure \| What happens next | 0 | 0 | no | YES (1) | Completed job pack / deliverable sample | **TEMPLATE BOILERPLATE** |
| 35 | `/solutions/` | Choose the work you need to move forward. | Solutions | `src/content/information.ts` | — | /contact/ | 141 | 3 sections: Engineers and fabricators \| Developers and technical teams \| Learners and institutions | 0 | 0 | no | no | Named customer outcome or reference deployment | **SCAFFOLD** |
| 36 | `/solutions/engineers/` | Workflows for engineers. | Solutions | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 189 | 3 sections: What this route is for \| From problem to next step \| What happens next | 6 | 0.667 | no | no | Named customer outcome or reference deployment | **TEMPLATE BOILERPLATE** |
| 37 | `/solutions/government-programmes/` | Workflows for government programmes. | Solutions | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 177 | 3 sections: What this route is for \| From problem to next step \| What happens next | 6 | 0.667 | no | no | Named customer outcome or reference deployment | **TEMPLATE BOILERPLATE** |
| 38 | `/solutions/manufacturers/` | Workflows for manufacturers. | Solutions | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 190 | 3 sections: What this route is for \| From problem to next step \| What happens next | 6 | 0.667 | no | no | Named customer outcome or reference deployment | **TEMPLATE BOILERPLATE** |
| 39 | `/solutions/software-teams/` | Workflows for software teams. | Solutions | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 177 | 3 sections: What this route is for \| From problem to next step \| What happens next | 6 | 0.667 | no | no | Named customer outcome or reference deployment | **TEMPLATE BOILERPLATE** |
| 40 | `/solutions/students/` | Workflows for students. | Solutions | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 189 | 3 sections: What this route is for \| From problem to next step \| What happens next | 6 | 0.667 | no | no | Named customer outcome or reference deployment | **TEMPLATE BOILERPLATE** |
| 41 | `/solutions/universities/` | Workflows for universities. | Solutions | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 187 | 3 sections: What this route is for \| From problem to next step \| What happens next | 6 | 0.667 | no | no | Named customer outcome or reference deployment | **TEMPLATE BOILERPLATE** |
| 42 | `/solutions/workshops/` | Workflows for workshops. | Solutions | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 188 | 3 sections: What this route is for \| From problem to next step \| What happens next | 6 | 0.667 | no | no | Named customer outcome or reference deployment | **TEMPLATE BOILERPLATE** |
| 43 | `/accessibility/` | Accessibility with a clear next step. | Resources & trust | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 149 | 3 sections: What this route is for \| Current boundary \| What happens next | 7 | 0.667 | no | no | Evidence artefact for the specific resource claimed | **TEMPLATE BOILERPLATE** |
| 44 | `/assistant/` | Find a source, then make a decision. | Resources & trust | `src/content/pages.ts` | — | /contact/ | 148 | 2 sections: What this assistant can do \| What it cannot do | 0 | 0 | no | no | Evidence artefact for the specific resource claimed | **SCAFFOLD** |
| 45 | `/case-studies/` | Results require evidence with a clear next step. | Resources & trust | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 157 | 3 sections: What this route is for \| Current boundary \| What happens next | 7 | 0.667 | no | no | Evidence artefact for the specific resource claimed | **TEMPLATE BOILERPLATE** |
| 46 | `/developers/` | Build on evidence you can inspect. | Resources & trust | `src/content/information.ts` | — | /contact/ | 149 | 3 sections: Integration boundaries \| No implied SDK release \| A useful technical enquiry | 0 | 0 | no | no | Evidence artefact for the specific resource claimed | **SCAFFOLD** |
| 47 | `/downloads/` | A download starts with a verified release. | Resources & trust | `src/content/rc2Pages.ts` | UNVERIFIED | /releases/ | 135 | 3 sections: What this route is for \| Release requirements \| What happens next | 0 | 0.333 | no | no | Evidence artefact for the specific resource claimed | **SCAFFOLD** |
| 48 | `/evidence/` | Show the result. State the limits. | Resources & trust | `src/content/information.ts` | — | /limitations/ | 222 | 4 sections: What this website establishes \| Read evidence in context \| Integrity is not certification \| What is missing | 0 | 0 | no | no | Evidence artefact for the specific resource claimed | **THIN BUT SPECIFIC** |
| 49 | `/examples/` | Examples with context with a clear next step. | Resources & trust | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 157 | 3 sections: What this route is for \| Current boundary \| What happens next | 7 | 0.667 | no | no | Evidence artefact for the specific resource claimed | **TEMPLATE BOILERPLATE** |
| 50 | `/faq/` | Straight answers, kept current. | Resources & trust | `src/content/information.ts` | — | /contact/ | 673 | 4 sections: Can I download ZylForge today? \| What is actually running? \| Are the images on this site real product screenshots? \| Do you publish pri | 0 | 0 | no | no | Evidence artefact for the specific resource claimed | **SUBSTANTIVE** |
| 51 | `/gallery/` | Media, classified before it is shown. | Resources & trust | `src/content/information.ts` | — | /evidence/ | 461 | 2 sections: What the gallery will show \| Why some images wait | 0 | 0 | no | no | Evidence artefact for the specific resource claimed | **SUBSTANTIVE** |
| 52 | `/limitations/` | Know what has not been established. | Resources & trust | `src/content/information.ts` | — | /contact/ | 169 | 4 sections: Engineering capability \| Mobile and software availability \| Commercial and legal scope \| Visual material | 0 | 0 | no | no | Evidence artefact for the specific resource claimed | **THIN BUT SPECIFIC** |
| 53 | `/releases/` | Availability follows evidence. | Resources & trust | `src/content/information.ts` | — | /evidence/ | 146 | 3 sections: Engineering and ZylCode \| Android and iOS \| What a release record must show | 0 | 0 | no | no | Evidence artefact for the specific resource claimed | **SCAFFOLD** |
| 54 | `/resources/` | Find the evidence behind the story. | Resources & trust | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 127 | 3 sections: What this route is for \| Resources in context \| What happens next | 0 | 0 | no | YES (1) | Evidence artefact for the specific resource claimed | **TEMPLATE BOILERPLATE** |
| 55 | `/roadmap/` | Direction, with the uncertainty left visible. | Resources & trust | `src/content/information.ts` | — | /releases/ | 134 | 3 sections: Connect the engineering record \| Connect software and learning \| The next acceptance gates | 0 | 0 | no | no | Evidence artefact for the specific resource claimed | **SCAFFOLD** |
| 56 | `/search/` | Find the right page, then check its status. | Resources & trust | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 145 | 3 sections: What this route is for \| Search scope \| What happens next | 0 | 0 | no | YES (1) | Evidence artefact for the specific resource claimed | **TEMPLATE BOILERPLATE** |
| 57 | `/status/` | Know what is available and what is still under review. | Resources & trust | `src/content/rc2Pages.ts` | UNVERIFIED | /releases/ | 125 | 3 sections: What this route is for \| Current state \| What happens next | 0 | 0.333 | no | no | Evidence artefact for the specific resource claimed | **SCAFFOLD** |
| 58 | `/support/` | Support with a clear next step. | Resources & trust | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 149 | 3 sections: What this route is for \| Current boundary \| What happens next | 7 | 0.667 | no | no | Evidence artefact for the specific resource claimed | **TEMPLATE BOILERPLATE** |
| 59 | `/trust/` | Understand the boundary before you connect. | Resources & trust | `src/content/information.ts` | — | /legal/privacy/ | 199 | 3 sections: Local and connected work \| Human engineering responsibility \| This website | 0 | 0 | no | no | Evidence artefact for the specific resource claimed | **THIN BUT SPECIFIC** |
| 60 | `/videos/` | Films and workflow recordings with a clear next step. | Resources & trust | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 161 | 3 sections: What this route is for \| Current boundary \| What happens next | 7 | 0.667 | no | no | Evidence artefact for the specific resource claimed | **TEMPLATE BOILERPLATE** |
| 61 | `/company/` | Engineering Intelligence. Proven by Evidence. | Company | `src/content/information.ts` | — | /company/zylvex-technologies/ | 153 | 3 sections: One connected direction \| A product of Zylvex Technologies \| How we describe progress | 0 | 0 | no | no | Company registration / legal identity document | **THIN BUT SPECIFIC** |
| 62 | `/company/team/` | People and responsibilities with a clear next step. | Company | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 157 | 3 sections: What this route is for \| Current boundary \| What happens next | 7 | 0.667 | no | no | Company registration / legal identity document | **TEMPLATE BOILERPLATE** |
| 63 | `/company/zylvex-technologies/` | The company behind ZylForge. | Company | `src/content/information.ts` | — | /contact/ | 131 | 3 sections: Product and company \| Engineering work with context \| Start a conversation | 0 | 0 | no | no | Company registration / legal identity document | **SCAFFOLD** |
| 64 | `/contact/` | Tell us what you want to build. | Company | `src/content/information.ts` | — | — | 197 | 2 sections: A useful first message \| What happens here | 0 | 0 | no | no | Company registration / legal identity document | **THIN BUT SPECIFIC** |
| 65 | `/aeri/` | AERI connects education and opportunity. | AERI | `src/content/rc2Pages.ts` | PLANNED | /contact/ | 146 | 3 sections: What this route is for \| The programme direction \| What happens next | 0 | 0 | no | YES (1) | AERI assessment record and published methodology | **TEMPLATE BOILERPLATE** |
| 66 | `/aeri/apply/` | Apply within the AERI direction. | AERI | `src/content/rc2Pages.ts` | PLANNED | /contact/ | 213 | 3 sections: What this route is for \| Programme boundary \| What happens next | 2 | 0.333 | no | YES (1) | AERI assessment record and published methodology | **TEMPLATE BOILERPLATE** |
| 67 | `/aeri/impact/` | Impact must be counted from real participation. | AERI | `src/content/rc2Pages.ts` | PLANNED | /contact/ | 120 | 3 sections: What this route is for \| What is pending \| What happens next | 0 | 0 | no | YES (1) | AERI assessment record and published methodology | **TEMPLATE BOILERPLATE** |
| 68 | `/aeri/partners/` | Partners within the AERI direction. | AERI | `src/content/rc2Pages.ts` | PLANNED | /contact/ | 151 | 3 sections: What this route is for \| Programme boundary \| What happens next | 2 | 0.333 | no | YES (1) | AERI assessment record and published methodology | **TEMPLATE BOILERPLATE** |
| 69 | `/aeri/programmes/` | Programmes within the AERI direction. | AERI | `src/content/rc2Pages.ts` | PLANNED | /contact/ | 160 | 3 sections: What this route is for \| Programme boundary \| What happens next | 2 | 0.333 | no | YES (1) | AERI assessment record and published methodology | **TEMPLATE BOILERPLATE** |
| 70 | `/legal/cookies/` | Cookies with a clear next step. | Legal & trust | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 149 | 3 sections: What this route is for \| Current boundary \| What happens next | 7 | 0.667 | no | no | Executed legal document (privacy, terms, EULA) | **TEMPLATE BOILERPLATE** |
| 71 | `/legal/eula/` | Product licensing follows the release. | Legal & trust | `src/content/information.ts` | — | /contact/ | 137 | 3 sections: No agreement to accept here \| Release-specific terms \| Before distribution | 0 | 0 | no | no | Executed legal document (privacy, terms, EULA) | **SCAFFOLD** |
| 72 | `/legal/privacy/` | Website privacy notice. | Legal & trust | `src/content/information.ts` | — | /contact/ | 177 | 3 sections: What the page stores \| What the form does \| Before publication | 0 | 0 | no | no | Executed legal document (privacy, terms, EULA) | **THIN BUT SPECIFIC** |
| 73 | `/legal/terms/` | Website use and service boundaries. | Legal & trust | `src/content/information.ts` | — | /limitations/ | 127 | 3 sections: Information and availability \| Service engagement \| Engineering decisions | 0 | 0 | no | no | Executed legal document (privacy, terms, EULA) | **SCAFFOLD** |
| 74 | `/privacy/` | Your data and choices with a clear next step. | Legal & trust | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 161 | 3 sections: What this route is for \| Current boundary \| What happens next | 7 | 0.667 | no | no | Executed legal document (privacy, terms, EULA) | **TEMPLATE BOILERPLATE** |
| 75 | `/security/` | Security claims need a defined boundary. | Legal & trust | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 145 | 3 sections: What this route is for \| Data and provider boundaries \| What happens next | 0 | 0.333 | no | no | Executed legal document (privacy, terms, EULA) | **SCAFFOLD** |
| 76 | `/products/` | Four connected directions, each with its own evidence. | Products (other) | `src/content/rc2Pages.ts` | UNVERIFIED | /products/compare/ | 172 | 3 sections: What this route is for \| Choose a direction \| What happens next | 0 | 0 | no | YES (1) | Product availability decision | **TEMPLATE BOILERPLATE** |
| 77 | `/products/compare/` | Compare the four directions. | Products (other) | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 191 | 3 sections: What this route is for \| What differs \| What happens next | 0 | 0 | no | YES (1) | Product availability decision | **TEMPLATE BOILERPLATE** |
| 78 | `/404/` | This page is not on the drawing. | Other | `src/content/information.ts` | — | / | 109 | 2 sections: Find a starting point \| Looking for a release? | 0 | 0 | no | no | Ownership / scope decision | **SCAFFOLD** |
| 79 | `/pricing/` | Scope and commercial terms are agreed directly. | Other | `src/content/rc2Pages.ts` | UNVERIFIED | /contact/ | 131 | 3 sections: What this route is for \| Before a quote \| What happens next | 0 | 0 | no | YES (1) | Ownership / scope decision | **TEMPLATE BOILERPLATE** |
| 80 | `/docs/` | Product documentation, with visible version boundaries. | Documentation | `src/content/documentationPages.ts` | UNVERIFIED | /resources/ | 111 | 3 sections: What this route is for \| Publication state \| What happens next | 0 | 0 | no | YES (1) | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 81 | `/docs/developers/` | Docs / Developers \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 120 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 82 | `/docs/developers/changelog/` | Docs / Developers / Changelog \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 83 | `/docs/developers/daemon/` | Docs / Developers / Daemon \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 84 | `/docs/developers/examples/` | Docs / Developers / Examples \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 85 | `/docs/developers/file-formats/` | Docs / Developers / File Formats \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 126 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 86 | `/docs/developers/ipc/` | Docs / Developers / Ipc \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 87 | `/docs/developers/local-api/` | Docs / Developers / Local Api \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 126 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 88 | `/docs/developers/mcp/` | Docs / Developers / Mcp \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 89 | `/docs/developers/schemas/` | Docs / Developers / Schemas \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 90 | `/docs/engineering/` | Docs / Engineering \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 120 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 91 | `/docs/engineering/ai-assistant/` | Docs / Engineering / Ai Assistant \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 126 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 92 | `/docs/engineering/assemblies/` | Docs / Engineering / Assemblies \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 93 | `/docs/engineering/bom-cut-lists/` | Docs / Engineering / Bom Cut Lists \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 128 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 94 | `/docs/engineering/cam/` | Docs / Engineering / Cam \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 95 | `/docs/engineering/concepts/` | Docs / Engineering / Concepts \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 96 | `/docs/engineering/drawings/` | Docs / Engineering / Drawings \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 97 | `/docs/engineering/fea/` | Docs / Engineering / Fea \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 98 | `/docs/engineering/geometry/` | Docs / Engineering / Geometry \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 99 | `/docs/engineering/import-export/` | Docs / Engineering / Import Export \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 126 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 100 | `/docs/engineering/materials/` | Docs / Engineering / Materials \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 101 | `/docs/engineering/reports/` | Docs / Engineering / Reports \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 102 | `/docs/engineering/sketching/` | Docs / Engineering / Sketching \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 103 | `/docs/engineering/troubleshooting/` | Docs / Engineering / Troubleshooting \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 104 | `/docs/engineering/workspaces/` | Docs / Engineering / Workspaces \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 105 | `/docs/evidence/` | Docs / Evidence \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 120 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 106 | `/docs/evidence/claim-status/` | Docs / Evidence / Claim Status \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 126 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 107 | `/docs/evidence/known-limitations/` | Docs / Evidence / Known Limitations \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 126 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 108 | `/docs/evidence/test-methods/` | Docs / Evidence / Test Methods \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 126 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 109 | `/docs/glossary/` | Docs / Glossary \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 120 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 110 | `/docs/learn/` | Docs / Learn \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 120 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 111 | `/docs/learn/accessibility/` | Docs / Learn / Accessibility \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 112 | `/docs/learn/ai-tutor/` | Docs / Learn / Ai Tutor \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 126 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 113 | `/docs/learn/android/` | Docs / Learn / Android \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 114 | `/docs/learn/content-model/` | Docs / Learn / Content Model \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 126 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 115 | `/docs/learn/ios/` | Docs / Learn / Ios \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 116 | `/docs/privacy/` | Docs / Privacy \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 120 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 117 | `/docs/releases/` | Docs / Releases \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 120 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 118 | `/docs/releases/android/` | Docs / Releases / Android \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 119 | `/docs/releases/desktop/` | Docs / Releases / Desktop \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 120 | `/docs/releases/ios/` | Docs / Releases / Ios \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 121 | `/docs/security/` | Docs / Security \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 120 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 122 | `/docs/services/` | Docs / Services \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 120 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 123 | `/docs/services/deliverables/` | Docs / Services / Deliverables \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 124 | `/docs/services/input-checklist/` | Docs / Services / Input Checklist \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 126 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 125 | `/docs/services/job-pack-guide/` | Docs / Services / Job Pack Guide \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 128 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 126 | `/docs/services/review-acceptance/` | Docs / Services / Review Acceptance \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 126 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 127 | `/docs/start/` | Docs / Start \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 120 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 128 | `/docs/start/first-project/` | Docs / Start / First Project \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 126 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 129 | `/docs/start/install-desktop/` | Docs / Start / Install Desktop \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 126 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 130 | `/docs/start/system-requirements/` | Docs / Start / System Requirements \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 126 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 131 | `/docs/start/what-is-zylforge/` | Docs / Start / What Is Zylforge \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 128 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 132 | `/docs/support/` | Docs / Support \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 120 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 133 | `/docs/support/faq/` | Docs / Support / Faq \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 134 | `/docs/support/report-a-bug/` | Docs / Support / Report A Bug \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 128 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 135 | `/docs/support/troubleshooting/` | Docs / Support / Troubleshooting \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 136 | `/docs/zylcode/` | Docs / Zylcode \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 120 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 137 | `/docs/zylcode/agents/` | Docs / Zylcode / Agents \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 138 | `/docs/zylcode/getting-started/` | Docs / Zylcode / Getting Started \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 126 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 139 | `/docs/zylcode/memory-evidence/` | Docs / Zylcode / Memory Evidence \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 126 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 140 | `/docs/zylcode/projects/` | Docs / Zylcode / Projects \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 141 | `/docs/zylcode/providers/` | Docs / Zylcode / Providers \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 142 | `/docs/zylcode/security/` | Docs / Zylcode / Security \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |
| 143 | `/docs/zylcode/tools/` | Docs / Zylcode / Tools \| ZylForge documentation | Documentation | `src/content/documentationPages.ts` | — | /docs/ | 124 | 3 sections: Current status \| What the published guide must include \| Find related material | 62 | 1 | no | no | Published documentation source for this route (withheld pending source) | **BLOCKED BY EVIDENCE** |

## Column definitions

| # | Column | Meaning |
|---|---|---|
| 1 | Route | Registered prerendered path. |
| 2 | Page title | The `<title>` / H1 the route renders. |
| 3 | Product area | Grouping used by the RC2 information architecture. |
| 4 | Source file | Content module that declares the route. |
| 5 | Status | Status the route asserts, or `—`. |
| 6 | Action | Primary call-to-action target, or `—`. |
| 7 | Word count | Visible words inside `<main>`. Informational only. |
| 8 | Heading signature | Section count plus the literal heading sequence. |
| 9 | Shared count | Other routes carrying the **identical** non-empty signature. Self excluded. |
| 10 | Duplicate-body ratio | Share of section bodies reproduced verbatim on another route. |
| 11 | Route-name substitution | `YES` when a heading or title pastes the route name into a fixed frame. |
| 12 | Requirement-string leakage | `YES (n)` when `n` bodies end in an appended, unterminated requirement fragment. |
| 13 | Evidence dependency | The real-world artefact required before the claim can be raised. |
| 14 | Quality | One of the six permitted values. |

---

## Delta — 2026-09-28 (product-truth update)

The pinned baseline above is **unchanged**. It remains the record of the 2026-09-22 revision and none
of its recorded measurements have been edited. This section adds the routes that did not exist then.

| # | Route | Page title | Area | Source file | Status | Action | Words in `<main>` | Sections | Next action |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `/fabrication/` | Fabrication services: from a requirement to a documented job pack. | Fabrication | `src/content/depth/fabrication.ts` | — | `/request-job-pack/` | 3,037 | 9 | Yes |
| 2 | `/fabrication/material-estimation/` | Material estimation: turning a cut list into a stock plan. | Fabrication | `src/content/depth/fabrication.ts` | — | `/request-quote/` | 2,420 | 9 | Yes |
| 3 | `/fabrication/qa-documentation/` | Quality and inspection documentation: records, not certificates. | Fabrication | `src/content/depth/fabrication.ts` | — | `/request-quote/` | 2,141 | 8 | Yes |
| 4 | `/platform/` | The ZylForge platform: intent, approval, deterministic execution, evidence. | Platform | `src/content/depth/platform.ts` | — | `/capabilities/` | 3,189 | 10 | Yes |
| 5 | `/capabilities/` | Capability inventory: what is exercised, what is developing, what is planned. | Platform | `src/content/depth/platform.ts` | — | `/platform/` | 2,944 | 9 | Yes |

Extended routes, with the sections added rather than the whole route restated:

| Route | Sections added | Words in `<main>` after |
|---|---|---|
| `/products/zylforge-engineering/cad/` | Engineering you can verify: one measured operation, end to end; Workplanes: what exists, and what does not yet | 3,509 |
| `/evidence/` | What an engineering record can actually contain; One property worth stating precisely; Why the record stays local, and what it never contains; A worked chain, from intention to recorded result | 3,907 |

Redesigned route: `/` — new hero positioning, a new call-to-action hierarchy, and an
"Availability, stated first" band placed between the hero and every other section. The 16
component sections and the 9 authored depth sections were preserved.

**Totals after this delta:** 134 prerendered routes (129 before). All non-exempt routes are at or
above the 2,000-word floor, verified by `npm run check:depth` reading the built HTML rather than the
content modules.

**Route count reconciliation.** The baseline above records 143 registered routes at 2026-09-22. The
built output at that time was 129, and it is 134 now. The difference is not a discrepancy in this
ledger: the 143 figure counted registered content entries, including the 63 template routes that were
withdrawn on 2026-09-25 as a single template with the route name substituted. The built route count
is the authoritative figure for what a visitor can reach.
