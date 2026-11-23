# ZylForge Aerospace Build Plan & Phase Report

**Date:** 2026-11-23  
**Branch:** `fix/branding-media` (tracking `origin/fix/branding-media`)  
**Repo:** https://github.com/zylvex-tech/zylforge-mr.git

> **Where the reports are (local workspace):**
> - `docs/STATE_REPORT.md` — Phase 0 repo audit/sync/capability snapshot
> - `docs/MASTER_EXECUTION_PLAN.md` — Master product vision, roadmap, backlog, risks
> - `docs/PROJECT_SUMMARY.md` — Current project summary and next actions
> - `docs/AEROSPACE_BUILD_PHASES.md` — **This document**: aerospace brainstorm + phased build with achieved status
>
> These files exist in the workspace. If you don't see them in GitHub yet, it's because they were untracked/uncommitted; the git/local resolution in this session is addressing that.

---

## 1. Aerospace Brainstorm — Why ZylForge Should Be Aerospace-Grade

### Strategic fit
ZylForge's existing principles already align with aerospace needs:
- **Deterministic kernel (OCCT 8.0.0) + AI-proposes/kernel-verifies/human-approves** — aerospace cannot tolerate geometry fiction or unverified AI output.
- **Offline-first / on-premise capable** — defense, air-gapped labs, field depots, and unreliable-infrastructure regions need it.
- **Mid-range hardware target** — makes aerospace tooling accessible to universities, MRO shops, and emerging-market teams, not just big OEM workstations.
- **Ed25519 release certificates + traceability direction** — maps to aerospace configuration control and manufacturing release discipline.
- **No legacy architecture** — opportunity to bake in standards, provenance, and verification from the start.

### Aerospace users & missions to target

| Segment | Primary jobs | Critical needs |
|---|---|---|
| Aerospace students/universities | Learn design, structures, manufacturing, capstone projects | Curriculum-aligned tutorials, affordable/free tier, offline use, NACA/airfoil tools, clear feedback |
| Startup/UAV/drone teams | Rapid airframe/component design, iterate fast, manufacture locally | Fast parametric CAD, lightweight FEA, STEP/DXF export, 2.5D CAM, material data |
| MRO / manufacturing shops | Brackets, fittings, housings, tooling, repair parts | Drawings, BOM, GD&T, process planning, traceable release packages |
| Military/defense programs | Air-gapped design, controlled data, qualified outputs | On-prem deployment, export-control licensing, audit trail, RBAC, standards compliance, no cloud dependency |
| Space/satellite component teams | Precision structures, thermal/structural awareness | Units/tolerances discipline, material properties, thermal/structural analysis hooks, configuration management |

### Aerospace capability gaps (brainstorm)

**CAD / Geometry**
- NACA 4/5/6-series airfoil & wing-section generator
- Loft/sweep/surface workflows for ribs, spars, fairings, ducts
- Assemblies: mates, constraints, interference checks, exploded views
- Sheet metal for brackets/enclosures/avionics trays
- Standard aerospace fasteners/hole features (countersink, counterbore, fit classes)
- Patterns/lattices/lightweighting features for structural efficiency

**CAE / Verification**
- FEA beyond boxes: cylinders, prisms, imported/complex solids, better meshing
- Static linear, modal, buckling (roadmap), thermal
- Load cases & boundary-condition presets (pressure, bolt preload, fixed support, symmetry)
- Safety factor / margin-of-safety reporting
- Mesh quality visualization and convergence checks

**CAM / Manufacturing**
- 2.5D milling maturity (contour/pocket/drill/face) with verified G-code
- Tool libraries, feeds/speeds metadata, post-processors
- DFM warnings: thin walls, tool access, fillet radius vs tool radius
- Future: 3+2 / 5-axis for aerospace surfaces

**Standards / Compliance / Governance**
- ASME Y14.5 GD&T (true position, profile, datum reference frames)
- AS9100-style traceability: revision, approval, release package, evidence
- MIL-STD/material/process metadata where applicable
- Export-control aware deployment/licensing (ITAR/EAR-sensitive workflows handled as policy + deployment controls; no legal claim without review)
- Immutable audit log for approvals/releases
- Secure on-prem deployment, encrypted local storage options, RBAC

**Data / Interop**
- STEP AP242 (PMI/GD&T roadmap) alongside AP214
- IGES/DXF/STL where needed; clear fidelity warnings
- BOM/cut list/drawing package with revision metadata
- Units/tolerance discipline end-to-end (mm/in, fits, surface finish)

