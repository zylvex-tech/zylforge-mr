# ZYLFORGE ENGINEERING OS — PHASE 0A FORENSIC AUDIT

- **Date:** 2026-08-15
- **Repository:** `C:\Projects\zylforge-mr`
- **Head commit:** `e2e325a` — "PHASE 0A COMPLETE: Native Tauri window working"
- **Mode:** INSPECTION ONLY. No source code was modified during this audit.
- **Method:** Every claim below is tagged `OBSERVED` (read from repo), `EXECUTED` (a command was run and its result recorded), `INFERRED` (reasoned from evidence), or `UNVERIFIED` (could not be confirmed). `EXECUTED` results were captured verbatim from the shell.

---

## 1. EXECUTIVE SUMMARY

ZylForge Phase 0A is a **minimal Tauri 2 desktop shell** whose engineering
components are **self-declared mocks**. The repository is honest about this in
source comments ("PHASE 0A MOCK IMPLEMENTATION") but the **git commit message
and demo artifacts present the shell as a milestone-complete engineering
product** ("AI intent parser converts NL to structured EIM", "physics-first
architecture").

The truth table is short:

- **REAL and verified:** a native Tauri window launches; 3 IPC commands are
  registered and reach real Rust handlers; the kernel crate compiles; 10 mock
  unit tests pass; both debug and release binaries launch and stay alive.
- **MOCKED:** every engineering computation. "Volume" = file byte size × 0.75.
  "AI intent parsing" = a hard-coded JSON template. "Kernel status" = a literal
  string.
- **MISSING:** STEP parsing, geometry kernel, OCCT/CadQuery/OCP, physics,
  validation, deterministic EIM, tests that test anything real.

**Bottom line:** this is a working Tauri scaffolding demo with a mock kernel,
not an engineering product. Nothing in the current UI produces an
engineering-grade result, and nothing is wired to a deterministic validation
gate. The "AI proposes; kernel verifies" architecture described in
`zylforge_research.md` is not yet present in code.

---

## 2. REPOSITORY ARCHITECTURE

```
C:\Projects\zylforge-mr
├── Cargo.toml                  workspace (crates/kernel, apps/desktop/src-tauri)
├── Cargo.lock                  457 crates — NO engineering deps
├── zylforge_research.md        aspirational architecture doc (53 KB)
├── apps/
│   ├── desktop/                THE application (Tauri 2 + Vite + vanilla HTML)
│   │   ├── index.html          ENTIRE UI: inline CSS + inline module script
│   │   ├── src/main.ts         DEAD CODE — not imported by index.html (2 lines)
│   │   ├── src/components/     EMPTY
│   │   ├── src/lib/            EMPTY
│   │   ├── src-tauri/
│   │   │   ├── src/main.rs     Tauri entry: 3 commands, AppState
│   │   │   ├── tauri.conf.json CSP = null, window 1400×900
│   │   │   └── capabilities/default.json  core:default only
│   └── web/                    EMPTY (0 files)
├── crates/
│   └── kernel/
│       └── src/
│           ├── lib.rs          init() → env_logger + log line
│           ├── error.rs        KernelError enum
│           ├── geometry/mod.rs MOCK geometry (file-size → volume)
│           ├── ai/mod.rs       MOCK AI (hard-coded JSON)
│           ├── eim/mod.rs      EIM structs + naive validate()
│           └── sync/mod.rs     REAL Automerge CRDT (unused by app)
├── assets/models/sample.step   pseudo-STEP, header only, no geometry
├── docs/                       screenshots (unreadable in this session)
├── media-assets/               aspirational React Artifact UI mockups
├── usb-demo/                   demo bundle (exe + sample.step + screenshot)
└── testsprite_tests/           TestSprite tmp config/log
```

**Executable application:** exactly one — the Tauri desktop app
`apps/desktop`. `apps/web` is an empty scaffold. There is no CI, no database,
no server, no other binary.

### Architecture map

| Component | Location | Lang | Responsibility | Executable | Tests | Confidence |
|---|---|---|---|---|---|---|
| Desktop shell | `apps/desktop/src-tauri` | Rust/Tauri | window + IPC | YES | 0 | HIGH (launched) |
| UI | `apps/desktop/index.html` | HTML/JS | 3 panels, 3 controls | YES | 0 | HIGH |
| Kernel crate | `crates/kernel` | Rust | mock geometry/AI, EIM, CRDT | LIB | 10 (all mock) | HIGH |
| Geometry | `crates/kernel/src/geometry` | Rust | MOCK | via IPC | 3 | HIGH |
| AI/EIM | `crates/kernel/src/ai` | Rust | MOCK | via IPC | 2 | HIGH |
| Sync | `crates/kernel/src/sync` | Rust | REAL but unreachable | none | 3 | HIGH |
| STEP asset | `assets/models/sample.step` | STEP | not real STEP | n/a | n/a | HIGH |

---

## 3. FEATURE REALITY MATRIX

### 3.1 Tauri IPC commands

| Command | Registered | Frontend caller | Rust impl | Real work | Test | Verdict |
|---|---|---|---|---|---|---|
| `get_kernel_status` | YES (`main.rs:57`) | `index.html` `init()` | YES (`main.rs:14`) | NO — hard-coded string | 0 | **MOCKED** |
| `load_step_file` | YES (`main.rs:58`) | `loadStep()` | YES (`main.rs:19`) | NO — file-size×0.75 | 0 | **MOCKED** |
| `nl_to_intent` | YES (`main.rs:59`) | `parseIntent()` | YES (`main.rs:32`) | NO — hard-coded JSON | 0 | **MOCKED** |

**Trace for `load_step_file` (executed path):**

```
UI button (index.html:27)
 → window.loadStep() (inline script)
 → invoke('load_step_file', { path })
 → Tauri command load_step_file (main.rs:19)
 → GeometryEngine::load_step (geometry/mod.rs:18)
   → path.exists() check
   → fs::metadata(path)              ← reads only FILE SIZE, never content
   → volume = file_size * 0.75       ← synthetic "volume"
   → ShapeHandle { is_valid: true }  ← hard-coded valid
 → calculate_volume → returns stored number
 → formatted string → UI #output
```

No STEP bytes are ever parsed. No geometry is extracted. `is_valid` is set to
`true` unconditionally. The volume is a linear function of file size.

**Trace for `nl_to_intent`:**

```
UI button (index.html:32)
 → window.parseIntent()
 → invoke('nl_to_intent', { prompt })
 → AiRuntime::nl_to_eim (ai/mod.rs:29)
 → json!({...}) — a static template with the prompt string interpolated
   into "name" and a single "description" field
 → serde_json::to_string_pretty → UI #output
```

The "AI" never inspects the prompt's meaning. There is no model, no parsing,
no schema, no constraints validation. `model_loaded` is `false` at runtime
(`AiRuntime::new()` leaves it false; only the unit test sets it true).

**Trace for `get_kernel_status`:**

```
init() (inline script)
 → invoke('get_kernel_status')
 → returns literal "ZylForge Kernel v0.1.0 | Physics-First Architecture"
```

The status string is fabricated — it does not reflect real kernel state, and
"Physics-First" is not implemented anywhere.

---

## 4. GEOMETRY ENGINE AUDIT

| Question | Evidence | Verdict |
|---|---|---|
| STEP file loading | `load_step` checks `path.exists()` only | PARTIAL (existence check) |
| STEP parsing | no parser, no reader, no `#`-entity handling | **MISSING** |
| Topology extraction | none | **MISSING** |
| Solid detection | none | **MISSING** |
| Manifold checks | none | **MISSING** |
| Volume computation | `file_size * 0.75` (clamped to min 100) | **MOCKED** |
| Units | bare `f64`, label "mm³" in UI only | **MISSING** |
| Error handling | missing-file → error; everything else assumed valid | PARTIAL |
| Invalid STEP behavior | not distinguishable from valid — no parsing | **MISSING** |
| Malformed file behavior | `is_valid=true` for any existing file | **MISSING** |
| OCCT/CadQuery/OCP | not in `Cargo.toml` or `Cargo.lock` (457 crates searched) | **MISSING** |

**`assets/models/sample.step` is not a real STEP model.** `OBSERVED`: it contains
only `HEADER` + an `APPLICATION_PROTOCOL_DEFINITION` and `APPLICATION_CONTEXT`
— **zero** geometry entities (no `CARTESIAN_POINT`, `ADVANCED_FACE`,
`MANIFOLD_SOLID_BREP`, etc.). It is a valid STEP *envelope* with no body. For
this file (401 bytes), the mock formula yields `401 × 0.75 = 300.75 mm³`.

`OBSERVED` source comment (`geometry/mod.rs:1-3`):
> "Geometry engine - PHASE 0A MOCK IMPLEMENTATION. Returns realistic values
> without OCCT dependency."

The volume result is **NOT engineering-grade**, is **not deterministic w.r.t.
geometry** (only w.r.t. byte length), and **cannot be reproduced by any CAD
tool**. It is a fabricated number presented with a `mm³` unit.

---

## 5. EIM / INTENT PARSER AUDIT

| Question | Evidence | Verdict |
|---|---|---|
| Schema | `EngineeringIntent`/`Requirement`/`Constraint` structs exist | PARTIAL |
| JSON-LD | none | **MISSING** |
| Types | `Priority`, `ConstraintType` enums | PARTIAL |
| Constraints | struct fields only; `validated: false` always | PARTIAL |
| Units | `Option<String>` free text | PARTIAL |
| Dimensions/tolerances | not in schema | **MISSING** |
| Manufacturing requirements | only a hard-coded string | **MISSING** |
| Serialization | serde derive; `nl_to_eim` returns JSON **string**, never deserialized back into `EngineeringIntent` | PARTIAL |
| Validation | `EIM::validate()` = "no requirements?" + "unvalidated constraints?" — **does not exist as a gate anywhere** | PARTIAL |

**Critical gap:** `nl_to_intent` produces `String` JSON via `json!`, and the
frontend does `JSON.parse` on it. The parsed object is **never** cast to the
`EngineeringIntent` type. The `eim` module is effectively **orphaned** — its
structs are defined and unit-tested but never used by the Tauri path.

The output is classified:

**MOCKED.** It is a static template, not a semantic model. The metadata itself
declares `"generator": "zylforge-mock-ai-v0.1"`, `"phase": "0a_mock"`,
`"confidence": 0.85` (hard-coded).

---

## 6. KERNEL / PHYSICS-FIRST VALIDATION AUDIT

| Item | Evidence | Verdict |
|---|---|---|
| Deterministic rules | none in code | **MISSING** |
| Constraint checking | `EIM::validate()` heuristic only, not invoked | **MISSING** |
| Unit checking | none | **MISSING** |
| Geometry validation | `is_valid=true` hard-coded | **MISSING** |
| Manufacturability rules | none | **MISSING** |
| Solver integration | none | **MISSING** |
| Simulation integration | none | **MISSING** |
| Validation gate before accepting AI output | none | **MISSING** |

The "AI proposes; kernel verifies" loop does **not** exist. AI output flows
straight to the UI with `validated: false` on every constraint, and nothing
checks it.

`crates/kernel/src/sync` is the **only real, non-mock implementation** in the
repo (Automerge CRDT round-trip works, 3 tests pass). However, it is **not
reachable from the app** — no Tauri command touches `SyncEngine`. `INFERRED`:
this is latent capability, not product behavior.

`EXECUTED`: runtime stderr from the real debug binary:
```
[INFO zylforge_kernel] ZylForge Kernel initialized
[INFO zylforge_kernel::geometry] [MOCK] Geometry engine initialized (Phase 0a)
```
The kernel "initialization" is `env_logger` + a log line. There is no
engineering subsystem being initialized.

---

## 7. TAURI IPC AUDIT

| Command | Registered | Frontend caller | Rust impl | Real work | Test | Classification |
|---|---|---|---|---|---|---|
| `get_kernel_status` | `main.rs:57` | `index.html` `init()` | `main.rs:14` | NO (literal) | 0 | MOCKED |
| `load_step_file` | `main.rs:58` | `loadStep()` | `main.rs:19` | NO (file-size) | 0 | MOCKED |
| `nl_to_intent` | `main.rs:59` | `parseIntent()` | `main.rs:32` | NO (template) | 0 | MOCKED |

`EXECUTED`: both `target\debug\zylforge-desktop.exe` and
`target\release\zylforge-desktop.exe` launch and stay alive ≥6 s (window
opens, no crash). The `tauri-dev.log` shows a prior successful `tauri dev`
run reaching the mock geometry engine.

**Registration is real; the work behind it is fake.** The IPC plumbing is the
only genuinely "Phase 0A COMPLETE" part.

---

## 8. FRONTEND AUDIT

The entire UI is a single static `index.html` (~3.5 KB) with inline CSS and one
inline `<script type="module">`. There is **no framework, no components, no
router, no state management**. `src/main.ts` (2 lines) is **not imported**
anywhere — dead code. `src/components/` and `src/lib/` are empty.

| Control | UI | Event wired | Real fn | Impl | Backend | Real data | Error path | Success path | Class |
|---|---|---|---|---|---|---|---|---|---|
| Kernel status span | YES | `init()` | YES | YES | YES | NO (literal) | YES | YES | **MOCKED** |
| STEP path input | YES | — | — | — | — | default `assets/models/sample.step` | — | — | PARTIAL |
| Load STEP button | YES | `onclick` | invoke | YES | YES | NO (file size) | YES | YES | **MOCKED** |
| NL prompt input | YES | — | — | — | — | placeholder only | — | — | PARTIAL |
| Parse Intent button | YES | `onclick` | invoke | YES | YES | NO (template) | YES | YES | **MOCKED** |
| Output console | YES | — | — | — | — | textContent | YES | YES | REAL (shell) |

Findings:

- **Error paths are real** — both handlers wrap `invoke` in try/catch and render
  failure text. This is genuine defensive code.
- **No loading states** — no spinner, no "calculating…" state; status is
  binary "ready / failed".
- **No accessibility attributes** (`aria-*`), no keyboard focus styles, minimal
  semantics. Buttons rely on global `onclick` handlers.
- **No responsive behavior**; fixed-width input, designed for desktop only.
- **Misleading presentation risk:** the UI shows "Geometry Engine",
  "AI Intent Parser", a green-styled status, and `mm³` — visual vocabulary that
  implies real capability while the values are fabricated. The volume result is
  displayed as if it were a computed engineering value.
- **Encoding verified clean:** emoji in `index.html`/`dist` are valid UTF-8
  (`2699 FE0F` = ⚙). Earlier `??` glyphs were a PowerShell console artifact,
  not file corruption. `UNVERIFIED`-resolved as OBSERVED-clean.

---

## 9. TEST AUDIT

`EXECUTED` results:

| Gate | Command | Result |
|---|---|---|
| Formatting | `cargo fmt --check` | **FAIL** — diffs in 7 files (main.rs, ai, eim, error, geometry, lib, sync) |
| Compile | `cargo check --workspace` | PASS |
| Unit tests | `cargo test --workspace` | PASS — 10 kernel, 0 desktop |
| Lint | `cargo clippy --workspace --all-targets --all-features` | PASS with 3 warnings (2× `new_without_default`, 1× `bool_comparison`) |
| Frontend build | `npm run build` (tsc && vite build) | PASS — 2.07 KB html + 1.66 KB js |
| Frontend test/lint/typecheck | `package.json` scripts | **none configured** |

**What the 10 passing tests actually verify** (all unit tests inside the
kernel crate):

| Test | Verifies | Does NOT verify | Class | Risk |
|---|---|---|---|---|
| `test_kernel_init` | env_logger init ok | any engineering behavior | plumbing | LOW |
| `test_mock_geometry_engine` | `new()` ok | — | mock | LOW |
| `test_load_mock_step` | a **dummy text file** yields volume>0 | STEP parsing, real volume | **mock** | HIGH |
| `test_missing_file_error` | missing path → Err | — | mock | LOW |
| `test_eim_creation` | struct push works | validation correctness | partial | LOW |
| `test_mock_ai_runtime` | `load_model` sets flag | model inference | **mock** | HIGH |
| `test_nl_to_eim_mock` | JSON has arrays + phase field | NL understanding, EIM semantics | **mock** | HIGH |
| `test_sync_engine_roundtrip` | CRDT round-trip (REAL) | — | REAL | LOW |
| `test_sync_patch_generation` | patch non-empty (REAL) | — | REAL | LOW |
| `test_sync_apply_invalid_patch` | invalid patch → Err (REAL) | — | REAL | LOW |

**Verdict:** every test that touches the product's *claimed* features tests
the mock. The suite can be green while the product is fake. The desktop app has
**zero tests** — no integration or E2E coverage of the IPC seam.

TestSprite MCP: `TESTSPRITE_API_KEY` is present and the log shows a prior
bootstrap (`http://localhost:1420`, "commit received", account check). No
TestSprite MCP tools were exposed in this audit session, so no TestSprite test
could be executed. Recorded as unavailable rather than fabricated.

---

## 10. BUILD / RUNTIME AUDIT

| Item | Result |
|---|---|
| `cargo check --workspace` | PASS |
| `cargo test --workspace` | PASS (10) |
| `cargo clippy` | PASS (3 warnings) |
| `cargo fmt --check` | FAIL |
| `npm run build` | PASS |
| `npm test` / `npm run lint` | not defined |
| Debug binary launch | launches, stays alive |
| Release binary launch | launches, stays alive |
| `usb-demo\zylforge-desktop.exe` | present, 10.3 MB, dated 2026-08-14 16:18 (slightly older than current release build 16:51) |

Dependency hygiene: `Cargo.lock` contains 457 crates; none of
opencascade/occt/cadquery/ocp/llama/ggml/openxr are present. The app is fully
offline and self-contained — that part of the commit claim is true.

---

## 11. SECURITY AUDIT

| Item | Evidence | Verdict |
|---|---|---|
| Hardcoded secrets | none found (`rg` for api_key/secret/token/password/credential) | CLEAN |
| Command execution | no `process::Command`, no shell calls (`rg` verified) | CLEAN |
| Unsafe Rust | no `unsafe` in repo source | CLEAN |
| Path traversal / arbitrary file access | `load_step_file` accepts an **arbitrary path** from the UI and calls `fs::metadata` on it → file-existence/size oracle; can probe local files | **PARTIAL (WEAK)** |
| CSP | `tauri.conf.json` sets `"csp": null` (disabled) | **WEAK** |
| IPC exposure | only `core:default` capability; 3 app commands | LIMITED |
| Panic paths | `main.rs` uses `std::process::exit(1)` on kernel-init failure; `tauri::generate_context!` has `.expect` | LOW |
| Deserialization | `serde_json` on trusted internal payloads only | LOW |
| Race conditions | `Mutex<GeometryEngine>`/`Mutex<AiRuntime>` used; commands are short | LOW |

No secret values were present to redact. The arbitrary-path read in
`load_step_file` is the most notable weakness, though impact is limited by the
single local window and the fact it only reads file metadata, not content.

---

## 12. DOCUMENTATION-VS-REALITY AUDIT

| Claimed | Evidence in Code | Actually Works | Class |
|---|---|---|---|
| "Rust kernel initializes and responds to invoke() calls" (commit) | `lib.rs init()` + 3 commands | YES — real IPC | REAL |
| "AI intent parser converts NL to structured EIM with constraints" (commit) | `nl_to_eim` static template; EIM never deserialized | NO | **MOCKED** |
| "Geometry engine returns deterministic mock volume" (commit) | `file_size*0.75` — commit *says* mock | YES — but it is mock | MOCKED (honest label) |
| "Fully offline, no cloud dependencies" (commit) | no network deps | YES | REAL |
| "Physics-first architecture" (commit + status string) | no physics anywhere | NO | **MISLEADING** |
| EIM as source-of-truth JSON-LD (research §3, §9) | plain serde struct, no JSON-LD, orphaned | NO | **MISSING** |
| OCCT/CadQuery/OCP geometry (research §10, §15) | absent from lockfile | NO | **MISSING** |
| Validation Engine safety gate (research §9) | `EIM::validate()` heuristic, never invoked | NO | **MISSING** |
| Parametric History Graph | absent | NO | **MISSING** |
| Multi-Agent AI, Physics-First LLM Gateway | absent | NO | **MISSING** |
| ZylForge Studio | only `media-assets/*.html` aspirational mockups | NO | **MISSING** |
| Knowledge / Manufacturing Capability Graphs | absent | NO | **MISSING** |
| Hybrid compute | absent | NO | **MISSING** |

The research document is a **product vision**, not a description of the current
repository. The commit message and the green "Kernel ready" UI create the
strongest gap between claim and reality.

---

## 13. MOCK / STUB / PLACEHOLDER INVENTORY

| # | Feature | Evidence | Class | Severity |
|---|---|---|---|---|
| 1 | `get_kernel_status` | literal string `main.rs:14-16` | MOCKED | HIGH (misleading) |
| 2 | Geometry `load_step` | `geometry/mod.rs:18-38` self-labeled MOCK; volume = size×0.75 | MOCKED | CRITICAL |
| 3 | `calculate_volume` | returns stored constant `geometry/mod.rs:40-45` | MOCKED | CRITICAL |
| 4 | `ShapeHandle.is_valid` | hard-coded `true` | MOCKED | CRITICAL |
| 5 | AI `nl_to_eim` | static `json!` template `ai/mod.rs:29-73` | MOCKED | CRITICAL |
| 6 | AI `load_model` | sets flag, loads nothing | STUB | HIGH |
| 7 | AI `register_mcp_tools` | log line only | STUB | MEDIUM |
| 8 | `confidence: 0.85` | hard-coded | MOCKED | MEDIUM |
| 9 | EIM constraints `validated` | always `false`, never set true | STUB | HIGH |
| 10 | `EIM::validate()` | heuristic, never called | STUB | HIGH |
| 11 | `apps/web` | empty scaffold | PLACEHOLDER | LOW |
| 12 | `src/main.ts`, `components/`, `lib/` | dead code / empty | PLACEHOLDER | LOW |
| 13 | `assets/models/sample.step` | envelope only, no geometry | PLACEHOLDER | MEDIUM |
| 14 | `media-assets/*.html` | aspirational design mockups | PLACEHOLDER | INFO |
| 15 | `get_kernel_status` "Physics-First" string | no physics | MISLEADING | HIGH |
| 16 | Sync engine | REAL, but unreachable from app | PARTIAL | MEDIUM |

---

## 14. VERIFICATION CLASSIFICATION

Per requirement: A = browser, B = Tauri runtime, C = Rust/kernel, D = unverifiable.

| Feature | Class |
|---|---|
| UI shell renders (panels, inputs) | **A** (browser; but IPC fails without Tauri) |
| `get_kernel_status` | **B/C** — Tauri only; mocked |
| `load_step_file` | **B/C** — Tauri only; mocked |
| `nl_to_intent` | **B/C** — Tauri only; mocked |
| Real STEP parse / volume | **D** — not implemented |
| Real AI / EIM | **D** — not implemented |
| Real validation | **D** — not implemented |
| Sync CRDT | **C** — real, verified by unit test only |

---

## 15. PRODUCT MATURITY SCORE

| Dimension | Score | Justification |
|---|---|---|
| Architecture | **4/10** | Clean layering intent (workspace, kernel/desktop split, IPC seam) but no depth behind it |
| Implementation | **2/10** | Real Tauri shell; every engineering claim is a mock |
| Engineering correctness | **0/10** | No real computation exists to be correct |
| UI | **3/10** | Functional, error paths exist; no design system, no loading/empty states, misleading capability language |
| Testing | **3/10** | 10 tests pass but 6 test mocks; 0 desktop/IPC tests; fmt fails |
| Integration | **4/10** | IPC plumbing genuinely works; nothing integrates with a real kernel |
| Security | **6/10** | No secrets, no exec injection; weak CSP, arbitrary path probe |
| Documentation accuracy | **2/10** | Research is vision; commit + UI overstate reality |
| Production readiness | **1/10** | Not close; it is a demo shell |

**OVERALL PRODUCT MATURITY SCORE: 2.8 / 10**

Every point is earned by real, verified scaffolding — not by the ambition of
the architecture.

---

## 16. CRITICAL BLOCKERS

### P0 — BLOCKERS (nothing engineering-grade can proceed without these)

1. **Real geometry kernel** — replace `file_size*0.75` with an actual
   OCCT/CadQuery/OCP (or equivalent) STEP parser + BREP + volume solver.
2. **Deterministic validation gate** — a component that rejects fabricated
   results; enforce it between AI output and UI.
3. **Real STEP fixtures** — genuine solid-body `.step` files with known
   reference volumes for testing.
4. **EIM as typed, validated model** — deserialize `nl_to_intent` output into
   `EngineeringIntent`; add units/tolerances/materials; JSON-LD later.
5. **Stop presenting mocks as results** — the UI and status strings must not
   show fabricated volumes as engineering truth.

### P1 — REQUIRED

6. `cargo fmt` cleanliness (currently fails `--check`).
7. IPC integration tests for the 3 commands (run app headless / mock window).
8. Desktop app test harness (currently 0 tests).
9. Remove/mock-declare `get_kernel_status` so it reports real state.
10. Wire or remove the orphaned `sync` module.

### P2 — IMPORTANT

11. CSP policy (currently `null`).
12. Path validation/allow-list for `load_step_file`.
13. Loading/error/empty UI states + accessibility pass.
14. ZylForge design system (from the media-assets direction) before real UI work.
15. Validation ladder (syntax → geometric validity → engineering → simulation →
    manufacturing) as code.

### P3 — FUTURE (do not build now)

16. Physics-First LLM gateway with a real model.
17. Parametric History Graph.
18. Knowledge / Manufacturing Capability Graphs.
19. Hybrid compute, marketplace, trust system.
20. MR / Z-Pencil / spatial interfaces.

---

## 17. RECOMMENDED IMPLEMENTATION ORDER

Ordered by dependency and risk, **not** visual attractiveness:

1. Real STEP parser + BREP kernel (OCCT/CadQuery/OCP) with reference fixtures.
2. Volume/geometry unit tests against known-good solids.
3. Typed, validated EIM (parse → validate → serialize).
4. Deterministic validation gate wired between kernel output and UI.
5. Honest status/result reporting (no fabricated values).
6. IPC integration tests (Tauri).
7. fmt/clippy cleanliness + CI.
8. Desktop UI states + design system.
9. CSP + path hardening.
10. Then, and only then, feature work (sync, graph, agents, gateway).

---

## 18. TRUTH TABLE (FINAL)

| Category | Items |
|---|---|
| **REAL AND VERIFIED** | Tauri window launches; 3 IPC commands registered & reach Rust; kernel crate compiles; 10 unit tests pass (incl. real CRDT); offline/no-extra-deps; debug+release binaries run |
| **REAL BUT PARTIAL** | Error handling in UI; `EIM` structs exist but orphaned; `sample.step` is a valid STEP envelope (but empty body); sync CRDT real but unreachable |
| **PRESENT BUT UNVERIFIED** | screenshots in `docs/` and `usb-demo/` (unreadable in this session); TestSprite execution (tools unavailable this session) |
| **MOCKED** | kernel status string; geometry volume; shape validity; AI intent output; confidence 0.85 |
| **STUBBED** | AI `load_model`; `register_mcp_tools`; EIM `validate` (never called); constraint `validated` never set |
| **PLACEHOLDER** | `apps/web`; `src/main.ts`; empty components/lib; sample.step; media-assets UI mockups |
| **BROKEN** | none observed at runtime (app launches cleanly) |
| **MISLEADING** | "Physics-First" status string; commit "AI intent parser … EIM"; green "Kernel ready" implying engineering readiness; UI `mm³` values presented as computed |
| **MISSING** | STEP parsing; geometry kernel; OCCT/CadQuery/OCP; physics; validation engine; JSON-LD EIM; parametric history graph; multi-agent; gateway; graphs; hybrid compute; CI; frontend tests; desktop tests |

---

## 19. EVIDENCE APPENDIX

`EXECUTED` commands and outputs (verbatim):

1. `cargo fmt --check` → exit 1, formatting diffs across 7 files.
2. `cargo check --workspace` → "Finished `dev` profile" exit 0.
3. `cargo test --workspace` → "10 passed; 0 failed"; 0 desktop tests.
4. `cargo clippy --workspace --all-targets --all-features` → exit 0, 3 warnings.
5. `npm run build` → vite success; `dist/index.html` 2.07 kB, JS 1.66 kB.
6. Debug binary launch → alive ≥6 s; stderr: kernel init + `[MOCK] Geometry
   engine initialized`.
7. Release binary launch → alive ≥6 s.
8. `rg` over Cargo.lock for opencascade/occt/cadquery/ocp/llama/ggml/openxr →
   no matches (457 crates).
9. `rg` for api_key/secret/token/password/credential/`unsafe`/`process::Command`
   in repo source → no matches.
10. `assets/models/sample.step` = 401 bytes, header-only (no geometry entities).
11. `index.html` emoji bytes = valid UTF-8 `2699 FE0F` (⚙); no corruption.

`OBSERVED` (source read): all files cited above with line numbers.

`INFERRED`: EIM orphaned from Tauri path; sync unreachable; media-assets are
aspirational; `main.ts` is dead code.

`UNVERIFIED`: doc/usb-demo screenshots (image input unavailable in this model
session); TestSprite live test execution.

---

*This audit modified no source code, created no stubs/mocks, and executed only
existing verification commands. Per instructions: nothing was built.*
