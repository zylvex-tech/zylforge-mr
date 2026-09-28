# Post-Wave-B Git Reconciliation — 2026-09-28

## Measured state (commands executed this session)

| Probe | Result |
|---|---|
| `git branch --show-current` | `main` |
| `git remote -v` | `origin https://github.com/zylvex-tech/zylforge-mr.git` (fetch+push) |
| `git log --oneline --decorate -20` | HEAD `49c5abe`; `origin/main` at `6c0a714` → **local ahead 2** (`49c5abe`, `3fd2ab1` unpushed) |
| `git stash list` | `stash@{0}: WIP on main: dff9876 …` — PRESERVED, untouched |
| `git status --porcelain` | **318 entries: 211 modified tracked, 107 untracked top-level** (`git ls-files --others --exclude-standard` = 129 files; untracked directories counted once in status) |
| `git diff --stat` | 205 files changed, 11,372 insertions(+), 2,863 deletions(-) (205 vs 211: 6 tracked paths differ only in stat/mode, no content delta) |

Note on counts: the "≈341" figure circulating in Wave-A/B reports was an estimate. This document measures 318 as of 2026-09-28. No destructive git command has been run in any wave.

## Classification

Because Wave A and Wave B edited MANY of the same files that were already dirty before Wave A (e.g. `ModellingPanel.tsx`, `plan/mod.rs`, `modelling.ts` carry PRE_EXISTING + WAVE_A + WAVE_B changes **in the same uncommitted hunks**), classification is recorded per path as the set of layers that touched it, and the newest wave decides the primary label below.

| Category | Count (paths) | Contents |
|---|---|---|
| WAVE_A ∪ WAVE_B | 22 tracked-modified + 9 untracked | Kernel: `plan/mod.rs`, `session.rs`, `protocol.rs`, `model/{mod,serde_v3,authoring,regenerate,capability,workplane,tests}.rs`, `sketch/mod.rs`, `lib.rs`, `Cargo.toml`, `regen_kinds_tests.rs`, `authoring_tests.rs`; untracked NEW: `workplane.rs`, `workplane_tests.rs`, `telemetry.rs`, `persistence.rs`, `history_tests.rs` (WAVE_B), `regen_kinds_tests.rs` (WAVE_A); Desktop Rust: `commands/{geometry,sketch,mod,main}.rs`, untracked NEW `commands/telemetry.rs`; Frontend: `domain/{modelling,sketch}.ts` + tests, `ModellingPanel.tsx(+test)`, `SketchCanvas.tsx(+test)`, `SketchScreen.test.tsx` (new) |
| PRE_EXISTING (layered with WAVE_A/B where paths overlap) | ~170 tracked | Help docs (`apps/desktop/src/docs/help/**` — ~110 files), AI domain/providers (`chatStore`, `providerConfig`, `attachments`, `voice`, kernel `ai/*`), education/institution panels + tests, learn screens, `App.tsx`, `ApplicationShell.tsx`, `ThreeViewport.tsx`, `industrial.css`/`shell.css`, `Cargo.lock`, `package.json`, root `Cargo.toml`, `step-parser/tests/session.rs`, `docs/PRODUCTION_STATUS.md`, `docs/architecture/*` (modified), `docs/website/evidence/media-manifest.json` |
| PRE_EXISTING — website track | 25 | `apps/web/**` (4 modified brand SVGs + `Home.tsx`, 21 untracked components). **Deliberately NOT staged**: the ZylForge website work belongs to the separate website track (dual-track decision recorded in project memory; master directive forbids modifying the website). Left dirty. |
| EVIDENCE | 62 untracked | `docs/audit/*` (57 incl. 3.5 MB `website-pages-2026-09-21/` snapshot), `docs/commissioning/`, `docs/research/`, `.evidence/**` (gitignored — stays out of Git by policy), `CANONICAL_TOOL_REGISTRY.md`, `run-runtime-journey.ps1` (harness referenced by Wave-A evidence) |
| TEMPORARY (NOT staged) | 4 | `explore-ui.ps1`, `run-uia.ps1`, `ui-tree-first50.txt`, `sys001_add.py` — ad-hoc session scripts; left untracked |
| BUILD_OUTPUT (NOT staged) | 1 | `apps/desktop/tsconfig.tsbuildinfo` |
| LOCAL_RUNTIME_STATE (NOT staged) | 1 | `media/REAL_PRODUCT/` (empty directory) |
| GENERATED/other untracked docs | 4 | `docs/GATE3_01_REPORT.md`, `docs/MEDIA_RECOMMENDATIONS_2026-09-22.md`, `docs/architecture/VOICE_LIVE_AI_RUNTIME_ADR_DRAFT.md`, `apps/web/public/media/manifest.json` (the last stays with the website track) |
| SECRET/SENSITIVE | 0 | Scanned the full tracked diff and all untracked files for `sk-`-style API keys, `AKIA…`, `ghp_…`, PEM private-key blocks, `api_key=` literals: **no matches**. `.evidence/`, `target/`, `node_modules/` are gitignored. Provider keys are read from the OS credential vault at runtime (not stored in source). |
| UNKNOWN | 0 | — |

## Commit-boundary decision (rationale for Phase 10)

Wave A and Wave B cannot be separated into honest independent commits: both waves modified the same files on top of pre-existing uncommitted edits, so file-level or hunk-level separation would fabricate intermediate states that were never built or tested. The verified state is the CURRENT tree (Rust 890/0, frontend 862/0 — see Phase 8). Therefore: **one coherent implementation checkpoint** of kernel + desktop + evidence + audit docs, with the website track, build output, and temporary scripts left out intentionally.

## Commands NOT executed (per directive)

`git reset --hard`, `git clean`, `git checkout -- .`, `git restore .`, `git stash`/`pop`/`drop`, `git rebase`, force-push — none executed. `stash@{0}` untouched.
