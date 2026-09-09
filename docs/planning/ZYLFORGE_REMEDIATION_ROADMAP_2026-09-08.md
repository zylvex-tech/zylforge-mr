# ZYLForge — Remediation & Build-Out Roadmap

**Date:** 2026-09-08
**Authority:** Engineering architecture document — implementation contract
**Source basis:** Forensic audit (`docs/audit/FORENSIC_TECHNOLOGY_AUDIT_2026-09-08.md`) + direct repository verification

---

# Executive Summary

ZylForge's CAD engine is real and tested: 26 parametric modelling operations, OCCT 8.0.0 via child-process isolation, HMAC-SHA256 approval, Ed25519 release certificates, FEA, CAM, engineering documentation, and 27 AI tools. The engineering core is sound.

The forensic audit identified five architectural gaps. **Verification against the actual repository reveals the situation is better and more nuanced than the audit initially stated:**

1. **Feature dependency graph** — ALREADY EXISTS (`model/graph.rs`, Kahn's algorithm, deterministic ordering). What's missing is expression evaluation, persistent storage of the graph, and regeneration integration with the session worker.
2. **Persistent topology naming** — A quantized geometric descriptor system ALREADY EXISTS (`geometry/mod.rs`). What's missing is face-level persistent references that survive topology-changing operations (booleans, fillets).
3. **Sketch system** — Profiles are inline parameters, not first-class entities. `EntityRefKind::Sketch` exists in the reference system but is unused.
4. **Assembly model** — Flat body registry. cadrum does NOT expose XDE/XCAF document APIs (TKXCAF only linked with color feature). Assembly requires a fundamentally new subsystem.
5. **main.rs decomposition** — 5,336 lines with clear extraction boundaries.

**The dependency graph reveals that items 1-3 are deeply coupled** — persistent topology identity enables stable feature references, which enables regeneration with sketch-on-face, which enables advanced features. Item 4 (assembly) is a separate major subsystem that depends on 1-3 being correct. Item 5 is independent and can proceed in parallel.

**Critical freeze point:** Advanced face-dependent features (sheet metal, complex surfaces, routing) must NOT be built until persistent topology references survive boolean/fillet/chamfer operations. Building them on transient IDs would require complete rewrite.

---

# Part 0 — Current Baseline

## Capability Reconciliation

| Layer | Count | Evidence |
|---|---|---|
| Rust `PlannedOperation` variants | 26 | `plan/mod.rs:36-162` |
| Rust `FeatureKind` variants | 28 | `model/mod.rs:200-277` (includes ImportStep + DraftAngle stub) |
| Session protocol capabilities | 25 | `protocol.rs:supported_capabilities()` (17 original + 8 Tier 2) |
| TypeScript `ModellingOperation` variants | 26 | `domain/modelling.ts:42-74` |
| AI engineering tools | 27 | `domain/ai/chatStore.ts:ENGINEERING_TOOLS` |
| AI tool routing (MODELLING_TOOL_NAMES) | 27 | `components/ai/AiEngineer.tsx:1096` |
| MCP tools | 42 | `mcp/zylforge-mcp/src/tools/` (6 groups) |
| Tauri IPC commands | 77 | `src-tauri/src/main.rs` |
| Frontend test files | 76 | vitest run |
| Frontend tests | 542 | vitest run |
| Kernel tests | 454 | cargo test (all `#[test]`, zero `#[tokio::test]`) |

**Discrepancy notes:**
- `FeatureKind` has 28 variants but `PlannedOperation` has 26 because `ImportStep` (file read, no plan) and `DraftAngle` (stubbed, plan exists but execution fails) are handled differently.
- Session protocol has 25 capabilities because `create_work_plane` and `create_work_axis` are metadata-only (no session op).
- MCP has 42 tools because it includes read-only tools (`list_operations`, `get_document`, `supported_check`, etc.) beyond the 27 modelling tools.

## Baseline Evidence Table

| System | Status | Evidence |
|---|---|---|
| Kernel capabilities | **CONFIRMED** | 26 PlannedOperation variants, 454 tests, full HMAC pipeline |
| Modelling operations | **CONFIRMED** | All 26 ops: plan → approve → execute → measure pipeline |
| Document model | **CONFIRMED** | `GeometryDocument` with `bodies` + `active_body_id`, body-centric flat registry |
| Feature model | **CONFIRMED** | `Feature` struct with id, kind, parameters, inputs, source_refs, state, provenance |
| Feature dependency graph | **CONFIRMED** | `model/graph.rs`: `derive_dependencies()`, `deterministic_order()` (Kahn's), `depends_on_any()` (DFS) |
| Regeneration model | **CONFIRMED** | `model/regenerate.rs`: `build_plan()` traverses dependency graph, `feature_intent()` resolves all 28 kinds |
| Topology identity | **CONFIRMED** | Quantized geometric descriptors, SHA-256 digest, cross-process stable, geometric edge keys |
| Sketch/profile model | **PARTIALLY CONFIRMED** | Inline `ProfileValue` (Polygon/Circle) as parameters; `EntityRefKind::Sketch` exists but unused; no first-class sketch entity |
| Assembly model | **ABSENT** | Flat body registry only; cadrum has no XDE/XCAF public API |
| Surface model | **ABSENT** | No surface-specific operations; cadrum has `offset_surface` and `bspline` but no surface querying |
| Sheet metal model | **ABSENT** | No sheet metal operations or state machine |
| Manufacturing model | **PARTIALLY CONFIRMED** | CAM toolpath + G-code (3 strategies); no DFM, no capability graph |
| FEA | **CONFIRMED** | Linear elastic solver (dense), tetrahedral mesher (box only), 5 materials |
| CAM | **CONFIRMED** | Contour/pocket/drill, G-code generation, feeds/speeds calculator |
| Drawing/documentation | **CONFIRMED** | Orthographic projections, BOM, cut-list, assembly steps |
| AI system | **CONFIRMED** | 4 providers, 27 tools, streaming, Socratic gatekeeper |
| MCP/tool integration | **PARTIALLY CONFIRMED** | 42 tools exist but NOT connected to desktop app |
| Rendering/viewport | **CONFIRMED** | Real Three.js PBR, procedural IBL, face/edge raycasting |
| Persistence/serialization | **CONFIRMED** | `.zylforge.json` schema v2, STEP AP214, Automerge CRDT |
| Release/provenance | **CONFIRMED** | Ed25519 certificates, HMAC approval, SHA-256 fingerprints |
| Concurrency model | **CONFIRMED** | Fully synchronous kernel, std::thread::spawn, std::process::Command |
| Networking/runtime | **CONFIRMED** | Blocking reqwest (cloud-http feature), no Tokio |
| Test coverage | **CONFIRMED** | 454 kernel tests, 542 frontend tests |

---

# Part A — Architectural Foundations

## A1. Feature Dependency Graph

### A1.1 Purpose

The dependency graph determines the order in which features are evaluated during regeneration and which features are blocked when an upstream feature is suppressed or fails.

### A1.2 Current State (verified)

**EXISTS and is functional.** `model/graph.rs` (149 lines):
- `derive_dependencies()` — builds `BTreeMap<FeatureId, Vec<FeatureId>>` from `inputs[].source_feature` and `source_refs[].origin`
- `deterministic_order()` — Kahn's algorithm with `(authored_index, id_bytes)` tiebreaker
- `depends_on_any()` — DFS transitive reachability
- `RegenerationPlan` — topological order + blocked features + execution intents

**What's missing:**
- Expression evaluation (`ParameterValue::Alias` resolves numeric aliases only; no `width/2` expressions)
- Persistent graph storage (graph is derived at runtime, not serialized)
- Incremental regeneration (currently regenerates everything, not just changed features)
- Feature rollback (can't insert a feature between existing ones without full regen)
- Undo/redo transactions

### A1.3 Blocking Effect

Blocks: parametric design (change dimension → propagate), configurations, incremental regeneration, feature insertion, undo/redo.

Does NOT block: current one-shot operations, AI tool calls, release certificates, FEA, CAM, drawings.

### A1.4 Size

**M (Medium)** — The core graph algorithm exists. Adding expression evaluation, persistent storage, and incremental regeneration touches ~5 files (model/mod.rs, parameter.rs, regenerate.rs, canonical.rs, serde_v3.rs).

---

## A2. Persistent Topology Naming

### A2.1 Purpose

Enable stable references to faces, edges, and vertices that survive topology-changing operations (booleans, fillets, chamfers, shell, patterns).

### A2.2 Current State (verified)

**Partially exists.** The quantized geometric descriptor system (`geometry/mod.rs:54-100`) provides:
- `geometric_edge_key()` — orientation-independent sorted endpoint + length string
- `stable_topology_descriptors()` — face descriptors (edge count + sorted lengths) and edge descriptors (sorted endpoints + length)
- `topology_digest` — SHA-256 over sorted descriptors, cross-process stable
- `EntityRef` with `EntityResolution` (Resolved/Invalidated/Ambiguous)
- `EdgeSetValue` deliberately excludes transient IDs (only `All` and `AtZ` at model layer)

**The OCCT edge-identity defect is documented and mitigated** — geometric keys used instead of TShape IDs for manifold checks.

**What's missing:**
- Face-level persistent references (currently only edge geometric keys)
- Reference resolution after topology-changing operations (how to find "the same face" after a boolean)
- Ambiguity detection (when two faces match equally well)
- Reference repair (when a reference can't be resolved)
- Split/merge tracking (when one face becomes two after a cut)

### A2.3 Blocking Effect

Blocks: sketches on faces, face-dependent features (draft, face-specific fillet), sheet metal (bend faces), assembly constraints (face mates), drawings (face-specific views).

Does NOT block: current edge selections (AtZ is geometric), current operations (they don't reference persistent faces).

### A2.4 Size

**L (Large)** — This is a research-grade problem. Commercial CAD systems spend years on persistent naming. The quantized descriptor foundation is solid, but face-level references after booleans/fillets require matching heuristics, ambiguity handling, and extensive testing with topology-changing operations.

---

## A3. First-Class Sketch System

### A3.1 Purpose

Enable 2D sketch entities with dimensions, geometric constraints, degrees of freedom, and a constraint solver — replacing inline profile parameters.

### A3.2 Current State (verified)

**Does not exist.** `ProfileValue` is a parameter type (Polygon/Circle), not a persistent entity. `EntityRefKind::Sketch` exists in the reference system but is unused. No constraint solver, no dimension entities, no DOF analysis.

### A3.3 Blocking Effect

Blocks: parametric sketches, sketch-on-face, sketch constraints, dimension-driven design, under/over-constrained detection.

Does NOT block: current profile-based operations (they work with inline numeric parameters).

### A3.4 Size

**XL** — A production sketch system with a geometric constraint solver is a major subsystem. The solver alone (2D geometric constraint satisfaction) is a well-studied but non-trivial engineering problem. Requires: 2D entity types, constraint types, solver, DOF analysis, sketch attachment to faces/planes, coordinate system management, serialization.

---

## A4. Assembly / Component Model

### A4.1 Purpose

Enable multi-component designs with component definitions, instances, transforms, joints/constraints, subassemblies, and BOM identity.

### A4.2 Current State (verified)

**Does not exist.** The document model is `GeometryDocument { bodies, active_body_id }` — a flat body registry. cadrum does NOT expose XDE/XCAF document APIs (TKXCAF only linked with color feature for STEP I/O). No component/instance/occurrence tree, no constraint solver, no DOF analysis.

### A4.3 Blocking Effect

Blocks: assemblies, subassemblies, BOM structures, interference checking, assembly-level features, component patterns.

Does NOT block: single-part design, current BOM generation (from measured volume × density).

### A4.4 Size

**SYSTEM-SCALE** — Assembly modeling is a fundamentally larger system than part modeling. Requires: component definition/instance model, occurrence tree, transform management, constraint solver (6 DOF per component), grounding, suppression, BOM identity, interference checking, assembly regeneration. This is not a feature — it's a new subsystem.

---

## A5. main.rs Decomposition

### A5.1 Purpose

Decompose the 5,336-line main.rs into domain modules so CAD, AI, persistence, and governance systems can evolve independently.

### A5.2 Current State (verified)

Clear extraction boundaries exist:

| Section | Lines | Responsibility | Extractable Size |
|---|---|---|---|
| Project persistence | 188-909 | Save/open/recovery/recent projects | ~720 lines |
| Institutional governance store | 2832-3114 | RBAC store, audit chain | ~280 lines |
| Decision authority store | 3116-3473 | Decision lifecycle store | ~360 lines |
| Workspace + education stores | 2619-2830 | Generic validated JSON stores | ~210 lines |
| AI provider management | 1946-2339 | Credentials, registration, testing | ~390 lines |
| Release certificate system | 1394-1538 | Key management, issue, verify | ~140 lines |
| Modelling validation | 1126-1306 | validate_modelling_operation | ~180 lines |

### A5.3 Blocking Effect

Does NOT block any CAD capability directly. But at ~100+ commands, the monolith becomes unmaintainable and merge conflicts become frequent.

### A5.4 Size

**M (Medium)** — Each extraction is mechanical (move functions + types to new module, re-export). No architectural changes needed. Risk is low because each section is already self-contained.

---

## Foundation Dependency Graph

```
                    ┌─────────────────────┐
                    │  main.rs            │
                    │  decomposition      │ (independent)
                    └─────────────────────┘
                              │
                              ▼
┌──────────────────┐   ┌──────────────────┐   ┌──────────────────┐
│  Topology        │──▶│  Feature Graph   │──▶│  Sketch          │
│  Identity        │   │  (enhanced)      │   │  System          │
│  (face-level)    │   │                  │   │                  │
└──────────────────┘   └──────────────────┘   └──────────────────┘
         │                      │                      │
         │                      ▼                      │
         │              ┌──────────────────┐           │
         │              │  Regeneration    │◀──────────┘
         │              │  (incremental)   │
         │              └──────────────────┘
         │                      │
         ▼                      ▼
┌──────────────────┐   ┌──────────────────┐
│  Advanced        │   │  Assembly        │
│  Features        │   │  Model           │
│  (SM, surfaces)  │   │                  │
└──────────────────┘   └──────────────────┘
```

**Hard dependencies:**
- Topology Identity → Feature Graph (stable references needed for dependency edges)
- Feature Graph → Sketch System (sketches reference faces/edges by persistent identity)
- Sketch System → Regeneration (sketch constraints must resolve during regen)
- All above → Advanced Features (sheet metal, surfaces need face references)
- All above → Assembly Model (assembly constraints reference part topology)

**Soft dependencies:**
- main.rs decomposition can proceed at any time (no dependency on other foundations)
- Topology Identity and Feature Graph enhancement can proceed in parallel (graph already exists)

**Parallelizable:**
- Rendering improvements, FEA improvements, CAM algorithms, website, documentation, computer-use infrastructure — all safe to proceed in parallel

---

# Part B — Foundation Build Order

| Stage | Foundation | Dependencies | Parallel Work | Must Complete Before | Reason |
|---|---|---|---|---|---|
| 0 | main.rs decomposition | None | All other work | Stage 1 | Reduces merge risk for subsequent stages |
| 1 | Topology Identity (face-level) | None | Rendering, FEA, CAM, docs, website | Stage 2 | Face references needed before feature graph can reference faces |
| 2 | Feature Graph enhancement | Stage 1 | Rendering, FEA, CAM, docs | Stage 3 | Enhanced graph with face references needed before sketches |
| 3 | Sketch System | Stage 2 | Rendering, FEA, CAM, docs | Stage 4, Stage 5 | Sketches need face attachment + constraint resolution |
| 4 | Regeneration (incremental) | Stage 3 | Rendering, FEA, CAM, docs | Stage 5, Stage 6 | Incremental regen needed before advanced features |
| 5 | Advanced Solid/Surface | Stage 4 | Rendering, docs | Stage 6, Stage 7 | Sheet metal and surfaces need persistent face refs + sketches |
| 6 | Assembly Model | Stage 4 | Rendering, docs | Stage 7 | Assembly needs part-level persistent references |
| 7 | Sheet Metal / Weldment / Routing | Stage 5, Stage 6 | Rendering, docs | None | These need everything above |

## Architectural Freeze Points

### FREEZE 1: Face-dependent advanced features

**Freeze:** Sheet metal, complex surface operations, routing, weldments.
**Why:** These require persistent face references that survive booleans/fillets. Building on transient IDs would require complete rewrite.
**Prerequisite removed when:** Topology Identity (face-level) passes verification gate for booleans, fillets, chamfers, shell, patterns.
**Safe parallel work:** Rendering, FEA (box-only), CAM (2.5D), documentation, website, computer-use infrastructure.

### FREEZE 2: Assembly constraints

**Freeze:** Assembly joints (mate, flush, angle, tangent, insert), DOF analysis, subassemblies.
**Why:** Assembly constraints reference part topology. Without persistent references, constraint targets break on regeneration.
**Prerequisite removed when:** Feature Graph + Topology Identity are production-safe with regeneration.
**Safe parallel work:** Component definition/instance model (data structures only, no constraint solver), BOM structure, part number management.

### FREEZE 3: Parametric design

**Freeze:** Expression evaluation (`width/2`), dimension-driven design, configurations.
**Why:** Expressions need a constraint solver and deterministic resolution order. The current `ParameterValue::Alias` handles numeric aliases only.
**Prerequisite removed when:** Sketch System with constraint solver is production-safe.
**Safe parallel work:** AI reasoning over engineering state, DFM analysis, performance instrumentation.

---

# Part C — CAD Tool Expansion

## C1. Solid Parametric Modeling

| Tool | Verdict | Evidence | Foundation Dep | OCCT Native | ZylForge Work | Size | Stage | Do Not Build Yet? |
|---|---|---|---|---|---|---|---|---|
| Extrude | CONFIRMED | Full pipeline | None | Yes | Done | — | — | — |
| Revolve | CONFIRMED | Full pipeline | None | Yes | Done | — | — | — |
| Sweep | CONFIRMED | Full pipeline | None | Yes | Done | — | — | — |
| Loft | CONFIRMED | Full pipeline | None | Yes | Done | — | — | — |
| Coil | ABSENT | — | Topology Identity | Partial | Custom helix sweep algorithm | L | 5 | Yes — needs persistent refs for coil axis |
| Rib & Web | ABSENT | — | Topology Identity, Sketch | Partial | Thin-wall extrusion + boolean | L | 5 | Yes — needs sketch-on-face |
| Hole | CONFIRMED | Compound: cylinder + boolean | None | Yes | Done | — | — | — |
| Fillet | CONFIRMED | Full pipeline | None | Yes | Done | — | — | — |
| Chamfer | CONFIRMED | Full pipeline | None | Yes | Done | — | — | — |
| Shell | CONFIRMED | Full pipeline | None | Yes | Done | — | — | — |
| Thread | ABSENT | — | Topology Identity | Partial | Helix sweep + boolean | L | 5 | Yes — needs persistent refs for thread faces |
| Draft | STUB | FeatureKind exists, session_op=None | Topology Identity | Yes (BRepOffsetAPI_DraftAngle) | cadrum C++ extension | M | 5 | Yes — needs cadrum extension |
| Boolean Union | CONFIRMED | Full pipeline | None | Yes | Done | — | — | — |
| Boolean Cut | CONFIRMED | Full pipeline | None | Yes | Done | — | — | — |
| Boolean Intersect | CONFIRMED | Full pipeline | None | Yes | Done | — | — | — |
| Thicken/Offset | CONFIRMED | OffsetActive → offset_surface | None | Yes | Done | — | — | — |

## C2. Freeform / Organic Modeling

| Tool | Verdict | Foundation Dep | OCCT Native | ZylForge Work | Size | Stage | Do Not Build Yet? |
|---|---|---|---|---|---|---|---|
| Box/Cylinder/Sphere/Torus | CONFIRMED | None | Yes | Done | — | — | — |
| Plane | CONFIRMED | None | Yes (WorkPlane) | Done | — | — | — |
| Quadball | ABSENT | None | Partial (sphere + boolean) | Wrap sphere + 6-face boolean | S | 1 | No |
| Edit Form / Push/Pull | ABSENT | Topology Identity | No | Mesh editing subsystem | XL | 7 | Yes — needs different representation |
| Translate/Rotate/Scale | CONFIRMED | None | Yes | Done | — | — | — |
| Vertex/Edge/Face editing | ABSENT | Topology Identity | Partial | Direct modeling API | L | 5 | Yes — needs persistent face/edge refs |
| Subdivide/Insert Edge/Bridge/Weld | ABSENT | — | No | Subdivision surface library | XL | 7 | Yes — needs different representation |
| T-Spline | ABSENT | — | No | Different geometry technology | SYSTEM-SCALE | 7 | Yes — needs subdivision surface engine |

## C3. Direct Modeling

| Tool | Verdict | Foundation Dep | OCCT Native | ZylForge Work | Size | Stage | Do Not Build Yet? |
|---|---|---|---|---|---|---|---|
| Move Face | ABSENT | Topology Identity | Yes (BRepTools) | Wrap OCCT face manipulation | M | 5 | Yes — needs persistent face refs |
| Size/Scale | CONFIRMED | None | Yes | Done (ScaleActive) | — | — | — |
| Delete Face | ABSENT | Topology Identity | Yes (BRepBuilderAPI_Copy + remove) | Wrap OCCT | M | 5 | Yes — needs persistent face refs |
| Replace Face | ABSENT | Topology Identity, Sketch | Yes (BRepTools_QuasiOrthol) | Wrap OCCT + face matching | L | 5 | Yes — needs persistent face refs + sketch |

## C4. Surface Modeling

| Tool | Verdict | Foundation Dep | OCCT Native | ZylForge Work | Size | Stage | Do Not Build Yet? |
|---|---|---|---|---|---|---|---|
| Extrude/Revolve/Sweep/Loft Surface | ABSENT | Topology Identity | Yes (OCCT surface APIs) | Wrap + surface entity model | L | 5 | Yes — needs surface entity + persistent refs |
| Boundary Patch | ABSENT | Topology Identity | Partial (GeomPlate) | Algorithm + surface model | L | 5 | Yes |
| Stitch/Unstitch | ABSENT | Topology Identity | Yes (BRepBuilderAPI_Sewing) | Wrap + topology tracking | M | 5 | Yes |
| Trim/Extend Surface | ABSENT | Topology Identity | Yes (BRepOffsetAPI_ThruSections) | Wrap + face matching | L | 5 | Yes |
| Sculpt | ABSENT | — | No | Custom algorithm | XL | 7 | Yes — needs mesh + B-Rep hybrid |

## C5. Sheet Metal

| Tool | Verdict | Foundation Dep | OCCT Native | ZylForge Work | Size | Stage | Do Not Build Yet? |
|---|---|---|---|---|---|---|---|
| Base Face/Tab | ABSENT | Topology Identity, Sketch | No | Sheet metal state machine | XL | 6 | Yes — needs all foundations |
| Flange | ABSENT | Topology Identity | No | Bend algorithm + face tracking | XL | 6 | Yes |
| Contour Flange | ABSENT | Topology Identity, Sketch | No | Profile + bend | XL | 6 | Yes |
| Hem | ABSENT | Topology Identity | No | Fold algorithm | L | 6 | Yes |
| Bend | ABSENT | Topology Identity | No | Bend radius + K-factor | L | 6 | Yes |
| Cut | ABSENT | Topology Identity, Sketch | Yes (boolean) | Sketch-on-face + boolean | M | 6 | Yes |
| Corner Relief | ABSENT | Topology Identity | No | Relief geometry algorithm | L | 6 | Yes |
| Flat Pattern | ABSENT | Topology Identity | No | Unfold algorithm | XL | 6 | Yes — entire SM subsystem needed |

**OCCT has no native sheet metal module.** Sheet metal requires a dedicated state machine tracking bend sequences, K-factors, bend allowances, and flat-pattern generation. This is a major subsystem, not a wrapper.

## C6. Assembly / Structural

| Tool | Verdict | Foundation Dep | OCCT Native | ZylForge Work | Size | Stage | Do Not Build Yet? |
|---|---|---|---|---|---|---|---|
| Create/Place Component | ABSENT | Assembly Model | No (cadrum has no XDE) | Component definition/instance tree | XL | 6 | Yes — needs assembly architecture |
| Rigid Joint | ABSENT | Assembly Model, Topology Identity | No | Constraint solver (0 DOF) | L | 6 | Yes |
| Rotational/Slider/Cylindrical/Planar/Ball Joint | ABSENT | Assembly Model, Topology Identity | No | Constraint solver (1-6 DOF) | XL | 6 | Yes |
| Mate/Flush/Angle/Tangent/Insert | ABSENT | Assembly Model, Topology Identity | No | Constraint types + solver | XL | 6 | Yes |
| Frame Generator | ABSENT | Assembly Model | No | Structural profile library + placement | L | 6 | Yes |
| BOM | CONFIRMED | None | Yes (measured) | Done (volume × density) | — | — | — |

## C7. Weldment

| Tool | Verdict | Foundation Dep | OCCT Native | ZylForge Work | Size | Stage | Do Not Build Yet? |
|---|---|---|---|---|---|---|---|
| Preparation | ABSENT | Topology Identity | Partial | Edge/face preparation geometry | L | 6 | Yes |
| Cosmetic Weld | ABSENT | Topology Identity | No | Metadata + visualization | M | 6 | Yes |
| Fillet/Groove Weld | ABSENT | Topology Identity | Partial (fillet + sweep) | Weld geometry + metadata | L | 6 | Yes |
| Post-Weld Machining | ABSENT | Topology Identity | Yes (boolean) | Boolean + machining features | M | 6 | Yes |

## C8. Tube / Pipe / Cable / Harness

| Tool | Verdict | Foundation Dep | OCCT Native | ZylForge Work | Size | Stage | Do Not Build Yet? |
|---|---|---|---|---|---|---|---|
| Pipe Route | ABSENT | Routing Graph | No | Routing graph + sweep | XL | 7 | Yes — needs routing graph subsystem |
| Flexible Hose | ABSENT | Routing Graph | No | Flexible sweep + collision | XL | 7 | Yes |
| Harness/Wire | ABSENT | Routing Graph | No | Electrical routing graph | XL | 7 | Yes |

---

# Part D — Per-Feature Forensic Analysis

Consolidated matrix:

| Category | Tool | Current | Foundation Dep | OCCT Native? | ZylForge Work | Size | Stage | Do Not Build Yet? |
|---|---|---|---|---|---|---|---|---|
| Solid | Extrude | ✓ | — | Yes | Done | — | — | — |
| Solid | Revolve | ✓ | — | Yes | Done | — | — | — |
| Solid | Sweep | ✓ | — | Yes | Done | — | — | — |
| Solid | Loft | ✓ | — | Yes | Done | — | — | — |
| Solid | Coil | ✗ | Topology ID | Partial | Custom algo | L | 5 | Yes |
| Solid | Rib/Web | ✗ | Topology ID, Sketch | Partial | Thin-wall + boolean | L | 5 | Yes |
| Solid | Hole | ✓ | — | Yes | Done | — | — | — |
| Solid | Fillet | ✓ | — | Yes | Done | — | — | — |
| Solid | Chamfer | ✓ | — | Yes | Done | — | — | — |
| Solid | Shell | ✓ | — | Yes | Done | — | — | — |
| Solid | Thread | ✗ | Topology ID | Partial | Helix + boolean | L | 5 | Yes |
| Solid | Draft | Stub | Topology ID | Yes | cadrum extension | M | 5 | Yes |
| Solid | Boolean (3) | ✓ | — | Yes | Done | — | — | — |
| Solid | Thicken/Offset | ✓ | — | Yes | Done | — | — | — |
| Freeform | Primitives (4) | ✓ | — | Yes | Done | — | — | — |
| Freeform | Quadball | ✗ | — | Partial | Sphere + boolean | S | 1 | No |
| Freeform | Edit Form | ✗ | Topology ID | No | Mesh editing | XL | 7 | Yes |
| Freeform | Subdivide/Bridge/Weld | ✗ | — | No | Subdivision lib | XL | 7 | Yes |
| Freeform | T-Spline | ✗ | — | No | Different tech | SYS | 7 | Yes |
| Direct | Move Face | ✗ | Topology ID | Yes | Wrap OCCT | M | 5 | Yes |
| Direct | Delete Face | ✗ | Topology ID | Yes | Wrap OCCT | M | 5 | Yes |
| Direct | Replace Face | ✗ | Topology ID, Sketch | Yes | Wrap OCCT + matching | L | 5 | Yes |
| Surface | All surface ops | ✗ | Topology ID | Yes | Wrap + surface model | L | 5 | Yes |
| SM | All SM ops | ✗ | Topology ID, Sketch | No | SM state machine | XL | 6 | Yes |
| Assembly | All assembly ops | ✗ | Assembly Model | No | New subsystem | SYS | 6 | Yes |
| Weldment | All weld ops | ✗ | Topology ID | Partial | Weld geometry + metadata | L | 6 | Yes |
| Routing | All routing ops | ✗ | Routing Graph | No | Routing subsystem | XL | 7 | Yes |
| Analysis | FEA | ✓ | — | N/A | Done (dense solver) | — | — | — |
| Analysis | CAM | ✓ | — | N/A | Done (3 strategies) | — | — | — |
| Analysis | DFM | ✗ | — | No | Custom rules engine | L | 3 | No |
| Docs | BOM/Cut/Assembly/Drawing | ✓ | — | N/A | Done | — | — | — |

---

# Part E — Parametric Model Architecture

## Target Hierarchy

```
Project
├── Parameters (named, with optional expressions)
├── Imports (external STEP files)
├── Features (ordered by dependency graph)
│   ├── id: FeatureId
│   ├── kind: FeatureKind
│   ├── parameters: BTreeMap<String, ParameterValue>
│   ├── inputs: Vec<FeatureInput> (dependency edges)
│   ├── source_refs: Vec<EntityRef> (persistent topology refs)
│   ├── sketch: Option<Sketch> (first-class sketch entity)
│   ├── state: FeatureState
│   └── provenance: FeatureProvenance
├── Bodies (generated geometry, linked to features)
│   ├── step_bytes
│   ├── topology_digest
│   └── feature_id
├── Assembly (future)
│   ├── Component definitions
│   ├── Instances (with transforms)
│   └── Constraints
├── Manufacturing
│   ├── CAM setups
│   └── DFM rules
├── Documentation
│   ├── Drawings
│   ├── BOM
│   └── Cut lists
├── Evidence
│   ├── Measurements
│   ├── Constraints
│   └── Decision records
└── Release
    └── Certificates
```

## What EXISTS vs what's MISSING

| Concept | Status | Evidence |
|---|---|---|
| Feature IDs | ✓ | `FeatureId` (UUID newtype) |
| Dependency graph | ✓ | `graph.rs` (Kahn's, deterministic) |
| Parent/child | Derived | `derive_dependencies()` from inputs + source_refs |
| References | ✓ | `EntityRef` with Origin + EntityResolution |
| Parameters | ✓ | `ParameterValue` (Literal, Alias, Profile, EdgeSet, Boolean, FeatureRef) |
| Expressions | ✗ | Deliberately absent; `Alias` resolves numeric only |
| Regeneration | ✓ | `regenerate.rs` traverses graph |
| Invalidation | ✓ | `EntityResolution::Invalidated` |
| Suppression | ✓ | `Feature.suppressed` + `depends_on_any()` blocking |
| Rollback | ✗ | No feature insertion between existing features |
| Undo/redo | ✗ | No transaction system |
| Configurations | ✗ | No parameter variants |
| Derived parts | ✗ | No part-copy mechanism |
| Multi-body | ✓ | `GeometryDocument.bodies` |
| Sketch entity | ✗ | Inline ProfileValue only |
| Assembly | ✗ | Flat body registry |
| Deterministic fingerprint | ✓ | `canonical.rs` → SHA-256 |

## Foundational vs Later Extensions

**Foundational (must exist before advanced features):**
- Persistent topology identity (face-level)
- Enhanced dependency graph (with face references)
- First-class sketch entity with constraint solver
- Incremental regeneration

**Later extensions (can add after foundations):**
- Expression evaluation
- Undo/redo transactions
- Configurations
- Derived parts
- External references

---

# Part F — Topology Identity / Persistent Naming

## Current System

The quantized geometric descriptor system is production-quality for:
- Edge identity (geometric keys with sorted endpoints + quantized length)
- Topology digest (SHA-256 over sorted descriptors, cross-process stable)
- Degenerate edge filtering (zero-length pole edges)
- Manifold checking (geometric keys instead of TShape IDs)

## What's Needed for Professional CAD

**Face-level persistent references** that survive:
- Boolean operations (union adds faces, subtract removes faces, intersect creates new faces)
- Fillets (replace edges with blend faces, split adjacent faces)
- Chamfers (similar to fillets)
- Shell (remove faces, create offset faces)
- Patterns (clone faces with new identities)
- Imported STEP (faces have no prior identity)

## Strategy Options

1. **Geometric signature matching** — Match faces by geometric properties (surface type, area, centroid, bounding box, adjacent edge signatures). Pros: works across any operation. Cons: ambiguous for symmetric/repeated geometry.

2. **Feature-generated identity** — Each feature stamps identity onto the faces it creates. Pros: deterministic. Cons: breaks on topology-changing operations that modify existing faces.

3. **Hybrid** — Feature-generated identity with geometric fallback. Most robust but most complex.

**Recommendation:** Start with geometric signature matching (leverages existing quantized descriptor infrastructure), add ambiguity detection (flag when two faces match equally), and add feature-generated identity as a refinement layer.

## Acceptance Criteria

- Boolean union: new faces from tool body are identifiable as "from tool body"
- Boolean subtract: remaining faces are identifiable as "from target body minus cut"
- Fillet: blend faces are identifiable as "from fillet on edge X"; adjacent faces survive
- Shell: offset faces are identifiable as "shell of face X"
- Imported STEP: faces are identifiable by geometric signature
- Ambiguous cases: system reports `EntityResolution::Ambiguous` rather than guessing

---

# Part G — Sketch and Constraint System

## Current Profile Representation

`ProfileValue` is a parameter type, not an entity:
- `Polygon { points_mm: Vec<[f64; 3]> }` — 3D point list
- `Circle { r_mm, normal, center_mm }` — 3D circle

No 2D coordinate system, no constraints, no dimensions, no DOF.

## Production Requirements

1. **2D sketch entities:** Line, arc, circle, spline, point, construction geometry
2. **Dimensions:** Distance, angle, radius, diameter
3. **Geometric constraints:** Coincident, parallel, perpendicular, tangent, equal, symmetric, horizontal, vertical, fixed
4. **Solver:** 2D geometric constraint satisfaction (Newton-Raphson or graph-based)
5. **DOF analysis:** Report under-constrained, fully constrained, over-constrained, conflicting
6. **Sketch attachment:** To plane, face, or work plane with coordinate system
7. **External references:** Project geometry from other features
8. **Deterministic solving:** Same constraints → same geometry, always

## Features That Depend on Sketches

- Sketch-on-face (rib, web, cut, extrude from face)
- Sheet metal (bend profiles, cut profiles)
- Complex surface profiles
- Assembly component placement (sketch-based positioning)
- Drawing views (sketch-based section cuts)

---

# Part H — Assembly Architecture

## Why Flat Body Registry Is Insufficient

The current `GeometryDocument { bodies, active_body_id }` model:
- Has one "active" body — no multi-body editing
- Bodies are independent — no references between them
- No component concept — each body is unique, not instanced
- No constraint relationships — bodies can't be mated
- No transform management — bodies are origin-anchored
- No BOM identity — bodies have labels but no part numbers

## Production Requirements

1. **Component definitions** — Reusable part definitions with parameters
2. **Component instances** — Placed occurrences with transforms
3. **Occurrence tree** — Hierarchical (parts → subassemblies → assembly)
4. **Joints/constraints** — Mate, flush, angle, tangent, insert (6 DOF per component, solver removes DOF)
5. **Grounding** — First component fixed (0 DOF)
6. **Suppression** — Temporarily remove components without deleting
7. **BOM identity** — Part numbers, quantities, materials per component
8. **Interference checking** — Detect overlapping geometry between components
9. **Assembly regeneration** — Changing a part definition updates all instances

## cadrum Limitation

cadrum does NOT expose XDE/XCAF document APIs. TKXCAF is only linked with the `color` feature and used only for STEP I/O color preservation. Building assembly support requires either:
- Extending cadrum to expose XDE/XCAF APIs
- Building a ZylForge-native assembly model above the existing body system
- Using OCCT's XDE layer directly via CXX bridge

**Recommendation:** Build ZylForge-native assembly model. OCCT's XDE is complex and tightly coupled to OCAF; a simpler purpose-built model will be more maintainable and testable.

---

# Part I — main.rs Decomposition

## Recommended Module Boundaries

| Module | Responsibility | Current Lines | Commands |
|---|---|---|---|
| `commands/project.rs` | Project save/open/recovery/recent | 188-909 | save_project_file, open_project_file, list/remove/clear_recent_projects |
| `commands/recovery.rs` | Recovery snapshot management | 937-1006 | write/list/discard/clear_recovery_snapshot |
| `commands/geometry.rs` | Geometry pipeline (plan, execute, export, document) | 1066-1861 | plan_geometry_operation, plan_modelling_operation, execute_geometry_operation, export_geometry_operation, etc. |
| `commands/ai.rs` | AI provider management, chat, streaming | 1946-2495 | ai_capabilities, ai_register_provider, ai_chat_send, ai_chat_stream_start, etc. |
| `commands/release.rs` | Release certificate system | 1394-1538 | release_public_key, release_issue_certificate, release_verify_certificate |
| `commands/governance.rs` | Institution + decision stores | 2832-3473 | institution_*, decision_* |
| `commands/measurement.rs` | Provenance-bound measurements | 3475-3550 | measure_loaded_solid, measure_point_distance, measure_edge_angle |
| `commands/engineering.rs` | FEA, CAM, engdoc | 3552-3814 | fea_*, cam_*, engdoc_* |
| `commands/workspace.rs` | Workspace + education stores | 2619-2830 | workspace_store_*, education_store_* |
| `state.rs` | AppState definition + construction | 33-59, 3816-3926 | main(), AppState |
| `validation.rs` | Modelling operation validation | 1126-1306 | validate_modelling_operation |

## Migration Risk

**Low.** Each section is already self-contained with clear input/output boundaries. The main risk is import path changes affecting the 1,408-line test module. Recommendation: extract one module at a time, verify tests pass after each extraction.

---

# Part J — Computer-Use / OS Automation

## Current State

Zero computer-use infrastructure. No browser automation, screen capture, OCR, or OS automation in the application code.

## Recommended Architecture: Model C (Hybrid)

```
Computer-Use Provider (abstraction)
├── Visual/UI tasks → screenshot → agent → UI interaction
├── Engineering tasks → semantic ZylForge commands → approval → kernel
└── Safety boundary → all engineering mutations pass through HMAC approval
```

**Why Model C:**
- Model A (UI automation) is fragile — UI changes break automation
- Model B (semantic only) can't handle non-ZylForge tasks (file management, browser research)
- Model C lets computer-use handle visual/OS tasks while semantic tools handle CAD

## Safety Rule

**Computer-use must NEVER bypass the engineering authority boundary.** All geometry mutations must pass through `plan_modelling_operation` → HMAC approval → `execute_geometry_operation`. The computer-use agent is a caller, not a privileged actor.

## Where It Belongs

**Dedicated Rust process** (not in Tauri shell, not in kernel). Reasons:
- Tauri shell is already 5,336 lines
- Kernel must remain synchronous and pure
- Computer-use needs its own async event loop for screenshot polling
- Process isolation prevents computer-use crashes from affecting the app

## Tokio Decision

**NO for the kernel. ISOLATED-ONLY for computer-use.**

The kernel remains synchronous. If a computer-use provider needs async (e.g., WebSocket for screenshot streaming), it runs in its own Tokio runtime in a dedicated process, communicating with the Tauri shell via IPC. The existing `std::thread::spawn` model is sufficient for all current kernel work.

---

# Part K — AI Engineering Architecture

## Current Pipeline (verified)

```
User intent → AI tool call → plan_modelling_operation → HMAC → execute → geometry
```

Every stage is wired and tested. The AI proposes, the kernel determines, the user approves.

## What's Reusable for Advanced Features

| Component | Reusable For |
|---|---|
| Tool schema system | Feature graph reasoning (add graph query tools) |
| HMAC approval | All future operations (already universal) |
| Socratic gatekeeper | DFM analysis, assembly validation |
| Provider abstraction | Computer-use integration |
| Streaming architecture | Real-time regeneration feedback |

## Future Agent Architecture

```
AI Agent
├── Engineering tools (current 27 → future 100+)
├── Graph query tools (NEW: list features, dependencies, references)
├── Sketch tools (NEW: create sketch, add constraint, solve)
├── Assembly tools (NEW: create component, place, constrain)
├── DFM tools (NEW: check manufacturability, suggest improvements)
├── Computer-use tools (NEW: screenshot, click, type — through safety boundary)
└── All mutations → HMAC approval → kernel execution
```

---

# Part L — What to Freeze

| Feature | Why | Prerequisite | Safe Parallel Work |
|---|---|---|---|
| Sheet metal | Needs persistent face refs + sketch + bend state machine | Stages 1-4 complete | Rendering, FEA, CAM, docs |
| Assembly constraints | Needs persistent refs + component model | Stages 1-4 complete | Component data structures (no solver) |
| Routing/harness | Needs routing graph + persistent refs | Stages 1-6 complete | — |
| Complex surfaces | Needs persistent face refs + surface entity model | Stages 1-4 complete | Basic surface wrapping |
| Coil/Thread | Needs persistent refs for axis/face tracking | Stage 1 complete | — |
| Rib/Web | Needs sketch-on-face | Stages 1-3 complete | — |
| Parametric expressions | Needs constraint solver | Stage 3 complete | — |
| T-Spline/Subdivision | Needs different geometry technology | None (independent) | Can start anytime but is SYSTEM-SCALE |
| Undo/redo | Needs transaction system on feature graph | Stages 1-2 complete | — |
| Configurations | Needs parameter variants + regeneration | Stages 1-4 complete | — |

---

# Part M — Consolidated Dependency Roadmap

## Stage 0 — Architecture Lock (main.rs Decomposition)

**Objective:** Decompose main.rs into domain modules. No behavioral changes.

**Files affected:** `src-tauri/src/main.rs` → 10+ new modules under `src-tauri/src/commands/`

**Exit gate:** All 77 Tauri commands still registered, all existing tests pass, no behavioral change.

**Size:** M

---

## Stage 1 — Persistent Topology Identity (Face-Level)

**Objective:** Extend the geometric descriptor system to support face-level persistent references that survive boolean/fillet/chamfer operations.

**Architectural changes:**
- Add face geometric signatures (surface type, area, centroid, adjacent edge signatures)
- Add reference resolution with ambiguity detection
- Add `EntityResolution::Ambiguous` handling

**Files affected:** `geometry/mod.rs`, `model/reference.rs`, `model/regenerate.rs`, `geometry/occt_ffi.rs`

**Exit gate:** Face references survive: boolean union, boolean subtract, fillet (single radius), chamfer (single distance), shell. Ambiguous cases reported, not silently wrong.

**Size:** L

---

## Stage 2 — Feature Graph Enhancement

**Objective:** Enhance the dependency graph with face-level references and persistent graph storage.

**Architectural changes:**
- Store graph edges in serialized model (currently derived at runtime)
- Add face references to `EntityRef` usage in feature parameters
- Add incremental regeneration (only re-evaluate changed features + dependents)

**Files affected:** `model/graph.rs`, `model/mod.rs`, `model/regenerate.rs`, `model/serde_v3.rs`, `model/canonical.rs`

**Exit gate:** Change a dimension → only dependent features regenerate. Graph survives serialize/reopen/regenerate cycle. Fingerprint remains deterministic.

**Size:** M

---

## Stage 3 — Sketch + Constraint System

**Objective:** First-class 2D sketch entities with geometric constraint solver.

**Architectural changes:**
- New `Sketch` entity type (2D entities, constraints, dimensions)
- 2D geometric constraint solver
- Sketch attachment to planes/faces
- DOF analysis
- Integration with feature model

**Files affected:** New module `model/sketch.rs`, `model/mod.rs`, `model/geometry_value.rs`, `plan/mod.rs`, `model/regenerate.rs`

**Exit gate:** Sketch with 4 line segments + 2 distance constraints solves to correct geometry. Under/over-constrained detection works. Sketch on face survives face regeneration.

**Size:** XL

---

## Stage 4 — Incremental Regeneration

**Objective:** Only regenerate features affected by a change, in dependency order.

**Architectural changes:**
- Diff-based change detection (which parameters changed)
- Transitive dependency marking
- Partial document update
- Provenance preservation through regeneration

**Files affected:** `model/regenerate.rs`, `plan/mod.rs`, `model/canonical.rs`

**Exit gate:** Change one dimension → only downstream features regenerate. Upstream features unchanged. Fingerprint reflects only the engineering definition, not regeneration artifacts.

**Size:** M

---

## Stage 5 — Advanced Solid + Surface Features

**Objective:** Wrap remaining OCCT operations that need persistent face references.

**Features unlocked:** Move Face, Delete Face, Replace Face, surface operations, coil, thread, rib, web, draft (with cadrum extension).

**Prerequisites:** Stages 1-4 complete.

**Exit gate:** Move Face preserves downstream features. Surface extrude creates identifiable surface entity.

**Size:** L

---

## Stage 6 — Assembly Architecture

**Objective:** Component definition/instance model with constraint solver.

**Features unlocked:** Create/Place Component, joints, subassemblies, BOM identity, interference checking.

**Prerequisites:** Stages 1-4 complete.

**Exit gate:** Two components mated with 3 constraints → correct positioning. BOM correctly counts instances.

**Size:** SYSTEM-SCALE

---

## Stage 7 — Sheet Metal / Weldment / Routing

**Objective:** Domain-specific subsystems.

**Prerequisites:** Stages 5-6 complete.

**Size:** SYSTEM-SCALE each

---

## Parallel Track — Computer-Use

**Objective:** Isolated computer-use provider architecture.

**Can start:** Anytime (no dependency on CAD foundations).

**Size:** L

---

# Part N — Feature Expansion Matrix

(See Part C/D consolidated matrix above — all 8 categories × every tool)

---

# Part O — Risk Register

| # | Risk | Probability | Severity | Affected | Mitigation | Blocks Release? |
|---|---|---|---|---|---|---|
| 1 | Persistent topology failure (face refs break on boolean) | Medium | Critical | All face-dependent features | Geometric signature matching + ambiguity detection + extensive testing | Yes |
| 2 | Feature graph corruption (stale dependencies) | Low | High | Regeneration | Deterministic ordering + cycle detection + fingerprint verification | Yes |
| 3 | Regeneration nondeterminism | Low | High | Fingerprint, approval | Canonical JSON + sorted keys + float bit encoding | Yes |
| 4 | Sketch solver instability | Medium | High | Parametric design | Well-studied algorithms (Newton-Raphson); extensive test corpus | Yes |
| 5 | Assembly constraint instability | Medium | High | Assembly | Standard 6-DOF solver; ground-truth test cases | Yes |
| 6 | Schema migration | Medium | Medium | All persistence | Versioned schema (v2 exists); backward-compatible migration | No |
| 7 | Performance degradation | Low | Medium | Large models | Sparse solver for FEA; incremental regen; lazy evaluation | No |
| 8 | OCCT upgrade compatibility | Low | Medium | Geometry kernel | Vendored OCCT; upgrade only with full test suite | No |
| 9 | AI-generated invalid plans | Low | Medium | AI system | HMAC binding + kernel validation + approval gate | No |
| 10 | Computer-use authorization bypass | Low | Critical | Security | All mutations through HMAC; computer-use is a caller, not privileged | Yes |
| 11 | Provenance corruption | Low | High | Release certificates | SHA-256 fingerprints + Ed25519 signatures + canonical JSON | Yes |
| 12 | main.rs decomposition regression | Low | Low | All commands | Extract one module at a time; verify tests after each | No |

---

# Part P — Inventor-Parity Reality Check

1. **Is full Inventor-parity achievable on current architecture?** No. Assembly, sheet metal, and routing represent fundamentally larger system scales than the current body-centric CAD kernel. Solid part modeling and surface modeling are natural extensions.

2. **Natural extensions of current OCCT architecture:** Solid part modeling (most ops), surface modeling (OCCT APIs exist), direct modeling (OCCT BRepTools), FEA (solver improvements), CAM (more strategies).

3. **New major subsystems:** Sketch system (constraint solver), assembly model (component tree + constraint solver), sheet metal (state machine + unfold algorithm), routing (graph library).

4. **Additional geometry technologies:** T-Spline/subdivision surfaces (different representation entirely), mesh editing (hybrid B-Rep/mesh).

5. **Assembly/weldment/routing vs current scale:** Yes — these are fundamentally larger. The current system processes one body at a time. Assembly manages hundreds of components with constraint solving. Routing manages spatial graphs with collision detection.

6. **What must become true:** Persistent topology naming, feature dependency graph with expression evaluation, sketch system with constraint solver, assembly component model. These four foundations must be production-quality before "professional CAD" is credible.

7. **Claims that should NOT be made today:** Assembly capability, sheet metal, routing, weldments, T-Spline modeling, real-time collaboration, configurations, parametric expressions.

---

# Part Q — Final Architectural Verdict

## CURRENT STATE

ZylForge is a real, tested, offline-first desktop CAD application with 26 parametric modelling operations backed by OCCT 8.0.0, HMAC-SHA256 approval, Ed25519 release certificates, FEA, CAM, engineering documentation, and 27 AI tools. The engineering core is sound. The feature dependency graph exists (Kahn's algorithm, deterministic ordering). The topology descriptor system is production-quality for edge-level identity. The viewport renders real OCCT tessellation with PBR materials.

## TARGET STATE

A professional parametric CAD system with persistent topology naming (face-level), expression-driven parameters, first-class sketches with constraint solving, incremental regeneration, assembly modeling with constraint solvers, sheet metal, surface modeling, and routing.

## REQUIRED TRANSITION

Five sequential stages (0-4) to establish foundations, then three parallel tracks (5-7) for advanced features:

```
Stage 0: main.rs decomposition (M, independent)
Stage 1: Face-level topology identity (L)
Stage 2: Feature graph enhancement (M)
Stage 3: Sketch + constraint system (XL)
Stage 4: Incremental regeneration (M)
    ↓
Stage 5: Advanced solid/surface (L) ── parallel ── Stage 6: Assembly (SYS) ── parallel ── Stage 7: SM/Weld/Routing (SYS)
```

## DO NOT BUILD YET

- Sheet metal (needs Stages 1-4)
- Assembly constraints (needs Stages 1-4)
- Routing/harness (needs Stages 1-6)
- Complex surfaces (needs Stages 1-4)
- Coil/thread (needs Stage 1)
- Rib/web (needs Stages 1-3)
- Parametric expressions (needs Stage 3)
- T-Spline/subdivision (SYSTEM-SCALE, independent but massive)
- Undo/redo (needs Stages 1-2)
- Configurations (needs Stages 1-4)

## SAFE PARALLEL WORK

- Rendering improvements (PBR, performance, selection UX)
- FEA improvements (sparse solver, more element types, more geometry)
- CAM improvements (more strategies, post-processors, tool library)
- Engineering documentation (PDF export, drawing dimensioning)
- Website deployment
- Computer-use infrastructure (isolated subsystem)
- Education content
- Performance instrumentation
- main.rs decomposition (Stage 0)

## BIGGEST TECHNICAL RISK

**Persistent topology naming for faces after boolean/fillet operations.** This is the single gate that determines whether ZylForge can become professional CAD or remain a collection of OCCT operations. The quantized edge descriptor system provides a strong foundation, but face-level references after topology-changing operations require matching heuristics that must handle symmetric geometry, face splits, and face merges without silently resolving to the wrong entity. Getting this wrong means every downstream feature (sketches, sheet metal, assembly constraints) inherits the instability.

## BIGGEST ARCHITECTURAL OPPORTUNITY

**The synchronous kernel with HMAC approval pipeline is a significant competitive advantage.** Most CAD systems have complex async architectures that make deterministic verification difficult. ZylForge's synchronous, HMAC-gated pipeline makes every operation verifiable and reproducible — exactly what engineering, education, and defense audiences need. This architecture should be preserved and extended, not replaced.

## TOKIO VERDICT

**NO for kernel. ISOLATED-ONLY for computer-use.**

The kernel is fully synchronous by design. All 454 tests are `#[test]`, zero `#[tokio::test]`. The `std::thread::spawn` + `std::process::Command` model is sufficient for all current work. A computer-use subsystem may need its own async runtime, but it must be process-isolated from the kernel.

## COMPUTER-USE VERDICT

**Prepare the abstraction now (ComputerUseProvider trait), implement later.** The semantic command interface (27 AI tools, 42 MCP tools, 77 IPC commands) is already the right integration surface. Computer-use should be a caller through this interface, never a privileged actor. Build as a dedicated Rust process with its own lifecycle.

## INVENTOR-PARITY VERDICT

ZylForge can credibly achieve Inventor-level solid part modeling, surface modeling, FEA, CAM, and engineering documentation on the current OCCT foundation with the five-stage remediation described above. Assembly modeling is achievable as a new subsystem above the existing architecture. Sheet metal and routing are achievable but represent major subsystem efforts (SYSTEM-SCALE each). T-Spline/freeform modeling requires a fundamentally different geometry technology and should not be attempted on the OCCT B-Rep foundation. Full Inventor parity across all eight categories is not realistic on any single architecture — Inventor itself uses multiple geometry kernels. The honest path is to dominate in solid/parametric/manufacturing (where ZylForge's OCCT foundation is strong), build assembly as a purpose-built subsystem, and defer T-Spline to a future multi-kernel architecture if it becomes a business requirement.
