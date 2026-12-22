# Documentation audit — 49 routes, 2026-09-28

**Status: LOCAL PRIVATE REVIEW ONLY. Not deployed, not committed, not pushed.**
`noindex,nofollow` is still emitted on every route.

This is the §13 deliverable of the production web wave brief: *"audit all 49 doc routes; classify
COMPLETE / NEEDS_EXPANSION / DUPLICATE / OBSOLETE / NEEDS_FIGURE / REFERENCE_ONLY; do not
mechanically add diagrams to 48 pages; strengthen thin pages with real content; no filler written to
satisfy a word-count gate."*

The audit was run against the **built HTML**, not against the content modules, because a paragraph in
a field the renderer ignores is not a published paragraph. Everything below is measured.

---

## 1. Method

Four measurements, all from `dist/` after a full build (134 routes):

1. **Visible `<main>` text per route** — script/style/noscript stripped, tags stripped, entities
   stripped, whitespace-delimited tokens containing a letter or digit. This mirrors `check:depth`.
2. **Published heading outline per route** — every `<h1>`–`<h6>` inside `<main>`, normalised.
3. **Within-route duplicate heading text** — the same outline, grouped.
4. **The registry split** — `docs-articles.ts` topics against `PUBLISHED_DOC_SLUGS`.

No content was added to raise a word count. No diagram was added to raise a figure count.

---

## 2. Headline result

| Measure | Result |
|---|---|
| Doc routes | **49** (48 published articles + the `/docs/` index) |
| Topics in the registry | **64** |
| Published | **49** |
| Unpublished | **16** (9 `SCAFFOLD`, 7 `BLOCKED`) |
| Below the 2,000-word floor | **0 of 49** |
| Minimum | **2,110 words** — `/docs/zylcode/projects/` |
| Maximum | **3,294 words** — `/docs/` |
| Median | **2,573 words** |
| Routes with a duplicate heading | **7 before this pass → 0 after** |
| Doc routes carrying a figure | **1 of 49** (`/docs/`) |

**No doc route is thin.** The distribution is tight — 2,110 to 3,294 — and every route carries
16–17 headings with a consistent closer (`Before you rely on this` on 48 routes, `Related guides` on
46). That consistency is the site's documentation standard, not padding: each heading is a distinct
argument, and the closing pair is structural.

This matters because the brief anticipated thin pages. The evidence says the thinness was fixed in an
earlier pass; what remained was a **structural** defect, not a length one.

---

## 3. The defect this audit found

**Nine headings were rendered twice on a single page, across seven routes.**

The cause is architectural, not editorial. A documentation article renders two blocks in order:

- `concepts` — the registry's short single-paragraph definitions (`docs-articles.ts`), and
- `sections` — the long-form treatment (`src/content/depth/docs-*.ts`).

`DocArticlePage` renders **both** as `<h2>`. So when a long-form section names the same idea as a
concept above it, the page contains two `<h2>` elements with identical text — two identical anchor
targets and an outline a screen reader announces twice.

| Route | Heading repeated | Occurrence |
|---|---|---|
| `/docs/developers/mcp/` | `Tools are authority` | concept + section |
| `/docs/engineering/reports/` | `Integrity is not validity` | concept + section |
| `/docs/evidence/known-limitations/` | `No product is available` | concept + section |
| `/docs/evidence/known-limitations/` | `No verified capability figures` | concept + section |
| `/docs/evidence/known-limitations/` | `Media is not evidence` | concept + section |
| `/docs/evidence/test-methods/` | `A test file is not a passing test` | concept + section |
| `/docs/learn/ai-tutor/` | `Behaviour follows configuration` | concept + section |
| `/docs/zylcode/security/` | `Execution is the sharp edge` | concept + section |
| `/docs/zylcode/security/` | `Credentials are not content` | concept + section |

A seventh route, `/services/how-it-works/`, had the same class of defect for an unrelated reason: its
four-stage process read **Prepare → Review → Agree → Prepare**. The fourth stage — "Organise the
agreed document set and any requested review record" — was mislabelled. That also produced duplicate
React `key` values (`key={title}`), which is invisible in a production build because React strips the
warning.

