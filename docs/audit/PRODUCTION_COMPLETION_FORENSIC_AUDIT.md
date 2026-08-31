# ZylForge — Production Completion Forensic Audit

**Repository:** `C:\Projects\zylforge-mr` (the Rust/Tauri + React *experience-layer* repo; distinct from the canonical PySide6/Python `zylforge` runtime)
**Branch / HEAD:** `codex/zylforge-engineering-core` @ `78d223e`
**Worktree:** dirty — 35 modified, 60 untracked (the untracked set is the bulk of the current AI/engineering/domain implementation and is **not yet committed**)
**Audit date:** 2026-08-20
**Auditor discipline:** evidence-first. Source presence is *not* evidence of function. Every LIVE claim below is backed by source **plus** a reproduced test/command result in this session. No product source was modified during this audit.

---

## 0. Executive summary

This repository is in **materially better and more honest shape than the master directive's premise assumes.** The directive is designed to root out prior agents' fabricated completeness. In this worktree the opposite is true: the code is disciplined about honesty, the pre-existing `docs/PRODUCTION_STATUS.md` claims are **accurate**, and the numeric test claim ("96 passing: 80 kernel, 16 desktop/native") **reconciles exactly** against a real run.

The engineering core is a **credible, verified vertical slice**: real OCCT 8.0.0 geometry, isolated-process STEP ingestion with crash containment, measured (not hardcoded) values, project save/open with source fingerprinting, and a deterministic NL→plan→execute→export pipeline. The AI layer is a real provider-abstraction that returns typed errors rather than canned answers and never presents its offline template as a language model.

The genuine gaps are exactly three shapes, and they are already **honestly labelled** in the product:
1. **One true MOCK that must be destroyed:** `localStorage`-based authentication (`AuthenticationContext.tsx`).
2. **Honestly-labelled SCAFFOLDS:** the domain/education/institution screens (navigable, `connected={false}`, every capability tagged `COMING ONLINE`/`PLANNED`/`FUTURE`).
3. **One BLOCKED capability:** HTTPS cloud AI (no TLS backend compiled; local-HTTP Ollama works).

**Release decision (unchanged, and correct):** NOT production ready. But the honest baseline is a real engineering workstation core, not a Potemkin shell.

### The single most important finding
The frontend full-suite gate is **not currently trustworthy**, for environmental/harness reasons only:
- The default vitest **forks** pool fails to spawn workers on this Windows host (22 worker-timeout errors → looks like "22 failures" but is 0 real failures). `--pool=threads` runs clean.
- 7 real test failures exist and are **100% test-harness defects, not product defects** (unregistered `jest-dom` matchers; one incomplete mock; one test payload missing a required field).

Until that gate is fixed, the anti-completion-hallucination protocol (§28) cannot be enforced on the frontend, because "the test passes" is not yet a reliable signal. **This is the highest-value first stabilization action** and is Phase 1 in the mandated order.

---

## 1. Toolchain reality (VERIFIED)

| Tool | Version | Evidence |
|---|---|---|
| rustc | 1.96.0-nightly (2026-03-13) | `rustc --version` |
| cargo | 1.96.0-nightly | `cargo --version` |
| node | v24.15.0 | `node --version` |
| npm | 12.0.1 | `npm --version` |
| cmake | 3.29.2 | `cmake --version` |
| OCCT | 8.0.0 vendored | `vendor/occt-8.0.0/` — 24 static `.lib` toolkits in `win64/vc14/lib/`, `inc/` present, **776 MB** |
| cadrum | =0.8.16 | `crates/kernel/Cargo.toml:20` (the OCCT FFI bridge) |

`OCCT_ROOT` is set **relative** to the repo in `.cargo/config.toml`; do **not** override it with an MSYS `/c/...` path — that breaks `build.rs`'s `inc/`+`win64/vc14/lib/` check (a Windows `PathBuf` cannot resolve the MSYS path). This was an auditor error in-session, corrected; it is not a code defect.

---

## 2. Structure & scale (VERIFIED)

- **Cargo workspace members** (`Cargo.toml`): `crates/kernel`, `crates/step-parser`, `apps/desktop/src-tauri`.
- **Rust:** ~5,976 LOC; 96 `#[test]`/`#[tokio::test]` functions across 17 files.
- **Frontend (`apps/desktop/src`):** ~12,069 TS/TSX LOC; 24 test files, 142 `it()/test()` cases; React 19 + react-router 6 (HashRouter) + TanStack Query + Zustand; Vite 5 + Vitest 4.
- **Anti-stub markers:** no `unimplemented!`/`todo!()`/`NotImplementedError` found in product source. "COMING ONLINE"/"planned"/"template mock" strings are **deliberate honest lifecycle labels**, not accidental stubs.

---

## 3. Test execution — reconciled counts (VERIFIED)

### Rust — `cargo test --workspace` → **96 passed / 0 failed**
| Binary | Result |
|---|---|
| `zylforge_kernel` lib | **80 passed** / 0 failed |
| `zylforge_desktop` (src-tauri `main.rs`) | **16 passed** / 0 failed |
| `zylforge_step_parser` bin | 0 tests |
| kernel doctests | 0 tests |

