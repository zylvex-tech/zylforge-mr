# Forensic continuation — 2026-09-27

## Scope and protection

- Repository: `C:\projects\zylforge-mr`, branch `main`, HEAD `49c5abe`.
- Protected: all pre-existing modified/untracked work, `stash@{0}`, and every `apps/web` file. No commit, push, merge, deploy, publish, reset, clean, checkout, or restore was run.
- Existing worktree baseline observed: 191 tracked files changed plus numerous untracked files. This report records only the continuation delta.

## Files changed in this continuation

- `crates/kernel/src/model/regen_kinds_tests.rs` — measured cut-extrude persistence/reopen regression.
- `crates/kernel/src/model/capability.rs` — CutExtrude capability gate requires an existing body.
- `apps/desktop/src/domain/modelling.ts` — distinct `cut_extrude` wire contract and input validation.
- `apps/desktop/src/domain/modelling.test.ts` — target/depth validation regression.
- `apps/desktop/src/components/engineering/ModellingPanel.tsx` — separate Cut Extrude control with target, profile, and depth fields.

## Evidence

| Command | Result |
|---|---|
| `cargo test -p zylforge-kernel regen_cut_extrude_replays_a_profile_bound_pocket_after_reopen --locked` | TESTED: 1 passed, 0 failed, 721 filtered; 20x20 mm through-pocket measured after v3 save/reopen regeneration. |
| `cargo test -p zylforge-kernel capability::tests --locked` | TESTED: 5 passed, 0 failed, 717 filtered. |
| `node .\\node_modules\\typescript\\bin\\tsc --noEmit` from `apps/desktop` | TESTED: exited without diagnostics. |
| focused `npm test -- --run ...SketchCanvas... ...modelling...` | BLOCKED: Vitest reached its startup banner but did not reach collection or emit a completion record in this Windows environment. |
| background `cargo test --workspace --locked` | UNVERIFIED: output stopped while compiling `zylforge-desktop`; no completion or failure diagnostic was written. Do not reuse the previous 844-pass total as current evidence. |

`cargo test` emitted the existing dead-code warnings for `CsrMatrix::new` and `HttpBackend::auth_token`; neither is part of this slice. `git diff --check` found no whitespace error in this continuation delta.

## Capability states

| Capability | State | Evidence / limit |
|---|---|---|
| CAD-003 corner rectangle | UI_WIRED; UNVERIFIED | Existing canvas creates four line entities, H/V and dimensional constraints, and project serialization/reopen wiring. Canvas-local undo/redo is NOT_IMPLEMENTED. Focused frontend execution and installed runtime are BLOCKED/UNVERIFIED. |
| CAD-009 cut-extrude | UI_WIRED; TESTED; UNVERIFIED | Separate profile-bound `CutExtrude`; deterministic OCCT subtraction; persisted v3 target/profile/vector; 1/1 measured reopen regression; 5/5 capability tests. Installed journey, telemetry, and frontend Vitest are UNVERIFIED. |
| CAD-013 true workplanes | NOT_IMPLEMENTED | Current `WorkPlane` remains persisted metadata/reference geometry; no sketch attachment or geometric workplane contract was added. |
| SYS-001 telemetry | NOT_IMPLEMENTED | No complete stable-ID event schema or real event-emission chain was added. |
| AI Engineer foundation | UNVERIFIED | Existing dirty-tree attachments/session/provider work was protected, not promoted. Vision remains UNVERIFIED without a real multimodal provider journey. |

## Runtime attempts and blockers

- Installed-app journey: BLOCKED. The recorded Windows UI Automation root is unnamed and has zero descendants; no visible cut, rectangle, workplane, telemetry, or vision result was observed in this continuation.
- Vitest: BLOCKED before collection completion. Current run did not yield the earlier `spawn EPERM` diagnostic, so that exact failure is not reasserted here.
- Workspace regression: UNVERIFIED because the launched process left no completion record.
- Clippy: BLOCKED by the previously documented unrelated lint set; it was not rerun to avoid conflating this narrow slice with protected drift.

## Regressions and next wave

- Regressions: UNVERIFIED at workspace level; focused CAD-009 Rust evidence is TESTED.
- Next wave: complete the CAD-009 installed measured cut journey and frontend test execution; then define and implement CAD-013's persisted offset-plane/sketch-attachment contract, followed by SYS-001's stable event schema and emission points. Do not promote any runtime state without an installed-app artifact.
