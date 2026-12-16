# Phase 0 Report - Truth, hygiene and release foundation

**Date:** 2026-12-16 · **Base:** `main` @ `0a37aad` · **Plan:** [PHASE_0_PLAN.md](PHASE_0_PLAN.md)
**Status:** Phase 0 complete. STOPPED at the phase boundary awaiting the owner's go-ahead.

## 1. Scope delivered vs planned

| Item | Delivered | Final evidence rung / result |
|---|---|---|
| DOC-01 single source of truth | `scripts/gen-capability-report.mjs` reads the registry CSV (357 rows, 28 domains) and the source tree; writes `docs/generated/CAPABILITY_SUMMARY.md`; injects one marked block into README + completion matrix + G2 matrix + master plan, each now labelled HISTORICAL SNAPSHOT | TESTED (`--check` idempotent, runs in CI) |
| REPO-01 uncommitted triage | Intentional assets committed (`.zcodeignore`, web media manifest, 46-file website audit, capture scripts, `run-uia.ps1`); WIP site components + 305-file `evidence/` + `sys001_add.py` preserved on `wip/website-and-evidence-2026-12-15`; `main` clean | DONE |
| REPO-02 root hygiene | 92 root strays resolved: 30 evidence files moved to `docs/evidence/legacy-ui-captures/`, 3 scripts to `scripts/legacy/`, 61 transient `.tmp-*`/logs deleted; existing ignore rules already covered them | DONE |
| REL-01 installer signing | `tauri.conf.json` digest/timestamp; `release.yml` imports the CI-secret `.pfx`, exports the thumbprint and passes it via `--config`; `docs/operations/RELEASE_SIGNING.md`; mechanism proven with a self-signed cert against a COPY of the real NSIS installer (`signtool` exit 0, signer resolved) | IMPLEMENTED + mechanism verified; **production certificate is an owner action** |
| LICENSE / NOTICE / inventory | Root `LICENSE` (proprietary), `NOTICE`, generated `THIRD_PARTY_LICENSES.md` (565 Rust packages, 402 npm entries, OCCT LGPL-2.1 + exception obligations stated) | DONE |
| CI gates | `ci.yml`: generated-docs check, stub scan, docs gate, allowlisted npm audit. `build-windows.yml`: format check, allowlisted Rust audit, licence freshness | WIRED (remote CI not yet run for these commits) |
| Test-count reconciliation | 1,310 `#[test]`/`#[tokio::test]` functions in source = **1,310 tests executed and passed**. Per-suite attribution differs by one (kernel lib 1,140 + 1 elsewhere; step-parser 11 + 1), which is harness attribution, not a gap: **0 ignored, 0 skipped**. The earlier audit's 1,224 figure was from an older tree | EXPLAINED, exact at the aggregate |
| Performance baselines | `scripts/perf-baseline.ps1` + committed `docs/evidence/perf-baseline-2026-12-16.json`, measured through the shipped release CLI | BASELINE RECORDED |

## 2. Metrics before and after

| Metric | Before | After |
|---|---:|---:|
| Rust tests (`cargo test --workspace`) | 1,310 passed / 0 failed | **1,310 passed / 0 failed** (`CARGO_EXIT=0`) |
| Frontend tests | 155 files / 1,363 passed / 1 skipped | **155 files / 1,363 passed / 1 skipped** |
| Registry rows / proven | 357 / 82 (23.0%) | 357 / 82 - **no capability was promoted in this phase** |
| Stub scan | not gated | **PASS** - 0 production stubs, 0 focused tests, 0 placeholder assertions |
| Modelling operations | 41 in 7 groups | 41 in 7 groups (generated, drift-checked) |
| MCP propose-only modelling tools | 42 | 42 |
| Tauri IPC commands (registered) | 154 | 154 |
| AI provider types | 4 | 4 |
| Formatting (`cargo fmt --check`) | 564 hunks / 58 files | **0** |
| Clippy (`-D warnings`) | unverified in this session | **PASS** |
| Rust advisories (`cargo audit`) | 24 | **8** (all allowlisted, DEP-001/DEP-003) |
| npm advisories (prod deps) | 2 high (react-router) + 5 dev | **4 react-router advisories** (allowlisted, DEP-002) |
| Documented capability drift | 3 disagreeing strata | 1 generated block + 3 marked historical |
| Bundled help articles | 132 | 132 (4 orphans / 30 undocumented IPC ratcheted) |

## 3. Failures and known limitations

