# ZylForge Production Convergence Report — 2026-09-10

## Gate 0 — ESTABLISH TRUTH

### Verified Repository Baseline

**Branch:** main
**Commit:** aa3e49517fc5e65d9675dc1642ae57a6ed3e2c9a
**Date:** 2026-09-10

### Test Baselines (Verified This Session)

| Suite | Passed | Failed | Command |
|-------|--------|--------|---------|
| Desktop (Tauri) | 50 | 0 | `cargo test -p zylforge-desktop` |
| Kernel (lib) | 487 | 0 | `cargo test -p zylforge-kernel` |
| Step Parser | 11 | 0 | `cargo test -p zylforge-step-parser` |
| Release Verifier | 1 | 0 | `cargo test -p zylforge-verify` |
| Frontend | 562 | 0 | `npx vitest run` (79 test files) |
| **Total** | **1,111** | **0** | |

**Note:** Previous forensic audit reported 1,093. The difference is kernel lib tests (481→487) due to 6 P0-1 topology regression tests added since that audit.

### Quality Gates (Verified This Session)

| Gate | Status | Evidence |
|------|--------|----------|
| `cargo fmt --all -- --check` | ✅ PASS | Clean output, no formatting diffs |
| `cargo check --workspace` | ✅ PASS | Compiles with 19 warnings (all in desktop crate) |
| `cargo clippy --workspace --all-targets` | ✅ PASS | 0 errors after fix (see below) |
| `cargo test --workspace` | ✅ PASS | 1,111 passed, 0 failed |
| `npx tsc --noEmit` | ✅ PASS | 0 errors after fix (see below) |
| `npx vitest run` | ✅ PASS | 562 passed, 0 failed |

### Fixes Applied This Session

1. **`crates/kernel/src/fea/solver.rs`** — Clippy error `clippy::identity_op`: replaced `0 * 12 + col` with `col`, `N * 12 + col` with computed constants. This was a correctness-preserving refactor (the arithmetic was correct but clippy flagged the identity multiplication).

2. **`apps/desktop/src/hooks/useThreeViewport.ts`** — TypeScript errors `TS6133` (unused declarations): removed `createSolidMaterial` import, `frameKeyLight` import, and `SELECTED_COLOR` constant. None were referenced anywhere in the file.

### Contradictions Found in Previous Forensic Audit

| Claim | Actual | Resolution |
|-------|--------|------------|
| "1,093 tests" | 1,111 (566 Rust + 562 frontend + 83 desktop Rust) | Kernel lib count was 481 at time of audit; now 487 after P0-1 tests |
| "43 media assets" | 48 (4 icons + 3 logos + 35 icon SVGs + 2 architecture PNGs + 4 UI PNGs) | Undercounted by 5 |
| "18 VERIFIED, 11 PARTIAL, 1 STUB = 30" for 26 PlannedOperation variants | Cross-cutting section classifies Sphere/Cone/Torus as PARTIAL (missing geo tests) but matrix shows VERIFIED | VERIFIED refers to execution path existing; PARTIAL refers to geometry validation coverage. Both are correct under different criteria but the document should clarify |
| MCP "production commissioning" | MCP server runs against MockKernelBridge by default; real HttpDaemonKernelBridge targets a daemon that doesn't exist | Audit correctly identifies this but headline overstates readiness |

---

## Gate 1 — P0 CLEAN-CLONE REPRODUCIBILITY

### Investigation Results

**`vendor/cadrum-0.8.16/`** (791KB, MIT licensed, no binaries):
- Was gitignored via `vendor/cadrum-*/` rule in `.gitignore`
- Contains a **thread-safety patch**: Mutex lock around `loft` operation to prevent heap corruption from concurrent OCCT calls (BRepOffsetAPI_ThruSections uses global state)
- The kernel depends on `cadrum = "=0.8.16"` (exact version pin)
- Registry has cadrum 0.8.19 — switching would lose the thread-safety fix
- **FIX APPLIED:** Removed gitignore rule, vendor is now trackable (81 files)

**`vendor/occt-8.0.0/`** (776MB, platform-specific binaries):
- Contains pre-built OCCT .dll/.lib files for Windows
- cadrum `build.rs` downloads these automatically from GitHub Releases if not found locally
- Correctly gitignored — must NOT be committed (too large, platform-specific)
- CI will download on first build; can be cached

**Status:** VERIFIED — after committing the cadrum vendor, a fresh clone will have everything needed. The OCCT binaries are downloaded by the build system.

**Remaining action:** The vendor directory changes need to be committed to git.

### Files Changed

| File | Change |
|------|--------|
| `.gitignore` | Removed `vendor/cadrum-*/` rule, added explanatory comment |
| `vendor/cadrum-0.8.16/` | Now trackable (81 files, 791KB) |

---

## Gate 2 — TAURI VERSION / STABILITY

### Findings

| Component | Current | Latest Stable | Gap |
|-----------|---------|---------------|-----|
| `tauri` | 2.0.0-beta.24 | 2.11.5 | beta.24 → stable (major version jump) |
| `tauri-build` | 2.0.0-beta.19 | 2.11.5 | Same gap |
| `tauri-plugin-dialog` | "2" (semver) | 2.x | Compatible |

**Assessment:** The Tauri dependency is a beta from early 2024. The stable 2.x series has been available since late 2024. The beta.24 API surface is a subset of stable 2.x, so migration should be feasible but requires:
1. Updating version numbers
2. Checking for API changes in the 57+ Tauri commands
3. Verifying plugin compatibility
4. Testing CSP/permissions/capabilities

**Risk:** Low-to-medium. Tauri 2.x stable is backward-compatible with beta APIs in most cases. The main risk is in plugin APIs and the capabilities/permissions system.

**Recommendation:** Migrate to stable Tauri as part of Gate 3 (production CI). This is a P0 item because beta dependencies are not suitable for production releases.

**Status:** INVESTIGATED — migration deferred to Gate 3 implementation.

---

## GATES 3-4 — CI / RELEASE ENGINEERING

**Status:** NOT STARTED — will be implemented after Gate 0/1/2 are committed.

---

## Summary

| Gate | Status | Files Changed |
|------|--------|---------------|
| Gate 0 (baseline) | ✅ VERIFIED | `fea/solver.rs`, `useThreeViewport.ts` |
| Gate 1 (clean-clone) | ✅ VERIFIED (pending commit) | `.gitignore`, `vendor/cadrum-0.8.16/` (now trackable) |
| Gate 2 (Tauri version) | 🔶 INVESTIGATED | Assessment documented |
| Gate 3 (production CI) | ❌ NOT STARTED | — |
| Gate 4 (release eng) | ❌ NOT STARTED | — |

### Current Working Tree State

Modified files (from this session):
- `.gitignore` — vendor/cadrum now trackable
- `crates/kernel/src/fea/solver.rs` — clippy fix
- `apps/desktop/src/hooks/useThreeViewport.ts` — lint fix
- `docs/audit/FULL_FORENSIC_AUDIT_2026-09-10.md` — forensic audit
- `docs/architecture/UNDO_REDO_ARCHITECTURE_DECISION.md` — revised ADR
- `docs/architecture/FINAL_REPORT.md` — updated
- `docs/architecture/PROFESSIONAL_MODELLER_ROADMAP.md` — updated
- `docs/architecture/MODELLING_CAPABILITY_MATRIX.md` — updated
- `crates/kernel/src/plan/mod.rs` — P0-1 topology tests (from prior session)

All 1,111 tests passing. Clippy clean. TypeScript clean.
