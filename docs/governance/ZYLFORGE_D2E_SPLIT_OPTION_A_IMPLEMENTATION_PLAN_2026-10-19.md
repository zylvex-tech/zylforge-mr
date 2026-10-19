# ZylForge D2 Vertical E — Split Option A Implementation Plan

**Date:** 2026-10-19
**Status:** IMPLEMENTATION MAP ONLY — awaiting owner approval before any source change.
**Approved direction:** Option A — primary + secondary bodies with named roles.
**Design note:** `ZYLFORGE_D2_SPLIT_MULTIBODY_DESIGN_NOTE_2026-10-19.md`

---

## 1. Body identity and role resolution

**Proposal:** every `DocumentBody` gains a `produced_by_role: Option<String>` field
(`"primary"` for single-output features; `"piece_a"` / `"piece_b"` for a split; absent for
non-model bodies). The producing feature's `feature_id` links a downstream feature to the
correct body: a downstream feature's `target_feature` / `tool_feature` resolves to the body
whose `feature_id` matches, disambiguated by role when multiple bodies share the same
`feature_id`.

**Deterministic identity across regeneration:** the split always produces exactly two pieces
from one tool + one target, in the order the worker returns them. The first returned piece is
`"piece_a"`, the second is `"piece_b"` — the same order every regeneration produces because
the worker's internal boolean is deterministic. No random suffixes, no hash-derived identity.

## 2. Affected types and call sites

| Layer | File | Change |
|---|---|---|
| Kernel: document | `plan/mod.rs` `DocumentBody` | Add `produced_by_role: Option<String>` (serde default → old docs parse unchanged) |
| Kernel: plan | `plan/mod.rs` `PlannedOperation` | New variant `SplitBody { target_feature, plane_origin, plane_normal }` |
| Kernel: plan | `plan/mod.rs` canonical bytes | New op code (38) |
| Kernel: plan | `plan/mod.rs` summary/facts/name | Three arms |
| Kernel: plan | `plan/mod.rs` `replay_modelling_operation` | Execution arm: import target, build half-space tool (big box oriented by the plane), boolean intersect → piece_a; boolean subtract → piece_b; return both |
| Kernel: model | `model/mod.rs` `FeatureKind` | `SplitBody` |
| Kernel: model | `model/authoring.rs` `AuthoredParameters` + roles + label + kind map | `Split` variant with target + plane roles |
| Kernel: model | `model/regenerate.rs` intent arm | Resolve target/plane roles → `PlannedOperation::SplitBody` |
| Kernel: model | `model/serde_v3.rs` kind names | `split_body` round-trip |
| Kernel: model | `model/capability.rs` ops push + label | Split Body |
| Kernel: model | `model/authoring.rs` target validation + inputs push | Same pattern as SweepCut |
| IPC | `commands/geometry.rs` `validate_modelling_operation` | Target non-empty, plane normal non-zero, finite coordinates |
| Frontend | `domain/modelling.ts` type + validation + name map | `split_body` op |
| Frontend | `components/engineering/ModellingPanel.tsx` | Split tool (target + plane origin + normal) |

## 3. Multi-body replay result

The `replay_modelling_operation` closure currently returns one `ShapeData`. For split, the
arm produces two. The minimal change: return a tuple `(primary, secondary)` or introduce a
`ReplayResult` enum. The caller (`execute_with_document`) then calls `doc.set_active(primary)`
and `doc.bodies.push(secondary)` — both bodies enter the document, the split feature's
`feature_id` is stamped on both.

The return type change is confined to `replay_modelling_operation` and its caller; no
existing single-body arm changes (they wrap in a same-shape tuple with one element).

## 4. Persistence and backwards compatibility

- `DocumentBody::produced_by_role` is `#[serde(default)]` — old documents parse with `None`.
- No fingerprint canonicalization change (the role is display/metadata, not geometry).
- Old documents that never contained a split parse and regenerate exactly as before.
- New documents with a split produce two bodies with the same `feature_id` but different
  roles — the downstream `FeatureInput` resolution must check both `feature_id` AND role
  when more than one body shares the same `feature_id`.

## 5. Dependency and downstream reference resolution

Today `target_feature` resolves to the body whose `feature_id` matches. After a split, two
bodies share that `feature_id`. The resolution rule: prefer the body whose role matches the
named slot; if the slot doesn't disambiguate, prefer `primary`. A `SplitPiece` role parameter
on `BooleanActive` and `CutExtrude` would allow explicit targeting; without it, the default
resolution is `primary`.

## 6. Undo/redo and failed regeneration

- **Undo/redo:** the undo stack already snapshots the full document (all bodies). A split
  undo restores the pre-split state including the single pre-split body.
- **Failed regeneration:** if the split tool does not intersect the target, the worker
  returns an error → the feature state becomes `Failed` with the typed error → the document
  is unchanged. Both pre-split bodies are preserved.

## 7. Suppression

Suppressing the split feature removes both bodies from the regeneration plan (matching
`blocked` semantics). Downstream features referencing either piece become blocked too —
the same cascade already tested for sweep/loft cuts.

## 8. Deterministic regeneration

The split is a deterministic sequence: import target, build half-space box, intersect,
subtract. Given the same inputs, OCCT produces the same result. The two pieces' STEP bytes
are deterministic. Fingerprint of the model changes only if the plane or target changes.

## 9. Acceptance criteria

1. Split produces two independently addressable persistent bodies.
2. Both survive save → close → reopen → regeneration.
3. A downstream boolean can target either piece.
4. Body roles are deterministic across regeneration.
5. Invalid plane / missing target / non-intersecting tool → typed errors, no mutation.
6. Suppression of the split feature blocks downstream dependents.
7. Undo restores the pre-split state.
8. Existing single-body features produce identical results (no regression).
9. Old documents parse with `produced_by_role = None`.
10. Repeated regeneration produces consistent results.

## 10. Migration and rollback

No migration needed: `produced_by_role` is `#[serde(default)]` on a new field. Rollback:
revert the commit; old binaries ignore the unknown field in v3 JSON (serde's default
behavior for unrecognized fields in a map). No existing document becomes unreadable.
