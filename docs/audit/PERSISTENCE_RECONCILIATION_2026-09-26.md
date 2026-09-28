# Persistence Reconciliation — 2026-09-26

## Decision

**Disposition: ADOPT (test-scoped).** The native-model persistence work is the canonical source foundation for the authorised CAD wave: the v3 model serializer/replayer, project-envelope validation, and Tauri orchestration now pass the full Rust workspace regression suite. This adoption is limited to source and automated-test evidence. Installed-desktop save/restart/reopen evidence remains UNVERIFIED. The protected work must not be reset, stashed, moved, or overwritten.

**Repair update:** the Windows replacement failure was localized to the shared `ReplaceFileW` path in `commands/util.rs`. The smallest repair preserves the original as `.bak` and falls back to same-directory `MoveFileExW(MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH)` only if `ReplaceFileW` fails. The fallback is fail-closed: it does not remove the original before a successful backup copy. `cargo test -p zylforge-desktop --bin zylforge-desktop --locked` passes **68/68** after the repair, including all four previously failing store replacement cases.

**Timeout repair:** the full workspace run then exposed a separate cold-start defect: the bundled real STEP sample exceeded the default isolated OCCT parser budget of 15 seconds. With `ZYLFORGE_STEP_TIMEOUT_SECONDS=45`, the same real parse passed in **29.22 s**. `parse_timeout` now uses 45 seconds for normal files and 60 seconds for files at least 50 MiB; `worker_timeout` uses 45 seconds. The existing explicit environment override remains. A focused default-policy test passes 1/1. This is a bounded reliability repair, not runtime verification.

## Exact baseline

| Item | Observed value |
|---|---|
| Branch / HEAD | `main` / `49c5abe feat(learn): ZylForge Learn architecture + Mechanical Design Foundations` |
| Upstream | `main...origin/main [ahead 2]` |
| Tracked modified | 185 |
| Untracked | 110, including this and the prior baseline audit |
| Staged | 0 |
| Diff statistics | 185 files, 8,934 insertions, 2,696 deletions |
| Stash | `stash@{0}: WIP on main: dff9876 style(fea, sync): apply cargo fmt to FEA IPC and sync commands` |

No protected file was changed for this audit. This file is the only new artifact created by the reconciliation.

## File-by-file persistence chain

| File | Change class | Observed purpose and callers | Assessment |
|---|---|---|---|
| `commands/projects.rs` | Tauri command / persistence | Adds native-project recognition (`native_model` object), validates model schema version 3 and model ID, saves native documents, recomputes/compares model fingerprints on open, and returns embedded native model to callers. Called from project open/save command paths in `main.rs`. | PARTIAL: validation exists; full error, migration, and reopen proof is absent. |
| `main.rs` | Tauri orchestration / persistence | Large changes register and bridge native model save/open/regeneration and command state. It is the current desktop persistence owner, but is modified user work. | PARTIAL: must be tested with the exact untracked model serializer. |
| `ModellingPanel.tsx` | UI / feature authoring | Builds `extrude_profile`/boolean modelling requests and interacts with model/undo command paths. Rectangle here is a parameterised extrude profile option. | PARTIAL: not evidence of a sketch rectangle tool or persisted CAD operation. |
| `SketchScreen.tsx` | UI / sketch persistence | Small integration change around the untracked sketch context/canvas path. | PARTIAL: canvas state may exist in source, but persistence/reopen needs proof. |
| `model/mod.rs` | kernel model root | Wires untracked `persistence` and regeneration-test modules into the model root. | PARTIAL: module wiring, not proof of schema compatibility. |
| `model/regenerate.rs` | kernel replay / geometry | Adds native feature regeneration and maps persisted feature kinds/parameters back into planned operations. | PARTIAL: a high-risk migration/replay boundary; must be tested for every persisted feature kind. |
| `model/tests.rs` | kernel test | Adds stateful model/replay assertions. | Source-level evidence only until `cargo test` completes. |
| `geometry/mod.rs` | geometry integration | Extends model/geometry bridge used during native regeneration. | PARTIAL: must preserve OCCT worker/session semantics. |
| `geometry/session.rs` | OCCT session protocol | Adds/adjusts session operation plumbing used by regeneration. | PARTIAL: requires worker-level replay tests. |
| `geometry/isolated_parser.rs` | isolated worker / shape transfer | Existing Windows no-console worker change plus the narrowly added cold-start timeout policy (45 s normal, 60 s large STEP). | TESTED by real parser tests; installed-app sidecar behaviour is UNVERIFIED. |
| `model/persistence.rs` (untracked) | schema / serialization | New v3 model serialization, round-trip and fingerprint support. Imported by `model/mod.rs`; consumed by projects/main regeneration paths. | TESTED by the full workspace run, including persistence/reopen tests; still uncommitted protected user work. |
| `model/regen_kinds_tests.rs` (untracked) | kernel tests | Feature-kind regeneration tests. | Source-level evidence only. |
| `SketchContext.tsx`, `sketch.ts`, `SketchCanvas.tsx` and their tests (untracked) | sketch document / UI | Define sketch points, line/arc/circle segments, constraints, conversion to solver input, and UI state. | PARTIAL: direct dependencies of sketch persistence but untracked and frontend tests are blocked. |

