# ZylForge Master Execution Plan

## Product Vision and Principles

### Vision
Build a world-class engineering software platform useful to all engineers, with deliberate focus on African and Nigerian engineers, students, institutions, and military/aerospace users. An aerospace engineer should be able to use this software to design and build every component of an aerospace system from concept to manufacturing-ready output, with quality bar and polish matching professional tools like SolidWorks and Shapr3D.

### Principles
1. **Physics-first** - Every feature respects physical law; deterministic kernel verifies AI proposals
2. **Offline-first** - Full functionality without internet; critical for unreliable power/internet regions
3. **Emerging-market optimized** - Runs on low-spec hardware; affordable pricing; local currency support
4. **No legacy baggage** - Clean architecture; OCCT 8.0.0 kernel; modular design
5. **User validation before features** - Real user needs drive development over feature factory
6. **AI proposes, kernel verifies, human approves** - Deterministic verification of generated geometry
7. **Local standards, global quality** - Support local manufacturing realities while maintaining international standards

## Architecture Overview and Tech Stack

### Current Stack
- **Rust** + **OCCT 8.0.0** kernel (geometric modeling, constraint solver, STEP parsing/export)
- **Tauri** desktop app (React + Rust IPC) - shipped client
- **Vite + React** frontend (desktop app + web marketing site)
- **MCP** (Model Context Protocol) server at `mcp/zylforge-mcp/` - 53 tools (40 propose-only modelling + 13 read/executable)
- **Ed25519** release certificates for manufacturing governance
- **D1** database consideration for persistence (planned)
- **R2** storage consideration for assets (planned)

### Justification
- Rust + OCCT provides deterministic, kernel-verified geometry - critical for engineering correctness
- Tauri enables native desktop experience with web technologies; small footprint
- MCP protocol separates PROPOSE (AI) from EXECUTE (human-approved) - governance model
- Existing codebase has strong foundation: 441 kernel tests, 1261 frontend tests, verified N1 round trip

### Alternatives Considered
- **Full web/WASM approach** - Easier deployment but OCCT port to WASM is immature; offline capability harder
- **Electron app** - Heavier footprint; contradicts "runs on mid-range hardware" principle
- **Pure OpenSource kernel (e.g., OpenCASCADE community)** - Less tested; fewer certified features
- **Cloud-first with occasional offline** - Contradicts core principle for regions with unreliable internet

### Tech Stack Extensions Needed
- **D1 (SQLite)** - For project persistence, user data, institution governance
- **R2 (object storage)** - For STEP/IGES/STL files, manifests, media
- **WebAssembly** - For browser-based light viewing/editing (future)
- **Next.js** - For marketing site and potentially web app (future)
- **WebGL/WebGPU** - For viewport rendering (already via WebView2 in Tauri)

## Phased Roadmap

### MVP (Minimum Viable Product)
**Goal:** Core parametric modelling workflow that aerospace engineers can use to create components, with offline capability and basic export.

**Milestones:**
1. ✅ **Parametric modelling kernel** - Already verified (extrude, cut-extrude, boolean, fillet, chamfer, loft, sweep, revolve)
2. ✅ **STEP import/export** - Verified end-to-end with N1 round trip
3. ✅ **Feature history & persistence** - Save/reopen with fingerprints
4. ✅ **Sketcher with constraints** - Basic solver operational
5. **Native dialogs / Save As** - Resolve blocked dependency
6. **Basic material library** - Expanded 68 materials already in place
7. **One-click Quick Parts** - 6 built-in parametric parts

**Exit Criteria:**
- User can create a parametric plate with holes, fillets, and patterns
- STEP export produces byte-reproducible output
- App saves and reopens identically
- Offline mode functions without error

### v1 (First Release - "The Engineering OS")
**Goal:** Full aerospace component design capability with tutorials matching Shapr3D/SolidWorks quality.

**Milestones:**
1. **Assemblies** - Multi-body part assembly with constraints
2. **Sheet metal** - Basic sheet metal features (bends, flanges)
3. **Surfacing** - Airfoil/spline-based surface modeling
4. **Composites layup** - Layup definition and ply scheduling
5. **Structural FEA** - Box/tetrahedral mesh with von Mises stress (v2: cylinders/prisms)
6. **CAM toolpath** - 2.5D milling (contour, pocket, drill) with G-code output
7. **Drawings/GD&T** - Orthographic projections with title blocks, BOM
8. **Material libraries** - Full library with ASTM/ISO/SAE/MIL designations (already 68 materials)
9. **Quick Parts editor** - Parameter-driven variant building on the 6 recipes
10. **AI tool schema** - All 9 modelling operations exposed to AI Engineer
11. **N3 academic provenance** - Full origin tracking (human/ai/imported)

