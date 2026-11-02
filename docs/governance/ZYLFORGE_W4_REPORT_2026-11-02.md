# Wave W-4 — D3 First Slice + T3 Fabrication Truth — GATE REPORT

**Date:** 2026-11-02
**Scope:** owner directive "execute the next set of builds" — W-4 as sequenced in the
master plan (DIRECT-002 assessment → D3 curves) plus T3 Fabrication Passports.

---

## 1. The discovery that changed W-4

The plan expected DIRECT-002/D3 curves to require a **C++ rebuild of the vendored
cadrum library**. Reading `vendor/cadrum-0.8.16` before building showed the crate
ALREADY exposes:

- `Edge::bspline(points, BSplineEnd)` — interpolating 3D B-splines with
  NotAKnot/Periodic/Clamped end conditions (the OCCT/MATLAB default),
- `Solid::bspline(u, v, …)` — spline SURFACES,
- `Solid::sweep(profile_edges, spine_edges, orient)` — spine-generic sweeps.

**Result: the first real D3 geometry shipped with zero C++ work.** DIRECT-002
(single-face offset) remains the one item that genuinely needs the C++ rebuild
(prebuilt lib cannot be edited) — verdict unchanged, not smuggled in.

## 2. W-4a — D3 spline-spine sweep (SURF-001 → TESTED)

- `OcctShape::sweep_profile_spline` — profile swept along an interpolating 3D
  B-spline (NotAKnot) through the approved points. Guarded refusals: non-finite
  coordinates, coincident start/end (`SWEEP_SPINE_DEGENERATE`), collinear spines
  (`SWEEP_SPINE_COLLINEAR` — use the polyline sweep for straight runs).
- `SweepSpline` PlannedOperation: canonical discriminant **40**, serde tagged
  variant, execution arm through the session worker (`sweep_spline` op,
  capability-registered), native + daemon parity.
- **Honest regeneration:** `AuthoredParameters::Sweep` gained a persisted
  `spine_spline` role (`spine_kind`) — regeneration rebuilds the SAME spine
  kind the user approved. Round-trip hash tests pin BOTH directions (spline
  stays spline; legacy polyline never inherits spline).
- **Panel:** "Sweep Spline" tool rides the sweep capability gate; domain
  validation by name.
- Tests: worker watertight sweep on a curved spine + collinear refusal;
  canonical-bytes discrimination; serde round trip; two regeneration round
  trips; frontend wire-contract + refusal (69/69 modelling suite).

## 3. W-4b — T3 Fabrication Truth (GOV-020/021 → TESTED)

- **Kernel `fabrication.rs`**: `FabricationPassport` binds kernel-measured
  geometry claims (new `AreaMm2` PoG claim kind), the provenance chain, the
  model fingerprint, and an OPTIONAL GS1 Digital Link under one Ed25519
  signature. The issuer key is INSIDE the signing payload — key-swap fails
  closed. `verify` (embedded key) and `verify_pinned` (WHO discipline).
  7 kernel tests: authentic, four tamper surfaces, key-swap, pinning, malformed.
- **Workbench:** Fabrication Passport section — issue for the current model,
  save as `.passport.json` (atomic, no-clobber), offline verify with optional
  pin. 5 contract tests.
- **Shop-floor verifier:** `zylforge-verify --passport <file> [--pin <key|file>]`
  — no network, no clock, no secret; exit codes 0/11/14. 4 verifier tests.
- **E2E proven on this machine:** mint (kernel example `mint_fabrication_passport`)
  → `zylforge-verify --passport sample` → **authentic, exit 0**; tampered
  geometry → **exit 11**.
- **Honesty:** a passport proves GEOMETRY and PROVENANCE — not material,
  process, or inspection. ESPR-framed as a step TOWARD Digital Product
  Passports, not a compliance claim.

## 4. Gates

| Gate | Result |
|---|---|
| `cargo test --workspace` | **1175 passed / 0 failed** (kernel incl. 7 fabrication + spline suites; desktop 116; daemon 6 incl. the tag-count guard updated to 36; session+worker 12+1; verifier 21) |
| `vitest run` (apps/desktop) | **1230 passed / 0 failed** / 1 skipped (141 files incl. PassportPanel 5) |
| `tsc --noEmit` | **0 errors** |
| Registry | **352 rows**, DictReader-clean; SURF-001, GOV-020, GOV-021 → TESTED |

Flake/defect notes: the daemon tag-count guard caught the sweep_spline tag
correctly (one duplicate insertion removed, guard updated 35→36) — the same
KNOWN_OPERATION_TAGS discipline the W-1 gate report named. The first cargo
gate run also surfaced nothing else; two earlier "empty totals" were shell
working-directory artifacts, not test failures.

## 5. Where this leaves the roadmap

- **T3 remainder:** passport schema is shipped; next slices are Fabrication
  Contract manifests attached to STEP/DXF exports and GS1 partner minting.
- **D3 remainder:** 3D spline edge display/selection; the SURF surface engine
  (extruded/revolved/swept/boundary surfaces) is now UNBLOCKED — `Solid::bspline`
  surfaces exist in the FFI.
- **DIRECT-002:** needs the vendored-cadrum C++ rebuild — a dedicated session.
- **W-5:** license server + T3 monetization per the master plan.
