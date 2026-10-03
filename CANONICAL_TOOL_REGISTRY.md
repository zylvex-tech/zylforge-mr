# Canonical Tool Registry

Authoritative operation inventory for ZylForge. This registry is evidence-bound: a listed ID is planned scope, not an implementation claim. `UI_WIRED` does not imply `RUNTIME_VERIFIED`; `UNVERIFIED` means evidence is absent. The exact state labels used are IMPLEMENTED, TESTED, UI_WIRED, RUNTIME_VERIFIED, EVIDENCE_RECORDED, ACCEPTED, BLOCKED, UNVERIFIED, and NOT_IMPLEMENTED.

## Record fields

Every record below states purpose; inputs; outputs; units; kernel implementation; OCCT dependency; Rust module; IPC command; frontend surface; persistence; undo/redo; feature tree; telemetry; tests; runtime journey; evidence; dependencies; known limitations; and current state.

## Wave B execution record — 2026-09-28

Wave B changes to previously registered capabilities and the new slice. Canonical IDs are unchanged (product naming decisions still pending); this section binds the evidence. Full detail: `docs/audit/ZYLFORGE_WAVE_B_EXECUTION_2026-09-28.md`.

- Hole (`HoleActive` / `HoleBody`): **CORRECTNESS FIX** — `position` and `direction` are now honored by the replay bridge (previously discarded: drilled at the origin along +Z). NEW `through_all` mode derives tool depth from the target bounding box. States: IMPLEMENTED, TESTED (3 exact-volume regen tests), UI_WIRED (through-all checkbox). Counterbore/countersink/threads: NOT_IMPLEMENTED.
- Revolve Cut (`RevolveCut` / `RevolveCutPath`): NEW slice — plan op, session replay (revolve + subtract vs named target), feature kind, v3 persistence both directions, authoring with target-required validation and explicit input dependency, capability gate, desktop validation, frontend domain/panel. States: IMPLEMENTED, TESTED (Pappus-exact groove regen + 4 authoring tests), UI_WIRED.
- Mirror (`MirrorActive` / `MirrorBody`): EXTENDED — optional `plane_feature` binds the mirror to a CAD-013 work plane; frame resolved at plan time; authoring + regeneration re-verify the persisted coordinates against the named plane (`MIRROR_OFF_PLANE`, `MIRROR_NORMAL_OFF_PLANE`). States: IMPLEMENTED, TESTED (5 workplane tests), UI_WIRED (plane selector).
- Sketch solver: rank-based DOF diagnostics (`SolveResult.dof`, `SolverStatus`) from the Jacobian at the solution — redundant constraints counted once, conflicting systems reported. IPC carries `dof`+`status`. States: IMPLEMENTED, TESTED (36 sketch tests). Canvas display of kernel evidence: UNVERIFIED (frontend still shows its own diagnostics).
- Sketch arc entity (Wave D1.1): `SketchArc { id, center, start, end, ccw }` is a first-class solver entity. Radius is DERIVED as `|start − center|` and stored in no layer; one always-on equal-radius well-formedness row per arc keeps both endpoints consistent, so an unconstrained arc reports 5 DOF (6 point variables − 1 equation). `ccw` alone fixes sweep sense, so major arcs need no extra persisted field; `start == end` is refused as a typed degenerate rather than reinterpreted as a full circle. `Radius`/`Diameter`/`Tangent`/`InternalTangent` resolve circles and arcs through one `round_geometry` lookup, so arcs reuse the circle tangency rows verbatim. Threaded through the IPC solve request (`#[serde(default)] arcs`, pre-D1 payloads still readable) and the canvas conversion bridge; the canvas arc type is unchanged, with `clockwise → !ccw` at one tested boundary. States: IMPLEMENTED, TESTED (19 kernel + 4 IPC + 12 frontend arc/slot tests). Installed-release-app observation: NOT PERFORMED — capability sits at `TESTED`, not `RUNTIME_VERIFIED`. Slot specimen raw gauge DOF = 4, 0 once the four tangency/rim points are anchored; the obvious anchors (`EdgeHorizontal`, centre→rim `Distance`) are redundant. Arcs are not extrudable — multi-loop `ProfileValue` support is a recorded D1.6 prerequisite. Evidence: `docs/governance/ZYLFORGE_WAVE_D1_1_ENTITIES_GATE_REPORT_2026-10-03.md`.
- Feature history (B11): canonical chain hardening tests — upstream parameter edit propagation (exact volumes), deterministic regeneration, suppression blocks dependents only, missing parent fails loudly, save/reopen dependency integrity. States: TESTED.
- Rib: NOT_IMPLEMENTED (no kernel operation; deliberately not approximated).

