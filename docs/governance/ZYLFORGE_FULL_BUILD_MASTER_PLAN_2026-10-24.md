# ZYLFORGE FULL BUILD MASTER PLAN

<!-- BEGIN GENERATED: capability-summary -->
> **GENERATED BLOCK - do not edit by hand.** Registry `docs/governance/ZYLFORGE_PRODUCTION_CAPABILITY_REGISTRY_V1.csv`
> holds **357 capabilities across 28 domains** -
> **82 proven** (23.0%), 88 UI_WIRED,
> 23 PARTIAL, 164 NOT_IMPLEMENTED.
> Code registers **41 modelling operations** in 7 groups, **42 MCP
> propose-only modelling tools**, **154 Tauri IPC commands**, **4 AI provider types**.
> Full table: `docs/generated/CAPABILITY_SUMMARY.md`. Regenerate: `node scripts/gen-capability-report.mjs`.
<!-- END GENERATED: capability-summary -->

> **HISTORICAL SNAPSHOT (2026-10-24).** The narrative below is the owner's governing plan of that date. Its counts (348 rows, 46 MCP tools) are superseded by the generated block above; the registry CSV remains the machine authority for row status.

**The complete tool inventory, engine map, education/branding/help expansion, and the
completion register for every unfinished capability.**
Zylvex Technologies Limited (RC 9864490) · 2026-10-24 · Governing plan (supersedes no
gate reports; extends `ZYLFORGE_WAVE_D_E_F_ROADMAP_V1.md`)

---

## 1. The honest starting point (verified 2026-10-24)

The capability registry (`ZYLFORGE_PRODUCTION_CAPABILITY_REGISTRY_V1.csv`) holds **348
rows across 28 domains**. Verified status distribution:

| Status | Count | Meaning |
|---|---:|---|
| RUNTIME_VERIFIED | 20 | Proven end-to-end on the installed app |
| TESTED | 21 | Kernel-tested with named evidence |
| ACCEPTED | 8 | Owner-accepted (D1.4 sketch editing suite) |
| EVIDENCE_RECORDED | 10 | Kernel evidence captured, UI pending |
| IMPLEMENTED | 6 | Built, awaiting test harness |
| **Proven subtotal** | **65** | |
| UI_WIRED | 83 | In the product; awaiting runtime proof rows |
| PARTIAL | 22 | Real core, named remainder |
| NOT_IMPLEMENTED | 178 | Designed in the universe, not built |
| **Total** | **348** | |

**Production code is clean of fake success**: zero `todo!`/`unimplemented!` macros in
Rust, zero production stubs (the "mock" strings in the codebase are comments explaining
their absence). What remains unfinished is *unfinished*, marked honestly in the registry
— 200 rows of work (178 NOT_IMPLEMENTED + 22 PARTIAL) plus the wiring/education/help
gaps in §6–§8.

**MCP tool surface (updated this cycle): 46 tools** — 33 propose-only modelling tools
(19 previously + 14 added: sphere, cone, torus, scale, rotate, offset, sew, clean,
draft, wedge, sweep_cut, loft_cut, rib, web, helical_thread) + 13 read/executable.
Every modelling tool's provenance hash is now cross-language pinned against the kernel
(`plan::tests::mcp_canonical_hash_vectors_match`) and the daemon's operation gate was
fixed (it silently rejected `revolve_cut` and all six Wave-D2 ops; now one shared
`KNOWN_OPERATION_TAGS` constant of 33).

---

## 2. The full-build tool inventory (348 capabilities, by engine)

The full build's answer to "how many tools": **348 capabilities across 28 domains** —
the same order of magnitude as a SolidWorks/Inventor-class suite. Every row already has
a name, acceptance criteria and registry evidence field; the compact per-domain map
follows. (Full row-level detail: the registry CSV is the machine authority.)

### 2.1 Sketch & constraints engine — 43 tools (SKETCH)
Proven core: line, circle, point, rectangle, polygon, slot (43-row domain; 20 UI_WIRED
constraint/entity tools incl. tangent/concentric/distance/angle/fix, 8 editing tools
ACCEPTED: trim/extend/split/offset/mirror/transform/fillet/pattern). **Missing (6)**:
ellipse, spline, conic, construction geometry, text/equation curve, plus 3D projection
surfacing hooks. These unlock freeform design and are D1/D3 preconditions.

