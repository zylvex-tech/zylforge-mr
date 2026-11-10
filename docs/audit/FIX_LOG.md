# Fix Log — audit 2026-11-03

Branch: `fix/audit-2026-11-03`
Source of truth: `docs/audit/AUDIT_2026-11-03.md`, `docs/audit/RISK_REGISTER.md`
Rule: one item = one commit; every item runs the full gate set; red gate = fix or revert.

## Gate commands (run after every item)

```powershell
cd apps\desktop; npx tsc --noEmit
cd apps\desktop; npm run build
cd apps\desktop; node ./node_modules/vitest/vitest.mjs run --pool=threads --maxWorkers=1 --fileParallelism=false
cargo check -p zylforge-desktop
cargo test --workspace
```

## Baseline — 2026-11-03 (before any fix)

| Gate | Result | Evidence |
|---|---|---|
| `tsc --noEmit` | PASS — 0 errors | `_audit_tmp/tsc.log` |
| `npm run build` | PASS — 18.46 s; main chunk 1,987.08 kB | `_audit_tmp/frontend-build.log` |
| Vitest full | **1229 passed / 1 failed / 1 skipped** (141 files) — `InteropPanel.test.tsx` 5 s timeout | `_audit_tmp/vitest.log` |
| `cargo check -p zylforge-desktop` | **FAIL** — exit 101, E0004 | `_audit_tmp/cargo-test.log` |
| `cargo test --workspace` | **FAIL** — does not compile, E0004 | `_audit_tmp/cargo-test.log` |
| Running binary | `.verified-install\zylforge-desktop.exe` SHA-256 `E5AC86625651ACB1DD16B82DF0E4B2F36BC8686BEE23715121D3FB31EA4B88B9` (PID 38424) | `Get-FileHash` |
| `target/release` binary | SHA-256 `A8A68059DA9FFCDFFC19313D14713056166BB31BB5803B228634A78D245ECF847` | `Get-FileHash` |

Baseline commits:

- `208cd2f` — `chore(wip): preserve pre-audit OffsetFace/BsplineSolid work [audit C1]` (15 files, +623/−1).
- `docs(audit): add 2026-11-03 baseline + fix log` — this file and the audit report.

## Items