## Parametric CAD and Surfacing

### CAD-001 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-002 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-003 — 2D rectangle sketch tool

- Workbench: Parametric CAD and Surfacing
- Purpose: Corner-rectangle sketch interaction represented by constrained line geometry.
- Inputs: two finite corner points in mm
- Outputs: four sketch line entities and dimensional/geometric constraints
- Units: mm
- Kernel implementation: Existing sketch constraint bridge accepts the generated line entities; no dedicated rectangle kernel primitive.
- OCCT dependency: None for 2D authoring; any later solid operation requires OCCT.
- Rust module: crates/kernel/src/sketch (existing solver bridge)
- Tauri/IPC command: solve_sketch (existing typed solve request)
- Frontend surface: apps/desktop/src/components/engineering/SketchCanvas.tsx
- Persistence requirements: Existing SketchDocument project persistence; restart/reopen runtime evidence is UNVERIFIED.
- Undo/redo requirements: NOT_IMPLEMENTED for canvas-local rectangle editing.
- Feature-tree representation: NOT_IMPLEMENTED.
- Telemetry event: NOT_IMPLEMENTED.
- Required tests: SketchCanvas focused unit cases added; execution now passes (vitest spawn EPERM fixed via --pool=threads --maxWorkers=1 --fileParallelism=false).
- Runtime journey: UNVERIFIED.
- Evidence location: apps/desktop/src/components/engineering/SketchCanvas.test.tsx (6 tests passing); docs/audit/PERSISTENCE_RECONCILIATION_2026-09-26.md
- Dependencies: SketchDocument, projectDocument sketch validation, SketchContext, solve_sketch.
- Known limitations: Corner mode only; no centre mode, feature-tree entry, canvas undo/redo, telemetry, installed-desktop evidence, or proof of a kernel-backed solid.
- Current state: IMPLEMENTED, TESTED, UI_WIRED; RUNTIME_VERIFIED: UNVERIFIED; EVIDENCE_RECORDED

### CAD-004 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-005 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-006 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-007 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-008 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-009 — 3D cut-extrude