### 2.2 Part modelling engine — 46 tools (PART)
Proven/wired (28): box, cylinder, sphere, cone, torus, wedge, extrude, cut-extrude,
revolve, revolve-cut, sweep, sweep-cut, loft, loft-cut, thread, draft, shell, rib, web,
offset body, booleans (3), mirror, patterns (2), multi-body, suppression, work
plane/axis refs, parameter editing, Quick Parts. **Missing (12)**: user primitive,
emboss/deboss, wrap, thicken, split body (D2-E, designed), split face, path pattern,
variable pattern, feature reorder (D2-F), + 4 advanced. Plus **direct manipulation (12,
DIRECT)**: move/offset/rotate/delete-heal/replace face, push-pull, feature recognition,
blend edit — D2-G; only sew/cleanup wired today.

### 2.3 Surfacing & freeform engine — 20 tools (SURF 14 + FREEFORM 6)
**All missing.** 3D spline, helix/spiral (blocked on worker curve op — SURF-002),
projected/intersection/composite curves, extruded/revolved/swept/lofted/boundary
surfaces, fill/patch, continuity checking; subdivision cage modelling (6). This is D3 —
the largest single engine build.

### 2.4 Assembly & motion engine — 23 tools (ASM 15 + MOTION 8)
Wired: insertion, hierarchy, BOM, mass/CG (4 partial). **Missing (19)**: ground/mate
constraint set, rigid groups, patterns, replace, flexible subassemblies, simplified
reps, interference detection, contact sets, exploded state; joints, gear/rack/screw,
belt/chain, motors, loads, kinematic simulation, dynamics, result plots. D4.

### 2.5 Sheet metal engine — 11 tools (SHEET)
**All missing**: base/edge/contour flange, hem/jog, bend/fold/unfold, rip/corners,
lofted flange, form features, flat pattern, K-factor/bend tables, DXF flat export. D6.

### 2.6 Weldments engine — 7 tools (WELD)
Structural profiles, frame generator, joinery, connection elements, weld definition
missing (5); material take-off partial; cut list wired. D7 (the owner's trolley frame
is the acceptance specimen).

### 2.7 Drawings & PMI engine — 13 tools (DRAW)
Wired: base/projected/section views, title block, BOM (5). **Missing (8)**: advanced
views, exploded view, centre marks, hole/thread callouts, notes/leaders/balloons,
surface finish/weld symbols, **GD&T/FCF/datums**, 3D PMI/MBD. D8.

### 2.8 CAM engine — 15 tools (CAM)
Wired kernel-side: contour/pocket/drill/finish toolpaths, G-code with config,
feeds/speeds lookup, face boundary extraction; planning surface UI (partial).
**Missing (9)**: 2.5D milling op suite, hole cycles, 3D milling, turning, tool/holder/
machine libraries, stock/fixtures, feeds-speeds engine upgrade, toolpath simulation and
collision, setup sheets. E5.

### 2.9 CAE engine — 12 tools (CAE)
Wired: linear static (partial — thermal verified 0% error; bending/modal documented
Tet4 limitations), steady thermal, no-fake-results enforcement. **Missing (6)**:
transient thermal, buckling, coupled thermal-stress, fatigue, advanced structural,
preprocessing/meshing UI. E3/E4 (hiring track per the 2026-09 directive).

### 2.10 Configuration engine — 7 tools (CONFIG)
**All missing**: dimensional/material/assembly variants, design tables, equations,
family-of-parts. D5.

### 2.11 Materials engine — 8 tools (MAT)
Wired: assignment (5 standard materials). **Missing (4)**: material families,
provenance-aware property records, thousand-record scale, fabrication metadata; fatigue
data partial. E1.

### 2.12 Engineering calculations — 13 tools (CALC)
Beam/column/plate partial. **Missing (10)**: shaft, bearing, gear, spring,
bolt/fastener, key/spline, belt/chain/pulley, weld sizing, fits/tolerances, thermal
expansion, machining parameters, calc→CAD parameter driving. E2.