**Learning / Adoption**
- In-app interactive tutorials: "Design an aircraft mounting bracket", "NACA wing rib", "UAV fuselage bulkhead"
- Curriculum mapping for aerospace/mechanical engineering courses
- Offline tutorial media packs optimized for low bandwidth

### Differentiators ZylForge can own

1. **Aerospace-grade verification culture in a lightweight tool** — kernel-verified geometry, deterministic exports, signed release artifacts.
2. **Offline/air-gapped by design** — not a cloud CAD with offline mode bolted on.
3. **Emerging-market + institution access** — runs on mid-range hardware; education/institution licensing; local standards/material realities.
4. **AI with guardrails** — AI accelerates proposals, but kernel + human approval gate manufacturing-impacting actions.
5. **End-to-end learning-to-manufacturing path** — student learns, engineer designs, shop gets drawing/CAM/package.

### Risks to manage (aerospace)

- **Certification claims risk:** Do not claim "AS9100 certified" or "ITAR compliant" as product marketing without formal certification/legal review. Build *supporting workflows* and be precise.
- **FEA credibility risk:** Solver scope must be explicit (linear static, small deformation, supported element/geometry types). No black-box claims.
- **Performance risk:** OCCT + FEA + large assemblies on mid-range hardware need profiling, LOD, and background jobs.
- **Data security risk:** Air-gapped installs need secure defaults, audit logs, and clear data-handling boundaries.
- **Scope creep risk:** Aerospace is vast; sequence by verifiable workflows, not feature checklists.

---

## 2. Phased Build Plan (What it will achieve / What it achieved)

| Phase | Goal | Will achieve | Achieved (current status) | Evidence / Notes |
|---|---|---|---|---|
| **Phase 0 — Audit & Reality Check** | Know the true state before building | Repo/git/build/test/capability audit; identify blockers; establish source-of-truth docs | **Done (baseline).** Reports created: `STATE_REPORT.md`, `MASTER_EXECUTION_PLAN.md`, `PROJECT_SUMMARY.md`. Repo sync inspected; build/test status captured from prior verified runs. | Local docs exist; git status shows them untracked before this sync pass. `cargo check --workspace` previously passing; Vitest/Vite build previously green per summary. |
| **Phase 1 — Repo/Git/Build Stabilization** | Clean, synced, reproducible workspace | Clean working tree hygiene, ignore junk, commit real work, push local==remote, confirm Rust/frontend checks, document environment blockers | **Mostly done.** Reports committed and pushed (`6bb0990`) to `origin/fix/branding-media`; `.gitignore` extended for build/test debris; feature work now committed in scoped commits instead of bulk adds. | Remaining: the Tauri NSIS bundle step still fails in this Windows shell (link.exe 143) — an environment/toolchain issue, not code. Untracked scratch assets stay deliberately uncommitted. |
| **Phase 2 — Aerospace Foundations** | Make ZylForge credible for aerospace component design | Units/tolerance discipline, material/aerospace metadata, NACA airfoil generator, hole/fastener features, drawing/GD&T basics, provenance fields | **Started — Slice A (NACA airfoil) implemented.** A NACA 4-digit section generator (closed trailing edge, cosine-spaced sampling) is a first-class planned operation that builds a real watertight solid through the approved/executed path, and is recorded in the feature model as the section-extrude it actually is. Still open: editable airfoil feature-tree parameters, wing/tip features, fastener libraries, drawing/GD&T. | `crates/kernel/src/aero.rs` (generator + tests), `PlannedOperation::CreateNacaAirfoil` (canonical discriminant 43), native validation, daemon tag `create_naca_airfoil`, Modelling panel "Aerospace" group. |
| **Phase 3 — Verification & Analysis** | Prove designs, don't just model them | FEA expansion beyond boxes (cylinders/prisms first), load-case presets, mesh quality view, safety factor reporting, deterministic analysis reports | **Partially achieved (baseline only).** Box linear-elastic tetrahedral FEA exists per matrix; no cylinder/prism/general solid coverage yet. | Need kernel/FEA mesh + solver expansion and UI/reporting. |
| **Phase 4 — Manufacturing & Release** | Make outputs shop/audit ready | 2.5D CAM maturity, toolpath verification, post processors, release package (STEP+drawing+BOM+certificate), signed manifest/provenance | **Partially achieved (baseline only).** STEP export, N1 Ed25519 certificates, engineering package groundwork exist; CAM limited. | Extend CAM kernel/UI; connect release package workflow. |
| **Phase 5 — Assemblies & Systems** | Design aerospace systems, not just parts | Assembly mates/constraints, interference detection, exploded views, configuration management, subsystem composition | **Not started.** | Major kernel + UI + persistence work; plan after core part workflow is solid. |
| **Phase 6 — Aerospace Compliance & On-Prem** | Deployable in controlled environments | On-prem installer/profile, RBAC, audit logs, export-control licensing hooks, encrypted local project storage options, compliance documentation templates | **Not started (foundation exists).** Offline-first and cert signing foundations exist; formal compliance/on-prem productization missing. | Be careful with legal/compliance claims; implement controls and evidence. |
| **Phase 7 — Learning, Tutorials & Adoption** | Make it usable by students and teams fast | Interactive in-app tutorials, aerospace sample projects, curriculum packs, video-quality demos, docs | **Not started (content gap).** | Prioritize "Design a mounting bracket" and "NACA wing rib" tutorials. |