**Exit Criteria:**
- Aerospace engineer can design a wing component (airfoil + fuselage attachment)
- Can export to STEP for manufacturing
- Can generate manufacturing drawings with BOM
- Can run basic FEA validation
- Tutorials demonstrated with video-quality polish

### v2 (Expanded Capability)
**Goal:** Full system design + manufacturing/CAM + simulation integration.

**Milestones:**
1. **3+2 CAM** - Simultaneous 5-axis toolpaths
2. **Sparse FEA solver** - Dense beyond 1000 elements
3. **Thermal analysis** - Heat transfer simulation
4. **CFD hooks** - Flow analysis integration points
5. **Propagation-based surfacing** - Full airfoil/hull modeling
6. **Composites cure simulation** - Thermal-mechanical cure modeling
7. **Assembly modelling** - Full assembly with motion/interference checking
8. ** GD&T true position** - ASME Y14.5 compliance
9. **Manufacturing capability graph** - DFM feedback on designs
10. **On-premise deployment** - Full offline install for air-gapped systems
11. **Export control/licensing** - Feature-gated licensing for defense use

**Exit Criteria:**
- Complete end-to-end aerospace system design (airframe example)
- CAM output for 5-axis machining
- Thermal and structural validation
- On-premise deployment verified for air-gapped use

### v3 (Ecosystem & Polish)
**Goal:** Marketplace, education, institution tiers, and global deployment.

**Milestones:**
1. **Marketplace** - Plugin/component marketplace
2. **Education tier** - Curriculum-aligned learning content, university accreditation
3. **Government/defense tier** - Export-control compliance, MIL-STD workflows
4. **Cross-platform** - Web WASM viewer, mobile viewing
5. **Real-time collaboration** - MCP-based shared project editing
6. **XR integration** - VR/AR for design review
7. **Localization** - French, Hausa, Yoruba, Zulu for African markets
8. **Institution pricing** - Tiered pricing for universities and government
9. **Certification** - AS9100, ISO 9001 workflow support
10. **Public website deployment** - Live site for marketing and downloads

**Exit Criteria:**
- 1000+ institutions using ZylForge
- AS9100 workflow support verified
- Cross-platform compatibility (web + desktop)
- Public deployment with auth and payment processing

## Prioritized Backlog

### Epics (Major Feature Areas)

1. **Epic: Assemblies** - Multi-body part assembly with constraint propagation
   - Sub-features: assembly constraints, motion simulation, interference checking
   - Acceptance criteria: Two parts can be mated; motion simulation plays; interference detected and reported

2. **Epic: Surfacing & Aerospace Geometry** - Airfoil, fuselage, nacelle modeling
   - Sub-features: spline-based loft, sweep, skinning; airfoil generation (NACA profiles)
   - Acceptance criteria: NACA 4-digit airfoil can be generated; fuselage section can be lofted; surface integrity verified

3. **Epic: Thermal & Structural FEA Expansion** - Beyond box geometries
   - Sub-features: cylinder/prism meshing, sparse solver, thermal analysis
   - Acceptance criteria: Cylinder meshes successfully; von Mises stress matches hand calc within 5%; thermal gradient computed

4. **Epic: Advanced CAM** - 3+2 and 5-axis toolpaths
   - Sub-features: simultaneous 5-axis, adaptive clearing, finish passes
   - Acceptance criteria: 3+2 toolpath generates G-code; finish pass reduces surface roughness error

5. **Epic: GD&T & Annotational Standards** - ASME Y14.5, AS9100 workflows
   - Sub-features: true position, profile control, runout, tolerance stacks
   - Acceptance criteria: GD&T annotations export to STEP; AS9100 documentation templates available

6. **Epic: MCP Collaboration** - Real-time shared project editing
   - Sub-features: room-based editing, presence, revision sync
   - Acceptance criteria: Two users can edit same project; changes sync within 2s; room membership enforced

7. **Epic: Education & Institution Tier** - University-aligned curriculum
   - Sub-features: course modules, assignment grading, institution analytics
   - Acceptance criteria: 10-week curriculum mapped; auto-graded assignments; institution dashboard

8. **Epic: Licensing & Export Control** - Defense and government compliance
   - Sub-features: feature-gated licensing, watermarking, audit trails
   - Acceptance criteria: License verification on startup; export control checks; audit log immutable

### Features (Within Epics)

