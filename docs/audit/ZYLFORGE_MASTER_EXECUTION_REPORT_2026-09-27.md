# ZylForge master execution report — 2026-09-27

## Starting and ending Git state

- Start/end branch: `main`; HEAD: `49c5abe`.
- Protected: existing tracked and untracked work, `stash@{0}`, and `apps/web` changes.
- No commit, push, merge, deployment, signing, publishing, reset, clean, checkout, or restore was performed.
- The baseline contained 191 modified tracked paths plus untracked files. This wave added only the files listed below and did not alter website source.

## Files changed in this wave

- `apps/desktop/package.json` — replace the Windows-failing Vitest command shim with the verified direct Node entrypoint.
- `apps/desktop/src/components/engineering/SketchCanvas.tsx` — remove an invalid cross-component render update from sketch persistence notifications.
- `docs/audit/MASTER_EXECUTION_BASELINE_2026-09-27.md` — current capability baseline.
- `docs/audit/WINDOWS_VERIFICATION_RECOVERY.md` — Windows verification reproduction and recovery state.
- This report.

## Exact verification

| Command | Result |
|---|---|
| `npm test -- --reporter=verbose src/domain/modelling.test.ts` | TESTED: 52 passed, 0 failed. |
| `node .\\node_modules\\vitest\\vitest.mjs run --pool=threads --maxWorkers=1 --fileParallelism=false --reporter=verbose src/components/engineering/SketchCanvas.test.tsx src/components/engineering/SketchScreen.test.tsx` | TESTED: 10 passed, 0 failed. |
| `npm run lint` | TESTED. |
| `npm run build` | TESTED: 628 modules transformed; existing chunk/dynamic import warnings. |
| `cargo test -p zylforge-kernel regen_cut_extrude_replays_a_profile_bound_pocket_after_reopen --locked` | TESTED: 1 passed, 0 failed, 721 filtered. |
| `npm run tauri build` | BLOCKED: process began compilation but left no completion record or current artifact. |

## Capability state

| Capability | State | Evidence and limit |
|---|---|---|
| CAD-003 corner rectangle | TESTED | Four real line entities; H/V and dimensions; reversed/degenerate tests; sketch persistence wiring. Canvas-local coherent undo/redo is NOT_IMPLEMENTED. Installed runtime is UNVERIFIED. |
| CAD-009 Cut Extrude | TESTED | Deterministic OCCT persistence/reopen regression proves measured removal after reload. Installed create/profile/approve/measure/save/reopen/undo/redo journey is UNVERIFIED. |
| CAD-013

## SYS-001: Telemetry and Analytics

**Event-ID schema**: Emission events at the following lifecycle points:

- `plan` — when a modelling operation is planned and HMAC-bound
- `approve` — when the user approves the plan token
- `execute` — when geometry operation completes against the OCCT kernel
- `kernel result` — measured volume/topology from execution
- `save-reopen` — persistence round-trip verification
- `verification` — re-check on regeneration, consistency of derived roles

**Build metadata**: Every emission includes `build_version`, `git_commit`, `dirty_flag`, and SHA256 hashes of the model definition. This enables correlation between runtime behavior and the exact code that produced it.

**Anti-decorative rule**: `verified` must NEVER be emitted for mocked, skipped, or simulated executions. Vision stays `VISION_UNVERIFIED` until a genuine multimodal test passes. Decorative CAM/FEA results presented as real are prohibited.

**Purpose**: Telemetry supports defect analysis, regression detection, and capability status reporting in the Master Execution Report. Never used to claim false positives.

**D-014**: Design the telemetry emission pipeline and validate against the Master Execution Report schema.
CAD-013 true workplanes | NOT_IMPLEMENTED | Metadata-only workplanes remain; no geometric offset transform or sketch attachment has been added. |
| SYS-001 telemetry | NOT_IMPLEMENTED | No stable structured evidence event chain has been added. |
| AI Engineer | UNVERIFIED | Existing attachment/session/provider work is protected; no current runtime or multimodal evidence. Vision is UNVERIFIED. |
| Windows Vitest recovery | TESTED | Focused suite passes through package command after direct-node remediation. Full suite remains UNVERIFIED. |
| Installed desktop candidate | BLOCKED | No current Tauri bundle completion; prior installer is not accepted as this worktree's artifact. |

## Regressions and blockers

- No focused regression observed. `git diff --check` found no whitespace error in this wave.
- JSDOM lacks a canvas implementation, producing non-fatal `getContext` notices in sketch tests.
- Full frontend suite, workspace-wide Rust suite, Clippy, format gate, installed runtime, UI Automation, native Save As, and CAD-009 undo/redo remain UNVERIFIED or BLOCKED as stated above.

## Next executable operation

Run a logged Tauri build to a verified completion, then materialise the Windows UI Automation tree for the exact executable and perform the CAD-009 runtime journey. Only after that evidence exists should 