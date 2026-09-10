# Undo/Redo Architecture Decision Record — REVISED

**Status:** PROPOSED — architecture investigation only; no implementation
**Date:** 2026-09-10 (revised: two-stack correction, snapshot boundary, invariants)
**Context:** P1-1 Pre-Implementation Architecture Gate, Task C
**Supersedes:** First draft (2026-09-10)

---

## 0. Corrections From Review

The first draft contained five contradictions identified in the P1-1 gate review:

| # | Contradiction | Resolution |
|---|---|---|
| 1 | Redo proposed as re-plan/re-approve/re-execute, but the ADR rejected replay as non-byte-identical | Redo is now **state navigation** (restore a previously accepted snapshot), not re-execution |
| 2 | ShapeData called both "derived" and "byte-identical after restore" | Snapshot boundary precisely defined: authoritative fields are serialized; derived fields are recomputed |
| 3 | Undo stack called "audit trail" but also "session-scoped" | Durable provenance and volatile undo history are now **separate subsystems** |
| 4 | Roadmap says "redo: restore the undone snapshot" while ADR says "re-plan/re-approve" | All documents now agree on two-stack navigation semantics |
| 5 | No state-machine invariants | Full state machine defined below |

---

## 1. Two Distinct Operations

The revised design separates **state navigation** from **new modelling operations**:

```
UNDO  = state navigation  (restore a previously accepted snapshot)
REDO  = state navigation  (restore a previously accepted snapshot)

REPEAT / REAPPLY = new modelling operation (plan → approve → execute)
AI REAPPLY       = new modelling operation (plan → approve → execute)
```

Only the latter two require fresh plan/approval/execution through the HMAC gate.
Undo and Redo never invoke OCCT, never generate new plan IDs, and never require
re-approval. They restore states the user already caused to exist and already
approved.

This eliminates the first-draft contradiction where redo depended on
non-byte-identical OCCT replay while simultaneously rejecting replay-based
architectures for that same reason.

---

## 2. State Categories That Must Survive Undo/Redo

### 2.1 Geometry Document (`GeometryDocument`)

| Field | Type | Snapshot behaviour |
|---|---|---|
| `bodies` | `Vec<DocumentBody>` | **AUTHORITATIVE — serialized in full** |
| `active_body_id` | `Option<String>` | **AUTHORITATIVE — serialized** |

### 2.2 Document Body (`DocumentBody`)

| Field | Type | Snapshot behaviour |
|---|---|---|
| `id` | `String` | **AUTHORITATIVE — serialized** |
| `label` | `String` | **AUTHORITATIVE — serialized** |
| `step_bytes` | `Vec<u8>` | **AUTHORITATIVE — serialized** (STEP AP214 B-Rep, 10–500 KB per body) |
| `shape` | `ShapeData` | **PARTIALLY AUTHORITATIVE** — see §2.3 |
| `feature_id` | `Option<String>` | **AUTHORITATIVE — serialized** (link to parametric feature) |
| `topology_digest` | `String` | **AUTHORITATIVE — serialized** (SHA-256 over stable topology descriptors) |

### 2.3 ShapeData Boundary (Precisely Defined)

The `ShapeData` struct (`geometry/isolated_parser.rs:99`) contains both
authoritative and derived fields. The snapshot serializes **only the
authoritative fields**:

