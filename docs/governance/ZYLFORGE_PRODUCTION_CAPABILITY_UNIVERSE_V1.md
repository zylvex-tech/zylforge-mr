# ZylForge Production Capability Universe v1.0 (Canonical)

**Status:** GOVERNING · **Date:** 2026-09-29 · **Companion:** `docs/governance/STATUS_VOCABULARY.md` (GOVERNING), `ZYLFORGE_PRODUCTION_CAPABILITY_REGISTRY_V1.csv` (machine-readable enumeration), `ZYLFORGE_PRODUCTION_RECONCILIATION_2026-09-29.md`, `ZYLFORGE_WAVE_D_E_F_ROADMAP_V1.md`, `ZYLFORGE_REFERENCE_PRODUCT_ANGLE_GRINDER_V1.md`.

**Product definition.** ZylForge is an **AI-native Product Engineering & Manufacturing Operating System** covering design, engineering analysis, manufacturing, visualization, technical communication, education, automation, evidence, and delivery. It is not merely CAD, a calculator, a chatbot, or a renderer.

**Lifecycle spine.** CONCEPT → SKETCH → PARAMETRIC PART → SURFACE/FREEFORM → ASSEMBLY → MECHANISM → MATERIAL → ANALYSIS → MANUFACTURING → INSPECTION → DRAWING → BOM → RENDER → ANIMATION → EDUCATION/TECHNICAL COMMUNICATION → JOB PACK — with AI operating across the lifecycle under the ZylForge evidence philosophy: INTENT → PLAN → EVIDENCE → APPROVAL → EXECUTION → MEASUREMENT/VALIDATION → RECORDED RESULT. No simulated success.

## Registry rules

1. The **canonical machine-readable source is the registry CSV**. No prior canonical machine-readable registry existed (`ZYLCODE_CAPABILITY_MODEL.md` is referenced by STATUS_VOCABULARY.md but was never created; prior capability matrices in `docs/audit/` and `docs/architecture/` are audit snapshots, not registries). The CSV is now canonical; this document is its human-readable constitution.
2. **Status values** follow `STATUS_VOCABULARY.md` (internal ladder) mapped onto the governance directive's non-collapsed ladder. Status is a floor claim: TESTED implies IMPLEMENTED; UI_WIRED implies TESTED; RUNTIME_VERIFIED implies UI_WIRED. A capability can carry multiple evidence fields (implementation/test/UI/runtime) rather than one misleading status.
3. A FeatureKind enum, palette item, kernel op, or passing unit test **never proves** UI wiring; a passing test never proves runtime execution. Only recorded runtime journeys prove RUNTIME_VERIFIED.
4. No marketing totals. The count below is the **result of architecture**: **334 canonical capabilities across 28 domains**. Duplicate UI aliases were merged; materially different engineering operations were separated.
   **RECONCILIATION (2026-10-14):** this document is the 2026-09-29 architecture snapshot. The machine-readable authority is
   `ZYLFORGE_PRODUCTION_CAPABILITY_REGISTRY_V1.csv`, which now carries **347 unique capability IDs across the same 28 domains**
   (+13 later additions, chiefly the D1.5 REF-014..018 reference/datum rows and D2 planning rows). Every registry ID exists in this
   document's domain taxonomy; nothing was deleted. When the two disagree, the REGISTRY wins - it is parsed, gated
   (`scripts/registry_check.py` in CI) and advanced only on evidence; this narrative snapshot is not.
5. Every row answers: what is it, what exists today, what it depends on, when to build it, and how it will be proven.

## Domain table

