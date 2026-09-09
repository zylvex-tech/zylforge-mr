# ZylForge Gap Matrix and Remediation Roadmap

> **Authority:** Produced by verified repository inspection on 2026-09-09.
> Every gap is classified by its verification status and mapped to a dependency-ordered
> remediation phase. This document does NOT authorize implementation — it is a planning
> artifact for owner review.

---

## 1. Gap Classification Vocabulary

| Status | Meaning |
|--------|---------|
| **VERIFIED** | Source exists, tests pass, production-quality |
| **PARTIAL** | Source exists but incomplete, thin, or has honest stubs |
| **DOCUMENTATION-ONLY** | Described in docs/specs but no source code exists |
| **MISSING** | Not described anywhere and not implemented |
| **ORPHANED** | Source exists but is disconnected from the rest of the system |
| **THIN** | Source exists but has minimal test coverage or is a data model only |

---

## 2. Gap Matrix

### 2.1 Kernel domain gaps

| Domain | Status | Evidence | Gap Description |
|--------|--------|----------|-----------------|
| Geometry engine | VERIFIED | 36 tests, real OCCT FFI | None — production ready |
| Modelling operations | VERIFIED | 49 tests, 26/27 ops | DraftAngle blocked on cadrum C++ extension |
| Feature dependency graph | VERIFIED | Kahn's algorithm in graph.rs | None |
| Provenance tracking | VERIFIED | 18 tests, HMAC attestation | None |
| Model serialization | VERIFIED | v3 wire format, round-trip tested | None |
| FEA solver | VERIFIED | 17 tests, validated results | Dense matrix limits mesh size; box-only geometry |
| CAM engine | VERIFIED | 19 tests, real feeds/speeds | None |
| Constraint evaluator | VERIFIED | 30 tests, unit normalization | None |
| Socratic gate | VERIFIED | 30 tests, real shape facts | None |
| Institution audit | VERIFIED | 13 tests, HMAC chain | None |
| Institution policy | VERIFIED | 5 tests, RBAC | None |
| Decision logging | VERIFIED | 26 tests, state machine | None |
| Release certificates | VERIFIED | 21 tests, Ed25519 | None |
| Measurement | VERIFIED | 8 tests, provenance-bound | None |
| Engineering docs | VERIFIED | 12 tests, BOM/cutlist/drawing | None |
| AI providers | VERIFIED | 13 tests, failover | None |
| Sync (CRDT) | VERIFIED | 3 tests, Automerge | **THIN**: 3 tests for a module that should support multi-device sync |
| EIM | **THIN** | 1 test, data model only | No evaluation logic; evaluation lives in constraint.rs |

### 2.2 Frontend domain gaps

| Domain | Status | Evidence | Gap Description |
|--------|--------|----------|-----------------|
| Modelling UI | VERIFIED | 22 ops, approval gate | None |
| Materials catalog | VERIFIED | 68 materials, search/filter | No component-level tests |
| FEA panel | VERIFIED | Full workflow, real data | Box geometry only |
| CAM panel | VERIFIED | Full workflow, G-code preview | None |
| Engineering docs panel | VERIFIED | BOM/cutlist/assembly/drawing | None |
| Measurement panel | VERIFIED | Distance/angle | None |
| Release certificate panel | VERIFIED | Issue/verify/QR | None |
| Education modules | VERIFIED | 9 modules, quiz keys | 54 of 62 routes still "coming-online" |
| Learning path | VERIFIED | Honest capability labels | Most steps planned, not live |
| Institution admin | VERIFIED | Local-first store | No real multi-tenancy |
| Team spaces | **PARTIAL** | Local store, no tests | No real collaboration, no test coverage |
| AI chat | VERIFIED | Streaming, tool calls, persistence | None |
| AI voice | VERIFIED | Two capture paths | WebView2 dependency |
| AI auto-mode | VERIFIED | 3 levels, scope restrictions | None |
| Constraint service | VERIFIED | Real kernel integration | None |
| Decision service | VERIFIED | Full state machine | None |
| 3D viewport | VERIFIED | PBR, selection, provenance | No sketch plane, no measurement overlays |
| Authentication context | **ORPHANED** | signIn throws, not auth-gated | Intentional local-first design, but confusing dead-end paths |
| Theme system | VERIFIED | Glass tokens, reduced motion | None |

### 2.3 IPC layer gaps

| Area | Status | Evidence | Gap Description |
|------|--------|----------|-----------------|
| 77 IPC commands | VERIFIED | All return Result, typed errors | None — zero stubs |
| Approval gating | VERIFIED | HMAC-bound tokens | None |
| Upload sanitization | VERIFIED | Traversal strip, size caps | None |
| File I/O patterns | VERIFIED | Atomic writes, backup rotation | None |

