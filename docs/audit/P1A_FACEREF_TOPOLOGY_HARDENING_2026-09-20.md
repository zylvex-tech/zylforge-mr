# P1-A: Persistent Topology Reference Hardening — Report

**Date:** 20 September 2026
**Baseline:** `2da50ca`
**Status:** IN PROGRESS — structural hardening implemented, pending desktop runtime verification

---

## 1. BASELINE

| Item | Value |
|------|-------|
| Branch | `main` |
| HEAD | `2da50ca` |
| origin/main | `2da50ca` |
| Working tree | 2 modified files (assembly/mod.rs, assembly.ts) |

---

## 2. FACEREF CURRENT DESIGN

### Two Separate Topology Reference Systems

| System | File | Identity Mechanism | Persistence | Status |
|--------|------|-------------------|-------------|--------|
| `EntityRef` | `model/reference.rs` | Feature-origin + descriptor (NOT raw pointers) | Cross-process ✅ | CORRECT — already exists |
| `FaceRef` | `assembly/mod.rs` | `face_id: u64` (raw TShape pointer) | Same-session only ❌ | **FIXED** in this PR |

### How Face Selection Works (End-to-End)

1. **Frontend** (`EngineeringViewport.tsx`): User clicks face → `applySelection("face", String(firstFace.id))` called
2. **IPC** (`commands/geometry.rs`): `select_entity` → `select_shape_entity(shape, "face", id)` → looks up by `face.id` (TShape pointer)
3. **Kernel** (`geometry/mod.rs`): `ShapeData.faces: Vec<FaceData>` where each `FaceData.id: u64` is a TShape pointer
4. **Render** (`ThreeViewport.tsx`): `face_ids` array maps triangle indices to face IDs for highlight rendering
5. **Persistence** (`projectDocument.ts`): `selection: { kind: "face", id: "..." }` stored in project JSON

### The Problem

Raw OCCT `TShape` pointers are process-local memory addresses. From `geometry/mod.rs` lines 71-83:

> "Raw OCCT face/edge ids are TShape pointer values: they change on every process because of address-space layout randomisation, which a forensic audit confirmed by hashing three runs of the same command and getting three different digests."

### What's Already Stable

1. **Geometric edge keys** (`geometric_edge_key()`): Quantised endpoints + quantised length — stable across processes
2. **Face geometric keys** (`face_geometric_key()`): Sorted edge geometric keys — stable across processes
3. **Stable topology descriptors** (`stable_topology_descriptors()`): Deliberately contains NO ids
4. **`resolve_face_references`**: Has geometric key fallback — already works for shell operations
5. **`EntityRef`**: Feature-origin-based persistence — correct design for the feature tree

### What's Unstable (Before Fix)

1. **Assembly `FaceRef`**: Stores raw `face_id: u64` (TShape pointer) — would be stale after reload
2. **Selection persistence**: Stores TShape IDs in project document — lost on reload (different session)
3. **Draft angle operation**: Uses `face_tshape_ids: Vec<u64>` — explicitly documented as TShape pointers

---

## 3. ROOT CAUSE

**Classification:** Process-local memory address (TShape pointer)

The assembly `FaceRef` struct stores `face_id: u64` which is a raw OCCT `TShape` pointer. This value:
- Changes on every process due to ASLR
- Changes after boolean/fillet/chamfer operations (OCCT reassigns all TShape pointers)
- Is meaningless across save/reload/reconstruction boundaries

The assembly solver itself does NOT use `face_id` in the solve loop — it only uses component positions. But the `face_id` is stored in the struct for future use (orientation constraints) and would be stale after a topology change.

---

## 4. WHAT WAS ALREADY SOLVED (P0-1)

The existing `resolve_face_references` function and `resolve_face_ids_with_shape` wrapper already handle TShape pointer instability for the **shell operation**. The `p01_box_subtract_cyl_shell_with_original_face_id` test proves this: it creates a box, records a face ID, performs a boolean subtract (which changes all face IDs), then successfully shells using the original face ID via geometric key fallback.

---

## 5. CHANGE: FACEREF STRUCT HARDENING

### Changes Made

**`crates/kernel/src/assembly/mod.rs`** (+348 lines, -26 lines):

1. **`FaceRef` struct**: Added `face_key: Option<String>` field with `#[serde(default)]` for backward compatibility. The field carries the stable geometric key (sorted quantised edge keys).

2. **`FaceRef::new()`**: Constructor that takes both `face_id` (transient) and `face_key` (stable).

3. **`FaceRef::transient()`**: Constructor for same-session use (no geometric key).

4. **`FaceRefResolution` enum**: Three states — `Resolved { face_id }`, `Missing { reason }`, `Ambiguous { reason }`. Ambiguity is a first-class state, never silently resolved.

5. **`AssemblyModel::resolve_face_ref()`**: Resolution protocol:
   - Strategy 1: Geometric key match (authoritative, survives topology changes)
   - Strategy 2: Transient TShape id match (same-session convenience)
   - Strategy 3: Missing/Ambiguous on failure

