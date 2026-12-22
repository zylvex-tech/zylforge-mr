# Product-truth reconciliation against Wave B — 2026-09-28

**Status: RECONCILIATION PERFORMED. NO PUBLISHED CLAIM CHANGED.**

This is the §15 deliverable of the production web wave brief: *"reconcile website capability claims
against the latest ZylForge engineering evidence; do not upgrade IMPLEMENTED/TESTED/UI_WIRED to
runtime availability without evidence; translate internal terminology into Available now / In
development / Planned conservatively; do not publish historical test counts when current evidence
conflicts."*

---

## 1. Why a reconciliation was needed

The website's product-truth pass was reconciled against engineering HEAD **`49c5abe`** (Wave A,
2026-09-27) and recorded in `ZYLFORGE_PRODUCT_TRUTH_UPDATE_2026-09-28.md`.

The engineering repository has since advanced. Measured this session, read-only:

| Probe | Result |
|---|---|
| `git rev-parse --short HEAD` (in `zylforge-mr`) | **`feaf8f3`** |
| `git log -1 --format="%h %ad %s"` | `feaf8f3 2026-09-28 feat(cad): checkpoint Wave B parametric modelling and solver work` |
| Parent | `49c5abe` — the commit the website was reconciled against |

So the website's capability position is one wave behind. This document records what changed and what
it means for the site.

**No file in `zylforge-mr` was modified.** All reads were read-only. No commit, push, merge, deploy,
publish, reset, clean, checkout or restore was run in either repository.

---

## 2. What Wave B changed

Read from `docs/audit/ZYLFORGE_WAVE_B_EXECUTION_2026-09-28.md`,
`docs/audit/SKETCH_ARC_DESIGN_GATE_2026-09-28.md` and
`docs/audit/POST_WAVE_B_GIT_RECONCILIATION_2026-09-28.md`.

| Item | Capability | Wave B state |
|---|---|---|
| B1 | Sketch solver DOF diagnostics | **IMPLEMENTED, TESTED** — `SolveResult.dof` + `SolverStatus` from Jacobian rank; `sketch_solve` IPC returns both. Canvas display **not wired**. |
| B2 | Revolve Cut | **IMPLEMENTED, TESTED** — new full slice, exact Pappus-volume regen test. |
| B3 | Hole | **IMPLEMENTED, TESTED; a placement defect fixed.** The replay bridge had discarded `position` and `direction` and drilled at the origin along +Z. Through-all added. Counterbore, countersink and threads **NOT_IMPLEMENTED**. |
| B6 | Rib | **NOT_IMPLEMENTED** — no kernel operation, no planned op, no feature kind. |
| B8 | Mirror | **IMPLEMENTED, TESTED, extended** to exercise CAD-013 via `MirrorActive.plane_feature` naming a work plane. |
| B10 | Loft | TESTED; guide rails **NOT_IMPLEMENTED**. |
| B11 | History hardening | IMPLEMENTED, TESTED. |

