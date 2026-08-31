# ZylForge — DeepSeek Harness Independent Forensic Audit

**Audit date:** 2026-08-24
**Auditor:** Independent Principal Architect / Forensic Software Engineer / Safety-Critical & AI-Agent Systems Engineer (DeepSeek Harness)
**Repository:** `C:\Projects\zylforge-mr`
**Branch:** `codex/zylforge-engineering-core`
**HEAD:** `3bee30b7a0188fc8702b279fce00709005010ef1` (`chore: snapshot before Phase 0 reconciliation pass`)
**Working tree:** intentionally DIRTY (substantial post-HEAD development preserved)
**Mode:** read-only forensic. No source, manifest, config, or tracked file was modified. All build/test diagnostics either ran against an isolated junction-copy of the workspace or wrote only to ignored `target/`/`dist/` output.

> This audit is deliberately independent of every prior agent audit in `.audit/`, `docs/audit/`, and `.planning/`. Prior claims were treated as hypotheses and re-verified against source, lockfiles, and a live run of the current built bundle. Where previous audits are wrong or stale, this report says so explicitly (Phase 18 mandate).

---

## 1. Executive Verdict

**ZylForge today is a locally runnable Tauri 2.11.5 desktop engineering workbench with one genuine, well-engineered vertical: isolated STEP ingestion → real OCCT 8.0.0 measurements/topology/mesh → deterministic single-primitive (box) planning with HMAC-bound approval → real STEP (AP242) export → local project persistence with SHA-256 source fingerprinting and crash-safe writes.** It is **not** an Engineering Operating System. It has no FEA/physics/standards engine, no CAM/machine-output path, no connector bus, no MCP/tool runtime, no conversational AI agent, no Socratic gate, no trusted identity, no education backend, no CI, and no installed-runtime verification that survives the current worktree.

**What is genuinely broken right now (this worktree):**
1. **The Rust workspace test target does not compile.** `cargo test --workspace` fails in `apps/desktop/src-tauri/src/main.rs` tests: `export_geometry_operation_inner` is called but not imported (3× E0425). The claimed "28 desktop tests pass" is not reproducible.
2. **`cargo test --locked` fails at resolution.** `Cargo.lock` is inconsistent with the dirty-worktree manifests (tauri 2.11.5/wry 0.55.1 require `webkit2gtk =2.0.2`; resolution wants `2.0.1`; online `--locked` demands a lock update). Reproducible-build gate FAILS.
3. **The frontend suite is not green.** 172 tests pass, but `src/domain/geometryOperation.test.ts` fails at module load: its `VALID_PLAN_JSON` fixture predates the HMAC `approval_token`/hash contract in the production parser. The claimed "189 tests green" is false for this worktree.
4. **Installed-app UX is materially defective** (verified by DOM measurement of the current built bundle): the workspace switcher button is inert (`hasOnClick:false`), six of nine menus are empty, the notifications drawer is permanently mounted, and the shell header overflows the default 1400 px window, pushing the notifications/auth controls off-screen.
5. **Two HIGH native-boundary vulnerabilities** (renderer→native): credential-exfiltration-capable connection-test command and arbitrary-path project writes; plus a recovery-delete path traversal. All require renderer compromise (XSS) to trigger, but the CSP/remote-origin posture makes that the *only* credible attack chain — and it is not closed.

**What is genuinely production-capable:** the OCCT geometry vertical (kernel 103/103 tests green, frontend build green, installed NSIS artifact hash verified), the HMAC approval authority, the isolated parser containment, and the honest AI provider registry. Everything else in the product surface is scaffold, mock, or missing — and the documentation is mostly honest about that.

**Verdict on the mission question — smallest safe path:** close the native execution/authority boundary first (job supervisor + server-issued one-time capabilities + path confinement + endpoint validation), restore the three broken gates, fix the shell/menu defects, then build the deterministic engineering contract. See §24/§27.

---

## 2. Repository Truth

### 2.1 Evidence layers (as mandated)

| Layer | State |
|---|---|
| A. Frozen Git baseline | HEAD `3bee30b`; branch `codex/zylforge-engineering-core`; `backup/ui-broken-current-state` and `backup/pre-recovery-snapshot` at the same/prior commits. Only 4 commits in history (`e2e325a` Phase 0A → `9fdd060` Phase 1 → `78d223e` → `3bee30b`). |
| B. Current dirty worktree | 30 modified tracked files + 20+ untracked files (approval.rs, credential.rs, productRegistry.ts, projectLifecycle.ts, recovery, Settings, education screens, audit docs). The worktree is *ahead* of the last snapshot: HMAC approval, dimension caps, rustls transport, credential service, recovery, Settings, recovery/persistence UI all exist only in the dirty tree. |
| C. Build artifacts | `target/` release build present; NSIS installer `ZylForge Desktop_0.1.0_x64-setup.exe` (18,305,949 bytes) — **SHA-256 verified: `168BBBA57F75A975DCACA111EDE65B0BFFA16053E9474F67CC4A9C4018A352C1`** (matches the stated artifact exactly). Release exe `target/release/zylforge-desktop.exe`, parser `zylforge-step-parser.exe`. `apps/desktop/dist/` fresh from this audit's build. |
| D. Runtime state | No live Ollama service detected. Prior install tree exists at `.runtime-verification/ZylForge-0.1.0/` (exe dated 8/21, *older than* current source). This audit executed the **current built frontend bundle** headless (10 routes, DOM measurement); it did **not** modify anything. |

### 2.2 What actually exists (source of truth)

```
crates/kernel         zylforge-kernel (cdylib+rlib): geometry, plan, approval, eim, ai, sync
crates/step-parser    zylforge-step-parser: isolated OCCT STEP-ingestion child
apps/desktop          React 19 + Vite 5 + react-router 6 (HashRouter) + zustand
apps/desktop/src-tauri Tauri 2.11.5 (stable, resolved) shell + 24 custom commands
apps/web              EMPTY (two empty dirs; README claims a WASM client — FALSE)
apps/mobile, apps/mr  DO NOT EXIST (README claims them — FALSE)
vendor/occt-8.0.0     Vendored OCCT 8.0.0 static libs (758 MB, 7,122 headers, 24 .lib, zero DLLs)
assets/models         4 STEP fixtures ONLY (no GGUF/ONNX — README claims GGUF — FALSE)
scripts/              prepare-sidecar.mjs, fixtures generator
docs/                 200+ pages: mostly honest status/audit corpus + aspirational plans
```

### 2.3 Claims from prior agents that this audit rejects or corrects

1. **REJECTED (stale):** `.audit/2026-08-24/FORENSIC_DIAGNOSTIC_REPORT.md` states there is "no server-issued plan ID, signature, hash, expiry, replay protection" and that `occt_ffi.rs` checks "only finite and positive dimensions." **Both are false in the current worktree**: `crates/kernel/src/approval.rs` implements HMAC-SHA256 tokens with TTL/expiry and claim-binding, and `occt_ffi.rs:27-53` enforces min/max/volume caps in production. The prior audit missed the dirty-worktree development it was supposed to audit.
2. **REJECTED (stale):** "84 kernel tests / 28 desktop tests / 189 frontend tests all pass." Current: kernel lib **103/103** pass; desktop test target **does not compile**; frontend **172 pass / 1 suite fails to load**.
3. **REJECTED (stale):** "The current checked-in HTTP transport has no TLS backend" (`PRODUCTION_STATUS.md:260-262`). The worktree enables `reqwest` + `rustls` via `cloud-http` in the desktop build (`apps/desktop/src-tauri/Cargo.toml:18`), with certificate/hostname verification and redirects disabled.
4. **CONFIRMED:** MCP, connectors, CAM/HIL, FEA, education backends are absent from code (route/UI scaffolds + docs only). `opencode.json` is agent-harness config, not product MCP.
5. **CONFIRMED with nuance:** the approval gate enforces *integrity* but not *authorization* — a compromised renderer can mint its own tokens via `plan_geometry_operation`. There is no one-time-use ledger (replay within TTL) and no persisted approval audit record.

---

## 3. Architecture Reconstruction

### 3.1 System architecture