### 3.1 The fix

The **section** heading was renamed in each case, not the concept. The concept is the registry's
summary and the section is the elaboration; renaming the elaboration makes each heading more
specific than the summary it follows, which is the right direction for a long-form heading.

| Route | Was | Now |
|---|---|---|
| `/docs/developers/mcp/` | Tools are authority | **What exposing a tool grants** |
| `/docs/engineering/reports/` | Integrity is not validity | **What a seal does and does not establish** |
| `/docs/evidence/known-limitations/` | No product is available | **Why no product is published** |
| `/docs/evidence/known-limitations/` | No verified capability figures | **Why no figures are published** |
| `/docs/evidence/known-limitations/` | Media is not evidence | **What the site's visuals are, and are not** |
| `/docs/evidence/test-methods/` | A test file is not a passing test | **A file states intent, not outcome** |
| `/docs/learn/ai-tutor/` | Behaviour follows configuration | **Why configuration changes the behaviour** |
| `/docs/zylcode/security/` | Execution is the sharp edge | **Why execution is a separate grant** |
| `/docs/zylcode/security/` | Credentials are not content | **Why a credential is not content** |
| `/services/how-it-works/` | Prepare (stage 4) | **Assemble** |

**No paragraph was changed.** The bodies, the paragraphs and the item lists are untouched — this is a
heading disambiguation, not a rewrite. No page lost content and no page fell below the floor.

### 3.2 The regression gate, and the proof that it bites

`verify-static.mjs` gained a test: **no route repeats a heading, so each heading text is a unique
anchor**. It reads every built route's `<main>`, normalises each `<h1>`–`<h6>`, and asserts the set has
no duplicates.

**Mutation proof.** Reintroducing the `/services/how-it-works/` collision in source, rebuilding, and
running the gate produced exactly:

```
not ok 6 - no route repeats a heading, so each heading text is a unique anchor
    duplicate heading text on a single route:
      /services/how-it-works/ -> "Prepare" x2
```

Restoring the source and rebuilding returned the gate to green. The scan across all 134 routes then
reported `routes with duplicate heading text: 0`. The gate was proved to fail before it was trusted.

---

## 4. Classification of all 49 routes

Definitions used:

- **COMPLETE** — covers its topic at the standard, no action needed.
- **REFERENCE_ONLY** — a lookup surface, where long prose would be a defect rather than a virtue.
- **NEEDS_FIGURE** — the text is sound and a diagram would materially help, because the page
  describes a *sequence*, a *boundary* or a *stack*. Recommendation only; see §5.
- **NEEDS_EXPANSION / DUPLICATE / OBSOLETE** — none found. No route repeats another route's content,
  and no route describes a capability that has since changed.

