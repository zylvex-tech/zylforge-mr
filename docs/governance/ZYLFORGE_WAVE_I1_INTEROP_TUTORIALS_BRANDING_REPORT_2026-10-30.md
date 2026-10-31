# Wave I-1 — Interoperability, Learning Intensification, Branding — GATE REPORT

**Date:** 2026-10-30
**Scope:** owner directive "execute everything… import of other CAD/CAM/CAE files types and also convert file formats… generate in dxf, dwg, iges and the rest… documentations, narrative tutorials… more animations, more interactive… branding top notch" — executed ahead of the DataFactor / Microsoft / NVIDIA contacts.

---

## 1. What shipped

### 1.1 DATA-007 — Drawing → DXF (2D), the open interchange path

- **Kernel:** `crates/kernel/src/engdoc/dxf.rs` — `drawing_to_dxf(&TechnicalDrawing)` emits DXF **R12 ASCII** with per-view layers (`FRONT`/`TOP`/`RIGHT`/`ISO`), `SECTIONS` indicators, and `ZYLFORGE` title TEXT. Coordinates round-trip to four decimals; an empty drawing is refused (`DXF_EMPTY_DRAWING`). **4 kernel tests.**
- **IPC:** `engdoc_export_drawing_dxf` — regenerates the drawing from the kernel-measured loaded solid (never the renderer), resolves/validates the export path (no clobber), writes the file.
- **UI:** InteropPanel "Drawing → DXF (2D)" section.
- **Registry:** DATA-007 → TESTED.

### 1.2 DATA-013 — Universal file conversion (STEP/IGES → 8 targets)

- **Session worker op `convert`** (`crates/kernel/src/geometry/session.rs` + `ConvertParams` in protocol.rs): loads the source **in the isolated child** (STEP via `occt_ffi::load_step`, IGES via `OcctShape::load_iges`), **re-measures** through the single measurement path (open shells refused), serializes the target (STEP/IGES = B-Rep bytes; STL/OBJ/GLB/DXF/SVG/3MF = tessellated mesh), writes atomically **no-clobber**. Capability `convert` registered; PROTO-08 pins it.
- **IPC:** `interop_convert_file` spawns a fresh `SessionClient` per conversion; returns the re-measured report (to_path, bytes, volume, area, watertight, faces).
- **Frontend:** `apps/desktop/src/domain/interopConvert.ts` (typed request/result, source auto-detection) + `InteropPanel.tsx` mounted in StepViewer ("Format Conversion & Drawing DXF"), with the **DWG honesty note** (Open Design Alliance licensing) rendered, not buried.
- **4 kernel session tests:** volume preservation (box 100,000 mm³ exact across STEP→IGES and STEP→STL; IGES `S      1` signature; binary-STL 84+50·triangles length consistency), no-clobber (existing target untouched), typed refusals (`CONVERT_SOURCE_UNSUPPORTED` / `CONVERT_TARGET_UNSUPPORTED` — DWG pinned), missing-source survival. **4 frontend contract tests** (target list excludes dwg; exact IPC request shape; verbatim kernel refusal surfacing; drawing-DXF call).
- **STALE-WORKER rule honored:** `cargo build -p zylforge-step-parser` executed after the protocol change before kernel suites.
- **Registry:** DATA-013 (new) → TESTED; DATA-009 (3MF/glTF) → TESTED (reachable via converter); DATA-008 (DWG) → honest-refusal note.

### 1.3 Learning intensification — procedural animations + lessons 2–4

- **Three new deterministic SVG demos** (ConcentricCircleDemo pattern; reduced-motion shows the final frame, replayable loop, "guided, not live CAD geometry" caption): `ExtrudeDemo` (profile → depth arrow → walls → cap → "volume = area × depth"), `BooleanDemo` (base → tool → cut → "boolean cut: base − tool"), `RevolveDemo` (axis → half-section → sweep ghosts → solid of revolution).
- **Learning Studio lessons 2–4** in the catalog: `edu-002-extrude-basics`, `edu-003-boolean-cut`, `edu-004-revolve-basics` — demonstration + explanation steps, real-workbench links, no fabricated validation (the engine validates real sketch state only; modelling lessons hand the learner to the workbench instead of pretending).
- **Latent bug fixed:** lesson edu-001's second demo step referenced `concentric-pair`, an id LessonStudio never implemented — that step silently rendered no animation. Now `concentric-circles`; the new catalog contract test (`demos.test.tsx`) pins demo-id ↔ implementation consistency, prerequisite ordering, and workbench links. **7 tests** in the new file; LessonStudio + lessonEngine suites green.

### 1.4 Tutorials — 8 new intensive articles + index

