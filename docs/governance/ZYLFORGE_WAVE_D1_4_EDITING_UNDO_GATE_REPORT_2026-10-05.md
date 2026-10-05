# ZylForge Wave D1.4 — Editing + Sketch Undo: Owner Review Gate Report

**Date:** 2026-10-05
**Scope delivered:** D1.4 ONLY — SKETCH-014..021 (Editing) + sketch undo
(frozen-plan census §2.5; R4).
**Baseline:** `0bf860c` (D1.3 OWNER-ACCEPTED 2026-10-05).
**Plan of record:** `docs/governance/ZYLFORGE_WAVE_D1_4_EDITING_UNDO_PLAN_2026-10-05.md`
(written before implementation).
**Canonical scope basis:** registry rows read at implementation time + ratified
Q2 §4.1 (D1.4 = Editing). No capability name was inferred from the
authorization text.

---

## 0. Starting repository state (verified, not assumed)

- HEAD `0bf860c` = the expected D1.3 terminal commit; chain
  `6b765a9 → a486315 → 822dc3c → 0bf860c` verified by `git log`.
- origin/main `5871e06`; **ahead 11 / behind 0**; nothing pushed.
- Staged: **0 files**. Unstaged modified: 6 owner entries
  (`CANONICAL_TOOL_REGISTRY.md`, `Home.tsx`, 4 brand SVGs). Untracked: 35
  owner entries + 1 tsc build artifact. stash@{0} verified at
  `23b8074535463a9b63217db96fbc841f3c292be2`. All preserved untouched.

## 1. Canonical scope table (registry-read)

| ID | Canonical name | State at open | Final status |
|---|---|---|---|
| SKETCH-014 | Trim | NOT_IMPLEMENTED | **TESTED** |
| SKETCH-015 | Extend | NOT_IMPLEMENTED | **TESTED** |
| SKETCH-016 | Split | NOT_IMPLEMENTED | **PARTIAL** |
| SKETCH-017 | Offset entities | NOT_IMPLEMENTED | **PARTIAL** |
| SKETCH-018 | Sketch mirror | NOT_IMPLEMENTED | **PARTIAL** |
| SKETCH-019 | Transform edits | NOT_IMPLEMENTED | **PARTIAL** |
| SKETCH-020 | Sketch fillet/chamfer | NOT_IMPLEMENTED | **PARTIAL** |
| SKETCH-021 | Sketch pattern | NOT_IMPLEMENTED | **PARTIAL** |
| — | Sketch undo/redo (plan census §2.5) | NOT_IMPLEMENTED | **TESTED** |

PARTIAL rationale (identical for 016..021): the KERNEL primitive, the IPC
dispatch, and (where applicable) the domain replay are implemented and
tested, but **no canvas tool gesture is wired** — the capability is reachable
through the domain `editSketch` API, not yet through a toolbar button, so no
user-facing path is demonstrated. Per the owner's §15 discipline these are
not promoted beyond their evidence. 019 additionally records: **stretch is
NOT implemented** (documented, not hidden). 021 additionally records:
instances are NOT constraint-linked to the seed (the registry's aspiration is
not claimed by this evidence).

**Sketch undo ownership:** the capability has no SKETCH- id; it is the frozen
plan's census row "Sketch undo/redo: NOT_IMPLEMENTED" (§2.5) with constraint
R4 ("sketch-scoped undo must not corrupt the D0 geometry undo stack"). It is
delivered as a domain-level two-stack (`domain/sketchUndo.ts`) mirroring the
kernel `plan/undo.rs` invariants, snapshotting THE SketchDocument — no second
document model (§17 stop condition not triggered).

## 2. Architecture findings (mandate §2)

1. **Editing mutated B — frontend-only canvas state.** `updateDoc` mutated
   React state; the kernel was stateless per solve. D1.4 keeps the canvas
   document as the persistent artifact (frozen plan §3.6) and moves every
   editing DECISION into the kernel (`sketch::edit`), replayed onto the
   document through the bridge's id maps. No second editing model exists.
2. **Identity:** canvas string ids are stable; kernel ids are positional
   (`PointId` = canvas point order; `EdgeId` = one shared counter across
   lines/circles/arcs skipping splines/degenerate arcs). The bridge's maps
   (`pointIds`, `edgeIds`, and NEW `constraintRefs`) are the single
   source of the mapping.
