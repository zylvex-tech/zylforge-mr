# ZYLFORGE_TOOL_CAPABILITY_CENSUS

**Date:** 2026-09-22 · **Baseline commit:** `49c5abe` (+2 unpushed) · **Working tree:** dirty, preserved as found (14 modified / 42 untracked / 1 stash)
**Authority:** ZYLFORGE — MASTER PRODUCTION CONVERGENCE & CAPABILITY EXPANSION PROGRAMME, VERSION 2026-09-22 · **Companion:** `ZYLFORGE_MASTER_BUILD_MATRIX.md`

## Evidence discipline

This census is a **source/test-level** record. Runtime evidence (`RT` column) is cited only where a **dated prior capture** exists; **no cell reaches RUNTIME VERIFIED or higher on census-authoring evidence alone** (the 2026-09-22 census session produced zero runtime captures — source, test and build level only). Dated captures cited below therefore come from *prior* walks (`walk 2026-09-06`) and from the **GT-4 journeys of 2026-09-25** (`stage1b 2026-09-25` install/boot, `stage2b 2026-09-25` extrude+chamfer gate→approve→OCCT on the post-fix build, `stage3 2026-09-25` sketch draw→bridge→save→restart→reopen), all recorded in `.evidence\gt4\` with JSON + PNG artifacts. Baseline at census authoring: `cargo test --workspace` **790 passed / 0 failed / 0 ignored** (log: `%TEMP%\opencode\g0-baseline-cargo-test.log`), frontend **600/600** green. Current session (2026-09-25, D-01…D-09 batch + Phase 1–2 AI Engineer work): workspace **842/842**, desktop vitest **775/775** (91 files), `npx tsc -b` exit 0.

## 19-field record schema

| # | Field | Meaning | Allowed values |
|---|-------|---------|----------------|
| 1 | `ID` | Stable census id, family encoded in prefix (`A-01` … specialist `CAM-01`) | — |
| 2 | `Command` | Canonical command / tool / op name | — |
| 3 | `Purpose` | What the user is trying to do (terse) | — |
| 4 | `Status` | 9-state, never collapsed | ABSENT · SCAFFOLD · MOCK · IMPLEMENTED · WIRED · TESTED · RUNTIME VERIFIED · COMMISSIONED · PRODUCTION READY |
| 5 | `UI` | Surface that exposes it | menu/panel/route/file · ABSENT |
| 6 | `IPC` | Invoke target | name · `via <cmd>` · NONE |
| 7 | `Reg` | Registration/invocation truth | `reg+inv` · `reg-dead` · `inv-unreg` · n/a |
| 8 | `Impl` | Existing implementation refs | `file:fn` · none |
| 9 | `Kernel` | Kernel module/op backing | module/`PlannedOperation` · NONE |
| 10 | `Tests` | Test evidence (pass this session unless noted) | count+module / test file / NONE |
| 11 | `RT` | Dated runtime capture | date+citation · NONE |
| 12 | `Persist` | Saved with model/project | Y · N · partial · — |
| 13 | `Regen` | Parametric regeneration support | Y · N · partial · — |
| 14 | `Undo` | Undo/redo integration | Y · N · partial · — |
| 15 | `AI` | ToolCall / NL-parse reach | Y · N |
| 16 | `Valid` | Validation / typed errors | Y · partial · N · — |
| 17 | `Fail` | Failure behavior | typed · silent · mock · partial · — |
| 18 | `Dep` | Blocking ids/groups for the next state | ids |
| 19 | `Evidence` | Source citation (`file:line`) | — |

**ABSENT default rule (explicit):** every `ABSENT` record carries `UI=ABSENT · IPC=NONE · Reg=n/a · Impl=none · Kernel=NONE · Tests=NONE · RT=NONE · Persist=— · Regen=— · Undo=— · AI=N · Valid=— · Fail=—`. In tables these default cells render as `—` (one legend value covers all nine fields); `Dep` and `Evidence` are still filled per record (`Evidence` = negative grep, 2026-09-22).

**Status ≠ claim shortcuts:** a menu item, route, registration, unit test, doc page, or mocked path **does not** imply a higher state. `WIRED` = end-to-end wiring exists but unproven; `TESTED` = automated tests exist and pass; `RUNTIME VERIFIED`/`COMMISSIONED`/`PRODUCTION READY` require dated runtime evidence (see matrix G0/G10 rules).

**Legacy vocabulary reconciliation:** legacy `LIVE` ≈ `RUNTIME VERIFIED` only where a dated capture exists, otherwise census truth wins (registry `LIVE` + no handler/no subscriber = census `SCAFFOLD`/`ABSENT` with conflict noted). Legacy `PARTIAL` maps to the exact 9-state per layer (`WIRED`/`TESTED` + `Fail=partial`).

## Key cross-family facts (this session)

- **Registered IPC:** 101 `#[tauri::command]` handlers (`main.rs` `generate_handler!` L1953–2055) — 93 have a live frontend invoke, **8 registered-dead** (`get_geometry_document`, `clear_geometry_document`, `debug_voice_log`, `submission_attest`, `submission_model_evaluate`, `cam_extract_face_boundary`, `interop_export`, `interop_export_iges`), **2 invoked-unregistered** (`learn_store_save`, `learn_store_load` → P0 silent data loss).
- **Registry:** `PRODUCT_COMMANDS` 68 (LIVE 64, PLANNED 3 = `edit.cut/copy/paste` — corrected from LIVE by W1-02: no bus handler exists — PARTIAL 1 = `auth.sign-in`) · `PRODUCT_ROUTES` 38 (LIVE 37, PARTIAL 1 = `/auth/signin`) = 106 records (LIVE 101 · PLANNED 3 · PARTIAL 2). Legacy "77 controls" = quoted-literal counting artifact, not reproduced by per-entry parse.
- **Kernel:** 26 `PlannedOperation` variants + STEP Import = 27 FeatureKind ops (commissioning §22: 7 E2E · 15 kernel-verified · 3 partial · 2 metadata). Workspace crates: daemon / kernel / release-verifier / step-parser + `apps/desktop/src-tauri` + `mcp/zylforge-mcp` (TypeScript).
- **Tests by module:** geometry 134 · model 78 · ai(kernel) 74 · fea 37 · cam 36 · collaboration 39 · gate 30 · decision 26 · release 21 · institution 18 · assembly 15 · engdoc 14 · digital_twin 12 · plan/undo 11 · interop 9 · topopt 8 · approval 7 · manufacturing 7 · measurement 7 · materials 6 · sketch 5 · sync 3 · eim 1 (+ src-tauri 63, daemon 6, step-parser 11, root 17, release-verifier 1).
- **Not reproduced this session:** ESLint absent (desktop `lint` = `tsc --noEmit`); `apps/web` typecheck = 2 errors (`Nav.tsx` TS2307 `../data/themes`, TS7006); bundle 1,663.85 kB (prior build log); fake permission hooks (`CapabilityContext.tsx:196–214`); MCP mock-bridge default; help media 20 placeholders + 8 phantom API names (re-derived above).

## Family index

| ID prefix | Family | Records |
|---|---|---|
| A | Sketch & 2D geometry | 36 |
| B | Base 3D features (primitives, sweep ops, boolean) | 15 |
| C | Applied 3D features (fillet, patterns, hole, shell …) | 20 |
| D | Body ops & direct editing | 14 |
| E | Assembly & multi-body | 16 |
| F | Surfaces & freeform | 14 |
| G | Drawings, views & annotation | 18 |
| H | Interoperability & file I/O | 20 |
| I | Measurement & inspection | 16 |
| J | Materials, units & standards | 14 |
| K | Verification & integrity | 16 |
| L | Manufacturing documentation | 14 |
| M | Project & data lifecycle | 15 |
| N | Collaboration, governance & release | 20 |
| O | Automation & extensibility | 16 |
| P | AI & assistant | 18 |
| CAM | Machining (specialist) | 24 |
| FEA | Finite element analysis (specialist) | 16 |
| STR | Structural steel (specialist) | 18 |
| PIP | Piping (specialist) | 12 |
| ELE | Electrical (specialist) | 10 |
| PC | Point clouds (specialist) | 8 |
| DT | Digital twin (specialist) | 10 |
| FAB | Fabrication & nesting (specialist) | 12 |
| COST | Costing & estimating (specialist) | 8 |
| | **Total** | **399** |

---