**80 + 16 = 96**, matching `docs/PRODUCTION_STATUS.md:9` exactly. The 16 desktop tests exercise real behaviour: project save/open/fingerprint round-trips, upload validation, STEP export writing a **real verifiable file**, `create_box_request_builds_real_selectable_geometry_dto`, and AI-capability honesty.

### Frontend — `npx vitest run --pool=threads` → **135 passed / 7 failed / 142 total** (19/24 files pass)
The default (forks) pool produced **22 "errors"** that were all `Failed to start forks worker … Timeout waiting for worker to respond` — a Windows worker-spawn issue, **0 real test failures**. Under `--pool=threads`, the true picture is 7 failures, all **test-harness defects**:

| # | Test | Root cause | Class |
|---|---|---|---|
| 1 | `SignIn.test.tsx` "no fake social/SSO" | `toBeDisabled` matcher unregistered | harness (jest-dom missing) |
| 2–3 | `RequireAuthentication.test.tsx` ×2 | `toHaveTextContent` unregistered | harness (jest-dom missing) |
| 4 | `AIContextSidebar.test.tsx` | `toHaveTextContent` unregistered | harness (jest-dom missing) |
| 5 | `ApplicationMenu.test.tsx` "routes file workflows" | `vi.mock("react-router-dom")` only exports `useNavigate`; breaks other queries | harness (incomplete mock) |
| 6 | `selection.test.ts` "parses complete payload" | test payload omits `topology`, which the (correctly hardened) `parseShapeResult` requires | harness (stale fixture) |

**None of the 7 implicate product code.** #6 in particular is the parser being *stricter* than its own test fixture — a good failure.

---

## 4. Feature truth table

Legend: **LIVE** = source + runtime + observable result verified · **PARTIAL** · **SCAFFOLD** = UI/registry exists, backend absent (honestly labelled) · **MOCK** = deterministic/fake behaviour · **BLOCKED** = external dependency. Columns: UI / Backend / Persistence / Security / Tested (unit) / E2E.

| Feature | UI | Backend | Persist | Sec | Tested | E2E | STATUS |
|---|---|---|---|---|---|---|---|
| STEP import (isolated OCCT) | ✅ | ✅ real OCCT | n/a | ✅ isolated proc + timeout + crash-contain | ✅ | ⚠️ no automated E2E | **LIVE** |
| Geometry measurement (V, A, bbox, centroid) | ✅ | ✅ OCCT-measured | n/a | ✅ | ✅ tolerance tests reject hardcoding | ⚠️ | **LIVE** |
| Topology evidence (faces/edges, watertight via edge incidence) | ✅ | ✅ | n/a | ✅ | ✅ | ⚠️ | **LIVE** |
| Multi-solid rejection | n/a | ✅ explicit reject | n/a | ✅ | ✅ | — | **LIVE** |
| Entity selection (`select_entity`, u64 IDs as strings) | ✅ | ✅ validated vs topology | n/a | ✅ | ✅ | ⚠️ | **LIVE** |
| WebGL viewport render/orbit/pick | ✅ `EngineeringViewport` | ✅ mesh DTO | n/a | ✅ | ✅ math/selection unit | ❌ pick E2E not automated | **PARTIAL→LIVE** (needs runtime pick verification) |
| NL→plan→approve→execute→export | ✅ | ✅ deterministic planner + OCCT execute + AP242 export | ✅ real file write | ✅ atomic, no-clobber | ✅ | ⚠️ | **LIVE** |
| Project save/open | ✅ (menu routes) | ✅ schema + sha256 fingerprint + atomic | ✅ `.zylforge.json` | ✅ path validation, size cap | ✅ | ⚠️ | **LIVE (file-level)** |
| File upload (bytes → kernel) | ✅ | ✅ sanitized, capped, staged | ✅ temp | ✅ name sanitize, 16 MiB cap | ✅ | ⚠️ | **LIVE** |
| AI intent (offline template) | ✅ | ✅ deterministic | n/a | ✅ never claims model-derived | ✅ | ⚠️ | **LIVE (as template)** |
| AI intent (local Ollama, HTTP) | ✅ | ✅ under `cloud-http` | n/a | ✅ localhost only | ✅ adapter tests | ❌ no live Ollama run | **IMPLEMENTED — RUNTIME UNVERIFIED** |
| AI intent (OpenAI/Anthropic, HTTPS) | ✅ | ⛔ no TLS in locked reqwest | n/a | ✅ creds native-only | ✅ adapter tests | ❌ | **BLOCKED** (needs TLS transport) |
| AI conversation / tools / attachments / voice | ✅ (disabled/labelled) | ❌ | ❌ | n/a | partial UI tests | ❌ | **SCAFFOLD** (honestly disabled) |
| Authentication / session / RBAC | ✅ full UI | ❌ `setTimeout`+`localStorage`, no password check | ❌ | ❌ **no trust boundary** | UI tests | ❌ | **MOCK — must destroy (Phase 4)** |
| Workspaces | ✅ | ❌ context/local only | ❌ | ❌ | UI tests | ❌ | **SCAFFOLD** |
| Projects (explorer/wizard/recents) | ✅ | ❌ (file save/open is live, but no project DB) | ⚠️ per-file only | n/a | — | ❌ | **SCAFFOLD + LIVE file I/O** |
| Education (EDU/STU/LEC screens) | ✅ registry-driven, navigable | ❌ | ❌ | ❌ | registry tests | ❌ | **SCAFFOLD** (honest) |
| Institution (INS screens, roles) | ✅ | ❌ | ❌ | ❌ backend-enforced authz absent | — | ❌ | **SCAFFOLD** (honest) |
| Collaboration | ✅ | ❌ | ❌ | ❌ | — | ❌ | **SCAFFOLD** (honest) |
| Integrations / MCP | ✅ | ❌ | ❌ | ❌ | — | ❌ | **SCAFFOLD** (honest) |
| XR | ✅ | ❌ intentionally future | ❌ | n/a | — | ❌ | **FUTURE** (honest, no fake "Enter XR") |
| Help (20 routes) | ✅ all render | content varies | n/a | n/a | — | ❌ | **PARTIAL — content audit pending (Phase 14)** |
| Themes (6) | ⚠️ selector exists | token system | localStorage | n/a | theme tests | ❌ | **PARTIAL — not yet verified against concept mockups (Phase 15)** |
| Website (zylforge.com) | ❌ placeholder | ❌ | — | — | — | — | **NOT BUILT** (Phase 16) |

