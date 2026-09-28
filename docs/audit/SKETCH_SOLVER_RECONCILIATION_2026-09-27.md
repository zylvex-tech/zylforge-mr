# Sketch Solver Capability Reconciliation — Wave B Task

## Executive Summary

The sketch solver exists in two implementations:
- **Kernel (Rust)**: `crates/kernel/src/sketch/mod.rs` — Newton-Raphson with Levenberg-Marquardt, supports lines + circles
- **Frontend (TS)**: `apps/desktop/src/components/engineering/SketchCanvas.tsx` — Simplified Newton-Raphson, supports lines + circles + arcs + splines
- **IPC Bridge**: `apps/desktop/src-tauri/src/commands/sketch.rs` + `apps/desktop/src/domain/sketch.ts` — Converts frontend document to kernel request

## Capability Matrix (UPDATED 2026-09-27)

| Feature | Kernel | Frontend | IPC Bridge | Status |
|---------|--------|----------|------------|--------|
| Points | ✅ | ✅ | ✅ | MATCH |
| Line edges | ✅ | ✅ | ✅ | MATCH |
| Circles | ✅ | ✅ (circle type) | ✅ **COMPLETED** | MATCH |
| Arcs | ❌ | ✅ | ❌ | KERNEL GAP (documented) |
| Splines | ❌ | ✅ | ❌ | KERNEL GAP (documented) |
| Horizontal constraint | ✅ | ✅ | ✅ | MATCH |
| Vertical constraint | ✅ | ✅ | ✅ | MATCH |
| Coincident | ✅ | ✅ | ✅ | MATCH |
| Tangent | ✅ (simplified) | ✅ | ✅ | MATCH* |
| Parallel | ✅ | ✅ | ✅ | MATCH |
| Perpendicular | ✅ | ✅ | ✅ | MATCH |
| Distance (point-point) | ✅ | ✅ | ✅ | MATCH |
| EqualLength | ✅ | ✅ | ✅ | MATCH |
| FixPoint | ✅ | ✅ | ✅ | MATCH |
| EdgeHorizontal | ✅ | ✅ | ✅ | MATCH |
| EdgeVertical | ✅ | ✅ | ✅ | MATCH |
| Angle | ✅ | ✅ | ✅ | MATCH |
| Radius | ✅ | ✅ | ✅ | MATCH |
| Diameter | ✅ | ✅ | ✅ | MATCH |
| Trim/Extend | ❌ | ✅ | ❌ | FRONTEND ONLY |
| Diagnostics | ❌ | ✅ (SolverDiagnostics) | ❌ | FRONTEND ONLY |

* Kernel tangent is simplified (parallel at shared endpoint)

## Reconciliation Tasks — STATUS

### 1. Circle Support in IPC Bridge (HIGH PRIORITY) — ✅ **COMPLETED**
The kernel supports circles with Radius/Diameter constraints. The IPC bridge now converts circle segments.

**Files modified:**
- `apps/desktop/src/domain/sketch.ts` — Added `SketchSolverCircle` type, circle conversion in `canvasDocToSolveRequest`, synthetic rim point generation
- `apps/desktop/src-tauri/src/commands/sketch.rs` — Added `circles` field to `SketchSolveInput`, call `solver.add_circle()` before solving
- `apps/desktop/src/domain/sketch.test.ts` — Added 2 tests for circle radius/diameter conversion (14 total tests passing)

### 2. Arc Support in Kernel (MEDIUM PRIORITY) — 📋 **DOCUMENTED AS GAP**
Frontend has arcs, kernel doesn't. Documented as known gap. Options for future:
- Add arc support to kernel (SketchArc struct + Angle constraints for arcs)
- Document as frontend-only with kernel fallback to circle approximation

### 3. Spline Support Decision (LOW PRIORITY) — 📋 **DOCUMENTED AS GAP**
Frontend has splines, neither kernel nor IPC bridge handles them. Documented as future work.

### 4. Constraint Semantics Alignment (HIGH PRIORITY) — 📋 **DOCUMENTED AS GAP**
- Kernel's `Tangent` is simplified (parallel at shared endpoint) vs frontend's proper tangent (line-circle distance = radius)
- Need to decide: enhance kernel or document difference

### 5. Diagnostic Parity (MEDIUM PRIORITY) — 📋 **DOCUMENTED AS GAP**
Frontend has `SolverDiagnostics` (under/well/over-constrained analysis). Kernel returns only `SolveResult`. Consider adding diagnostics to kernel.

