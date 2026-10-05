# ZylForge Wave D1.4 — Editing + Sketch Undo Plan: Mutation & Transaction Contract

**Date:** 2026-10-05
**Wave:** D1.4 ONLY — SKETCH-014..021 (Editing) + sketch undo (plan census §2.5).
**Baseline:** `0bf860c` (D1.3 OWNER-ACCEPTED 2026-10-05).
**Authorization basis:** ratified Q2 §4.1 — D1.4 = "Editing (trim/extend/split/
offset/mirror/transforms/patterns/sketch fillet)".

---

## 1. Canonical scope table (from the registry + Q2 §4.1 — read, not inferred)

| ID | Canonical name | Registry state | Owning layer | Dependencies | Expected surface | Gate evidence required |
|---|---|---|---|---|---|---|
| SKETCH-014 | **Trim** (Trim at intersection) | NOT_IMPLEMENTED (plan §2.4: canvas tools exist, solver-aware editing NOT verified) | kernel `sketch::edit` + SketchCanvas trim tool rerouted through it | SKETCH-001 | kernel `trim_line`; canvas tool calls it via IPC | trimmed endpoint identity survives; re-solve; constraints re-evaluated truthfully |
| SKETCH-015 | **Extend** (Extend to boundary) | NOT_IMPLEMENTED | kernel + canvas tool | SKETCH-001 | kernel `extend_line_to_intersection` | extends to real intersection or refuses with typed evidence |
| SKETCH-016 | **Split** (Split at point) | NOT_IMPLEMENTED | kernel + canvas tool | SKETCH-001 | kernel `split_line` | two halves; edge constraints on the removed edge are dropped WITH typed evidence (never silently) |
| SKETCH-017 | **Offset entities** (Parametric offset chain) | NOT_IMPLEMENTED | kernel + canvas tool | SKETCH-001 | kernel `offset_lines` (+ `Parallel` link) | offset created and linked where mathematically supported; non-lines refused truthfully |
| SKETCH-018 | **Sketch mirror** (Mirror about line) | NOT_IMPLEMENTED | kernel + canvas tool | SKETCH-001; D1.1 arcs | kernel `mirror_entities` | mirrored copies created with correct sweep-sense inversion; ccw invariant preserved |
| SKETCH-019 | **Transform edits** (Move/rotate/scale/copy/stretch) | NOT_IMPLEMENTED | kernel + canvas drag/keys | SKETCH-001 | kernel `move_point`/`translate`/`rotate`/`scale`/`copy_entities` | constraints survive a move via SOLVE, not overwrite; failed edits show truthful evidence |
| SKETCH-020 | **Sketch fillet/chamfer** (Corner treatment) | NOT_IMPLEMENTED | kernel + canvas tool | SKETCH-001; D1.1 arcs + Tangent | kernel `fillet_corner`/`chamfer_corner` | arc+tangent (or chamfer line) replaces the corner; tangent constraints added; corner-point identity preserved |
| SKETCH-021 | **Sketch pattern** (Linear/circular entity pattern) | NOT_IMPLEMENTED | kernel + canvas tool | SKETCH-001 | kernel `pattern_linear`/`pattern_circular` | deterministic instance creation with fresh identity; copying semantics documented |
| — | **Sketch undo/redo** (plan census §2.5; R4) | NOT_IMPLEMENTED | domain `sketchUndo.ts` two-stack (D0 `plan/undo.rs` pattern) | SketchDocument snapshots | undo/redo machinery + canvas UI | exact state restoration; diagnostics recomputed/cleared; D0 geometry stack untouched (R4) |

## 2. Architecture findings (mandate §2)

- **Editing currently mutates B — frontend-only canvas state.** `SketchCanvas`
  holds `doc` in React state (`updateDoc`); the kernel is stateless per
  `sketch_solve`/`sketch_probe_constraint` call. The kernel `SketchSolver` is
  rebuilt from the request every time; the canvas document (string-ID keyed
  JSON in the project envelope) is the persistent source of truth (frozen
  plan §3.6).
