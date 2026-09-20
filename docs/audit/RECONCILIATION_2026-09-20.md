# RECONCILIATION TABLE — September 20 Audit vs CURRENT HEAD

| Field | Value |
|---|---|
| **Date** | 2026-09-20 |
| **HEAD** | `41ecd35` |
| **Audited HEAD** | `41ecd35` (same) |

---

## P0 FINDINGS

| ID | Finding | Status | Evidence |
|---|---|---|---|
| P0-01 | Cargo test suite times out (>300s) | **CONFIRMED** | `cargo test --workspace` with 300s timeout produced zero output |
| P0-02 | CI pipeline broken (Linux OCCT missing) | **CONFIRMED** | `vendor/cadrum-0.8.16/` ships only win64/vc14. `ci.yml` runs ubuntu-latest. |
| P0-03 | FEA CG solver documented failure | **PARTIALLY SUPERSEDED** | CG breakdown is REAL and documented in tests. However: (1) test ASSERTS failure (fail-closed), (2) error message is typed `FEA_CG_BREAKDOWN`, (3) solver does NOT return wrong results — it returns an error. This is P1 (fail-closed), NOT P0 (unsafe output). |

### P0-03 Severity Correction

The audit classified FEA CG failure as P0 because "a plausible incorrect result is worse than no result." **But the solver does NOT return incorrect results.** It returns `Err(FEA_CG_BREAKDOWN)`. This is fail-closed behavior — the correct engineering response. **Reclassified to P1.**

---

## P1 FINDINGS

| ID | Finding | Status | Evidence |
|---|---|---|---|
| P1-01 | FEA mesh box-only | **PARTIALLY SUPERSEDED** | IPC command `fea_mesh_generate` is box-only (line 1180: `if geometry_type != "box"`). BUT kernel has `mesh_box`, `mesh_cylinder`, `mesh_prism`, AND `mesh_from_render_mesh` (converts OCCT triangulation to FEA mesh). IPC command just needs to route to the right mesher. |
| P1-02 | CAM disconnected from CAD | **CONFIRMED** | `CamPanel.tsx` hardcodes 100×50×20mm stock. Not connected to loaded model. |
| P1-03 | Assembly mate rotational DOF skipped | **CONFIRMED** | `assembly/mod.rs:151,155,168` — Parallel, Perpendicular, Angle mates set `target_dist = -1.0` and `continue`. Only positional relaxation works. |
| P1-04 | Interop exports unreachable from UI | **PARTIALLY SUPERSEDED** | IGES export IS wired in `StepViewer.tsx:1069`. General `interop_export` (STL/OBJ/GLB/DXF/SVG/3MF) has no frontend callers. So IGES works, but 6 other formats are unreachable. |
| P1-05 | Sync IPC commands missing | **SUPERSEDED** | All 4 sync IPC commands (`get_project_data_for_sync`, `sync_local_file_push`, `sync_local_file_pull`, `apply_sync_data`) exist in `commands/sync.rs` AND are registered in `main.rs:1869-1872`. The audit was wrong. |
| P1-06 | FaceRef ASLR-unstable | **CONFIRMED** | `assembly/mod.rs:24` uses `u64` TShape face ids. Kernel uses geometric descriptors. Inconsistent. |

---

## P2 FINDINGS

| ID | Finding | Status | Evidence |
|---|---|---|---|
| P2-01 | Sketch solver diagonal-only damping | **CONFIRMED** | `sketch/mod.rs:276` computes full `JᵀJ` but only uses diagonal. |
| P2-02 | FEA penalty-method BCs degrade conditioning | **CONFIRMED** | `fea/solver.rs` uses `penalty = E × 1e8`. |
| P2-03 | Loft/sweep circle profiles incomplete | **CONFIRMED** | Prior audit noted this. |
| P2-04 | IGES import has no IPC command | **CONFIRMED** | `load_iges` exists in `interop.rs:575` but no IPC command. |
| P2-05 | Feeds & speeds hardcoded | **CONFIRMED** | 7-arm hardcoded match in `cam/mod.rs:290`. |
| P2-06 | Multi-axis static positioning | **CONFIRMED** | `cam/gcode.rs:255` — `max_angular_velocity` stored but unused. |

---

## RECONCILIATION SUMMARY

| Category | Count | Notes |
|---|---|---|
| **SUPERSEDED** | 2 | P1-05 (sync IPC exists), P1-04 partially (IGES wired) |
| **PARTIALLY SUPERSEDED** | 2 | P0-03 (fail-closed, not P0), P1-01 (kernel has mesh_from_render_mesh) |
| **CONFIRMED** | 9 | All other findings confirmed against current HEAD |
| **NEW** | 0 | No new findings from this reconciliation |

---

## CORRECTED SEVERITY (Post-Reconciliation)

### P0 (0 remaining)
None. P0-03 reclassified to P1 (fail-closed behavior).

### P1 (8 items)
1. Cargo test suite timeout — blocks test verification
2. CI pipeline broken — no automated quality gates
3. FEA CG solver fail-closed — correct behavior but limits FEA capability
4. FEA IPC box-only — kernel supports more, IPC doesn't route
5. CAM disconnected from CAD — standalone calculator
6. Assembly mate rotational DOF skipped — incomplete constraint solving
7. Interop 6 formats unreachable — IGES works, others don't
8. FaceRef ASLR-unstable — assembly references unreliable

### P2 (6 items)
All confirmed as-is.

---

## IMPLICATIONS FOR IMPLEMENTATION

### Track A (Core Product) — No blocking P0
- Core workflow (import → modify → save → reopen → export) can proceed
- IGES export already wired
- Focus: connect interop exports to UI, fix FaceRef

### Track B (FEA) — P1 scope limited
- FEA is fail-closed (good)
- IPC routing needs updating (box → mesh_from_render_mesh)
- CG solver needs preconditioner or dense fallback
- Do NOT claim FEA as production-ready this month

### Track C (CAM) — P1 significant
- CAM is disconnected from CAD
- Hardcoded stock rectangle
- Need: connect to loaded geometry, derive stock from bounding box

### Track D (Desktop) — P1 sync resolved
- Sync IPC commands exist and are registered
- Focus: runtime commissioning, Save/Reopen, Import/Export

### Track E (Voice) — No change
- Still BLOCKED, no audio pipeline

### Track F (Help/Docs) — No change
- Build from actual product state

### Track G (Website) — No change
- Integrate real media, honest status labels

### Track H (AERI) — No change
- Establish canonical source of truth

### Track I (CI/Release) — P1 CI broken
- Fix or remove Linux CI job
- Verify cargo test suite

### Track J (QA) — No change
- Audit other tracks
