# INTERACTIVE ENGINEERING MVP — IMPLEMENTATION-READINESS AUDIT

**Date:** 2026-08-17 (session)
**Repository:** `C:\Projects\zylforge-mr`
**Scope:** Forensic readiness audit for the Interactive Engineering MVP (Phase A: interactive geometry; plus measurements, validation, local projects, reports, real AI).
**Mode:** INSPECTION ONLY. **No product source code was modified.** One new document added (`docs/audit/INTERACTIVE_MVP_READINESS_AUDIT.md`), following the repository's established audit-document convention.

---

## 0. METHOD & VERIFICATION HONESTY

| Evidence class | How obtained | Status |
|---|---|---|
| Kernel / parser / Tauri source | Read directly (`crates/kernel/src/*`, `crates/step-parser/src/main.rs`, `apps/desktop/src-tauri/src/main.rs`) | VERIFIED |
| Frontend source | Read directly (`App.tsx`, `StepViewer.tsx`, `EngineeringCommandCenter.tsx`, `DomainScreens.tsx`, contexts, `index.html`, `main.ts`) | VERIFIED |
| cadrum 0.8.16 API surface | Read the **installed crate source** at `%USERPROFILE%\.cargo\registry\src\index.crates.io-1949cf8c6b5b557f\cadrum-0.8.16\` (lib.rs, common/mesh.rs, occt/face.rs, occt/edge.rs, traits.rs) | VERIFIED |
| Build evidence | `target/debug/zylforge-step-parser.exe` present; `.cargo/config.toml` sets `OCCT_ROOT=vendor/occt-8.0.0` (vendored OCCT headers present, 7k+ files) | VERIFIED (artifact existence) |
| Test/build results | **NOT re-run in this session** — the session shell (`pwsh`) is blocked by a sandbox ACL failure (`SetNamedSecurityInfoW`, Win32 5) on the workspace root, so no command execution was possible. Test/build claims below are quoted from the repository's own latest verification docs. | CITED, NOT RE-RUN |
| Browser/Tauri interaction | Not exercised this session. | NOT CLAIMED |

**Last documented green state (from repo docs, HEAD `9fdd060`, tag `phase-1-complete`):**
- `cargo test --workspace` → **20/20** (`SHELL_INTEGRATION_STATUS.md`, `CURRENT_FORENSIC_AUDIT.md`)
- `npx tsc --noEmit` → **0 errors**; `npm run build` → **passes** (86–91 modules) (`SHELL_INTEGRATION_STATUS.md`, `TOOLCHAIN_STATUS.md`)
- `npm test` (Vitest) → **13 tests passed** (`TOOLCHAIN_STATUS.md`)

**Standing rule honored:** nothing below is labelled LIVE unless it is connected end-to-end in the current source; everything that is scaffold/planned/mock keeps an honest label.

---

## 1. STALE-AUDIT RECONCILIATION (verify source, document discrepancies)

The user correctly flagged that some prior audits are stale. Verified against current source:

| Prior claim | Where it lives | Current-source truth (VERIFIED) |
|---|---|---|
| `IntentDiscovery` wiring is defective (writes localStorage, never updates contexts, broken glyph) | `docs/audit/AUTHORITATIVE_CONTINUATION_AUDIT.md` | **STALE.** `App.tsx` routes `/welcome` → `AdaptiveFirstInteraction`. That component (read in full) writes through the real contexts: `setIntent` (IntentContext), `setExperienceLevel` (ExperienceContext), `setCurrentRole` (RoleContext), `setWorkspaceRequirement` (WorkspaceContext), `setInstitutionalContext`, theme as independent preference. Header comment documents the `USER != ROLE != CAPABILITY != EXPERIENCE != …` / `THEME != …` invariants. `IntentDiscovery.tsx` still exists but is **imported nowhere** (grep: 0 matches) → dead code, not the active flow. |
| Vanilla `main.ts` is the active UI; index.html has 9 KB inline UI; TS build FAILED (3 errors) | `CURRENT_FORENSIC_AUDIT.md` (self-declared superseded), `ZYLFORGE_MR_FORENSIC_AUDIT.md`, `PHASE_1_VERIFICATION.md` | **STALE.** `index.html` (13 lines) mounts `#root` → `/src/main.tsx`. React shell is the active app (48+ routes). Build passes (see §0). `src/main.ts` (423 lines) remains as a **duplicate, dead** workbench — drift risk, not retired. |
| `/welcome` → `IntentDiscovery` | `docs/audit/SHELL_INTEGRATION_STATUS.md` | **STALE.** Current route: `/welcome` → `AdaptiveFirstInteraction`. |
| Backlog: "P1 tasks: all planned", "Next: P1-001 Application Shell" | `docs/roadmap/EXECUTION_BACKLOG.md` (2026-08-16) | **STALE.** The shell, navigation, palette, status bar, notifications, domain screens, education/institution route registry are all implemented in the working tree. Backlog was not updated after the React migration. |