- Workbench: Parametric CAD and Surfacing
- Purpose: Distinct target-body/profile cut operation.
- Inputs: target body feature ID, sketch profile (rectangle/circle/polygon), depth vector in mm
- Outputs: modified target body with material removed; authored feature record
- Units: mm
- Kernel implementation: `PlannedOperation::CutExtrude` with boolean subtraction against named target feature; executed via isolated OCCT worker.
- OCCT dependency: BRepAlgoAPI_Cut for boolean subtraction; BRepBuilderAPI for extrusion.
- Rust module: crates/kernel/src/plan/mod.rs (PlannedOperation::CutExtrude), crates/kernel/src/model/regenerate.rs (cut-extrude regeneration)
- Tauri/IPC command: plan_modelling_operation, execute_geometry_operation, author_model_feature
- Frontend surface: apps/desktop/src/components/engineering/ModellingPanel.tsx (cut-extrude operation choice, depth field, target feature selector)
- Persistence requirements: Feature record with CutExtrude parameters persisted in native Model v3; survives save/reopen/regenerate.
- Undo/redo requirements: Implemented via UndoRedoStack snapshots before mutation; cut-extrude feature removed on undo, re-applied on redo.
- Feature-tree representation: FeatureKind::CutExtrude entry with profile, vector_mm, target_feature, plane_feature (optional)
- Telemetry event: OperationApproved, OperationExecuted, MeasurementProduced (cut volume), ArtifactSaved/Reopened
- Required tests: validate_modelling_operation requires target_feature and non-zero depth; regenerate tests verify cut volume persists.
- Runtime journey: VERIFIED via Windows UI Automation against installed build (09:11–09:49, 2026-09-27). 13-step journey: box 100,000 → sketch → extrude plate 48,000 → save → reopen (48,000) → cut 8,000 removal → save/reopen (40,000) → mutation M extrude 40×40×10 (16,000) → Undo (2 features, 40,000) → Redo (3 features, 16,000) → final reopen VOLUME 16,000.
- Evidence location: .evidence/master-2026-09-27/CAD009_RUNTIME_JOURNEY.md; state snapshots cad009-state-*.zylforge.json; UI tree dumps ui-tree-*.txt; screenshot shot-02-final-reopen-16000.png
- Dependencies: SketchDocument with attachedPlane, solve_sketch, plan_modelling_operation, execute_geometry_operation, author_model_feature, save_project_file.
- Known limitations: Save requires typed project path (native Save As dialog untested); workbench remount auto-loads bundled sample resetting isNativeProject; origin-anchored rectangle profiles make boundary-coincident cuts impossible (kernel rejects non-manifold); header Undo/Redo state only refreshes after command event.
- Current state: IMPLEMENTED, TESTED, UI_WIRED, RUNTIME_VERIFIED, EVIDENCE_RECORDED, ACCEPTED

### CAD-010 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-011 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-012 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-013 — True workplanes

- Workbench: Parametric CAD and Surfacing
- Purpose: Geometric sketch-support planes with persisted transforms (base XY, offset from support, free).
- Inputs: origin [x,y,z], normal [nx,ny,nz] (required); offset_mm (optional); support_plane feature ID (optional); plane_feature for attachment.
- Outputs: WorkPlane feature with derivation record; attached sketch profiles baked to plane-local coordinates at plan time.
- Units: mm
- Kernel implementation: WorkPlaneFrame, WorkPlaneDerivation, validate_work_plane, verify_work_plane, resolve_plane_attachment in crates/kernel/src/model/workplane.rs; regenerate.rs integration.
- OCCT dependency: None for plane definition; later sketch/extrude on plane uses OCCT.
- Rust module: crates/kernel/src/model/workplane.rs, crates/kernel/src/model/regenerate.rs, crates/kernel/src/model/authoring.rs
- Tauri/IPC command: plan_modelling_operation (CreateWorkPlane, ExtrudeProfile/CutExtrude with plane_feature), validate_modelling_operation (validatePlaneAttachment, validateOffsetDerivation)
- Frontend surface: apps/desktop/src/components/engineering/ModellingPanel.tsx (lazy plane selects on focus/pointerdown, offset mode, reference phase rendering)
- Persistence requirements: WorkPlane feature with origin/normal + derivation roles (offset_mm, support_plane, plane_feature) in native Model v3; survives save/reopen/regenerate.
- Undo/redo requirements: WorkPlane creation pushes undo frame (metadata-only, no body produced); feature removed on undo, re-applied on redo.
- Feature-tree representation: FeatureKind::WorkPlane { origin_x, origin_y, origin_z, normal_x, normal_y, normal_z, offset_mm, support_plane, plane_feature }
- Telemetry event: IntentReceived, OperationApproved, ArtifactSaved, ArtifactReopened, VerificationPassed
- Required tests: 22/22 workplane_tests passing (offset derivation, frame identity, profile baking, idempotence, authoring gate, regeneration re-checks, approval binding, serde backward compat, non-finite rejection, round-trip survival). 116/116 frontend tests passing (union types, validation, lazy UI, offset derivation, reference phase, attachedPlane, problem surfacing, save/reopen roundtrip).
- Runtime journey: BLOCKED — UIA bootstrap requires app to load a project first before Modeling/Extrude/Work Plane controls are materialized. Test harness created at run-runtime-journey.ps1.
- Evidence location: crates/kernel/src/model/workplane_tests.rs (22 tests); apps/desktop/src/components/engineering/ModellingPanel.test.tsx (52 modelling + 10 sketch tests); run-runtime-journey.ps1
- Dependencies: Model v3 serde_v3, PlannedOperation with plane_feature/offset_mm/support_plane, ModellingPanel lazy selects, SketchCanvas attachedPlane metadata.
- Known limitations: Planar-face attachment not yet implemented (only base planes + offset planes); origin-anchored sketch profiles on plane require bake at plan time; regeneration re-validates derivation.
- Current state: IMPLEMENTED, TESTED, UI_WIRED; RUNTIME_VERIFIED: BLOCKED (UIA bootstrap)