- **Entity identity:** canvas = stable random string ids (`newId()`); kernel =
  positional `PointId(i)` (canvas point order) and `EdgeId` = one shared
  counter across lines/circles/arcs in document order, skipping splines and
  degenerate arcs. The bridge `canvasDocToSolveRequest` returns its own
  `pointIds`/`edgeIds` maps (D1.2), so the mapping is deterministic and
  single-sourced.
- **No drag-move, no delete, no undo exists.** Selection is a single entity
  (`selectedEntity`, points only). Trim/extend are frontend-only helpers
  mutating the document without kernel validation.
- **D0 undo:** kernel `plan/undo.rs` `UndoRedoStack` — two bounded
  `VecDeque` stacks, snapshot-before-mutation, redo cleared on new op,
  INV-1..13 documented. It snapshots `GeometryDocument`+`Model` (the feature
  tree), NOT the sketch. **R4 (frozen plan): sketch-scoped undo must not
  corrupt the D0 geometry undo stack.**
- **D1.3 diagnostics invalidation already works:** any document change other
  than the solve's own returned document clears `kernelDiagnostics`
  (SketchScreen doc-identity mechanism) — evidence is recomputed at the next
  solve or absent. This is exactly mandate §6's requirement and will not be
  rebuilt.
- **solve-after-edit behaviour:** the "Solve" path already applies the
  kernel's solved positions back over the canvas document (SketchScreen). It
  is the template for edit → solve → render.

## 3. Mutation contract (mandate §11, documented deliberate difference)

The idealised flow (kernel-owned document mutation) does not match the
existing accepted architecture, in which the canvas document is the persistent
artifact and the kernel is a stateless analysis/mutation engine. D1.4 keeps
that architecture and closes the truthfulness gap by moving EDITING DECISIONS
into the kernel:

```
USER INTENT (tool/drag/delete)
→ domain: doc → kernel representation (bridge maps, single-sourced)
→ IPC sketch_edit
→ KERNEL EDITING PRIMITIVE (validation + cascade contract + typed outcome)
→ outcome evidence (removed/created entities, dropped constraints, refusals)
→ domain: the SAME transformation applied to the canvas document via the
   bridge maps (kernel decides; TS applies — no duplicated business logic)
→ solve/analysis (existing sketch_solve)
→ recomputed kernel evidence → IPC → UI
```

Justification of truthfulness: every semantic decision (what a deletion
cascades to, whether a split drops a constraint, whether an offset is
possible) is made by the kernel and returned as typed evidence; TypeScript
only replays the kernel's decision into the document that the kernel cannot
own (it is a canvas type). No second editing model is created; the kernel
cannot be bypassed because the canvas no longer contains editing logic —
its frontend-only trim/extend helpers are replaced by the IPC path.

## 4. ID / referential-integrity contract (mandate §3)

- **PointId/EdgeId stability:** non-destructive edits (move, trim, extend,
  transform) NEVER change any id. Deletion removes ids. Creation allocates
  fresh ids (kernel allocates `PointId`/`EdgeId`; the domain allocates fresh
  random string ids and records the mapping in the outcome).
- **Constraints reference ids, never indices:** the canvas document already
  references string ids, so a document-order change cannot retarget anything.
  On the kernel side, edits never reorder existing entities before resolving
  references; the bridge maps are built per call, so no stale index can
  outlive a call.
- **Arc identity:** `center/start/end` point ids and `ccw` are preserved by
  every non-destructive edit. Mirror INVERTS `ccw` (a reflection reverses
  sweep sense) — that inversion is part of mirror's explicit contract and
  keeps `canvas.clockwise == !kernel.ccw` true on both sides.
- **Circle semantics:** the canvas stores `radius: number`; the kernel stores
  center+rim and derives radius. Edits move the CENTER point; radius changes
  only through a `Radius`/`Diameter` constraint solve. Circle copies allocate
  a fresh rim point.
- **Dimensions:** dimension constraints are constraints; they follow the same
  rules (survive reference-preserving edits, dropped with evidence if their
  target is removed, never silently retargeted).
- **Inference/conflict evidence:** creation tools that emit inference
  (rectangle) keep emitting it; evidence attaches to the created transaction.
