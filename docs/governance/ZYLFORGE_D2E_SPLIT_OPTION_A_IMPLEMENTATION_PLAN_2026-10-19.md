# ZylForge D2 Vertical E — Split Body: Revised Design Plan (v2)

**Date:** 2026-10-19 (second revision — addresses the advisor's four corrections)
**Status:** DESIGN DOCUMENT — no source changes. Stop and request owner approval before implementation.
**Approved direction:** Option A — primary + secondary bodies with roles. SplitFace (PART-029) DEFERRED.
**Design resolution:** explicit `body_key` field (not compound FeatureId strings). Legacy feature-based references preserved.

---

## 1. Verified current architecture

### 1.1 Document body identity

`DocumentBody.id: String` is minted by `next_body_id()` as `"body_{count + 1}"` — a
sequential counter. `DocumentBody` has NO `deny_unknown_fields`, so adding a
`#[serde(default)]` field is backward-compatible.

Downstream operations resolve a target body by scanning `doc.bodies` for the first entry
whose `feature_id` matches:

```rust
doc.bodies.iter().find(|b| b.feature_id.as_deref() == Some(target_feature))
```

After a split producing two bodies with the same `feature_id`, this lookup returns only
the first match — the second piece becomes unreachable.

### 1.2 FeatureInput (dependency tracking)

`Feature { inputs: Vec<FeatureInput> }` where `FeatureInput { source_feature: FeatureId,
slot: String }`. The `derive_dependencies` function extracts dependency edges from these
inputs, and `deterministic_order` runs Kahn's topological sort using `(authored_index,
FeatureId)` as the deterministic tie-break. A feature is **blocked** when any transitive
input is suppressed.

### 1.3 Regeneration path (single-body assumption)

`replay_modelling_operation(operation, doc) -> KernelResult<(ShapeData, Vec<u8>)>` returns
exactly one shape + STEP bytes. The caller stamps one `DocumentBody` with
`feature_id = Some(feature_id)` and calls `doc.set_active(body)`. This single-body return
type is the architectural constraint that split must work within (or explicitly extend).

### 1.4 serde / schema compatibility

`DocumentBody` uses `#[derive(Serialize, Deserialize)]` **without** `deny_unknown_fields` —
adding a new `#[serde(default)]` field is backward-compatible (old JSON parses with the
new field absent = default value).

`ApprovedOperation` at the IPC boundary **does** use `deny_unknown_fields`, but split does
not add fields to `ApprovedOperation` (the split's parameters are inside
`PlannedOperation::SplitBody`).

`authored_index` is serialized in the v3 JSON (`serde_v3.rs:104`) and deserialized at
`serde_v3.rs:484` — it survives save/reopen.

---

## 2. Design corrections (addressing the advisor's four issues)

### Correction 1 — Exact body resolution: no silent fallback

**Rule:** when a downstream feature provides a `body_key`, that key must resolve to
exactly one body in the document. If it does not, return `BODY_KEY_NOT_FOUND: {key}` —
a typed error. **Never** fall back to feature_id matching after an explicit body_key
lookup fails. Feature_id-based resolution remains available only for features that do
not specify a `body_key` (legacy compatibility).

**Ambiguity detection:** when two bodies share the same `feature_id` and a downstream
feature uses feature_id-based resolution (no `body_key`), the resolver returns
`AMBIGUOUS_BODY_REFERENCE { feature_id }` — the caller must disambiguate.

**Implementation:** `resolve_body(doc, body_key: Option<&str>, feature_id: &str)` — a
single function that replaces the scattered `.find()` calls. Called by the replay arms
and by downstream feature resolution.

### Correction 2 — Legacy body-key initialization: deterministic normalization

**Where:** in `replay_modelling_operation`, after loading the document from persistence
and before any operation executes. The normalization function:

```rust
fn normalize_body_keys(doc: &mut GeometryDocument) {
    for body in &mut doc.bodies {
        if body.body_key.is_empty() {
            // Legacy bodies: derive from feature_id (which is unique per
            // feature in the pre-split world), or from the body id.
            body.body_key = body.feature_id.clone()
                .unwrap_or_else(|| body.id.clone());
        }
    }
}
```