**Feature: Sketch Constraints Runtime Verification**
- Acceptance criteria: Frontend displays kernel's DOF evidence; conflict banners render correctly; installed app shows kernel diagnostics

**Feature: Native File Dialogs**
- Acceptance criteria: Open Project uses native OS picker; Save As works without manual path entry; Windows 10/11 compatible

**Feature: NACA Airfoil Generation**
- Acceptance criteria: NACA 4-digit and 5-digit airfoils generate; thickness and camber parameters editable; coordinates exportable

**Feature: Release Certificate Automation**
- Acceptance criteria: N1 certificates auto-generated on STEP export; Ed25519 signing verified offline; standalone verifier confirms authenticity

**Feature: Material Database Expansion**
- Acceptance criteria: All common engineering materials covered; property validation (density, E, yield); searchable by standards

### Tasks (Within Features)

**Task: Fix Sketch Canvas DOF Display**
- Steps: Map `SketchSolveOutput.dof` from kernel IPC to `SketchCanvas` state; render `dof` badge; render conflict summary from `kernelConflictSummary`
- Owner: Frontend team
- Definition of done: Frontend shows kernel DOF; installed app verified

**Task: Wire Native Dialog Tauri Plugin**
- Steps: Add `tauri-plugin-dialog` dependency; resolve Cargo crates.io access; implement `open_project` and `save_as` IPC; test on Windows
- Owner: Rust/Tauri team
- Definition of done: NSIS build completes; native pickers functional

**Task: Implement Assembly Constraint IPC**
- Steps: Define `assemble_mate` planned operation; implement OCCT sidecar execution; wire frontend `AssemblyPanel`
- Owner: Kernel team
- Definition of done: Two parts can be mated via constraint; persistence through save/reopen

**Task: Implement NACA Airfoil Profile**
- Steps: Define `create_airfoil` planned operation; implement coordinate generation; wire to frontend profile editor; export to STEP
- Owner: Kernel/MCp team
- Definition of done: NACA 4/5-digit airfoil generates; coordinates match reference; STEP export valid

**Task: Expand FEA to Cylinders**
- Steps: Implement tet mesh generation for cylindrical bodies; implement Gauss elimination solver; add boundary condition presets for common aerospace loads
- Owner: FEA team
- Definition of done: Cylinder FEA analysis runs; stress results match hand calc within 5%

## Tutorial and Documentation Strategy

### Tutorial Production Pipeline
1. **Script first** - Write tutorial script following proven pattern: problem statement → solution steps → verification
2. **Implement in-app** - Build the tutorial as real UI workflow (not overlay); each step is actual feature use
3. **Record demos** - Use screen capture with consistent styling; export as MP4/WebM
4. **Write docs** - Documentation follows the tutorial; includes troubleshooting
5. **Localize** - Translate to French, Hausa, Yoruba for African markets
6. **Update** - New features update both in-app tutorial and docs simultaneously

### Tutorial Hierarchy
- **Beginner:** First project - "Design a mounting bracket" (20 min)
- **Intermediate:** "Design a aircraft wing component" (45 min) - airfoil + fuselage attachment
- **Advanced:** "Design a turbine housing" (90 min) - FEA validation + CAM output
- **Expert:** "Complete aircraft wing design" (180 min) - full assembly with GD&T + manufacturing

### Documentation Standards
- **Clean, minimal UI** - Each tutorial screen shows only needed controls (zero-clutter)
- **Consistent styling** - Same color tokens, typography, spacing as the product UI
- **Hardware constraints** - Tutorials acknowledge mid-range hardware; optimization notes included
- **Power/internet awareness** - Offline-first notes; local data storage emphasis

## Testing and Quality Strategy

### Test Pyramid
1. **Unit tests** - Rust lib tests; frontend component tests; fast (~seconds)
2. **Geometry/kernel correctness** - OCCT comparison tests; volume measurements; STEP round-trip
3. **Integration tests** - End-to-end workflows; IPC boundary tests; moderate (~minutes)
4. **Performance benchmarks** - Build time; test execution; memory/CPU profiling; periodic
5. **Regression tests** - Full suite on every commit; gate for merge

### Specific Test Strategies

**Geometry/ Kernel Correctness**
- Volume comparison against closed-form solutions for primitives
- STEP import/export round-trip fidelity (volume tolerance 0.1%)
- Mesh quality metrics (aspect ratio, Jacobian determinant)
- Constraint solver convergence tests (vary tolerance, geometry complexity)

**Performance Benchmarks**
- Model regeneration time: < 5s for 100-feature model on mid-range hardware (i5/8GB RAM target)
- STEP export time: < 3s for complex model
- FEA solve time: < 30s for 1000-element tetrahedral mesh
- Build time: `cargo build --workspace` < 5min