```
┌─────────────────────────────── Tauri 2.11.5 desktop process ───────────────────────────────┐
│                                                                                            │
│  ┌────────────────────────────── WebView2 (React 19, HashRouter) ───────────────────────┐  │
│  │  App.tsx routes → ApplicationShell (header/menu/nav/actions) + Outlet                  │  │
│  │  StepViewer (workbench, DOM-id contract, ~1430 lines)                                  │  │
│  │  EngineeringCommandCenter / DomainScreens (scaffolds) / education registry             │  │
│  │  contexts: Auth(throws) Workspace(MOCK) Capability Experience Role Guest Institutional  │  │
│  │  domain/: geometryOperation, projectDocument, projectOpen, nativeRecovery, …           │  │
│  │  UI → invoke("cmd", …) ────────────────────────────────┐                               │  │
│  └─────────────────────────────────────────────────────────┼───────────────────────────────┘  │
│                                                            │ IPC (JSON, untrusted renderer)   │
│  ┌─────────────────────────────────────────────────────────▼──────────────────────────────┐  │
│  │ Rust: 24 #[tauri::command]s (main.rs)  ·  AppState{Mutex<GeometryEngine>,              │  │
│  │        Mutex<AiRuntime>, Mutex<Option<ShapeHandle>>, ApprovalAuthority}                 │  │
│  │        credential.rs (Windows Credential Manager, secrets native-only)                  │  │
│  └───────────────┬──────────────────────────────────┬──────────────────────────────────────┘  │
│                  │ spawn (timeout/caps/containment) │ in-process (approved primitives)        │
│  ┌───────────────▼──────────────┐     ┌─────────────▼───────────────┐                         │
│  │ zylforge-step-parser.exe     │     │ zylforge-kernel (cdylib)     │                         │
│  │ (isolated child, protocol v1)│     │ geometry/occt_ffi (cadrum    │                         │
│  │  OCCT read_step + measure +  │     │  0.8.16 → OCCT 8.0.0 static) │                         │
│  │  mesh → one JSON line)       │     │ plan/mod.rs (deterministic)  │                         │
│  └──────────────────────────────┘     │ approval.rs (HMAC tokens)    │                         │
│                                       │ ai/ (template+cloud+ollama)  │                         │
│                                       └──────────────────────────────┘                         │
└────────────────────────────────────────────────────────────────────────────────────────────────┘
        │ fs: app_data_dir (recovery, recent-projects) · user-chosen .step/.zylforge.json
        │ network (only when configured): localhost:11434 (Ollama) · env-configured cloud base URLs
```

### 3.2 Trust boundaries

| # | Boundary | Caller → Callee | Data crossing | Trusted? | Validated? | Sandboxed? |
|---|---|---|---|---|---|---|
| B1 | Renderer → IPC | WebView2 → Tauri commands | strings/JSON: paths, bytes, prompts, `ApprovedOperation`, endpoint | **UNTRUSTED** | Partial (per-command) | No (in-process) |
| B2 | Command → STEP sidecar | kernel → `zylforge-step-parser.exe` | file path; one JSON line back | Child untrusted | Yes (protocol v1, caps, timeout) | **Yes (isolated process)** |
| B3 | Command → OCCT (primitives/export) | kernel (in-process) → cadrum/OCCT | `PlannedOperation` (after HMAC check) | Semi-trusted (token-gated) | Yes (finite/min/max/volume) | **No — in-process** |
| B4 | Command → filesystem | save/open/export/recovery | user paths, JSON docs, STEP bytes | Renderer-supplied paths untrusted | Ext + schema + size (paths not confined) | No (except recovery dir) |
| B5 | AI → network | kernel reqwest → providers | JSON prompts; key in Authorization header | Providers untrusted; keys native-only | TLS on, redirects off; endpoint allow-list **missing** for test command | No |
| B6 | Credentials | credential.rs → WinCred | secrets | Native-only | identity charset; never returned to renderer | OS DPAPI |

### 3.3 Data flow (user intent → artifact)

```
USER → [STEP file | sample | upload] → load_step_* → isolated parser → ShapeHandle (measured)
     → [plan_geometry_operation(prompt)] → kernel planner → OperationPlan(+hashes)
     → user approves → execute_geometry_operation(ApprovedOperation) → HMAC verify → OCCT box → ShapeHandle
     → viewport render (WebGL) → select_entity(kind,id) → kernel topology lookup
     → export_geometry_operation(approved, path) → HMAC verify → STEP AP242 bytes → atomic write
     → save_project_file(path, doc) → fingerprint source → atomic replace (+.bak) → recent-projects
     → write_recovery_snapshot(doc) → validate → atomic write → app_data_dir/recovery
```

### 3.4 IPC surface (all 24 commands, main.rs:1278-1300)

`get_kernel_status`, `load_step_file`, `load_step_bytes`, `load_sample_model`, `save_project_file`, `open_project_file`, `list_recent_projects`, `remove_recent_project`, `clear_recent_projects`, `write_recovery_snapshot`, `list_recovery_snapshots`, `discard_recovery_snapshot`, `clear_recovery_snapshot`, `discard_corrupt_recovery_snapshots`, `select_entity`, `nl_to_intent`, `plan_geometry_operation`, `execute_geometry_operation`, `export_geometry_operation`, `ai_capabilities`, `credential_status`, `credential_set`, `credential_delete`, `test_ai_provider_connection`.

All commands are **synchronous**; no async commands, no `spawn_blocking`, no job queue, no cancellation, no supervisor. `load_and_serialize` holds the geometry mutex while waiting on the parser child; `nl_to_intent` holds the AI mutex during blocking provider calls (10–30 s timeouts).

---

## 4. Runtime Reality

### 4.1 Evidence obtained in this audit

- **Installer artifact verified** (SHA-256 `168BBA…A352C1`, 18.3 MB) — packaging is NOT blocked; the prior `helper_unknown_error` execution blocker is gone in this environment.
- **Current built bundle executed headless** (Playwright + Chrome, 1400×900, `vite preview` of `dist/` rebuilt from current source): 10 routes loaded with **zero console errors and zero page errors** — the app boots and routes cleanly. The UX defects are interaction/layout defects, not crashes.
- **Header overflow (measured):** at the default 1400 px window, the notifications drawer and (by extension) the rightmost header actions are positioned at `left≈1536` — **off the right edge of the viewport**. The shell header (brand + 9 menus + project switcher + 7 nav items + actions) overflows 1400 px; notifications/auth controls are clipped out of view.
- **Notifications drawer always mounted:** `display:block; visibility:visible` on every app-shell route, 320 px wide, no toggle in `Notifications.tsx`, no `display:none` rule in CSS. Dead UI that can intercept pointer events where visible.
- **Workspace switcher button inert:** `.project-switcher-button` reads `hasOnClick:false` with `cursor:pointer` and a `▼` chevron — clicking "Local Demo" does nothing (guest mode gates the real button behind `authentication.isAuthenticated`, which is unreachable because `signIn` always throws).
- **Empty menus (measured):** File=4, **Edit=0, Selection=0, View=0, Run=0, Tools=0, Window=0**, Go=13, Help=6. Six of nine menu dropdowns are empty panels.
- **`/help/tutorials/first-project` renders "not available yet"** (`HelpUnavailablePage`) — honest, but most Help article links are raw `<a href>` anchors that, under HashRouter in the installed WebView2, hard-navigate and get bounced by `DesktopBootRedirect` (fresh-load redirect to the workbench).

### 4.2 Not verified / blocked in this audit

Installed-GUI interaction with the live kernel (STEP import via native path, approval flow, save/open, WebGL picking inside the Tauri window) was not re-driven in a fresh installation; the `.runtime-verification` install predates the current source. Prior agent ledgers record one successful native launch rendering the real sample box (6 faces/12 edges/6000 mm³). Status: **NOT VERIFIED** for the current worktree — a P0 verification item, not evidence of failure.

---

## 5. UI Failure Analysis

Legend: **PASS** (works end-to-end) · **PARTIAL** (real slice, incomplete) · **FAIL** (broken interaction) · **SCAFFOLD** (honest placeholder) · **DISABLED** (intentionally inert) · **NOT VERIFIED** (no runtime evidence).