## Family A — Sketch & 2D geometry

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A-01 | sketch.point | place sketch point | WIRED | SketchCanvas | via sketch_solve | reg+inv | SketchCanvas.tsx | sketch | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | SketchCanvas.tsx:58 |
| A-02 | sketch.line | draw line segment | WIRED | SketchCanvas | via sketch_solve | reg+inv | SketchCanvas.tsx | sketch | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | SketchCanvas.tsx:58 |
| A-03 | sketch.arc | draw arc | WIRED | SketchCanvas | via sketch_solve | reg+inv | SketchCanvas.tsx | sketch | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | SketchCanvas.tsx:58 |
| A-04 | sketch.circle | draw circle | WIRED | SketchCanvas | via sketch_solve | reg+inv | SketchCanvas.tsx | sketch | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | SketchCanvas.tsx:58 |
| A-05 | sketch.spline | draw spline | WIRED | SketchCanvas | via sketch_solve | reg+inv | SketchCanvas.tsx | sketch | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | SketchCanvas.tsx:58 |
| A-06 | sketch.trim | trim segment | WIRED | SketchCanvas | via sketch_solve | reg+inv | SketchCanvas.tsx | sketch | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | SketchCanvas.tsx:58 |
| A-07 | sketch.extend | extend segment | WIRED | SketchCanvas | via sketch_solve | reg+inv | SketchCanvas.tsx | sketch | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | SketchCanvas.tsx:58 |
| A-08 | sketch.dimension | author driving dimension | WIRED | SketchCanvas (dimension tool) | via sketch_solve | reg+inv | SketchCanvas.tsx | SketchConstraint::{Distance,Angle,Radius,Diameter} | 5 sketch | NONE | N | N | N | N | Y | typed | A-20,M-04 | SketchCanvas.tsx:58; kernel mod.rs enum |
| A-09 | sketch.export_svg | export sketch to SVG | WIRED | SketchCanvas (onExportSVG) | local | n/a | SketchCanvas.tsx | NONE | NONE | NONE | N | N | N | N | Y | typed | — | SketchCanvas.tsx:60 |
| A-10 | sketch.document | in-memory sketch document | WIRED | SketchScreen route `/app/engineering/sketch` | via sketch_solve | reg+inv | SketchScreen.tsx (79 ln) | sketch | 5 sketch | NONE | **Y** | N | N | N | Y | typed | M-04 | App.tsx:61; persisted through projectDocument.sketch + SketchContext (A-24); suite 688/688 green 2026-09-24 |
| A-11 | constraint.horizontal | make edge horizontal | TESTED | SketchCanvas | via sketch_solve | reg+inv | sketch.ts:107 | SketchConstraint::EdgeHorizontal | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | sketch.ts:107 |
| A-12 | constraint.vertical | make edge vertical | TESTED | SketchCanvas | via sketch_solve | reg+inv | sketch.ts:112 | EdgeVertical | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | sketch.ts:112 |
| A-13 | constraint.coincident | join two points | TESTED | SketchCanvas | via sketch_solve | reg+inv | sketch.ts:117 | Coincident | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | sketch.ts:117 |
| A-14 | constraint.tangent | tangency at joint | TESTED | SketchCanvas | via sketch_solve | reg+inv | sketch.ts:123 | Tangent | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | sketch.ts:123 |
| A-15 | constraint.parallel | edges parallel | TESTED | SketchCanvas | via sketch_solve | reg+inv | sketch.ts:129 | Parallel | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | sketch.ts:129 |
| A-16 | constraint.perpendicular | edges perpendicular | TESTED | SketchCanvas | via sketch_solve | reg+inv | sketch.ts:135 | Perpendicular | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | sketch.ts:135 |
| A-17 | constraint.distance | fix point distance | TESTED | SketchCanvas | via sketch_solve | reg+inv | sketch.ts:141 | Distance | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | sketch.ts:141 |
| A-18 | constraint.equal_length | edges equal length | TESTED | SketchCanvas | via sketch_solve | reg+inv | sketch.ts:148 | EqualLength | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | sketch.ts:148 |
| A-19 | constraint.fix_point | pin point in place | TESTED | SketchCanvas | via sketch_solve | reg+inv | sketch.ts:154 | FixPoint | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | sketch.ts:154 |
| A-20 | sketch.solve | solve constraint system | TESTED | SketchCanvas (diagnostics) | sketch_solve | reg+inv | sketch.ts:69 | kernel Newton-Raphson | 5 sketch | NONE | N | N | N | N | Y | typed | M-04 | sketch.ts:69; mod.rs tests |
| A-21 | constraint.angle | fix angle between edges | TESTED | SketchCanvas | via sketch_solve | reg+inv | sketch.ts:159 | Angle | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | sketch.ts:159 |
| A-22 | constraint.radius | fix arc/circle radius | TESTED | SketchCanvas | via sketch_solve | reg+inv | sketch.ts:166 | Radius | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | sketch.ts:166 |
| A-23 | constraint.diameter | fix circle diameter | TESTED | SketchCanvas | via sketch_solve | reg+inv | sketch.ts:171 | Diameter | 5 sketch | NONE | N | N | N | N | Y | typed | A-20 | sketch.ts:171 |
| A-24 | sketch.persist | save/reload sketch doc | RUNTIME VERIFIED | StepViewer open/save + SketchScreen route | save_project_file / open_project_file | reg+inv | projectDocument.ts (build*Document + parsePersistedSketch) + SketchContext | NONE | 11 projectDocument + 4 SketchScreen | stage3 2026-09-25 | Y | N | N | N | Y | typed | A-10 | native+STEP round-trip tests; malformed/metadata-null rejection (no throw); validated restore at all open paths; suite 688/688 green 2026-09-24; **GT-4 stage3 2026-09-25** (`stage3-sketch-20260925.json`): STEP-load → circle drawn (1p/1s/0c) → recovery reload preserves session sketch → Save Project writes 9,137-byte file carrying `sketch` → app restart → Open Project → counts identical three ways (panel / reopened panel / saved-file JSON `1p/1s/0c`) |
| A-25 | sketch.to_profile | sketch→extrude profile bridge | RUNTIME VERIFIED | ModellingPanel (Sketch Profile selector) | plan_modelling_operation | reg+inv | modelling.ts sketchToProfile → SketchProfileResult | ProfileValue (polygon/circle) | 12 modelling + 2 panel | stage3 2026-09-25 | N | N | N | N | Y | typed | A-24,B-05 | closed-loop trace without repeating first point; single circle; honest refusal of open/branch/multi-loop/mixed (Plan stays disabled); suite 688/688 green 2026-09-24; **GT-4 stage3 2026-09-25**: canvas circle → `Sketch Profile` selected (counts `Using sketch with 1 points, 1 segments, 0 constraints`) → Plan enabled → Approve → OCCT build `Built. Measured volume 1885740.99 mm³` (`stage3-sketch-20260925.json` `builtText`) |
| A-26 | sketch.frontend_tests | canvas unit tests | TESTED | SketchCanvas + SketchScreen (headless jsdom) | via sketch_solve (mocked) | reg+inv | SketchCanvas.test.tsx + SketchScreen.test.tsx | sketch | 3 canvas + 4 screen | NONE | N | N | N | N | Y | typed | A-10 | line/point drawing + initialDocument restore + context onChange wiring + solve route + honest failure; suite 688/688 green 2026-09-24 |
| A-27 | constraint.symmetric | symmetry about axis | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | A-20 | kernel enum: no Symmetric variant |
| A-28 | constraint.midpoint | point at midpoint | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | A-20 | kernel enum: no Midpoint variant |
| A-29 | sketch.slot | slot profile tool | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | A-02 | SketchTool union: no slot |
| A-30 | sketch.polygon | regular polygon tool | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | A-04 | SketchTool union: no polygon |
| A-31 | sketch.pattern_2d | 2D pattern in sketch | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | C-08 | grep pattern in SketchCanvas: none |
| A-32 | sketch.mirror_2d | mirror in sketch | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | C-09 | grep mirror in SketchCanvas: none |
| A-33 | sketch.project_edges | project 3D edges to sketch | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | H-01 | grep project in SketchCanvas: none |
| A-34 | sketch.auto_constrain | infer constraints | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | A-20 | grep auto/suggest in SketchCanvas: none |
| A-35 | sketch.rectangle | rectangle sketch tool | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | A-02 | `SketchTool` union = select/point/line/arc/circle/spline/dimension/trim/extend — no rect variant; rectangle exists only as the ModellingPanel extrude **profile** (`profileShape: "rectangle"`); G2 matrix §3 (2026-09-25); gap row added per G2 §5 |
| A-36 | sketch.on_plane | start sketch on a plane | RUNTIME VERIFIED | SketchScreen route `/app/engineering/sketch` (Tools → 2D Sketch) | via sketch_solve | reg+inv | SketchScreen.tsx + SketchCanvas.tsx | sketch (plane implicit to sketch env) | 5 sketch + A-26 (3 canvas + 4 screen) | stage3 2026-09-25 | partial | N | N | N | Y | typed | A-10,A-24 | **GT-4 stage3 2026-09-25**: entry from the workbench proven (marker `Export SVG`, `sketchScreenVisible: true` — stage2's `false` was an exact-name detection artifact), circle drawn on the sketch grid (status `Points: 1 / Segments: 1 / Constraints: 0`), then bridged (A-25) → OCCT build → persisted (A-24); **honest limit:** the plane is the sketch environment's implicit 2D plane — no user-selectable datum plane exists (B-11/B-12 remain metadata-only), so `Persist=partial` (sketch saves, plane is not a persisted selection) |

## Family B — Base 3D features (primitives, sweep ops, boolean)

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| B-01 | create_box | box primitive | RUNTIME VERIFIED | ModellingPanel form | author_model_feature / execute_geometry_operation | reg+inv | commands (747-line T1 delta) | PlannedOperation::CreateBox | 692 wsp; regen pair 2/2 verified | walk 2026-09-06 | Y | Y | Y | **Y** | Y | typed | G0-04 | commissioning §22 E2E; matrix L149 |
| B-02 | create_cylinder | cylinder primitive | RUNTIME VERIFIED | ModellingPanel form | via execute_geometry_operation | reg+inv | commands | CreateCylinder | 692 wsp | walk 2026-09-06 | Y | Y | Y | **Y** | Y | typed | G0-04 | commissioning §22 E2E |
| B-03 | create_sphere | sphere primitive | TESTED | ModellingPanel form | via execute_geometry_operation | reg+inv | commands | CreateSphere | 692 wsp | NONE | Y | Y | Y | N | Y | typed | G0-04 | commissioning §22 kernel-verified |
| B-04 | create_cone | cone primitive | TESTED | ModellingPanel form | via execute_geometry_operation | reg+inv | commands | CreateCone | 692 wsp | NONE | Y | Y | Y | N | Y | typed | G0-04 | commissioning §22 |
| B-05 | extrude_profile | sweep profile to solid | RUNTIME VERIFIED | ModellingPanel (rect/circle profile) | via execute_geometry_operation | reg+inv | commands | ExtrudeProfile | 692 wsp | walk 2026-09-06 | Y | Y (pair-tested) | Y | N | Y | typed | A-25 | commissioning §22 E2E; regen pair 2/2 |
| B-06 | revolve_profile | revolve profile around axis | TESTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | RevolveActive | 692 wsp | NONE | Y | partial | Y | N | partial | **partial** (half-turn) | A-25 | commissioning §22 PARTIAL |
| B-07 | sweep_profile | sweep along path | TESTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | SweepActive | 692 wsp | NONE | Y | Y | Y | N | Y | typed | A-25 | commissioning §22 |
| B-08 | loft_sections | loft sections to solid | TESTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | LoftActive | 692 wsp | NONE | Y | Y | Y | N | Y | typed | A-25 | commissioning §22 |
| B-09 | boolean_op | union/subtract/intersect | RUNTIME VERIFIED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | BooleanActive | 692 wsp | walk 2026-09-06 | Y | Y | Y | N | Y | typed | — | commissioning §22 E2E (one op, mode param) |
| B-10 | create_torus | torus primitive | TESTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | CreateTorus | 692 wsp | NONE | Y | Y | Y | N | Y | typed | G0-04 | commissioning §22 |
| B-11 | workplane | datum plane | IMPLEMENTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | CreateWorkPlane | 692 wsp (metadata) | NONE | Y | Y | Y | N | Y | typed | C-17 | commissioning §22 CONNECTED (metadata-only, no OCCT) |
| B-12 | workaxis | datum axis | IMPLEMENTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | CreateWorkAxis | 692 wsp (metadata) | NONE | Y | Y | Y | N | Y | typed | C-17 | commissioning §22 CONNECTED (metadata-only) |
| B-13 | helix / coil | helical feature | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | B-05 | enum has no Helix/Coil variant |
| B-14 | rib / web | thin support rib | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | B-05 | enum has no Rib variant |
| B-15 | cut_extrude | profile-driven material removal | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | B-05,B-09 | `PlannedOperation::ExtrudeProfile { profile, vector_mm }` has no cut flag (`plan/mod.rs:46`); no `CutExtrude` variant; real material removal is `BooleanActive { Subtract }` (B-09, tool-body required) or `HoleActive`; G2 matrix §3 (2026-09-25); gap row added per G2 §5 — tranche-2 work, not reinterpreted as present |

## Family C — Applied 3D features

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| C-01 | fillet_edges | round edges | RUNTIME VERIFIED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | FilletActive | 692 wsp | walk 2026-09-06 | Y | Y (pair-tested) | Y | N | Y | typed | — | commissioning §22 E2E; regen pair 2/2 |
| C-02 | chamfer_edges | bevel edges | RUNTIME VERIFIED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | ChamferActive | 692 wsp | stage2b 2026-09-25 | Y | Y | Y | N | Y | typed | — | commissioning §22; **GT-4 stage2b 2026-09-25** (post-fix build, D-06/D-07 landed): Chamfer op → Plan → approval gate → Approve → OCCT build, UIA gate `Built. Measured volume` matched (`stage2-chamfer-20260925.json` `chamferBuilt`, result OK) + `gt4-chamfer-built-20260925-012307.png`; pre-fix stage2 capture not used alone |
| C-03 | shell_body | hollow body | TESTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | ShellActive | 692 wsp | NONE | Y | Y | Y | N | Y | typed | — | commissioning §22 |
| C-04 | hole_feature | hole feature | TESTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | HoleActive | 692 wsp | NONE | Y | Y | Y | N | Y | typed | — | commissioning §22 |
| C-05 | draft_angle | draft on face | TESTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | DraftAngle | 692 wsp | NONE | Y | Y | Y | N | Y | typed | — | commissioning §22 |
| C-06 | pattern_linear | rectangular pattern | TESTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | RectPatternActive | 692 wsp | NONE | Y | partial | Y | N | partial | **partial** (graceful-fail) | — | commissioning §22 PARTIAL |
| C-07 | pattern_circular | circular pattern | TESTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | CircPatternActive | 692 wsp | NONE | Y | partial | Y | N | partial | **partial** | — | commissioning §22 PARTIAL |
| C-08 | mirror_feature | mirror features | TESTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | MirrorActive | 692 wsp | NONE | Y | Y | Y | N | Y | typed | — | commissioning §22 |
| C-09 | split_body | split body by plane | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | B-11 | no Split variant in PlannedOperation |
| C-10 | thread_feature | cosmetic/physical thread | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | C-04 | no Thread variant |
| C-11 | emboss / deboss | raised/recessed text | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | C-04 | no Emboss variant |
| C-12 | variable_fillet | variable-radius fillet | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | C-01 | grep variable fillet: 0 |
| C-13 | wrap_feature | wrap sketch onto face | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | A-25 | no Wrap variant |
| C-14 | hole_wizard | standard hole library | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | C-04,J-05 | grep hole wizard: 0 |
| C-15 | pattern_curve | pattern along curve | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | C-06 | no curve-path pattern |
| C-16 | face_fillet | face-blend fillet | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | C-01 | grep face fillet: 0 |
| C-17 | reference_geom | planes/axes/points mgmt | WIRED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | CreateWorkPlane/Axis | 692 wsp | NONE | Y | Y | Y | N | Y | typed | — | B-11,B-12 |
| C-18 | feature_tree_revise | edit feature param in tree | WIRED | ModelTree (in-flight) | author_model_feature | reg+inv | in-flight diff | PlannedOperation params | root 17 | NONE | Y | Y | partial | N | Y | typed | G0-05 | working-tree persistence delta |
| C-19 | feature_suppress | suppress/unsuppress feature | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | C-18 | grep suppress: 0 |
| C-20 | feature_reorder | reorder features | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | C-18 | grep reorder: 0 |

## Family D — Body ops & direct editing

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| D-01 | translate_body | move body | RUNTIME VERIFIED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | TranslateActive | 692 wsp | walk 2026-09-06 | Y | Y | Y | **Y** | Y | typed | — | commissioning §22 E2E; plan_from_request #3 |
| D-02 | rotate_body | rotate body | TESTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | RotateActive | 692 wsp | NONE | Y | Y | Y | N | Y | typed | — | commissioning §22 |
| D-03 | scale_body | scale body | TESTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | ScaleActive | 692 wsp | NONE | Y | Y | Y | N | Y | typed | — | commissioning §22 |
| D-04 | offset_body | offset faces/body | TESTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | OffsetActive | 692 wsp | NONE | Y | Y | Y | N | Y | typed | — | commissioning §22 |
| D-05 | sew_bodies | sew surface patches to solid | TESTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | SewActive | 692 wsp | NONE | Y | Y | Y | N | Y | typed | F-01 | commissioning §22 |
| D-06 | clean_body | remove micro-edges/artifacts | TESTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | CleanActive | 692 wsp | NONE | Y | Y | Y | N | Y | typed | — | commissioning §22 |
| D-07 | mirror_body | mirror whole body | TESTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands (mirror mode) | MirrorActive | 692 wsp | NONE | Y | Y | Y | N | Y | typed | — | commissioning §22 |
| D-08 | move_face | move/drag face | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | D-01 | no MoveFace variant |
| D-09 | replace_face | replace face with surface | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | F-05 | no ReplaceFace variant |
| D-10 | delete_face | remove face (heal) | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | D-06 | no DeleteFace variant |
| D-11 | direct_edit_push | push/pull modeling | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | D-08 | grep push/pull direct edit: 0 |
| D-12 | combine_bodies | add/subtract bodies (multibody) | WIRED | ModellingPanel (boolean mode) | via execute_geometry_operation | reg+inv | commands | BooleanActive | 692 wsp | NONE | partial | Y | Y | N | Y | typed | E-10 | multibody semantics kernel-only |
| D-13 | pattern_body_quick | quick body copy grid | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | C-06 | — |
| D-14 | body_rename | name bodies/features | SCAFFOLD | ModelTree label (in-flight) | NONE | n/a | in-flight diff | model params | root 17 | NONE | partial | Y | N | N | partial | silent | C-18 | naming persisted via v3 params (in-flight) |

## Family E — Assembly & multi-body

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| E-01 | assembly.create | create assembly model | TESTED | AssemblyPanel | NONE (kernel-test only path) | n/a | assembly/mod.rs | assembly | 15 assembly | NONE | Y | N | N | N | Y | typed | H-01 | test_assembly_creation |
| E-02 | mate.coincident | flush two faces | TESTED | AssemblyPanel (mate tools) | NONE (kernel-test only path) | n/a | assembly/mod.rs | MateConstraint::Coincident | 15 assembly | NONE | Y | N | N | N | Y | typed | E-01 | test_coincident_constraint_solves |
| E-03 | mate.distance | separate faces by gap | TESTED | AssemblyPanel | NONE (kernel-test only path) | n/a | assembly/mod.rs | MateConstraint::Distance | 15 assembly | NONE | Y | N | N | N | Y | typed | E-01 | test_distance_constraint_solves |
| E-04 | mate.perpendicular | faces at 90° | TESTED | AssemblyPanel | NONE (kernel-test only path) | n/a | assembly/mod.rs | MateConstraint::Perpendicular | 15 assembly | NONE | Y | N | N | N | Y | typed | E-01 | test_perpendicular_constraint_solves |
| E-05 | mate.parallel | faces parallel | TESTED | AssemblyPanel | NONE (kernel-test only path) | n/a | assembly/mod.rs | MateConstraint::Parallel | 15 assembly | NONE | Y | N | N | N | Y | typed | E-01 | enum variant + solver |
| E-06 | mate.angle | faces at angle | TESTED | AssemblyPanel | NONE (kernel-test only path) | n/a | assembly/mod.rs | MateConstraint::Angle | 15 assembly | NONE | Y | N | N | N | Y | typed | E-01 | enum variant + solver |
| E-07 | mate.concentric | align axes | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | E-02 | MateConstraint enum: no Concentric |
| E-08 | assembly.interference | detect clashes | WIRED | AssemblyPanel | assembly_detect_interference | reg+inv | assembly.ts:26 | assembly | 15 assembly | NONE | Y | N | N | N | Y | typed | E-01 | test_assembly_detects_interference |
| E-09 | assembly.explode | exploded view | WIRED | AssemblyPanel | assembly_generate_exploded_view | reg+inv | assembly.ts:66 | assembly | 15 assembly | NONE | N | N | N | N | Y | typed | E-01 | test_assembly_exploded_view |
| E-10 | assembly.insert_part | insert component | SCAFFOLD | AssemblyPanel form | NONE | n/a | partial UI | assembly | 15 assembly | NONE | N | N | N | N | partial | partial | H-01 | UI exists, no file?component bridge verified |
| E-11 | face_ref.stable_key | stable face identity across regen | TESTED | — (kernel) | via selection | reg+inv | assembly FaceRef | assembly | 7 P1-A + 15 assembly | NONE | Y | Y | N | N | Y | typed | C-18 | FaceRef tests; commit `3fd2ab1` |
| E-12 | assembly.bom | parts list from assembly | WIRED | EngDoc | engdoc_generate_assembly | reg+inv | engdoc.ts | engdoc | 14 engdoc | NONE | Y | N | N | N | Y | typed | E-01 | engdoc.ts invoke list |
| E-13 | mate.mate_solver_ui | solve mates in UI live | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | E-02,A-20 | no mate UI solve loop |
| E-14 | assembly.substitute | envelope/substitute part | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | E-10 | grep substitute: 0 |
| E-15 | assembly.motion | mechanism/motion study | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | E-13 | grep motion: 0 |
| E-16 | assembly.section_view | section through assembly | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | G-05 | grep section (display): only doc projection |

## Family F — Surfaces & freeform

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| F-01 | surface.sew | join surfaces to solid | TESTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands | SewActive | 692 wsp | NONE | Y | Y | Y | N | Y | typed | — | commissioning §22 |
| F-02 | surface.offset | offset surface | TESTED | ModellingPanel | via execute_geometry_operation | reg+inv | commands (offset mode) | OffsetActive | 692 wsp | NONE | Y | Y | Y | N | Y | typed | — | commissioning §22 |
| F-03 | surface.patch | fill gap with patch | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | F-01 | no Patch variant |
| F-04 | surface.trim | trim surface by curve | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | F-01 | no TrimSurface variant |
| F-05 | surface.boundary | boundary surface | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | F-01 | grep boundary surface: 0 |
| F-06 | surface.extend | extend surface | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | F-01 | grep extend surface: 0 |
| F-07 | surface.loft | lofted surface | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | B-08 | loft is solid-only |
| F-08 | surface.fill | automatic fill hole | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | F-03 | grep fill: 0 |
| F-09 | freeform.pull | freeform deform | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | F-03 | grep freeform: 0 |
| F-10 | surface.untrim | remove trim curves | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | F-04 | grep untrim: 0 |
| F-11 | nurb.edit | NURBS control point edit | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | F-09 | grep nurbs: 0 |
| F-12 | surface.thicken | give surface thickness | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | F-01 | no Thicken variant |
| F-13 | surface.analysis_zebra | zebra/curvature check | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | K-16 | grep zebra: 0 |
| F-14 | surface.from_bodies | derive surface from solid | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | D-05 | grep extract surface: 0 |

## Family G — Drawings, views & annotation

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| G-01 | engdoc.bom | generate BOM | WIRED | EngDoc screen | engdoc_generate_bom | reg+inv | engdoc.ts | engdoc | 14 engdoc | NONE | Y | N | N | N | Y | typed | H-01 | engdoc.ts invoke |
| G-02 | engdoc.cut_list | cut/stock list | IMPLEMENTED | — (no component callers) | engdoc_generate_cut_list | reg+inv | engdoc.ts:74 generateCutList; kernel engdoc/mod.rs:201 generate_cut_list | engdoc | 14 engdoc (incl. cut_list_groups_and_adds_kerf:405) | NONE | Y | N | N | N | Y | typed | H-01 | conflict: prior WIRED / EngDoc-screen claim retracted — 0 component callers (grep engdoc_generate_cut_list: only engdoc.ts:75 + main.rs:1782/2040); EngineeringPackagePanel.tsx:111 imports generateDrawing, generateBom only |
| G-03 | engdoc.drawing | generate drawing doc | WIRED | EngDoc screen | engdoc_generate_drawing | reg+inv | engdoc.ts | engdoc | 14 engdoc | NONE | Y | N | N | N | Y | typed | H-01 | engdoc.ts invoke |
| G-04 | engdoc.assembly_drawing | assembly drawing doc | WIRED | EngDoc screen | engdoc_generate_assembly | reg+inv | engdoc.ts | engdoc | 14 engdoc | NONE | Y | N | N | N | Y | typed | E-01 | engdoc.ts invoke |
| G-05 | drawing.view_base | base view on sheet | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | G-03 | grep base view: 0 |
| G-06 | drawing.view_section | section view | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | G-05 | grep section view: 0 |
| G-07 | drawing.view_detail | detail (zoom) view | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | G-05 | grep detail view: 0 |
| G-08 | drawing.dim_auto | auto dimensioning | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | G-05 | grep auto dimension: 0 |
| G-09 | drawing.gdt | GD&T callouts | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | G-08,J-08 | grep gdt/gd&t: 0 (session re-check) |
| G-10 | drawing balloon_parts | balloons + parts list | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | G-01 | grep balloon: 0 |
| G-11 | drawing.title_block | title block fill | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | G-03 | grep title block: 0 |
| G-12 | drawing.sheet_format | sheet/template mgmt | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | G-03 | grep sheet format: 0 |
| G-13 | drawing.annotation_text | notes/symbols | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | G-03 | grep annotation: 0 |
| G-14 | drawing.hatch | section hatch | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | G-06 | grep hatch: 0 |
| G-15 | drawing.export_pdf | drawing to PDF | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | H-11 | grep pdf: 0 |
| G-16 | drawing.weld_symbol | weld symbols | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | G-03,STR-12 | grep weld symbol: 0 |
| G-17 | drawing.bend_table | sheet-metal bend table | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | FAB-11 | grep bend: 0 |
| G-18 | drawing.auto_layout | auto sheet arrangement | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | G-05 | grep auto layout: 0 |

## Family H — Interoperability & file I/O

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| H-01 | step.import | import STEP geometry | RUNTIME VERIFIED | StepViewer file dialog / StepScreen | load_step_file / load_step_bytes / load_step_multi_file | reg+inv | commands + StepViewer.tsx:250 | interop (sidecar) | 9 interop + 692 wsp | walk 2026-09-06 | Y | Y | Y | N | Y | typed | — | commissioning §22 E2E; multi-file invoke geometryOperation.ts:250 |
| H-02 | step.export | export STEP file | RUNTIME VERIFIED | StepViewer | export_geometry_operation | reg+inv | commands/interop.rs | export_step_bytes | test main.rs:2627 (real verifiable file) | walk 2026-09-06 | Y | N | N | N | Y | typed | H-01 | StepViewer.tsx:1117 |
| H-03 | stl.export_binary | export STL | WIRED | (dead-end: registered, no UI caller) | interop_export | **reg-dead** | commands/interop.rs | export_stl_binary | 9 interop | NONE | N | N | N | N | Y | typed | H-01 | dead-IPC list |
| H-04 | obj.export | export OBJ | WIRED | (dead-end) | interop_export | **reg-dead** | commands/interop.rs | export_obj | 9 interop | NONE | N | N | N | N | Y | typed | H-01 | dead-IPC list |
| H-05 | glb.export | export glTF/GLB | WIRED | (dead-end) | interop_export | **reg-dead** | commands/interop.rs | export_glb | 9 interop | NONE | N | N | N | N | Y | typed | H-01 | dead-IPC list |
| H-06 | dxf.export | export DXF | WIRED | (dead-end) | interop_export | **reg-dead** | commands/interop.rs | export_dxf | 9 interop | NONE | N | N | N | N | Y | typed | H-01 | dead-IPC list |
| H-07 | svg.export_projection | export SVG projection | WIRED | (dead-end) | interop_export | **reg-dead** | commands/interop.rs | export_svg_projection | 9 interop | NONE | N | N | N | N | Y | typed | H-01 | dead-IPC list |
| H-08 | 3mf.export | export 3MF | WIRED | (dead-end) | interop_export | **reg-dead** | commands/interop.rs | export_3mf | 9 interop | NONE | N | N | N | N | Y | typed | H-01 | dead-IPC list |
| H-09 | iges.export | export IGES file | WIRED | StepViewer (file path variant) | interop_export_iges_file | reg+inv | commands/interop.rs | export_iges | 9 interop | NONE | N | N | N | N | Y | typed | H-01 | StepViewer.tsx:1178 (string-payload twin is dead) |
| H-10 | stl.import | import STL mesh | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | H-03 | grep load_stl: 0 |
| H-11 | dwg.export | export DWG | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | H-06 | grep dwg: 0 |
| H-12 | ifc.export | IFC (BIM) exchange | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | H-02 | grep ifc: 0 |
| H-13 | obj.import | import OBJ | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | H-04 | grep load_obj: 0 |
| H-14 | step.import_validate | schema validation on import | WIRED | StepViewer | load_step_file (typed errors) | reg+inv | commands | step-parser crate | 11 step-parser | NONE | N | N | N | N | Y | typed | H-01 | step-parser tests |
| H-15 | native_project.save | save native project file | WIRED | file menu | save_project_file | reg+inv | in-flight projects.rs | model persistence | root 17 | NONE | Y | Y | partial | N | Y | typed | M-01 | in-flight diff; menu wiring |
| H-16 | native_project.open | open native project | WIRED | file menu | open_project_file / list_recent_projects | reg+inv | in-flight projects.rs | model persistence | root 17 | NONE | Y | Y | partial | N | Y | typed | H-15 | in-flight diff |
| H-17 | sample_model.load | load demo model | WIRED | demo/reset | load_sample_model | reg+inv | commands | model | root 17 | NONE | N | N | N | N | Y | typed | — | invoke scan |
| H-18 | pointcloud.import | E57/LAS/LAZ import | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PC-01 | grep e57/las/laz: 0 (re-checked) |
| H-19 | revit_arch_import | BIM authoring import | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | H-12 | grep rvt/revit: 0 |
| H-20 | mesh.export_all | one-click mesh export menu | SCAFFOLD | export menu entries | interop_export (dead) | reg-dead | registry marks export cmds LIVE | export_* | 9 interop | NONE | N | N | N | N | partial | **silent** (no caller) | H-03..H-08 | registry LIVE vs zero invokes conflict |

## Family I — Measurement & inspection

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| I-01 | measure.volume | solid volume | WIRED | MeasurementPanel | measure_loaded_solid | reg+inv | measurement.ts:235 | measurement::solid_volume | 7 measurement | NONE | N | N | N | N | Y | typed | H-01 | measurement.ts:235 |
| I-02 | measure.area | surface area | WIRED | MeasurementPanel | via measure pipeline | reg+inv | measurement.ts | measurement::surface_area | 7 measurement | NONE | N | N | N | N | Y | typed | H-01 | mod.rs:146 |
| I-03 | measure.bbox | bounding box | WIRED | MeasurementPanel | via measure pipeline | reg+inv | measurement.ts | measurement::bounding_dimensions | 7 measurement | NONE | N | N | N | N | Y | typed | H-01 | mod.rs:160 |
| I-04 | measure.point_distance | point-to-point gap | WIRED | MeasurementPanel | measure_point_distance | reg+inv | measurement.ts:245 | point_to_point_distance | 7 measurement | NONE | N | N | N | N | Y | typed | H-01 | measurement.ts:245 |
| I-05 | measure.edge_angle | angle at edge | WIRED | MeasurementPanel | measure_edge_angle | reg+inv | measurement.ts:255 | edge_angle | 7 measurement | NONE | N | N | N | N | Y | typed | H-01 | measurement.ts:255 |
| I-06 | measure.edge_length | edge length | WIRED | MeasurementPanel | via measure pipeline | reg+inv | measurement.ts | measurement::edge_length | 7 measurement | NONE | N | N | N | N | Y | typed | H-01 | mod.rs:180 |
| I-07 | measure.constraints | constraint evaluation numbers | WIRED | ConstraintPanel | measure_constraints / constraint_evaluate | reg+inv | constraintService.ts:93 | constraint | 30 gate + constraint tests | NONE | N | N | N | N | Y | typed | A-20 | constraintService.ts:93 |
| I-08 | measure.mass | mass from density | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | J-01 | grep mass/density in measurement.ts: 0 |
| I-09 | measure.thickness | min wall thickness | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | C-03 | grep thickness: 0 (re-checked) |
| I-10 | measure.clearance | clearance between bodies | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | E-08 | grep clearance: 0 |
| I-11 | measure.center_mass | centroid | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | I-01 | grep centroid/center_of_mass: 0 |
| I-12 | inspect.face_detail | face properties panel | WIRED | InspectionPanel | via selection | reg+inv | selection service | geometry | geometry 134 | NONE | N | N | N | N | Y | typed | H-01 | UI panel inventory |
| I-13 | inspect.edge_detail | edge properties panel | WIRED | InspectionPanel | via selection | reg+inv | selection service | geometry | geometry 134 | NONE | N | N | N | N | Y | typed | H-01 | UI panel inventory |
| I-14 | inspect.topology_summary | face/edge counts | WIRED | InspectionPanel | via measurement UI | reg+inv | commands | geometry::topology_summary | geometry 134 | NONE | N | N | N | N | Y | typed | H-01 | kernel mod.rs |
| I-15 | inspect.watertight | watertightness check | WIRED | InspectionPanel | via validation UI | reg+inv | commands | validation::is_watertight | validation tests | NONE | N | N | N | N | Y | typed | K-01 | occt_ffi.rs:1526 |
| I-16 | inspect.digest | topology digest SHA-256 | WIRED | InspectionPanel | get_session_model_fingerprint | reg+inv | commands | geometry digest | geometry 134 | NONE | N | N | N | N | Y | typed | K-05 | invoke scan |

## Family J — Materials, units & standards

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| J-01 | material.all | list material library | WIRED | ManufacturingScreen | materials_all | reg+inv | manufacturing.ts | materials::all_materials | 6 materials + materials.test | NONE | N | N | N | N | Y | typed | — | materials.rs:132 |
| J-02 | material.lookup | fetch one material | WIRED | ManufacturingScreen | via materials_all | reg+inv | manufacturing.ts | materials::get_material | 6 materials | NONE | N | N | N | N | Y | typed | J-01 | materials.rs:2386 |
| J-03 | material.categories | group by category | WIRED | ManufacturingScreen | via materials_all | reg+inv | manufacturing.ts | materials::materials_in_category | 6 materials | NONE | N | N | N | N | Y | typed | J-01 | materials.rs:2391 |
| J-04 | material.assign | attach material to body | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | J-01 | invoke assign_material: 0 |
| J-05 | material.custom | user-defined material | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | J-01 | invoke material_save: 0 |
| J-06 | material.derived | shear/bulk/thermal derived props | WIRED | ManufacturingScreen | via materials_all | reg+inv | manufacturing.ts | shear_modulus_pa / bulk / thermal_diffusivity | 6 materials | NONE | N | N | N | N | Y | typed | J-01 | materials.rs:60–70 |
| J-07 | material.fatigue | S–N curve / endurance limit | WIRED | FeaPanel | via fea_run_analysis | reg+inv | fea.ts | fatigue_endurance_limit_pa | fea 37 | NONE | N | N | N | N | Y | typed | FEA-01 | fea mod.rs:68–105 |
| J-08 | material.mass_cost | cost per kg / mass for volume | WIRED | ManufacturingScreen | manufacturing_estimate_cost | reg+inv | manufacturing.ts | cost_for_mass / mass_for_volume | 7 manufacturing | NONE | Y | N | N | N | Y | typed | J-01 | materials.rs:121–126 |
| J-09 | units.convert | change document units | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | — | units-conversion absence re-check |
| J-10 | gd&t.annotations | geometric tolerancing symbols | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | G-04 | gd&t absence re-check |
| J-11 | tolerance.standard | general tolerance standard (ISO 2768) | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | J-10 | no tolerance in pub mod list |
| J-12 | material.grade | ASTM/EN grade designation | WIRED | ManufacturingScreen | via materials_all | reg+inv | manufacturing.ts | grade field on Material | 6 materials (numeric fields asserted) | NONE | N | N | N | N | N | typed | J-01 | materials.ts:48–51 |
| J-13 | material.physical_validation | plausibility of physical constants | TESTED | — (test only) | — | n/a | test harness | — | materials.test.ts | NONE | N | N | N | N | Y | typed | J-01 | materials.test.ts:39–41 |
| J-14 | material.corrosion | corrosion-resistance classification | IMPLEMENTED | — | NONE | n/a | — | CorrosionResistance enum | 6 materials (not asserted) | NONE | N | N | N | N | N | typed | J-01 | materials.rs:12 |

## Family K — Verification & integrity

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| K-01 | validation.model | generic model validation pass | IMPLEMENTED | — | NONE | n/a | — | validation::validate | not enumerated | NONE | N | N | N | N | Y | typed | H-01 | kernel-interfaces EXISTS scan |
| K-02 | invariant.parsing | authoring invariants enforced at parse | TESTED | — (test only) | — | n/a | invariant parsing | model::author_model_feature | plan 11 + model 78 | NONE | N | Y | N | N | Y | typed | C-01 | invariant-parsing scan |
| K-03 | regen.pair | parameter change replays model | TESTED | — (test only) | — | n/a | regenerate_native_model | model::regenerate | regen pair 2/2 verified | NONE | Y | Y | N | N | Y | typed | M-08 | commissioning §22 |
| K-04 | kernel_ops.e2e | ops proven to produce geometry | TESTED | — (test only) | — | n/a | E2E harness | geometry | 24 E2E / 15 kernel-verified / 26 produce geometry | NONE | Y | Y | Y | N | Y | typed | C-01 | commissioning §22 |
| K-05 | error.typed | engineering error taxonomy | IMPLEMENTED | — | NONE | n/a | — | error module / occt_ffi typed | not enumerated | NONE | N | N | N | N | Y | typed | — | pub mod error |
| K-06 | fingerprint.digest | session model identity | TESTED | InspectionPanel | get_session_model_fingerprint | reg+inv | commands | geometry digest | geometry 134 | NONE | N | N | N | N | Y | typed | H-01 | I-16 |
| K-07 | model.validate_phantom | documented validate API | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | — | phantom-8: model_validate has no source |
| K-08 | security.phantom_apis | documented approval/release token APIs | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | N-05 | phantom-8: create_approval_token / sign_release / verify_approval_token |
| K-09 | gate.semantics | release gating decision rules | TESTED | — (test only) | — | n/a | gate | gate module | gate 30 | NONE | N | N | N | N | Y | typed | N-04 | gate module tests |
| K-10 | measurement.precision | measurement numeric checks | TESTED | — (test only) | — | n/a | measurement | measurement module | 7 measurement + measurement.test + measurementResults.test | NONE | N | N | N | N | Y | typed | I-01 | test files |
| K-11 | constraint.evaluate | constraint satisfaction evaluation | WIRED | ConstraintPanel | constraint_evaluate | reg+inv | constraintService.ts:93 | constraint | not enumerated | NONE | N | N | N | N | Y | typed | A-20 | invoke-alive scan |
| K-12 | tests.workspace | Rust workspace regression baseline | TESTED | — (CI/test only) | — | n/a | cargo test | — | 790 passed / 0 failed | NONE | N | N | N | N | Y | typed | — | baseline log 2026-09-22 |
| K-13 | tests.frontend | frontend unit regression baseline | TESTED | — (test only) | — | n/a | vitest | — | 600 passed / 0 failed (prior baseline) | NONE | N | N | N | N | Y | typed | — | prior-session baseline |
| K-14 | typecheck.web | apps/web tsc gate | WIRED | — (tooling only) | — | n/a | tsc | — | 2 known errors (Nav.tsx TS2307/TS7006) | NONE | N | N | N | N | N | typed | — | apps/web typecheck this session |
| K-15 | lint.baseline | ESLint static analysis gate | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | — | no ESLint config in repo |
| K-16 | surface.quality | surface curvature / zebra analysis | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | F-05 | grep zebra/curvature: 0 (F-13 dep) |

## Family L — Manufacturing documentation

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| L-01 | mfg.estimate | cost estimate for a job | WIRED | ManufacturingScreen | manufacturing_estimate_cost | reg+inv | manufacturing.ts | manufacturing::estimate | 7 manufacturing | NONE | N | N | N | N | Y | typed | J-08 | manufacturing.rs:771/792 |
| L-02 | mfg.fabrication_plan | ordered fabrication steps | WIRED | ManufacturingScreen | manufacturing_fabrication_plan | reg+inv | manufacturing.ts | manufacturing::generate_fabrication_plan | 7 manufacturing | NONE | Y | N | N | N | Y | typed | L-01 | manufacturing.rs:817 |
| L-03 | mfg.heat_input | weld heat-input calculation | WIRED | ManufacturingScreen | via fabrication plan | reg+inv | manufacturing.ts | heat input | 7 manufacturing | NONE | N | N | N | N | Y | typed | L-02 | manufacturing.rs:826 |
| L-04 | mfg.weld_params | weld parameter recommendation | WIRED | ManufacturingScreen | via fabrication plan | reg+inv | manufacturing.ts | weld_params_recommendation | 7 manufacturing | NONE | N | N | N | N | Y | typed | L-02 | manufacturing.rs:833 |
| L-05 | mfg.iso3834 | ISO 3834 weld-quality compliance | WIRED | ManufacturingScreen | via fabrication plan | reg+inv | manufacturing.ts | iso3834 checks | 7 manufacturing (2 compliance tests) | NONE | N | N | N | N | Y | typed | L-04 | manufacturing.rs:846/863 |
| L-06 | mfg.screen | manufacturing workspace UI | WIRED | ManufacturingScreen | materials/estimate/plan invokes | reg+inv | manufacturing.ts | — | ManufacturingScreen.test + manufacturing.test | NONE | N | N | N | N | Y | typed | L-01 | test files |
| L-07 | machining.profiles | machine capability profiles | TESTED | — (data + test) | — | n/a | machining.ts | — | machining.test.ts:128 | NONE | N | N | N | N | Y | typed | L-06 | machining.ts:149 |
| L-08 | machining.tool_library | cutting tool library data | TESTED | — (data + test) | — | n/a | machining.ts | — | machining.test.ts:158 | NONE | N | N | N | N | Y | typed | L-07 | machining.ts:199 |
| L-09 | job_pack.export | released job pack bundle | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | L-02 | job-pack absence scan: 0 |
| L-10 | label.qr | part / traveler labels | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | L-02 | label/qr absence scan: 0 |
| L-11 | inspection.plan | plan-of-inspection document | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | I-01 | inspection-plan absence scan: 0 |
| L-12 | plate.list | plate / stock cutting list | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | G-02 | plate-list absence scan: 0 |
| L-13 | weld_procedure.doc | WPS / weld procedure document | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | L-04 | work-instruction/wps absence scan: 0 |
| L-14 | engdoc.revision | revision metadata on generated docs | IMPLEMENTED | — | NONE | n/a | — | engdoc struct revision field | engdoc 14 (field not asserted) | NONE | Y | N | N | N | N | typed | G-01 | engdoc.ts:131 |

## Family M — Project & data lifecycle

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| M-01 | project.save | save native project file | WIRED | File menu | save_project_file | reg+inv | projects.rs (in-flight) | model file I/O | root 17 (coverage not itemized) | NONE | Y | N | N | N | N | typed | M-05 | invoke-alive scan; in-flight diff |
| M-02 | project.open | open native project file | WIRED | File menu | open_project_file | reg+inv | projects.rs (in-flight) | model file I/O | root 17 (coverage not itemized) | NONE | Y | N | N | N | N | typed | M-05 | invoke-alive scan; in-flight diff |
| M-03 | project.recent | recent project list | WIRED | File menu | list_recent_projects | reg+inv | projects.rs (in-flight) | — | root 17 (coverage not itemized) | NONE | Y | N | N | N | N | typed | M-02 | invoke-alive scan |
| M-04 | workspace.store | generic state persistence | TESTED | — (service) | workspace_store_save/load | reg+inv | workspacePersistence.ts | — | workspacePersistence.test | NONE | Y | N | N | N | Y | typed | — | workspacePersistence.ts:75/146 |
| M-05 | model.v3 | versioned model document | TESTED | — (service) | — | n/a | serde roundtrip | model | model 78 | NONE | Y | Y | N | N | Y | typed | — | model roundtrip tests |
| M-06 | recovery.snapshots | write / list / discard / clear | WIRED | Recovery UI | recovery_snapshot_* | reg+inv | commands | snapshot store | root 17 (coverage not itemized) | NONE | Y | N | N | N | N | typed | M-05 | invoke-alive scan |
| M-07 | session.reset | clear engineering session | WIRED | Session UI | reset_engineering_session | reg+inv | commands | — | root 17 (coverage not itemized) | NONE | N | N | Y | N | N | typed | M-05 | invoke-alive scan |
| M-08 | regen.native | rebuild native model from params | WIRED | ModellingPanel | regenerate_native_model | reg+inv | commands | model::regenerate | plan 11 + K-03 | NONE | Y | Y | N | N | Y | typed | M-05 | invoke-alive scan |
| M-09 | autosave | periodic auto-save | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | M-01 | grep autosave: 0 |
| M-10 | revision.history | document revision history | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | M-05 | grep revision = metadata fields only |
| M-11 | sync.conflict | three-way conflict handling | TESTED | SyncPanel | sync::* | reg+inv | SyncPanel | sync module | sync 3 | NONE | Y | N | N | N | Y | typed | M-05 | sync module tests |
| M-12 | offline.queue | offline mutation queue | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | M-11 | grep offline/presence queue: 0 |
| M-13 | project.template | reusable project template | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | M-01 | grep template = AI provider templates only |
| M-14 | geometry_doc.debug | inspect / clear live geometry doc | IMPLEMENTED | — | NONE | reg-dead | get/clear_geometry_document | — | not enumerated | NONE | Y | N | N | N | N | typed | M-05 | 8 dead IPC list |
| M-15 | undo_redo | undo/redo last operation | WIRED | ApplicationShell (undo/redo buttons) | undo_snapshot / undo_operation / redo_operation / undo_redo_summary | reg+inv | commands/geometry.rs:357-422 + hooks/useUndoRedo.ts | plan::undo::UndoRedoStack | plan 11 (kernel stack) | NONE | N | N | Y | N | Y | typed | M-05 | all four commands registered `main.rs:2052-2055`; `ModellingPanel.tsx:410` snapshots before each operation; `useUndoRedo.ts` reads `undo_redo_summary` (`undo_depth`); stack resets on model load (`main.rs:601-602`); G2 matrix §3 (2026-09-25): **no dated runtime capture** — the button→restore path is not journey-proven; gap row added per G2 §5 |

## Family N — Collaboration, governance & release

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| N-01 | decision.record | record a governed decision | TESTED | DecisionWorkspace | decision_record | reg+inv | decisionService.ts:160 | decision module | decision 26 | NONE | Y | N | N | N | Y | typed | — | decisionService tests |
| N-02 | decision.verify | cryptographic/historical integrity | TESTED | DecisionWorkspace | decision_verify | reg+inv | decisionService.ts | decision module | decision 26 | NONE | Y | N | N | N | Y | typed | N-01 | decisionService.ts:130 |
| N-03 | decision.roles | set / query / clear roles | TESTED | DecisionWorkspace | decision_role_set/status/clear | reg+inv | decisionService.ts:108–143 | decision module | decision 26 | NONE | Y | N | N | N | Y | typed | N-01 | decisionService invoke scan |
| N-04 | gate.evaluate | apply release gate | TESTED | — (service) | gate_evaluate | reg+inv | aiContract/commands | gate module | gate 30 | NONE | N | N | N | N | Y | typed | K-09 | aiContract.ts:3 |
| N-05 | approval.token | approval workflow (kernel) | IMPLEMENTED | — | NONE | n/a | — | approval module | approval 7 | NONE | Y | N | N | N | Y | typed | K-08 | approval module tests |
| N-06 | release.issue | issue release certificate | TESTED | ReleaseCertificatePanel | release_issue_certificate | reg+inv | ReleaseCertificatePanel | release module | release 21 + ReleaseCertificatePanel.test | NONE | Y | N | N | N | Y | typed | K-09 | invoke-alive scan + test |
| N-07 | release.verify_cert | verify a certificate | TESTED | ReleaseCertificatePanel | release_verify_certificate | reg+inv | ReleaseCertificatePanel | release module | release 21 | NONE | Y | N | N | N | Y | typed | N-06 | invoke-alive scan |
| N-08 | release.public_key | expose verification key | TESTED | ReleaseCertificatePanel | release_public_key | reg+inv | ReleaseCertificatePanel | release module | release 21 | NONE | N | N | N | N | Y | typed | N-06 | invoke-alive scan |
| N-09 | submission.evaluate | evaluate a submission | TESTED | SubmissionReview | submission_evaluate | reg+inv | SubmissionReview | submission commands | SubmissionReview.test | NONE | Y | N | N | N | Y | typed | K-09 | invoke-alive scan + test |
| N-10 | submission.verify | verify submission integrity | TESTED | SubmissionReview | submission_verify | reg+inv | SubmissionReview | submission commands | SubmissionReview.test | NONE | Y | N | N | N | Y | typed | N-09 | invoke-alive scan + test |
| N-11 | submission.attest | attestation signature | IMPLEMENTED | — | NONE | reg-dead | submission_attest | — | not enumerated | NONE | Y | N | N | N | N | typed | N-09 | 8 dead IPC list |
| N-12 | submission.model_evaluate | model-level evaluation | IMPLEMENTED | — | NONE | reg-dead | submission_model_evaluate | — | not enumerated | NONE | Y | N | N | N | N | typed | N-09 | 8 dead IPC list |
| N-13 | collab.crdt | collaborative editing semantics | TESTED | — (kernel only) | NONE | n/a | — | collaboration module | collaboration 39 | NONE | Y | N | N | N | Y | typed | M-11 | collaboration module tests; panel has no invokes |
| N-14 | institution.governance | institution administration | TESTED | Governance screens | institution_* | reg+inv | governance.ts | institution module | institution 18 | NONE | Y | N | N | N | Y | typed | — | invoke-alive scan + tests |
| N-15 | identity.signin | hosted sign-in | SCAFFOLD | /auth/signin route | NONE | n/a | route only | — | — | NONE | N | N | N | N | N | blocked | — | PRODUCT_ROUTES `/auth/signin` PARTIAL |
| N-16 | sso.enterprise | enterprise SSO / SAML | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | N-15 | grep sso/saml: 0 |
| N-17 | permission.capability_hooks | capability gating hooks | MOCK | CapabilityContext | NONE | n/a | fake grant callbacks | — | — | NONE | N | N | N | N | N | mock | — | CapabilityContext.tsx L196–214 fake success |
| N-18 | help.report | report a problem | WIRED | Help routes | NONE | n/a | route /help/report | — | help routes list | NONE | N | N | N | N | N | none | — | navigate-only; no submit backend (grep 0) |
| N-19 | audit.chain | decision audit trail integrity | TESTED | — (service) | decision_verify | reg+inv | decisionService | decision module | decision 26 | NONE | Y | N | N | N | Y | typed | N-02 | decisionService.ts:130 |
| N-20 | collab.presence | live presence / cursors | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | N-13 | CollaborationPanel grep presence/comment: 0 |

## Family O — Automation & extensibility

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| O-01 | palette.command | command palette search | TESTED | CommandPalette | NONE | n/a | commandBus dispatch | — | CommandPalette.test | NONE | N | N | N | N | Y | partial | O-16 | known defect: search input does not filter |
| O-02 | shortcuts.keyboard | global keyboard shortcuts | WIRED | ApplicationShell | NONE | n/a | onKey handler | — | ApplicationShell tests (no keyswallow coverage) | NONE | N | N | N | N | N | silent | — | ApplicationShell.tsx L96–114 preventDefault + no-op (P1) |
| O-03 | edit.clipboard | cut / copy / paste / select-all | SCAFFOLD | Edit menu | NONE | reg-dead | registry entries only | — | — | NONE | N | N | Y | N | N | silent | O-02 | 4 LIVE commands, zero subscribers |
| O-04 | window.control | minimize / maximize / close | WIRED | Window menu | window_control | reg+inv | commands | window control | root 17 (coverage not itemized) | NONE | N | N | N | N | N | typed | — | invoke-alive scan |
| O-05 | macro.record | record / replay macro | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | O-01 | grep macro: 0 |
| O-06 | script.api | scripted automation API | SCAFFOLD | — (docs only) | NONE | n/a | docs promise invoke() | — | — | NONE | N | N | N | N | N | typed | O-13 | automation.md documents non-existent commands |
| O-07 | sdk.zylforgeclient | JS client SDK | SCAFFOLD | — (docs only) | NONE | n/a | — | — | — | NONE | N | N | N | N | N | typed | — | phantom: 21 documented methods, 0 source files |
| O-08 | mcp.server | MCP tool bridge | MOCK | mcp/zylforge-mcp package | NONE | n/a | mock bridge default | — | propose-only; unconnected | NONE | N | N | N | N | N | mock | — | TS package, mock-kernel default = fake success risk |
| O-09 | daemon.http | axum HTTP daemon | TESTED | — (crate only) | NONE | propose-only | crates/daemon | — | daemon 6 | NONE | N | N | N | N | Y | typed | O-08 | unconnected to app |
| O-10 | plugin.api | third-party plugin API | SCAFFOLD | — (docs only) | NONE | n/a | docs promise | — | — | NONE | N | N | N | N | N | typed | — | help links (/help/api/plugin-apis), no runtime |
| O-11 | webhook.out | outbound webhooks | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | — | grep webhook: 0 |
| O-12 | keymap.rebind | user keybinding editor | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | O-02 | grep rebind/keymap: 0 |
| O-13 | api.docs_phantom | documented-but-absent API names | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | — | phantom-8: model_create_feature / export_step / boolean_subtract / volume |
| O-14 | file_dialog.native | native open / save dialogs | WIRED | File menu | @tauri-apps/plugin-dialog | reg+inv | projectFileDialog.ts | — | not enumerated | NONE | N | N | N | N | N | typed | M-01 | projectFileDialog.ts:7 |
| O-15 | diagnostics.screen | local diagnostics view | WIRED | /help/diagnostics route | NONE | n/a | Diagnostics.tsx | — | help routes list | NONE | N | N | N | N | N | none | — | Diagnostics.tsx:29 |
| O-16 | command_bus.truthful | handler-count dispatch guard | WIRED | — (service) | NONE | n/a | commandBus | — | not enumerated | NONE | N | N | N | N | Y | typed | — | commandBus.ts:6 |

## Family P — AI, knowledge & help

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| P-01 | ai.chat_stream | streaming AI chat | WIRED | AiEngineer / chat | ai_chat_stream_start | reg+inv | chatStore / aiContract | ai stream commands | aiContract (no stream test) | NONE | N | N | N | N | N | typed | P-05 | invoke-alive scan |
| P-02 | ai.nl_intent | natural language → operation intent | WIRED | StepViewer | nl_to_intent | reg+inv | StepViewer.tsx | ai::nl_to_intent | ai 74 | NONE | N | N | N | Y | Y | typed | P-03 | invoke-alive scan |
| P-03 | ai.plan_model | NL → executable plan (3 ops) | TESTED | StepViewer | plan_from_request | reg+inv | StepViewer | ai/plan | plan 11; Box/Cylinder/Translate only | NONE | N | Y | N | Y | Y | typed | M-08 | plan tests; 3/27 ops NL-parseable |
| P-04 | ai.capabilities | capability gating report | TESTED | AiEngineer | ai_capabilities | reg+inv | aiCapabilities.ts | ai module | aiCapabilities.test | NONE | N | N | N | N | Y | typed | — | aiCapabilities.test.ts |
| P-05 | ai.providers_register | register AI provider | WIRED | Settings / providerConfig | ai_register_provider | reg+inv | providerConfig | ai module | not enumerated | NONE | Y | N | N | N | N | typed | — | invoke-alive scan (providerConfig alias) |
| P-06 | ai.credentials | store / read / list API keys | WIRED | Settings / providerConfig | credential_set/get/list | reg+inv | providerConfig | — | not enumerated | NONE | Y | N | N | N | N | typed | P-05 | invoke-alive scan; doc placeholders only |
| P-07 | ai.provider_test | test provider connectivity | WIRED | Settings | test_ai_provider_connection | reg+inv | providerConfig | — | not enumerated | NONE | N | N | N | N | N | typed | P-05 | invoke-alive scan |
| P-08 | ai.transcribe | audio transcription | WIRED | AiEngineer | ai_transcribe_audio | reg+inv | AiEngineer | — | not enumerated | NONE | N | N | N | N | N | typed | P-09 | invoke-alive scan; runtime blocked by ADR |
| P-09 | voice.recognition | speech input | SCAFFOLD | StepViewer voice button | NONE | n/a | honest unavailable logging | — | — | NONE | N | N | N | N | N | typed | — | logs "not available in this build (no STT provider)" |
| P-10 | live.realtime | realtime voice session | SCAFFOLD | StepViewer | NONE | n/a | honest unavailable logging | — | — | NONE | N | N | N | N | N | typed | — | logs "no streaming provider"; ADR gate |
| P-11 | ai.toolcall_defs | ToolCall registry definitions | SCAFFOLD | — (schema only) | NONE | n/a | ai contract defs | — | — | NONE | N | N | N | N | N | typed | P-03 | ~15 ToolCall defs, no consumer |
| P-12 | ai.context_sidebar | AI context panel | TESTED | AIContextSidebar | NONE | n/a | AIContextSidebar | — | AIContextSidebar.test | NONE | N | N | N | N | Y | typed | P-04 | test file; Voice section honest-unavailable |
| P-13 | tts.speak | text-to-speech output | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | — | grep ai_text_to_speech: 0; ADR DO-NOT-INSTALL |
| P-14 | meeting.mode | meeting capture mode | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | P-09 | grep meeting: 0 |
| P-15 | education.progress | persisted learning progress IPC | WIRED | Education screens | education_store | reg+inv | progressStore | — | not enumerated | NONE | Y | N | N | N | N | typed | P-16 | invoke-alive scan |
| P-16 | learn.store | learn-progress persistence | SCAFFOLD | learnProgressStore | learn_store_save/load | inv-unreg | persist() callers only | — | — | NONE | Y | N | N | N | N | silent | — | learnProgressStore.ts:217/271; P0 silent data loss (W1-01) |
| P-17 | education.content | lessons / learning path content | WIRED | Education routes | NONE | n/a | learningModules/learningPath | — | not enumerated | NONE | N | N | N | Y | N | none | P-15 | learningModules.ts; education routes |
| P-18 | ai.naming_suggestions | AI-driven model naming help | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | P-03 | matrix: "AI naming suggestions genuinely ABSENT" |

---

## Family CAM — Machining (specialist)

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| CAM-01 | cam.feeds_speeds | feeds & speeds for tool/material | TESTED | CamPanel | cam_feeds_speeds_lookup | reg+inv | cam.ts:102/106 | cam (feeds/speeds) | 36 cam (cut_params, rpm/feed/mrr) + CamPanel.test | NONE | N | N | N | N | Y | typed | CAM-02 | cam.ts:106; main.rs:1626; CamPanel.tsx:16 |
| CAM-02 | cam.generate_toolpath | generate toolpath + G-code for a setup | TESTED | CamPanel | cam_generate_toolpath | reg+inv | cam.ts:114/115 | cam (strategies → G-code) | 36 cam (contour/pocket/drill/finish/profile/arc) + CamPanel.test | NONE | N | N | N | N | Y | typed | CAM-01 | cam.ts:115; main.rs:1666 (setup.validate at :1670) |
| CAM-03 | cam.strategy.contour | 2.5D contour milling | TESTED | CamPanel | via cam_generate_toolpath | reg+inv | cam.ts:115 | cam::Contour | 36 cam (contour ×4) | NONE | N | N | N | N | Y | typed | CAM-02 | kernel cam contour tests |
| CAM-04 | cam.strategy.pocket | pocket clearing | TESTED | CamPanel | via cam_generate_toolpath | reg+inv | cam.ts:115 | cam::Pocket | 36 cam (pocket ×2) | NONE | N | N | N | N | Y | typed | CAM-02 | kernel cam pocket tests |
| CAM-05 | cam.strategy.drill | drilling cycles | TESTED | CamPanel | via cam_generate_toolpath | reg+inv | cam.ts:115 | cam::Drill | 36 cam (drill ×2) | NONE | N | N | N | N | Y | typed | CAM-02 | kernel cam drill tests |
| CAM-06 | cam.strategy.finish | finish passes | TESTED | CamPanel | via cam_generate_toolpath | reg+inv | cam.ts:115 | cam::Finish | 36 cam (finish_pass) | NONE | N | N | N | N | Y | typed | CAM-02 | kernel cam finish test |
| CAM-07 | cam.strategy.profile | profile strategy | TESTED | CamPanel | via cam_generate_toolpath | reg+inv | cam.ts:115 | cam::Profile | 36 cam (profile) | NONE | N | N | N | N | Y | typed | CAM-02 | kernel cam profile test |
| CAM-08 | cam.strategy.arc | arc lead-in/out contour | TESTED | CamPanel | via cam_generate_toolpath | reg+inv | cam.ts:115 | cam::Arc | 36 cam (arc ×3) | NONE | N | N | N | N | Y | typed | CAM-02 | kernel cam arc tests |
| CAM-09 | cam.ramp | ramp entry moves | TESTED | CamPanel | via cam_generate_toolpath | reg+inv | cam.ts:115 | cam (ramp) | 36 cam (ramp ×2) | NONE | N | N | N | N | Y | typed | CAM-02 | kernel cam ramp tests |
| CAM-10 | cam.gcode.header_footer | G-code program header/footer | TESTED | CamPanel | via cam_generate_toolpath | reg+inv | cam.ts:115 | cam (G-code emit) | 36 cam (gcode_has_header_and_footer) | NONE | N | N | N | N | Y | typed | CAM-02 | kernel cam G-code test |
| CAM-11 | cam.gcode.tool_change | tool-change blocks | TESTED | CamPanel | via cam_generate_toolpath | reg+inv | cam.ts:115 | cam (G-code emit) | 36 cam (tool change) | NONE | N | N | N | N | Y | typed | CAM-10 | kernel cam tool-change test |
| CAM-12 | cam.gcode.spindle | spindle on/off/speed codes | TESTED | CamPanel | via cam_generate_toolpath | reg+inv | cam.ts:115 | cam (G-code emit) | 36 cam (spindle) | NONE | N | N | N | N | Y | typed | CAM-10 | kernel cam spindle test |
| CAM-13 | cam.gcode.motion | rapid/linear moves + feed changes | TESTED | CamPanel | via cam_generate_toolpath | reg+inv | cam.ts:115 | cam (G-code emit) | 36 cam (rapid/linear, feed changes) | NONE | N | N | N | N | Y | typed | CAM-10 | kernel cam motion tests |
| CAM-14 | cam.gcode.cutter_comp | cutter compensation L/R | TESTED | CamPanel | via cam_generate_toolpath | reg+inv | cam.ts:115 | cam (G-code emit) | 36 cam (cutter comp L/R) | NONE | N | N | N | N | Y | typed | CAM-10 | kernel cam cutter-comp tests |
| CAM-15 | cam.gcode.wcs | work coordinate systems | TESTED | CamPanel | via cam_generate_toolpath | reg+inv | cam.ts:115 | cam (G-code emit) | 36 cam (wcs) | NONE | N | N | N | N | Y | typed | CAM-10 | kernel cam WCS test |
| CAM-16 | cam.gcode.tool_length | tool length compensation | TESTED | CamPanel | via cam_generate_toolpath | reg+inv | cam.ts:115 | cam (G-code emit) | 36 cam (tool_length) | NONE | N | N | N | N | Y | typed | CAM-10 | kernel cam tool-length test |
| CAM-17 | cam.gcode.coolant | coolant codes | TESTED | CamPanel | via cam_generate_toolpath | reg+inv | cam.ts:115 | cam (G-code emit) | 36 cam (coolant) | NONE | N | N | N | N | Y | typed | CAM-10 | kernel cam coolant test |
| CAM-18 | cam.validation | stock & tool validation | TESTED | CamPanel | via cam_generate_toolpath | reg+inv | main.rs:1670 | cam (validation) | 36 cam (stock/tool validations) | NONE | N | N | N | N | Y | typed | CAM-02 | setup.validate() main.rs:1670 |
| CAM-19 | cam.serialize | toolpath serialization | TESTED | — (kernel only) | NONE | n/a | cam.ts:115 (via IPC) | cam (serialize) | 36 cam (serialize) | NONE | N | N | N | N | Y | typed | CAM-02 | kernel cam serialize test |
| CAM-20 | cam.extract_face_boundary | extract one face boundary for 2D ops | IMPLEMENTED | — | cam_extract_face_boundary | reg-dead | main.rs:1657–1661 | geometry::extract_face_boundary_3d | not enumerated | NONE | — | — | — | N | Y | typed | CAM-02 | main.rs:1657 (registered, 0 frontend invokes); 8 dead IPC list |
| CAM-21 | cam.turning | lathe turning toolpaths | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | CAM-02 | lathe = machine profile flag only (manufacturing.rs:186 has_turning, :265 CNC Lathe); no turning strategy in cam (grep: 0) |
| CAM-22 | cam.simulation | toolpath simulation / backplot | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | CAM-02 | grep simulation / collision / backplot: 0 |
| CAM-23 | cam.5axis | 5-axis machining strategies | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | CAM-02 | grep 5-axis / five-axis: 0 |
| CAM-24 | cam.adaptive | adaptive / rest-machining strategies | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | CAM-02 | grep adaptive (unrelated UI hit only) / rest machining: 0 |

## Family FEA — Finite element analysis (specialist)

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| FEA-01 | fea.run_analysis | linear static stress analysis | TESTED | FeaPanel | fea_run_analysis | reg+inv | fea.ts:114/119 | fea (static solver) | fea 37 (tension, safety factor, cantilever deflection) + FeaPanel.test | NONE | N | N | N | N | Y | typed | FEA-02 | fea.ts:119; main.rs:1370; J-07 flows via this invoke |
| FEA-02 | fea.mesh_generate | generate FEA mesh from geometry | TESTED | FeaPanel | fea_mesh_generate | reg+inv | fea.ts:100/105 | fea::mesher | fea 37 (box/cylinder/prism, mesh_quality, nodes_on_face) | NONE | N | N | N | N | Y | typed | — | fea.ts:105; main.rs:1268 |
| FEA-03 | fea.supported_check | check if geometry can be analysed | WIRED | FeaPanel | fea_supported_check | reg+inv | fea.ts:94/95 | fea (support check) | not enumerated | NONE | N | N | N | N | Y | typed | FEA-02 | fea.ts:95; main.rs:1252; FeaPanel.tsx:2–19 |
| FEA-04 | fea.run_thermal | steady-state thermal analysis | TESTED | FeaPanel | fea_run_thermal | reg+inv | fea.ts:128/133 | fea (thermal) | fea 37 (steady thermal) | NONE | N | N | N | N | Y | typed | FEA-02 | fea.ts:133; main.rs:1398 |
| FEA-05 | fea.run_modal | modal (frequency) analysis | TESTED | FeaPanel | fea_run_modal | reg+inv | fea.ts:142/148 | fea (modal solver) | fea 37 (fixed_free_rod_modal…cg_breakdown documented) | NONE | N | N | N | N | Y | typed | FEA-02 | fea.ts:148; main.rs:1440 |
| FEA-06 | topopt.run | topology optimisation | TESTED | FeaPanel | topopt_run | reg+inv | fea.ts:187/194 | fea (topopt) | 8 topopt (converges, volume-fraction rejects) | NONE | N | N | N | N | Y | typed | FEA-02 | fea.ts:194; main.rs:1525; FeaPanel:143 |
| FEA-07 | fea.safety_factor | safety-factor evaluation | TESTED | FeaPanel | via fea_run_analysis | reg+inv | fea.ts:119 | fea (safety factor) | fea 37 (safety factor) | NONE | N | N | N | N | Y | typed | FEA-01 | kernel fea safety-factor test |
| FEA-08 | fea.singularity | detect singular regions | TESTED | FeaPanel | via fea_run_analysis | reg+inv | fea.ts:119 | fea (singularity) | fea 37 (singularity) | NONE | N | N | N | N | Y | typed | FEA-01 | kernel fea singularity test |
| FEA-09 | fea.solver.cg | sparse CG linear solver | TESTED | — (kernel only) | NONE | n/a | — | fea::solver | fea 37 (CG ×4, cantilever deflection, cg_breakdown documented) | NONE | N | N | N | N | Y | typed | FEA-01 | kernel fea solver tests |
| FEA-10 | fea.solver.csr | CSR sparse matrix assembly | TESTED | — (kernel only) | NONE | n/a | — | fea::solver (CSR) | fea 37 (CSR) | NONE | N | N | N | N | Y | typed | FEA-01 | kernel fea CSR test |
| FEA-11 | fea.materials | standard material set for analysis | TESTED | — (data + test) | NONE | n/a | — | fea (standard materials) | fea 37 (standard materials) | NONE | N | N | N | N | Y | typed | J-01 | kernel fea standard-materials test |
| FEA-12 | fea.mesh_quality | mesh quality metrics | TESTED | — (kernel only) | NONE | n/a | fea::mesher | fea (mesh_quality, estimate_divisions) | fea 37 (mesh_quality, estimate_divisions) | NONE | N | N | N | N | Y | typed | FEA-02 | kernel fea mesher tests |
| FEA-13 | fea.buckling | buckling analysis | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | FEA-01 | grep buckling: 0 |
| FEA-14 | fea.contact_nonlinear | contact / nonlinear analysis | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | FEA-01 | grep contact / nonlinear: 0 |
| FEA-15 | fea.harmonic | harmonic / response-spectrum dynamics | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | FEA-01 | grep harmonic / response spectrum: 0 |
| FEA-16 | fea.result_report | FEA result report / contour export | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | FEA-01 | grep report template / contour plot: 0 |

## Family STR — Structural steel (specialist)

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| STR-01 | steel.section_library | steel beam/column section library | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | — | grep beam schedule: 0; no structural module (kernel 25 pub mods) |
| STR-02 | steel.member_place | place steel beam/column member | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | STR-01 | grep structural: doc prose only (no member ops) |
| STR-03 | steel.member_trim | trim / mitre members | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | STR-02 | no structural module (kernel 25 pub mods) |
| STR-04 | steel.gusset | gusset plate | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | STR-02 | grep gusset: 0 |
| STR-05 | steel.stiffener | stiffener plate | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | STR-02 | grep stiffener: 0 |
| STR-06 | steel.baseplate | column base plate | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | STR-02 | grep base plate / baseplate: 0 |
| STR-07 | steel.bracing | bracing members | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | STR-02 | grep bracing: 0 |
| STR-08 | steel.bolt_pattern | structural bolt patterns | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | STR-02 | grep bolt: 0 in kernel (learningModules prose only) |
| STR-09 | steel.load_combination | load combination definitions | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | STR-02 | grep load combination: 0 |
| STR-10 | steel.aisc_check | AISC member capacity checks | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | STR-02 | grep AISC: 0 |
| STR-11 | steel.eurocode_check | Eurocode EN 1993 checks | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | STR-02 | grep Eurocode / EN 1993: 0 |
| STR-12 | steel.weld_symbols | structural weld symbol schedule | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | STR-02 | grep weld symbol: 0 (G-16 dep target) |
| STR-13 | steel.deflection_check | span deflection check | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | STR-09 | grep deflection check: 0 |
| STR-14 | steel.camber | camber specification | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | STR-01 | grep camber: 0 |
| STR-15 | steel.splice | member splice detail | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | STR-02 | grep splice: 0 |
| STR-16 | steel.haunch | haunch connection detail | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | STR-02 | grep haunch: 0 |
| STR-17 | steel.portal_frame | portal frame assembly | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | STR-02 | grep portal frame: 0 |
| STR-18 | steel.purlin_erection | purlins + erection sequencing | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | STR-17 | grep purlin / erection: 0 |

## Family PIP — Piping (specialist)

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| PIP-01 | pipe.spec | pipe spec (size / schedule / material) | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | — | grep pipe spec: 0; no piping module (kernel 25 pub mods) |
| PIP-02 | pipe.route | route pipe runs in 3D | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PIP-01 | grep pipe routing / pipe_run: 0 |
| PIP-03 | pipe.elbow | elbow fitting | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PIP-02 | grep elbow: 0 |
| PIP-04 | pipe.tee | tee fitting | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PIP-02 | grep tee fitting: 0 |
| PIP-05 | pipe.flange | flange fitting | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PIP-02 | grep flange: 0 |
| PIP-06 | pipe.valve | valve placement | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PIP-02 | grep valve: 0 |
| PIP-07 | pipe.hanger | pipe supports / hangers | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PIP-02 | grep hanger: 0 |
| PIP-08 | pipe.schedule | pipe schedule table | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PIP-01 | grep pipe schedule: 0 |
| PIP-09 | pipe.isometric | piping isometric drawings | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PIP-02 | isometric = camera-view enum only (engdoc.ts:113; localRecovery.ts:17) |
| PIP-10 | pipe.line_number | line numbering / tagging | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PIP-02 | grep piping: 0 (no piping module) |
| PIP-11 | pipe.stress | pipe stress analysis | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PIP-02 | grep piping: 0; fea has no pipe-specific scope (fea = mesher/mod/solver only) |
| PIP-12 | pipe.insulation | insulation specification | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PIP-01 | grep piping: 0 (no piping module) |

## Family ELE — Electrical (specialist)

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ELE-01 | elec.circuit | electrical circuit model | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | — | grep circuit = StepViewer.test comment only; electrical routing absence re-check |
| ELE-02 | elec.panel_schedule | panel schedule | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | ELE-01 | grep panel schedule: 0 |
| ELE-03 | elec.cable_tray | cable tray routing | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | ELE-01 | grep cable tray: 0 ('tray' = intersectRay substring only) |
| ELE-04 | elec.conduit | conduit routing | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | ELE-01 | grep conduit: 0 |
| ELE-05 | elec.wire_sizing | wire size / ampacity | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | ELE-01 | grep wire sizing: 0 |
| ELE-06 | elec.luminaire | luminaire / lighting layout | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | ELE-01 | grep luminaire: 0; 'lighting' = theme.ts comment only |
| ELE-07 | elec.schematic | single-line schematic | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | ELE-01 | grep schematic: 0 |
| ELE-08 | elec.terminal_block | terminal blocks | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | ELE-01 | grep terminal block: 0 |
| ELE-09 | elec.wire_number | wire numbering | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | ELE-01 | grep wire number: 0 |
| ELE-10 | elec.sensor_tag | sensor tags / IO list | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | ELE-01 | grep sensor tag: 0; 'cable' hits = applicable/NotApplicable substrings only |

## Family PC — Point clouds (specialist)

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| PC-01 | pointcloud.core | point cloud data structure | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | — | grep pointcloud / point_cloud (crates): 0; no point-cloud module (kernel 25 pub mods) |
| PC-02 | pointcloud.display | render points in viewport | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PC-01 | grep point cloud: 0; no point-cloud UI (frontend greps: 0) |
| PC-03 | pointcloud.decimate | decimation / LOD | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PC-01 | grep decimate: 0 |
| PC-04 | pointcloud.register | scan registration / alignment | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PC-01 | grep point cloud: 0 (no registration code) |
| PC-05 | pointcloud.segment | region segmentation | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PC-01 | grep segmentation: 0 |
| PC-06 | pointcloud.mesh | scan-to-mesh conversion | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PC-01 | grep scan to mesh: 0 |
| PC-07 | pointcloud.compare | point-cloud deviation compare | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PC-01, I-01 | grep point cloud: 0 (I-family measures B-rep only) |
| PC-08 | pointcloud.export | export E57 / LAS / LAZ | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | PC-01 | grep e57 / las / laz: 0 (also H-18) |

## Family DT — Digital twin (specialist)

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| DT-01 | twin.state | digital twin state model | TESTED | — (kernel only) | NONE | n/a | — | digital_twin (TwinState) | 12 digital_twin (twin_state serialize) | NONE | N | N | N | N | Y | typed | — | kernel digital_twin tests (baseline green); no frontend/IPC (greps: 0) |
| DT-02 | twin.timeseries | in-memory time-series store | TESTED | — (kernel only) | NONE | n/a | — | digital_twin (TimeSeriesStore) | 12 digital_twin (push / ring / stats) | NONE | N | N | N | N | Y | typed | DT-01 | kernel digital_twin tests; no frontend/IPC (greps: 0) |
| DT-03 | twin.ingest | map raw telemetry into twin state | TESTED | — (kernel only) | NONE | n/a | — | digital_twin (ingest + mapping) | 12 digital_twin (ingest + mapping) | NONE | N | N | N | N | Y | typed | DT-01 | kernel digital_twin tests; no frontend/IPC (greps: 0) |
| DT-04 | twin.alerts | threshold alert evaluation | TESTED | — (kernel only) | NONE | n/a | — | digital_twin (Alerts) | 12 digital_twin (alerts) | NONE | N | N | N | N | Y | typed | DT-03 | kernel digital_twin alerts tests |
| DT-05 | twin.smoothing | signal smoothing | TESTED | — (kernel only) | NONE | n/a | — | digital_twin (smoothing) | 12 digital_twin (smoothing) | NONE | N | N | N | N | Y | typed | DT-03 | kernel digital_twin smoothing test |
| DT-06 | twin.mqtt | MQTT wire codec | TESTED | — (kernel only) | NONE | n/a | — | digital_twin (MQTT codec) | 12 digital_twin (mqtt ×4 wire codecs) | NONE | N | N | N | N | Y | typed | DT-01 | wire codec only — no network loop (see DT-08) |
| DT-07 | twin.opcua | OPC-UA wire codec | TESTED | — (kernel only) | NONE | n/a | — | digital_twin (OPC-UA codec) | 12 digital_twin (opcua hello) | NONE | N | N | N | N | Y | typed | DT-01 | wire codec only — no network loop (see DT-08) |
| DT-08 | twin.network | live MQTT / OPC-UA network loop | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | DT-06, DT-07 | wire codecs only, no network loop; frontend digital_twin/mqtt/opcua greps: 0 |
| DT-09 | twin.ui | twin dashboard / UI surface | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | DT-01 | frontend greps digital_twin: 0 (no UI/IPC registered) |
| DT-10 | historian | historical trend persistence | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | DT-02 | grep historian: 0 |

## Family FAB — Fabrication & nesting (specialist)

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| FAB-01 | fab.nesting | 2D nesting of parts on sheet | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | FAB-04 | grep nesting: 0 |
| FAB-02 | fab.common_line | common-line cut paths | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | FAB-01 | grep common.line: 0 |
| FAB-03 | fab.remnant | remnant / stock tracking | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | FAB-01 | grep remnant: 0 |
| FAB-04 | fab.flat_pattern | sheet-metal flat pattern | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | FAB-07 | grep flat pattern: 0 |
| FAB-05 | fab.k_factor | k-factor bend allowance value | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | FAB-07 | grep k.factor: 0 |
| FAB-06 | fab.tab_holding | tab holding in nested sheets | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | FAB-01 | grep tab height: 0 |
| FAB-07 | fab.sheet_metal | sheet-metal feature support | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | — | grep sheet metal: 0; no sheet-metal module (kernel 25 pub mods) |
| FAB-08 | fab.mtr | material test report generation | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | J-01 | grep MTR / mill cert / material test report: 0 |
| FAB-09 | fab.heat_trace | heat-number traceability | SCAFFOLD | — | via manufacturing_fabrication_plan | reg+inv | manufacturing.rs (plan notes) | manufacturing (cert notes) | 7 manufacturing (notes not itemised) | NONE | N | N | N | N | — | — | L-02 | fabrication-plan notes manufacturing.rs:205/604/727 only; grep heat number / MTR: 0 (no generator) |
| FAB-10 | fab.plasma_cut | plasma / laser cut path with kerf | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | CAM-02 | machine profiles exist (machining.ts) but no plasma/laser strategy in cam; kerf only in engdoc cut list (engdoc/mod.rs:194) |
| FAB-11 | fab.bend_table | sheet-metal bend table (k-factor/allowance) | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | FAB-05 | grep bend: 0 (G-17 dep target); k.factor / sheet metal greps: 0 |
| FAB-12 | fab.weld_map | weld map on fabrication drawings | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | L-04 | grep weld map: 0 (skeleton/microjoint/pierce scan: 0) |

## Family COST — Costing & estimating (specialist)

| ID | Command | Purpose | Status | UI | IPC | Reg | Impl | Kernel | Tests | RT | Persist | Regen | Undo | AI | Valid | Fail | Dep | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| COST-01 | cost.breakdown | material / machining / labour / overhead breakdown | WIRED | ManufacturingScreen (via estimate) | via manufacturing_estimate_cost | reg+inv | manufacturing.rs:80 (fields :29–32) | manufacturing (estimate) | 7 manufacturing (breakdown not itemised) | NONE | N | N | N | N | Y | typed | L-01 | manufacturing.rs:29–32/95–137; ManufacturingScreen.tsx:61 |
| COST-02 | cost.currency | currency on estimates | IMPLEMENTED | — (single currency) | via manufacturing_estimate_cost | reg+inv | manufacturing.rs:34/148 (fixed "USD") | manufacturing (currency const) | 7 manufacturing (assert USD) | NONE | N | N | N | N | Y | typed | L-01 | manufacturing.rs:34/148 (USD only); grep exchange rate: 0 |
| COST-03 | cost.quantity | quantity-based cost scaling | TESTED | ManufacturingScreen (via estimate) | via manufacturing_estimate_cost | reg+inv | manufacturing.rs (quantity) | manufacturing (estimate) | 7 manufacturing (cost_estimate_scales_with_quantity) | NONE | N | N | N | N | Y | typed | L-01 | manufacturing.rs:792 |
| COST-04 | cost.labor_rate | labour rate parameter | TESTED | ManufacturingScreen (via estimate) | via manufacturing_estimate_cost | reg+inv | manufacturing.rs:53/54 | manufacturing (CostParams) | 7 manufacturing (labour_rate in cost test) | NONE | N | N | N | N | Y | typed | L-01 | manufacturing.rs:53/54; test :787 |
| COST-05 | cost.overhead | overhead multiplier | TESTED | ManufacturingScreen (via estimate) | via manufacturing_estimate_cost | reg+inv | manufacturing.rs:57/96 | manufacturing (estimate) | 7 manufacturing (cost_estimate_basic) | NONE | N | N | N | N | Y | typed | L-01 | manufacturing.rs:57/96; test :771 |
| COST-06 | cost.margin | margin / profit on estimates | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | COST-01 | grep margin / profit: 0 |
| COST-07 | cost.tax | tax / VAT on estimates | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | COST-01 | grep tax / VAT: 0 |
| COST-08 | cost.erp | MRP / accounting export | ABSENT | — | — | — | — | — | — | — | — | — | — | — | — | — | COST-01 | grep MRP / quickbooks / xero: 0; 'ERP' hit = collaboration.rs fingerprint only |
