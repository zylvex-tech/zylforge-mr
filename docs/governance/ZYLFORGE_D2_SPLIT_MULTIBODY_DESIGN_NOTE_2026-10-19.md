# ZylForge D2 — Split / Multi-Body Design Note

**Date:** 2026-10-19
**Status:** DESIGN NOTE ONLY — no implementation. Per directive: the architectural decision is
presented for owner approval before any document- or geometry-model change.
**Covers:** PART-028 (split body), PART-029 (split face) — D2 Vertical E.

---

## 1. Current representation (verified)

- `GeometryDocument { bodies: Vec<DocumentBody>, active_body_id: Option<String>, … }` — the
  document ALREADY holds a list of bodies, each with its own STEP bytes, shape data, label, and
  `feature_id: Option<String>` linking it to the producing feature (`plan/mod.rs:1339-1352`).
- `next_body_id()` mints additional body ids, and `execute_feature_with_document` stamps the
  producing feature onto the active body — so N bodies per DOCUMENT is supported today.
- **The gap is per-FEATURE cardinality:** `execute_with_document` /
  `replay_modelling_operation` return exactly ONE `ShapeData`, and the feature→body link
  (`DocumentBody::feature_id`) is one optional string. Every existing feature (extrude, booleans,
  cuts, patterns, rib, web, thread) produces exactly one primary body.

## 2. What split actually requires

`SplitBody { target_feature, plane }` must produce **two** persistent bodies (pieces A and B),
both surviving save/reopen/regeneration, each independently referenceable (a later boolean must
be able to name either piece as its tool or target), each with its own suppression semantics.
`SplitFace` divides a face without creating a body — worker-side face operation.

## 3. Viable options

### Option A — primary + secondary bodies on the feature (recommended)

A feature may declare ONE primary body (as today) plus a list of SECONDARY bodies it also
produced. Add to the document layer:

- `DocumentBody::produced_by_role: Option<String>` (e.g. `"primary"`, `"piece_b"`) — or keep
  `feature_id` and add a role tag;
- `ExecutionIntent::Operation` replay may return `Vec<(role, ShapeData)>`;
- `FeatureInput` gains a slot namespace so downstream features can reference
  `(feature_id, role)` — e.g. `tool` today, `piece_a` / `piece_b` for split outputs.

Trade-offs: smallest change to the existing single-body path (every current feature keeps
working unchanged — no migration); downstream references get a suffix convention
(`f-split:piece_b` or an explicit role parameter on BooleanActive). Regeneration replays the
same deterministic split, so roles are stable. Backwards compatibility: v3 documents without
roles parse unchanged (role defaults to `primary`).

### Option B — split as two features

The model authors TWO features from one user action: `f-split-a` (intersect with half-space)
and `f-split-b` (subtract the half-space). Each is an ordinary single-body feature.

Trade-offs: zero document-format change (fastest to ship; uses CutExtrude-style composition
today); but the pair must be authored/Suppressed together, the UI must hide the internal
half-space tool, and undo of one half without the other produces a half-split state that is
confusing to explain. Honest but weaker semantics.

### Option C — true multi-body/lump architecture

Bodies become first-class children of features (feature → Vec<body>), matching SolidWorks'
multi-body parts. Trade-offs: the correct long-term home for split, pattern-with-bodies, and
assembly-adjacent work — but it touches the document schema, the fingerprint canonicalizer,
every `set_active` call site, and the undo stack. This is the Wave-D2-adjacent breaking change
the directive reserves for a separate decision.

## 4. Backwards compatibility

- Option A: v3 envelope unchanged (bodies were already a list); new optional fields only.
  Pre-D2 documents parse with role defaulting. Risk: LOW.
- Option B: no format change at all. Risk: MINIMAL, but semantics are a modelling compromise.
- Option C: schema evolution with migration; risk MEDIUM-HIGH and a Wave-D3-scale decision.

## 5. Recommendation

Approve **Option A** for D2 Vertical E: primary+secondary bodies with named roles. It delivers
real split semantics with the smallest compatible change, keeps the door open to Option C later
(Option A's role field is a subset of a full multi-body architecture), and unblocks PART-028 /
PART-029 without touching the document contract for any existing feature.

**Awaiting owner approval. No split code is implemented.**

## 6. Vertical F independence assessment (PART-036 / PART-040)

**Feature reorder (PART-040) is INDEPENDENT of the split decision.** Verified: regeneration
ordering comes from `features[].authored_index` (deterministic tie-break already in
`derive_dependencies`/`build_plan`), and dependency validity is checked by the existing
dependency graph (Boolean/ CutExtrude/Rib/Web/Thread inputs must precede their dependents).
Reorder = re-sequence `authored_index` + re-run `build_plan` validity — a model-layer operation
with no body-cardinality involvement.

Acceptance criteria proposed for the smallest safe slice:
1. A valid reorder (moving a feature to a position where all its inputs still precede it)
   regenerates to the same final state.
2. Reordering a feature BEFORE its input feature is refused (typed dependency violation) or
   blocks the dependent — matching the suppression-blocking semantics already tested.
3. Undo/redo of a reorder restores the prior order and state.
4. Serde round-trip preserves the new order.
5. Reorder of a pattern/rib/web against its seed follows the same input rules.

**Path pattern (PART-036) is also independent of split** (instances union into the target —
single-body output), but needs a worker path-spine composition (import-copy + transform +
union per instance) — a slightly larger slice than reorder. Recommended order within F:
reorder first (kernel-only, fully testable), then path pattern.
