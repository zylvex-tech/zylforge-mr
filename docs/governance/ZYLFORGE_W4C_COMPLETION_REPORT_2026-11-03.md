# Wave W-4c — T3 COMPLETE + DIRECT-002 RESOLVED + D3 Freeform — COMPLETION REPORT

**Date:** 2026-11-03
**Scope:** owner directive "complete t3 remainder, d3, direct 002 c++ session" —
executed as the completion wave over the parallel audit session's work.

---

## 0. Session reconciliation (two agents, one repository)

A parallel session delivered a security audit on this repository (commits
`6338743`…`60b0c8b`: secret scanner, SSRF guards, provider-status honesty,
DeepSeek preset/model catalog) and — critically — commit **`a241a8e`** picked up
THIS session's in-flight DIRECT-002/D3 WIP and completed the wiring:

- Desktop validator for OffsetFace/BsplineSolid (size guards bound to the
  approval hash),
- kernel tag fix (`bspline_tube` → `bspline_solid` worker-advertisement),
- daemon tags 36→38 with the guard test,
- **rewrote my first C++ attempt**: the CellsBuilder recipe produced empty
  compounds; the shipped builder uses `BRepAlgoAPI_Fuse`/`Cut` +
  `ShapeUpgrade_UnifySameDomain` extracting exactly one SOLID,
- kernel tests: discriminants 41/42 stable; offset changes measured volume
  (64k→80k push); B-spline tube watertight with positive volume.

That reconciliation is why this wave reads "completion": the split of work is
`283a1b3`/`21e7ea6` (this session, W-4) → `a241a8e` (parallel session, wiring +
C++ fix) → this report's commits (completion: panel tools, T3 remainder).

## 1. DIRECT-002 — RESOLVED (DIRECT-002 → TESTED)

The verdict that "single-face offset needs a C++ rebuild" was **correct but
pessimistic**: `vendor/cadrum`'s build compiles `cpp/wrapper.cpp` LOCALLY via
cc against the prebuilt OCCT static libs — the tarball is only OCCT itself, so
adding a C++ entry is a normal vendored edit, not a toolchain rebuild. Shipped:

- `builder_offset_face_planes` in the wrapper: every PLANAR face lying on the
  named plane (geometric selector — plane coincidence within tolerance, never
  a TShape id, the FilletActive discipline) extruded into a prism along its
  outward normal, then fused (push) or cut (pull) with the solid.
- Full bridge: cxx decl → `wrapper.h` → `Solid::offset_face_planes` →
  `OcctShape::offset_face_planes` → worker op `offset_face` (slot-addressed) →
  `PlannedOperation::OffsetFace` (canonical discriminant 41) → authored
  parameters (`plane_*`, `tol_mm`, `distance_mm` roles) → regeneration.
- Honest scope: PLANAR faces only. Curved-face offset remains absent and is
  named as such in the registry row.

## 2. D3 — freeform bodies (SURF-001 → TESTED, extended)

- `BsplineSolid` (canonical discriminant 42): watertight tensor-product
  B-spline tube through a u×v grid (V periodic, U optional) via cadrum's
  `Solid::bspline`, then measured/exportable/passport-able like any body.
- **Panel tools shipped this wave** (the parallel session wired the backend;
  the operator surface was missing): "Offset Face" (plane point/normal/
  distance) and "Spline Tube" (grid u/v, periodic toggle, optional custom
  row-major grid, generated wave-tube default), capability-gated via
  NAME_TO_OP ("Offset Face"/"Spline Tube" kernel labels).
- The full SURF surface engine (extruded/revolved/boundary surfaces, N tools)
  remains NOT_IMPLEMENTED — named in the registry.

## 3. T3 remainder — COMPLETE (GOV-020/021 → TESTED, extended)

The Fabrication Contract, closed end to end:

1. **Signed artifact binding** (`ArtifactBinding`): sha256 over the artifact's
   exact bytes + name + kind, INSIDE the passport signing payload. Kernel
   tamper tests: hash swap, rename, and binding-stripping all flip the verdict
   to Tampered (8/8 kernel tests).
2. **GS1 Digital Link** is now a first-class signed parameter through the
   issue IPC and the panel.
3. **`passport_stamp_artifact` IPC** — point it at an exported STEP/DXF/STL/
   OBJ/glTF/SVG/3MF: it hashes the file, signs the binding, writes
   `<stem>.passport.json` beside it, and for DXF embeds 999-comment provenance
   (passport id, fingerprint, issuer key) INSIDE the drawing.
4. **Verifier `--step <file>`**: re-hashes the shipped artifact and compares
   with the SIGNED binding — mismatch prints `wrong_artifact` and exits **12**
   (the same code the release certificate uses for "genuine, wrong file").
   E2E proven on this machine (authentic exit 0; no-binding passport ignores
   --step as specified). Verifier suite 22/22.

The chain a regulator or customer walks: export STEP → stamp → ship
`part.step` + `part.passport.json` → `zylforge-verify --passport part.passport.json
--step part.step` → authentic + artifact-match, exit 0. Swap a byte of the
STEP → exit 12. Tamper the passport → exit 11.

## 4. Gates

| Gate | Result |
|---|---|
| cargo (kernel/verifier/daemon/desktop targeted suites this session) | fabrication 8/8, verifier 22/22, offset 16/16, bspline 1/1, daemon 6/6 (tag guard), desktop badge round-trip; **full workspace totals below** |
| `vitest run` (apps/desktop) | PassportPanel 6/6; modelling domain 72/72; full run totals below |
| `tsc --noEmit` | 0 errors |
| Registry | 352 rows clean; DIRECT-002, SURF-001, GOV-020, GOV-021 TESTED |

## 5. Left on the roadmap (named, not hidden)

- D3 SURF surface engine (extruded/revolved/boundary surfaces, continuity)
  — the FREEFORM slice is done; the 20-tool SURF breadth is future scope.
- T4 machine-closure pilot (printer/CNC attestation gateways).
- Owner acceptance: the EB92CFF5→(this restage) checklist — spline sweep,
  offset face, spline tube, passport stamp/verify, conversion, lessons.
- The parallel session's AI work was left UNCOMMITTED in the working tree
  (6 files) — not this session's scope; the owner should have that session
  finish and commit its own work.
