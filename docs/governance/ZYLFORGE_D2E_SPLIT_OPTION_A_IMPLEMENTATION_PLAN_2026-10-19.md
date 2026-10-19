# ZylForge D2 Vertical E — Split Body: Revised Design Plan

**Date:** 2026-10-19 (revised from the initial Option A map after architectural review)
**Status:** DESIGN DOCUMENT — awaiting owner approval. No source changes.
**Approved direction:** Option A — primary + secondary bodies with roles.
**This revision resolves:** body identity, geometric contract, atomicity, downstream
resolution, persistence compatibility, determinism, and lifecycle — the eight areas the
advisor identified.

---

## 1. Verified current architecture

### 1.1 Body identity

`DocumentBody.id: String` is minted by `next_body_id()` as `"body_{count + 1}"` — a
sequential counter. Deterministic given the same operation sequence. Bodies are stored in
`GeometryDocument.bodies: Vec<DocumentBody>`.

`DocumentBody.feature_id: Option<String>` links a body to its producing feature. Downstream
operations resolve a target body via:

```rust
doc.bodies.iter().find(|b| b.feature_id.as_deref() == Some(target_feature))
```

This finds the **first** match. After a split producing two bodies with the same
`feature_id`, the second piece would be unreachable via this lookup.

### 1.2 FeatureInput (dependency tracking)

`Feature { inputs: Vec<FeatureInput> }` where `FeatureInput { source_feature: FeatureId,
slot: String }`. The `derive_dependencies` function extracts edges from these, and
`deterministic_order` runs Kahn's algorithm using `(authored_index, id)` as the tie-break.
A feature is **blocked** when any transitive input is suppressed.

### 1.3 Regeneration path (single-body assumption)

`replay_modelling_operation(operation, doc) -> KernelResult<(ShapeData, Vec<u8>)>` returns
exactly one shape + STEP bytes. The caller stamps one `DocumentBody` with
`feature_id = Some(feature_id)` and calls `doc.set_active(body)`. This single-body return
type is the architectural constraint.

### 1.4 serde / schema compatibility

`DocumentBody` uses `#[derive(Serialize, Deserialize)]` **without** `deny_unknown_fields` —
adding a new `#[serde(default)]` field is backward-compatible (old JSON parses, new field
absent = default). The `ApprovedOperation` IPC boundary **does** use `deny_unknown_fields`,
but split does not add fields to `ApprovedOperation`.

`authored_index` is serialized in the v3 JSON (`serde_v3.rs:104`) and deserialized at
`serde_v3.rs:484` — it survives save/reopen. A re-sequenced set of indices therefore
persists correctly.

---

## 2. The eight design decisions (resolved)

### Decision 1 — Body identity: introduce `body_key`, keep `feature_id` as the group link

**Problem:** both split outputs share `feature_id`; the existing `.find()` returns only the
first, silently hiding the second.

**Resolution:** add a deterministic `body_key: String` to `DocumentBody`. The key is
`"{feature_id}:{role}"` — e.g. `"f-split:piece_a"`. For existing single-body features, the
key is just the `feature_id` (role defaults to `"primary"`, not appended for brevity).

| DocumentBody field | Role in the identity model |
|---|---|
| `id: String` | Worker-slot tracking (transient, unchanged) |
| `feature_id: Option<String>` | Group link: which feature produced this body |
| `body_key: String` | **NEW** — unique within the document, deterministic, persisted |
| `produced_by_role: Option<String>` | **NEW** — `"primary"`, `"piece_a"`, `"piece_b"` |

**Downstream resolution:** `FeatureInput.source_feature` is widened from `FeatureId` to a
`BodyRef` enum:

```rust
pub enum BodyRef {
    ByFeature(FeatureId),          // resolves to the first body with this feature_id (backward compat)
    ByKey(String),                 // resolves to the body with this exact body_key
}
```

A downstream boolean targeting the second split piece uses `BodyRef::ByKey("f-split:piece_b")`.
A downstream boolean targeting an ordinary feature uses `BodyRef::ByFeature(f-plate)` —
identical to today. `derive_dependencies` extracts the `FeatureId` from either variant so the
dependency graph is unchanged.

**Not doing in this iteration:** persistent globally-unique body UUIDs (that is Option C
territory). `body_key` is a document-scoped string, deterministic from the feature id + role.

### Decision 2 — Geometric contract

