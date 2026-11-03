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
| 3 | DeepSeek model correctness | H1 | pending | pending | pending | pending |
| 4 | Error truth | H3 | pending | pending | pending | pending |
| 5 | Truthful availability | H2 | pending | pending | pending | pending |
| 6 | Test vs saved config | H6 | pending | pending | pending | pending |
| 7 | Secret hygiene / scanner | H4 | pending | pending | pending | pending |
| 8 | Endpoint safety | M1 | pending | pending | pending | pending |
| 9 | Voice truth | H5, M5, M6, L1 | pending | pending | pending | pending |
| 10 | STT end to end | H5 | pending | pending | pending | pending |
| 11 | Realtime voice (decision gate) | M5 | blocked on owner | — | — | — |
| 12 | Docs reconciliation | M2, L2, L5 | pending | pending | pending | pending |
| 13 | Repo hygiene | M3, M4, M7, M8, L3, L4 | pending | pending | pending | pending |
| 14 | Runtime verification | C2 | pending | pending | pending | pending |
| 15 | UI wiring + W-5 plan | — | pending | pending | pending | pending |