No other audit conflicts with current source were found within the audited scope.

---

## 2. AUDIT AREA-BY-AREA

### 2.1 Viewport rendering
**There is no 3D viewport anywhere in the product.** `StepViewer.tsx` (the engineering workbench) renders metrics, badges, a JSON view, tabs, and a log list — no canvas, no WebGL, no 3D library. `EngineeringCommandCenter.tsx` reuses `StepViewer` as its center "viewport". `apps/desktop/package.json` has **no three.js or any 3D/geometry rendering dependency**. The only rendered geometry in the whole stack is cadrum's own offline `Scene2D`/SVG/PNG pipeline (used by no ZylForge code path).

### 2.2 Geometry representation
Real, kernel-derived plain data (`crates/kernel/src/geometry/mod.rs`):
- `ShapeHandle`: `volume_mm3`, `area_mm2`, `center_mm`, `bounding_box_mm[6]`, `is_valid`, `is_watertight`, `face_count`, `edge_count`, `faces: Vec<FaceData{id, edge_ids}>`, `edges: Vec<EdgeData{id, start_mm, end_mm, is_closed, length_mm}>`, `source_file`.
- Crosses the process boundary as JSON (`isolated_parser::ShapeData` / `ParseResult`), so the parent never holds OCCT handles. Provenance: every value measured by OCCT in the child.

### 2.3 Tessellation
- **cadrum exposes full tessellation** (`Solid::mesh(&[&Solid], Tessellation) -> Result<Mesh>`), verified in installed source. `Mesh` carries:
  - `vertices: Vec<DVec3>`, `normals: Vec<DVec3>` (per-vertex surface normals, not averaged),
  - `indices: Vec<usize>` (triples),
  - **`face_ids: Vec<u64>` — one per triangle** (this is the picking hook),
  - `edges: Vec<DVec3>` — NaN-separated topological edge polylines (**no edge ids**),
  - `write_gltf_binary` (GLB: POSITION/NORMAL triangles + LINES edge primitive), `write_stl`, `scene()→Scene2D` + SVG/PNG writers.
- **ZylForge does not use any of this yet.** No mesh/tessellation is computed in the kernel, sent over IPC, or rendered. `Tessellation` defaults (0.004 relative linear deflection, 0.5 rad angular, relative) are scale-independent and sane.

### 2.4 Coordinate systems
- Canonical units are **mm / mm² / mm³** everywhere (`GEOMETRY_DOMAIN_MODEL.md` §2 — OCCT STEP reader normalizes internally; empirically established). `center_mm`, `bbox_mm`, endpoints are all mm. Mesh from `Solid::mesh` is in the same model space (mm). No transforms are applied by the kernel; the frontend receives raw model coordinates. This is clean for a viewport (feed model-space vertices directly; camera handles the rest).

### 2.5 Face/edge IDs
- **Stable OCCT topology identity**: `face.id()`, `edge.id()` (u64, `face_tshape_id` / `edge_tshape_id` FFI). Already shipped to the frontend in `load_step_file`'s payload. No fake IDs, no re-indexing — the exact IDs an inspector must display are already there.

### 2.6 Selection possibilities
- **None exist.** No viewport → no picking → no selection state. Nothing to reuse; everything (raycast, highlight, selection model) is net-new.
- Enablers that DO exist: per-triangle `face_ids` in cadrum's mesh (face picking = ray-vs-triangle → `face_ids[tri]`), per-face `edge_ids` incidence (edge picking = proximity to per-edge polylines → edge id), and per-edge polylines via `Edge::approximation_segments` (already used for length).