3. **`constraintRefs` gap found and closed:** the bridge skips constraints on
   unresolvable targets, so kernel constraint indices diverge from canvas
   indices. The bridge now returns the per-kernel-constraint canvas index, so
   a deletion cascade's `removed_constraints` names the right canvas
   constraints.
4. **D0 undo** (`plan/undo.rs`) snapshots the feature tree; R4 keeps sketch
   undo separate. **D1.3 diagnostics invalidation** already worked via
   SketchScreen's doc-identity mechanism and was not rebuilt.
5. **Pre-existing trim/extend canvas tools** were frontend-only mutations —
   replaced by the kernel path (the frontend helpers' selection logic is
   reused only to CHOOSE the target; the mutation is kernel-side).

## 3. Mutation contract (mandate §11)

```
USER INTENT → domain bridge (doc → kernel ids) → IPC sketch_edit
→ KERNEL EDIT PRIMITIVE (validate → mutate → typed outcome)
→ typed outcome + FRESH SOLVE over the edited state (one round trip)
→ domain replays the kernel's decision onto the canvas document
→ UI renders; diagnostics come from the outcome's solve, never stale
```

Refusals travel the established typed channel
(`SKETCH_EDIT_REJECTED:` + JSON on the error string), parsed by
`parseEditRejection`; an unrelated transport failure is never reported as a
kernel refusal (tested). The document stays untouched on refusal. The
frontend contains no editing business logic — it materializes what the
kernel decided (documented deliberate difference from the idealised
kernel-owned-document flow; justified in plan §3).

## 4. ID / referential-integrity contract (mandate §3)

- Non-destructive edits never change an id (kernel tests prove it for trim);
  deletion removes ids; creation allocates fresh ids with a
  **no-reuse guarantee inside an operation** — the split bug found by test
  (allocating both halves after the retain handed the first half the freed
  id) is fixed by allocating while the original still exists, and documented.
- Constraints reference ids; the canvas document's string ids make index
  shifts structurally unable to retarget anything; kernel outcomes name
  every dropped/rebound entity.
- Arc `ccw`: preserved by non-destructive edits; mirror INVERTS it (the
  reflection contract), keeping `canvas.clockwise == !kernel.ccw` true on
  both sides — tested at the domain replay layer.
- Undo/redo restores documents only; D1.3 diagnostics are never captured and
  the restored document's NEW object identity triggers the existing
  evidence-invalidation (stale-diagnostics gate failure is impossible by
  construction).

## 5. Deletion contract (mandate §4) — delivered as typed evidence

Kernel `delete_entity`: **edge** → remove edge + every constraint referencing
it + collect now-unreferenced points with THEIR constraints (transitive,
complete, all listed in `SketchDeletion`); **point** → refused with
`DependentGeometry` while any geometry references it, else removed with its
constraints. Kernel tests cover: referenced-point refusal with the referencing
edge named (and no mutation on refusal), full cascade with authored indices,
shared-point survival, circle cascade, unknown-entity refusal. IPC test
proves the cascade travels the wire; domain test proves the document replay
removes entities AND constraints together. No silent dangling reference is
possible: the cascade is the kernel's single deletion path.

## 6. Move/edit semantics (mandate §5)

DIRECT GEOMETRY EDIT (drag, trim) = kernel-validated raw mutation + immediate
re-solve in the SAME IPC round trip; the UI renders the SOLVER-produced
geometry (`d14_a_moved_constrained_point_is_pulled_back_by_the_solve`: a
pinned-point drag is pulled back by the solve — no fake successful drag). The
drag's live preview is explicitly local (documented in the canvas code as
preview-only, mirroring the existing local-diagnostics architecture); the
COMMITTED position always comes from the kernel. CONSTRAINT-DRIVEN SOLVE is
the same solve path. Kernel validates BEFORE mutating (unknown point,
non-finite coordinates) — a refused edit never touches the document.

## 7. Undo transaction model (mandate §6, §7)

- `SketchUndoStack<S>`: bounded (50), snapshot-before-mutation, redo cleared
  on new transaction, typed empty-stack no-ops, atomic restore, monotonic
  frame ids — the D0 INV set, tested.
- **One drag gesture = one undo step**: snapshot at pointer-down; the 100
  pointer-move events mutate only the preview; the gesture closes with ONE
  kernel edit. Tested (`one drag gesture is ONE undo step...`).