Wave B also records, honestly, that **arc and spline support in the kernel is NOT_IMPLEMENTED**
(`SKETCH_ARC_DESIGN_GATE_2026-09-28.md`: the solver's variable model is 2 doubles per point and cannot
host arcs without touching every constraint's Jacobian), and that patterns source the **active body**
rather than an arbitrary named feature.

**Reported test evidence (Wave B's own figures, not the website's):** `cargo test --workspace
--locked` 890 passed / 0 failed; `vitest run` 862 passed / 0 failed across 102 files.

**The website publishes none of these figures, and must not.** Two earlier engineering records
disagree on the count (868 vs 793), which is why no count is a claim. Nothing in this document
changes that.

---

## 3. Findings against published copy

Two website statements are now **stale in the understating direction**. Both are conservative, and
neither is a truth violation of the overclaiming kind — but both are now inaccurate, and inaccuracy
matters in either direction.

### 3.1 Finding P1 — solver diagnostics

**Published** (`apps/web/src/content/depth/platform.ts:215`):

> "…solver diagnostics that report whether a sketch is under-, well- or over-constrained. The
> interface already reports constraint state; **the kernel does not yet return the same analysis**."

**Wave B B1** reports the kernel now *does* return that analysis (`SolveResult.dof` +
`SolverStatus`), implemented and tested, with the canvas display not yet wired.

**Assessment.** The second clause is now false as written. The first clause ("the interface already
reports constraint state") remains true.

### 3.2 Finding P2 — planar-face attachment (CAD-013)

**Published** in three places:

| File:line | Text |
|---|---|
| `depth/platform.ts:139` | "…attachment to a planar face is not implemented." |
| `depth/platform.ts:206` | "Workplanes: base and offset planes with sketch attachment and deterministic regeneration; planar-face attachment not implemented" |
| `depth/products.ts:638` | "What is not implemented is attachment to a planar face. A user who wants to sketch on the top face of an existing body cannot do it…" |

**Wave B B8** reports Mirror extended "per directive to exercise CAD-013", with
`MirrorActive.plane_feature` naming a work plane, `resolve_mirror_plane` baking the plane's frame at
plan time, authoring refusing a mirror whose coordinates do not match its named plane, and
regeneration re-checking it.

**Assessment — and why this one is *not* clear-cut.** Wave B exercises CAD-013 through a **named work
plane**, not through a **face of a body**. Those are different constructions, and the website's claim
is specifically about the face-derived case. Wave B's own wording describes a work-plane reference;
it does not say a face-derived plane now exists. The engineering record is therefore **ambiguous on
the exact point the website claims**, and the honest reading is that P2 may or may not be stale — the
website cannot resolve that from outside the repository.

---

## 4. Decision: no published claim was changed

**Not one of the four statements in §3 was edited.** Four reasons, in order of weight:

1. **An upgrade needs runtime evidence.** Both findings would be *upgrades* — they would add
   capability to the site. `RUNTIME_VERIFIED` may never be inferred from `IMPLEMENTED` or `TESTED`.
   Wave B's evidence is kernel and unit tests on a commit; there is no installed-runtime journey for
   Revolve Cut, for the diagnostics, or for CAD-013, of the kind Wave A produced for CAD-009. The
   rule that governs this project forbids the upgrade on exactly this evidence.
2. **P2 is genuinely ambiguous.** §3.2 above. Editing published copy to resolve an ambiguity in the
   engineering record would be guessing, and guessing in the *upgrading* direction is the specific
   failure this project is built to prevent.
3. **The site is deliberately not a feature list.** It describes directions and draws boundaries; it
   does not enumerate operations. Adding "solver diagnostics are implemented" would introduce a
   feature-level claim to a page whose whole construction avoids them.
4. **The claims are conservative, not wrong-headed.** A visitor reading the site today is not misled
   into expecting a capability that does not exist. That is the failure mode that matters most, and
   it is not present.

**What would change the position.** Either (a) an installed-runtime capture for the Wave B operations
supplied and approved per `docs/media/REAL_PRODUCT_CAPTURE_PLAN.md`, or (b) an explicit engineering
statement resolving whether a face-derived work plane now exists. Both are owner/engineering inputs,
not website decisions.

---

## 5. What is already consistent, and needed no change

Reconciling the other direction matters as much as finding staleness. These published claims were
checked against Wave B and remain accurate:

| Published claim | Wave B position |
|---|---|
| "Arcs and splines are a documented gap: the canvas can draw them and the kernel cannot solve them" (`platform.ts:199`) | **Confirmed.** `SKETCH_ARC_DESIGN_GATE_2026-09-28.md`: NOT_IMPLEMENTED, with a precise blocker. |
| "Tangency in the kernel is simplified, and it should not be presented as full line-to-circle tangency" (`platform.ts:199`) | **Confirmed.** Wave B restates the simplification. |
| "The sketch tool and the workplane architecture are implemented and tested in the repository, and their installed-runtime confirmation has not been completed" (`platform.ts:139`) | **Still true.** Wave B adds kernel tests; no installed-runtime confirmation exists for these operations. |
| The CAD-009 proof story on `/products/zylforge-engineering/cad/` | CAD-009 is unchanged by Wave B. |
| Every `DEVELOPING CAPABILITY` row in the claim matrix (CLM-031…037) | All remain "in development", never "working". |

The claim matrix is untouched: **28 frozen rows and 13 continuation rows**, unchanged.

---

## 6. What this reconciliation does not establish

- **That Wave B works.** It reports its own kernel and unit test results. No test was re-run from the
  website repository, and no runtime was exercised.
- **That the website is now accurate.** It establishes that two statements may be stale and that
  neither was changed. It does not establish the correct replacement wording.
- **That any capability is available.** No claim was upgraded anywhere, and no test count is
  published on the site or in this document.
- **That the engineering repository is finished.** Arc and spline support, rib, guide rails,
  counterbores, countersinks and threads are all explicitly NOT_IMPLEMENTED in Wave B.

---

## 7. Owner decisions arising

| # | Decision | Why it needs the owner |
|---|---|---|
| 1 | Whether to soften the P1 solver-diagnostics sentence now, or wait for runtime evidence | Softening is still an edit to a capability statement; it needs a judgement the website cannot make alone. |
| 2 | Whether a face-derived work plane now exists (resolves P2) | Requires reading the engineering implementation, not the audit summary. |
| 3 | Whether the site should name specific operations at all | The site currently describes directions. Naming operations is a positioning decision, not a truth decision. |
| 4 | Whether Wave B operations should be added to the real-product capture plan | They are new candidates for ZF-01…ZF-08. |

---

## 8. Owner decision, 2026-09-29 — the standing rule and what is pending

The owner reviewed this reconciliation and resolved the framing. Recorded here rather than only in
agent memory, because a rule that lives in a tool's memory is not a rule the next reader inherits.

### 8.1 Decisions taken

| # | Decision |
|---|---|
| 1 | **The website stays private.** The SEO layer being *prepared* is not the site being *publication-ready*. Indexing stays blocked while product/runtime evidence is completed and the open production decisions are resolved. |
| 2 | **This wave is not committed or pushed**, and green tests are not a reason to do so. The deliberately unresolved owner decisions and the media/provenance position travel with it. |
| 3 | **The website and the engineering waves are separate tracks.** The website must **not** infer a capability from engineering source changes. |
| 4 | **Public claims stay conservative** until engineering runtime evidence catches up. |

### 8.2 The standing rule

> The website may not infer a capability from engineering source changes — not from a diff, not from a
> passing test, not from an implementation existing. It may state a capability only from *runtime*
> evidence that has been supplied and approved.

This is the rule that already produced §4's decision to change nothing. It now applies explicitly to
**Wave C**, which is in progress in `C:\Projects\zylforge-mr` while that work is still establishing
reference stability, regeneration, persistence and runtime behaviour. A Wave C commit landing is not,
by itself, a reason to reword a single sentence on this site.

### 8.3 What is pending

**Wave C had not landed as of 2026-09-29 03:07.** Measured: the engineering repository is still at
`feaf8f3` (Wave B, 2026-09-28 18:24) and contains no Wave C artefact.

When it does land, three things are to be reconciled **together**, before Wave D:

| # | Input | Where it comes from |
|---|---|---|
| 1 | Wave C engineering truth | the Wave C report in `zylforge-mr` |
| 2 | Production-web truth | `docs/website/ZYLFORGE_PRODUCTION_WEB_WAVE_2026-09-28.md` |
| 3 | What the website is permitted to say | the intersection of the two, under §8.2 |

The third item is a **permission list**, not a rewrite: for each capability, the strongest sentence the
site may carry at that moment, plus the evidence that would permit a stronger one. Anything absent from
the list is not permitted, however true it may be.

**This document is pinned to engineering `feaf8f3`.** It is not a live view. Re-reconciliation is
required before Wave D, and before any change to a published capability statement.