### 2.7 cadrum APIs available (verified in installed 0.8.16 source)
| Need | Available today | Gap |
|---|---|---|
| Face pick | `Solid::mesh` → `Mesh.face_ids` per triangle | none (needs exposure) |
| Edge pick | `Edge::approximation_segments`; `Mesh.edges` polylines (no ids — regenerate per edge in kernel) | none (needs exposure) |
| Point→face projection | `Face::project(p) -> (closest_point, normal)` (BRepExtrema_ExtPF) | none |
| Point→edge projection | `Edge::project(p) -> (closest_point, tangent)` | none |
| Edge length / endpoints / closure / tangents | `approximation_segments`, `start_point/end_point`, `is_closed`, `start_tangent/end_tangent` | none |
| Solid volume/area/center/inertia/bbox/contains | `Solid::volume/area/center/inertia/bounding_box/contains` | none |
| Face area | **NOT exposed** (`Face` has only `id`, `project`, `iter_edge`) | derive from mesh (Σ triangle area per face_id) — deterministic |
| Face surface type (Plane/Cylinder/…) | **NOT exposed** | new OCCT FFI (BRepAdaptor_Surface) — vendor cadrum or defer |
| Edge curve type / radius / diameter | **NOT exposed** | new OCCT FFI (BRepAdaptor_Curve, GeomAbs_CurveType) — vendor cadrum or defer |
| Distance between entities | **NOT exposed** (only point projection) | vector math on coordinates/tangents for v1; `BRepExtrema_DistShapeShape` FFI for true min-distance |
| Angle | **NOT exposed** | vector math on exposed tangents/normals (reliable for line edges/planar faces); full curve-angle needs FFI |
| Edge→adjacent faces | derivable: invert `face.edge_ids` incidence (pure Rust) | none |

**Constraint (mandatory, `GEOMETRY_DOMAIN_MODEL.md` §1/§8):** cadrum must never appear outside the adapter (`crates/kernel/src/geometry/occt_ffi.rs` + the child parser). All new mesh/measurement output must be computed in the child process (crash containment: malformed STEP can 0xC0000005; meshing must not run in the Tauri parent) and cross the boundary as plain data.

### 2.8 Tauri IPC
- Commands (`apps/desktop/src-tauri/src/main.rs`): `get_kernel_status`, `load_step_file` (returns full ShapeHandle JSON incl. faces/edges), `nl_to_intent` (mock).
- `capabilities/default.json`: only `core:default` — no fs/shell permissions (frontend cannot touch disk today; plugin-shell is a dependency but not wired into capabilities).
- **No mesh command, no project commands, no export command.** These are additive; the existing command style (state → kernel call → JSON string) is the right pattern to extend.

### 2.9 Current inspector
- **No entity inspector exists.** `EngineeringCommandCenter` has `InspectorRegion` blocks that render titles + status chips ("COMING ONLINE" / "PLANNED") — honest, but not an inspector of geometry. `StepViewer` shows aggregate metrics and raw JSON. Per-face/per-edge inspection UI is net-new, and the data for it is already in the IPC payload.

### 2.10 Measurement APIs
- Already real: solid volume, surface area, bbox, center, watertightness, edge length (0.01 mm chord), edge endpoints/closure, face→edge incidence.
- Missing (in priority order per the brief): face area (mesh-derivable, no FFI), distance (v1 vector math on picked coordinates + `Face::project`/`Edge::project`; true min-distance needs FFI), angle (v1 vector math on tangents/normals), radius/diameter + curve type (needs FFI → defer or vendor).

### 2.11 Validation APIs
- The M3 minimum set is **already computed at load time** by the kernel: valid solid, watertightness, face count, edge count, bbox, volume, area; malformed input is rejected by the isolated parser with structured errors (5 s / 10 s timeouts, crash containment). What does not exist is a **user-invokable validation workflow** (button → checks → per-check provenance → result). That is a presentation + provenance layer over data that is already real. No fabricated "passed" — every check already has a kernel signal.

### 2.12 Local filesystem / project persistence
- **Nothing exists.** No project model, no save/open, no recent list. Tauri backend can add `std::fs`-based commands without any new plugin (frontend fs access would need `@tauri-apps/plugin-fs` + permissions — not required if all IO stays in Rust commands, which is the better fit for the kernel-authority rule). Suggested layout (from the brief): `.zylforge/{project.json, models/, analysis/, reports/}`.

