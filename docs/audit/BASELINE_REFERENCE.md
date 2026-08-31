# ZYLFORGE BASELINE REFERENCE

**Date:** 2026-08-16
**Repository:** C:\Projects\zylforge-mr
**Purpose:** Establish reproducible starting point for execution gate

---

## GIT STATE

**Branch:** master
**HEAD:** 9fdd0608c21e472932aabb3e2424b6056f6fc14a
**Latest Commit:** "PHASE 1 COMPLETE: Real geometry kernel + isolated STEP ingestion"
**Previous Commit:** e2e325a "PHASE 0A COMPLETE: Native Tauri window working"

**Tags:**
- phase-1-complete (points at HEAD)

**Remotes:** None configured

**Working Tree State:**
- 3 modified files (index.html, main.rs, main.ts)
- 6 untracked files/directories (.win.ps1, styles.css, docs/audit/, docs/roadmap/, docs/ui-validation/, usb-demo/zylforge-desktop.exe)

---

## BASELINE TEST RESULTS

### RUST TEST STATUS

**Command:** cargo test --workspace
**Result:** PASSED
**Passed:** 20
**Failed:** 0
**Ignored:** 0
**Measured:** 0
**Filtered:** 0
**Duration:** 2.90s (kernel tests) + 0.00s (desktop tests) + 0.00s (step-parser tests)

**Test Breakdown:**
- zylforge-desktop: 0 tests
- zylforge-kernel: 20 tests (all passing)
- zylforge-step-parser: 0 tests
- Doc-tests zylforge_kernel: 0 tests

**Kernel Test Details:**
- geometry tests: 7 passing (volume, surface area, center, bounding box, watertightness, file errors, header-only rejection)
- isolated parser tests: 6 passing (isolated parsing, invalid fixtures, containment, garbage input, malformed input, abnormal exit)
- EIM tests: 1 passing (creation)
- AI tests: 2 passing (mock runtime, NL→EIM)
- sync tests: 3 passing (roundtrip, patch generation, invalid patch)
- init test: 1 passing (kernel initialization)

### FRONTEND TEST STATUS

**Test Scripts:** None found in package.json
**Test Framework:** Not configured
**Test Status:** NO FRONTEND TESTS EXIST

**Available Scripts:**
- dev: vite (development server)
- build: tsc && vite build (TypeScript compilation + Vite build)
- preview: vite preview (build preview)
- tauri: tauri (Tauri CLI)

### FRONTEND BUILD STATUS

**Build Script:** npm run build
**Build Command:** tsc && vite build
**Status:** NOT EXECUTED (non-destructive check only)
**Note:** Build script exists but not executed to avoid modifying build artifacts

---

## BASELINE SUMMARY

**Rust Backend:** HEALTHY - 20/20 tests passing
**Frontend Tests:** ABSENT - No test framework configured
**Frontend Build:** AVAILABLE - Build script exists, not executed
**Repository State:** MODIFIED - 3 modified files, 6 untracked files/directories

---

## REPRODUCIBILITY

To reproduce this baseline:

1. Checkout: git checkout 9fdd0608c21e472932aabb3e2424b6056f6fc14a
2. Run: cargo test --workspace
3. Expected: 20 passed, 0 failed
4. Check: git status --short --branch
5. Expected: 3 modified files, 6 untracked files/directories

---

## NEXT STEPS

1. Investigate unknown files (.win.ps1, docs/ui-validation/, usb-demo/zylforge-desktop.exe)
2. Proceed with screen registry creation
3. Continue with frontend framework research