| Route | Words | Class | Note |
|---|---|---|---|
| `/docs/` | 3294 | REFERENCE_ONLY | The index and the documentation standard. Longest page on purpose. |
| `/docs/glossary/` | 2665 | REFERENCE_ONLY | Term list; prose length is incidental. |
| `/docs/start/what-is-zylforge/` | 2692 | COMPLETE | |
| `/docs/engineering/` | 2157 | COMPLETE | Family landing. |
| `/docs/engineering/concepts/` | 2287 | COMPLETE | |
| `/docs/engineering/workspaces/` | 2574 | NEEDS_FIGURE | Containment hierarchy — project → document → feature tree. |
| `/docs/engineering/geometry/` | 2264 | COMPLETE | |
| `/docs/engineering/sketching/` | 2512 | COMPLETE | |
| `/docs/engineering/assemblies/` | 2516 | NEEDS_FIGURE | Parts, instances and constraints form a graph. |
| `/docs/engineering/materials/` | 2580 | COMPLETE | |
| `/docs/engineering/fea/` | 2202 | COMPLETE | Analysis. Deliberately figure-free — see §5. |
| `/docs/engineering/cam/` | 2200 | NEEDS_FIGURE | A five-stage translation sequence, stated in the text. |
| `/docs/engineering/drawings/` | 2498 | COMPLETE | |
| `/docs/engineering/bom-cut-lists/` | 2539 | NEEDS_FIGURE | Model → list → procurement is a flow with a revision gate. |
| `/docs/engineering/reports/` | 2429 | COMPLETE | |
| `/docs/engineering/import-export/` | 2443 | NEEDS_FIGURE | A boundary with read/write asymmetry and round-trip loss. |
| `/docs/engineering/ai-assistant/` | 2473 | COMPLETE | |
| `/docs/zylcode/` | 2128 | COMPLETE | |
| `/docs/zylcode/projects/` | 2110 | COMPLETE | Thinnest doc route; still 110 words above the floor and 16 headings. |
| `/docs/zylcode/agents/` | 2743 | COMPLETE | |
| `/docs/zylcode/memory-evidence/` | 2129 | COMPLETE | |
| `/docs/zylcode/providers/` | 2660 | COMPLETE | |
| `/docs/zylcode/security/` | 2730 | COMPLETE | Heading disambiguated (§3). |
| `/docs/learn/` | 2141 | COMPLETE | |
| `/docs/learn/android/` | 2136 | COMPLETE | |
| `/docs/learn/ios/` | 2569 | COMPLETE | |
| `/docs/learn/content-model/` | 2628 | COMPLETE | |
| `/docs/learn/ai-tutor/` | 2672 | COMPLETE | Heading disambiguated (§3). |
| `/docs/services/` | 2489 | COMPLETE | |
| `/docs/services/job-pack-guide/` | 2292 | COMPLETE | |
| `/docs/services/input-checklist/` | 2239 | COMPLETE | |
| `/docs/services/deliverables/` | 2193 | COMPLETE | |
| `/docs/services/review-acceptance/` | 2175 | COMPLETE | |
| `/docs/aeri/` | 2437 | COMPLETE | |
| `/docs/developers/` | 2668 | COMPLETE | |
| `/docs/developers/mcp/` | 2603 | COMPLETE | Heading disambiguated (§3). |
| `/docs/developers/daemon/` | 2575 | NEEDS_FIGURE | Lifecycle: discovery → single writer → crash → restart. |
| `/docs/developers/local-api/` | 2596 | COMPLETE | |
| `/docs/developers/ipc/` | 2729 | NEEDS_FIGURE | A boundary with ordering, cancellation and partial failure. |
| `/docs/developers/file-formats/` | 2750 | COMPLETE | |
| `/docs/evidence/` | 2573 | COMPLETE | |
| `/docs/evidence/claim-status/` | 2519 | COMPLETE | |
| `/docs/evidence/test-methods/` | 2478 | COMPLETE | Heading disambiguated (§3). |
| `/docs/evidence/known-limitations/` | 2441 | COMPLETE | Three headings disambiguated (§3). |
| `/docs/security/` | 2822 | COMPLETE | |
| `/docs/privacy/` | 2198 | COMPLETE | |
| `/docs/support/` | 2556 | COMPLETE | |
| `/docs/support/faq/` | 2210 | COMPLETE | |
| `/docs/support/report-a-bug/` | 2565 | COMPLETE | |

**Totals: 39 COMPLETE, 2 REFERENCE_ONLY, 8 NEEDS_FIGURE, 0 NEEDS_EXPANSION, 0 DUPLICATE,
0 OBSOLETE.**

---

## 5. Figures: a recommendation, deliberately not executed

The brief's own instruction cuts both ways — *"do not mechanically add diagrams to 48 pages"* and
*"no filler"*. Both point the same direction, so **no figure was added in this pass.**

Eight routes are flagged NEEDS_FIGURE above because each describes a sequence, a boundary or a
stack. A figure would help those and would be a defect on the other 41: a glossary, a support FAQ or
a privacy page with a diagram bolted to it is worse than one without.

Two of the eight are load-bearing enough to name explicitly:

- **`/docs/engineering/cam/`** already *states* its five stages in prose and as a list. A figure would
  render a sequence the text already carries.
- **`/docs/developers/ipc/`** describes a boundary with ordering, cancellation and partial failure.
  That is the classic case where a diagram removes ambiguity a paragraph cannot.