This is called once when a document is loaded (in the replay/execution entry point),
NOT on every deserialization (to keep serde clean). It is deterministic: the same
document always produces the same body_keys. Pre-split features get their `feature_id`
as their key (which is what the existing feature_id-based resolution already finds);
post-split bodies from a previous session get their persisted `body_key`.

**Tests:** missing keys on legacy documents → normalized to feature_id; a document with
explicit body_keys → preserved unchanged; a document with mixed legacy and explicit
keys → each body's key preserved; repeated normalization is idempotent.

### Correction 3 — Geometric construction

**Coordinate frame and plane basis:**

Given `plane_origin: [f64; 3]` and `plane_normal: [f64; 3]` (normalized to unit length):

1. Choose the "least aligned" world axis: the axis whose absolute dot product with the
   normal is smallest. This avoids the degenerate case where the normal is parallel to
   the chosen axis.
2. Compute the plane's tangent: `u = normalize(cross(normal, least_aligned_axis))`.
3. Compute the plane's bitangent: `v = cross(normal, u)`.
4. The tool box is centred at `plane_origin`, with:
   - Half-extent along the normal: `target_bbox_diagonal / 2` (covers the full target
     on both sides of the plane).
   - Half-extent along u and v: `target_bbox_diagonal` each (the box fully contains the
     target's projection onto the plane).

**Proof of coverage:** the target's bounding box has diagonal `D`. The tool box extends
`D/2` along the normal from `plane_origin` in both directions. Any point of the target
is at distance ≤ D/2 from `plane_origin` (because the bounding box contains the target
and the box is centred at the plane origin). The tool box extends D/2 along the normal
from the plane origin, so any target point within D/2 of the plane origin along the
normal is inside the tool box. The u and v half-extents of D each also cover the
target's lateral extent. Therefore, the tool box fully encloses the target volume.

**Tangency detection:** after the intersect, check `piece_a.volume_mm3`. If it is below
an OCCT-specific epsilon (1e-6 mm³), the plane is tangent — return
`SPLIT_DEGENERATE_PIECE` without mutating the document.

**Multiple disconnected solids:** OCCT's boolean cut may produce a compound if the
target is already disconnected. The current architecture tracks one body per feature
output. If the intersect result has `ShapeData.is_watertight == false` or the topology
summary reports more solids than expected, return `SPLIT_AMBIGUOUS_RESULT` with the
measured topology. The extra solids are not silently discarded.

**Volume conservation check:** after both booleans, assert that
`piece_a.volume + piece_b.volume` is within 1% of the original target volume. A larger
discrepancy indicates an OCCT boolean failure — return `SPLIT_VOLUME_MISMATCH` as a
typed error. The document is not mutated.

### Decision 4 — Atomic replay (failure-injection proof)

The replay closure computes both pieces inside the `result` closure. The document is
mutated only after the closure returns `Ok`. If either boolean fails, the closure
returns `Err`, and the caller skips the `doc.set_active(body)` / `doc.bodies.push(...)`
calls. The pre-split document state is preserved unchanged.

**Failure-injection test:** create a target body, submit a split with a valid plane,
but use a `plane_normal` that causes the intersect to produce an empty result. Verify
that:
- The closure returns `Err`.
- `doc.bodies` still contains exactly the original body (no partial split artifacts).
- `doc.active_body_id` is unchanged.
- No new STEP bytes appear in the document.

---

## 3. Revised execution algorithm

```
Input: target_feature (String), plane_origin (Point3), plane_normal (Vector3)
Output: two DocumentBody entries (piece_a, piece_b), both attributed to the split feature

1. Resolve target body: find by feature_id in doc.bodies.
   → SPLIT_TARGET_MISSING if not found.

2. Normalize the plane normal to unit length.
   → SPLIT_PLANE_INVALID if non-finite or zero-length.

3. Compute the target body's bounding-box diagonal D from ShapeData.mesh.bounds_mm.

4. Build the tool: a box centred at plane_origin, aligned to (normal, u, v),
   with half-extents = D/2 along the normal and D each along u and v.
   This box fully contains the target on both sides of the plane.

5. Import target STEP into the worker session.

6. Create the tool box in the worker session (create_box + transform).

7. Boolean-intersect: tool ∩ target = piece_a (positive-normal side).
   → SPLIT_NONINTERSECTING if the result is empty.

8. Boolean-subtract: target − piece_a = piece_b (negative-normal side).
   → SPLIT_NONINTERSECTING if the result is empty.

9. Measure both pieces:
   - volume > OCCT_EPSILON for both (else SPLIT_DEGENERATE_PIECE).
   - volume_a + volume_b ≈ target.volume (within 1%, else SPLIT_VOLUME_MISMATCH).

10. Both pieces are valid — stamp with body_keys:
    piece_a body_key = "{target_feature}:piece_a"
    piece_b body_key = "{target_feature}:piece_b"

11. Return both shapes + STEP bytes to the caller.
```

## 4. Acceptance tests (each mapped to an automated test)

| # | Criterion | Test type | Test name |
|---|---|---|---|
| 1 | Split produces two addressable bodies | Kernel | `d2e_split_produces_two_addressable_bodies` |
| 2 | Both survive save/reopen/regeneration | Kernel | `d2e_split_bodies_survive_save_reopen` |
| 3 | Downstream targets either piece | Kernel | `d2e_downstream_targets_split_piece` |
| 4 | Roles deterministic across regeneration | Kernel | `d2e_split_roles_deterministic` |
| 5 | Invalid references fail typed | Kernel | `d2e_invalid_body_key_refused` |
| 6 | Suppression cascade | Kernel | `d2e_suppressing_split_blocks_downstream` |
| 7 | Undo restores pre-split state | Kernel | `d2e_undo_restores_pre_split` |
| 8 | Single-body features unaffected | Regression | existing suite passes |
| 9 | Old documents parse | Kernel | `d2e_legacy_document_parses` |
| 10 | Repeated regeneration consistent | Kernel | `d2e_split_regeneration_consistent` |
| 11 | Volume conservation | Kernel | `d2e_split_volume_conservation` |
| 12 | Tangent plane → degenerate refusal | Kernel | `d2e_split_tangent_plane_refused` |
| 13 | Missing target → typed error | Kernel | `d2e_split_missing_target` |
| 14 | Legacy body-key normalization | Kernel | `d2e_legacy_body_keys_normalized` |
| 15 | Ambiguous feature_id reference → typed error | Kernel | `d2e_ambiguous_body_reference_detected` |
| 16 | Atomic failure: document unchanged on boolean failure | Kernel | `d2e_split_atomic_on_failure` |
| 17 | IPC: non-finite plane coordinates refused | IPC | `split_body_over_ipc_validates_plane` |
| 18 | Frontend: studio tool emits correct op | Frontend | `split_body_tool_emits_correct_op` |

Tests 1–10 are kernel-side (pure model + plan layer, no worker needed for the model
tests; worker needed for the geometry-execution tests). Tests 11–16 use the replay
closure with a real session. Tests 17–18 are IPC and frontend tests.

## 5. Unresolved decisions (for the owner)

1. **Multiple disconnected solids from one cut:** OCCT's boolean may return a compound
   of two or more solids if the target shape has internal voids or non-manifold
   topology. The current design refuses ambiguous results (typed error), but a future
   enhancement could track each solid as a separate body. This is an OCCT-level
   limitation that requires a topology-count check after each boolean.
2. **SplitFace (PART-029):** deferred. Face-level splitting requires stable face
   identification across regeneration — the known OCCT topology-naming defect makes
   this unreliable. Revisit after SplitBody passes runtime acceptance.
3. **body_key format for deeply nested features:** if a feature is itself the result of
   a split (e.g. split of a split), the body_key becomes
   `"f-split-inner:piece_a:piece_a"`. The format is recursive but unbounded. A depth
   limit or a rename-on-split policy may be needed for deeply nested operations.

---

## 6. Implementation sequence (after owner approval)

1. **Kernel document + model types** — `DocumentBody.body_key` +
   `produced_by_role`, `FeatureInput.body_key`, `FeatureKind::SplitBody`,
   `AuthoredParameters::Split`, `PlannedOperation::SplitBody`, serde round-trip.
2. **Kernel execution** — replay arm, normalization pass, atomic test.
3. **IPC validation** — `validate_modelling_operation` arm.
4. **Frontend** — ModellingPanel Split tool, domain type.
5. **Full gate suite** — kernel, src-tauri, vitest, tsc.
6. **Runtime observation** — installed app journey.
