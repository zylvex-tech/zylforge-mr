# ZylForge Wave B Execution — 2026-09-28

## Scope and protection

- Repository: `C:\Projects\zylforge-mr`, branch `main`, HEAD `49c5abe`.
- Worktree: 341 dirty entries preserved from Wave A (191 tracked modified + 150 untracked). `stash@{0}` intact. No commit, push, merge, deploy, publish, reset, clean, checkout, or restore was run.
- This record covers Wave B only. Wave-A states are restated where they are the baseline.

## Git state (the reported contradiction, resolved)

The earlier report's "worktree is clean" line was WRONG; the correct statement is: the worktree carries the protected Wave-A dirty state (341 entries) and all Wave-B work is uncommitted on top of it. Verified by `git status --short` (341 entries), `git diff --stat` (large, multi-crate), `git stash list` (`stash@{0}` present).

## Wave B capability truth

| Item | Capability | State | Evidence / limit |
|---|---|---|---|
| B1 | Sketch system audit | DONE | Canonical matrix updated (see `SKETCH_SOLVER_RECONCILIATION_2026-09-27.md`). Kernel 14 constraint types, lines+circles; arcs/splines documented kernel gaps; tangent simplified; trim/extend frontend-only. |
| B1 | Solver DOF diagnostics | IMPLEMENTED, TESTED | `SolveResult.dof` + `SolverStatus` from Jacobian RANK at the solution (rank via Gaussian elimination, pinned columns excluded). Redundant constraints counted once (DOF 3 test pins rank over counting). `conflicting` for unsatisfiable systems. IPC `sketch_solve` returns `dof`+`status` (internally tagged). Kernel 10/10 sketch tests. Canvas display of the evidence NOT wired (frontend display still uses its own solver diagnostics). |
| B2 | Revolve Add | TESTED (pre-existing) + verified | Full slice existed (plan→session→feature→regen→UI). Pappus-exact regen test (`regen_revolve_path_measures_pappus_torus_slice`). Angle/axis validation kernel+IPC+frontend all present. |
| B2 | Revolve Cut | IMPLEMENTED, TESTED | NEW full slice: `RevolveCut` planned op (discriminant 31) → session replay (revolve+boolean subtract vs named target) → `FeatureKind::RevolveCutPath` + v3 serde both ways → authoring (target-required validation, explicit input dependency, summary) → regen arm → capability gate → desktop validation (`REVOLVE_CUT_*`) → frontend domain type/validation/panel control. Tests: Pappus groove volume regen test (exact), 4 authoring tests (input dependency, missing-target refusal, regen round-trip, approval-byte binding). |
| B3 | Hole | IMPLEMENTED, TESTED (correctness FIXED) | **Placement defect fixed**: the replay bridge previously DISCARDED `position` (`position: _`) and `direction` (`let _ = direction`) and drilled at the origin along +Z — contradicting the approval summary. Now the worker rotates the tool cylinder +Z→direction (minimal rotation) and translates to `position`. **Through-all added** (`through_all: true` derives tool depth from the target's bounding box; authored depth ignored). Depth now required only for blind holes. Tests: exact-volume placement pin (π·4²·10 ≈ 502.65 mm³), through-all with garbage depth, −Z direction honored. Counterbore/countersink/threads: NOT_IMPLEMENTED (per directive, honest subset). |
| B4 | Fillet / Chamfer | TESTED (pre-existing, verified) | Full slices existed; regen tests assert bounded volume reduction + watertightness; edge-selection validation at IPC+domain; persistence via `edges` role. No repair needed. |
| B5 | Shell | TESTED (pre-existing, verified) | `ShellActive` with face resolution (geometric-key matching across topology changes — Stage 1), fail-closed on stale face ids (regen test). Impossible thickness → kernel error. |
| B6 | Draft / Rib | Draft TESTED; Rib NOT_IMPLEMENTED | Draft runs via `BRepOffsetAPI_DraftAngle` with a dual-outcome honest test. **Rib has no kernel operation, no planned op, no feature kind — correctly NOT implemented rather than approximated.** |
| B7 | Patterns | TESTED (pre-existing, verified) | `RectPatternActive`/`CircPatternActive` with counts/spacing/angle validation (≥1, positive spacing/angle); regen tests measure every instance. **Documented limitation**: patterns source the ACTIVE body (feature-order semantics), not an arbitrary named feature reference. |
| B8 | Mirror | IMPLEMENTED, TESTED (extended) | Was explicit-plane only. **Extended per directive to exercise CAD-013**: `MirrorActive.plane_feature` names a work plane; `resolve_mirror_plane` bakes the plane's frame at plan time; authoring refuses a mirror whose coordinates don't match its named plane; regeneration re-checks (`MIRROR_OFF_PLANE` / `MIRROR_NORMAL_OFF_PLANE`); approval bytes bind the plane reference. 5 new workplane tests; transform remains real OCCT mirror. |
| B9 | Sweep | TESTED (pre-existing, verified) | profile+spine contract, ≥2 spine points, regen prism-volume test. Guide/discontinuity cases rely on OCCT failure (fail-closed). |
| B10 | Loft | TESTED (pre-existing, verified) | ≥2 sections, ruled flag, frustum-volume regen test. Guide rails NOT_IMPLEMENTED (per directive). |
| B11 | History hardening | IMPLEMENTED, TESTED | New `history_tests.rs` (5 tests) on the canonical chain plate→plane→attached pad→pocket: upstream dimension edit propagates with EXACT volume pins (incl. the honest two-slab delta — the document retains the pre-cut body alongside the cut result); deterministic regeneration (volume/centre/faces/topology digest stable across runs); suppression blocks only dependents (`plan.blocked`, chain otherwise proceeds); missing parent fails the plan loudly (`REFERENCE_INVALIDATED`), never regenerates blindly; chain survives save/reopen with derivation + attachment intact. Topological naming: shell's geometric-key face resolution is the existing adversarial defense (stale-face test); no NEW naming instability was introduced by Wave B ops (RevolveCut binds by FEATURE, not topology index). |

## Test evidence (exact commands)

| Command | Result |
|---|---|
| `cargo test -p zylforge-kernel --locked` | 756 passed, 0 failed (mid-session measurement, before mirror extension; see workspace total below) |
| `cargo test -p zylforge-kernel history_tests --locked` | 5 passed, 0 failed |
| `cargo test -p zylforge-kernel workplane --locked` | 27 passed, 0 failed (22 + 5 mirror) |
| `cargo test -p zylforge-kernel regen_hole --locked` | 3 passed, 0 failed |
| `cargo test -p zylforge-kernel regen_revolve --locked` | 2 passed, 0 failed |
| `cargo test -p zylforge-kernel model:: --locked` | 141 passed, 0 failed |
| `cargo test -p zylforge-kernel sketch --locked` | 10 passed, 0 failed |
| `cargo check --workspace --locked` | 0 errors |
| `tsc --noEmit` (apps/desktop) | clean |
| `vitest run src/domain/modelling.test.ts` | 57 passed |
| `vitest run src/domain/sketch.test.ts` | 14 passed |
| `vitest run src/components/engineering/ModellingPanel.test.tsx` | 32 passed |
| `cargo test --workspace --locked` | **890 passed, 0 failed** (kernel 786, desktop 69, daemon 6, session 11, worker_protocol 1, verify 17) — Wave-A baseline was 868; +22 tests, 0 regressions |
| `vitest run` (full frontend suite, clean rerun) | **862 tests passed, 0 failed across 102 files** (every test file on disk ran; no unhandled errors on the clean pass). The first pass measured 815/100 with 2 unhandled worker errors that silently dropped 2 files — the known Windows worker-timeout flake from Wave A; the rerun confirms 0 failures and no deleted tests. Wave-A acceptance claimed 855/102; +7 = the tests added in Wave B. |

## Files changed in Wave B

Kernel:
- `crates/kernel/src/geometry/session.rs` — hole worker handler: direction/position validation, rotation, translation, through-all depth derivation
- `crates/kernel/src/geometry/protocol.rs` — `HoleParams.through_all`
- `crates/kernel/src/plan/mod.rs` — `RevolveCut` op + canonical bytes + summary + dispatch; `HoleActive.through_all` + real placement dispatch; `MirrorActive.plane_feature` + bytes + summary
- `crates/kernel/src/model/mod.rs` — `FeatureKind::RevolveCutPath`
- `crates/kernel/src/model/serde_v3.rs` — `revolve_cut_path` both directions
- `crates/kernel/src/model/authoring.rs` — `RevolveCut` params/validation/inputs/summary; `Hole.through_all`; `Mirror.plane_feature` + plane verification
- `crates/kernel/src/model/regenerate.rs` — `RevolveCutPath` arm; `HoleBody.through_all`; `MirrorBody` plane re-check
- `crates/kernel/src/model/capability.rs` — RevolveCut gate + name
- `crates/kernel/src/model/workplane.rs` — `resolve_mirror_plane`, `verify_mirror_on_plane`
- `crates/kernel/src/model/tests.rs` — compound-op allowlist + revolve_cut_path
- `crates/kernel/src/sketch/mod.rs` — solver diagnostics (rank-based DOF + `SolverStatus`) + 5 tests
- `crates/kernel/src/model/regen_kinds_tests.rs` — hole placement/through-all/direction tests (replacing the honest-defect pin), revolve-cut Pappus test
- `crates/kernel/src/model/authoring_tests.rs` — 4 revolve-cut tests
- `crates/kernel/src/model/history_tests.rs` — NEW: 5 B11 tests

Desktop Rust:
- `apps/desktop/src-tauri/src/commands/geometry.rs` — `RevolveCut` validation; hole position/direction/through-all validation; mirror resolver wired after CAD-013 resolution
- `apps/desktop/src-tauri/src/commands/sketch.rs` — `dof`/`status` in `SketchSolveOutput`

Frontend:
- `apps/desktop/src/domain/modelling.ts` — `revolve_cut` op + validation; `hole_active.through_all` (depth optional); `mirror_active.plane_feature` + validation; NAME_TO_OP "Revolve Cut"
- `apps/desktop/src/domain/sketch.ts` — `SketchSolverStatus` type; `dof`/`status` on `SketchSolveResult`
- `apps/desktop/src/components/engineering/ModellingPanel.tsx` — Revolve Cut control; hole through-all checkbox (depth hidden when through-all); mirror plane selector
- `apps/desktop/src/domain/modelling.test.ts` — 5 new validation tests

Docs:
- `docs/audit/SKETCH_SOLVER_RECONCILIATION_2026-09-27.md` — Wave B diagnostics update
- `docs/audit/ZYLFORGE_WAVE_B_EXECUTION_2026-09-28.md` — this record
- `CANONICAL_TOOL_REGISTRY.md` — Wave B evidence section

## Remaining work / blockers

1. **Sketch arcs/splines in kernel** — documented gap; frontend-only until implemented.
2. **True line-circle tangent** — kernel tangent remains parallel-at-shared-endpoint; documented.
3. **Rib** — NOT_IMPLEMENTED (no kernel op; honestly classified, not approximated).
4. **Pattern source feature reference** — patterns source the active body; naming an arbitrary source feature is future work.
5. **Canvas DOF display** — the kernel now returns rank-based DOF evidence; the canvas UI has its own diagnostics and does not yet display the kernel status.
6. **Installed runtime journeys for Wave B ops** — BLOCKED by the same UIA bootstrap documented in Wave A (`run-runtime-journey.ps1` harness ready); no Wave B op may be promoted to RUNTIME_VERIFIED without it.
7. **Revolve Cut / through-all hole / mirror-on-plane in AI tool schema and MCP** — the desktop AI tools and MCP registry were NOT extended in this wave; they remain at the Tier 1/2 surface.

## Honesty notes

- The hole placement fix CHANGES observable behavior that a Wave-A-era test pinned as "honestly ignored". The old test was replaced with three exact-placement tests; the capability matrix must record Hole as position/direction-honored from 2026-09-28.
- The document model retains pre-cut target bodies alongside cut results (multi-body documents). The B11 test pins this explicitly; BOM/mass consumers must sum bodies deliberately, not assume a single solid.
- No Wave B capability is RUNTIME_VERIFIED. States above are IMPLEMENTED/TESTED/UI_WIRED at most.