1. **Production code-signing certificate is not available.** The pipeline is complete and the mechanism was verified with a test certificate, but the signature's trust chain was not completed: the certificate-store operation hung and was aborted after cleanup. Nothing was left trusted; the test cert was removed. Owner must supply the two CI secrets.
2. **Accepted advisories** - Rust: `rustls 0.21`/`rustls-webpki 0.101`/`webpki-roots 0.25` (DEP-001, needs `reqwest 0.12`) and `url 2.5.8` (DEP-003, exact transitive pin). npm: `react-router` 6.x (DEP-002, needs v7). Each is named in the allowlist and `docs/security/DEPENDENCY_AUDIT.md`.
3. **Docs debt ratcheted, not eliminated:** 30 undocumented IPC commands and 4 orphan help articles (`commands/ai`, `commands/tools`, `getting-started`, `tutorials/loft`). The registry-to-doc-page ratchet required by A5 is **deferred to Phase 8** - stated here rather than silently skipped.
4. **Frontend environment fault:** the suite could not start until the corrupted pnpm `undici` install was repaired with `npm ci`. This was an environment failure, not a test result.
5. **One concurrent Rust run failed under load** (`CARGO_EXIT=101`, build failure while the 11-minute frontend suite ran). Re-run alone: build finished and all 1,310 tests passed. Recorded, not hidden.
6. **Memory figures are sampled** every 5 ms (`Process.PeakWorkingSet64` reads 0 after exit); frontend build time varies 17-22 s run to run.
7. **Audit correction:** the 2026-12-15 audit quoted 38 operations / 6 groups from an older tree; this phase measured **41 / 7**. The generated docs carry the measured values.

## 4. Validation results

| Benchmark | Expected | Measured | Tolerance | Pass |
|---|---|---|---|---|
| Capability rows | equals registry row count | 357 = 357 | exact | PASS |
| Operation count | equals OPERATIONS entries | 41 = 41 (generator vs source) | exact | PASS |
| Generator idempotency | two consecutive `--check` runs exit 0 | 0 and 0 | exact | PASS |
| Rust test total | equals test-function count | 1,310 = 1,310 passed | exact | PASS |
| Box 100x50x20 kernel volume | 100,000 mm3 | 99,999.99999999997 mm3 | < 1e-6 relative | PASS |
| Format gate | 0 diffs | 0 | exact | PASS |
| Clippy | 0 warnings | 0 | exact | PASS |
| Rust audit | only allowlisted IDs | 8/8 allowlisted | exact set | PASS |
| npm audit | only allowlisted IDs | 4/4 allowlisted | exact set | PASS |
| Perf: create box 100x50x20 | (baseline) | median 21 ms, peak 6.9 MB | n/a - baseline | RECORDED |
| Perf: STEP parse 12 KB | (baseline) | median 54 ms, peak 3.9 MB | n/a - baseline | RECORDED |
| Perf: STEP export | (baseline) | median 32 ms, peak 4.2 MB | n/a - baseline | RECORDED |
| Perf: frontend build | (baseline) | 17.1-22.0 s | n/a - baseline | RECORDED |

## 5. Security and trust impact

- **No change** to `approval.rs`, the Ed25519 certificate signing, the standalone verifier, or `credential.rs` - the protected architecture was not touched.
- Added an **Authenticode signing pipeline** with certificate material held only in CI secrets; no secret is in the repository.
- Applied **security updates** to 7 Rust crates and the npm dev tree; 12 advisories remain allowlisted with named blockers.
- Added `LICENSE`/`NOTICE` and an inventory that states OCCT's LGPL obligations.
- The new audit allowlist is a reviewed file: an advisory cannot be waived silently, only by editing a committed, justified JSON entry.

## 6. Documentation and media delivered

- `docs/reports/PHASE_0_PLAN.md`, this report.
- `docs/generated/CAPABILITY_SUMMARY.md` + generated blocks in `README.md`, `docs/audit/PRODUCTION_COMPLETION_MATRIX.md`, `docs/audit/G2_CAPABILITY_MATRIX.md`, `docs/governance/ZYLFORGE_FULL_BUILD_MASTER_PLAN_2026-10-24.md`.
- `docs/security/DEPENDENCY_AUDIT.md`, `docs/security/dependency-audit-allowlist.json`.
- `docs/operations/RELEASE_SIGNING.md`, `docs/evidence/perf-baseline-2026-12-16.json`.
- `LICENSE`, `NOTICE`, `THIRD_PARTY_LICENSES.md`.
- `docs/generated/undocumented-ipc-baseline.txt`, `docs/generated/orphan-help-baseline.txt`.
- Media: none produced. 30 legacy UI captures were preserved under `docs/evidence/legacy-ui-captures/` and the 46-file website audit under `docs/audit/website-pages-2026-09-21/`.

## 7. Risks discovered

| Risk | Severity | Mitigation |
|---|---|---|
| Two major-upgrade advisories remain open (DEP-001, DEP-002) | Medium | Allowlisted + documented; owner decision needed |
| Installers are unsigned until a certificate exists | Medium | Pipeline ready; owner action |
| Documentation strata can drift again | Medium | Generated blocks + CI `--check` now enforce consistency |
| 30 IPC commands and 4 help articles undocumented | Low | Ratcheted; Phase 8 uplift |
| Perf harness can deadlock on full pipes | Low | Fixed: streams are read asynchronously |

## 8. Recommendation and owner requests

Proceed to **Phase 1 (assembly mate solver)** once the owner approves this report.
Owner decisions needed: (a) approve or defer DEP-001 (`reqwest 0.12`) and DEP-002
(`react-router` 7); (b) provide the production signing certificate; (c) confirm
the `wip/website-and-evidence-2026-12-15` branch can stay parked.

## 9. Repository state

- Branch `main`; worktree clean after this report's commit.
- Commit range: `0a37aad..HEAD` (the range includes this report's commit).
- Remote CI: **not yet run** for these commits at report time - local gates only. No remote-green claim is made.