### 2.13 Report generation
- Seed exists: `StepViewer` "Copy report" writes a deterministic plain-text report (geometry stats, topology, source file, timestamp) to the clipboard. No file export, no Markdown, no measurement/validation sections. Deterministic Markdown/text export from kernel data is straightforward once projects exist (or as a standalone `export_report` command).

---

## 3. DELIVERABLE 1 — GENUINELY REUSABLE NOW

1. **The entire geometry path**: `load_step` → isolated child → OCCT → real `ShapeHandle` (volume, area, center, bbox, watertight, per-face/per-edge topology with stable ids, edge lengths). This is the data backbone for picking, inspection, measurement, and validation.
2. **Tauri IPC pattern** (`load_step_file` returns structured JSON) — extend, don't replace.
3. **`StepViewer`** as the workbench surface (drop zone, kernel status, metrics, JSON, logs, copy-report).
4. **`EngineeringCommandCenter`** shell + honest status chips; **`DomainScreen`** capability tables with live/coming-online/planned/future statuses.
5. **Adaptive First Interaction + IntentContext/ExperienceContext/RoleContext/WorkspaceContext** (active, context-wired — per §1) and the **six-theme `--zf-*` token system**.
6. **cadrum's mesh API with per-triangle `face_ids`** — exists in the pinned dependency, untouched; it is the picking primitive.
7. **Isolated-parser infrastructure** — the correct place to add mesh output without violating the crash-containment boundary.
8. **EIM data model, Automerge `SyncEngine`** (kernel-level; not yet exposed to UI).

## 4. DELIVERABLE 2 — IMPLEMENTABLE WITHOUT ARCHITECTURAL CHANGE

1. **Mesh IPC** (Phase A prerequisite): in the child parser, call `Solid::mesh` + per-edge `approximation_segments`, emit triangles+`face_ids`+per-edge polylines (keyed by edge id) in the JSON protocol; new or extended Tauri command. Additive to the existing plain-data pipeline — no architecture change.
2. **3D viewport component** (new React component; three.js new dependency, or dependency-free raw WebGL/canvas): render triangles (grouped per face for later highlight) + edge polylines; orbit/pan/zoom.
3. **Face picking**: ray vs triangles → `face_ids[tri]` → highlight + inspector. Deterministic, no backend round-trip needed after load.
4. **Edge picking**: screen-space proximity to per-edge polylines (with ids) → edge id; depth-filtered by the face raycast.
5. **Entity inspector panel**: render existing `ShapeHandle` per-face/per-edge data; add face area (Σ triangle areas per face_id) and edge→adjacent faces (inverted incidence) — pure Rust/TS.
6. **Validation workflow**: button → run the checks against already-returned kernel data → per-check provenance display. No new kernel work for the M3 minimum.
7. **Distance/length/angle v1**: vector math on coordinates + exposed tangents/normals (`Edge::start_tangent/end_tangent`, `Face::project` normal, edge endpoints); face area from mesh.
8. **Local projects + report export**: new Tauri commands using `std::fs` (no plugin); `.zylforge` layout; deterministic Markdown/text report.
9. **Cleanup (rule 9 — no duplicate runtimes):** delete dead `apps/desktop/src/main.ts` and `apps/desktop/src/components/IntentDiscovery.tsx` (verified unreferenced).

## 5. DELIVERABLE 3 — REQUIRES NEW KERNEL/TAURI APIs

| Item | What | Where | Decision |
|---|---|---|---|
| Face surface type (Plane/Cylinder/…) | OCCT `BRepAdaptor_Surface::GetType` | **cadrum FFI — third-party crate** | Vendor/patch cadrum (or upstream PR), or defer. Needed for the demo's "Surface: Type: Plane". |
| Edge curve type + radius/diameter | OCCT `BRepAdaptor_Curve`, `GeomAbs_CurveType`, circle radius | cadrum FFI | Vendor or defer to M2. |
| True min-distance between entities | OCCT `BRepExtrema_DistShapeShape` | cadrum FFI | Vendor or implement v1 via point projection + vector math. |
| Mesh + per-entity polylines over IPC | Extend `ShapeData` / new command | ZylForge kernel + `main.rs` (our code) | Required for Phase A — do first. |
| Project save/open/recent + report export | New Tauri commands (`std::fs`) | our code | Phase D/E. |
| Real AI provider | Replace mock `AiRuntime` with provider abstraction | our code | Phase F only. |