- Creation gestures (point/line/rectangle/arc/circle) snapshot before the
  document change, so the rectangle's inferred constraints ride in the same
  transaction. Tool edits (trim/extend/delete) snapshot per action; a REFUSED
  edit rolls its snapshot back (a refusal is not a transaction).
- Redo invalidation on branch edits (INV-2) tested (matrix AB). Empty-stack
  no-ops tested (AA). Determinism of repeated cycles tested (Z).
- The stack is separate from D0's geometry stack (R4): different layer,
  different state, no shared code path.

## 8. Capability-by-capability evidence (summary; registry rows carry the rest)

| Capability | Kernel | IPC | Domain/UI | Tests |
|---|---|---|---|---|
| 014 Trim | `move_line_endpoint` | dispatch + rejection channel | canvas trim tool routed; ids survive | kernel + IPC |
| 015 Extend | `extend_line_to_intersection` (kernel computes the intersection) | dispatch | canvas tool nominates the other segment only | kernel |
| 016 Split | removal named + two halves + dropped constraints listed | dispatch | domain replay test | kernel + domain |
| 017 Offset | `offset_lines` + Parallel link | dispatch | — | kernel + IPC |
| 018 Mirror | `mirror_entities` + ccw inversion | dispatch | — | kernel |
| 019 Transform | move/translate/rotate/scale/copy (stretch NOT built) | dispatch | drag→kernel move UI; one-transaction drags | kernel + IPC + domain + undo |
| 020 Fillet/chamfer | corner contract, tangent pair, typed rebound | dispatch | — | kernel + IPC |
| 021 Pattern | linear + circular, deterministic, seed untouched | — | — | kernel |
| Sketch undo | — (domain-owned per R4) | — | buttons + Ctrl+Z/Y + Delete key | domain (8) |

19 new kernel `d14_*` tests, 5 new IPC tests, 15 new domain tests
(8 undo + 7 edit-replay).

## 9. D1.1–D1.3 preservation (mandate §8)

- D1.1: arc representation untouched; the mirror ccw inversion is the
  counterpart of the accepted mapping and is tested; the full D1.1 suite
  re-runs green in the kernel suite.
- D1.2: the four constraints, pairwise probe, inference, prevention UI, typed
  refusals untouched; D1.4 adds no constraint variants.
- D1.3: the six-state taxonomy, rank/redundancy/unsatisfied evidence, and
  indeterminate handling are RECOMPUTED per edit (the edit response carries a
  fresh solve). Stale diagnostics after an edit are impossible: the response
  replaces the evidence in the same round trip, and undo/redo produce a new
  document object which invalidates evidence by the existing mechanism.
- No historical test was edited to obtain green.

## 10. Focused test results

- Kernel: `cargo test -p zylforge-kernel d14_ --locked` → **19 passed / 0 failed**.
- src-tauri: `cargo test -p zylforge-desktop sketch --locked` → 29 passed
  (24 prior + 5 new D1.4) / 0 failed.
- Domain: vitest on the two new files → **15 passed / 0 failed**.
- `npx tsc --noEmit` → exit 0.

## 11. Canonical regressions (mandate §12)

First canonical pass ran cargo and vitest CONCURRENTLY and reported one
kernel-lib failure plus one vitest harness error; two identical isolated
kernel re-runs were fully green, identifying the failure as load-induced
(the known worker-timeout flake pattern, P1 RELIABILITY, open since Wave C).
The gate evidence is the SEQUENTIAL re-run recorded below.

| Command | Exit code | Result |
|---|---|---|
| `cargo test --workspace --locked` (sequential) | 0 | see below |
| vitest full suite (sequential) | 0 | see below |
| `npx tsc --noEmit` | 0 | clean |