---

## 5. IPC command surface (VERIFIED — 12 commands)

`get_kernel_status`, `load_step_file`, `load_step_bytes`, `load_sample_model`, `save_project_file`, `open_project_file`, `select_entity`, `nl_to_intent`, `plan_geometry_operation`, `execute_geometry_operation`, `export_geometry_operation`, `ai_capabilities` (`apps/desktop/src-tauri/src/main.rs:732-745`). All return typed `Result<String,String>`; entity IDs cross as strings to avoid IEEE-754 truncation of OCCT `u64`s.

---

## 6. Confirmed MOCK to destroy (Phase 4)

`apps/desktop/src/contexts/AuthenticationContext.tsx:54-73` — `signIn` does `await new Promise(r => setTimeout(r, 500))`, accepts **any** email/password, mints `user-${Date.now()}`, and writes `zylforge-auth` to `localStorage`. There is no password verification, no backend, no session token, no trust boundary. This is exactly the fake-auth pattern the directive mandates removing. It is honestly commented `// Simulate authentication (replace with real auth logic)`.

---

## 7. What is genuinely excellent (verified achievements)

- **Anti-hardcoding tests:** `test_create_box_100x50x20_measures_real_geometry` asserts centroid ≈ 50.0 with a `1e-6` tolerance *because OCCT returns `50.000000000000014`* — a hardcoded literal would be exactly `50.0` and the comment says so. This is real measurement, provably.
- **Crash containment:** `isolated_parser.rs` spawns `zylforge-step-parser` as a child, enforces a timeout, and maps abnormal exit (0xC0000005 class) to a typed `Err` — proven by `test_garbage_input_does_not_crash_parent` and `test_abnormal_child_exit_is_contained`.
- **AI honesty protocol:** `AiRuntime::nl_to_eim` returns typed `AI_*` errors, never canned answers; template output carries `is_template:true, derived_from_model:false, confidence:null`.
- **Honest UI lifecycle:** `DomainScreen.tsx` has a `LifecycleStatus` enum (`live/mock/coming-online/planned/future/not-connected`) and renders every capability's real state.

---

## 8. Not yet verified (explicit — do not treat as passing)

1. **Live 3D pick round-trip** (import → rotate → click face → inspector shows kernel face ID) is not covered by an automated E2E test; unit-tested in pieces only.
2. **Local Ollama provider** against a real running server (adapter is unit-tested; no live inference run this session).
3. **`npm run tauri dev`** full desktop launch was not run this session (the app was audited by source + test, not by booting the WebView).
4. **Help route content quality** — all 20 routes render (source confirmed), but per-topic content was not read end-to-end.
5. **Theme fidelity** vs the 5 supplied concept mockups (Aurora/Light/Graphite/Blueprint/metallic) — not yet compared.
6. **`git clone` → install → build → test → run** clean-room reproducibility (Phase 19) — not attempted.
7. **Frontend coverage semantics** — 142 tests exist; whether they cover the *claimed* behaviours vs. only rendering was spot-checked, not exhaustively mapped.
8. Whether any of the 74 existing `docs/` files contain **contradictory** status claims (Phase 14 doc-reconciliation) — not cross-checked.

---

## 9. Methodology

Branch/HEAD/status via `git`. Structure via `search_files`. LOC via `wc -l`. Rust result from a real `cargo test --workspace` run (background proc `02d96d…`, exit 0, full log captured). Frontend result from a real `npx vitest run --pool=threads` run (background proc `8da473…`). Every "LIVE" row cites a source location I read **and** a test I saw pass. Every gap is either a test I saw fail (with root cause traced to source) or listed in §8 as unverified. No source files were modified.
