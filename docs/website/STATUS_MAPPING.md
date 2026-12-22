# Website status mapping — the adapter between four vocabularies

**Date:** 2026-09-26
**Status:** GOVERNING for this website only.
**Authority:** this document is an *adapter*. It changes nothing in any source
repository and it does not amend `PUBLIC_CLAIM_MATRIX.md`.

---

## 1. Why this file exists

Four independent status vocabularies are in use across the three repositories
that describe ZylForge and ZylCode. None is a superset of another, and two of
them use the same word for different things.

| # | Source | Vocabulary | Used for |
|---|---|---|---|
| A | This repository — `docs/website/PUBLIC_CLAIM_MATRIX.md` | `AVAILABLE_SERVICE` · `VERIFIED_DEVELOPMENT` · `BETA` · `PREVIEW` · `PLANNED` · `RESEARCH` · `RETIRED` · `UNVERIFIED` | The **publication gate** for this website |
| B | `zylforge-mr/docs/STATUS_VOCABULARY.md` | public: `AVAILABLE` · `BETA` · `ROADMAP` · `CONCEPT`; internal: `IMPLEMENTED` · `TESTED` · `VERIFIED` · `PRODUCTION-READY` · `LIVE` | ZylForge Engineering capability reporting |
| C | `zylcode/docs/governance/ZYLCODE_PUBLIC_COMMUNICATION_POLICY.md` §3 | `AVAILABLE` · `VERIFIED` · `DEVELOPER PREVIEW` · `IN DEVELOPMENT` · `PROPOSED` · `CONCEPT` · `HISTORICAL` · `SERVICE-DELIVERED` | ZylCode public claims |
| D | The implementation brief's evidence ladder | `PROPOSED` · `SPECIFIED` · `IMPLEMENTED` · `TESTED` · `UI_WIRED` · `RUNTIME_VERIFIED` · `EVIDENCE_RECORDED` · `AUDITED` · `ACCEPTED` · `PUBLIC_CLAIMABLE` · `BLOCKED` · `UNVERIFIED` | The evidence record for this build |

**The problem, stated concretely.** Source B maps internal `TESTED → ROADMAP`
and `IMPLEMENTED → CONCEPT`. Source C maps `R2 → IN DEVELOPMENT` and
`R0 → PROPOSED`. So ZylForge-mr's `VERIFIED` and ZylCode's `VERIFIED` are not
the same rung, and the word `CONCEPT` means "no implementation" in B while in
this repository it means "editorial artwork, not runtime proof".

Nothing may be published on this website by reading a status string out of a
neighbour repository and writing it into copy. That is what this adapter
prevents.

---

## 2. The rules

1. **This website publishes in vocabulary A only.** `PUBLIC_CLAIM_MATRIX.md`
   remains the sole publication gate and is not amended by this document.
2. **A source status is never copied to the website.** It is *translated*.
3. **Conflicts resolve to the least-claiming status.** If two sources disagree,
   the website takes the lower one. The lower status is the one with fewer
   positive assertions to withdraw.
4. **Every published claim carries its source.** A capability statement on this
   website must name the record it came from (`CLM-###`, a census row ID, or a
   truth-table row) and the evidence date.
5. **Absence of evidence is not evidence of absence, and neither is a positive
   claim.** A missing record yields `UNVERIFIED`, never `AVAILABLE_SERVICE`.
6. **A build passing is not a capability.** Tests passing, code existing, a
   route rendering and a document asserting something are all *not* publication
   evidence. Only an approved runtime capture in the source repository's own
   evidence register can raise a row.
7. **The adapter never upgrades.** Translation is one-directional and lossy:
   information may be dropped, never added.

---

## 3. Translation table — vocabulary D (brief's ladder) → vocabulary A (website)

This is the ladder the build records its own work on. It is an **internal
evidence record**; it is not published.

| D — evidence state | A — website status | Notes |
|---|---|---|
| `PUBLIC_CLAIMABLE` | `AVAILABLE_SERVICE` or `VERIFIED_DEVELOPMENT` | Only reachable when the source repo has promoted a row *and* `PUBLIC_CLAIM_MATRIX.md` has an approving row. **No row currently qualifies.** |
| `ACCEPTED` | `BETA` | Requires a named release and approved runtime evidence. |
| `AUDITED` | `PREVIEW` | Independently reviewed, still pre-release. |
| `EVIDENCE_RECORDED` | `PREVIEW` | A record exists; scope may be narrow. |
| `RUNTIME_VERIFIED` | `PREVIEW` | A dated capture exists. This is the **highest state any current ZylForge capability reaches**, and it maps only to `PREVIEW`, never to `BETA`, because the claim matrix requires more than a capture. |
| `TESTED` | `PLANNED` | Green tests are not runtime behaviour. |
| `UI_WIRED` | `PLANNED` | Reaching a surface is not working. |
| `IMPLEMENTED` | `PLANNED` | Code compiling is not a capability. |
| `SPECIFIED` | `PLANNED` | |
| `PROPOSED` | `PLANNED` | |
| `BLOCKED` | `UNVERIFIED` | Stated as a limitation, never as availability. |
| `UNVERIFIED` | `UNVERIFIED` | |

---

## 4. Translation table — vocabulary B (ZylForge-mr) → vocabulary A