**Inputs:**
- `target_feature: String` — the feature to split.
- `plane_origin: [f64; 3]` — a point on the splitting plane.
- `plane_normal: [f64; 3]` — the plane normal (must be non-zero, finite).

**Algorithm:**
1. Compute the target body's bounding box from `ShapeData.mesh.bounds_mm`.
2. Build a tool box centred on `plane_origin`, oriented by `plane_normal`, with dimensions
   = bounding-box extent × 3 in each axis (guaranteed to fully contain the target).
3. Boolean-intersect: tool ∩ target = piece on the positive-normal side.
4. Boolean-subtract: target − piece = piece on the negative-normal side.

**Geometric invariants (tested):**
- piece_a.volume + piece_b.volume ≈ target.volume (within OCCT tolerance).
- Both pieces are watertight (OCCT boolean validity check).
- Neither piece is the zero solid (volume > tolerance).
- The plane does not pass tangent to the target (if it does, one piece is degenerate —
  this is a typed refusal, not a silent pass-through).

**Typed failures:**
- `SPLIT_PLANE_NONINTERSECTING`: the plane does not intersect the target (no cut possible).
- `SPLIT_DEGENERATE_PIECE`: one piece has zero volume (tangent plane).
- `SPLIT_PLANE_INVALID`: non-finite or zero-length normal.
- `SPLIT_TARGET_MISSING`: the target body is not in the document.

**Not doing:** multi-piece splits (three or more disconnected solids). If OCCT's cut
produces more than two pieces, the extra pieces are recorded in an honest note but not
tracked as separate document bodies.

### Decision 3 — Atomic regeneration

**Problem:** if the intersect succeeds but the subtract fails, the document must not contain
a partial split.

**Resolution:** both pieces are computed inside the existing
`replay_modelling_operation` closure, which already has the all-or-nothing pattern:
if any step fails, the closure returns an error, the caller does NOT mutate the document,
and the scratch directory (with the partial STEP files) is cleaned up by `Drop`.
The document is only mutated after the closure returns `Ok`.

**Proof:** the existing `ReplayScratch::drop` implementation (line ~1746 of plan/mod.rs)
removes the scratch directory on scope exit. The document mutation happens at
`doc.set_active(body)` which is only reached if the closure returned `Ok(shape)`.

### Decision 4 — Downstream resolution

`FeatureInput` gains an optional `body_key: Option<String>` field (`#[serde(default)]`).
When present, body resolution first filters `doc.bodies` by `body_key == body_key`, then
falls back to `feature_id` matching (backward compat for existing documents that have no
`body_key`). When absent, resolution is unchanged (first match by `feature_id`).

This means a downstream feature can explicitly target `"f-split:piece_b"` by setting
`body_key = "f-split:piece_b"` in its FeatureInput. Without it, the resolution would
silently pick the first matching body — the ambiguity the advisor correctly identified.

**Suppression cascade:** suppressing the split feature blocks both pieces (they share the
same `feature_id` in `feature.inputs[]`). A downstream feature targeting `piece_b` via
`body_key` is also blocked because the split feature is its transitive dependency. This is
the existing cascade semantics — no change needed.

### Decision 5 — Persistence

- `body_key` and `produced_by_role` are `#[serde(default)]` — old documents parse
  unchanged (fields absent = defaults).
- The `FeatureInput.body_key` field is `#[serde(default)]` — same.
- **Compatibility matrix tested:**
  - Old document → new binary: parses (unknown fields ignored by serde_json's default
    behaviour for structs without `deny_unknown_fields`).
  - New document → new binary → save → reopen: body_key and role survive (serde
    round-trip, tested).
  - New document with split → save → reopen: both bodies present with their roles.
- Older binaries reading newer documents: serde_json by default **ignores unknown fields**
  during deserialization, so an old binary reading a document with `body_key` would drop
  that field — the body would still load but without its role tag. This is the honest
  limitation; it is the standard forward-compatibility trade-off.

### Decision 6 — Determinism (separated into two guarantees)

- **Geometric determinism:** repeated `build_plan` + replay with the same inputs produces
  shapes whose volumes, bounding boxes, and topology counts match within OCCT tolerance.
  Tested by comparing `ShapeData` fields across two runs.
- **Serialization determinism:** NOT guaranteed at the byte level (OCCT STEP output
  contains timestamps and internal entity ordering that may vary). The existing pipeline
  serializes to STEP for persistence and re-imports for the next operation — the geometry
  is equivalent even if the bytes differ. The fingerprint is computed from the model
  definition (authored parameters + kinds), not from STEP bytes, so it IS deterministic.

