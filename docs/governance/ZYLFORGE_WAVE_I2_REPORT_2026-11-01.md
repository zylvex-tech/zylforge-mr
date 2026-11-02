# Wave I-2 — Interactive Completeness — GATE REPORT

**Date:** 2026-11-01
**Scope:** owner directive "execute everything from I-2.1 all the way to Truth OS Wave T2", plus DeepSeek provider readiness.

---

## 1. I-2.1 — Learning Studio lesson picker (lessons 2–4 playable)

The film's evidence report disclosed that edu-002/003/004 were catalog-only.
Fixed:

- **LessonPicker** (`LessonPicker.tsx`): lists all four catalog lessons with
  real locally-persisted progress (Not started / In progress — step N /
  Completed), prerequisites shown, Start/Resume/Replay actions.
- **Per-lesson routes**: `/app/education/lesson/:lessonId` resolves the catalog
  (`StudioLessonRoute.tsx`); an unknown id is an honest not-found that names
  the requested id — never a fallback to a different lesson.
- Progress was already per-lesson in the store; it now has a surface.
- **4 picker/route contract tests** (catalog coverage, honest start states,
  every id resolves, unknown id refused).

## 2. I-2.2 — the plan→approve loop works offline (root cause fixed)

The filming session's `invalid plan response` was NOT a missing AI provider —
it was the **frontend plan contract being box-only** while the kernel already
plans and executes cylinders and translations deterministically.

- `parseOperationPlan` now validates all three kernel-executable operations
  with per-op guards (box/cylinder positive dims; translation finite,
  non-degenerate); export filenames follow the op
  (`cylinder_r10_h30mm.step`); the misleading "check the AI provider status"
  suffix was replaced with the truth (the planner is deterministic).
- **9 new contract tests** (24/24 total in the suite): cylinder/translate
  accepted, zero-vector and non-positive refusals, filenames.
- Live proof: `cylinder radius 10 height 30` plans offline; approval-gated
  build reports the kernel-measured π·10²·30 volume.

## 3. DeepSeek provider readiness (owner keys)

- **Presets** in Settings → AI providers: "Use DeepSeek preset"
  (`https://api.deepseek.com` · `deepseek-chat`) and OpenRouter — one click
  fills the form; keys still go only into the OS credential store.
- The supplied key was **verified live** against api.deepseek.com (model
  responded) and **never entered the repository** — it is configured by the
  owner through the Settings credential flow, which is the only
  secret-sanctioned path.

## 4. Queue 1 — STL/OBJ mesh intake (DATA-006 → TESTED, REVERSE-001 → TESTED)

- **Kernel module** `geometry/mesh_import.rs`: binary + ASCII STL and OBJ
  parsing, vertex welding (1e-6 mm quantization), degenerate-triangle
  dropping, **manifold-edge watertightness**, signed-divergence volume, area,
  bounds. Open/non-manifold meshes are REPORTED, never silently repaired.
- `ShapeHandle::from_import_mesh` — honest non-B-rep handle: empty
  faces/edges, topology verdict from the triangle-manifold check, rendered
  through the standard MeshData path.
- **IPC** `interop_import_mesh_file` + workbench **Load STL/OBJ** button; the
  report states "mesh intake (not B-rep)" with the verified facts.
- **7 kernel tests**: exact closed-form cube volume (1,000 mm³, 8 welded
  vertices from 12 triangles), ASCII round-trip, open-box non-watertight
  verdict, OBJ quads + negative indices, typed refusals.

## 5. Queue 2 — Thread/helix preview

- The kernel's `curve_helix_points` IPC (shipped W-2, never wired) now feeds a
  **HelixPreviewOverlay**: while the Thread tool's parameters are valid, the
  exact sweep path (12 points/rev — the same closed-form curve the operation
  executes) is drawn amber over the viewport, captioned "guided, not
  geometry". Cleared when the tool closes or parameters go invalid.
- Engineering suite regression: 169/169.

## 6. Queue 3 — D2-G direct-face (honest verdict, unchanged)

The D2-G assessment stands: DIRECT-004 delete-&-heal is **covered by Shell**
(PART-021, with the documented degenerate-collapse caveat); DIRECT-002
single-face offset requires a **new C++ FFI entry in vendored cadrum**
(rebuild of the OCCT-linked prebuilt library). That native rebuild is a
dedicated, riskier work item and was **not** smuggled into this wave — the
registry row stays honest.

## 7. Queue 4 — Truth OS Wave T2 (completed honestly)

The T2 badge existed but had an honesty gap: the credential's evidence note
claimed "kernel-validated geometry" while the signature covered only
lesson-id + timestamp. Fixed end-to-end:

- Sketch lessons now sign the **canonical serialization of the learner's
  kernel-validated document state** (sorted points/segments — same document,
  same hash) — attendance is no longer the evidence; geometry is.
- Modelling lessons (edu-002/003/004) validate by step progression, so their
  badges carry an honestly-labeled **"lesson completion record"** — the kind
  is now **signed into the credential** (`evidence-kind` in the evidence
  chain) and displayed at issue and after offline verification.
- `badge_issue_for_lesson` gained the typed `evidence_kind` (refused if
  unknown); `badge_verify` rebuilds the signed chain identically.

## 8. Gates

| Gate | Result |
|---|---|
| `cargo test --workspace` | **1161 passed / 0 failed** (kernel incl. 7 mesh-intake tests; desktop incl. fixed badge round-trip) |
| `vitest run` (apps/desktop) | **1223 passed / 0 failed** / 1 skipped (140 files; education 58/58, engineering 169/169, plan contract 24/24, picker 4/4) |
| `tsc --noEmit` | **0 errors** |
| Registry | 350 rows, DictReader-clean; DATA-006/REVERSE-001 → TESTED |

Two flakes found and fixed at cause during the gate: the desktop badge
round-trip test needed the signed `evidence-kind` chain entry (T2 convention);
`shellStacking` timed out at the 5 s default while cargo saturated the CPU
(timeout raised to 20 s with rationale — same precedent as helpSearch).

## 9. Post-wave owner acceptance

`ZYLFORGE_I2_ACCEPTANCE_CHECKLIST_2026-11-01.md` — per-item steps on the
restaged installer for everything still at TESTED (Thread, explain_model,
badges, save/reopen, conversion, DXF, PoG, lessons, mesh intake, offline
plan, DeepSeek).