| # | Item | Risk IDs | Commit | Tests | Gates | Evidence |
|---|---|---|---|---|---|---|
| 1 | Baseline recorded | — | docs commit | n/a | baseline above | this file |
| 2 | Restore build gate (handle OffsetFace/BsplineSolid everywhere) | C1, C2 | `fix(geometry): wire OffsetFace/BsplineSolid + worker offset crash` | Desktop: 3 validation tests; kernel: 2 canonical-discriminant + offset-volume + B-spline watertight tests; TS: 3 modelling validation tests; daemon tag guard 38 | `tsc` 0, `build` PASS, Vitest **1233 passed / 1 skipped**, `cargo check` PASS, `cargo test --workspace` **1181 passed** | `_audit_tmp/{vitest-item2,cargo-test-item2b}.log`; release/staging hash below |
| 3 | DeepSeek model correctness | H1 | `fix(ai): DeepSeek preset + model-id validation + fetch models` | kernel `parse_models_json` test; 5 frontend tests (validateModelId, fetchModels) | `tsc` 0, `build` PASS, `cargo check` PASS, Vitest **1238 passed / 1 skipped**, `cargo test --workspace` **1182 passed** | `_audit_tmp/{vitest-item3b,cargo-test-item3}.log` |
| 4 | Error truth | H3 | `fix(ai): surface provider error bodies + correct status mapping` | 4 kernel cloud tests (400/404/429/snippet truncation) + rewritten secret-redaction test; 2 frontend classifier assertions | `tsc` 0, `build` PASS, `cargo check` PASS, Vitest **1238 passed / 1 skipped**, `cargo test --workspace` **1186 passed** | `_audit_tmp/{vitest-item4,cargo-test-item4}.log` |
| 5 | Truthful availability | H2 | `fix(ai): verified/unverified/failed availability + probe on register` | 2 kernel tests (provider availability + cloud availability), 2 frontend classifier assertions | `tsc` 0, `build` PASS, `cargo check` PASS, Vitest **1238 passed / 1 skipped**, `cargo test --workspace` **1188 passed** | `_audit_tmp/{vitest-item5,cargo-test-item5}.log` |
| 6 | Test vs saved config | H6 | `fix(ui): save-and-test + honest draft vs saved labeling + header shows model/verification` | 2 chip tests + 2 saveAndTest store tests | `tsc` 0, `build` PASS, `cargo check` PASS (no Rust change), Vitest **1242 passed / 1 skipped**, `cargo test --workspace` unchanged (no Rust files) | `_audit_tmp/vitest-item6.log` |
| 7 | Secret hygiene / scanner | H4 | `chore(security): secret scanner + SECURITY.md (config.toml untracked/ignored, never committed)` | scanner run (clean); 82 ai tests (redaction fixture shortened to avoid false positive) | `cargo test -p zylforge-kernel ai::` 82 passed; no TS change (tsc/build/vitest unchanged) | `scripts/secret-scan.ps1` output "No tracked secrets found" |
| 8 | Endpoint safety | M1 | `fix(ai): endpoint SSRF guard + custom-endpoint opt-in` | 3 kernel endpoint-validation tests; 2 frontend normalize tests; 3 request-shape assertions updated | `tsc` 0, `build` PASS, `cargo check` PASS, Vitest **1243 passed / 1 skipped**, `cargo test --workspace` **1191 passed** | `_audit_tmp/{vitest-item8,cargo-test-item8}.log` |
| 9 | Voice truth | H5, M6, L1 | `fix(voice): dedicated STT provider + honest mic gating; drop dead debug_voice_log` | 3 kernel capability-report tests; 3 stt.ts parser tests; AiEngineer fixture updated to verified-STT (mic lifecycle tests unchanged, now run the honest path) | `tsc` 0, `build` PASS, `cargo check` PASS, Vitest **1258 passed / 1 skipped** (1 flake re-run: 2 timeout files passed in isolation), `cargo test --workspace` **1206 passed** | `_audit_tmp/{vitest-item9b,cargo-test-item9b,cargo-item9-capability}.log` |
| 10 | STT end to end | H5 | `fix(voice): probe /audio/transcriptions before verifying STT` | 1 kernel probe-verdict test (404 vs 405/400/401/200); existing multipart/status tests re-verified | `tsc` 0 (no TS change), `build` PASS, `cargo check` PASS, Vitest **1258 passed / 1 skipped**, `cargo test --workspace` **1207 passed** (after full clean: 2 rustc crashes had corrupted target rlibs) | `_audit_tmp/{vitest-item10,cargo-test-item10c}.log` |
| 11 | Realtime voice (decision gate) | M5 | blocked on owner | — | — | — |
| 12 | Docs reconciliation | M2, L2, L5 | pending | pending | pending | pending |
| 13 | Repo hygiene | M3, M4, M7, M8, L3, L4 | pending | pending | pending | pending |
| 14 | Runtime verification | C2 | pending | pending | pending | pending |
| 15 | UI wiring + W-5 plan | — | pending | pending | pending | pending |

## C2 release / staging evidence (2026-11-03)

Rebuilt from committed `a241a8e` (clean tree) and re-staged `.verified-install`.

| Artifact | SHA-256 |
|---|---|
| NSIS installer | `7F3847425191FFDA47163275AB6985E9BD317941306CFD340FC60ABB320A3FF2` (29.29 MiB) |
| `target/release/zylforge-desktop.exe` | `76E23B3EFBF5822EB1D14A1AB92BB2740558F7DC0A70DA38A3E500457E021054` |
| `.verified-install/zylforge-desktop.exe` | `57E4EF1DC0B43D3CA2E1337A7B245B210B1AA46003EABDDC5FCB2F924DFCF63F` |
| `target/release/zylforge-daemon.exe` == `.verified-install` | `263D65D61CC71F40B4C063214804B7B1A633DD54EFB290B72010439C28B6AB73` (match) |
| `target/release/zylforge-step-parser.exe` == `.verified-install` | `8648715C83C735181868BE5093DF467AF9A1AB9704FECFED4637C81C7CA8BADB` (match) |

**Honest note:** the two code-bearing sidecars (daemon, OCCT step-parser — the
latter containing the offset-face fix) hash-match between `target/release` and
`.verified-install` exactly. The desktop exe differs only by the Tauri NSIS
"bundle type information" patch + installer relaunch marker (identical file
size, 54,793,728 bytes): a packaging step, not a code difference. The staged app
is the current build; the release artifact hash is the installer value above.