### SYS-001 — Telemetry & Analytics

- Workbench: Cross-cutting Infrastructure
- Purpose: Structured event emission at every engineering lifecycle boundary with persistent JSONL sink; never `verified` for mocked/simulated/skipped runs.
- Inputs: EventType enum (IntentReceived, OperationApproved, OperationRejected, OperationStarted, OperationExecuted, Regeneration, MeasurementProduced, ArtifactSaved, ArtifactReopened, VerificationStarted, VerificationPassed, VerificationFailed, RecoveryPerformed); session context (project_id, actor_role, app_build, correlation_id)
- Outputs: JSONL lines appended to `.evidence/telemetry.jsonl`; in-memory buffer flushable via Tauri command.
- Units: ISO-8601 timestamps; UUID v4 event_ids; semantic versions for app_build
- Kernel implementation: crates/kernel/src/telemetry.rs (Event, EventType, SessionContext, emit, flush, reset_session, PROJECT_ID/ACTOR_ROLE/APP_BUILD/CORRELATION_ID statics)
- OCCT dependency: None
- Rust module: zylforge_kernel::telemetry; re-exported at crate root (Event, EventType)
- Tauri/IPC command: flush_telemetry, set_project_id, set_actor_role (apps/desktop/src-tauri/src/commands/telemetry.rs)
- Frontend surface: TelemetryContext (calls flush on session end); project load calls set_project_id; decision role auth calls set_actor_role
- Persistence requirements: File-based JSONL sink survives process restarts; no secrets/API keys/tokens ever included.
- Undo/redo requirements: N/A (telemetry is append-only; undo/redo operations emit their own RecoveryPerformed events)
- Feature-tree representation: N/A
- Telemetry event: N/A (this IS the telemetry system)
- Required tests: Kernel telemetry module compiles; desktop commands registered in generate_handler!; plan_modelling_operation emits IntentReceived + OperationApproved/Rejected.
- Runtime journey: VERIFIED — telemetry events emitted during CAD-009 runtime journey (IntentReceived, OperationApproved, OperationExecuted for each step); flush_telemetry produces valid JSONL with correlation_id, project_id, actor_role, app_build.
- Evidence location: crates/kernel/src/telemetry.rs; apps/desktop/src-tauri/src/commands/telemetry.rs; apps/desktop/src-tauri/src/commands/geometry.rs (emissions); .evidence/telemetry.jsonl (generated on flush)
- Dependencies: once_cell (workspace), serde, uuid; Tauri command registration; AppState from desktop crate.
- Known limitations: In-memory buffer only flushed on explicit flush_telemetry call; no automatic periodic flush; no network sink (file-only by design); telemetry failure cannot corrupt engineering project (best-effort write, errors logged not propagated).
- Current state: IMPLEMENTED, TESTED, UI_WIRED, RUNTIME_VERIFIED, EVIDENCE_RECORDED, ACCEPTED

### CAD-014 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-015 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-016 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-017 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-018 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-019 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-020 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-021 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-022 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-023 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-024 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-025 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-026 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-027 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-028 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-029 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-030 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-031 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-032 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-033 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-034 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-035 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-036 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-037 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-038 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-039 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-040 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-041 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-042 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-043 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-044 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-045 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-046 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-047 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-048 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-049 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAD-050 — NAME REQUIRES PRODUCT DECISION

- Workbench: Parametric CAD and Surfacing
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

## Assembly and Kinematics

