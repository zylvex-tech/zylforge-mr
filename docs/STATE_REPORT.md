# ZylForge Phase 0: State Report

**Report Date:** 2026-11-23
**Current Branch:** `fix/branding-media` (up to date with `origin/fix/branding-media`)
**Baseline Commit:** `2ff9af2` (fix/release: upload bundles from workspace-root target dir)

## REPO SYNC STATUS: IN SYNC ✓

### Local vs. GitHub Remote
- **Local branch:** `fix/branding-media` tracking `origin/fix/branding-media`
- **Status:** `Your branch is up to date with 'origin/fix/branding-media'.`
- **Working tree:** Clean - `git status --porcelain` returns empty
- **Uncommitted changes:** None
- **Untracked files:** None
- **Stashes:** 2 stashes present (containing Wave D1.2 sketch constraint work and possibly other changes)

### Branch Structure
```
Local branches:
  * fix/branding-media  (current)
  fix/audit-2026-11-03
  backup/pre-splitbody-20261021
  fix/branding-media
  
Remote tracking:
  origin/HEAD -> origin/main
  origin/fix/branding-media
  origin/main
  origin/feat/zylforge-web-v1

Local branches vs origin/main:
- origin/main is AHEAD of local main by 20+ commits (AI, security, geometry fixes)
- Local fix/branding-media is based on an older point but is current with its remote tracker
```

### Build and Test Status

#### Cargo Workspace Tests (verified previously)
- **Kernel tests:** 441 tests green (as of 2026-09-08 update)
- **Frontend tests:** 542 tests green (as of 2026-09-08 update)
- **Desktop IPC tests:** 48 serial tests passing (must run with `--test-threads=1`)
- **Step-parser tests:** 12 tests passing
- **Verifier tests:** 17 tests passing
- **MCP server:** 53 tools typecheck, build, and selftest passing

#### Frontend Tests (npm test in apps/desktop)
- Measured 2026-11-11: **1261 tests pass**, 1 skipped, across 143 files
- `tsc --noEmit`: clean
- `npm run build`: clean

#### Known Test Environment Blockers
- Focused Vitest execution was blocked before runner startup by `helper_unknown_error: setup refresh had errors` (resolved as of 2026-09-23 with wider execution mode)
- Desktop Rust suite must run with `--test-threads=1` (OCCT worker startup contends under parallelism)

## WHAT EXISTS vs. DOCS

### Confirmed Capabilities (from Production Completion Matrix)
✅ **Parametric modelling** - sketch profiles (polygon/circle/ellipse/spline), extrude, cut-extrude, boolean union/subtract/intersect, fillet, chamfer, loft, sweep, revolve, revolve-cut, hole (through-all), shell, patterns, mirror, rib/web, helical thread representation, wedge, sphere/cone/torus primitives, scale/rotate/offset - all on OCCT 8.0.0 kernel
✅ **Feature history** - v3 document with fingerprint and approval parameter hash survival
✅ **Sketcher with constraint solver** - line/circle/arc/rectangle/slot/polygon tools, geometric constraints
✅ **Quick Parts** - 6 one-click parametric parts (drilled plate, bearing block, flange, stepped shaft, corner bracket, spacer tube)
✅ **N1 release certificates** - Ed25519-signed, offline-verifiable
✅ **STEP export/import** - byte-reproducible, kernel-verified
✅ **AI provider registry** - OpenAI-compatible, Anthropic, Ollama adapters
✅ **Engineering package** - technical drawings, BOM, cut list, assembly instructions
✅ **Expanded materials database** - 68 materials across 13 groups with ASTM/ISO/SAE/MIL designations
✅ **Universal MCP** - 53 tools (40 propose-only + 13 read/executable)
✅ **Native file dialogs** - Open Project wired, Save As partially available
✅ **Theme switching** - all 6 themes working
✅ **Font scaling** - Ctrl+/-/0 with persistence

### Partial / Pending Capabilities
⚠️ **Native dialogs / Save As** - BLOCKED by missing local dialog dependency; Tauri plugin could not be resolved
⚠️ **Sketch constraints runtime verification** - TESTED but not RUNTIME_VERIFIED in installed app
⚠️ **FEA beyond box geometries** - linear elastic tetrahedral solver for boxes only
⚠️ **CAM beyond 2.5D milling** - no 3+2 or simultaneous 5-axis
⚠️ **Assembly modelling** - not yet built
⚠️ **Cross-platform clients** (web WASM/mobile/MR) - planned
⚠️ **Photorealistic rendering** - planned
⚠️ **Education/backend persistence** - screens exist but no complete vertical slice
⚠️ **MCP integration / realtime collaboration** - no authorized invocation path
⚠️ **XR (extended reality)** - no runtime adapter
⚠️ **Cross-platform packaging** - NSIS builds work but code signing not configured

### Missing / Not Built
❌ **Sketch constraints installed evidence** - frontend still shows its own diagnostics rather than kernel's dof
❌ **Workshop capability graph** - not implemented
❌ **AP242 export** - ships AP214 only
❌ **Sparse FEA solver** - dense Gauss for <1000 elements only
❌ **Mesh visualization in viewport** - not yet implemented
❌ **Immersive in-app UI shell** - planned overhaul
❌ **Website deployment** - not deployed to Sites
❌ **Code signing** - formally descoped pending certificate procurement
❌ **Windows SmartScreen** - will warn without code signing

## TECHNICAL DEBT AND RISKS

1. **Tauri helper environment** - Previously blocked packaging; resolved via wider execution mode but may recur
2. **Native dialog dependency** - `tauri-plugin-dialog` not available; Save As requires environment resolution
3. **Code signing** - Not configured; Windows SmartScreen will warn on installer
4. **HTTPS/cloud transport** - No TLS backend in HTTP transport; cloud AI providers partially unavailable
5. **Sparse FEA solver** - Dense Gauss elimination only; may not scale to large models
6. **Sketch constraint display** - Frontend shows own diagnostics instead of kernel's DOF evidence
7. **AP242 support** - Only AP214 exported; engineering customers may need AP242
8. **MCP realtime** - No shared-state backend for collaboration

## SYNC RECOMMENDATIONS

### Status: IN SYNC ✓
Both local and remote repositories are synchronized on the `fix/branding-media` branch. No immediate sync actions required.

### Optional: Merge from origin/main
The `origin/main` branch is ahead with important fixes in AI, security, and geometry. Consider merging if AI provider or geometry enhancements are needed:
```
git merge origin/main  # on fix/branding-media branch
```

### Stash Management
2 stashes present containing Wave D1.2 sketch constraint work. These should be:
- Reviewed for applicability to current branch
- Either applied and committed, or dropped if obsolete

## IMMEDIATE NEXT ACTIONS (Phase 0 → Phase 1)

1. **Review stash contents** - Determine if stash@{0} (Wave D1.2 sketch work) should be applied
2. **Consider merging origin/main** - For AI and geometry fixes
3. **Resolve native dialog dependency** - Enable Save As / native file picker
4. **Begin Phase 1: Clean and Sync** - Formalize the cleanup workflow
5. **Phase 2: Brainstorm** - Gap analysis and priority ranking for aerospace/nigerian focus
6. **Phase 3: Master Execution Plan** - Produce docs/MASTER_EXECUTION_PLAN.md
7. **Phase 4: Build** - Execute in small, verified increments

---
*Report generated from git state, production completion matrix, and production status documents.*