### 2.13 Additive manufacturing — 6 tools (AM)
**All missing**: orientation advisor, support generation, build-plate layout,
printability analysis, lattices, slicing integration. E6.

### 2.14 Reverse engineering — 7 tools (REVERSE)
STL intake partial. **Missing (6)**: OBJ/PLY/point-cloud intake, mesh processing,
section extraction, primitive fitting, mesh-to-CAD fitting, deviation analysis. E8
(the "Reality-to-Model" loop; pairs with Truth OS §9).

### 2.15 Quality/inspection — 4 tools (QA)
**All missing**: inspection dimensions/datums, measurement plans/FAI/CMM, nominal-vs-
measured, inspection reports. E7.

### 2.16 Reference/measure/datum engine — 18 tools (REF)
Largely proven (datums, projections, measurements, persistent references). Missing:
wall thickness, clearance analysis, moments of inertia.

### 2.17 Platform domains (63 tools)
DATA 12 (STEP/IGES/STL wired; DXF export, DWG/JT/Parasolid, 3MF/glTF, IFC, CSV/JSON
partial), COLLAB 11 (local store/save/recent proven; bundle sharing, team lifecycle,
cloud, rename/duplicate missing; sync adapter partial), GOV 12 (audit chain, decision
log, undo/redo proven; requirements traceability + sensor intake implemented), RENDER 9
(1 wired; PBR/lighting/production render missing — F1), ANIM 8 (all missing — F2), AI
15 (chat/gate/tool schema/auto-mode proven; model interrogation, error diagnosis,
domain copilots, optimization, job-pack generation missing — F3), EDU 7 (module
library + lecturer tools wired; interactive exercises + AI Tutor missing — F4),
IMMERSIVE 4 (all missing — F6), DELIVERY 5 (package surface wired; controlled export
bundle + job pack composition missing — F7), QA-DELIVERY overlap as listed.

---

## 3. Engines required in the full build (beyond today's)

| Engine | Status today | Becomes |
|---|---|---|
| Geometry kernel (OCCT 8.0.0 + Rust B-rep) | Proven, 944 tests | Stays; gains surface/freeform op surface (D3) |
| Sketch constraint solver (custom LLM) | Proven, rank-DOF diagnostics | Gains ellipse/spline entity support |
| Assembly constraint solver | Data model only | NEW: 3D mate solver (D4) |
| Motion/kinematics solver | Absent | NEW: joint simulation + dynamics (D4) |
| FEA solver suite | Partial (static/thermal) | CalculiX-class: buckling, fatigue, coupled (E3/E4 — hiring track) |
| CAM kernel | Contour/pocket/drill/finish + G-code | Multi-op milling, turning, simulation/collision (E5) |
| Sheet-metal fold engine | Absent | NEW: bend allowance/unfold (D6) |
| Mesh/reverse engine | STL intake | Point-cloud → CAD fitting (E8) |
| Render engine | Basic WebGL viewport | PBR pipeline (F1) |
| Animation engine | Absent | Keyframe timeline + output (F2) |
| Release/verify engine | Ed25519 + Merkle (proven) | Extends to Truth OS passports (concept doc 2026-10-24) |
| Daemon + MCP bridge | Real OCCT path (fixed this cycle) | Sidecar auto-start in the app |

---

## 4. When the 3D modelling features arrive (sequenced waves, no fake dates)

Waves gate on runtime journeys, not calendar promises. Sequence with effort class:

1. **NOW (shipped)** — parametric Quick Parts, sketch-on-face, direct depth-drag
   manipulation, metrics truth, full MCP surface (this cycle).
2. **Next build (Wave D2 close-out)** — D2-E split body (design approved in principle),
   D2-F path pattern + feature reorder, D2-G direct face ops (move/offset/rotate/delete/
   heal/replace) — this completes *advanced part modelling*. Registry rows PART-028/029/
   036/040, DIRECT-001..008 → close.
3. **Then D3** — surfacing: 3D splines, helix (needs worker curve op — named blocker),
   projected/intersection curves, surface creation/edits, continuity. FREEFORM after.