| # | Domain | ID prefix | Capabilities | Definition |
|---|--------|-----------|-------------:|------------|
| 01 | Sketching & constraints | SKETCH | 43 | Geometry entities, editing, 19-constraint set, Jacobian-rank solver diagnostics |
| 02 | Parametric solid modelling | PART | 43 | Primitives, core features, booleans, patterns, multi-body, suppression |
| 03 | Direct modelling & repair | DIRECT | 12 | History-free edits, feature recognition, healing/sew/clean, validation |
| 04 | Curves & advanced surfacing | SURF | 14 | Curve/surface creation, editing, G0/G1/G2 continuity |
| 05 | Freeform / Sub-D | FREEFORM | 6 | Cage modelling and conversion to manufacturable B-Rep |
| 06 | Reference geometry & measurement | REF | 13 | Planes/axes/datums, persistent refs, measurement suite |
| 07 | Assemblies | ASM | 15 | Components, constraints, analysis, BOM, exploded states |
| 08 | Mechanisms & motion | MOTION | 8 | Joints, drivers, kinematics (distinct from animation) |
| 09 | Configurations & product families | CONFIG | 7 | Variants, suppression tables, design tables, equations |
| 10 | Sheet metal | SHEET | 11 | Flanges, bend state machine, flat pattern, K-factor, DXF |
| 11 | Weldments & fabrication | WELD | 7 | Structural profiles, frame generator, weld definition, cut list |
| 12 | Drawings, PMI & GD&T | DRAW | 13 | Views, annotations, GD&T, MBD |
| 13 | Materials & engineering data | MAT | 8 | Knowledge system, provenance-aware properties, families |
| 14 | Engineering calculations | CALC | 13 | Design accelerators; results drive CAD parameters |
| 15 | Simulation / CAE | CAE | 12 | Structural/thermal/modal/advanced; no-fake-results governance |
| 16 | CAM / CNC | CAM | 15 | Toolpath + G-code engines, strategies, resources, simulation |
| 17 | Additive manufacturing | AM | 6 | Orientation, supports, printability, slicing integration |
| 18 | Inspection & metrology | QA | 4 | Inspection planning, deviation, reports |
| 19 | Reverse engineering | REVERSE | 7 | Mesh intake, fitting, mesh-to-CAD, deviation |
| 20 | Visualization & rendering | RENDER | 9 | Viewport baseline, PBR, lighting, cameras, production render |
| 21 | Animation & technical communication | ANIM | 8 | Timeline, sequences, outputs (distinct from MOTION) |
| 22 | Data exchange | DATA | 12 | STEP/IGES/STL/mesh/project formats, BOM interchange |
| 23 | AI, automation & generative engineering | AI | 15 | NL modelling, plan/approval pipeline, providers, MCP, auto-mode |
| 24 | Education | EDU | 7 | Content, real exercises, AI tutor, evidence, RBAC |
| 25 | Collaboration & lifecycle | COLLAB | 6 | Project store, bundles, team lifecycle, local/cloud truth |
| 26 | Immersive / AR / VR | IMMERSIVE | 4 | Presentation → spatial review (future-scoped) |
| 27 | Delivery / job packs | DELIVERY | 5 | Package surface, controlled bundles, certificates, QR evidence |
| 28 | Governance & evidence | GOV | 11 | Approval authority, telemetry, audit chain, capability graph, fail-closed taxonomy |
| | **TOTAL** | | **334** | |

## Domain architecture principles (abridged)

- **SKETCH** must become a real constraint solver surface: DOF visualization, conflict identification, inference — kernel solver and 15 real constraints already exist; the production target is full accessibility (D1).
- **PART** is the heart: every feature must be separately registry-tracked; clicking Cylinder must produce a real editable cylinder, not an operation name.
- **MOTION ≠ ANIMATION.** Joints and physics are MOTION; keyframes and communication are ANIM. Exploded-state definition (ASM-015) is data, not animation.
- **MAT** is a knowledge system: properties carry value+unit+condition+temperature+source+provenance+confidence. Architecture is defined here; bulk data population is a later, separate activity.
- **CALC** results must drive CAD parameters through explicit auditable relations (CALC-013).
- **CAE** enforces no-coloured-picture-without-a-real-solver-result (CAE-012), and every analysis distinguishes preprocessing/meshing/solver/postprocessing/validation/provenance.
- **RENDER** is a first-class domain with a future dedicated Visualize workspace; engine selection is deliberately NOT made in v1.
- **AI** mutations always follow INTENT→PLAN→EVIDENCE→APPROVAL→EXECUTION→MEASUREMENT→RECORDED RESULT.
- **COLLAB/DELIVERY/GOV** preserve local-first truth and the fail-closed evidence system (approval tokens, telemetry JSONL, audit chain, capability graph).
- **IMMERSIVE** is future-scoped until repository evidence proves otherwise.

## Current-state summary (from registry; see Reconciliation for detail)

| Status | Count |
|---|---:|
| RUNTIME_VERIFIED | 16 |
| UI_WIRED | 70 |
| PARTIAL | 20 |
| TESTED | 11 |
| EVIDENCE_RECORDED (kernel-proven, no UI) | 10 |
| IMPLEMENTED | 2 |
| BLOCKED | 2 |
| NOT_IMPLEMENTED | 203 |
| **Total** | **334** |

No percentage-complete figure is computed: capabilities are not equal in engineering weight, and a single number would mislead. Where useful, per-domain "exists today" fractions are given in the Reconciliation document with their basis stated.