| Field | Type | Authoritative? | Snapshot? | Reason |
|---|---|---|---|---|
| `volume_mm3` | `f64` | ✅ Yes | ✅ Serialized | Measured by OCCT; deterministic from STEP B-Rep |
| `area_mm2` | `f64` | ✅ Yes | ✅ Serialized | Measured by OCCT; deterministic from STEP B-Rep |
| `center_mm` | `[f64; 3]` | ✅ Yes | ✅ Serialized | Measured by OCCT; deterministic from STEP B-Rep |
| `bounding_box_mm` | `[f64; 6]` | ✅ Yes | ✅ Serialized | Measured by OCCT; deterministic from STEP B-Rep |
| `is_watertight` | `bool` | ✅ Yes | ✅ Serialized | Measured by OCCT; deterministic from STEP B-Rep |
| `face_count` | `usize` | ✅ Yes | ✅ Serialized | Derived from `faces.len()` but cheap to include |
| `edge_count` | `usize` | ✅ Yes | ✅ Serialized | Derived from `edges.len()` but cheap to include |
| `faces` | `Vec<FaceData>` | ✅ Yes | ✅ Serialized | Topology identity (IDs, edge_keys); needed for face resolution |
| `edges` | `Vec<EdgeData>` | ✅ Yes | ✅ Serialized | Topology identity (IDs, endpoints, lengths); needed for face resolution |
| `mesh` | `MeshData` | ❌ No | ❌ **Excluded** | Tessellation is display-only; recomputed on demand from STEP B-Rep |
| `topology` | `Option<TopologyEvidence>` | ❌ No | ❌ **Excluded** | Summary evidence; recomputed from faces/edges |
| `source_file` | `String` | ✅ Yes | ✅ Serialized | Provenance: which STEP file produced this shape |

**Snapshot boundary for ShapeData:** volume, area, center, bounding_box,
is_watertight, face_count, edge_count, faces, edges, source_file. Mesh and
topology evidence are recomputed on demand.

This resolves the second-draft contradiction: the snapshot provides byte-identical
restoration of all authoritative fields, while derived fields (mesh tessellation,
topology evidence) are recomputed. The user never sees mesh data in the undo
stack; it is a display concern.

### 2.4 Parametric Model (`Model`)

| Field | Type | Snapshot behaviour |
|---|---|---|
| `id` | `ModelId` | **AUTHORITATIVE — serialized** |
| `parameters` | `Vec<Parameter>` | **AUTHORITATIVE — serialized** |
| `features` | `Vec<Feature>` | **AUTHORITATIVE — serialized** (includes inputs, source_refs, provenance, state) |
| `imports` | `Vec<ModelImport>` | **AUTHORITATIVE — serialized** |

### 2.5 Feature Graph Dependencies

Each `Feature` carries:
- `inputs: Vec<FeatureInput>` — upstream feature references
- `source_refs: Vec<EntityRef>` — consumed topology entities
- `generated_refs: DerivedTopologySummary` — count + digest of produced entities
- `state: FeatureState` — `Authored | Valid | Invalid | Suppressed`
- `error: Option<FeatureError>` — validation error if any

The dependency graph is implicit in the `inputs` fields. **All feature fields
are authoritative and serialized.** After undo, downstream features may reference
geometry that no longer exists — §6 defines the invalidation invariant.

### 2.6 Approval Tokens (`ApprovalToken`) — NOT in Snapshot

| Field | Type | Snapshot behaviour |
|---|---|---|
| `plan_id` | `String` | ❌ **Excluded** — session-scoped, expires, HMAC key is process-local |
| `source_intent_hash` | `String` | ❌ **Excluded** — same reason |
| `geometry_params_hash` | `String` | ❌ **Excluded** — same reason |
| `timestamp` | `u64` | ❌ **Excluded** |
| `expiration` | `u64` | ❌ **Excluded** |
| `signature` | `String` | ❌ **Excluded** |

Approval tokens are process-local (the HMAC key in `ApprovalAuthority` is
generated per process and never serialised). They expire. Undo/Redo does not
authorize new geometry — it navigates between states that were already approved.
No token is needed for state navigation.

### 2.7 Provenance — Durable vs. Volatile

**Critical design decision:** Durable provenance (audit trail) and volatile
undo history are **separate subsystems**.

| Subsystem | Scope | Storage | Survives restart? | Purpose |
|---|---|---|---|---|
| **Audit log** | Durable | `decision::log::AuditChain` (HMAC-keyed, append-only) | ✅ Yes | Institutional compliance, forensics, ISO 3834 traceability |
| **Undo stack** | Volatile | In-memory `VecDeque<UndoFrame>` | ❌ No | UX: Ctrl+Z / Ctrl+Y navigation |

The undo stack is NOT an audit trail. It is a UI convenience that lets the user
navigate between previously accepted states within a single session. Closing the
application clears the undo history (the `ApprovalAuthority` key is
process-local anyway).

