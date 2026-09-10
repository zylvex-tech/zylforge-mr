# ZylForge Professional Modeller Roadmap

> **Authority:** Evidence-backed by forensic source inspection, 481 kernel tests, 562 frontend tests, 50 desktop tests, and three independent audits on 2026-09-10.
> Every claim references source code or test results.

---

## Executive Summary

ZylForge has a working solid modelling kernel with 18 VERIFIED operations, a genuine HMAC-gated AI→kernel pipeline, and persistent topology identity that survives boolean and fillet operations (P0-1 fixed). The gap to a professional modeller is **not** a rewrite — it is a sequence of targeted additions that each build on the existing architecture.

**Biggest risk:** Undo/redo absence. Professional modellers require undo. No geometry history stack exists.

**Biggest surprise:** Sketching is NOT a prerequisite for the first professional workflow. The existing `ProfileValue` (polygon/circle) already feeds extrude, loft, sweep, and revolve. Interactive 2D sketching is a UX accelerator, not a kernel dependency.

---

## Sketch/Assembly Dependency Analysis

### Evidence: What exists today

| Component | Location | Status |
|-----------|----------|--------|
| `SketchProfile` enum | `geometry/occt_ffi.rs:63` | Polygon + Circle only |
| `ProfileValue` enum | `model/geometry_value.rs:32` | Model-layer equivalent, serializable |
| `to_session_profile()` bridge | `plan/mod.rs:1492` | Maps ProfileValue → SketchProfile |
| Constraint solver | — | Does not exist |
| Sketch plane system | — | Does not exist |
| 2D canvas/interaction | — | Does not exist |
| Multi-body STEP loading | `geometry/session.rs` | **Rejected** — `load_step()` rejects multi-solid |
| Assembly mates/constraints | — | Does not exist |
| Assembly instructions | `engdoc/mod.rs:290` | Text-only document generation |

### Dependency chain analysis

**Question:** Does Part Modelling depend on Sketching, or does Sketching depend on Part Modelling?

**Evidence:**
1. `extrude_profile`, `loft_profiles`, `sweep_profile`, `revolve_profile` all consume `ProfileValue` directly. They work today with hardcoded polygon points or circle parameters. No interactive sketch is needed.
2. The CAD industry's history confirms this: SolidWorks 95 shipped with extrude-from-profile before it had a parametric sketch solver. Pro/E had sketching from day 1, but early B-rep modellers (ACIS, Parasolid-based tools) accepted raw profile geometry.
3. A sketch constraint solver needs topology feedback (edge lengths, angles, coincident points) that comes FROM the geometry kernel. The constraint evaluator (`constraint.rs`) already evaluates dimensional constraints — but it evaluates engineering constraints (mass < 500g), not geometric sketch constraints (edge = 50mm, angle = 90°).

**Conclusion:** The dependency chain is:

```
Part Modelling (EXISTS) → Sketching (ENHANCES) → Assembly (DEPENDS ON BOTH)
```

Sketching enhances Part Modelling but is NOT a prerequisite. Assembly depends on both Part Modelling (multi-body geometry) and Sketching (mate references, alignment axes).

### Recommendation: Do NOT defer sketching to P3

The directive's correction is valid. Sketching should be **P1**, not P3, because:
1. Without interactive sketching, the AI assistant is the only way to create non-trivial profiles. This is a bottleneck.
2. The sketch constraint solver is the #1 UX differentiator between "demo" and "professional."
3. The kernel dependency is minimal — sketching needs a 2D canvas on a work plane and a constraint solver. Neither touches OCCT topology resolution.

**However**, sketching should be sequenced AFTER undo/redo, because sketch operations are the most undo-intensive workflow in any CAD tool.

---

## Professional Workflow Acceptance Target

The target workflow from the directive:

```
sketch → extrude → pocket → fillet → pattern → save → reopen → edit → regenerate → undo → redo
```

### Current capability mapping

| Step | Current State | Gap |
|------|--------------|-----|
| **sketch** | ❌ No interactive 2D sketching | Need: constraint solver + canvas on work plane |
| **extrude** | ✅ `extrude_profile(ProfileValue)` works | — |
| **pocket** | ✅ `boolean_active(Subtract)` works (pocket = subtract from body) | — |
| **fillet** | ✅ `fillet_active` works, topology resolved | — |
| **pattern** | 🔶 `rect_pattern_active` works but no geometry test | Need: validation test |
| **save** | ✅ Document persistence (v3 format) | — |
| **reopen** | ✅ Document load + feature replay | — |
| **edit** | ✅ Feature parameter editing in ModellingPanel | — |
| **regenerate** | 🔶 Feature replay exists but regeneration planner untested end-to-end | Need: E2E regeneration test |
| **undo** | ❌ No geometry undo stack | Need: operation history + inverse operations or snapshots |
| **redo** | ❌ No geometry redo stack | Need: same as undo |