### Decision 7 — Lifecycle (undo, redo, suppression, failure)

- **Undo/redo:** the existing undo stack snapshots the full document (all bodies). A split
  undo restores the pre-split state including the single pre-split body and its STEP bytes.
  No new undo infrastructure needed.
- **Suppression:** suppressing the split feature removes both pieces from the plan's
  evaluable set. Downstream features referencing either piece via `body_key` are blocked
  (the `body_key` contains the split feature's id as a prefix, and the existing
  `depends_on_any` transitively traces through `feature.inputs[]`).
- **Failed regeneration:** the typed error propagates to the feature's `error` field; the
  document retains the last successfully regenerated state.

### Decision 8 — Acceptance criteria (each mapped to a test)

| # | Criterion | Test |
|---|---|---|
| 1 | Split produces two addressable bodies | Kernel: author target + split, build_plan returns 2 bodies in doc after replay |
| 2 | Both survive save/reopen/regeneration | Kernel: serde_v3 round-trip of the split document, build_plan succeeds |
| 3 | Downstream targets either piece | Kernel: RibActive with `body_key` targeting `piece_b` resolves correctly |
| 4 | Roles deterministic | Kernel: two regenerations produce the same role assignment |
| 5 | Invalid references fail typed | Kernel: FeatureInput with nonexistent `body_key` → typed error |
| 6 | Suppression cascade | Kernel: suppress split → downstream blocked (existing pattern) |
| 7 | Undo restores pre-split state | Kernel: undo stack snapshot/restore |
| 8 | Single-body features unaffected | Kernel: existing suite passes unchanged |
| 9 | Old documents parse | Kernel: serde_v3 round-trip without `body_key` / `produced_by_role` |
| 10 | Repeated regeneration is consistent | Kernel: build_plan twice, compare intents |

---

## 3. Implementation phases (approved-scope only)

### Phase 1 — Document + model types (no IPC change)

`DocumentBody` gains `body_key` and `produced_by_role`. `FeatureInput` gains optional
`body_key`. `PlannedOperation` gains `SplitBody`. Tests: serde round-trip, old-doc
compatibility, kernel-only split execution.

### Phase 2 — Kernel execution + validation

`replay_modelling_operation` arm for SplitBody. Target validation, typed geometric
failures. Tests: volume conservation, watertightness, typed failures, downstream
resolution.

### Phase 3 — IPC + frontend

`validate_modelling_operation` arm, ModellingPanel Split tool, domain modelling.ts type +
validation. Tests: IPC validation, frontend integration.

## 4. Files that would change

| File | Nature of change |
|---|---|
| `crates/kernel/src/plan/mod.rs` | DocumentBody fields, PlannedOperation variant, canonical bytes, replay arm, summary, facts, name |
| `crates/kernel/src/model/mod.rs` | FeatureKind::SplitBody, FeatureInput.body_key |
| `crates/kernel/src/model/authoring.rs` | AuthoredParameters::Split, roles, label, kind map, target validation, inputs push |
| `crates/kernel/src/model/regenerate.rs` | Intent arm |
| `crates/kernel/src/model/serde_v3.rs` | Kind names |
| `crates/kernel/src/model/capability.rs` | Ops push + label |
| `apps/desktop/src-tauri/src/commands/geometry.rs` | validate_modelling_operation arm |
| `apps/desktop/src/domain/modelling.ts` | Type + validation + name map |
| `apps/desktop/src/components/engineering/ModellingPanel.tsx` | Split tool UI |

## 5. Unresolved decisions (for the owner)

1. **SplitFace (PART-029):** defer to a follow-up after SplitBody is proven, or implement
   together? SplitFace requires face-level topology identification (the known OCCT
   edge-identity defect territory) and does not produce a new body — different enough from
   SplitBody to warrant its own design pass.
2. **`FeatureInput` widening:** adding `body_key: Option<String>` to `FeatureInput` is a
   serde-compatible change but widens the struct for every feature. The alternative is a
   role prefix convention on `source_feature` (e.g. `"f-split:piece_b"` as a compound
   FeatureId), which avoids the struct change but introduces string parsing into the
   dependency resolution. The explicit field is cleaner; the compound id avoids a schema
   change.