4. **D4** — assemblies + motion (new solver engines).
5. **D5** — configurations; **D6** sheet metal; **D7** weldments; **D8** drawings/GD&T/PMI.
6. **E-wave in parallel tracks** (E1 materials, E2 calcs, E3/E4 CAE, E5 CAM, E6 AM,
   E7 inspection, E8 reverse) — each opens when its design gate passes.
7. **F-wave** (render, animation, AI expansion, education, collaboration, immersive,
   job packs) — experience engines, after modelling stabilizes.

Honest total: the 178-row remainder is roughly 8–12 engine-quarters of sequenced work
with gates. The order above is dependency-derived from the roadmap doc; nothing is
skipped, nothing is stubbed.

---

## 5. The completion register — everything unfinished, owned

**Mocks/demos/stubs in production paths: ZERO** (verified by scan; the daemon's FEA
demo-box and measure/solid commissioning placeholders are the only runtime caveats —
both become real when E3/E7 open; both are labelled in responses today).

**Wiring backlog (kernel exists → user cannot reach it):**
- `engdoc generate_section_cut` — kernel API, no IPC/UI. Wire with D8 drawings work.
- CAM pocket/drill/finish/arc strategies — kernel APIs; `cam_generate_toolpath` IPC
  exposes the strategy set but the panel surfaces a subset. Full strategy UI in E5.
- `zylforge-watermark.svg` — asset present, zero references. Use in splash (§8).
- MCP 46 tools — **wired now** (mock-bridge fallback documented; daemon path real).
- Daemon auto-start from the desktop app (sidecar, like the step-parser) — next build.

**PARTIAL (22 rows)** — each has its remainder named in the registry; they close with
their domains (e.g. CAE-001 closes with E3 solver suite, COLLAB-006 sync adapter with
F5, DRAW-006 dimensions with D8, MAT-001 catalogue with E1).

---

## 6. Education, tutorials, animations — the full curriculum plan

Today: two stacks that must converge — the **Education vertical** (16 screens,
9 modules, lecturer tools) and **ZylForge Learn** (1 path, 5 courses, 19 modules, 13
written lessons, 1 Studio lesson, narration, progress store). Plan:

1. **Converge the stacks**: Learn becomes the content engine; Education vertical keeps
   the institution/lecturer surfaces. Fix the "6 vs 9 modules" registry drift; repair
   the CJK characters leaked into `lesson-dimensions-tolerances` theory text.
2. **Assessments**: the LessonRenderer already supports 17 section types incl.
   knowledge-check and numeric-exercise, and `learnModel.ts` defines Assessment types
   with `recordAssessmentAttempt` — **zero assessment sections exist in content**.
   Author assessments for all 13 lessons (F4).
3. **Certificates**: kernel-witnessed (Truth OS §Competence Truth) — the Learning
   Studio verdict + N3 attestation become signed Open Badges 3.0 credentials.
4. **Studio lessons beyond one**: a lesson per Quick Part (6), sketch constraints (4),
   FEA intro, CAM intro — the Studio engine validates against the REAL document.
5. **Animations**: grow the one procedural demo (ConcentricCircleDemo) into a
   procedural animation library (extrude, revolve, boolean, fillet, sheet-metal bend),
   each deterministic and reduced-motion aware; full keyframe engine remains F2.
6. **ZylMind Tutor**: today an explicit placeholder in LearnHome — wire to the local
   AI chat with evidence boundaries (AI proposes; kernel verifies) per AI-003/EDU-003.

## 7. Branding — full-surface consistency

Done: BRAND.md v2.0 canonical (product ZylForge, parent Zylvex Technologies, ZylMind AI
identity, promise "Engineering Intelligence. Proven by Evidence."), 6 runtime themes
with ~55 tokens each, consistent window/title/identifier naming. **Remaining:**

1. **Unify the token systems**: industrial.css (3,016 lines) still runs the legacy
   `--ind-*` system; port to `--zf-*` so themes actually restyle every screen.
2. **Splash screen**: use the unused `zylforge-watermark.svg`; About screen gains the
   parent-company line, logo artwork, and third-party licenses/credits (OCCT, Tauri,
   React, three.js — license surfaces are an enterprise-buyer gate).