### 2.4 Infrastructure gaps

| Area | Status | Evidence | Gap Description |
|------|--------|----------|-----------------|
| CI pipeline | **BLOCKED** | GitHub Actions billing locked | All 16 runs show "Startup failure" |
| GitHub README | **STALE** | Local docs ahead of remote | README doesn't reflect current capability |
| v0.1.0 release | **NOT STARTED** | No release tag, no changelog | Needs PAT push + tag + release notes |
| MCP bridge | **PARTIAL** | Mock implementation | Production daemon not built |
| main.rs decomposition | **PARTIAL** | 4/9 modules extracted | startup.rs is empty stub |
| help documentation | VERIFIED | 7 help docs, 3 tutorials | None |
| Android tutorial app | VERIFIED | Compose+M3, release APK | None |

### 2.5 Missing capabilities (not partial — absent)

| Capability | Status | What exists | What's missing |
|------------|--------|-------------|----------------|
| **2D sketch system** | MISSING | Nothing | Profile editor, constraint solver, sketch planes |
| **Assembly model** | MISSING | Nothing | Multi-body positioning, mates, assembly tree |
| **Topology persistent naming** | PARTIAL | Quantized edge descriptors | Face-level persistent refs after boolean/fillet |
| **Real-time collaboration** | MISSING | teamSpaces.ts (local only) | Network sync, conflict resolution |
| **Cloud persistence** | MISSING | Nothing | Server-side storage, sync, sharing |
| **User authentication** | MISSING | signIn throws | OAuth/OIDC, session management |
| **Entitlement system** | MISSING | Nothing | Feature gating, licensing |
| **XR/immersive** | MISSING | Nothing | AR/VR viewport |
| **FEA for non-box geometry** | PARTIAL | Mesher handles boxes only | Cylinder, prism, arbitrary mesh |
| **DraftAngle operation** | STUB | Error message at every call site | cadrum C++ extension for BRepOffsetAPI_DraftAngle |
| **ISO 3834 compliance** | MISSING | Nothing | Welding quality management |
| **AP242 STEP export** | PARTIAL | AP214 export works | AP242 with PMI/GD&T |
| **G-code post-processors** | MISSING | LinuxCNC/GRBL output | Haas, Mazak, Fanuc, Siemens post-processors |

---

## 3. Dependency-Ordered Remediation Roadmap

### Phase 0: Foundation hardening (no new features)

**Goal:** Lock down the existing foundation before building on it.

| ID | Task | Dependencies | Effort | Risk |
|----|------|-------------|--------|------|
| 0.1 | Resolve GitHub Actions billing | None | 1 day | Low (admin task) |
| 0.2 | Push code to GitHub via PAT | 0.1 | 0.5 days | Low |
| 0.3 | Tag v0.1.0 release with changelog | 0.2 | 0.5 days | Low |
| 0.4 | Update README to reflect current capability | 0.3 | 0.5 days | Low |
| 0.5 | Complete main.rs decomposition (extract remaining 5 modules from startup.rs stub) | None | 2 days | Low |
| 0.6 | Add MaterialsScreen component tests | None | 0.5 days | Low |
| 0.7 | Add teamSpaces.ts unit tests | None | 0.5 days | Low |

**Total Phase 0: ~5.5 days**

### Phase 1: Topology identity and face-level persistent refs

**Goal:** Solve the biggest technical risk — face references that break after boolean/fillet operations.

| ID | Task | Dependencies | Effort | Risk |
|----|------|-------------|--------|------|
| 1.1 | Extend quantized edge descriptors to faces | 0.5 | 3 days | Medium |
| 1.2 | Implement face-level persistent refs in GeometryDocument | 1.1 | 3 days | High |
| 1.3 | Wire face resolution into ShellActive execution (already started in Stage 1) | 1.2 | 2 days | Medium |
| 1.4 | Validate face refs survive boolean, fillet, chamfer operations | 1.3 | 3 days | High |
| 1.5 | Add regression tests for face ref stability | 1.4 | 2 days | Low |

**Total Phase 1: ~13 days. Biggest risk: face-level refs after boolean operations.**

### Phase 2: FEA expansion

**Goal:** Extend FEA beyond box geometry to support real engineering parts.

| ID | Task | Dependencies | Effort | Risk |
|----|------|-------------|--------|------|
| 2.1 | Implement tetrahedral meshing for cylindrical geometry | 1.4 | 5 days | Medium |
| 2.2 | Implement tetrahedral meshing for arbitrary OCCT shapes | 2.1 | 10 days | High |
| 2.3 | Add sparse matrix solver for production-scale meshes | 2.2 | 5 days | Medium |
| 2.4 | Wire new geometry types into FEA panel UI | 2.2 | 2 days | Low |
| 2.5 | Build validation corpus (compare against known solutions) | 2.3 | 5 days | Medium |

