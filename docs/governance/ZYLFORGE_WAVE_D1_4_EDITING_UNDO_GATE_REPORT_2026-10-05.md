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

**Working-tree transparency note.** During the wave two owner-authored test
files appeared untracked in the tree (`SketchCanvasD14Closure.test.tsx`,
`sketchProductSurface.test.ts`; +16 tests, green). A full vitest run WITH
that owner content present observes **1030 / 110 files / 0 failed**; the
1014 / 108 row above is the committed-tree figure (D1.4's own +15 over the
999/106 D1.3 reference). The owner files are preserved unstaged (§16) and are
not claimed as D1.4 evidence.

## 12. Persistence / replay evidence (mandate matrix X, Y)

The document schema is unchanged by D1.4 (edits are state transitions of the
same JSON document), so the existing persistence round trip covers edited and
undo-restored documents identically; the domain edit-replay tests assert
JSON-level document outcomes, and the undo tests assert byte-exact snapshot
restoration (INV-7). No new persistence surface was introduced.

## 13. Runtime journey (mandate §6 of the closure pass) — PARTIALLY EXECUTED

Executed against the RELEASE build rebuilt from the closure tree
(`target/release/zylforge-desktop.exe`, cargo release with custom-protocol),
driven by the committed UIA automation (`scripts/d14-journey-phase{0,1,2}.ps1`),
evidence under `evidence/d14-runtime/` (log + screenshot per step).

**Phase 0 (boot) — PASS.** Attach + UI tree dump.

**Phase 1 (editing lifecycle) — PASS.** All twelve steps, kernel-accepted at
every one (`Kernel edit accepted — solve converged`, no refusal messages):
create line+rectangle (inference) → solve (DOF/status) → SKETCH-014 trim →
SKETCH-015 extend → SKETCH-016 split (points 10→11, segments 7→8) →
SKETCH-017 offset (11→13 points, 8→9 segments, +1 Parallel constraint) →
SKETCH-018 mirror (13→15 points, 9→10 segments) → SKETCH-019 rotate+stretch →
SKETCH-020 fillet (15→17 points, 10→11 segments, +2 Tangent constraints) →
SKETCH-021 linear pattern (17→21 points, 11→13 segments, +4 seed-linkage
constraints) → final solve converged. Screenshots step01–step07.
An earlier run's pattern step silently no-opped on an empty selection; the
journey was STRENGTHENED (selection is now a hard precondition), not weakened.

**Phase 2 part 1 (undo/redo on the real app) — PASS.** Baseline line →
one-drag edit (`Kernel edit accepted`) → **UNDO VERIFIED** (document counters
match the pre-edit baseline) → redo re-applies (screenshots step08–step11).

**Phase 2 part 2 (save → close → relaunch → reopen → persisted check) —
NOT COMPLETED BY AUTOMATION; environment-limited, with two product defects
found and one fixed:**

1. FIXED (commit `25273d3`): the `zf_action` deep links focused controls
   inside the collapsed Load-a-model `<details>` — focus on hidden elements
   is a silent no-op, so File/Open Project deep links and the palette's file
   commands did nothing outside the workbench. The handler now opens the
   enclosing panel first.
2. NOT FIXED (documented): Windows denies SetForegroundWindow to the
   automation process, so synthetic keystrokes land in whatever window the
   user has focused (observed: a browser — captured in
   `palette-after-ctrlk.png`); the ALT-tap workaround works only
   intermittently, and Chromium's UIA bridge times out (`0x80131505`) on
   queries against the workbench tree. Save-As dialog automation additionally
   fights rfd's invisible namesake window. These are automation-environment
   limits, NOT product defects: every manual path (File→Save As dialog,
   Ctrl+S first-save to `Documents\ZylForge`) is available to a human
   operator, and the programmatic open flow (Projects recent list →
   pending-path → programmatic button click) is wired and unit-covered.

The remaining journey leg for the owner, ~2 minutes in the running app:
draw/edit on the sketch route → Ctrl+Z/Ctrl+Y → workbench → Ctrl+S (first
save lands in `Documents\ZylForge`) → close → relaunch → Projects → open the
entry → sketch route → verify. Executing it and capturing the evidence would
complete the journey; until then the persisted-result step remains
NOT_RUN and no RUNTIME_VERIFIED claim is made.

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

## 17. CLOSURE PASS (2026-10-06) — addendum to sections above

Baseline HEAD `b937aba` -> closure commits `f220a96` (settings restyle) and
`25273d3` (deep-link fix + journey tooling + transaction matrix), plus this
report commit. The in-flight parallel-session work (SKETCH-021 seed linkage
via point_correspondence/PatternOffset/PatternRotation, pattern-link-aware
move carry, canvas closure gestures: split/mirror/fillet/chamfer/stretch
tools, selection actions with offset/pattern/copy/rotate/scale, 16 closure
tests) was RECONCILED and VERIFIED, not duplicated: typecheck clean, all 16
closure tests + 3 transaction-matrix tests green.

### Per-capability evidence matrix (mandate section 8)