---

## 3. Immediate Execution (this session)

### A. Resolve Git/Local (safe hygiene first)
- [ ] Inventory untracked files into: **keep/commit**, **gitignore**, **delete/local-only**.
- [ ] Add ignore rules for generated junk (`*.tsbuildinfo`, `__pycache__/`, `test-results/`, `ui_*.xml`, `ui-tree*.txt`, `*.log`, `.tmp*`, local capture scripts/artifacts as appropriate).
- [ ] Stage real docs/code/assets intentionally (no blind `git add -A`).
- [ ] Run quick verification: `cargo check --workspace` (if feasible) and/or targeted frontend checks.
- [ ] Commit with clear message and push to `origin/fix/branding-media`.
- [ ] Report exactly what was synced and what remains local/blocked.

### B. Start Building (first aerospace increment)
- [x] **Pick one vertical slice:** NACA airfoil generator (kernel op + IPC + UI entry + test).
- [x] Implement smallest verifiable increment — kernel generator, planned operation, native validation, daemon tag, panel UI.
- [x] Add/adjust tests — 6 kernel tests (geometry, symmetry, area integral, plan/summary/parameters, execution refusal, watertight build) + 1 native validation test.
- [x] Document achieved result and next blocker (see Slice A below).

**Recommended first build slice:** *Save As / native dialog + project save flow verification* (unblocks user workflow), then *NACA 4-digit airfoil generator* (high-value aerospace signal, bounded scope).

---

## 4. Phase Exit Criteria (Definition of Done)

- **Phase 1 done when:** working tree is clean or intentionally scoped; local and origin synced; build checks documented; junk ignored.
- **Phase 2 done when:** a user can generate an aerospace profile/part with correct units/material metadata and export it.
- **Phase 3 done when:** FEA results are reproducible, scoped, and reported with assumptions/limits.
- **Phase 4 done when:** a part can go from model -> drawing/BOM/CAM/release package with traceable artifacts.
- **Phase 5 done when:** multi-part aerospace assemblies can be constrained, checked, and revised.
- **Phase 6 done when:** on-prem/controlled deployment has RBAC, audit trail, and documented compliance-support workflows (no over-claims).
- **Phase 7 done when:** a new aerospace student can complete an in-app tutorial and produce a verified artifact offline.

---

## 5. Status Snapshot (honest)

- **Reports visible locally:** yes, in `docs/`.
- **Reports visible on GitHub:** pending commit/push.
- **Aerospace roadmap defined:** yes (this document).
- **Aerospace features implemented:** Slice A (NACA 4-digit airfoil) plus the AERO-004 workbench: editable airfoil feature kind, kernel inspection/checks, Selig/Lednicer `.dat` import/export, NACA five-digit standard-camber sections, and a two-station lofted wing. Offline tutorials are in `docs/aerospace/TUTORIALS.md`.
- **Main blockers:** the Tauri NSIS bundle step in this shell (link.exe 143); the new workbench has not been clicked through in the packaged app (kernel, native command and type checks are the evidence).

---

## 6. Slice A — NACA Airfoil (achieved)

**What it does.** Choose *Airfoil* in the Modelling panel, set thickness, camber, camber
position, chord, span and chordwise sampling, and ZylForge generates the NACA four-digit
section (NACA 0012, 2412, 4412 …) and extrudes it `span` mm along +Z through the same
approved-plan → execution path every other operation uses. The result is a real watertight
solid with a kernel-measured volume, not a mesh preview.