**Total Phase 2: ~27 days. Depends on Phase 1 (face refs needed for boundary conditions on arbitrary geometry).**

### Phase 3: Assembly model

**Goal:** Multi-body positioning and assembly tree.

| ID | Task | Dependencies | Effort | Risk |
|----|------|-------------|--------|------|
| 3.1 | Define assembly data model (mates, constraints, tree) | 1.4 | 5 days | Medium |
| 3.2 | Implement mate solver (coincident, concentric, distance, angle) | 3.1 | 10 days | High |
| 3.3 | Wire assembly into GeometryDocument | 3.2 | 3 days | Medium |
| 3.4 | Add assembly UI (tree view, mate editor) | 3.3 | 5 days | Medium |
| 3.5 | Extend BOM generation for assemblies | 3.3 | 2 days | Low |

**Total Phase 3: ~25 days. Depends on Phase 1 (persistent refs for mate references).**

### Phase 4: Sketch system

**Goal:** 2D profile editor with constraint solving.

| ID | Task | Dependencies | Effort | Risk |
|----|------|-------------|--------|------|
| 4.1 | Implement sketch plane definition (face, work plane, datum) | 1.4 | 3 days | Medium |
| 4.2 | Implement 2D constraint solver (coincident, tangent, parallel, perpendicular, dimension) | 4.1 | 15 days | High |
| 4.3 | Implement sketch canvas UI (draw, constrain, extrude from sketch) | 4.2 | 10 days | High |
| 4.4 | Wire sketch profiles into extrude/revolve/loft operations | 4.3 | 3 days | Medium |
| 4.5 | Migrate existing polygon/circle profiles to sketch-based | 4.4 | 5 days | Medium |

**Total Phase 4: ~36 days. Highest risk phase — constraint solver is a research-grade problem.**

### Phase 5: Cloud and collaboration

**Goal:** Multi-device sync, cloud persistence, and real-time collaboration.

| ID | Task | Dependencies | Effort | Risk |
|----|------|-------------|--------|------|
| 5.1 | Implement user authentication (OAuth/OIDC) | None | 5 days | Medium |
| 5.2 | Implement cloud storage backend | 5.1 | 10 days | Medium |
| 5.3 | Extend Automerge sync for real-time collaboration | 5.2 | 10 days | High |
| 5.4 | Implement entitlement system | 5.1 | 5 days | Low |
| 5.5 | Implement conflict resolution UI | 5.3 | 5 days | Medium |

**Total Phase 5: ~35 days. Can run in parallel with Phases 2-4.**

### Phase 6: Manufacturing expansion

**Goal:** Production-ready CAM with real post-processors.

| ID | Task | Dependencies | Effort | Risk |
|----|------|-------------|--------|------|
| 6.1 | Implement Haas post-processor | None | 3 days | Low |
| 6.2 | Implement Mazak post-processor | 6.1 | 3 days | Low |
| 6.3 | Implement 3-axis toolpath from real geometry (not just box) | 1.4 | 10 days | Medium |
| 6.4 | Implement 4th-axis indexing support | 6.3 | 5 days | Medium |
| 6.5 | Implement AP242 STEP export with PMI | None | 10 days | Medium |
| 6.6 | Implement ISO 3834 welding quality management | None | 10 days | Medium |

**Total Phase 6: ~41 days. Can run in parallel with Phases 2-5.**

### Phase 7: Novel features (first-of-their-kind)

**Goal:** Features that differentiate ZylForge from existing CAD platforms.

| ID | Feature | Dependencies | Effort | Risk |
|----|---------|-------------|--------|------|
| N1 | Release certificate system | **DONE** | — | — |
| N2 | Academic provenance (N3) | **DONE** | — | — |
| N3 | AI multi-step design workflows | **DONE** (27 tools) | — | — |
| N4 | Universal MCP bridge | **DONE** (mock) | — | — |
| N5 | Institutional governance console | **DONE** | — | — |
| N6 | Constraint-driven design evaluation | **DONE** | — | — |

---

## 4. Parallel Work Identification

The following work items can proceed independently:

**Track A (Geometry foundation):** Phase 0.5 → Phase 1 → Phase 2
**Track B (Assembly):** Phase 0.5 → Phase 1 → Phase 3
**Track C (Sketch):** Phase 0.5 → Phase 1 → Phase 4
**Track D (Cloud):** Phase 5 (no dependency on Phases 1-4)
**Track E (Manufacturing):** Phase 6 (no dependency on Phases 1-5)
**Track F (Foundation):** Phase 0.1-0.7 (no dependency on anything)