**Recorded totals (this gate's canonical sequential re-run, 2026-10-05):**

| Suite | Totals |
|---|---|
| `cargo test --workspace --locked` | **1054 passed / 0 failed** across 9 result lines — kernel lib **916** (897 prior + 19 new `d14_`), src-tauri **103** (98 prior + 5 new D1.4), remaining workspace suites **35** |
| vitest full suite (`apps/desktop`, project runner vitest 4.1.10, sequential) | **1014 passed / 0 failed** across **108** test files (999/106 prior + the 15 new domain tests in 2 new files) |
| `npx tsc --noEmit` | exit 0, no output |

## 12. Persistence / replay evidence (mandate matrix X, Y)

The document schema is unchanged by D1.4 (edits are state transitions of the
same JSON document), so the existing persistence round trip covers edited and
undo-restored documents identically; the domain edit-replay tests assert
JSON-level document outcomes, and the undo tests assert byte-exact snapshot
restoration (INV-7). No new persistence surface was introduced.

## 13. Runtime journey (mandate §13) — DEFINED, NOT EXECUTED

Prepared for the owner to execute on an installed/running app (status:
**NOT_RUN** — preparing it is not executing it; no RUNTIME_VERIFIED claim is
made or may be inferred):

1. Open the workbench → 2D Sketch route.
2. **Create:** draw a line, then a rectangle (observes the inferred
   constraints).
3. **Constrain:** apply a FixPoint to one corner; apply a dimension.
4. **Edit:** drag a free point — observe the solve pull it to satisfy the
   constraints; drag the FixPoint-pinned point — observe it return (truthful
   refusal-by-solve).
5. **Observe solver response:** the diagnostics strip shows the recomputed
   DOF/status after each edit.
6. **Undo (Ctrl+Z):** the drag reverts to the pre-gesture geometry; the
   diagnostics clear until the next solve (no stale badge).
7. **Verify restoration:** positions, constraints count, and selection state
   match the pre-edit document.
8. **Redo (Ctrl+Y):** the committed edit returns.
9. **Delete:** select an edge, press Delete — the kernel's cascade removes
   dependent constraints; the status bar counts drop together.
10. **Save** the project; **close and reopen**; verify the persisted result
    (including the post-edit geometry) — completing the journey's evidence
    would support a future RUNTIME_VERIFIED claim.

## 14. Registry changes

Per-capability only (§15): SKETCH-014, 015 → **TESTED**; SKETCH-016, 017,
018, 019, 020, 021 → **PARTIAL** (kernel+IPC evidence, no canvas gesture;
019 additionally records stretch as not implemented; 021 records that
constraint-linked instances are NOT claimed). Sketch undo is recorded here
and in the registry only through this report (it has no SKETCH- row). No
RUNTIME_VERIFIED anywhere.

## 15. Commits

1. `docs(governance): D1.4 editing + sketch undo plan` — plan/contract.
2. `feat(sketch, D1.4 kernel): editing primitives + typed cascade contracts`
   — `crates/kernel/src/sketch/edit.rs` (+19 tests) + module registration.
3. `feat(sketch, D1.4): sketch_edit IPC + domain edit/undo + canvas wiring`
   — src-tauri command/tests, `sketchEdit.ts`, `sketchUndo.ts`,
   SketchCanvas/SketchScreen wiring, domain tests.
4. `docs(governance): D1.4 registry rows + gate report` — registry CSV +
   this report.

Exact SHAs are printed in the commit list at delivery time. No amend of
accepted D1.1–D1.3 commits; nothing pushed.

## 16. Worktree/stash preservation

Owner dirty work (6 modified + 35 untracked) preserved unstaged and
unmodified throughout; only D1.4 files staged per commit.
stash@{0} re-verified at `23b8074535463a9b63217db96fbc841f3c292be2`.
No reset/clean/rebase/amend/stash was performed. **Nothing was pushed.**

## 17. Limitations of record

1. 016..021 lack canvas tool gestures (PARTIAL, §1).
2. 019 stretch is not implemented; copy semantics are
   geometry-only by documented contract.
3. 021 instances are not constraint-linked to the seed.
4. Sketch undo is session-scoped and volatile (like D0's stack) — it is not
   an audit trail and does not survive restarts.
5. Selection remains single-entity; multi-select gestures (needed for
   mirror/pattern/transform UI) are future work.
6. The load-flake incident (§11) is another data point for the open P1
   RELIABILITY worker-timeout item.

## 18. Final gate recommendation

**PARTIALLY_ACCEPTED — recommended for owner ruling.** The D1.4 kernel and
transaction machinery is complete, truthful, and green at every layer it
touches, and sketch undo is fully delivered (TESTED); six of eight editing
capabilities are PARTIAL on precisely one recorded axis (no canvas gesture
yet). No stop condition fired; no accepted contract was broken; every
truthfulness rule in §10 holds with named test evidence.