**Key finding:** the two "vendor cadrum" items are the only genuine third-party-crate decisions. Everything else is our own code (kernel adapter, child parser, IPC, frontend).

## 6. DELIVERABLE 4 — CURRENTLY MOCKED / FAKE / NOT WIRED

| Surface | State | Evidence |
|---|---|---|
| AI runtime (`nl_to_intent`) | **Explicit mock** — fixed template, hardcoded confidence 0.85, `phase: 0a_mock`; UI tags it "template mock — Phase 2 not started" | `crates/kernel/src/ai/mod.rs`; `StepViewer.tsx` |
| MCP registration | Log-only mock | `ai/mod.rs::register_mcp_tools` |
| Authentication | **Simulated** — 500 ms fake delay, localStorage persistence; "Simulate authentication (replace with real auth logic)" | `contexts/AuthenticationContext.tsx` |
| Sync | In-memory Automerge only; no persistence/transport; not exposed to UI | `crates/kernel/src/sync/mod.rs` |
| All non-engineering screens | Scaffold / "coming online" / "planned" / "future" — no backends | `DomainScreens.tsx`, education/institution registries |
| Manufacturing tab | Placeholder ("Phase 3") | `StepViewer.tsx` |
| Dead duplicates | `src/main.ts` (423-line vanilla workbench), `IntentDiscovery.tsx` (unreferenced) | grep verified |

## 7. DELIVERABLE 5 — EXACT RECOMMENDED IMPLEMENTATION ORDER

Freeze all green items (education backend, institution backend, collaboration, XR, billing/licensing, SSO/RBAC, MCP marketplace, new screens). Sequence:

1. **Housekeeping** — delete `src/main.ts` + `IntentDiscovery.tsx`; update `SHELL_INTEGRATION_STATUS.md`/backlog notes where they contradict source (§1). (No behavior change; test suite must stay green.)
2. **M0 · Mesh pipeline (Phase A data layer)** — kernel: add mesh output to the child parser (triangles + per-triangle `face_ids` + per-edge polylines with `edge_id`); keep the `ParseResult` protocol; Tauri: new `get_shape_mesh` (or extend `load_step_file`). Kernel tests on the box fixture.
3. **M0 · 3D viewport** — new `GeometryViewport` React component (three.js or raw WebGL): render faces (grouped by face id) + edges; orbit/pan/zoom; styled with `--zf-*` tokens; honest "preview mode" fallback outside Tauri (pattern already exists in StepViewer).
4. **Phase A · Picking** — ray-vs-triangle face pick → `face_id`; edge pick via polyline proximity + depth filter → `edge_id`; highlight (recolor face group / thicken edge); **no fake selection state, no hardcoded ids**.
5. **Phase A · Inspector** — entity panel showing real OCCT data (face: id, boundary edges, area-from-mesh; edge: id, endpoints, length, closed, adjacent faces). Command Center reuses the viewport + inspector.
6. **Phase B · Measurements** — face area (mesh), edge length (exists), bbox/volume (exist), distance (picked points; `Face/Edge::project` for on-entity points), angle v1 (tangent/normal vectors). Label every value with provenance.
7. **Phase C · Validation workflow** — RUN VALIDATION over already-real kernel signals with per-check provenance; keep "not configured" honest for DFM/standards.
8. **Phase D · Local projects** — new Tauri fs commands; `.zylforge` layout; New/Open/Save/Save As/Recent; no cloud, no auth.
9. **Phase E · Report export** — deterministic Markdown/text (model, source, geometry + topology stats, measurements, validation, timestamp, kernel version) via new command + existing clipboard path.
10. **Phase F · Real AI (only after 1–9)** — provider abstraction (OpenAI / OpenRouter / local) behind `AiRuntime`; flow: NL → AI intent → deterministic validation → kernel op → verified result → explanation. AI never fabricates geometry.

**Workflow principle (from the brief):** prefer fewer real workflows over more screens; every batch ships focused tests + a verification report.

## 8. DELIVERABLE 6 — TEST STRATEGY

