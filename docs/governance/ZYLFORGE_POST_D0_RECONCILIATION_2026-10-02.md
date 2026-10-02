# ZylForge Post-D0 Reconciliation — Checkpoint Classification (2026-10-02)

**Status:** GOVERNING PROPOSAL · For owner approval. No commits made by this pass; this document classifies the accumulated working tree above `feaf8f360ee740b43b726932be6fb69c2c155b6a` and proposes the D0 engineering checkpoint composition.

**Context:** D0 ACCEPTED (owner sign-off 2026-10-02). The dirty tree carries five distinct workstreams that have never been committed. This pass classifies every file, reruns canonical verification on the proposed checkpoint contents, and recommends the commit structure.

## 1. Classification — MODIFIED files (35)

### A. Wave C engineering (kernel + fmt hygiene) — 9 files
| File | Nature |
|---|---|
| `crates/kernel/src/geometry/occt_ffi.rs` | +12 fillet/chamfer edge-selection regression tests |
| `crates/kernel/src/model/graph.rs` | +6 dependency-graph unit tests (first direct coverage) |
| `crates/kernel/src/model/history_tests.rs` | +2 torture tests (fan-out, edit/regen drift) |
| `crates/kernel/src/model/reference.rs` | +6 EntityRef lifecycle tests |
| `crates/kernel/src/telemetry.rs` | emit_with_session buffer fix + 4 contract tests |
| `apps/desktop/src-tauri/src/commands/ai.rs` | fmt-only (line rewrap) |
| `apps/desktop/src-tauri/src/commands/sketch.rs` | fmt-only |
| `apps/desktop/src-tauri/src/commands/store.rs` | fmt-only |
| `apps/desktop/src-tauri/src/commands/telemetry.rs` | fmt-only |

### B. Professional UX pass — 12 files
`ApplicationShell.tsx` (experience dropdown wiring + Copilot default-collapse + dirty chip), `ExperienceModeSwitcher.tsx/.css` (full rebuild), `AIContextSidebar.tsx` (persisted collapse, dead buttons removed), `DomainScreens.tsx` (provider vocabulary), `productRegistry.ts` (sketch + save-as commands — co-touched by D0), `industrial.css` (shell hardening + feature-history styles), `shell.css` (sidebar offsets), `EngineeringViewport.css` (toolbar scroll fix), `ModellingPanel.tsx/.test.tsx` (undo-capture relocation + state-change dispatch), `chatStore.test.ts` (typing fixes).

### C. D0 production core — 14 files + 5 new
Modified: `src-tauri/src/main.rs` (undo capture, `edit_feature_parameters`, `get_feature_history`, `get_session_project_status`, `ensure_directory`, 5 tests), `commands/geometry.rs` (undo/redo `_state` split), `commands/projects.rs` (saved_fingerprint stamping), `commands/startup.rs` (SessionProjectContext), `capabilities/default.json` (`core:path:default`), `ApplicationShell.tsx`/`ApplicationMenu.tsx` (save routing — co-touched with B), `StepViewer.tsx` (save flow, Save As dialog, status element), `hooks/useUndoRedo.ts` (event refresh), `commandBus.ts` (`project:save-as`).
New: `domain/projectSave.ts`, `domain/projectStatus.ts` + test, `components/engineering/FeatureHistoryPanel.tsx` + test.

**Overlap note:** `ApplicationShell.tsx`, `ApplicationMenu.tsx`, `productRegistry.ts`, `industrial.css`, `ModellingPanel.tsx`, `StepViewer.tsx` carry BOTH UX-pass and D0 changes in one file — they cannot be split by file, only by hunks. This is the primary argument for a single combined engineering checkpoint.

### D. Website/media track — 5 files (DO NOT CHECKPOINT with engineering)
`apps/web/public/media/brand/*.svg` (4, line-ending noise), `apps/web/src/site/Home.tsx`, plus untracked `apps/web/src/components/*` (11 site components) and `apps/web/public/media/manifest.json`.

### E. Generated/transient — exclude from any commit
`apps/desktop/tsconfig.tsbuildinfo`, `test-results/`, `.zcodeignore`.

### F. Owner/harness material — leave untouched, owner decides
`explore-ui.ps1`, `run-uia.ps1`, `scripts/{app-nav,capture-app,header-probe,responsive-matrix}*`, `sys001_add.py`, `ui-tree-first50.txt`, `evidence/`, `media/REAL_PRODUCT/`, `docs/audit/website-pages-2026-09-21/`.

### G. Governance/evidence documents — 8 new (recommended FOR the checkpoint)
`docs/governance/` (6: Universe, Registry CSV, Reconciliation, Roadmap, Angle Grinder, D0 report), `docs/audit/` (2: Wave C, UX pass).

## 2. Untracked classification summary
48 untracked entries: 11 engineering (C: new files + governance docs), 12 website (D), 5 generated/transient (E), 8 owner/harness (F), plus `media/REAL_PRODUCT/` and `evidence/` (F — owner material; `evidence/` may optionally be gitignored rather than committed).