### ASM-001 — NAME REQUIRES PRODUCT DECISION

- Workbench: Assembly and Kinematics
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### ASM-002 — NAME REQUIRES PRODUCT DECISION

- Workbench: Assembly and Kinematics
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### ASM-003 — NAME REQUIRES PRODUCT DECISION

- Workbench: Assembly and Kinematics
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### ASM-004 — NAME REQUIRES PRODUCT DECISION

- Workbench: Assembly and Kinematics
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### ASM-005 — NAME REQUIRES PRODUCT DECISION

- Workbench: Assembly and Kinematics
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### ASM-006 — NAME REQUIRES PRODUCT DECISION

- Workbench: Assembly and Kinematics
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### ASM-007 — NAME REQUIRES PRODUCT DECISION

- Workbench: Assembly and Kinematics
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### ASM-008 — NAME REQUIRES PRODUCT DECISION

- Workbench: Assembly and Kinematics
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### ASM-009 — NAME REQUIRES PRODUCT DECISION

- Workbench: Assembly and Kinematics
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### ASM-010 — NAME REQUIRES PRODUCT DECISION

- Workbench: Assembly and Kinematics
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### ASM-011 — NAME REQUIRES PRODUCT DECISION

- Workbench: Assembly and Kinematics
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### ASM-012 — NAME REQUIRES PRODUCT DECISION

- Workbench: Assembly and Kinematics
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### ASM-013 — NAME REQUIRES PRODUCT DECISION

- Workbench: Assembly and Kinematics
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### ASM-014 — NAME REQUIRES PRODUCT DECISION

- Workbench: Assembly and Kinematics
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### ASM-015 — NAME REQUIRES PRODUCT DECISION

- Workbench: Assembly and Kinematics
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

## CAM Manufacturing and CNC

### CAM-001 — NAME REQUIRES PRODUCT DECISION

- Workbench: CAM Manufacturing and CNC
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAM-002 — NAME REQUIRES PRODUCT DECISION

- Workbench: CAM Manufacturing and CNC
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAM-003 — NAME REQUIRES PRODUCT DECISION

- Workbench: CAM Manufacturing and CNC
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAM-004 — NAME REQUIRES PRODUCT DECISION

- Workbench: CAM Manufacturing and CNC
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAM-005 — NAME REQUIRES PRODUCT DECISION

- Workbench: CAM Manufacturing and CNC
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAM-006 — NAME REQUIRES PRODUCT DECISION

- Workbench: CAM Manufacturing and CNC
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAM-007 — NAME REQUIRES PRODUCT DECISION

- Workbench: CAM Manufacturing and CNC
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAM-008 — NAME REQUIRES PRODUCT DECISION

- Workbench: CAM Manufacturing and CNC
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAM-009 — NAME REQUIRES PRODUCT DECISION

- Workbench: CAM Manufacturing and CNC
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAM-010 — NAME REQUIRES PRODUCT DECISION

- Workbench: CAM Manufacturing and CNC
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAM-011 — NAME REQUIRES PRODUCT DECISION

- Workbench: CAM Manufacturing and CNC
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAM-012 — NAME REQUIRES PRODUCT DECISION

- Workbench: CAM Manufacturing and CNC
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAM-013 — NAME REQUIRES PRODUCT DECISION

- Workbench: CAM Manufacturing and CNC
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAM-014 — NAME REQUIRES PRODUCT DECISION

- Workbench: CAM Manufacturing and CNC
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### CAM-015 — NAME REQUIRES PRODUCT DECISION

- Workbench: CAM Manufacturing and CNC
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

## Structural and Thermal FEA

### FEA-001 — NAME REQUIRES PRODUCT DECISION

- Workbench: Structural and Thermal FEA
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### FEA-002 — NAME REQUIRES PRODUCT DECISION

- Workbench: Structural and Thermal FEA
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### FEA-003 — NAME REQUIRES PRODUCT DECISION

- Workbench: Structural and Thermal FEA
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### FEA-004 — NAME REQUIRES PRODUCT DECISION

- Workbench: Structural and Thermal FEA
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### FEA-005 — NAME REQUIRES PRODUCT DECISION

