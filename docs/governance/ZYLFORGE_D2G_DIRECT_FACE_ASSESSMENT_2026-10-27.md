# D2-G Direct-Face Modelling — Feasibility Assessment (Wave W-1)

**Date:** 2026-10-27 · **Status:** Assessment — gates the DIRECT-001..008 rows
**Verdict up front:** 4 of 8 rows are reachable with cadrum 0.8.16 as-is; 3
need one cadrum extension each; 1 is blocked by the known OCCT naming defect.
The first build should ship DIRECT-002 + DIRECT-004 (one primitive each),
which together deliver the visible "push/pull a face" experience.

---

## 1. What cadrum 0.8.16 actually exposes (verified this wave)

| cadrum API | Maps to |
|---|---|
| `Solid::shell(thickness, open_faces)` — BRepOffsetAPI_MakeThickSolid | **DIRECT-004 delete & heal** (remove faces + close), and the removal half of DIRECT-006 push/pull |
| `Solid::offset_surface(offset, tolerance)` | **DIRECT-002 offset face** (whole-face offset) |
| `Solid::draft_angle(...)` (already wired as our `draft_angle` op) | draft — shipped, unrelated row |
| `Face` iteration (`iter_face`) + face ids via the existing topology summary | face SELECTION for all of the above |
| `Edge::helix`, `Edge::bspline` (proven this wave) | curve infra D3 needs |

NOT exposed by cadrum 0.8.16 (each = one C++ FFI addition, like
`make_helix_edge` was): direct **move/rotate of a single face**
(BRepOffsetAPI_MakeOffset on one face + rebuild, or BRepBuilderAPI_GTransform
on the face's sub-shape), **replace face** (BRepOffsetAPI_MakeReplace? — no
stable OCCT API; typically done via partition+remove+fill), **feature
recognition** (ML/heuristic — a project of its own), **blend editing**
(BRepFilletAPI_MakeFillet re-entry with existing fillet surfaces).

## 2. Row-by-row plan

| Row | Verdict | Path |
|---|---|---|
| DIRECT-002 Offset face | NEEDS CADRUM FFI (CORRECTED) | `offset_surface` is WHOLE-SOLID MakeOffsetShape — verified reading its C++ (same PerformByJoin as shell). Single-face offset requires a new C++ entry (BRepOffsetAPI_MakeOffset on one TopoDS_Face + rebuild). Not buildable from the current FFI. |
| DIRECT-004 Delete & heal | COVERED BY SHELL (PART-021) — BOUNDARY FOUND | The W-3 probe (d2g_boundary test) proved MakeThickSolid with named faces = "delete faces + hollow to opening": t=-5 on a 20-tall box gives a watertight 11-face cup, vol 72500 exact. TRUE heal-to-closed is NOT achievable (OCCT yields open shells or degenerate full-volume solids when the cavity breaks through — found LATENT in Shell itself: the degenerate result passes from_verified_solid, only strict measure_shape catches it). Shipping a duplicate op would be dishonest; the capability is Shell's, with a documented thickness warning. |
| DIRECT-006 Push/pull | SECOND (composed) | = sketch-on-face (shipped) + extrude with `plane_feature` (shipped) + Shell-with-open-faces for the remove direction (already shipped as PART-021). The push direction is live TODAY; the pull/remove direction needs only the Shell form surfacing the face picker. |
| DIRECT-005 Replace face | NEEDS CADRUM EXT | No stable OCCT public API through cadrum; requires new C++ (BRepOffsetAPI_MakeReplace is not public). Defer with that note. |
| DIRECT-001 Move face | NEEDS CADRUM EXT | Single-face translate+rebuild: BRepOffsetAPI_MakeOffset(axis-normal move) covers planar faces only; add C++ `move_face(face, vec)` when 002+004 prove the pipeline. |
| DIRECT-003 Rotate face | NEEDS CADRUM EXT | Same machinery as 001 with a rotation; same deferral. |
| DIRECT-007 Feature recognition | OWN PROJECT | Not a cadrum gap — an algorithm domain (implicit/explicit recognition). Keep NOT_IMPLEMENTED; no pretence. |
| DIRECT-008 Direct blend edit | BLOCKED (OCCT) | Re-editing existing fillet surfaces requires fillet surface recovery OCCT does not expose publicly. Documented-absent. |

## 3. The build order (one wave)

1. REVISED after the W-3 probes: DIRECT-004 is covered by Shell (no new
   op — see the table). The build item is DIRECT-002's single C++ FFI
   addition (BRepOffsetAPI_MakeOffset on one face) + its 8-layer chain, and
   a Shell volume-verification guard for the degenerate boundary.
2. Face-id fidelity caveat (registry + acceptance tests): face ids are
   per-regeneration transient (the known OCCT TShape defect) — direct-face
   ops must resolve faces by GEOMETRIC KEY at plan time
   (`computeFaceGeometricKey` analog exists kernel-side as the topology
   digest), never by stored id. This is the same discipline SKETCH-013 uses.
3. Push/pull UX composition last (it is frontend assembly of shipped parts).

## 4. What this wave delivers vs the benchmark

After DIRECT-002+004+006: users can select a face and pull it (extrude),
push it in (cut), remove it (heal), and offset it — the four interactions
that make Shapr3D-style direct editing feel real. 001/003/005 follow when
the cadrum FFI additions are approved; 007/008 remain honestly absent.
