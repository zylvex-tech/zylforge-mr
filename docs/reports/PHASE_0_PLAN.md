# Phase 0 Plan — Truth, hygiene and release foundation

**Date:** 2026-12-15 · **Base:** `main` @ `0a37aad` (Forensic Audit 2026-12-15) · **Authority:** Master Prompt Phased Build Plan, Part A + Phase 0.

## 1. Understanding

Phase 0 builds a trustworthy baseline so every later phase is measured against one truth.
It is not a feature phase. Its deliverables are:

1. **DOC-01** — one machine-readable capability source (the registry CSV) that *generates*
   the counts shown in README, the completion matrix, the G2 matrix and the master plan;
   superseded strata clearly marked historical.
2. **REPO-01** — triage of every uncommitted entry (commit / named WIP branch / discard with reasons).
3. **REPO-02** — root hygiene: `.tmp-*` logs, UIA dumps and stray PNGs out; needed evidence under `docs/evidence/`; ignore rules.
4. **REL-01** — Authenticode installer-signing pipeline configured end-to-end, verified with a
   test certificate if no production certificate exists (owner supplies the real one via CI secrets).
5. **Licensing** — root LICENSE/NOTICE for the proprietary product + third-party inventory (OCCT LGPL obligations, npm, crates).
6. **CI gates** — stub scan, registry↔README consistency, docs gate, dependency audit, format/clippy.
7. **Test-count reconciliation** — 1,310 test functions in source vs 1,224 passed in the last full run: explain every difference (ignored, feature-gated, cfg-excluded, harness-only) and fix or document it.
8. **Performance baselines** — regen per op, STEP import/export, memory, recorded and tracked.

Exit: clean tree, no conflicting documents, signed-installer pipeline demonstrated, CI gates
green, baselines committed, `docs/reports/PHASE_0_REPORT.md` written, then STOP.

## 2. Assumptions (proceeding on the safest option, per A2.12)

| # | Assumption | Why safest |
|---|---|---|
| A-1 | The registry CSV is the single source of truth for capability counts. Narrative docs are derived or historical. | It is the only machine-readable, row-level record and the plan already names it the machine authority. |
| A-2 | Full regeneration of the master plan's narrative is out of scope; the generator injects one authoritative generated block into each document and marks existing strata historical. | Rewriting 259 lines of narrative by script risks destroying owner-authored reasoning; a marked historical status is reversible. |
| A-3 | Untracked evidence (39.5 MB runtime captures) and WIP website components go to a named branch, not `main`. | Preserves work without bloating the release line; owner can merge later. |
| A-4 | `sys001_add.py` (one-off, absolute paths, already executed) is discarded to the WIP branch. | Its outputs are already in the repo; it is not reproducible tooling. |
| A-5 | Installer signing: full pipeline with env-driven certificate; verified with a locally generated self-signed test certificate. Production certificate remains an owner action. | No production certificate exists in the repo or CI secrets today. |
| A-6 | Dependency-audit gates are wired to fail on findings, but if a finding cannot be fixed in this phase it is pinned/ignored with a written justification, never silently waived. | A2.4 forbids relabelling failure; a documented advisory is honest, a hidden one is not. |
| A-7 | The docs gate covers the bundle this repo owns (`docs/` + bundled help): broken links, orphan pages, missing alt text, undocumented IPC commands, registry entries above IMPLEMENTED without a doc page. | Building a full static-site generator for the marketing site is a Phase 8 scope; Phase 0 wires the gate for the product documentation that ships in-app. |

## 3. Ordered work items and estimates

| Order | Item | Work | Estimate |
|---|---|---|---|
| 0 | Baseline | Full cargo + vitest suites, record counts (running now) | 30 min (background) |
| 1 | Plan | This file | done |
| 2 | REPO-01a | Commit intentional assets (`.zcodeignore`, web media manifest, website-pages audit, capture scripts, moved `run-uia.ps1`, empty `REAL_PRODUCT` log) | 20 min |
| 3 | REPO-01b | Named branch `wip/website-and-evidence-2026-12-15`: WIP site components, `evidence/` (305 files), `sys001_add.py`; back to clean `main` | 20 min |
| 4 | REPO-02 | Delete root `.tmp-*` logs; move UIA XML dumps + theme PNGs to `docs/evidence/legacy-ui-captures/`; extend `.gitignore` | 20 min |
| 5 | DOC-01a | `scripts/gen-capability-report.mjs`: reads registry + code (ops, MCP tools, Tauri commands, providers); writes `docs/generated/CAPABILITY_SUMMARY.md`; injects a marked block into README, completion matrix, G2 matrix and master plan; `--check` mode | 60 min |
| 6 | DOC-01b | Mark conflicting strata historical; fix the one stale hand-typed MCP count in README prose to defer to the generated block | 15 min |
| 7 | LICENSE | Root `LICENSE`, `NOTICE`, generated `THIRD_PARTY_LICENSES.md` (OCCT LGPL-2.1 + exception obligations called out) | 30 min |
| 8 | REL-01 | `tauri.conf.json` Windows signing config (env-driven), `release.yml` certificate import step gated on secrets, `docs/operations/RELEASE_SIGNING.md`, verify with self-signed test cert if signtool is available | 60 min |
| 9 | CI gates | Extend `.github/workflows/ci.yml`: stub scan, generated-block check, docs link gate, `cargo fmt --check`, clippy, `cargo audit`, `npm audit` | 45 min |
| 10 | Test-count reconciliation | `cargo test --workspace -- --list`, classify gaps (ignored / feature-gated / cfg / harness), document in the report | 20 min |
| 11 | Perf baselines | `scripts/perf-baseline.ps1` + committed `docs/evidence/perf-baseline-2026-12-15.json` (STEP import/export of quick parts, workspace build time, installer size, media weight) | 30 min |
| 12 | Gates + report | Re-run full suites, write `docs/reports/PHASE_0_REPORT.md`, STOP | 40 min |

## 4. Risks

| Risk | Mitigation |
|---|---|
| Registry and plan counts already differ (357 rows now vs 348 at 2026-10-24) | Generator reads the CSV live; report states the snapshot date and row count. |
| Full suites take ~15 min each and can flake on environment | Run in background, capture exact counts, never lower the baseline. |
| Self-signed certificate cannot be verified without `signtool`/Windows SDK | Detect first; if absent, wire the pipeline and report "verification blocked on toolchain" honestly. |
| `npm audit`/`cargo audit` may report unfixable advisories | Run first, decide with evidence, document any accepted advisory in the report. |
| Docs link gate may find many pre-existing broken links | Fix or explicitly baseline them into an allowlist with a follow-up item; never silently ignore. |