The audit chain (`decision/log.rs`) already records every executed operation with
HMAC-keyed integrity. That is the durable provenance. The undo stack does not
duplicate or replace it.

### 2.8 Revision Context — NOT in Snapshot

`RevisionContext` provides linear revision ancestry (`parent_revision` chain)
with a content-addressed `model_fingerprint`. After undo, the revision context
is **not restored** — it is **extended**. Undoing produces a new revision that
references the restored state. The revision chain is append-only.

### 2.9 Derived Verification State — NOT in Snapshot

`DerivedVerificationState` contains measured facts (volume, area, edge counts)
tied to a `model_fingerprint`. This is explicitly **not** authoritative — it is
derived from geometry. After undo/redo, verification state is **recomputed on
demand**, not restored from a checkpoint.

### 2.10 Summary: Snapshot Contents

```
UndoFrame {
    // ── AUTHORITATIVE (serialized) ──
    geometry_document: GeometryDocument,  // bodies + active_body_id
    model: Option<Model>,                 // parametric features + parameters
    frame_id: u64,                        // monotonic counter
    trigger_description: String,          // human-readable: "fillet r=5 on edges [1,2,3]"
    created_at: String,                   // ISO-8601

    // ── EXCLUDED (derived, recomputed on demand) ──
    // mesh tessellation          → reparse from step_bytes
    // topology evidence          → recompute from faces/edges
    // approval tokens            → process-local, expire
    // verification state         → recompute from geometry
    // revision context           → extend, don't restore
}
```

---

## 3. Two-Stack Architecture

The undo/redo system uses a conventional two-stack state-history architecture:

```
                   MUTATING OPERATION
                          │
                          ▼
                 capture current state
                          │
                          ▼
                   ┌─────────────┐
                   │ undo stack  │
                   └─────────────┘
                          │
                          ▼
                 execute approved op
                          │
                          ▼
                    current state

UNDO
current ───────────────► redo stack
previous undo frame ───► current

REDO
current ───────────────► undo stack
next redo frame ───────► current
```

**Critical invariant:** Any **new modelling operation after Undo clears the
redo branch.** The redo stack is discarded because the new operation creates a
divergent history. This is standard behaviour in every professional CAD tool
(SolidWorks, Fusion 360, FreeCAD).

### 3.1 Operation Semantics

| Operation | What happens | HMAC gate? | OCCT invoked? |
|---|---|---|---|
| **Undo** | Pop undo stack → push current state to redo stack → restore popped frame | ❌ No | ❌ No |
| **Redo** | Pop redo stack → push current state to undo stack → restore popped frame | ❌ No | ❌ No |
| **New operation** | Push current state to undo stack → clear redo stack → plan → approve → execute | ✅ Yes | ✅ Yes |
| **Repeat** | Same as new operation (re-plan from same request, fresh approval) | ✅ Yes | ✅ Yes |
| **AI Reapply** | Same as new operation (AI generates new plan, fresh approval) | ✅ Yes | ✅ Yes |

### 3.2 Why Redo Does Not Require Re-Approval

The user's review correctly identifies the key insight: **undo/redo navigation
is not authorizing new geometry.** The user already approved the states on the
undo/redo stacks. Moving between them is navigation, not creation.