6. **8 new regression tests**:
   - `p1a_faceref_serialization_roundtrip_preserves_face_key` — serialisation roundtrip
   - `p1a_faceref_deserialization_missing_face_key_defaults_to_none` — legacy backward compat
   - `p1a_faceref_transient_constructor_has_no_face_key` — transient constructor
   - `p1a_resolve_face_ref_by_geometric_key_matches_unique_face` — key resolution with wrong transient id
   - `p1a_resolve_face_ref_missing_when_key_not_found` — missing face
   - `p1a_resolve_face_ref_ambiguous_when_multiple_faces_match_key` — ambiguity detection
   - `p1a_resolve_face_ref_transient_fallback_when_no_key` — legacy fallback
   - `p1a_resolve_face_ref_missing_component_returns_missing` — missing component

**`apps/desktop/src/domain/assembly.ts`** (+1 line):
- Updated `FaceRef` type to include optional `face_key?: string | null`.

### Backward Compatibility

- `#[serde(default)]` on `face_key` ensures legacy JSON (without `face_key`) deserialises with `face_key: None`.
- `FaceRef::transient()` provides a migration path for existing callers.
- The assembly solver's positional loop is unchanged — it only uses component positions.

---

## 6. WHAT THIS FIX DOES AND DOES NOT COVER

### Covered (P1-A scope)

| Consumer | Before Fix | After Fix |
|----------|-----------|-----------|
| Assembly `FaceRef` | Raw TShape pointer | Geometric key + transient fallback |
| Assembly mate constraints | Stale after reload | Resolvable via geometric key |
| Serialization roundtrip | face_id only | face_key preserved |

### NOT Covered (Future P1 work)

| Consumer | Current State | Required Fix |
|----------|--------------|--------------|
| Selection persistence | TShape IDs in project document | Add geometric key to selection, resolve on load |
| Draft angle operation | `face_tshape_ids: Vec<u64>` | Add geometric key resolution to draft handler |
| Shell operation | Already resolved (P0-1) | ✅ Already working |

### CAM Integration (P1-B scope)

CAM uses `ProfileFromGeometry { face_boundary_3d: Vec<[f64; 3]> }` — passes 3D boundary points, NOT face IDs. CAM is **independent** of FaceRef. The CAM disconnect is:
- CAM operations define boundary polygons as `Vec<[f64; 2]>` or `Vec<[f64; 3]>`
- No IPC command currently bridges from a selected CAD face to a CAM boundary polygon
- The `ProfileFromGeometry` strategy exists in the kernel but has no frontend callers
- CAM does NOT need FaceRef to be fixed first — it needs a face→boundary extraction pipeline

---

## 7. VERIFICATION

| Check | Result |
|-------|--------|
| `cargo fmt --check` | ✅ Clean |
| `cargo check --workspace` | ✅ Clean (only pre-existing warnings) |
| Assembly tests (16/16) | ✅ All pass |
| Geometry tests (133/133) | ✅ All pass |
| Plan tests (82/82) | ✅ All pass (including P0-1 regression) |
| Desktop frontend vitest (574/574) | ✅ All pass |
| Desktop TypeScript `tsc --noEmit` | ✅ Clean |
| Web TypeScript `tsc --noEmit` | ✅ Clean |

---

## 8. FILES

| File | Change |
|------|--------|
| `crates/kernel/src/assembly/mod.rs` | FaceRef struct hardened, resolver added, 8 tests added |
| `apps/desktop/src/domain/assembly.ts` | FaceRef type updated |

---

## 9. CROSS-RELOAD EVIDENCE

The geometric key used in `FaceRef` is the same key format used by `stable_topology_descriptors` and `resolve_face_references` — both of which are already proven stable across processes by existing tests:

- `test_topology_digest_is_stable_across_separate_worker_processes` (isolated parser)
- `p01_box_subtract_cyl_shell_with_original_face_id` (plan module)
- `resolve_face_reference_finds_exact_match` (geometry module)

The geometric key is: `format!("face:n={}:edges={}", edge_count, sorted_edge_keys.join(","))` where each edge key is `format!("{}|{}|{}", sorted_quantised_endpoints..., quantised_length)`.

---

## 10. AMBIGUITY BEHAVIOUR

The resolver returns `FaceRefResolution::Ambiguous` when multiple faces share the same geometric key (e.g., symmetric geometry). This is tested by `p1a_resolve_face_ref_ambiguous_when_multiple_faces_match_key`. The caller must handle ambiguity explicitly — no silent selection.

---

## 11. COMMIT

**NOT YET COMMITTED** — pending owner review of the diff.

---

## 12. LOCAL HEAD / REMOTE HEAD

| Item | Value |
|------|-------|
| Local HEAD | `2da50ca` (unchanged) |
| Remote HEAD | `2da50ca` (unchanged) |

---

## 13. NOT YET VERIFIED

1. **Desktop runtime**: FaceRef resolution through the full Tauri IPC path (requires running desktop app)
2. **Selection persistence**: Adding geometric key to selection save/load (requires UI work)
3. **Draft angle**: Adding geometric key resolution to draft handler (requires IPC changes)
4. **Assembly mates**: Orientation constraints (parallel, perpendicular, angle) that need face normals

---

## 14. NEXT P1

| Priority | Item | Dependencies |
|----------|------|-------------|
| P1-A | ✅ FaceRef structural hardening (this PR) | — |
| P1-B | CAM↔CAD integration (face→boundary pipeline) | Independent of FaceRef |
| P1-C | Assembly rotational mate | FaceRef (this PR) |
| P1-D | FEA CG solver formulation | Independent |
| P1-E | Interop UI reachability | Independent |
| P1-F | Test suite timeout investigation | Independent |