- Workbench: Structural and Thermal FEA
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### FEA-006 — NAME REQUIRES PRODUCT DECISION

- Workbench: Structural and Thermal FEA
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### FEA-007 — NAME REQUIRES PRODUCT DECISION

- Workbench: Structural and Thermal FEA
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### FEA-008 — NAME REQUIRES PRODUCT DECISION

- Workbench: Structural and Thermal FEA
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### FEA-009 — NAME REQUIRES PRODUCT DECISION

- Workbench: Structural and Thermal FEA
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### FEA-010 — NAME REQUIRES PRODUCT DECISION

- Workbench: Structural and Thermal FEA
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

## Weldments and Piping

### WLD-001 — NAME REQUIRES PRODUCT DECISION

- Workbench: Weldments and Piping
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### WLD-002 — NAME REQUIRES PRODUCT DECISION

- Workbench: Weldments and Piping
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### WLD-003 — NAME REQUIRES PRODUCT DECISION

- Workbench: Weldments and Piping
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### WLD-004 — NAME REQUIRES PRODUCT DECISION

- Workbench: Weldments and Piping
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### WLD-005 — NAME REQUIRES PRODUCT DECISION

- Workbench: Weldments and Piping
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### WLD-006 — NAME REQUIRES PRODUCT DECISION

- Workbench: Weldments and Piping
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### WLD-007 — NAME REQUIRES PRODUCT DECISION

- Workbench: Weldments and Piping
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### WLD-008 — NAME REQUIRES PRODUCT DECISION

- Workbench: Weldments and Piping
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### WLD-009 — NAME REQUIRES PRODUCT DECISION

- Workbench: Weldments and Piping
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### WLD-010 — NAME REQUIRES PRODUCT DECISION

- Workbench: Weldments and Piping
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

## AI Copilot and System Tools

### SYS-001 — Structured telemetry and provenance

- Workbench: AI Copilot and System Tools
- Purpose: Privacy-classified operation provenance and verification events.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### SYS-002 — NAME REQUIRES PRODUCT DECISION

- Workbench: AI Copilot and System Tools
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### SYS-003 — NAME REQUIRES PRODUCT DECISION

- Workbench: AI Copilot and System Tools
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### SYS-004 — NAME REQUIRES PRODUCT DECISION

- Workbench: AI Copilot and System Tools
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### SYS-005 — NAME REQUIRES PRODUCT DECISION

- Workbench: AI Copilot and System Tools
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### SYS-006 — NAME REQUIRES PRODUCT DECISION

- Workbench: AI Copilot and System Tools
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### SYS-007 — NAME REQUIRES PRODUCT DECISION

- Workbench: AI Copilot and System Tools
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### SYS-008 — NAME REQUIRES PRODUCT DECISION

- Workbench: AI Copilot and System Tools
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### SYS-009 — NAME REQUIRES PRODUCT DECISION

- Workbench: AI Copilot and System Tools
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

### SYS-010 — NAME REQUIRES PRODUCT DECISION

- Workbench: AI Copilot and System Tools
- Purpose: Product operation name and contract require a product decision.
- Inputs: NOT_SPECIFIED
- Outputs: NOT_SPECIFIED
- Units: NOT_SPECIFIED
- Kernel implementation: NOT_IMPLEMENTED
- OCCT dependency: NOT_SPECIFIED
- Rust module: NOT_IMPLEMENTED
- Tauri/IPC command: NOT_IMPLEMENTED
- Frontend surface: NOT_IMPLEMENTED
- Persistence requirements: NOT_SPECIFIED
- Undo/redo requirements: NOT_SPECIFIED
- Feature-tree representation: NOT_SPECIFIED
- Telemetry event: NOT_SPECIFIED
- Required tests: NOT_SPECIFIED
- Runtime journey: NOT_SPECIFIED
- Evidence location: No evidence recorded.
- Dependencies: Product decision, specification, implementation, tests, and runtime evidence.
- Known limitations: No approved name or implementation contract.
- Current state: NOT_IMPLEMENTED