**Recommended execution order:** F → A → B (parallel with C) → D (parallel with E)

The biggest risk is Phase 4 (sketch system) — constraint solving is a research-grade
problem. The biggest dependency chain is F → A → B/C.

---

## 5. Freeze Points

Three freeze points are defined in the remediation roadmap:

1. **After Phase 0**: Foundation is locked. No further main.rs decomposition or
   test infrastructure changes.

2. **After Phase 1**: Topology identity is locked. Face-level persistent refs are
   the foundation for all subsequent work.

3. **After Phase 3**: Assembly model is locked. This is the last phase that modifies
   the core GeometryDocument data model.

---

## 6. Owner Decisions Required

The following decisions cannot be made by an implementation agent and require
explicit owner input:

### 6.1 Strategic decisions

| # | Decision | Impact | Options |
|---|----------|--------|---------|
| D1 | **Target market: education-only or education + manufacturing?** | Phases 2, 6 | Education focus (skip Phase 6) vs. dual market (full roadmap) |
| D2 | **Cloud strategy: local-first forever or cloud-enabled?** | Phase 5 | Keep local-first (skip Phase 5) vs. add cloud (full Phase 5) |
| D3 | **Sketch system: build or integrate?** | Phase 4 | Build from scratch (36 days) vs. integrate OpenCascade sketcher (unknown effort) vs. skip (use programmatic profiles only) |
| D4 | **Assembly model priority: before or after sketch?** | Phase 3 vs 4 | Assembly-first (enables BOM for multi-part) vs. sketch-first (enables parametric modeling) |
| D5 | **ISO 3834 / AP242: required for v1.0?** | Phase 6 | Required (adds 20 days) vs. deferred to v2.0 |

### 6.2 Technical decisions

| # | Decision | Impact | Options |
|---|----------|--------|---------|
| D6 | **FEA solver: keep dense or invest in sparse?** | Phase 2 | Dense (limited to ~1000 tets) vs. sparse (production-scale, +5 days) |
| D7 | **DraftAngle: wait for cadrum extension or implement workaround?** | Phase 1 | Wait for upstream vs. implement via OCCT FFI directly |
| D8 | **Automerge sync: extend for real-time or replace with something else?** | Phase 5 | Extend Automerge (proven in codebase) vs. switch to Yjs/CRDTX |
| D9 | **Tauri v2 stability: stay on v2 or evaluate alternatives?** | Infrastructure | Stay (proven) vs. evaluate Electron (cross-platform maturity) |
| D10 | **GitHub Actions: resolve billing or switch CI provider?** | Phase 0 | Resolve billing vs. GitLab CI vs. self-hosted runner |

### 6.3 Licensing and pricing decisions

| # | Decision | Impact | Options |
|---|----------|--------|---------|
| D11 | **Open-source strategy** | All phases | Fully open vs. open-core vs. proprietary |
| D12 | **Institutional pricing model** | Phase 5 | Per-seat vs. per-institution vs. freemium |
| D13 | **Nigerian government pricing** | Sales | PPP pricing as in pitch deck vs. standard pricing |

---

## 7. Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Face-level persistent refs break after boolean/fillet | High | High | Phase 1 is prioritized first; quantized descriptors partially solve this |
| cadrum DraftAngle extension never arrives | Medium | Low | Only 1 of 27 operations blocked; workaround possible via direct OCCT FFI |
| Constraint solver (Phase 4) takes longer than estimated | High | High | Consider integrating OpenCascade's sketcher instead of building from scratch |
| GitHub Actions billing remains locked | Medium | Medium | Can use local CI scripts; not blocking for development |
| FEA dense solver hits memory limits | Medium | Medium | Sparse solver is in Phase 2; can defer large-mesh use cases |
| Automerge sync doesn't scale to real-time collaboration | Low | Medium | Proven technology; fallback to polling-based sync |
| OCCT 8.0.0 becomes unsupported | Low | High | cadrum 0.8.16 pins the version; plan for OCCT upgrade path |

---

## 8. Verification Commands

Any claim in this document can be verified:

```bash
# Kernel tests (should be 461/0)
cd crates/kernel && cargo test --workspace

# Frontend tests (should be 562/562)
cd apps/desktop && npm run test

# Desktop tests (should be 50/50)
cd apps/desktop && npm run test -- --run

# TypeScript compilation (should pass)
cd apps/desktop && npm run lint

# IPC command count (should be 77)
grep -r "#\[tauri::command\]" apps/desktop/src-tauri/src/ | wc -l

# AI tool count (should be 27)
grep -c "name:" apps/desktop/src/domain/ai/chatStore.ts | head -1
```