**Why none was drawn.** A published figure needs a provenance record in `media-manifest.ts` and an
entry in the media matrix before it can be referenced — the same rule every other asset follows. A
diagram added without one would fail `check:docs` and `check:media`, and drawing one purely to close
this section would be the mechanical work the brief forbids. The eight are recorded as
recommendations for the owner to approve or decline.

**The FEA exception.** `/docs/engineering/fea/` is *not* flagged NEEDS_FIGURE, and its product page
`/products/zylforge-engineering/fea/` carries no image at all. An illustration of an analysis result
is the single most damaging asset this site could publish, because it looks exactly like evidence.
That page stays empty until a real capture exists. See `docs/media/REAL_PRODUCT_CAPTURE_PLAN.md`.

---

## 6. The 16 unpublished topics

Publication follows `status`, not the existence of prose: `CONCEPT` and `PLANNED` publish because they
explain a domain and assert no capability; `SCAFFOLD` and `BLOCKED` do not.

| Topic | Why it is not published |
|---|---|
| `/docs/start/install-desktop/` | Needs an install capture of a build that does not exist. |
| `/docs/start/system-requirements/` | Needs a requirement table for a specific build. |
| `/docs/start/first-project/` | Needs a walkthrough against a released build. |
| `/docs/start/` | Family index for the above. |
| `/docs/releases/`, `/releases/desktop/`, `/releases/android/`, `/releases/ios/` | Need release records. |
| `/docs/developers/schemas/`, `/examples/`, `/changelog/` | Need signed contracts and versioned examples. |
| `/docs/engineering/troubleshooting/` | Needs a failure catalogue from a running product. |
| `/docs/zylcode/getting-started/`, `/docs/zylcode/tools/` | Need an installed ZylCode to document. |
| `/docs/learn/accessibility/` | Needs an accessibility conformance position. |
| `/docs/support/troubleshooting/` | Same as engineering troubleshooting. |

Four of the brief's "prioritise" list — **System Requirements, Troubleshooting, Getting Started
(install), Releases** — are in this table. They cannot be strengthened with content because the
content would have to describe a build that has not been approved for publication. Publishing them
would produce exactly the "empty scaffold pages" the brief forbids. **They stay unpublished until the
evidence exists.**

The remaining brief priorities are published and complete: **CAD** (`/docs/engineering/cam/`,
`/docs/engineering/sketching/`, `/docs/engineering/geometry/`), **AI Engineer**
(`/docs/engineering/ai-assistant/`), **Job Packs** (the five `/docs/services/` articles),
**Import/Export** (`/docs/engineering/import-export/`), **ZylForge Learn** (the five `/docs/learn/`
articles) and **Security/Privacy** (`/docs/security/`, `/docs/privacy/`).

---

## 7. What this audit does not establish

- **That the documentation is finished.** It establishes that no published route is thin, that no
  route duplicates another, and that no heading collides. It does not establish that the topics are
  the right topics.
- **That the eight NEEDS_FIGURE routes should get figures.** That is a recommendation, not a finding,
  and the owner may decline all eight.
- **That the 16 unpublished topics are unnecessary.** They are blocked on evidence, not on judgement.
- **That any capability is available.** No claim was upgraded and no test count is published anywhere
  in this document.

---

## 8. Files changed by this audit

| File | Change |
|---|---|
| `apps/web/src/content/depth/docs-developers.ts` | One section heading renamed. |
| `apps/web/src/content/depth/docs-engineering-downstream.ts` | One section heading renamed. |
| `apps/web/src/content/depth/docs-platform.ts` | Four section headings renamed. |
| `apps/web/src/content/depth/docs-zylcode-learn.ts` | Three section headings renamed. |
| `apps/web/src/site/ServiceDetail.tsx` | Stage 4 of `/services/how-it-works/` renamed `Prepare` → `Assemble`. |
| `apps/web/scripts/verify-static.mjs` | New test: no route repeats a heading. |

**No paragraph, item, link, limitation or claim was changed. No route was added, removed or renamed.**