| SURFACE | ROUTE | COMPONENT | SOURCE STATUS | RUNTIME STATUS | EXPECTED | ACTUAL | ROOT CAUSE | SEVERITY | REMEDIATION |
|---|---|---|---|---|---|---|---|---|---|
| Boot | `/` → `/app/engineering/workbench` | `DesktopBootRedirect` | LIVE | PASS (browser) | Desktop cold-boot lands on live workbench | Confirmed | — | — | — |
| Engineering Workbench | `/app/engineering/workbench` | `StepViewer` (autoLoadSample) | LIVE (real IPC) | PARTIAL (kernel flows NOT VERIFIED in install) | Load/measure/plan/approve/export/save | Full DOM contract intact; all 46 IDs present; invoke sites verified | None found in DOM | — | Installed end-to-end test |
| Engineering (Command Center) | `/app/engineering`, `/cad`, `/geometry`, `/validation`, `/analysis`, `/manufacturing` | `EngineeringCommandCenter` | PARTIAL (reuses live workbench; rest honest "coming-online") | **PARTIAL — empty viewport** | Guided/pro/expert presentation with live geometry | Renders, but center embeds `<StepViewer />` **without `autoLoadSample`** (`EngineeringCommandCenter.tsx:215`) → a "Viewport ready / load a STEP file" empty center on the primary LIVE nav destination and all 5 sub-routes | Nav `go.engineering` is the LIVE headline destination yet shows no geometry | MEDIUM (UX) | Auto-load sample on the Command Center or add an explicit empty-state CTA |
| Workspace | `/app/workspace` | `DomainScreen` scaffold | SCAFFOLD | PASS (renders) | — | "coming-online" cards | — | — | Real workspace domain |
| **Workspace switcher** | (header) | `ProjectSwitcher` → `WorkspaceSwitcher` | **FAIL** | **FAIL (measured: hasOnClick=false)** | Click "Local Demo" opens switcher | **Button does nothing** | Guest branch renders button with no onClick (`ProjectSwitcher.tsx:52-62`); switcher gated on unreachable auth; creation simulated with setTimeout (`WorkspaceSwitcher.tsx:46-47`) | **HIGH (UX)** | Wire the guest button; remove auth gate; real workspace persistence |
| Projects | `/app/projects` | `DomainScreen` scaffold | SCAFFOLD | PASS (renders) | — | "coming-online" | — | — | Project explorer on the real store |
| **Menus** | header | `ApplicationMenu` | **FAIL** | **FAIL (measured: 6/9 empty)** | All menus populated | Edit/Selection/View/Run/Tools/Window show empty dropdowns | `productRegistry.ts:20-44` registers no commands for 6 placements; hover-only open (`styles.css:169`) | **HIGH (UX)** | Populate or remove menus; click/keyboard open |
| **Header layout** | header | `ApplicationShell` | **FAIL** | **FAIL (measured: overflow)** | All controls visible at 1400 px | Notifications/auth clipped off right edge (`left≈1536`) | 9 menus + 7 nav items + actions exceed 1400 px; no wrap/overflow handling | **HIGH (UX)** | Responsive header; consolidate nav |
| **Notifications** | header | `Notifications` | **FAIL** | **FAIL (measured: always visible)** | Collapsible/empty | 320 px drawer permanently mounted; no toggle; can intercept clicks | `Notifications.tsx:11-21` unconditional; no CSS hide rule (`styles.css:436-448`) | MEDIUM | Conditionally render on open; hide rule |
| AI | `/app/ai`, `/ai/assistant`, `/agents`, `/models` | `DomainScreen` scaffold | SCAFFOLD | PASS (renders) | — | honest coming-online/planned | — | — | Real AI surfaces after conversation/tools exist |
| Education | `/app/education` + 61 registry screens | `LearningExperience`/`EducationScreen` | SCAFFOLD | PASS (renders) | Learner journey | All screens "coming-online"; only 3D-model links to live workbench; "Education data: not connected" | `educationScreens.ts` registry; no backend | MEDIUM | One real learner workflow |
| Institution | `/app/institution/*` | `InstitutionScreen` | SCAFFOLD | PASS (renders) | Admin surfaces | 16 registry screens, all coming-online; localStorage-only context | no backend | MEDIUM | — |
| Collaboration | `/app/collaboration/*` | `DomainScreen` | SCAFFOLD | PASS | — | coming-online | — | — | — |
| XR | `/app/xr` | `DomainScreen` | PLANNED | PASS | — | "future" | — | — | — |
| Integrations/MCP | `/app/integrations`, `/integrations/mcp` | `DomainScreen` | SCAFFOLD | PASS | — | MCP "coming-online", plugins "planned" | no runtime | — | — |
| Settings | `/app/settings` | `SettingsScreen` | PARTIAL | PARTIAL (browser render; native credential flows NOT VERIFIED) | Local prefs + provider status | Renders; startup-route option written but never read | `settings.ts` | LOW | Wire startup route |
| Admin | `/app/admin` | `DomainScreen` | SCAFFOLD | PASS | — | coming-online | — | — | — |
| Help | `/help/*` | help pages + `HelpUnavailablePage` | PARTIAL | **FAIL (installed)** | Article links navigate | Raw `<a href>` under HashRouter → hard reload → boot redirect to workbench (installed); browser renders unavailable page | `Tutorials.tsx:12-19` etc. use raw anchors; `DesktopBootRedirect` fresh-load bounce | HIGH (UX) | Use `Link`/`navigate` |
| Sign In | `/auth/signin` | `SignIn` | MOCK (honest) | PASS (renders error) | — | "Hosted identity is not configured" | `AuthenticationContext.tsx:43-46` throws; `RequireAuthentication` never mounted in `App.tsx` | INFO | Identity service first |
| Unknown route | `*` | `NotFoundPage` | PASS | PASS | 404 | rendered | — | — | — |

### 5.1 Top root causes (ranked)

1. **Inert workspace switcher** (guest mode, no onClick) — the single most visible "non-responsive" control. Evidence: `ProjectSwitcher.tsx:52-62`, runtime `hasOnClick:false`.
2. **Six empty menus + hover-only interaction** — menus look broken and are keyboard-inaccessible. Evidence: `productRegistry.ts`, `styles.css:169`.
3. **Header overflow at default window size** — right-side controls (bell, auth) clipped off-screen. Evidence: runtime measurement `left≈1536` at 1400 px.
4. **Permanent notifications drawer** — always-mounted overlay, no toggle. Evidence: `Notifications.tsx:11-21`, computed style `display:block`.
5. **Help anchors hard-navigate** — HashRouter + raw `<a href>` + boot redirect = Help navigation broken in the installed app.
6. **No ErrorBoundary anywhere** — `StepViewer`'s throwing `$()` DOM contract (`StepViewer.tsx:63-129`) means any missing ID blanks the whole app; currently all IDs exist (verified), so this is latent.
7. **Nav/routes mismatch** — Education/Collaboration/XR/Integrations/Institution/Admin are `DISABLED` in nav (`productRegistry.ts:30-36`) while their routes exist; users see dead nav items.
8. **Primary nav lands on an empty viewport** — `go.engineering` (LIVE) routes to the Command Center, whose embedded `<StepViewer />` has no `autoLoadSample` (`EngineeringCommandCenter.tsx:215`), so the headline engineering surface opens with a dead-looking empty center.
9. **More simulated workflows presented as real** — workspace creation (`WorkspaceSwitcher.tsx:46-47`) and guest-data migration (`GuestDataContext.tsx:124-126`, "Simulate migration (replace with real backend logic)" + `setTimeout`) are fakes.

---

## 6. IPC Trust-Boundary Audit

Per-boundary answers to the mandated questions, for the four highest-authority commands plus the approval flow:

| Question | `execute_geometry_operation` | `export_geometry_operation` | `save_project_file` | `test_ai_provider_connection` | `load_step_file` |
|---|---|---|---|---|---|
| WHO CALLS? | renderer | renderer | renderer | renderer (Settings) | renderer |
| WHAT DATA CROSSES? | `ApprovedOperation` JSON | `ApprovedOperation` + path | path + JSON doc (≤10 MiB) | provider/profile/endpoint/model | path |
| WHO IS TRUSTED? | kernel (HMAC authority) | kernel | native validator | native credential store | kernel/child |
| WHO IS NOT TRUSTED? | renderer payload | renderer path | renderer path/doc | **renderer endpoint** | renderer path |
| CAN CALLER AUTHORIZE NATIVE EXECUTION? | **Yes via plan_geometry_operation** (integrity yes, authorization no — V-09) | same | yes (writes) | yes (network) | yes (reads) |
| INPUT VALIDATED? | Yes (token + hashes + dims) | Yes + ext; path not confined | ext/schema/size; **path not confined (V-02)** | **endpoint NOT validated (V-01)** | ext + absolute + file; **not confined (V-04)** |
| DETERMINISTIC? | Yes | Yes | Yes | Probe (network) | Yes |
| CAN IT CRASH HOST? | Yes (in-process OCCT; bounded dims but no supervisor) | Yes (same) | No | No | No (child isolated) |
| CAN IT EXHAUST MEMORY? | Tessellation of box is bounded by dim caps (10⁴ mm) but mesh size not pre-budgeted; f32 mesh of a 10⁴ mm box is small — LOW, but no explicit budget | Yes (STEP bytes) | No (10 MiB cap) | No | Child capped (512 MiB in / 256 MiB out) |
| CAN IT HANG? | Mutex-held sync command; OCCT box is fast — LOW | LOW | No | Up to timeout (10 s) holding AI mutex | Child timeout 5–10 s |
| CAN IT ESCAPE SANDBOX? | N/A (no sandbox) | N/A | N/A | N/A | N/A (no sandbox) |
| CAN IT TOUCH NETWORK? | No | No | No | **Yes — renderer-chosen endpoint with stored keys (V-01)** | No |
| CAN IT WRITE ARBITRARY FILES? | No | `.step/.stp` anywhere (no clobber) | **Any `*.zylforge.json` anywhere, overwrite allowed (V-02)** | No | No |

**Authoritative execution boundary assessment:** a real capability mechanism exists (HMAC tokens binding plan_id + source-intent hash + geometry-params hash + TTL), and `execute`/`export` re-verify kernel-recomputed hashes, so **tamper-proofing is real**. What is missing vs the target conceptual architecture: server-issued plan-ID ledger, one-time execution semantics (replay within TTL possible), persisted approval audit records, policy version in the token, path/endpoint confinement, and a supervised job boundary. The renderer can still self-approve any plannable box operation.

---

## 7. Native Crash / Resource Safety

**Current state:**
- STEP ingestion: **contained** — isolated child process, 512 MiB input cap, 256 MiB stdout cap, 64 KiB stderr cap, 5–10 s timeout (env-overridable, min 1 s), crash → typed error, protocol version check, production discovery ignores `ZYLFORGE_STEP_PARSER` override. Parent never panics on child failure (tested with powershell-as-parser).
- Primitive creation/export: **in-process OCCT** (`OcctShape::make_box`, `to_step_bytes`). Bounds: finite, 0.01–10 000 mm, volume ≤ 10¹² mm³. No panic catch, no `catch_unwind`, no Windows Job Object, no memory/CPU quota, no cancellation, no watchdog, no restart/quarantine, no crash telemetry.
- All geometry/export/AI commands are synchronous and mutex-held; a pathological OCCT call or provider hang blocks the command thread (Tauri thread pool, not the UI thread — UI stays responsive, but commands serialize).
- Malformed STEP classes: the repo's own fixtures (mixed orientation, stripped pcurves) are rejected cleanly; the 0xC0000005 class was not reproduced in probing.

**Design target (do not implement yet):** a native **Job Supervisor** owning: job ID, canonical operation hash, resource budget (time/memory/output), cancellation token, process isolation for ALL OCCT work (including primitives/export), heartbeat, crash detection, cleanup, quarantine, recovery, and an audit record. Only the supervisor may touch OCCT; the renderer and AI may only submit validated intent.

---

## 8. Deterministic Engineering Audit

Searched the entire product tree for FEA/stress/strain/von Mises/yield/FoS/buckling/fatigue/thermal/materials/loads/boundary conditions/mesh/solver/ISO/BS/ASME/IEC/standards/tolerances/constraints.

| Apparent feature | Classification | Evidence |
|---|---|---|
| `EngineeringIntent` / EIM | **REAL DATA MODEL, ZERO COMPUTATION** | `eim/mod.rs` — requirements/constraints structs; `validate()` only checks "no requirements" and "unvalidated constraint" strings |
| `sync/mod.rs` Automerge CRDT | **REAL, BOUNDED** | scalar metadata fields, in-memory, no peers/network |
| `EngineeringIntent` → box planner | **REAL** | `plan/mod.rs`: tokenizer (mm/cm/m/in), canonical bytes + SHA-256, HMAC approval, one op (`CreateBox`), rejects everything else with typed errors |
| FEA / stress / strain / solver | **MISSING** | zero hits in code; "yield_strength ≥ 200MPa" is a string inside the *template* JSON (`ai/providers/template.rs`) |
| Materials / loads / BCs / units engine | **MISSING** | units exist only in the dimension parser |
| ISO/BS/ASME/IEC standards | **MISSING** | STEP AP242 export only; no standard-compliance engine |
| Engineering hierarchy UI | **UI ONLY** | `engineeringHierarchy.ts` is a presentation registry; `statusForLevel` always "coming-online" |
| Measurement (volume/area/bbox/topology) | **REAL, KERNEL-AUTHORITATIVE** | OCCT-measured, topology-evidence recomputed in parent |

**Design target — the canonical deterministic Engineering Model:** `EngineeringIntent` → `EngineeringRevision` (immutable, versioned) → `GeometryReference` (hash-bound) → `Material`/`MaterialRevision`/`MaterialPropertySet` (sourced + versioned) → `LoadCase`/`BoundaryCondition`/`Constraint` → `UnitSystem` → `SolverDefinition`/`SolverVersion` → `StandardsProfile` → `ValidationRule`/`ValidationResult`/`EvidenceRecord`/`ProvenanceRecord`. Every result must be a pure function of immutable inputs + explicit software/version metadata, recorded as evidence, never asserted by AI.

---

## 9. Manufacturing Safety Audit

**Verdict: the machine-output path is ABSENT.** No G-code, DXF, CAM, toolpath, postprocessor, Fanuc/Fangling, CNC, plasma, laser, router, kerf, spindle, feed, rapid, collision, or machine-envelope implementation exists in code. The only manufacturing-adjacent capability is STEP AP242 export (`main.rs:981-1007`, `occt_ffi.rs:108-113`). `StepViewer.tsx:1390-1400` renders a "Manufacturing feasibility — Phase 3" tab that explicitly says "Not implemented yet" and "Nothing here is estimated today." Absence of a machine-output path means there is currently no injection path for machine commands — but also no safety layer to build on.

**Required safety concepts (design only):** `MachineProfile` (axes/envelope/units/origin/CS/controller dialect), `StockDefinition`, `ToolDefinition`/`ToolLibrary` (diameter, kerf, flutes, limits), `PostProcessor` (versioned, signed dialect), `ClearancePolicy`, `FeedPolicy` (feed/rapid/plunge/spindle limits), `KerfModel`, `CollisionModel`, `ArtifactHash` + `ArtifactValidationResult`, `ReleaseAuthorization` (dual approval). The mandated chain — Engineering Intent → Geometry → Engineering Validation → Manufacturing Intent → CAM → Machine Safety Validation → Artifact Validation → Release Authority → Machine Artifact — has **zero implemented links** today.

---

## 10. HIL / Digital Twin Strategy

No HIL, controller, or digital-twin code exists. The only "hardware" interaction is filesystem + WebView2. Strategy (design only): before any physical machine integration, require (a) the deterministic engineering contract (§8), (b) the CAM/machine-safety layer (§9), (c) a hardware-interlock policy (dry-run → simulated run → approved machine run), and (d) artifact hashes recorded before release. Machine HIL protocols (Fanuc/Fangling/etc.) belong in *connectors*, never in the kernel.

---

## 11. Connector Bus Audit

