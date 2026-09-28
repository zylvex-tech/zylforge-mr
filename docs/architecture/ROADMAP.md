# ZylForge Engineering OS Roadmap (Updated 2026-09-10)

> **Authority:** Derived from verified source inspection, not from previous reports.
> Reconciles the architecture directive's 40-45 operation target with the actual
> state of the codebase. Every priority assignment is justified by a specific gap
> or dependency.

---

## Priority Definitions

| Priority | Meaning | Rule |
|----------|---------|------|
| **P0** | Foundational correctness / security / build / data / topology | Must be complete before any new modelling operations are added |
| **P1** | Required professional Engineering OS capability | Blocks professional workflows; must follow P0 |
| **P2** | Reliability / workflow / manufacturing depth | Makes existing operations production-quality |
| **P3** | Advanced professional capability | Required for competitive parity with commercial CAD |
| **P4** | Optional / future | Nice-to-have, no blocking dependency |

---

## P0 — Foundational Correctness

**Rule: No new modelling operations until P0 is complete.**

| ID | Task | Why P0 | Effort | Dependencies |
|----|------|--------|--------|-------------|
| P0-1 | **Wire geometric key fallback into Shell face resolution** | `resolve_face_ids_for_shell()` only does direct ID lookup. If a face's OCCT ID changes after an intermediate boolean/fillet, the shell fails. The stronger `resolve_face_references()` function exists but is not wired into the shell execution path. This is the single most important topology defect. | 2 days | None |
| P0-2 | **Add end-to-end geometry tests for the 16 PARTIAL operations** | 16 operations have complete implementations (OCCT FFI → session worker → IPC → UI → persistence) but zero dedicated tests that validate the resulting geometry. Without these tests, any regression in volume, face count, or topology would go undetected. Each test: execute operation, measure resulting solid, assert volume/face count. | 5 days | None |
| P0-3 | **Fix Hole direction parameter** | `HoleActive` ignores the `direction` parameter (`let _ = direction;` at plan/mod.rs line 1346). The hole always drills along the default axis. This is a correctness bug, not a missing feature. | 1 day | None |
| P0-4 | **Resolve GitHub Actions billing** | All 16 CI runs show "Startup failure". No tests run on push. | 0.5 days | Admin action |
| P0-5 | **Tag v0.1.0 release** | Version is hardcoded at 0.1.0 but no git tag exists. Need: tag, CHANGELOG.md, release notes. | 1 day | P0-4 |
| P0-6 | **Fix Sew tolerance passthrough** | SewActive delegates to `clean()` and ignores `tolerance_mm`. Either pass the tolerance through or document the limitation and remove the parameter. | 0.5 days | None |

**P0 total: ~10 days**

---

## P1 — Required Professional Engineering OS Capability

| ID | Task | Why P1 | Effort | Dependencies |
|----|------|--------|--------|-------------|
| P1-1 | **Implement Split Body** | Core modelling operation. Users need to divide a solid into separate bodies for multi-part workflows. Required before assembly model. | 3 days | P0-1 (topology) |
| P1-2 | **Implement Split Face** | Required for applying different materials/boundary conditions to regions of a single face. Critical for FEA and manufacturing features. | 3 days | P0-1 |
| P1-3 | **Implement Trim** | Core editing operation. Trim surfaces/solids to boundaries. | 3 days | P0-1 |
| P1-4 | **Implement geometry undo/redo** | No geometry-level undo exists. `edit:undo` only does text-field undo. Need: operation history stack in kernel, snapshot/restore for GeometryDocument. | 5 days | None |
| P1-5 | **Fix FEA cylinder/prism meshing** | `fea_supported_for_geometry()` advertises cylinder/prism support but the mesher rejects non-box. Either implement or remove from the supported list. | 5 days | None |
| P1-6 | **Add FEA validation benchmarks** | Only 1 analytical benchmark (simple tension). Need: NAFEMS benchmarks, convergence studies. Never present an unvalidated solver as authoritative. | 5 days | P1-5 |
| P1-7 | **CAM kernel integration** | CAM receives caller-supplied 2D boundaries, not kernel geometry. Need: auto-extract boundaries from STEP geometry, connect to geometry engine. | 5 days | P0-1 |
| P1-8 | **Implement crash handling** | No panic hook, no error reporting. A crash in OCCT or the kernel takes down the app silently. Need: panic hook, crash reporting (Sentry or similar). | 2 days | None |
| P1-9 | **Implement code signing** | No signing for Windows (MSI/NSIS), macOS (DMG), or Linux (AppImage). Required for production distribution. | 3 days | P0-5 |
| P1-10 | **Implement assembly model (foundation)** | Multi-body positioning, component instances, basic mates (coincident, concentric, distance). Required before professional BOM and multi-part workflows. | 15 days | P0-1, P1-1 |
| P1-11 | **Expand hole: counterbore, countersink** | Professional drilling operations. Build on existing HoleActive infrastructure. | 3 days | P0-3 |

**P1 total: ~52 days**

### Formal descope — signing / auto-update / crash reporting (2026-09-23, Phase 1)