- **Kernel (Rust) — mesh contract**: box fixture → triangle count > 0; every `face_ids[tri] ∈ {0..5}` matches the 6 real face ids; Σ per-face triangle area ≈ 2200 mm² (solid area oracle); per-face area > 0; per-edge polyline endpoints ≈ `EdgeData` endpoints; polyline continuity (no NaN inside an edge).
- **Kernel — protocol**: mesh message round-trips through `ParseResult`; malformed-file containment still holds when mesh is requested (garbage input → error, no parent crash); timeout path unchanged.
- **Parser isolation**: existing 6 parser tests extended for mesh output.
- **Frontend — picking logic (unit, no WebGL)**: ray-triangle intersection math; screen→NDC→ray transforms; triangle→face_id lookup; edge proximity thresholding; edge→adjacent-faces inversion; face-area-from-mesh accumulation. These run in Vitest/jsdom like the existing 13 tests.
- **Frontend — viewport**: render-mock tests (component mounts, mesh buffer built with correct face grouping); WebGL itself is not jsdom-testable — covered by manual Tauri verification.
- **Golden fixtures**: `box_10x20x30.step` (6 faces / 12 edges / V=6000 / A=2200) remains the phase gate; add a curved fixture (cylinder: circle edges, radius oracle) once curve APIs exist.
- **End-to-end**: `tauri dev` manual scripted check (load → pick face → pick edge → measure → validate → save → export). Browser automation (TestSprite/Playwright) only if actually run — per rule 15, no claimed verification without execution.

## 9. DELIVERABLE 7 — RISKS

| # | Risk | Mitigation |
|---|---|---|
| 1 | Mesh IPC payload size on large STEP files (JSON growth) | Compact encoding (flat arrays/base64), sensible `Tessellation` deflection; chunk or lazy-load for big models; MVP fixtures are small. |
| 2 | three.js dependency vs dependency-free | Accept three.js (battle-tested picking/orbit) or hand-roll raw WebGL; decide in M0; keep renderer behind one component so it's swappable. |
| 3 | Edge-picking fidelity (occlusion, thin edges) | Depth-filter by face raycast; screen-space tolerance; v1 documents the limitation honestly rather than faking hits. |
| 4 | Per-triangle `face_ids` correctness | Kernel tests assert face_ids ⊆ real face set and area-sum oracle; mismatch = fail the gate. |
| 5 | cadrum FFI extension (surface type, radius, min-distance) | Third-party crate: vendor/patch or defer. v1 measurements avoid FFI entirely (mesh/vector math); demo "Surface: Type" either vendored or labeled deferred. |
| 6 | Running meshing in the parent (crash class) | Hard rule: mesh only in the isolated child; protocol extended, not re-plumbed. |
| 7 | Violating the adapter boundary (`cadrum` leaking into Tauri/frontend) | Mesh output is plain data (mirror of `ShapeData`); no `cadrum` type crosses. Enforce via the existing layering doc. |
| 8 | Theme/token regressions in the new viewport | Viewport styling uses `--zf-*` tokens only; visual check across all six themes. |
| 9 | Scope creep into green items | Freeze list in §7; reviewers gate against it; status chips stay honest. |
| 10 | Duplicate runtimes reappearing | Housekeeping step removes `main.ts`/`IntentDiscovery.tsx`; single entrypoint `main.tsx`. |
| 11 | Honest-labelling drift ("LIVE" without end-to-end) | Verification report per batch; labels updated only when the path is exercised. |

---

## 10. CONCLUSION

The vertical slice is **not just feasible — it is the shortest path to a real product**. The kernel already produces everything the inspector and validation need; cadrum already ships the per-triangle `face_ids` primitive that makes honest face picking possible; the IPC pattern and workbench surface exist. The genuinely new work is: (1) expose the mesh through the isolated parser (our code, additive), (2) build a 3D viewport + raycast picking (frontend, new dependency at most), (3) an inspector/measurement/validation presentation layer over data the kernel already measures, (4) local persistence via Tauri `std::fs` commands, (5) defer everything else. The only third-party decision is whether to vendor cadrum for surface-type/curve/radius FFI — and none of the v1 milestones strictly require it.

**Recommended immediate action:** proceed with §7 steps 1–4 (housekeeping → mesh IPC → viewport → picking) as the Phase A batch, with the §8 kernel tests as its gate.