## 3. Recommended checkpoint composition

**ONE coherent engineering checkpoint** (not three): Wave C + Professional UX + D0 are sequentially dependent — D0 built on the UX surface, the UX pass built on Wave C's kernel truth, and six files carry interleaved hunks from two workstreams. Splitting by hunk adds risk with no traceability benefit; the D0 report + two audit documents already attribute work per wave.

**Proposed commit plan (owner executes or authorizes):**
1. `feat(kernel): Wave C — fillet/telemetry/EntityRef/graph/torture regression hardening` → the 5 kernel files.
2. `feat(desktop): Professional UX pass + D0 production core loop` → all of B + C (they share files).
3. `docs(governance): Production Universe v1 + reconciliation + D0 report` → the 8 governance/audit documents.
4. Website track, generated/transient, owner/harness files: **remain uncommitted**, untouched, pending separate owner decision on the website track.

Alternative (equally defensible): a single `feat: Wave C + UX + D0 engineering checkpoint` commit containing 1–3. The three-commit plan is preferred for history readability; the single-commit plan is preferred for atomicity.

## 4. Canonical verification (fresh, this pass — against exactly the checkpoint-proposed contents)

| Gate | Result |
|---|---|
| `cargo test --workspace -- --test-threads=1` | **932 passed / 0 failed** (desktop 74, kernel 823, step-parser 12, release-verifier 17, daemon 6) |
| Canonical frontend Vitest suite | **104 files / 891 tests / 0 failed** |
| `tsc --noEmit` | 0 errors |
| `cargo fmt --all --check` scoped to checkpoint files | **0 violations** (repo-wide count remains 76 pre-existing, unchanged — none in checkpoint files) |

**Intentional semantic change recorded (D0):** File→Save and File→Save As… no longer navigate to a query-parameter deep link; they invoke `saveCurrentProject(...)` directly. `ApplicationMenu.test.tsx` was updated to the new contract: Save/Save As… assert the authoritative action (including the correct disabled-until-a-save-handler-is-mounted gating), and the four still-navigating workflows keep their navigation assertions.

**Pre-existing fmt violations note:** 76 repo-wide fmt violations exist at the `feaf8f3` baseline (untouched files such as `workplane.rs`, `regenerate.rs`, `ai/chat.rs`, `main.rs`). None are in checkpoint-proposed files. They are NOT part of this checkpoint and should be a separate hygiene pass if ever desired.

## 6. Checkpoint file manifest (proposed)

**Commit 1 — kernel (5):** `crates/kernel/src/{telemetry.rs, geometry/occt_ffi.rs, model/reference.rs, model/graph.rs, model/history_tests.rs}`
**Commit 2 — desktop app (27):** `src-tauri/src/main.rs`, `src-tauri/src/commands/{geometry,projects,startup,ai,sketch,store,telemetry}.rs`, `src-tauri/capabilities/default.json`, `src/components/{ApplicationShell,ApplicationMenu,StepViewer,AIContextSidebar,ExperienceModeSwitcher.tsx,ExperienceModeSwitcher.css,engineering/ModellingPanel.tsx,engineering/ModellingPanel.test.tsx,engineering/FeatureHistoryPanel.tsx,engineering/FeatureHistoryPanel.test.tsx,engineering/EngineeringViewport.css,screens/DomainScreens.tsx}.tsx`, `src/domain/{productRegistry,commandBus,projectSave,projectStatus,projectStatus.test}.ts`, `src/hooks/useUndoRedo.ts`, `src/industrial.css`, `src/shell.css`, `src/domain/ai/chatStore.test.ts`
**Commit 3 — governance (8):** `docs/governance/ZYLFORGE_PRODUCTION_CAPABILITY_UNIVERSE_V1.md`, `ZYLFORGE_PRODUCTION_CAPABILITY_REGISTRY_V1.csv`, `ZYLFORGE_PRODUCTION_RECONCILIATION_2026-09-29.md`, `ZYLFORGE_WAVE_D_E_F_ROADMAP_V1.md`, `ZYLFORGE_REFERENCE_PRODUCT_ANGLE_GRINDER_V1.md`, `ZYLFORGE_WAVE_D0_PRODUCTION_CORE_LOOP_REPORT_2026-09-29.md`, `docs/audit/ZYLFORGE_WAVE_C_EXECUTION_2026-09-29.md`, `docs/audit/ZYLFORGE_PROFESSIONAL_UX_PASS_2026-09-29.md`, this document

**Left out (owner decision pending):** website track (5 modified + 12 untracked), `media/REAL_PRODUCT/`, `evidence/`, harness scripts, `sys001_add.py`, `ui-tree-first50.txt`, `tsconfig.tsbuildinfo`, `test-results/`, `.zcodeignore`.

## 5. Safety
No reset/clean/restore/stash/rebase performed in this pass. `stash@{0}` preserved. Website/owner files untouched. The commit itself awaits owner authorization — this document is the approval package.