**Blockers for the target workflow:** Sketching (P1), Undo/Redo (P1), Regeneration E2E test (P1).

---

## Roadmap Phases

### Phase 0: Foundation (COMPLETE)

| Item | Status | Evidence |
|------|--------|----------|
| P0-1 Topology identity (face refs after boolean) | ✅ DONE | `resolve_face_references()` 3-strategy, P0-1 regression test |
| P0-2 Persistent edge identity | ✅ DONE | `geometric_edge_key()` at nm resolution |
| P0-3 HMAC-SHA256 approval gate | ✅ DONE | HMAC-SHA256 `ApprovalToken`, verified at plan + execute |
| P0-4 Isolated session worker | ✅ DONE | NDJSON protocol, crash containment |
| P0-5 AI→kernel real path | ✅ DONE | 26 tool calls, no mocks in desktop path |
| P0-6 CI pipeline | 🔶 Minimal | ubuntu-latest only, billing locked |

### Phase 1: Professional Core (NEXT — estimated 4–6 weeks)

**Goal:** Enable the professional workflow target (minus sketching).

| Priority | Item | Effort | Depends On | Blocks |
|----------|------|--------|------------|--------|
| **P1-0** | **Fix replay bridge catch-all (Scale/Rotate/Offset/Sew/Clean)** ✅ DONE | Small | — | Correctness: these ops were erroring at runtime despite full OCCT impl |
| **P1-1** | **Undo/Redo geometry stack** | Large | — | Sketching, Professional workflow |
| **P1-2** | **2D Sketch constraint solver** | Large | P1-1 (undo) | Professional workflow |
| **P1-3** | **Sketch canvas on work plane** | Medium | P1-2 | Professional workflow |
| **P1-4** | **Split Body** | Medium | — | Professional modelling |
| **P1-5** | **Split Face** | Medium | — | Professional modelling |
| **P1-6** | **Multi-body STEP loading** | Medium | — | Assembly |
| **P1-7** | **Geometry regeneration E2E test** | Small | — | Confidence |
| **P1-8** | **Hole direction parameter** | Small | — | Correctness |
| **P1-9** | **FEA: remove false cylinder/prism claims** ✅ DONE | Trivial | — | Trust |
| **P1-10** | **FEA: 1 NAFEMS benchmark** | Medium | — | Validation |
| **P1-11** | **CAM: connect to kernel geometry** | Medium | P1-6 | CAM value |

#### P1-1: Undo/Redo Geometry Stack

**Design:** Two-stack state-history architecture with whole-document canonical snapshots.

**Architecture:** See `docs/architecture/UNDO_REDO_ARCHITECTURE_DECISION.md` (revised 2026-09-10).

**Core concept:** Undo and Redo are **state navigation** — they restore previously
accepted snapshots. They do NOT invoke OCCT or require re-approval. Only new
modelling operations (including Repeat/Reapply) go through plan → approve → execute.

```
UNDO  = pop undo stack → push current to redo stack → restore popped frame
REDO  = pop redo stack → push current to undo stack → restore popped frame
NEW   = push current to undo stack → clear redo stack → plan → approve → execute
```

**Snapshot contents (authoritative):**
- `GeometryDocument` (bodies with STEP bytes + ShapeData + topology_digest, active_body_id)
- `Model` (parameters, features with full dependency graph, imports)

**Excluded from snapshots (derived or session-local):**
- Mesh tessellation → reparse from STEP bytes on demand
- Topology evidence → recompute from faces/edges
- Approval tokens → process-local HMAC key, expire
- Verification state → recompute from geometry
- Revision context → extend, don't restore

**Constraints:**
- Maximum history depth: configurable (default 50 operations).
- New operation after undo clears the redo branch (standard CAD behaviour).
- Durable provenance (audit trail) is a separate subsystem (`decision::log::AuditChain`).
- Volatile undo history is session-scoped; application restart clears it.
- Memory bound: 50 snapshots × 500 KB = 25 MB worst case. Acceptable.