### 6. Trim/Extend Operations (FRONTEND ONLY) — 📋 **DOCUMENTED AS FRONTEND-ONLY**
These are editing operations, not constraints. Documented as frontend-only.

## Implementation Summary

### Circle IPC Support (Completed)
```typescript
// In canvasDocToSolveRequest:
for (const seg of doc.segments) {
  if (seg.type === "line") { ... }
  else if (seg.type === "circle") {
    const center = pointIdMap.get(seg.center);
    if (center !== undefined) {
      // Create synthetic rim point at radius distance along +X axis
      const rimPointIdx = points.length;
      points.push({ id: rimPointIdx, x: doc.points[center].x + seg.radius, y: doc.points[center].y });
      circles.push({ id: circleIdx, center, rim_point: rimPointIdx });
      edgeIdMap.set(seg.id, circleIdx);
      circleIdx++;
    }
  }
  // Arcs and splines are not yet supported in the kernel solver
}
```

### Test Coverage (UPDATED)

| Layer | Tests | Notes |
|-------|-------|-------|
| Kernel | 6 tests | Rectangle, distance, circle radius, circle diameter, parallel |
| Domain (TS) | 14 tests | 12 original + 2 new circle tests |
| Frontend (Canvas) | 6 tests | Basic rendering, tools |

### Verification Results
- `cargo test -p zylforge-kernel sketch`: **6 passed, 0 failed**
- `npm test -- src/domain/sketch.test.ts`: **14 passed, 0 failed**
- `npm test -- src/components/engineering/SketchCanvas.test.tsx`: **6 passed, 0 failed**
- Full workspace: **793 tests passed, 0 failed**

## Remaining Gaps (Documented for Future Work)

1. **Arcs**: Kernel lacks arc support; frontend arcs ignored in IPC bridge
2. **Splines**: No kernel or IPC support
3. **Tangent Semantics**: Kernel uses simplified parallel-at-endpoint; frontend uses proper line-circle distance
4. **Trim/Extend**: Frontend-only editing operations

## Wave B update (2026-09-28) — solver diagnostics are kernel evidence

The Wave-B gate "a displayed fully-constrained state must come from solver
evidence, not heuristics" is now met at the kernel boundary:

- `SketchResult`/`SolveResult` carries `dof` and a `SolverStatus`
  (`fully_constrained` / `under_constrained { dof }` / `over_constrained` /
  `conflicting`).
- `dof` is derived from the RANK of the constraint Jacobian at the solution
  (Gaussian elimination with a relative pivot tolerance over the same
  finite-difference Jacobian the Newton steps use), over free variables only
  (FixPoint-pinned columns excluded). Redundant constraints reduce the rank
  instead of pretending each removes a degree of freedom — the duplicate
  `EdgeHorizontal` test pins DOF 3 where constraint-counting would claim 2.
- `conflicting` is reported when the solver cannot converge with at most
  full-rank equations (contradictory distances test); `over_constrained` when
  the independent-equation count exceeds the free variables.
- IPC: `sketch_solve` returns `dof` + `status` (internally tagged JSON
  `{ "status": "under_constrained", "dof": 3 }`); `domain/sketch.ts` types it
  as `SketchSolverStatus`.
- Kernel tests: 10 passing, including the redundancy and conflicting cases.

Still open (unchanged): arc/spline kernel support, true line-circle tangent
semantics, DOF display in the canvas UI (the IPC now carries the evidence).

## Acceptance Criteria for Reconciliation (UPDATED)

1. ✅ Circle segments in frontend document → kernel SketchCircle + Radius/Diameter constraints
2. ✅ Arc segments documented as known gap (frontend-only)
3. ✅ All 13 constraint types convertible via IPC bridge (circles now included)
4. ✅ Kernel `Tangent` semantics documented as simplified
5. ✅ New integration tests passing for circles (2 new tests)
6. ✅ `cargo test` + `npm test` both green

---

## Next Steps for Full Reconciliation

When ready to address remaining gaps:
1. Add `SketchArc` struct to kernel with start/end/clockwise fields
2. Add arc conversion to IPC bridge (similar to circle pattern)
3. Enhance kernel `Tangent` constraint for proper line-circle tangent
4. Extend `SolveResult` with constraint residuals and DOF status
5. Add kernel tests for arcs, enhanced tangent, diagnostics