All three capabilities are **verified absent** — no `tauri-plugin-updater`, no panic hook or
error reporter, no signing configuration in `tauri.conf.json` or the bundle targets
(evidence: `docs/audit/DEEPSEEK_HARNESS_INDEPENDENT_FORENSIC_AUDIT_2026-08-24.md`
§Updates/telemetry, §V-08; `docs/architecture/MODELLING_CAPABILITY_MATRIX.md` L175 "❌
MISSING"). They are now **formally descoped from the current production-ready push** and
tracked as deferred work:

| Task | Decision | Rationale |
|------|----------|-----------|
| P1-9 code signing | **DEFERRED — blocked on certificate procurement** | No code-signing certificate exists in this environment (OV/EV certs require purchased issuing infrastructure). Until procured, any shipped installer is unsigned and Windows SmartScreen will warn — release notes must say so explicitly. Nothing may be labelled "signed". |
| P2-13 auto-updater | **DEFERRED — blocked on P1-9 + hosting/channel decisions** | The Tauri updater requires signed manifests (depends on P1-9) plus update-hosting and channel decisions. No updater plugin is installed; the app never self-updates (consistent with the offline-by-design posture). Nothing may be labelled "auto-updating". |
| P1-8 crash handling | **DEFERRED — external crash reporting descoped; local panic-to-log preferred when picked up** | Sentry-class reporting needs an external service, privacy policy, and data-residency decisions that do not exist yet. When this task resumes, the honest first step is a local panic hook writing a crash log on disk (no service dependency), with any telemetry opt-in later. Today: a crash is still silent — no doc or UI may imply crash reports are collected. |

While these descopes hold, **no doc, claim matrix row, or UI string may state that the
product is signed, auto-updating, or reporting crashes.**

---

## P2 — Reliability / Workflow / Manufacturing Depth

| ID | Task | Why P2 | Effort | Dependencies |
|----|------|--------|--------|-------------|
| P2-1 | **Add geometry tests for Sphere, Cone, Torus** | Primitive operations exist but have zero validation tests. | 1 day | P0-2 |
| P2-2 | **Add geometry tests for Revolve** | Implementation complete but zero tests. | 1 day | P0-2 |
| P2-3 | **Add geometry tests for Rotate, Scale, Mirror, Offset** | Transform operations exist but untested. | 2 days | P0-2 |
| P2-4 | **Add geometry tests for RectPattern, CircPattern** | Pattern operations exist but untested. | 2 days | P0-2 |
| P2-5 | **FEA sparse solver** | Dense matrix limits mesh to ~1000 nodes. Need sparse assembly + iterative solver for production-scale meshes. | 10 days | P1-5 |
| P2-6 | **FEA arbitrary shape meshing** | Box-only meshing limits FEA to toy problems. Need B-rep driven surface/volume meshing. | 15 days | P0-1, P2-5 |
| P2-7 | **FEA displacement boundary conditions** | Only fixed/force/pressure BCs exist. Need imposed displacement, moment/torque. | 3 days | P1-5 |
| P2-8 | **CAM arc moves (G2/G3)** | Only linear G-code moves. Arc interpolation required for circular features. | 3 days | None |
| P2-9 | **CAM cutter compensation (G41/G42)** | Required for production accuracy. | 2 days | P2-8 |
| P2-10 | **CAM work coordinate systems (G54-G59)** | Required for multi-operation setups. | 2 days | None |
| P2-11 | **CAM feeds/speeds expansion** | Only 6 material/tool combos have specific values. Expand to cover all 8 material families × 4 tool types. | 3 days | None |
| P2-12 | **CAM arbitrary stock** | Box stock only. Need cylindrical, cast shapes. | 5 days | P1-7 |
| P2-13 | **Auto-update mechanism** | No tauri-plugin-updater. Need update channel for production distribution. | 5 days | P1-9 |
| P2-14 | **E2E desktop tests** | No Playwright/Cypress. Need basic app lifecycle tests. | 5 days | P0-4 |
| P2-15 | **Section/Intersection tools** | Core construction operation for cross-section views. | 3 days | P0-1 |
| P2-16 | **Trim** | Surface/solid trimming to boundaries. | 3 days | P0-1 |
| P2-17 | **Improve Sew** | Pass tolerance through, validate against dedicated sew vs clean. | 1 day | P0-6 |

**P2 total: ~66 days**

---

## P3 — Advanced Professional Capability

| ID | Task | Why P3 | Effort | Dependencies |
|----|------|--------|--------|-------------|
| P3-1 | **2D Sketch system** | Required for parametric modelling. Needs: sketch plane, profile editor, constraint solver (coincident, tangent, parallel, perpendicular, dimension), closed-loop detection, sketch-to-feature workflow. | 36 days | P0-1, P1-4 |
| P3-2 | **Assembly mates (advanced)** | Beyond basic mates: revolute, slider, rigid grouping, interference detection, exploded views, assembly BOM, mass properties. | 15 days | P1-10 |
| P3-3 | **DraftAngle operation** | Requires cadrum C++ extension for `BRepOffsetAPI_DraftAngle`. Either wait for upstream or implement via direct OCCT FFI. | 5 days | External dependency |
| P3-4 | **CAM post-processor framework** | Machine-specific output: Haas, Mazak, Fanuc, Siemens. Need pluggable post-processor architecture. | 10 days | P2-8, P2-9, P2-10 |
| P3-5 | **Variable fillet** | Fillet with varying radius along edge. | 5 days | P0-1 |
| P3-6 | **Multi-section loft** | Loft with guide curves, not just section profiles. | 5 days | P0-1 |
| P3-7 | **Guided sweep** | Sweep with guide surface for profile orientation control. | 5 days | P0-1 |
| P3-8 | **Surface operations** | Surface extrude, revolve, loft, sweep, trim, extend, join. | 15 days | P0-1 |
| P3-9 | **Datum plane/axis/point** | Construction geometry beyond work planes. | 5 days | P0-1 |
| P3-10 | **FEA higher-order elements** | Tet10 for better accuracy on curved geometry. | 10 days | P2-6 |
| P3-11 | **Drawing enhancements** | Section views, detail views, tolerances, drawing sheets, export/print. | 15 days | None |
| P3-12 | **Thread representation** | Cosmetic or analytical thread features. | 5 days | P3-1 |
| P3-13 | **Fabrication sections** | SHS/RHS/CHS, angle, channel, beam section profiles. | 10 days | P3-1 |

**P3 total: ~146 days**

---

## P4 — Optional / Future

| ID | Task | Effort | Dependencies |
|----|------|--------|-------------|
| P4-1 | Cloud persistence and sync | 20 days | None |
| P4-2 | Real-time collaboration | 15 days | P4-1 |
| P4-3 | User authentication (OAuth/OIDC) | 5 days | None |
| P4-4 | Entitlement / licensing system | 5 days | P4-3 |
| P4-5 | FEA modal / transient / thermal analysis | 20 days | P2-5 |
| P4-6 | CAM 3-axis from real geometry | 10 days | P1-7 |
| P4-7 | CAM 4th-axis indexing | 5 days | P4-6 |
| P4-8 | AP242 STEP export with PMI | 10 days | None |
| P4-9 | ISO 3834 welding quality management | 10 days | None |
| P4-10 | XR/immersive viewport | 30 days | None |
| P4-11 | ZylForge Quote (costing/quoting) | 15 days | P1-10 |
| P4-12 | ZylForge Market (plugin marketplace) | 20 days | None |
| P4-13 | Knowledge packs with provenance | 10 days | None |

**P4 total: ~175 days**

---

## EXECUTION ORDER

```
P0 (10 days)
  ↓
P1 (52 days, partially parallelizable)
  ├── P1-4 (undo/redo) — no dependencies, can start immediately after P0
  ├── P1-1 through P1-3 (split/trim) — depend on P0-1
  ├── P1-5 through P1-6 (FEA) — no P0 dependency
  ├── P1-7 (CAM integration) — depends on P0-1
  ├── P1-8, P1-9 (crash handling, signing) — no P0 dependency
  ├── P1-10 (assembly foundation) — depends on P0-1, P1-1
  └── P1-11 (hole expansion) — depends on P0-3
  ↓
P2 (66 days, heavily parallelizable with P1)
P3 (146 days, follows P1)
P4 (175 days, independent)
```

**Critical path:** P0-1 → P1-1 → P1-10 → P3-2 (assembly)

**Biggest risk:** P3-1 (2D sketch system, 36 days). The constraint solver is a research-grade problem. Consider integrating OCCT's sketcher API instead of building from scratch.

---

## OPERATION COUNT PROJECTION

| Phase | New VERIFIED ops | Cumulative |
|-------|-----------------|------------|
| Current state | 13 VERIFIED | 13 |
| After P0 (tests for existing) | +16 (PARTIAL → VERIFIED) | 29 |
| After P1 (split/trim/assembly foundation) | +4 (SplitBody, SplitFace, Trim, Hole expansion) | 33 |
| After P2 (section, trim, improved sew) | +3 | 36 |
| After P3 (sketch, variable fillet, multi-loft, surfaces, datums, threads, sections) | +12 | 48 |

**48 operations at end of P3** — exceeds the 40-45 target with genuine implementations.

---

## ONE RECOMMENDED NEXT SLICE

**P0-1: Wire geometric key fallback into Shell face resolution.**

This is the single highest-priority task because:
1. It is a correctness defect, not a missing feature — the function exists but is not wired
2. It blocks all downstream topology-dependent work (P1-1 through P1-3, P1-10)
3. It is small (2 days) with high architectural impact
4. Without it, any modelling sequence involving boolean/fillet followed by shell will fail silently when face IDs change

The fix: in `plan/mod.rs` around line 1360-1370, replace the call to `resolve_face_ids_for_shell()` with a call to `resolve_face_references()` that passes the old face data alongside the IDs. The old face data is already available in the `GeometryDocument`'s stored topology.