The HMAC approval gate protects against:
- Unauthorized geometry creation (a new box, a new boolean cut)
- Parameter injection (AI proposing dimensions the user didn't approve)
- Replay attacks (re-submitting a previously approved plan against different state)

None of these apply to undo/redo. The states on the stacks were already created
through the gate. Restoring them is a read-like operation on the application
state.

**However:** if the threat model includes an attacker who can inject into the
undo/redo stack (e.g., by manipulating memory), then a weaker integrity check
(frame hash verification) could be added without requiring full re-approval.
This is a future security hardening decision, not a v1 requirement.

---

## 4. Approaches Compared (Revised)

### Approach A: Whole-Document Canonical Snapshots — RECOMMENDED

**Mechanism:** Two bounded `VecDeque<UndoFrame>` stacks. Each frame contains
the full authoritative state (§2.10). Undo/redo swap frames between stacks.

| Aspect | Assessment |
|---|---|
| **Simplicity** | ★★★★★ — trivial to implement; just serialise and restore |
| **Correctness** | ★★★★★ — perfect fidelity for all authoritative fields |
| **Storage cost** | ★★☆☆☆ — STEP bytes dominate; 50 operations ≈ 5–25 MB |
| **Performance** | ★★★★☆ — serialisation is fast; no OCCT invocation for undo/redo |
| **Provenance** | ★★★★★ — full state preserved; audit chain is separate |

**Mitigations for storage cost:**
- Bounded stack depth (default 50, configurable per institution)
- Incremental snapshots: store only the diff between consecutive frames
  (investigation needed; deferred to implementation phase)

### Approach B: Command/Event History with Deterministic Replay — REJECTED

**Reason:** v1 output is explicitly NOT byte-identical (documented in
`FINAL_REPORT.md` Section M). OCCT internal IDs, mesh tessellation, and
floating-point ordering can vary across runs. This approach **cannot work**
until byte-identical replay is guaranteed.

### Approach C: Hybrid Checkpoint + Operation Log — REJECTED

**Reason:** Still requires deterministic replay for the log segments. If we're
going to snapshot anyway, the added complexity of the log is not justified.

### Approach D: STEP Geometry + Metadata (Geometry-Only Undo) — REJECTED

**Reason:** ZylForge's authoritative document contains considerably more than
geometry. Splitting undo into two independent tracks (geometry vs. model) creates
a consistency hazard.

---

## 5. State-Machine Invariants

### 5.1 State Diagram

```
                    ┌─────────────┐
                    │   INITIAL   │
                    │ (empty doc) │
                    └──────┬──────┘
                           │ new operation (approved)
                           ▼
                    ┌─────────────┐
                    │   CURRENT   │◄─────────────────────┐
                    │             │                       │
                    └──────┬──────┘                       │
                           │                              │
              ┌────────────┼────────────┐                 │
              │            │            │                 │
              ▼            ▼            ▼                 │
         ┌────────┐  ┌────────┐  ┌──────────┐            │
         │  UNDO  │  │  REDO  │  │ NEW OP   │            │
         │ (nav)  │  │ (nav)  │  │ (mutate) │            │
         └───┬────┘  └───┬────┘  └────┬─────┘            │
             │            │            │                   │
             ▼            ▼            ▼                   │
         ┌────────────────────────────────────┐            │
         │           CURRENT (updated)        │────────────┘
         └────────────────────────────────────┘
```

### 5.2 Invariants

| ID | Invariant | Enforcement |
|---|---|---|
| **INV-1** | `undo_stack.len() ≤ MAX_HISTORY_DEPTH` | Push evicts oldest frame when full |
| **INV-2** | `redo_stack` is empty after any new (non-navigation) operation | New operation clears redo stack |
| **INV-3** | `undo` on empty stack is a no-op (returns error, not panic) | Guard at entry |
| **INV-4** | `redo` on empty stack is a no-op (returns error, not panic) | Guard at entry |
| **INV-5** | Restored frame's `geometry_document.bodies` is byte-identical to original | JSON serde round-trip; no OCCT re-execution |
| **INV-6** | Restored frame's `model.features` preserves all fields including provenance | Full serde round-trip |
| **INV-7** | After undo, downstream features referencing removed geometry are marked `Invalid` | Feature graph invalidation pass after restore |
| **INV-8** | After redo, feature states are restored exactly (no re-validation) | Frame contains feature states |
| **INV-9** | Failed undo/redo (e.g. serde error) leaves current state unchanged | Atomic swap: prepare new state, then assign |
| **INV-10** | Save/reopen preserves all authoritative fields; undo stack is NOT persisted | Save serialises `GeometryDocument` + `Model`; undo stack is session-scoped |
| **INV-11** | History-depth eviction removes the oldest undo frame, not the newest | `VecDeque` pop_front |
| **INV-12** | Audit chain is append-only; undo does not delete audit entries | Separate subsystems |
| **INV-13** | Approval tokens are never in snapshots | Excluded by definition (§2.6) |

### 5.3 Edge Cases

| Scenario | Behaviour |
|---|---|
| **Undo after save** | Normal undo; save does not affect undo stack |
| **Redo after save** | Normal redo; save does not affect redo stack |
| **New operation after undo** | Push current to undo, clear redo, execute new op |
| **Undo after failed operation** | Failed op did not push to undo stack; undo restores the state before the failed op |
| **Failed undo (serde error)** | Current state unchanged; error returned to UI |
| **Failed redo (serde error)** | Current state unchanged; error returned to UI |
| **Undo with no parametric model** | Frame's `model` field is `None`; geometry-only undo works |
| **Multiple bodies** | All bodies are in the frame; undo restores all of them |
| **History-depth eviction** | Oldest undo frame discarded; user can no longer undo past that point |
| **Application restart** | Both stacks cleared; undo history is lost (session-scoped) |
| **Save → restart → reopen** | Document restored from file; undo stacks are empty |

---

## 6. Feature Graph Invalidation After Undo

After restoring a snapshot, the feature graph may be inconsistent if the
snapshot was taken mid-session (e.g. a feature was added, then undone, then a
different feature was added). The invalidation pass:

1. For each feature in the restored model, check that all `source_refs`
   (EntityRef) exist in the restored geometry.
2. If any reference is missing, set `feature.state = Invalid` and
   `feature.error = Some(FeatureError::StaleReference)`.
3. Cascade: if feature F depends on an Invalid feature, mark F Invalid too.
4. The user sees a visual indicator (e.g. red highlight) on invalid features.
5. The user can manually trigger re-validation by editing the feature.

This is a **derived-state computation** that runs after restore, not part of
the snapshot.

---

## 7. Implementation Sketch (NOT to be implemented now)

When implementation begins, the work breaks into these layers:

### 7.1 Kernel Layer (`crates/kernel/src/`)

```rust
/// A single point-in-time snapshot of the engineering document.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UndoFrame {
    pub frame_id: u64,
    pub trigger_description: String,
    pub created_at: String,
    pub geometry_document: GeometryDocument,
    pub model: Option<Model>,
}

/// Session-scoped undo/redo state. Not persisted.
pub struct UndoRedoStack {
    undo: VecDeque<UndoFrame>,
    redo: VecDeque<UndoFrame>,
    next_frame_id: u64,
    max_depth: usize,
}
```

### 7.2 IPC Layer (`apps/desktop/src-tauri/src/commands/`)

- `undo_last_operation` → `UndoRedoStack::undo()` → returns restored `GeometryDocument`
- `redo_operation` → `UndoRedoStack::redo()` → returns restored `GeometryDocument`
- New mutating operations call `UndoRedoStack::before_mutation()` to push and clear redo

### 7.3 Frontend Layer (`apps/desktop/src/`)

- Ctrl+Z / Ctrl+Y keybindings
- Undo/Redo buttons in ModellingPanel toolbar
- Disabled state when respective stack is empty
- Visual indicator for invalid features after undo

---

## 8. Open Questions

1. **Stack depth default.** 50 operations? Configurable per institution?
2. **Incremental snapshots.** Store only the diff between frames to reduce
   memory? Investigation deferred to implementation.
3. **Weak integrity check on undo/redo frames.** If the threat model requires
   it, hash each frame and verify before restore. Not a v1 requirement.
4. **Undo of undo.** Standard two-stack already supports this (undo pushes to
   redo; redo pushes to undo). No special handling needed.

---

## 9. Decision

**Approach A: Whole-Document Canonical Snapshots with Two-Stack Navigation** is
the recommended architecture.

**Key design decisions:**
- Undo and Redo are **state navigation** (restore previously accepted snapshots)
- Repeat/Reapply are **new modelling operations** (plan → approve → execute)
- Durable provenance lives in the **audit chain** (separate subsystem)
- Volatile undo history lives in the **undo/redo stack** (session-scoped)
- Mesh tessellation, topology evidence, approval tokens, verification state,
  and revision context are **excluded** from snapshots (derived or session-local)
- New operation after undo **clears the redo branch** (standard CAD behaviour)

**Next step:** After this ADR is accepted, implementation may begin with the
`UndoRedoStack` struct and snapshot capture. No production code until the gate
reviewer approves the revised ADR.