## Actual persistence contract observed in source

### Native model and project envelope

- The embedded native model contract is **schema version 3** (`native_model.schema_version == 3`) with a non-empty `model_id`.
- A project with a non-null `native_model` object is treated as native; it does not require an external STEP `source_path`.
- Native reopening parses the embedded model through `model::serde_v3::from_v3_document`, recomputes a model fingerprint, and reports `verified`, `mismatch`, or `unverified` rather than silently accepting disagreement.
- The current project envelope persists `model_fingerprint`; the model copy is intended to be authoritative and the envelope a fallback.
- Non-native/STEP projects retain source-path and SHA-256 source-fingerprint handling.
- The persistence path applies atomic temporary-file replacement and supports a bounded embedded native model (10 MiB). This is source evidence; interrupted-save recovery has not been exercised in this audit.

### Model content

- The v3 model is intended to persist feature kinds, parameters, authored ordering/dependencies, and regeneration inputs; geometry is regenerated rather than accepted as an unverified display-only artifact.
- Planned operations are represented by `PlannedOperation`; approved execution uses the existing approval/worker path. This audit did not establish that approved-operation history is included in the project envelope.
- Geometry summary/measurement data is returned through the isolated worker. A save/reopen round trip of those summaries is **UNVERIFIED**.
- Sketch documents have points, line/arc/circle segments and constraints in source. Rectangle is not an explicit sketch tool variant in the observed `SketchTool` definition.

### Compatibility and failure handling

- The observed native schema is v3. No explicit v1/v2-to-v3 migration function or compatibility fixture was established from the inspected chain.
- Unknown, malformed, oversized, or missing native model data is rejected on the project path with typed project error classification in source.
- Backward compatibility for prior STEP project envelopes is intentionally retained. Backward compatibility for earlier native schemas is **UNVERIFIED**.
- Restart, recovery, partial-write recovery, corrupted-file handling, and unknown-schema behavior are not runtime verified.

## CAD-wave conflict analysis

| Scope | Current fact | Conflict / required repair |
|---|---|---|
| CAD-003 rectangle sketch | Rectangle is an extrude profile option in `ModellingPanel`; it is not established as a sketch-canvas tool. | Do not add a rectangle serializer until `SketchDocument` ownership, project embedding, and restore semantics are proven. |
| CAD-009 cut-extrude | No distinct `CutExtrude` `PlannedOperation` was found. `BooleanActive { Subtract }` is a separate operation. | Define a distinct serializable operation and replay mapping only after the v3 feature parameter contract is canonical. |
| CAD-013 workplanes | `CreateWorkPlane` and `FeatureKind::WorkPlane` explicitly describe metadata-only reference geometry. | A true usable plane requires a new persisted coordinate/support contract; do not promote existing metadata. |
| Operation persistence | Native v3 feature/parameter regeneration is present in source. | Must prove round-trip, replay, undo/redo, and old-file compatibility before extending. |
| SYS-001 telemetry | No complete persisted structured telemetry contract was established in this slice. | Keep telemetry out of the persistence change until its event schema/retention/privacy policy is explicitly owned. |
| `.zyl` compatibility | STEP envelopes are retained; v3 native embedding is new. | Add migration and corrupt/partial-save fixtures before CAD additions. |

## Verification run