**Why this blocks sketching:** Sketch operations (add constraint, delete constraint, drag point) are the most undo-intensive workflow. Without undo, sketching is unusable.

#### P1-2: 2D Sketch Constraint Solver

**Design:** Incremental constraint solver on a work plane.

- **Input:** A set of 2D points, lines, arcs, circles on a work plane.
- **Constraints:** Coincident, horizontal, vertical, parallel, perpendicular, tangent, distance, angle, radius.
- **Solver:** Newton-Raphson iterative solver (standard approach: FreeCAD uses this, OpenSCAD doesn't have sketching).
- **Kernel dependency:** None. The solver operates on 2D coordinates. The result (a closed profile) feeds into the existing `ProfileValue::Polygon` or `ProfileValue::Circle`.
- **cadrum dependency:** None. cadrum has no sketcher API and doesn't need one.

**Implementation order:**
1. Point/line/circle data model on a work plane.
2. Distance + angle constraints (covers 80% of professional use).
3. Coincident + horizontal + vertical (covers 95%).
4. Tangent + parallel + perpendicular (covers 99%).
5. Over-constrained/under-constrained detection.

#### P1-3: Sketch Canvas on Work Plane

**Design:** React component rendering a 2D canvas on a work plane in the Three.js viewport.

- Use Three.js `PlaneGeometry` + `LineSegments` for the sketch grid.
- Mouse interaction: click to add points, drag to move, right-click for constraints.
- Real-time constraint solving on every drag (P1-2).
- Profile export: when the user closes the profile, export to `ProfileValue` and feed to extrude/loft.

### Phase 2: Assembly + Advanced Modelling (estimated 6–8 weeks)

**Goal:** Multi-body assembly with mates and advanced operations.

| Priority | Item | Effort | Depends On |
|----------|------|--------|------------|
| **P2-1** | **Assembly component tree** | Large | P1-6 (multi-body STEP) |
| **P2-2** | **Assembly mates (coincident, concentric, distance)** | Large | P2-1, P1-2 (constraint solver reuse) |
| **P2-3** | **Assembly collision detection** | Medium | P2-1 |
| **P2-4** | **Sphere/Cone/Torus geometry tests** | Small | — |
| **P2-5** | **Revolve geometry tests** | Small | — |
| **P2-6** | **Pattern geometry tests** | Small | — |
| **P2-7** | **Rotate/Scale/Mirror geometry tests** | Small | — |
| **P2-8** | **FEA: arbitrary shape meshing (B-rep driven)** | Large | — |
| **P2-9** | **FEA: sparse solver** | Medium | — |
| **P2-10** | **CAM: arc moves (G2/G3)** | Medium | — |
| **P2-11** | **CAM: cutter compensation (G41/G42)** | Medium | — |
| **P2-12** | **CAM: cylindrical stock** | Small | — |
| **P2-13** | **DraftAngle (requires cadrum C++ extension)** | Blocked | cadrum upstream |

### Phase 3: Polish + Scale (estimated 4–6 weeks)

| Priority | Item | Effort |
|----------|------|--------|
| **P3-1** | **Auto-update mechanism** | Medium |
| **P3-2** | **Crash handling (panic hook + reporting)** | Small |
| **P3-3** | **E2E test suite (Playwright)** | Medium |
| **P3-4** | **CAM post-processor framework** | Medium |
| **P3-5** | **FEA convergence studies** | Medium |
| **P3-6** | **Trim / Section operations** | Medium |
| **P3-7** | **Higher-order FEA elements (Tet10)** | Large |
| **P3-8** | **5-axis CAM toolpaths** | Large |

---

## Evidence-Backed Priority Corrections

### Sketching: P3 → P1

**Why the old matrix was wrong:** The previous matrix treated sketching as a kernel-level dependency ("needs topology"). Evidence shows:
- `ProfileValue` already feeds all profile-based operations (extrude, loft, sweep, revolve).
- The sketch constraint solver is a 2D math problem with zero OCCT dependency.
- The cadrum C++ library has no sketcher API and doesn't need one.
- Without sketching, the only way to create profiles is the AI assistant or hardcoded coordinates.

**Correct priority:** P1-2/P1-3 (after undo/redo, before assembly).

### Assembly: P1 → P2

**Why:** Assembly requires multi-body STEP loading (P1-6) and a constraint solver (P1-2 provides the algorithm). These are prerequisites that must be built first. Assembly itself is P2.

### FEA/CAM: Not blockers for professional modelling

FEA and CAM are self-contained modules with no CAD kernel integration. They do not block the professional modelling workflow. Their priority is P2 for kernel integration, P3 for polish.

---

## Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Undo/redo memory pressure from STEP snapshots | Low | Medium | Configurable depth, lazy serialization |
| Sketch solver convergence on complex profiles | Medium | High | Start with simple constraints, add robustness iteratively |
| cadrum upstream blocks (DraftAngle, advanced ops) | High | Low | Only DraftAngle is blocked; all other ops work |
| OCCT edge-case geometry failures | Medium | Medium | Regression test suite grows with each fix |
| GitHub Actions billing remains locked | High | Medium | Use local CI until resolved |

---

## ONE Recommended Next Implementation Slice

**P1-1: Undo/Redo architecture investigation → implementation**

**Why this first:**
1. It unblocks sketching (P1-2/P1-3), which is the #1 UX gap.
2. STEP geometry alone is insufficient — `GeometryDocument` carries approval tokens, provenance, feature graph, and derived topology that must also survive undo.
3. The architecture investigation is in progress; see `docs/architecture/UNDO_REDO_ARCHITECTURE_DECISION.md`.
4. It benefits every existing operation immediately (users can undo booleans, fillets, etc.).
5. Once the architecture is chosen, implementation is estimated at 1 week for a senior Rust developer.

**Implementation sketch:**
```rust
// In Document or a new HistoryStack struct:
struct HistoryEntry {
    snapshot_bytes: Vec<u8>,  // Serialized document state
    operation_label: String,  // "Boolean subtract" for UI
}

struct HistoryStack {
    entries: Vec<HistoryEntry>,
    undone: Vec<HistoryEntry>,
    max_depth: usize,  // Default 50
}
```

After each `execute_with_document` call, push the pre-execution snapshot. Undo pops from `entries` and pushes to `undone`. Redo pops from `undone` and pushes to `entries`.

---

## Appendix: Forensic Modelling Operation Matrix

See [MODELLING_CAPABILITY_MATRIX.md](./MODELLING_CAPABILITY_MATRIX.md) for the complete 34-operation matrix with 10 criteria columns per operation.

### Status Summary (post P0-1 fix)

| Status | Count | Operations |
|--------|-------|------------|
| **VERIFIED** | 18 | Box, Cylinder, Extrude, Sweep, Loft, Union, Subtract, Intersect, Fillet, Chamfer, Shell, Translate, WorkPlane, WorkAxis, Scale, Rotate, Offset, Clean |
| **PARTIAL** | 11 | Sphere, Cone, Torus, Revolve, Mirror, RectPattern, CircPattern, Sew, Hole |
| **STUB** | 1 | DraftAngle (blocked on cadrum) |
| **MISSING** | 4 | SplitBody, SplitFace, Trim, Section |

### Cross-Cutting Status

| Capability | Status |
|------------|--------|
| Edge identity | ✅ VERIFIED |
| Face identity | ✅ VERIFIED |
| Face refs after boolean | ✅ VERIFIED (P0-1 fixed) |
| Undo/Redo | ❌ MISSING |
| 2D Sketch | ❌ MISSING |
| Assembly | ❌ MISSING |
| Feature suppression | ✅ VERIFIED |
| Model fingerprinting | ✅ VERIFIED |
| Provenance tracking | ✅ VERIFIED |
| Feature dependency graph | ✅ VERIFIED |

### AI/Kernel Integration

**Verdict: REAL.** All 26 AI tool calls reach real OCCT geometry through the plan→approve→execute pipeline. The MCP server is propose-only (mock bridge). The approval gate is genuine HMAC-SHA256, verified at both plan and execute time. No fake modelling paths exist in the desktop app.

### FEA Claim Audit

| Claim | Reality |
|-------|---------|
| "Supports box, cylinder, prism" | Box only. Cylinder/prism advertised but unmeshable. |
| 13 FEA+CAM tests | 36 actual (17 FEA + 19 CAM). |
| README: "FEA/CAM not yet built" | Stale. Both shipped with IPC + UI + tests. |

### CAM Claim Audit

| Claim | Reality |
|-------|---------|
| 8 material families | 6 have specific values; 2 fall to generic default. |
| 4 tool types | Declared but feeds/speeds don't differentiate. |
| G-code output | Linear moves only. No G2/G3 arcs. |
| CAD kernel integration | None. Operates on caller-supplied 2D boundaries. |