**Verdict: no connector/adapter code.** Zero hits for Fusion, Inventor, SolidWorks, FreeCAD, Blender, Unreal, Unity, KiCad, Adobe, Mastercam, SolidCAM, FastCAM, ProNest, PLM/PDM/ERP, gRPC/WebSocket/JSON-RPC in product source. `/app/integrations` renders an honest scaffold (`DomainScreens.tsx:163-180`). The only external process is the STEP-parser sidecar.

**Design target — canonical ZylForge Connector Bus:** `ConnectorRegistry` (versioned manifests) → `ConnectorManifest` (schema version, capabilities) → `ConnectorCapabilities` (typed) → `ConnectorPermissions` (broker-issued) → `ConnectorTransport` (stdlib/stdio, WebSocket, or gRPC adapters behind one trait) → `ConnectorSchemaVersion` (negotiated) → `ConnectorHealth` (heartbeat) → `ConnectorLifecycle` (isolated process) → `ConnectorSandbox` (no kernel access) → `ConnectorEventModel` (audited). Rule: the kernel never imports a vendor SDK; vendors communicate through ZylForge contracts.

---

## 12. MCP / Tool Bus Audit

**Verdict: no executable MCP runtime.** Zero MCP server/client/stdio-transport/tool-registry code in `crates/`, `src-tauri/`, or `apps/desktop/src`. `opencode.json` configures the *OpenCode agent harness* (not the product). `docs/integrations/MCP_IMPLEMENTATION_PLAN.md` is a plan with unchecked tasks; `docs/audit/MCP_INVENTORY.md:10` itself states "No MCP configuration files found in repository." The `/app/integrations/mcp` route is a scaffold.

**Decision for the target:** adopt MCP as the *tool/connector transport* (it is the emerging lingua franca, language-neutral, schema-versioned, and streamable), but do **not** let MCP define the kernel's authority model. Wrap it: `ToolRegistry` (manifest) → `ToolManifest` (schema) → `ToolSchema` (JSON Schema) → `ToolPermission` (broker) → `ToolInvocation` (job-id, budget) → `ToolResult` (validated) → `ToolAuditRecord`. Tool execution must run through the same Job Supervisor and permission broker as every other native operation. Local-first/air-gap means the MCP *client* runs in-process or as a supervised sidecar; remote MCP servers are connectors, not kernel features.

---

## 13. AI Architecture Audit

**What exists (real, verified):**
- Provider registry with deterministic selection + failover; typed statuses (`READY/NOT_CONFIGURED/UNREACHABLE/DISABLED`); offline template is the default ONLY when no real provider is configured; configured-but-unreachable providers NEVER silently fall back to the template (tested).
- OpenAI-compatible + Anthropic adapters over a rustls reqwest transport (cert/hostname verification ON, redirects OFF, timeouts, no secret-bearing errors), compiled into the desktop build.
- Ollama local provider (genuine `/api/tags` probe, `/api/chat` with JSON mode; does not auto-pull models).
- Kernel-authority stamping: model-supplied `validated:true` is forcibly reset to false, `confidence` is nulled for templates, provenance/`TrustLevel::AiSuggestion` recorded, schema-normalized, converged to EIM.
- Windows Credential Manager for secrets; secrets never cross IPC.

**What does NOT exist:** conversation service, streaming UI, tool calling, attachments, memory, agent orchestration, intent→approval→execution governance, cancellation, durable conversation history, and any bundled local model (no GGUF/ONNX anywhere; `assets/models` = 4 STEP files). `AIContextSidebar` is a context surface with disabled actions; the composer explicitly does not transmit.

**Trace:** USER → AI (provider registry, proposes EIM) → TOOL → ENGINEERING → ARTIFACT: the **TOOL** and **ARTIFACT** steps do not exist. A provider API wrapper is NOT an engineering agent — the repo's own docs say so, correctly.

**Missing governance layers:** intent approval ledger, Socratic challenge, engineering-validation evidence, execution authority binding (AI may propose; only the deterministic kernel + human authority may execute), and provenance that survives into artifacts.

---

## 14. Socratic Gatekeeper Architecture

Design target (do not implement yet):

```
USER GOAL → AI PROPOSAL → INTENT EXTRACTION (schema-validated)
→ MISSING-PARAMETER DETECTION (per operation schema)
→ SOCRATIC CHALLENGE (one question at a time, asks only what is required)
→ PARAMETER VERIFICATION (deterministic checks: units, ranges, material, loads)
→ DETERMINISTIC ENGINEERING ANALYSIS (kernel solver; evidence records)
→ EVIDENCE (ValidationResult + EvidenceRecord + ProvenanceRecord)
→ HUMAN AUTHORITY (per policy: none / single / dual)
→ EXECUTABLE INTENT
```

Decisions: `ACCEPT`, `REQUIRES_CLARIFICATION`, `REQUIRES_ENGINEERING_ANALYSIS`, `REQUIRES_HUMAN_APPROVAL`, `REJECT`. The same engine supports professionals (skip challenge when all parameters are present and policy allows), students (challenges become pedagogy; evidence required), instructors (evidence review), fabricators (machine-safety gate), researchers (reproducibility records), industrial users (dual approval + audit). Key: challenge depth is a *policy parameter*, not a code fork.

---

## 15. Education Architecture

**What exists:** 61-screen registry (`educationScreens.ts`) all labelled coming-online/planned/future except the shared live workbench capability; `LearningExperience` renders the Course→Concept→Object→3D Model→Experiment→Observation→Analysis→Assessment path with status labels; `learningPath.ts` is metadata; `InstitutionalContext` is localStorage; `CapabilityContext`/`RoleContext` are type-level flags. **Nothing executes a learning workflow.** No ABET/COREN/FEANI/accreditation claim is made by any doc, and none should be.

**Design target — evidence architecture:** learner → task → deterministic artifact (validated geometry/analysis) → evidence record (hashes, steps, timestamps) → instructor verification → assessment record → audit trail. Accreditation-relevant claims require: role/tenant isolation, evidence immutability, proctoring policy, and exportable records — none of which exist or should be claimed before the engineering evidence layer (§8) does.

---

## 16. Air-Gapped Operation

| Function | Works with zero network? | Evidence |
|---|---|---|
| OCCT geometry / STEP import / export | **YES** | vendored static OCCT; isolated parser; no network calls |
| Project persistence / recovery / settings | **YES** | local fs only |
| Credential storage | **YES** (Windows CM, offline) | credential.rs |
| AI — deterministic template | **YES** (but NOT a language model) | template.rs; honest `is_template:true` |
| AI — model inference | **NO by default** | requires separately installed Ollama (`localhost:11434`) + pulled model; no bundled weights |
| AI — cloud providers | **NO** (by design) | env-configured only; TLS on |
| Connectors / MCP | N/A | absent |
| Updates / telemetry | **YES (no network by design)** | no updater, no telemetry |

**Distinctions:** offline CAD = YES (real). Offline engineering (analysis) = NO (no engine). Offline AI = template only (real but not model-backed). Offline connectors = N/A. Offline deployment = YES for the core (but the build itself needs the 758 MB vendored OCCT tree). **Ollama alone does not create an air-gapped AI architecture** — it is an external localhost service with separately managed models; a real offline-AI strategy (signed bundled weights + runtime, or explicit external dependency with hashes) is unbuilt (P5/P6).

---

## 17. Security Audit

### 17.1 Posture (verified)

- **Tauri resolves to stable 2.11.5** (manifest floors `2.0.0-beta.24`/`2.0.0-beta.19` are stale — V-14). No `tauri-plugin-*` crates at all (no shell, fs, dialog, updater).
- Capabilities: `core:event:default` + `core:webview:deny-internal-toggle-devtools` only. No path/window/fs/http permissions. Custom commands are NOT ACL-gated (any content at app origin can call them) — the ACL surface is minimal but the custom-command surface is the real attack surface.
- CSP: `default-src 'self'; script-src 'self'; connect-src 'self' ipc: http://ipc.localhost https://ipc.localhost; style-src 'self' 'unsafe-inline'; …` — strong; no `unsafe-eval`; renderer cannot `fetch` arbitrary origins; `dangerousRemoteDomainIpcAccess` unset; no `on_navigation` handler (recommend adding).
- Renderer has **zero** network code (`fetch`/XHR/WebSocket: zero hits in `apps/desktop/src`).
- Credentials: Windows Credential Manager, namespaced `zylforge/<provider>/<profile>`, never returned to renderer, no plaintext fallback on non-Windows.