| Command | Result |
|---|---|
| `cargo check --workspace --locked` with external `CARGO_TARGET_DIR` | PASS. Three warnings: unused `CsrMatrix::new`; unused daemon `loads`/`constraints`; unused daemon `coolant`. |
| `npm run lint` | PASS (`tsc --noEmit`). |
| `npm test` | BLOCKED before collection. Exact failure: Vitest cannot load `vitest.config.ts`; Vite dependency externalization reports `Error: spawn EPERM`. Zero test files collected. |
| `cargo test --workspace --locked` with external `CARGO_TARGET_DIR` | Initial result: FAIL, exit 1 at desktop binary: 64 passed, 4 failed (`education_store_round_trips_and_rejects_oversize_and_corrupt_state`, `learn_store_round_trips_and_rejects_oversize_and_corrupt_state`, `recent_project_replacement_keeps_the_previous_store_as_backup`, and `recent_projects_are_bounded_validated_and_corruption_tolerant`) with `Access is denied. (os error 5)`. After both narrow repairs, PASS: daemon 6/6; desktop 68/68; kernel 741/741; parser integration 12/12; release verifier 17/17; doc tests 0/0. |
| `cargo fmt --all -- --check` | BLOCKED by pre-existing formatting drift across protected dirty files. No formatter was run. |
| `cargo check --workspace --locked` with external `CARGO_TARGET_DIR` | PASS. The same three dead-code warnings remain. |
| `cargo clippy --workspace --all-targets --all-features -- -D warnings` | BLOCKED: 28 pre-existing lint errors across FEA, CAM, AI, collaboration, geometry, manufacturing, model regeneration, sketch, and topology optimisation. They are outside this narrow repair. |
| `npm run lint` from `apps/desktop` | PASS (`tsc --noEmit`) after the CAD-003 source addition. The root manifest has no `lint` script. |

## Required stop condition and next change boundary

**Canonical persistence owner:** `crates/kernel/src/model/persistence.rs` plus `serde_v3` for the model document; `commands/projects.rs` owns project-envelope validation and atomic filesystem persistence; `main.rs` owns Tauri command orchestration. This is TESTED source ownership. It remains UNVERIFIED for installed-desktop restart/reopen.

**Exact files allowed next:** the CAD-003 sketch-domain and canvas files plus their tests; `crates/kernel/src/model/{persistence.rs,serde_v3.rs,regenerate.rs}` and focused tests; narrowly corresponding `commands/projects.rs`/`main.rs` command tests; and newly created registry/audit files. Reconcile any existing diff immediately before each edit. Do not touch website, claim matrices, Git state, or unrelated dirty files.

**Must remain untouched:** every existing modified/untracked file outside the above repair slice; all website/media/public claims; Git state and stash.

**Unresolved product decisions requiring approval:** (1) whether approved-operation provenance is an immutable project-history requirement or a regenerated feature-only artifact; (2) the supported migration set for legacy native schema versions; (3) whether sketches and true workplanes are model features, project-envelope data, or both; (4) telemetry retention/privacy and whether telemetry is embedded in `.zyl`.

## Honest conclusion

Genuinely working evidence includes the full Rust workspace regression run and real OCCT parser/session tests on the current dirty tree. The persistence foundation is TESTED, including model save/reopen/regeneration tests and desktop project-lifecycle tests. Frontend lint passes; frontend tests remain BLOCKED before collection by `spawn EPERM`. Installed desktop behaviour, migration compatibility across historical native schemas, interrupted-write recovery, and AI image understanding are UNVERIFIED. The smallest safe follow-on wave is CAD-003: extend the existing sketch document/canvas without treating the extrusion rectangle as a sketch tool, then add focused kernel, persistence, IPC, and UI wiring tests.

## Runtime probe

The installed candidate `C:\Projects\zylforge-mr\.verified-install\zylforge-desktop.exe` was launched on 2026-09-26 for an availability probe. SHA-256: `FD905BF955F5225C7CE6D1A73C561F5158B57955896822D9D33EEE1C270D4372`. Its process had a non-zero main-window handle, but the Windows UI Automation root was unnamed and returned zero descendants after the required full-tree materialisation. No UI action, save, model operation, or viewport observation was attempted. The process started by this audit was then stopped. Installed runtime journeys are therefore BLOCKED; no runtime verification is claimed.

## CAD-003 follow-up evidence

The corner-rectangle canvas path creates four ordinary line segments, four orientation constraints, and two positive `distanceMm` constraints. Follow-up source cases cover a normal drag, reversed drag, degenerate rejection, solver-request conversion, project serialization/reopen parsing, and rejection of dangling line/constraint references. `npm run lint` from `apps/desktop` passed after those additions. The focused command `npm test -- SketchCanvas.test.tsx` was attempted once and remained BLOCKED before collection: Vite failed to load `vitest.config.ts` because `child_process.spawn` returned `EPERM` during `windowsSafeRealPathSync`; zero tests executed. The CAD-003 runtime journey remains BLOCKED by the UI Automation result above.