3. **"Zylvex byline"** in About only (runtime stays "ZylForge" everywhere else).

## 8. Help system — SolidWorks/Inventor-class extensiveness

Today: 90 markdown articles, 18 static pages, 16 menu entries, honest
"planned-not-published" fallback. **The gap to the benchmark and the plan:**

1. **F1 context-sensitive help** — a global F1 handler maps the active route/tool to
   the matching help topic (extrude → extrude article; sketch → sketching). Next build.
2. **Help search** — one index over the 90 articles, client-side, in the Help hub and
   CommandPalette (`?` prefix). Next build.
3. **Rich tooltips** — every toolbar/button gets a tooltip with hint + shortcut +
   "Press F1 for help" affordance (benchmark parity).
4. **Guided tours** — coach-mark tours over the real workbench (first build, first
   sketch, first extrude), complementing the 6-step first-run wizard.
5. **Fill the `constraints/:topic` hole** — the route exists, content does not; write
   the 7 sketch-constraint articles.
6. **MainNavigation help links** — Help is currently reachable only via the menu bar;
   add the Learn/Help entries.

---

## 9. MCP — the complete 46-tool surface (listed, as directed)

**Propose-only (33)** — every kernel-executable op; each returns an `approval_required`
envelope whose provenance hash equals the kernel's `geometry_params_hash` (now
cross-language pinned):

`zylforge_model_create_box` box from origin to (dx,dy,dz) · `create_cylinder` Z-axis
cylinder · `create_sphere` origin sphere · `create_cone` +Z cone/frustum ·
`create_torus` origin torus · `translate` rigid translation · `rotate_active` axis
rotation · `scale_active` uniform scale · `offset_active` shell offset ·
`sew_active` topology heal · `clean_active` degenerate cleanup · `draft_angle` face
taper · `create_wedge` right-triangle wedge · `extrude_profile` profile along vector ·
`boolean` union/subtract/intersect · `fillet` edge rounding · `chamfer` edge bevel ·
`loft` section blend · `sweep` profile along spine · `revolve` profile about axis ·
`revolve_cut` revolve+subtract from named body · `sweep_cut` · `loft_cut` · `hole`
drill (through-all capable) · `shell` hollow · `rect_pattern` · `circ_pattern` ·
`mirror` (plane or work-plane ref) · `rib` reinforcement union · `web` rib network ·
`helical_thread` ridge representation · `work_plane` · `work_axis` reference geometry ·
`zylforge_release_issue_certificate` Ed25519 release proposal (key never leaves the
vault).

**Read/executable (13)**: `model_list_operations` (33 tags) · `model_get_document` ·
`fea_supported_check` · `fea_mesh_generate` · `fea_run_analysis` ·
`cam_feeds_speeds_lookup` · `cam_generate_toolpath` · `materials_list` ·
`materials_get` · `measure_loaded_solid` · `measure_point_distance` ·
`measure_edge_angle` · `release_verify_certificate`.

**Wiring state**: bridge auto-probes the local daemon (`:8787`) and falls back to the
labelled mock bridge; daemon path executes REAL OCCT. Fixed this cycle: daemon gate now
accepts all 33 tags; MCP selftest updated and green; kernel↔MCP hash vectors pinned.
Remaining wiring: desktop app spawns the daemon as a sidecar (next build, mirroring the
step-parser sidecar pattern).

---

## 10. Definition of DONE for the full build

1. All 348 registry rows RUNTIME_VERIFIED or TESTED with named evidence.
2. Zero PARTIAL rows; zero unwired kernel APIs.
3. Education: 2 stacks converged, assessments on every lesson, kernel-witnessed
   certificates, ≥25 Studio lessons, animation library.
4. Help: F1 everywhere, searchable, guided tours, zero empty routes.
5. Brand: one token system, splash + complete About, license surfaces.
6. MCP: 46 tools live against the auto-started daemon, zero mock fallbacks.
7. Every release carries the Truth OS passport chain (per the 2026-10-24 concept).

*This plan is the contract; the registry CSV is the scoreboard. Every wave closes with
its gate report or it did not happen.*