### 17.2 Vulnerability matrix (see §20 for the full table)

- **V-01 HIGH** — `test_ai_provider_connection` sends stored OpenAI/Anthropic keys to a renderer-supplied `endpoint` (only Ollama checks scheme). Renderer compromise ⇒ key exfiltration + SSRF JSON-POST probe.
- **V-02 HIGH** — `save_project_file` writes caller-supplied absolute path, extension-only check, overwrite allowed.
- **V-03 MEDIUM** — `discard_recovery_snapshot`/`clear_recovery_snapshot` join unvalidated `project_id` into a path (traversal delete of arbitrary `*.recovery.json`; the write path validates, the delete path does not).
- **V-04 MEDIUM** — `load_step_file`/`open_project_file` read any absolute `.step/.stp`.
- **V-05 MEDIUM** — `react-router-dom@6.30.4` is exactly inside GHSA-jjmj-jmhj-qwj2 (open redirect → XSS).
- **V-08 MEDIUM** — unsigned installer + sidecar; no runtime hash/signature check of `zylforge-step-parser.exe` before spawn.
- **V-09 LOW** — renderer can mint approval tokens via `plan_geometry_operation` (authorization gap, integrity intact).
- **V-10 LOW** — approval tokens reusable within TTL (no one-time ledger).
- Dev-only: vite 5.4.21 HIGH (fs.deny bypass), esbuild 0.21.5 moderate (V-06/V-07).
- **No CRITICAL findings under the current threat model** (no remote content, strict CSP, no remote IPC) — but V-01+V-02+V-05 form an escalation chain from a single XSS to credential theft and arbitrary file write.

### 17.3 Boundary-state summary

Renderer→IPC: **UNTRUSTED**. Custom-command paths/endpoints: **UNVALIDATED** origin. STEP sidecar: **SANDBOXED**. Recovery write: **VALIDATED+SANDBOXED**. Recovery delete: **UNVALIDATED**. Approval tokens: **VALIDATED** (integrity) / **UNSANDBOXED** (authorization). TLS: **VALIDATED**. Credentials: **TRUSTED** (native-only). CSP/remote IPC: **VALIDATED**.

---

## 18. Dependency / Supply Chain Audit

- **Cargo:** all crates.io; no git sources, no `[patch]`, no vendored registry. Locked: tauri 2.11.5, tauri-build 2.6.3, wry 0.55.1, webview2-com 0.38.2, reqwest 0.13.4, rustls 0.23.43, ring 0.17.14, aws-lc-rs 1.17.3, hyper 1.11.0, cadrum =0.8.16 (the OCCT binding), automerge 0.5.12, windows-sys 0.61.2. No beta/alpha/rc in the lock.
- **Frontend:** `apps/desktop/package-lock.json` committed. react 19.2.8, react-router-dom 6.30.4 (advisory-affected), vite 5.4.21 (nested vite 8.2.1 under vitest 4.1.10 — invalid peer tree per `npm ls`), esbuild 0.21.5 (dev-only advisory), @tauri-apps/api 2.11.1, playwright 1.62.1. Dead dependency: `@tauri-apps/plugin-shell` (JS) with no Rust plugin (V-13).
- **`cargo audit` unavailable** (cargo-audit not installed) — native advisory status UNVERIFIED.
- **No CI** (no `.github/`), no release automation, no code signing, no updater.
- **Cargo.lock is out of sync with the dirty-worktree manifests** — `cargo test --locked` fails; reproducible-build gate broken until regenerated and re-verified.

---

## 19. Technical Debt Matrix

| ID | Area | Debt | Severity |
|---|---|---|---|
| D-01 | Build | `Cargo.lock` inconsistent with manifests; `--locked`/`--offline` builds fail | HIGH |
| D-02 | Tests | Desktop test target does not compile (`export_geometry_operation_inner` not imported) | HIGH |
| D-03 | Tests | `geometryOperation.test.ts` fixture stale vs HMAC contract; suite fails at load | HIGH |
| D-04 | Code | `main.ts` (423-line legacy DOM entrypoint) is dead code, never bundled | LOW |
| D-05 | Docs | README claims apps/web (empty), apps/mobile, apps/mr (absent), GGUF models (none) | MEDIUM |
| D-06 | Docs | Stale status docs: "no TLS", test counts, capability-matrix rows contradict code | MEDIUM |
| D-07 | Code | StepViewer imperative DOM-id contract (46 IDs) with throwing lookups; no ErrorBoundary | MEDIUM |
| D-08 | Config | Manifest floors `tauri 2.0.0-beta.*` vs locked stable 2.11.5 | LOW |
| D-09 | Deps | Dead `@tauri-apps/plugin-shell`; invalid vite/vitest/esbuild peer tree | LOW |
| D-10 | Code | Duplicate UI state paths: `main.ts` vs React; contexts (Workspace/Auth) are mocks | MEDIUM |
| D-11 | Runtime | Settings `startupRoute` written but never read; notifications drawer permanently mounted; Command Center embeds StepViewer without autoLoadSample (empty headline surface) | LOW |
| D-13 | Code | Simulated workflows presented as real: workspace creation + guest-data migration (setTimeout fakes) | MEDIUM |
| D-12 | Process | No CI, no clippy/fmt gates (both currently fail), no cargo-audit, no installed-GUI regression harness | HIGH |

---

## 20. Critical Vulnerability Matrix

| ID | Sev | Boundary | Issue | Evidence | Exploit sketch | Control |
|---|---|---|---|---|---|---|
| V-01 | HIGH | renderer→native→network | Stored cloud keys sent to renderer-supplied endpoint; no scheme/host allow-list | `main.rs:1219-1250`; `cloud.rs:100,201` | XSS → `invoke("test_ai_provider_connection",{endpoint:"https://attacker"})` → native POSTs Bearer key; SSRF probe | Native endpoint allow-list (env-configured only); reject renderer endpoints |
| V-02 | HIGH | renderer→FS write | `save_project_file` arbitrary-path JSON write, overwrite allowed | `main.rs:563-617,744-752` | XSS → overwrite any `*.zylforge.json` / plant 10 MiB JSON | Confine to picker/workspace roots; explicit overwrite |
| V-03 | MED | renderer→FS delete | Recovery discard path traversal (unvalidated `project_id`) | `main.rs:225-227,831-841` vs `189-195` | `project_id="..\\..\\x"` deletes `x.recovery.json` | Reuse `recovery_project_id` charset check |
| V-04 | MED | renderer→FS read | Arbitrary `.step/.stp` reads | `main.rs:42-45,460-474` | STEP-data exfil | Picker-grant scoping |
| V-05 | MED | renderer dep | react-router-dom 6.30.4 in affected advisory range | package-lock.json:3280 | open-redirect→XSS | Upgrade; add `on_navigation` |
| V-06 | LOW | dev only | vite 5.4.21 HIGH fs.deny bypass (Windows) | package-lock.json | dev server | Upgrade vite |
| V-07 | LOW | dev only | esbuild 0.21.5 advisory | package-lock.json | dev server | Upgrade |
| V-08 | MED | install integrity | Unsigned installer+sidecar; no runtime sidecar hash check | `tauri.conf.json`; `prepare-sidecar.mjs`; `isolated_parser.rs:188` | Swap sidecar in install dir | Sign; verify hash at spawn; updater with signed artifacts |
| V-09 | LOW | approval | Renderer self-mints tokens (authorization gap) | `main.rs:931-941` | self-approve box ops | Bind token to native UI-confirmed event ledger |
| V-10 | LOW | approval | Token replay within TTL | `approval.rs:19,163-180` | replay | One-time ledger |
| V-11 | LOW | CSP | `style-src 'unsafe-inline'` | tauri.conf.json:24 | style injection | remove if possible |
| V-12 | LOW | creds | `CRED_PERSIST_LOCAL_MACHINE` — same-user processes can read secrets | credential.rs:60 | local malware | Acceptable for CM; consider app-specific DPAPI |
| V-13 | LOW | deps | Dead `@tauri-apps/plugin-shell` | package.json:18 | none | remove |
| V-14 | INFO | config | Beta manifest floors vs stable lock | src-tauri/Cargo.toml:9,19 | audit confusion | align manifests |