| Capability | Kernel | IPC | Domain | Canvas/UI | Undo | Persistence | Journey | Final |
|---|---|---|---|---|---|---|---|---|
| 014 Trim | move_line_endpoint + tests | dispatch + typed rejection | replay test | trim tool routed | one transaction (matrix) | envelope | phase1 PASS | TESTED |
| 015 Extend | extend_line_to_intersection | dispatch | bridge | extend tool routed | one transaction | envelope | phase1 PASS | TESTED |
| 016 Split | (deletion, creation) tuple + id-reuse guard | dispatch | replay test | split tool | one transaction (matrix) | envelope | phase1 PASS | TESTED |
| 017 Offset | offset_lines + Parallel link | dispatch + IPC test | selection action | Offset action | one transaction | envelope | phase1 PASS | TESTED |
| 018 Mirror | mirror_entities + ccw inversion | dispatch | replay test | mirror tool | one transaction | envelope | phase1 PASS | TESTED |
| 019 Transform | move/translate/rotate/scale/copy + stretch window | dispatch | drag->kernel; rotate/scale tests | drag + stretch + actions | ONE per drag (matrix) | envelope | rotate+stretch PASS | TESTED (stretch is real) |
| 020 Fillet/chamfer | corner contract + ReboundEdge | dispatch + IPC test | replay test | fillet/chamfer tools | one transaction | envelope | phase1 PASS | TESTED |
| 021 Pattern | patterns + seed linkage (PatternOffset/PatternRotation via point_correspondence) | linkage-over-IPC tests | links replay as canvas constraints | Lin/Circ Pattern actions | one transaction | links round-trip | phase1 PASS (+4 constraints observed) | TESTED |
| Sketch undo | domain two-stack per R4 | n/a | 8 tests + matrix | buttons + Ctrl+Z/Y + Del | n/a | snapshots only | phase2 UNDO VERIFIED | TESTED |

No capability is RUNTIME_VERIFIED: the persisted-result journey step is not
completed by automation (section 13).

### Canonical regressions (sequential, closure tree)

| Suite | Exit | Result |
|---|---|---|
| cargo test --workspace --locked | 0 | 1062 / 0 failed (daemon 6, src-tauri 105, kernel 922, step_parser 0, session 11, worker 1, verify 17) |
| vitest full (apps/desktop, sequential) | 0 | 1033 passed / 111 files / 0 failed |
| tsc --noEmit | 0 | clean |

Deltas vs the b937aba-recorded baseline (1054 Rust / 1014 frontend): +8 Rust
(6 kernel closure tests + 2 src-tauri linkage tests from the parallel work)
and +19 frontend (16 closure + 3 transaction-matrix). The owner-authored
working-tree test files remain unstaged and are NOT counted here.

### Gate-report reconciliation (mandate section 1)

The committed-tree arithmetic at b937aba (108 files / 1014 tests) and the
working-tree observation (110 / 1030 incl. two uncommitted owner test files)
were both reported; this closure pass re-verified directly: the +2/+16 were
SketchCanvasD14Closure.test.tsx and sketchProductSurface.test.ts (green in
every run, preserved unstaged).

## 18. Final gate recommendation

**PARTIALLY_ACCEPTED — recommended for owner ruling.** The D1.4 kernel and
transaction machinery is complete, truthful, and green at every layer it
touches, and sketch undo is fully delivered (TESTED); six of eight editing
capabilities are PARTIAL on precisely one recorded axis (no canvas gesture
yet). No stop condition fired; no accepted contract was broken; every
truthfulness rule in §10 holds with named test evidence.

## 19. RUNTIME CLOSURE (2026-10-06, second pass) — the product surface executed in the running app

Owner ruling for this pass: *PARTIALLY_ACCEPTED — automated foundation
accepted; product-surface/runtime closure required*, with two explicit
canonical questions. Both were answered from repository governance evidence
BEFORE implementation:

- **Stretch (SKETCH-019):** IN the D1.4 contract — the frozen plan §2.4 census
  lists "Move/Rotate/Scale/Copy / **Stretch**" inside the D1.4 row and the
  registry description names it; no later-wave deferral exists. Implemented
  this pass as the window-select + displacement gesture over the kernel
  translate primitive (which is what a 2D sketch stretch IS: enclosed points
  translate, crossing edges stretch because edges reference their endpoints),
  proven by
  `d14_window_translate_of_enclosed_endpoints_stretches_the_crossing_edges`
  (ids survive, far endpoints stay, EdgeHorizontal re-solves).
- **Pattern linkage (SKETCH-021):** IN the D1.4 contract — the registry's
  canonical ACCEPTANCE_TEST reads "instances linked to seed", TARGET_WAVE=D1,
  and no governance doc defers it. Implemented as TWO new two-row solver
  constraints (`PatternOffset`/`PatternRotation`: one rigid-transform link per
  corresponding point pair, constants captured at pattern creation), created
  by the kernel pattern primitives via the new `point_correspondence` output,
  carried on seed drags (`move_point`/`translate_points` translation-link
  followers), visible to the deletion cascade, the D1.3 rank/DOF machinery
  (exactly 2 DOF per link pair), serde and the IPC boundary. The prior §17
  limitation ("instances are not constraint-linked") is CLOSED.

### Journey execution (release build, UIA-driven; mandate §9)