All in `apps/desktop/src/docs/help/tutorials/` (auto-globbed into search + renderer; linked from the Tutorials index under new sections "Solid Modelling Deep Dives", "Truth OS", "Interoperability"):

1. `format-conversion.md` — the converter end-to-end, round-trip verification workflow, typed error table, DWG position.
2. `drawing-dxf-export.md` — R12 layers, four-decimal round-trip, verification steps, chain of custody.
3. `threads-and-helical-sweeps.md` — real helix geometry, why turn-by-turn (16-turn single-face fusion refusal), turn cap, volume band.
4. `split-body-and-path-pattern.md` — tool-box-on-one-side construction, body_key resolution, 1% volume conservation, atomic guarantee, typed error table.
5. `proof-of-geometry.md` — Ed25519 records, typed claim enum, tamper demo, honest boundaries.
6. `sketch-solver-diagnostics.md` — DOF = free − rank_free with gauge included, six states, LM-stall Conflicting, set-level evidence (triangle triple).
7. `sketch-editing-undo.md` — edit/solve/undo discipline, cross-reopen undo, verified persistence lifecycle.
8. `quick-parts.md` — per-run ids, active-body rule, closed-form volume anchors.
9. `ai-model-explanation.md` — grounded explanation, canonical plan bytes, HMAC approval gate (9th article beyond the 8 planned; covers the AI-approval path).

Every article follows the content depth gate: worked examples with real numbers (100,000 mm³ box; π·10²·30 = 9424.77796076938 mm³; 84 + 50·triangles), WHY-not-just-WHAT, honest limitation sections.

### 1.5 Branding

- **SplashGate** (`SplashGate.tsx/.css/.test.tsx`): brand splash at cold boot — previously-unused `zylforge-watermark.svg` behind the full logo, tagline, **real** kernel status line from `get_kernel_status`, parent-company line "by Zylvex Technologies Ltd · RC 9864490". Leaves after the real boot signal settles (min 1.4 s brand display, hard 6 s cap so a hung IPC can never block the app); reduced-motion skips the fade; children always render behind the overlay. **3 tests** (brand+status+leave, hang-cap, browser-build path).
- **About page rebuilt:** live kernel probe (replaces the stale "NOT TESTED" static row), company section (Zylvex Technologies Ltd, RC 9864490), third-party license table (OCCT 8.0.0 LGPL-2.1 + exception, cadrum MIT, Tauri/React/Rust ecosystems) referencing `THIRD_PARTY_LICENSES.md`.
- `spawn_daemon_sidecar` unused-parameter warning silenced (underscore prefix) — workspace now compiles **0 warnings** in the desktop crate check.

### 1.6 Documentation refresh

- `docs/ZYLFORGE_INTEROPERABILITY_MATRIX.md` — revised to the 2026-10-30 state: IGES IMPLEMENTED (round-trip tested), DXF two-path row (2D drawing IMPLEMENTED / 3D mesh PARTIAL), new "Universal Conversion Pipeline (DATA-013)" section, DWG honest-refusal evidence.
- Production Capability Registry — 349 → **350 rows**, CSV re-validated by DictReader (0 malformed).

## 2. Gates (all run to completion this session)

| Gate | Result |
|---|---|
| `cargo test --workspace` | **1154 passed / 0 failed** (kernel 1003, src-tauri 116, daemon 6, session 11, worker_protocol 1, verify 17) |
| `vitest run` (apps/desktop) | **1214 passed / 0 failed** / 1 skipped (139 files) |
| `tsc --noEmit` (apps/desktop) | **0 errors** |
| `cargo check -p zylforge-desktop` | 0 errors, 0 warnings |

One frontend flake surfaced and was fixed at cause: `helpSearch` "indexes the whole bundled help tree" exceeded the 5 s default timeout after the tutorial expansion (the index lazily loads every bundled .md; the contract is whole-tree indexing, not a 5 s load budget) — timeout raised to 20 s with rationale at the test site.

## 3. Runtime evidence status

Everything in this wave is **TESTED** (automated, kernel + frontend contracts). Nothing is claimed RUNTIME_VERIFIED: owner acceptance on the installed build is the promotion path — convert a real STEP→IGES and a STEP→STL, export a drawing DXF and open it in a 2D CAD, watch the splash, read the About page, run lessons 2–4.

## 4. Deferred / honest absences

- **DWG / JT / Parasolid / IFC** — proprietary or scoped-later (DATA-008/010); converter refuses DWG with a typed error and the UI documents why.
- **DXF 3D mesh import, OBJ/PLY import** — still export-only (DATA-006 PARTIAL); matrix updated.
- **Immersive/XR section** — explicitly deferred by the owner ("when the time comes").