**Regression Guardrails**
- `cargo test -p zylforge-kernel --lib` must pass (currently 441 tests)
- `cd apps/desktop && pnpm test` must pass (currently 1261 tests)
- `tsc --noEmit` must be clean
- `cargo check --workspace` must be clean

### Quality Gates for Merge
1. All existing tests pass (no regressions)
2. `cargo check --workspace` clean (no new warnings)
3. `tsc --noEmit` clean (no new type errors)
4. No new TODO/FIXME comments in changed files
5. Documentation updated for changed APIs

## Risks, Assumptions, Open Questions, and Dependencies

### Risks
1. **Tauri packaging environment** - Helper errors may recur on different CI systems
2. **Native dialog dependency** - `tauri-plugin-dialog` availability uncertain; Save As may remain manual
3. **HTLS/cloud transport** - No TLS backend; cloud AI providers partially unavailable
4. **Kernel performance** - OCCT operations may be slow on mid-range hardware; need profiling
5. **Feature scope creep** - Engineering software has unlimited feature potential; need strict prioritization
6. **Market adoption** - Competing with established tools (SolidWorks, Fusion 360); education pivot needed

### Assumptions
1. **User has Windows/macOS/Linux desktop** - Primary platform; web/WASM secondary
2. **User has mid-range hardware** - Target: i5/8GB RAM minimum; i7/16GB recommended
3. **User has intermittent internet** - Offline-first; online only for model downloads/updates
4. **User speaks English primarily** - With localization for African languages as stretch goal
5. **OCCT 8.0.0 LTS** - Stable kernel; no planned major version change during this project

### Open Questions
1. **Native dialog resolution** - Should we pursue `tauri-plugin-dialog`, `rfd`, or custom file picker wrapper?
2. **Code signing strategy** - When and how to obtain code signing certificates for Windows/ macOS?
3. **Pricing model** - Free tier for students? Subscription for professionals? One-time purchase for institutions?
4. **MCP collaboration architecture** - Room-based vs. document-based shared editing model?
5. **Export control classification** - ITAR/EAR classification implications for defense use?

### Dependencies
1. **Tauri CLI resolution** - Helper environment must support child-process pipes for NSIS builds
2. **Cargo crates.io access** - Required for `tauri-plugin-dialog` and other dependencies
3. **Windows SDK** - For native dialog and packaging on Windows platform
4. **Certificate procurement** - For code signing and release verification
5. **Localization resources** - Translation files for African languages if pursued

## Immediate Next 10 Actions

### Phase 1: Clean and Sync (Day 1)
1. ✅ **Verify repo state** - Confirmed: local `fix/branding-media` in sync with `origin/fix/branding-media`
2. 📋 **Review and apply relevant stash** - Stash `{0}` contains Wave D1.2 sketch constraint work; assess applicability
3. 📋 **Merge origin/main fixes** - AI provider, security, geometry fixes from main branch
4. 📋 **Resolve native dialog dependency** - Attempt `tauri-plugin-dialog` addition; if blocked, document blocker and plan workaround
5. 📋 **Update README with current state** - Reflect actual capabilities vs. claimed

### Phase 2: Brainstorm & Prioritize (Days 2-3)
6. 📋 **Facilitate brainstorming session** - Validate priority list with stakeholder input (African engineer constraints, military requirements, student workflows)
7. 📋 **Gap analysis document** - SolidWorks/Shapr3D feature matrix vs. ZylForge capabilities
8. 📋 **Differentiation document** - What ZylForge does uniquely well (offline, AI-kernel verification, emerging-market optimization)

### Phase 3: Master Plan Finalization (Day 4)
9. 📋 **Finalize MASTER_EXECUTION_PLAN.md** - Incorporate brainstorm output; confirm roadmap feasibility
10. 📋 **Set up tracking** - Issue tracker epics/features/tasks; Kanban board setup

### Phase 4: Build Execution (Ongoing)
11. 📋 **Begin with MVP priority** - Native dialogs + Save As (blocker removal)
12. 📋 **Execute first milestone** - Complete parametric modelling workflow end-to-end
13. 📋 **Build and test after each increment** - Verify before claiming; commit with clear messages
14. 📋 **Push and sync** - Keep local and GitHub in sync after each milestone
15. 📋 **Milestone status reports** - After each: done, next, blockers, decisions needed

---
*Plan version: 1.0 | Generated: 2026-11-23 | Based on: ZylForge codebase state, production completion matrix, production status documents*