---

## 21. Architecture Decision Records (target)

- **ADR-001 — OCCT stays out of the renderer and out of the AI layer.** Only the native supervisor talks to OCCT; renderer receives plain-data DTOs. (Current geometry largely complies; primitives must move behind the supervisor.)
- **ADR-002 — Execution authority = HMAC capability tokens issued natively, verified against kernel-recomputed hashes, one-time, expiring, audited.** Extend the existing `approval.rs` (which is a strong foundation) with a ledger and policy version.
- **ADR-003 — All native work (geometry, export, connectors, tools, AI calls) runs as supervised jobs with budgets, cancellation, and audit records.** No unbounded synchronous commands.
- **ADR-004 — The kernel owns the Engineering Model and validation; AI owns proposals only.** Kernel stamps trust; nothing model-derived is ever authoritative.
- **ADR-005 — Connectors and tools are broker-permissioned, process-isolated adapters speaking canonical ZylForge contracts; MCP is a transport, not an authority.**
- **ADR-006 — Local-first is a hard constraint; cloud is an optional, separately deployed plane; no capability may require the cloud.**
- **ADR-007 — Renderer-supplied paths and endpoints are always untrusted; filesystem/network access is granted by picker/allow-list policy, never by argument.**

---

## 22. Target ZylForge Architecture

| Component | Classification | Notes |
|---|---|---|
| Engineering Intent Model / Revision / Constraints / Units / Materials / Geometry References / Validation / Evidence / Provenance / Artifact Registry | **KERNEL** | deterministic, auditable, pure |
| Approval Authority / Permission System / Audit | **KERNEL** | extend existing HMAC authority |
| Job Supervisor / Event Bus / Project Store / History | **DESKTOP CONTROL PLANE** | native, local-first |
| OCCT / solvers / CAM / connectors / MCP tools / AI providers | **WORKER PROCESS / CONNECTOR** | isolated, supervised |
| AI Orchestrator (Socratic gate, agent loop) | **AI ORCHESTRATOR** | proposes only |
| Identity, sync, collaboration, licensing, telemetry | **OPTIONAL CLOUD SERVICE** | never a prerequisite |

The kernel must never import a vendor SDK, a solver, an MCP SDK, or an AI SDK.

---

## 23. Dependency Graph (corrected build order)

```
Native Job Supervisor + authoritative capability tokens (P1)
        ↓
Canonical Engineering Contract (EIM v2, units, materials, evidence) (P1)
        ↓
Deterministic validation engine (geometry + engineering) (P2)
        ↓
Manufacturing contract + machine-safety validators (P3)
        ↓
Artifact authority (hash + release) (P3)
        ↓
Connector/Tool bus (permission broker) (P4)
        ↓
AI gatekeeper (Socratic layer over the same contract) (P5)
        ↓
Offline AI packaging (signed weights or declared external dep) (P5)
        ↓
Education/Institution evidence workflows (P6)
        ↓
Enterprise/cloud (identity, sync) → XR/ecosystem (P7)
```

Each layer depends only on the layers above it; no layer may skip a gate.

---

## 24. Phased Roadmap — "WHAT SHOULD WE BUILD FIRST?"

### P0 — Immediate release blockers (fix what exists)
- **WHY:** The current worktree cannot reproduce its own claimed test results; the installer ships UX defects; the native boundary has two HIGH flaws.
- **DEPENDENCIES:** none — pure repair.
- **DELIVERABLES:**
  1. Regenerate `Cargo.lock` to match manifests; make `cargo test --locked --offline` green.
  2. Fix the desktop test target (`export_geometry_operation_inner` import) and the `geometryOperation.test.ts` fixture; restore full green suites (target: 105 kernel + 28 desktop + all 39 frontend suites).
  3. UI repair: wire the guest workspace-switcher button or remove it; populate or remove empty menus; make menus click/keyboard-open; constrain header overflow; hide/conditionally-render the notifications drawer; replace raw Help anchors with `Link`s.
  4. Harden the two HIGHs: endpoint allow-list for `test_ai_provider_connection`; confine `save_project_file`/`export`/`load` to picker/workspace roots; fix recovery-delete traversal (V-03).
  5. Rebuild NSIS from current source; clean-install smoke test (launch, sample load, import, save/open, export).
- **VERIFICATION GATE:** `cargo test --workspace --locked` green; `npm test` green; clean-install GUI walkthrough passes on a machine without the repo; npm audit clean for production deps.
- **MUST NOT BUILD YET:** no new features.

### P1 — Foundational architecture
- **WHY:** everything else (safety, connectors, AI) depends on a trustworthy native boundary.
- **DEPENDENCIES:** P0.
- **DELIVERABLES:** Job Supervisor (job ID, budgets, cancellation, isolation for all OCCT work incl. primitives/export, heartbeat, crash detection, quarantine, audit); one-time capability ledger + policy version on approval tokens; filesystem/network permission broker; versioned IPC contract; CI (fmt, clippy, locked tests, audit, build, packaging); ErrorBoundary + DOM-contract refactor of StepViewer.
- **VERIFICATION GATE:** fault-injection suite (malformed STEP, huge finite dims, hung child, oversized output, repeated token replay) shows app survives every case; clippy -D warnings green; CI green end-to-end.
- **MUST NOT BUILD YET:** CAM, connectors, agents, education.

### P2 — First real engineering vertical
- **WHY:** a second deterministic capability (beyond box) proves the contract works for real users.
- **DEPENDENCIES:** P1.
- **DELIVERABLES:** Canonical EIM v2 (revisions, units engine, materials catalog with provenance, load cases, constraints); deterministic validation rules (dimensional, watertightness, min-wall, material limits) with `ValidationResult`/`EvidenceRecord`; measurement report UI; 2–3 more primitive/feature operations through the planner+supervisor.
- **VERIFICATION GATE:** every result reproducible from immutable inputs + recorded solver/software versions (fixture-based determinism tests).
- **MUST NOT BUILD YET:** FEA solvers, CAM, AI tools.

### P3 — Manufacturing safety
- **WHY:** the mission is physical creation; nothing touches a machine without this.
- **DEPENDENCIES:** P2.
- **DELIVERABLES:** Machine profiles, stock/tool models, toolpaths as data, postprocessor contract, static validators (envelope, kerf, feed/rapid/spindle, Z-clearance, collision, units/origin/CS), dry-run simulation, artifact hashing, dual release authorization. Ship **no** machine output until validators pass deterministic fixtures.
- **VERIFICATION GATE:** golden-file G-code/DXF corpus per controller dialect; adversarial fixture suite; artifact hash tied to source-geometry hash.
- **MUST NOT BUILD YET:** live controller/HIL connections.

### P4 — Connector / tool ecosystem
- **WHY:** breadth without vendor lock-in.
- **DEPENDENCIES:** P1 (broker, supervisor).
- **DELIVERABLES:** Connector Bus (registry/manifest/capabilities/permissions/health/lifecycle/sandbox/events); MCP client behind ToolRegistry + ToolPermission + ToolInvocation + ToolAuditRecord; first connectors (STEP round-trip to a free CAD tool, PLM/PDM data import) as isolated adapters.
- **VERIFICATION GATE:** permission-denied and sandbox-escape tests; every adapter audited end-to-end.
- **MUST NOT BUILD YET:** vendor-specific kernel code; auto-executing tools.

### P5 — AI / Socratic layer
- **WHY:** AI is only safe once the deterministic floor exists.
- **DEPENDENCIES:** P2 (contract), P4 (tool bus).
- **DELIVERABLES:** Socratic gatekeeper (ACCEPT/CLARIFY/ANALYZE/APPROVE/REJECT); conversation service with provenance; tool calls through the permission broker; approval ledger for AI-proposed operations; offline-AI decision (signed bundled weights+runtime OR declared external Ollama dependency with hashes and fixtures).
- **VERIFICATION GATE:** AI never produces an authoritative value (assertion-based); approval-chain tests; air-gapped model tests.
- **MUST NOT BUILD YET:** autonomous agent loops.