**What is exact.** The section comes from the published four-digit formulae: the half
thickness polynomial with the closed-trailing-edge coefficient, and the two-arc mean camber
line. The polygon is cosine-spaced (dense at the leading and trailing edges) and returned as
a single closed loop with no repeated point.

**What was verified.**
- NACA 0012 peaks at 12.0013 % thickness (the closed-TE polynomial's true maximum) and is
  symmetric about the chord line.
- NACA 2412 peaks at 2 % camber, 40 % chord, and matches its 12 % thickness.
- Section area matches the analytic integral (0.681 · t · c²) within 1 %.
- A 100 mm chord × 40 mm span NACA 0012 builds watertight at ≈ 32.7 cm³.
- Out-of-range parameters (thickness > 40 %, camber > 9 %, zero chord, < 8 points) are
  refused at the native boundary and at execution, never clamped.

**What it is not (honest limits).**
- Four-digit and standard five-digit (Q = 0) families only. Six-series, reflexed
  five-digit and arbitrary coordinate sections are not implemented.
- No aerodynamic analysis (lift/drag) is claimed — this is geometry only.
- Chord runs along +X and thickness along +Y; the two-station wing lofts along Z but
  there is no built-in angle of attack, twist, sweep or dihedral yet.

## 7. AERO-004 workbench (achieved)

**Editable feature.** An airfoil is now recorded as `FeatureKind::NacaAirfoil` with its
thickness, camber, camber position, chord, span and sampling roles, so the existing
`edit_feature_parameters` path regenerates the solid after an edit. Five-digit sections
use `FeatureKind::Naca5DigitAirfoil`; a wing is recorded as the loft it really builds.

**Inspection and checks.** `NacaAirfoil::inspect()` returns designation, peak thickness and
its station, peak camber and station, the classic `1.1019·t²·c` leading-edge radius, the
trailing-edge gap, section area, centroid and extruded volume. Advisory manufacturing
checks flag a thin/closed trailing edge and a maximum thickness below a caller-supplied
minimum. These are geometric facts, not aerodynamic or certification claims.

**File interchange.** Selig and Lednicer `.dat` files parse into a closed polygon
(`parse_dat_points`); the four-digit generator exports Selig `.dat`. Malformed,
duplicate and non-finite coordinates are refused by name. Native commands
`airfoil_preview`, `airfoil_export_dat` and `airfoil_import_dat` expose the kernel
results to the UI. The panel's **Import .dat** tool plans the parsed polygon through the
normal `extrude_profile` path, so the stored feature is the real extrusion it builds.
Sections can also be downloaded as `.dat` or `.svg`; the airfoil forms carry NACA
0012/2412/4412 and 23012 presets with 44 px touch targets.

**Five-digit sections.** `CreateNaca5DigitAirfoil` (canonical discriminant 44) supports
the published 5/10/15/20/25% standard camber stations with linear scaling of the mean
line by design lift coefficient. Unpublished stations and reflexed camber are refused.

**Two-station wing.** `CreateWing` (canonical discriminant 45) generates root and tip
NACA sections and lofts them along Z with a ruled or smooth loft. It is a real lofted
solid; the plan reports a prismatoid volume estimate and the kernel measures the result.

**Tutorials.** `docs/aerospace/TUTORIALS.md` is an offline six-tutorial pack covering
generation, inspection, five-digit sections, a tapered wing, `.dat` round trips and the
manufacturing checks.

**Verification (this increment).** `cargo check --workspace` clean (one pre-existing
`KeyPair` unused-import warning); kernel `aero` tests pass (11, including inspection,
`.dat` round trip, malformed input and manufacturing checks); kernel history tests pass
(9, including an airfoil thickness edit changing the regenerated solid); plan airfoil,
five-digit and twin-station wing tests pass; desktop airfoil command tests pass;
`tsc --noEmit` clean for the desktop app and the MCP package; the modelling, panel and
icon-drift Vitest suites pass (121). The full `cargo test --lib` run was not completed in
this session, the app was not launched, and the new forms and section preview were not
viewed.

**Still open (honest).** Six-series and reflexed five-digit sections; more than two wing
stations plus twist/sweep/dihedral; DXF export; drag-and-drop file import; a dedicated
in-app tutorial player (the written pack is in `docs/aerospace/TUTORIALS.md` and the
learning-path entry points to it).