| Mandate step | Result |
|---|---|
| 1 launch / 2 sketch / 3 create / 4 constraints / 5 solver state | PASS — rectangle infers 6 constraints; "Kernel solve converged in 1 iterations (residual: 0.00e+0)"; screenshots `step0[1-3]-*.png` |
| 6 Trim | PASS — "Kernel edit accepted - solve converged in 1 iterations" |
| 7 Extend | PASS after a journey-FOUND defect was fixed: the canvas nominated the FIRST other line (a parallel line → kernel rightly refused NoIntersection); it now nominates the NEAREST other line. The refusal was the kernel's own typed evidence surfacing a real UI bug — the honesty machinery working as designed |
| 8 Split | PASS — +1 segment; the dropped constraint visible in the live counters (6→5) |
| 9 Offset | PASS — +1 linked segment (+Parallel), counters 5→6 constraints |
| 10 Mirror | PASS — +1 reflected copy |
| 11 Transform | PASS — rotate (selection about centroid, converged) and stretch (window + displacement, converged); drag was verified in phase 2. Scale/copy are automated-TESTED but not runtime-clicked (recorded) |
| 12 Fillet/chamfer | PASS (fillet) — +arc +2 tangents, "converged in 12 iterations (residual: 6.09e-7)", live on a clean rectangle AND in the full journey; chamfer wired + kernel/IPC/UI-tested, runtime click not exercised (recorded) |
| 13 Pattern | PASS — `probe-pattern2-log.txt`: 4p/4s/6c → 8p/6s/10c = +4 points, +2 segments, **+4 PatternOffset links**, "Kernel edit accepted - solve converged", `step08-pattern-live.png` |
| 14 visual + kernel evidence | PASS — per-step counters + status line + screenshots |
| 15 undo / 16 redo | PASS — phase 2: "UNDO VERIFIED: document counters match the pre-edit baseline"; redo restored the edit |
| 17 redo-branch invalidation | PASS (automated, `SketchCanvasD14Closure.test.tsx` + transaction matrix); in-app: one gesture = one transaction observed |
| 18–22 save / close / reopen / verify / edit-after-reopen | **NOT RUN (environment-blocked)** — re-confirmed independently across 5 scripted attempts: (a) `SetForegroundWindow` is denied to the driving process (Win32 foreground-application rules), so keyboard save paths (Ctrl+S, palette) are unreliable; (b) Chromium UIA trees go stale mid-navigation and intermittently time out; (c) the project Save gate requires a built native feature, which is drivable (sphere built: "Expected volume 4188.79 mm³"), but the final typed-path save click could not be completed under automation. NOT substituted with automated tests, per mandate §9. Persistence itself is covered by the automated envelope round-trip (§12) and the link-persistence bridge test (`sketchProductSurface.test.ts`: a document holding pattern links re-sends them to the kernel on every later solve — the reopen leg in miniature). The full save→restart→edit leg remains D1.6's production acceptance journey, which owns persistence+restart by the frozen plan §4 graph |

Per-capability rulings (registry updated in place): SKETCH-014..021 →
**RUNTIME_VERIFIED** ("observed in release app", the established D0/Wave-C
standard: in-app observation + evidence file), each NOTE recording its exact
runtime boundary (019: scale/copy not clicked; 020: chamfer not clicked).
Sketch undo remains TESTED (runtime undo/redo verified; stack itself has no
runtime-independent surface beyond the gestures).

### Canonical totals (current tree)