### P6 — Education / institution
- **WHY:** mission includes global engineering education.
- **DEPENDENCIES:** P2 (evidence), P5 (gatekeeper).
- **DELIVERABLES:** one complete learner→task→evidence→assessment workflow; role/tenant isolation; instructor review; audit trails; exportable evidence records.
- **VERIFICATION GATE:** full learner journey test; evidence immutability test.
- **MUST NOT BUILD YET:** accreditation claims.

### P7 — Enterprise / cloud / XR
- **WHY:** optional breadth after the core is trustworthy.
- **DEPENDENCIES:** P1–P6.
- **DELIVERABLES:** trusted identity/session service; sync/collaboration; licensing; XR viewer fed by the same artifact registry.
- **VERIFICATION GATE:** cloud plane optional in every flow (local-first assertion).
- **MUST NOT BUILD YET:** nothing in P7 before P0–P2 gates are green.

---

## 25. Verification Gates

| Gate | Command / procedure | Current status |
|---|---|---|
| Locked offline build | `cargo build --workspace --locked --offline` | **FAIL** (lock drift) |
| Rust tests | `cargo test --workspace` | **FAIL** (desktop test target compile) |
| Kernel tests | `cargo test -p zylforge-kernel` | **PASS 103/103** (with parser path) |
| Rust check | `cargo check --workspace` | **PASS**, 2 warnings |
| Frontend build | `tsc && vite build` | **PASS** (129 modules) |
| Frontend tests | `npm test` | **FAIL** (1 suite) |
| fmt / clippy | `cargo fmt --check`, `cargo clippy -D warnings` | **FAIL** (existing drift; clippy warnings) |
| npm audit (prod) | `npm audit --omit=dev` | **FAIL** (react-router-dom advisory) |
| cargo audit | `cargo audit` | **UNVERIFIED** (not installed) |
| Packaged artifact | NSIS installer + SHA-256 | **PASS** (hash verified) |
| Installed GUI | clean-install walkthrough | **NOT VERIFIED** (current source) |
| CI | — | **MISSING** |

---

## 26. Production Release Criteria

1. All gates in §25 green on a locked/offline build, including `cargo audit` and a clean `npm audit --omit=dev`.
2. Clean-machine install + full GUI walkthrough (launch → sample → import → measure → select → plan/approve/build → export → save/reopen → recovery) on the shipped artifact.
3. Native boundary: all OCCT work behind the supervisor; renderer paths/endpoints confined; approval ledger enforced; fault-injection suite green.
4. Deterministic engineering vertical with evidence records for at least one real user workflow.
5. No machine-facing capability claims without the P3 safety gate.
6. Docs reconciled to code (remove the false README structure claims; refresh status corpus).

---

## Subsystem truth table (mandated template)

| Subsystem | PURPOSE | CURRENT STATE | INPUTS | OUTPUTS | TRUST BOUNDARY | DETERMINISM | FAILURE MODES | TEST STRATEGY | DEPENDENCIES | PRIORITY |
|---|---|---|---|---|---|---|---|---|---|---|
| OCCT geometry engine | Measure/validate/tessellate solids | REAL (cadrum 0.8.16, OCCT 8.0.0 static) | STEP file / approved op | ShapeHandle DTO | Child-process for files; in-process for primitives | High (fixtures) | OCCT crash (contained for files, not primitives), OOM | 19 kernel geometry tests + fixtures | vendored OCCT | P0 hold |
| STEP parser sidecar | Isolated ingestion | REAL | path | one JSON line | Isolated child | High | crash/timeout/garbage (all mapped) | 10 tests incl. crash containment | kernel | P0 hold |
| Planner + approval | Deterministic intent→op + authority | REAL (1 op; HMAC, TTL) | prompt | OperationPlan + token | Kernel issues tokens; renderer cannot forge | High | replay; no ledger | 18 plan tests + 7 approval tests | kernel | P1 extend |
| Project persistence | Save/open/recovery | REAL (schema 2, fingerprints, atomic) | path + doc | validated project + status | Native; paths untrusted | High | traversal (V-03), overwrite (V-02) | 25 main.rs tests | fs | P0 harden |
| AI registry | Provider selection/failover | REAL (template+3 adapters) | prompt | validated IntentEnvelope | Providers untrusted; kernel stamps | N/A (AI) | unavailable (honest), timeout | 44 kernel ai tests | cloud-http | P5 |
| Workspaces | Scoping context | **MOCK** (setTimeout sim) | none | in-memory state | none | N/A | fake | UI tests only | none | P0 (fix/remove) |
| Auth/identity | Hosted sessions | **MOCK** (throws) | none | error | none | N/A | none | sign-in failure test | none | P7 |
| Engineering analysis/FEA | Physics/standards | **MISSING** | — | — | — | — | — | — | P2 contract | P2 |
| CAM/machine output | Physical creation | **MISSING** | — | — | — | — | — | — | P2 | P3 |
| Connector bus | External systems | **MISSING** | — | — | — | — | — | — | P1 | P4 |
| MCP/tool bus | Tool transport | **MISSING** (docs/UI only) | — | — | — | — | — | — | P1 | P4 |
| Education/Institution | Learning workflows | **SCAFFOLD** (61 registry screens) | — | status labels | none | N/A | none | render tests | P2/P5 | P6 |
| AI conversation/agents | Copilot | **SCAFFOLD** (sidebar, disabled) | prompt (local-only) | none | none | N/A | none | UI tests | P1/P4 | P5 |
| MCP runtime | — | **ABSENT** | — | — | — | — | — | — | — | P4 |

---

## Final answers (brutal, per mandate)

1. **What ZylForge actually is today:** a Tauri 2.11.5 desktop engineering workbench with one real, well-built vertical — isolated STEP → OCCT measurement/topology/mesh → deterministic box planning with HMAC approval → STEP AP242 export → fingerprinted local persistence — plus an honest AI provider registry and a large, mostly-honest scaffold surface (Workspace/Projects/AI/Education/Institution/Collaboration/XR/Integrations/Admin). The "Engineering OS" framing is aspiration, not implementation.
2. **What is genuinely production-capable:** the OCCT geometry vertical (kernel 103/103 green), the HMAC approval authority, the isolated-parser containment, the honest provider registry, atomic persistence with fingerprint verification. The NSIS artifact exists and its hash verifies.
3. **What is unsafe:** in-process OCCT for primitives/export with no supervisor (crash/OOM/hang survivability unproven); renderer-supplied paths and endpoints (V-01 credential exfil / SSRF, V-02 arbitrary write, V-03 traversal delete, V-04 arbitrary read — all reachable from a single XSS); unsigned binaries with no runtime sidecar integrity check; replayable approval tokens; and a test suite that currently does not compile/pass, so the "verified" claims are not reproducible today.
4. **What is missing:** FEA/physics/standards engine; CAM/machine-safety layer; connector bus; MCP/tool runtime; conversational AI, agents, tools, attachments, memory; Socratic gate; education/institution backends; trusted identity; bundled offline model; CI/release pipeline; installed-GUI verification of current source; a buildable locked workspace.
5. **Previous assumptions to reject:** (a) that the approval boundary is absent/bypassable — it exists and is tamper-proof, but lacks a ledger and path/endpoint confinement; (b) that dimension checks are only "finite/positive" — caps exist (0.01–10⁴ mm, 10¹² mm³); (c) that tests are green — they are not, in three independent ways; (d) that the transport has no TLS — rustls is compiled in; (e) that README structure claims (web/mobile/mr/GGUF) are real — they are false; (f) that MCP/connectors/CAM/FEA exist in any executable form — they do not.
6. **The smallest safe path from today's repository to a real Engineering Operating System:** **P0 repair (lockfile, two broken test targets, the five UX defects, the two HIGH boundary flaws, rebuilt+clean-install verification) → P1 native boundary (job supervisor, one-time capability ledger, path/endpoint confinement, CI) → P2 one deterministic engineering vertical with evidence → P3 machine safety → P4 connector/MCP bus → P5 Socratic AI → P6 education → P7 cloud/XR.** Nothing below P2 should be built before P0–P1 gates are green; no machine output, connector, or agent exists before its safety and permission floor exists.