| B — internal | B — its own public term | → A for this website | Why |
|---|---|---|---|
| `LIVE` | `AVAILABLE` | `UNVERIFIED` | Nothing is deployed. |
| `PRODUCTION-READY` | `AVAILABLE` | `UNVERIFIED` | No row in the claim matrix qualifies; the source repository's own G2 matrix states *"nothing here licenses an AVAILABLE claim"*. |
| `VERIFIED` | `BETA` | `PREVIEW` | **Deliberate downgrade.** B maps `VERIFIED → BETA`; `PUBLIC_CLAIM_MATRIX.md` rules state no row qualifies for `BETA` on the evidence gathered. Rule 3 applies. |
| `TESTED` | `ROADMAP` | `PLANNED` | |
| `IMPLEMENTED` | `CONCEPT` | `PLANNED` | Not `CONCEPT` — see §1: in this repository `CONCEPT` describes artwork, and reusing it here would be a category error. |

The 9-state ladder used in `zylforge-mr/docs/audit/G2_CAPABILITY_MATRIX.md`
(`ABSENT → SCAFFOLD → MOCK → IMPLEMENTED → WIRED → TESTED → RUNTIME VERIFIED →
COMMISSIONED → PRODUCTION READY`) translates by the same principle:

| G2 state | → A |
|---|---|
| `PRODUCTION READY`, `COMMISSIONED` | `UNVERIFIED` (unreached — G2 records neither) |
| `RUNTIME VERIFIED` | `PREVIEW` |
| `TESTED` | `PLANNED` |
| `WIRED` | `PLANNED` |
| `IMPLEMENTED` | `PLANNED` |
| `SCAFFOLD` | `PLANNED` |
| `MOCK` | `UNVERIFIED` — a mock is not an implementation and must never read as one |
| `ABSENT` | `UNVERIFIED`, and may only appear as a stated limitation |

---

## 5. Translation table — vocabulary C (ZylCode) → vocabulary A

| C | → A | Why |
|---|---|---|
| `AVAILABLE` | `UNVERIFIED` | Requires R3+ and independent acceptance. `r3_verified_count` is **0**. |
| `VERIFIED` | `UNVERIFIED` | Not reached by any capability. |
| `DEVELOPER PREVIEW` | `PREVIEW` | R3 pre-release. Not reached. |
| `IN DEVELOPMENT` | `PLANNED` | R1–R2. **This is the highest honest state for ZylCode's real tooling.** |
| `PROPOSED` | `PLANNED` | R0. |
| `CONCEPT` | `PLANNED` | UX exploration only; not an implementation claim. |
| `HISTORICAL` | not published | Superseded material may be consulted for provenance and may never be used as current capability evidence. |
| `SERVICE-DELIVERED` | `PLANNED` | A human service, distinguishable from product capability; the service is not operating. |

### 5.1 ZylCode figures that may not be published

The ZylCode governance record is explicit, and these are binding here:

- **"100+ tools" may not be published in any form.** The truth table records the
  assertions behind it as a *fabricated historical claim* calibrated to an
  uncommitted surface of 113 tools, and two of the four assertions could not
  fire at all because `tests/integration_test.rs` registered **0 tests**.
- **The honest figures are** `definition_count` 38, `executable_count` **12**,
  `tested_execution_count` **2**, `product_reachable_count` 11,
  `r3_verified_count` **0**. Even these are internal; the website states no
  count at all, because no count is a public claim the matrix approves.
- **The 5 skills and 5 plugins may not be presented as functioning
  integrations.** Their implementations contain only `"Sample analysis output"`
  and `"Sample output data"`.
- **Competitor comparisons, revenue projections and user metrics in
  `IMPLEMENTATION_STATUS.md` may not be published.** Its "Next Steps" instruct
  the reader to *run the tests* and *build the project* — the completion it
  asserts was not verified when it was written.
- **`docs/capability-registry.json` must not be used as a source.** It is dated
  2026-09-16, predates the tool-consolidation work at `aa90062`, and uses
  `GREEN`, which is not a permitted public term in ZylCode's own policy.

---

## 6. The in-image label requirement

ZylCode's Public Communication Policy §2 requires any non-implementation visual
to carry a **visible status label inside the image itself**, not only in
surrounding prose.

**Gap as found.** `src/site/PageFigure.tsx` and `src/site/Media.tsx` label their
figures in a **caption**. A caption is surrounding prose.

**Resolution.** The requirement is met in the two places it can be met
honestly:

1. Every generated visual placed on this website is recorded in
   `docs/media/MEDIA_PAGE_MATRIX.md` as `CONCEPT` and its caption states it is
   editorial artwork. Where a visual could be mistaken for a runtime capture, an
   in-image `CONCEPT VISUAL` label is required before placement — tracked in
   `MEDIA_GENERATION_BRIEFS.md`.
2. No generated visual is placed in a position that asserts runtime behaviour.
   There is currently **no** `real-product/` directory in this repository, so no
   image on this site can be read as a product screenshot.

Visitor-facing copy never uses internal audit wording. The phrases
`owner supplied`, `local RC`, `audit candidate`, `internal provenance`,
`R1`/`R2`/`R3`, `GREEN`, and census row IDs such as `A-35` are **prohibited in
page copy**; they may appear only in the internal documents that record them.

---

## 7. What this adapter does not do

- It does not change `PUBLIC_CLAIM_MATRIX.md`, which remains the publication
  gate and is unchanged at the time of writing.
- It does not change any status in any source repository.
- It does not make any capability publishable. **Every row in
  `PUBLIC_CLAIM_MATRIX.md` remains `UNVERIFIED`, `PLANNED`, `PREVIEW` or
  `RESEARCH`; no row qualifies for `AVAILABLE_SERVICE`, `VERIFIED_DEVELOPMENT`
  or `BETA`.**

---

## 8. Open question for the owner

The brief mandates the vocabulary-D ladder *and* forbids amending the claim
matrix. This adapter reconciles them by treating D as the internal evidence
record and A as the publication gate — which is a reading, not an instruction.
**If the owner intends a different relationship, this document is the place to
correct it.**