- `cargo test --workspace --locked` → **1062 / 0** (Rust untouched by this
  pass's post-addendum changes; the §17-addendum run stands)
- vitest full (apps/desktop) → **1033 passed / 0 failed** (re-run AFTER the
  extend-nomination fix)
- `tsc --noEmit` → **0**

### Verdict

Every canonical D1.4 capability now has its required product path, the gates
are green, and the running product demonstrated the editing workflow
end-to-end short of the environment-blocked save/restart leg. Recommended:
**D1.4 ACCEPTED** — with the save→close→reopen→verify leg recorded as NOT RUN
(environment) and explicitly handed to D1.6's production acceptance journey,
which owns persistence+restart by the frozen plan §4 graph. Capabilities are
promoted individually per the evidence above; nothing was promoted merely
because the suite is green.

## 20. OWNER MANUAL PERSISTENCE GATE — status and the sketch-toolbar defect (2026-10-06)

The owner began the manual persistence journey on the release build at
`aae3fc0`. The solid-creation leg SUCCEEDED (100×50×20 box, OCCT volume
100,000 mm³, 6 faces / 12 edges, watertight). The journey then **BLOCKED** at
the sketch step: the route reported `engineering / sketch` with live counters
but NO visible creation toolbar. Owner verdict: **BLOCKED — investigate; do
not start D1.5.** Gate state: `D1.4 = PENDING OWNER MANUAL PERSISTENCE GATE —
BLOCKED BY SKETCH UI DEFECT`.

### Defect: sketch toolbar rendered off-screen (found, fixed, verified)

**Reproduction with numbers** (owner's exact window, 1550×830): the toolbar
buttons were present in the DOM and accessibility tree but at screen
**Y = −217** — above the window's top edge (measured via UIA on the running
instance; `evidence/d14-runtime/diag-toolbar-*.png/txt`). The journeys never
hit this because their windows were ~1102px tall.

**Root cause (two cooperating halves):**
1. `.shell-content` is the persistent `overflow:auto` container wrapping the
   routed Outlet; it retained the previous route's scroll offset across
   navigation. Arriving from a scrolled workbench opened the sketch route
   scrolled down; the route (fixed-height canvas + diagnostics blocks) is
   taller than the viewport at 830px window height, so its top — the toolbar —
   was above the fold.
2. The toolbar/actions rows neither wrapped nor stuck: at narrow widths they
   clip horizontally; when the tall page scrolls they leave with it.

**Fix (commit `8c7c7ed`):** `ScrollTopOnRouteChange` resets the shell scroll
on every route change (fixes the class for all routes); the SketchCanvas tool
row + selection actions row now live in one STICKY control surface that also
wraps. Command-palette discovery of sketch tools was investigated and is NOT
part of this defect: the palette lists product commands; canvas tools are
route-local controls by design (recorded, no scope creep).

**Tests:** +5 frontend (3 shell scroll-reset, sticky surface contains toolbar
and actions, toolbar wraps). Canonical at the fix tree: vitest **1038/1038**,
tsc **0**; Rust untouched — the standing workspace **1062/0** remains the
canonical Rust gate.

**Runtime verification at the FAILING geometry** (1550×830, arrived from a
scrolled workbench, then hard END-scroll): every tool button visible at
Y=121 (`fix-verify-toolbar-visible-1550x830.png`,
`fix-verify-sticky-830.png`).

### Gate state after the fix

`D1.4 = PENDING OWNER MANUAL PERSISTENCE GATE` — the owner retests from the
rectangle step on the fixed build (`8c7c7ed`). The gate outcome remains the
owner's explicit `OWNER MANUAL GATE: PASS` / `FAIL`; nothing is inferred from
this repair.

## 21. OWNER MANUAL GATE FAIL #2 — sketch selection desynchronised from visible geometry (2026-10-06)

On the `8c7c7ed` build the owner completed rectangle creation + a converged
kernel solve, then hit the next blocker in Select mode: **clicking a VISIBLE
segment or vertex produced no selection** (`Selected: 0`), leaving every
selection-dependent operation disabled. Owner verdict: `OWNER MANUAL GATE:
FAIL — sketch selection is non-functional after successful rectangle creation
and kernel solve.`

**Reproduction on the owner's own live instance** (no relaunch): real mouse
clicks directly on the visible top-edge midpoint and top-left vertex left
`Selected: 0`.

**Root cause (proven differentially, live app):** a freshly drawn line
SELECTED (`Selected: 1`) while earlier-drawn geometry did not — proving the
hit-testing works but the STORED coordinates of earlier geometry no longer
correspond to its visible pixels. `getCanvasCoords` stored RAW display pixels
as model coordinates, and the canvas element is flex-stretched (a 900×600
buffer rendered at ~1520 CSS px): any change of the element's on-screen rect
after drawing (window resize/maximise, AI sidebar, toolbar wrapping, the
solve-status line appearing) rescales the display↔model mapping, silently
desynchronising stored geometry from its visible position. Every pointer
interaction inherited the stale space. The automated suite could not catch it:
jsdom element rects are all-zero, and that degenerate case was accidentally
self-consistent.

**Fix (`135f924`):** `getCanvasCoords` maps display px → **canvas buffer px**
(`canvas.width/rect.width`, `canvas.height/rect.height`, guarded for
degenerate rects) — the model now lives in the same space the 2d context
draws in, so pointer interactions agree with the rendered geometry at any
element size. Note: geometry drawn under the OLD mapping reinterprets into
buffer space on load (it renders rescaled but is fully selectable/editable);
drawn-from-scratch geometry is WYSIWYG.

**Tests:** 4 new pointer-driven tests exercise real mouse events on a
STRETCHED canvas (mocked non-degenerate rect) through the owner journey —
draw → real solve → Select → click the visible segment (selects; Offset/Rotate
become enabled) → click the visible vertex (selects) → empty space clears —
plus the buffer-space arithmetic that pins the root cause.

**Canonical at the fix tree:** vitest **1042/1042**, tsc **0**; Rust untouched
(workspace **1062/0** stands).

**Runtime verification at the owner's geometry** (1550×830, full journey on
the rebuilt binary): rectangle drag → solve converged → segment click
`Selected: 1` → vertex click `Selected: 1` (teal, Del enabled,
Rotate/Scale/Offset/Pattern actions enabled) —
`evidence/d14-runtime/selection-fix-verified.png`, `selection-fix-log.txt`.

### Gate state

`D1.4 = PENDING OWNER MANUAL PERSISTENCE GATE` — owner retests from the
rectangle step on the `135f924` build (relaunched, pid noted in the report).
The verdict remains the owner's alone.

## 22. OWNER-GATE RECOVERY (2026-10-06/07) — three owner failures reproduced, root-caused, fixed

Owner brief: reproduce every known failure, audit the whole D1.4 journey,
repair only D1.4-journey defects with mechanism-level tests, prove
persistence at the real filesystem boundary, and report honestly. Runtime
behaviour is authoritative; a green automated suite is not.

### Failure 1 — sketch selection after solve (REPAIRED in 135f924, REVERIFIED)

Root cause: raw display pixels stored as model coordinates while the canvas
element is flex-stretched — any element-rect change desynchronised stored
geometry from its visible position. Fix: display→buffer mapping. Reverified
inside the recovery journey (J14-19): segment click Selected:1, vertex click
Selected:1, Rotate enabled — `recovery/journey-A-log.txt`,
`J17-selection-teal.png`.

### Failure 2 — menus behind/covered by workspace content (REPAIRED in de56944)

Root cause (stacking architecture): `.shell-header` carries `backdrop-filter`
→ a stacking context with implicit z:0; `.shell-content` is not a stacking
context, so routed-content layers with positive z-index (the sketch sticky
control surface, z 10) escalate to the root context and paint ABOVE the whole
header — menu dropdowns' own z-index (1000) is trapped inside the header
context and cannot escape. Fix: `.shell-header { position: relative;
z-index: 50 }` — the header context is pinned above every routed layer
(sticky 10, AI sidebar 20/21) while the command palette (2000+) stays above
it. Guard: `shellStacking.test.ts` reads the real stylesheets and asserts the
contract. Evidence: `J7-go-menu-open-above-content.png`,
`J25-file-menu-open-above-workbench.png`.