- **Solver diagnostics:** any edit invalidates diagnostics (existing
  doc-identity mechanism); they are recomputed by the next solve. Undo/redo
  restores documents, never diagnostics.
- **Persistence/replay:** the document schema is unchanged; new editing ops
  are state transitions of the same document, so pre-D1.4 documents load
  unchanged and post-edit documents round-trip through the existing
  persistence.

## 5. Deletion contract (mandate §4) — kernel-owned, typed

`SketchSolver::delete_entity(EntityRef)` → `Result<SketchDeletion, SketchEditError>`:

- **Delete an EDGE (line/circle/arc):** removes the edge; removes every
  constraint referencing it (LISTED in `removed_constraints` — never silent);
  then collects now-unreferenced points (referenced by no remaining edge /
  circle / arc) and removes them with the constraints that referenced those
  points (all LISTED). The cascade is the EXPLICIT CONTRACT, returned in the
  outcome; the UI renders what was removed.
- **Delete a POINT:** refused with `SketchEditError::DependentGeometry`
  (listing the referencing entities) unless nothing references it; a fully
  unreferenced point is removed with its constraints (listed).
- **Splines:** canvas-side deletion is allowed (the kernel never represented
  them); kernel-side deletion of an edge id that resolves to nothing is
  `UnknownEntity`.
- No dangling reference can survive: the cascade pass is transitive and the
  outcome is complete. Frontend disappearance without the kernel outcome is
  impossible because the canvas no longer performs deletions itself.

## 6. Move/edit semantics (mandate §5)

- **DIRECT GEOMETRY EDIT** (drag, trim, extend, transform) = kernel-validated
  raw position mutation + IMMEDIATE re-solve through the existing solve path;
  the UI renders the SOLVER-PRODUCED geometry. A drag of a FixPoint-pinned
  point "does not take": the solve restores the pinned position and the
  evidence shows the pinned state. That snap is the solver's output — the
  explicitly documented behaviour, not a hidden overwrite.
- **CONSTRAINT-DRIVEN SOLVE** is the same solve path; the distinction is only
  which interaction initiated it. Both end in kernel evidence.
- Kernel validates move inputs (`UnknownPoint`, non-finite refusal
  `NonFiniteCoordinate`) BEFORE mutating; a refused edit leaves the document
  unchanged and surfaces typed evidence.

## 7. Undo transaction model (mandate §6, §7)

- **Stack:** domain `sketchUndo.ts` — the D0 two-stack pattern (bounded 50,
  snapshot-before-mutation, redo cleared on new transaction, atomic restore,
  monotonic frame ids) holding snapshots of THE SketchDocument (the same
  artifact, not a second document model — satisfying the §17 stop condition).
  **R4 satisfied:** a separate stack from D0's geometry undo stack; neither
  reads nor writes the other.
- **Transaction boundaries** (one undo step each): a complete drag gesture
  (snapshot at pointer-down, NOT per pointer-move event); one delete; one
  constraint application (already transactional through the D1.2 prevention
  path); one creation gesture (line/rectangle/arc/circle/point — including
  the rectangle's inferred constraints, which are part of the same creation
  transaction); one tool edit (trim/extend/split/offset/mirror/fillet/
  pattern/transform — each toolbar action is one transaction).
- **Undo/redo restore the document exactly** (JSON-equal snapshots). The
  restored document is a NEW object, so the existing diagnostics-invalidation
  mechanism clears stale D1.3 evidence automatically; no diagnostic field is
  ever snapshotted or restored.
- **Redo invalidation:** a new edit after undo clears the redo branch (D0
  INV-2). Empty-stack undo/redo are typed no-ops, never exceptions.

## 8. Stop-condition check (mandate §17)

- Identity semantics unchanged (string ids stable; kernel ids per-call) — no
  stop. Delete semantics fully typed, no silent dangling — no stop. Undo
  snapshots THE document (no second model) — no stop. Persistence is
  schema-unchanged JSON round trip — deterministic — no stop. No D1.1/D1.2/D1.3
  contract is broken (arc ccw inversion under mirror is the mirror contract,
  not a change to D1.1 semantics). Sketch undo is a separate stack (R4) — no
  conflict with application undo. Registry scope matches the authorization —
  no stop.