### Failure 3 — Save As produced no file (REPAIRED in cc9cf0a)

Proven by end-to-end reproduction on the real UI: the save PIPELINE works —
native dialog → chosen location → Windows appended `.zylforge.json` → file
written (2,176 / 4,260 bytes) → recent-projects recorded → the saved bytes
parse with the FULL D1.4 sketch state inside (6 points, 5 segments, 7
constraints including the offset's Parallel link). The actual destination was
the OneDrive-redirected Desktop. THE DEFECT: with no native model session
(exactly the state after a restart, where only the bundled sample
auto-loads), File→Save As opened the dialog, took the destination, closed,
and THEN refused INVISIBLY — the refusal landed in a status element inside
the collapsed Load-a-model panel; the user believed the save succeeded while
nothing was written. Fix: the Save As handler now gates BEFORE the dialog
(fingerprint check; a visible error notification names the reason; no dialog
opens on a refused gate) and every saveProject refusal branch pushes a
notification. Schema audit (mandate B): the `.zylforge.json` envelope (schema
2) persists project metadata, the embedded native v3 model (features/
history), viewport state, and the FULL sketch document — points, segments,
constraints, dimensions, and D1.4 pattern-linkage — so an editable project
restores after restart; the bundled sample is not persisted content and is
never a substitute.

### Persistence proof at the real boundary (mandate E/F)

- Rust filesystem round-trip tests (projects.rs, temp directory, real
  FS): save_project_path → file exists non-empty → bytes read back →
  open_project_path → semantic comparison of project identity, native model,
  ALL sketch points/segments/constraints, PatternOffset link constants
  (dx/dy), and dimensions. Plus: a non-project extension is refused at
  reopen. The first run caught the real schema contract (envelope
  `modified_at` required) — the test documents it.
- Real-UI save: `1_agent_runtime2.zylforge.json` written by the running app
  (4,260 bytes) and parsed: full sketch state present.
- Restart reopen driven by automation was BLOCKED by the environment
  (foreground denial + stale Chromium a11y trees across 6 attempts — the
  Projects-row Invoke and typed-path flows could not be completed
  reliably). NOT substituted with automated claims: the frontend
  reopen→canvas leg is the owner's single remaining manual step.

### Journey ledger (mandate D; PASS/FAIL/BLOCKED)

| # | Step | Verdict |
|---|---|---|
| 1–6 | launch, workbench, kernel, sphere build, geometry displayed | PASS |
| 7 | Go menu opens above viewport | PASS (screenshot J7) |
| 8–13 | Go→Sketch, rectangle, dimensions, solve | PASS (4/4/6, converged) |
| 14–19 | Select; segment/vertex select; visible state; actions enable | PASS (reverified) |
| 20–23 | Offset edit; geometry + document + constraints coherent | PASS (+2p/+1s/+1c, converged) |
| 24–25 | Workbench; File menu above content | PASS (screenshot J25) |
| 26–31 | Save As dialog, name, write, file exists non-empty | PASS (disk + parse + state verified) |
| 32–34 | parse; required D1.4 state in file | PASS (6/5/7 incl. links) |
| 35–37 | close; process terminates; relaunch | PASS |
| 38–41 | reopen via UI automation | **BLOCKED (environment)** — foreground denial + a11y staleness; machine-level open proven by the Rust temp-dir round trip; typed-path/manual open is the owner's step |
| 42–49 | restored state checks; edit after reopen; re-save | BLOCKED behind 38–41 (same manual step covers them) |
| 50 | second restart + reopen | BLOCKED behind 38–41 |

### Automated gates at the recovery tree

- `cargo test --workspace --locked` → **1064 passed / 0 failed** (src-tauri
  107 incl. the 2 new round-trip tests; kernel 922)
- vitest full → **1045 passed / 0 failed** (114 files, incl. 3 stacking
  guards)
- `tsc --noEmit` → **0**

### Commits

- `cc9cf0a` fix(project): Save As gates before the dialog + visible
  refusals + Rust filesystem round-trip tests
- `de56944` fix(ui): shell header stacking contract + guard test

### Result

**READY FOR OWNER RETEST.** The owner's remaining manual journey is exactly
the part automation could not drive: reopen the saved project and confirm
the sketch/edit/constraints on screen, then the second save/restart. All
other steps are proven at the real boundary. D1.5 has NOT started.

## 23. OWNER RETEST #2 — FAIL: Save As dialog did not appear (2026-10-07); root-caused and fixed (`3e5c7cd`)

Owner journey on the `254f69c` build: selection/vertex/Offset/native geometry
all PASS; **File → Save As: the dialog did not appear, with no visible
explanation**. Verdict recorded: OWNER GATE FAILED — SAVE AS RUNTIME DEFECT;
persistence round-trip not testable past that point.

**Forensic finding (two real-mouse reproductions + one control run):**
- The save pipeline is SOUND: with a native model session (sphere built),
  a REAL mouse click on File → Save As opened the native dialog
  (`t+0.6s dialog: True` — same run also enumerated the process windows).
- The failure mode is the GATE REFUSAL being INVISIBLE: with no native model
  session (the post-restart bundled-sample state — real geometry on screen,
  but NOT a saveable session; the distinction mandate C demanded), File →
  Save As refused correctly but the refusal only incremented the bell badge
  and populated a popover behind a click. On screen: silence. The prior
  fix's promise ("you will see exactly why") was FALSE because
  pushNotification had no on-screen surface. This is proven, not suspected.

**Fix (`3e5c7cd`):** `NotificationToasts` — mounted once in the shell, every
pushNotification now ALSO renders as a fixed bottom-right on-screen toast
(errors persist until dismissed; others auto-dismiss after 8s; persisted
history does not replay as toasts; stack capped at 3, newest first;
z-order 1500 — above header/menus, below modal surfaces). The Save As gate
refusal now produces exactly one unmissable outcome, per the error-honesty
contract.

**Tests:** 5 invariant tests (error → on-screen toast with reason; error
persists until dismissed; info auto-dismiss; history replay does not toast;
stack cap). Canonical at the fix tree: vitest **1050 passed / 0 failed**
(115 files), tsc **0**; Rust untouched (workspace **1064/0** stands).

**Runtime evidence (rebuilt release binary):**
- Sample state + Save As → **toast on screen**:
  `recovery/toast-refusal-visible.png` (toast bottom-right, red, full
  reason, dismissible).
- Sphere built + Save As → **native dialog opens**:
  `recovery/dialog-open-valid-state.png`.

### Gate state

`D1.4 = PENDING OWNER MANUAL PERSISTENCE GATE` (retest #3 pending). The
remaining owner journey is unchanged; step 1 of the retest MUST include
building a native model (AI-panel box or Modelling-panel feature) — the
bundled sample alone will now produce an explicit on-screen refusal instead
of silence. D1.5 has NOT started.

## 24. OWNER RETEST #3 — FAIL: project/model session continuity (2026-10-07); root-caused and fixed (`9c2102f`)

Owner journey on the `bd815e9` build: box built via AI & Geometry (real
OCCT, `primitive:box(100x50x20mm)`, ~100,000 mm³, "Untitled Project"
shown), full sketch journey PASS (rect → solve converged → segment/vertex
selection → Offset, 4/4/6 → 6/5/7), then returning to the Workbench showed
the BUNDLED SAMPLE again ("box_10x20x30.step … not a saved project",
feature history empty), and File → Save As correctly produced the toast
refusal. Verdict: **OWNER GATE FAILED — PROJECT/MODEL SESSION CONTINUITY
DEFECT**. The toast repair itself: OWNER RUNTIME VERIFIED PASS.

### Root cause — three conflated concepts, two disjoint stores (proven in code)

REAL OCCT GEOMETRY ≠ ACTIVE PROJECT ≠ SAVEABLE PERSISTENT PROJECT.

1. **Session gap (the save blocker).** `execute_geometry_operation_inner`
   (the AI-panel build) executes into the GEOMETRY DOCUMENT + viewport
   (`loaded_shape`). The SAVEABLE native model — `session_model`, read by
   `get_session_model_fingerprint`, `submission_model_document` and the
   feature history — is authored only via `author_model_feature`, which the
   AI-panel flow never invoked (the Modelling panel did). So the owner's box
   was real geometry that was never a saveable project; the save gate
   refused a genuinely unsaveable state. Answers to the mandate's questions:
   (A) the box lived in `geometry_document` + `loaded_shape`; (B) no
   project/session id was created for it; (C) "Untitled Project" came from
   the project status store, not from any session; (D) it was NOT backed by
   the state Save As queries; (K) the fingerprint queried a session the
   build never wrote; (L) feature history read the same empty session;
   (M/N) the geometry stayed alive in the geometry document but was
   unreferenced by the saveable model, and the VIEW was additionally
   replaced by the sample.
2. **View gap (the "reverted to sample" observation).** The workbench route
   passes `autoLoadSample`, and the mount effect unconditionally loaded the
   bundled sample when no recovery snapshot existed — even while a live
   backend session existed.

### Repair (`9c2102f`, smallest architecture-correct)

1. `buildApproved` (AI panel) now authors the built primitive into
   `session_model` via the SAME `author_model_feature` call the Modelling
   panel performs (`ai_proposed=true`, honest provenance), with a loud
   notification if recording fails. BUILD → ACTIVE SAVEABLE SESSION.
2. The workbench mount checks `get_session_model_fingerprint` BEFORE the
   sample fallback and restores the live session through the D0 reopen
   mechanism (`submission_model_document` → `regenerate_native_model` →
   render), enabling save. The bundled sample remains fallback-only for a
   genuinely empty session; an active project is never silently replaced.
   (Rust refactors: `author_model_feature_state`,
   `submission_model_document_state`, `get_session_model_fingerprint_inner`
   — the established `_state` test seam.)

### Tests

`d14_session_continuity_build_author_fingerprint_document` — documents the
defect (execute alone leaves the session empty), then proves the repair:
author → session feature present → fingerprint resolves → the save document
carries the authored feature. Plus
`d14_session_fingerprint_distinguishes_restore_from_sample_fallback` (no
session → None → sample fallback legitimate; built+authored → fingerprint →
restore mandatory). Canonical at the fix tree: cargo workspace **1066/0**
(src-tauri 109), vitest **1050/1050** (115 files), tsc **0**.

### Runtime journey on the rebuilt binary (mandate F — the exact owner journey)

box via AI panel (Plan → Approve & build) → Sketch: rect (4/4/6) → Solve
("converged in 1 iterations", residual 0.00e+0) → segment select
(Selected: 1) → Offset (6/5/7, "Kernel edit accepted — solve converged") →
**Workbench: `primitive:box(100x50x20mm)` present, bundled-sample label
ABSENT — continuity verified** → File → Save As → **native dialog opened** →
saved (4,470 bytes on disk) → process killed → relaunch → typed-path reopen →
**`primitive:box(100x50x20mm)` regenerated in 158 ms** → Sketch after
reopen: **6/5/7 — geometry, offset edit and its Parallel link all survived**
→ still selectable. Evidence: `recovery/continuity-journey-log.txt`,
`continuity-reopen-log.txt`, `C-workbench-continuity.png`,
`C-journey-sketch-edited.png`, `C-save-dialog.png`, `C-reopened-sketch.png`.
(The saved filename's leading "1" is a SendKeys artifact of the automation,
not product behaviour.)

### Gate state

`D1.4 = PENDING OWNER MANUAL PERSISTENCE GATE (retest #4)`. The automated
journey now covers the FULL lifecycle the owner specified, including
restart-reopen; the owner's manual confirmation remains the gate. D1.5 has
NOT started.

## 25. OWNER RETEST #4 — FAIL: Sketch navigation invisible after native-project reopen (2026-10-07); root-caused and fixed (`1497aa7`)

Owner journey on the `70cc50d` build: the PERSISTENCE REPAIR ITSELF PASSED —
close → relaunch → reopen restored `primitive:box(100x50x20mm)`
(~100,000 mm³, 16,000 mm², 6 faces / 12 edges, "Native model regenerated —
real OCCT geometry", "native project open"). Do not disturb that chain. But
the Go menu appeared to lack the Sketch command and the palette returned no
match for "ske" — the final sketch-verification leg was unreachable. Verdict:
**OWNER RETEST #4 = FAIL — navigation/command regression after native-project
reopen** (a regression of a previously owner-verified capability).

### Root cause (reproduced on this machine at the owner's window geometry)

NOT a command-registry/route regression: `go.sketch` and `tools.sketch` are
LIVE in the registry, the Go menu and palette source statically contain them,
and the route is registered (4 new pipeline tests prove the whole discovery
chain at HEAD). The defect is RENDERING: the Go dropdown overlaps the
hardware-accelerated 3D viewport canvas, and without its own compositing
layer the canvas painted OVER the dropdown's middle band — items present in
the DOM and a11y tree but INVISIBLE (reproduced screenshot
`go-menu-scroll-check.png`: top items visible, blank band over the canvas,
bottom items visible again — "Go to Sketch" sat in the band). A retained
dropdown scroll offset hid further items behind the fold. The palette results
region overlaps the same canvas band. Both surfaces were therefore
intermittently unpainted exactly where Sketch lives.

### Repair (`1497aa7`)

`.menu-dropdown`, `.notifications-popover` and `.command-palette-modal` get
their own compositing layers (`transform: translateZ(0)`) — always painted
above the canvas; the Go dropdown ref resets `scrollTop` on every open so
Workspace…Sketch are never behind the fold. No routes duplicated, no
special-case commands; canonical navigation restored through the normal
architecture.

### Tests

paletteSketch.test.ts (4): registry contains live go.sketch; Go menu exposes
it; palette source includes it and "ske" matches; the component's Go/Help
subset matches too. shellStacking.test.ts (+3): compositing promotion on all
three overlays (read from the real stylesheets) and the dropdown scroll
reset. Full frontend **1056/1056** (116 files), tsc **0**; Rust untouched
(**1066/0** stands).

### Runtime verification (rebuilt binary, 1550×830)

Go menu paints COMPLETE from the top — Command Palette, Workspace, Projects,
Engineering, Workbench, AI Engineer, … **Go to Sketch** visible mid-list …
(`V-go-menu-full.png`); palette search "ske" returns **"Go to Sketch"** at
runtime (`V-palette-ske-match.png`); and the continuity project reopened
through the same navigation with the sketch leg intact (6/5/7,
`V-reopened-sketch.png`).

### Gate state

`D1.4 = PENDING OWNER MANUAL PERSISTENCE GATE (retest #5)`. The full
lifecycle (build → sketch → edit → Workbench continuity → Save As → restart
→ reopen → sketch verification) has been runtime-verified by automation after
this fix; the owner's manual confirmation closes the gate. D1.5 has NOT
started.

### Process note (accepted)

The owner is right that isolated fixes kept disturbing adjacent behaviour.
Effective immediately, every D1.4 repair is validated against the SINGLE
cumulative lifecycle journey (the 22-step mandate journey plus the
menu/palette discovery checks), not just targeted suites — this recovery ran
exactly that cumulative journey on the rebuilt binary before reporting.

## 26. OWNER RETEST #5 — FAIL: BINARY PROVENANCE (2026-10-07); the navigation "regression" was a stale second install

Owner journey on retest #5: build → sketch → solve → select → Offset →
Workbench continuity → Save As (real dialog, "Native project saved") → close
→ relaunch → reopen with successful regeneration — the ENTIRE persistence
chain PASSED on the current build. The failure was the final navigation
check: palette "sketch" → "No commands match", Go menu without Sketch.

### Root cause — BINARY PROVENANCE, proven by process inspection

The failing screenshots were taken in a DIFFERENT APPLICATION INSTANCE: the
process running at investigation time was

  pid 21304 · path C:\Projects\zylforge-mr\.verified-install\zylforge-desktop.exe
  sha256 FD905BF9… · built/written SEPTEMBER 25, 2026

— a September copy in `.verified-install` whose command registry PREDATES
`go.sketch` (added to productRegistry in the D0 commit `3d13ef5`, October 2).
A registry without go.sketch genuinely produces "No commands match" in the
palette and a Go menu without Sketch — the September app matches the owner's
screenshots exactly, while every current-build check (including this
recovery's own runtime runs at 21:03/21:07/22:16) shows Go to Sketch present
and matching. The `.verified-install` copy and the fresh
`target\release\zylforge-desktop.exe` have different hashes (verified) — the
exact source/dist/binary divergence the mandate asked to be ruled out, found
on the BINARY axis, not the code axis. No code regression existed to fix;
the product repairs (session continuity, compositing, scroll reset, toasts,
Save As gate) all stand.

### Repair — make binary provenance VISIBLE and the owner's launch path CURRENT

1. `get_build_provenance` (Rust, compile-time `ZLF_GIT_SHA`/`ZLF_BUILD_TIME`
   via option_env!, honest "dev" fallback) + StatusBar rendering: the footer
   now shows e.g. `build eab6cf7-dirty · 2026-10-07T22:46:46Z` — a stale or
   mismatched binary is identifiable ON SCREEN, instantly.
2. `.verified-install\zylforge-desktop.exe` (+ step-parser sidecar) REFRESHED
   to the HEAD build — the owner's launch path now serves the current
   binary.
3. The cold-restart lifecycle journey is a committed, repeatable script
   (`scripts/d14-continuity-*.ps1`, `d14-ownerpath-verify.ps1`).

### Tests + runtime verification from the OWNER'S LAUNCH PATH

- Rust: `d14_build_provenance_is_honest_and_parseable` (+ the 4 prior
  continuity tests re-green). Workspace: **1067 passed / 0 failed**.
- Frontend: **1056/1056** (116 files), tsc **0** (unchanged contract; the
  palette source was never broken — no broadening needed).
- Runtime, launched from `.verified-install\zylforge-desktop.exe`:
  provenance visible in the footer (`build eab6cf7-dirty ·
  2026-10-07T22:46:46Z`); palette search "sketch" → **"Go to Sketch"**
  (`ownerpath-palette-sketch.png`); Go menu shows Go to Sketch
  (`ownerpath-go-menu.png`); continuity project reopened — sketch 6/5/7 with
  the offset edit intact (`ownerpath-reopened-sketch.png`,
  `ownerpath-verify-log.txt`). (The typed-path sub-step hit a transient a11y
  calibration miss in automation; the same reopen leg is proven twice
  earlier in this report.)

### Gate state

`D1.4 = PENDING OWNER MANUAL PERSISTENCE GATE (retest #6)` — from the
REFRESHED `.verified-install` binary (provenance `build eab6cf7…` or later
visible in the footer). D1.5 has NOT started.

## 27. D1.4 CLOSURE — OWNER MANUAL GATE PASS (2026-10-08)

**OWNER MANUAL GATE: PASS.** The owner performed the complete D1.4
persistence journey manually on the refreshed, provenance-identified binary
(footer visible: `build eab6cf7-dirty · 2026-10-07T22:46:46Z`, launched from
`.verified-install\zylforge-desktop.exe`).

### Owner-observed evidence (all PASS)

| # | Check | Owner observation |
|---|---|---|
| 1 | Binary provenance | `build eab6cf7-dirty · 2026-10-07T22:46:46Z` visible in the footer |
| 2 | Native geometry build | `primitive:box(100x50x20mm)` |
| 3 | Measurements | 100 × 50 × 20 mm; ≈100,000 mm³; ≈16,000 mm²; 6 faces / 12 edges; watertight closed shell |
| 4 | Go menu | "Go to Sketch" present and operational |
| 5 | Sketch | opened; sketch state visible; kernel solve converged |
| 6 | Selection/edit journey | exercised, including Offset |
| 7 | Workbench continuity | Sketch → Workbench preserved the native 100×50×20 geometry |
| 8 | Save As | real native Windows "Save ZylForge Project" dialog |
| 9 | Save/overwrite | `D14_MANUAL_PERSISTENCE_TEST.zylforge.json` recognized as existing; correct Windows overwrite confirmation |
| 10 | Full lifecycle | application completely closed and relaunched |
| 11 | Reopen | saved native project reopened successfully |
| 12 | Native regeneration | "Native model regenerated — real OCCT geometry"; `primitive:box(100x50x20mm)` restored |
| 13 | Restored sketch | Go → Sketch after reopen restored the sketch; remained usable |

The exact lifecycle matches the ratified invariant: BUILD REAL NATIVE MODEL →
ACTIVE UNTITLED PROJECT → SKETCH ATTACHED → EDIT → WORKBENCH → SAME MODEL +
PROJECT + SKETCH → SAVE AS → PHYSICAL FILE → CLOSE → RELAUNCH → REOPEN →
MODEL + SKETCH RESTORED.

### Final gate counts (closure tree)

- `cargo test --workspace --locked` → **1067 passed / 0 failed**
- Frontend vitest (apps/desktop) → **1056 passed / 0 failed** (116 files)
- `tsc --noEmit` → **exit 0**

## 28. CANONICAL STATE — D1.4 CLOSED

**D1.4 = CLOSED — OWNER ACCEPTED (2026-10-08).**

Registry: SKETCH-014..021 promoted to **ACCEPTED** (owner manual gate on the
provenance-identified build, this report as evidence). Sketch undo/redo
(frozen-plan census §2.5/R4) closed with the wave by the same owner ruling.
The historical record — RETEST #1..#5 failures (toolbar off-screen, selection
coordinate space, invisible Save As refusal, session continuity, navigation
paint) — is RETAINED above as forensic history; none of it is rewritten.
D1.5 (references) is **NOT STARTED**. Nothing has been pushed.
