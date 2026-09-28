# UI & Honesty Defects Found During GT-4 Verification — 2026-09-24

**Context:** found while driving the installed unsigned build (ZylForge Desktop 0.1.0,
commit `49c5abebee5f5b58988e8c998eeb3cf60d507783`) through the GT-4 installed-app journey
and reviewing four user-taken captures (13:29–13:33, 2026-09-24) plus this session's own
captures in `.evidence/gt4/`.

**Evidence classes used:** SCREENSHOT (capture referenced), SOURCE (file:line), UIA
(accessibility-tree snapshot). Filing note (2026-09-24 later): D-04's banner-lifecycle
portion now has a **fix implemented with regression tests — RUNTIME VERIFICATION PENDING**;
until a rebuilt installed app re-demonstrates it, no defect below is considered closed.
Runtime legs referenced here are GT-4; no RUNTIME VERIFIED claims are made or changed
by this document.

**Fix-batch note (2026-09-25):** code fixes for **D-02, D-03, D-06, D-07, D-08, D-09**
(and D-04's banner lifecycle, above) are implemented with regression tests; source
audits located **D-01** and **D-05** (still OPEN — design decision + runtime
verification required). Verification at time of writing: desktop unit tests
**775/775 across 91 files** with `tsc -b` exit 0; kernel lib **721/721**; kernel
`cloud-http` **739/739**; workspace `cargo test --workspace` **842/842** (8 suites,
exit 0 — includes src-tauri with the D-08 edits). Every fix below remains RUNTIME VERIFICATION PENDING until
the rebuilt installed app re-demonstrates it.

**Journey re-demonstration note (2026-09-25):** the rebuilt installed build (NSIS
21,405,230 bytes → `zylforge-desktop.exe` 53,582,848 bytes) was driven through three
GT-4 journeys — stage1b clean-slate install/boot 01:22, stage2b extrude+chamfer
01:23, stage3 sketch persistence 03:01 (artifacts in `.evidence/gt4/`). Those
journeys **re-demonstrated D-06 and D-07 on the rebuilt app**, so those two now carry
status **FIX VERIFIED — closed (runtime re-demo 2026-09-25)** below:

- **D-06:** with Revolve selected the hint reads `Revolve a profile around an axis.`
  (`d06-revolve-hint-20260925-032421.json`: `result OK`, `hintExactFound: true`,
  `typoFound: false`; PNG `gt4-d06-revolve-hint-20260925-032421.png` shows the hint
  under the op row).
- **D-07:** pre-fix UIA dump `stage2-final-20260924-144818.txt` lines 61–73 lists **13
  op buttons** with all nine dropped names absent (no Sphere/Cone/Torus/Draft/Scale/
  Rotate/Offset/Sew/Clean); post-fix `gt4-chamfer-built-20260925-012307.png` shows
  **22+ buttons including all nine**, and the refetch half is proven by stage3's
  pre-build **9 → post-build 23** palette transition (`gt4-stage3-built-20260925-030105.png`).

The journeys did **not** exercise the D-01/D-02/D-03/D-04/D-05/D-08/D-09 surfaces;
those remain runtime-pending (D-01/D-05 additionally await a product decision).
Five journey-surface observations are appended as **D-10…D-14** before the Summary.

---

## D-01 — Stuck top-right popover covers the primary nav

- **Severity:** MEDIUM (blocks navigation targets visually; persists across routes)
- **Evidence:** user captures 13:29, 13:30, 13:30, 13:33 — a `Guided ⚙ Professional` /
  `Sign in` panel is frozen over the top-right of the nav row in **all four shots**,
  across two different routes (AI Engineer, Institution) over 4+ minutes.
- **Why it matters:** it clips the `Administration` nav item (renders as `Ad`). A menu
  that survives route changes for minutes is stuck or mis-anchored, not a transient dropdown.
- **Not:** this session's own boot capture (`.evidence/gt4/gt4-boot-20260924-recapture.png`)
  does NOT show it, so it appears only after some interaction — repro input unknown.
- **Source audit (2026-09-25) — ROOT CAUSE LOCATED (SOURCE evidence):**
  - `apps/desktop/src/components/ExperienceModeSwitcher.tsx` is rendered
    unconditionally in `.shell-actions` (`ApplicationShell.tsx:154`), but
    **`ExperienceModeSwitcher.css` is never imported** — `main.tsx` loads only
    `styles.css`/`shell.css`/`industrial.css` and no component imports that sheet.
    The switcher therefore renders UNSTYLED in the header: a two-line label
    ("Experience Mode / Guided") plus three plain buttons `🌱 Guided ⚙️ Professional
    🚀 Expert` — matching the captured `Guided ⚙ Professional` text.
  - The industrial header row is a fixed **34 px** (`industrial.css:130`
    `.shell-row-top { height: 34px }`); an unstyled two-line block overflows it and
    crowds `.shell-actions` wide enough to shrink `MainNavigation` — which explains
    `Administration` clipping to `Ad`. `industrial.css:2405-2415` already carries a
    "keep row 1 from clipping" responsive rule and hides the switcher at
    ≤1100 px — i.e. the clipping class was known, and visibility is
    **window-width dependent**, which reconciles the boot capture (no panel) with
    the four user captures (panel present).
  - It "persists across routes/minutes" because it is static header content, not a
    transient dropdown.
- **Status:** OPEN — SOURCE LOCATED, not yet fixed: the fix is a design decision
  (import + author compact shell styles vs. move the control behind a popover vs.
  hide it in-header and expose mode switching elsewhere) and any header-layout
  change needs runtime verification on the rebuilt app. Not in the approved
  2026-09-25 fix batch.

## D-02 — Green "Audit chain verified" badge on an empty audit chain

- **Severity:** MEDIUM (honesty-language defect — verified claim over nothing)
- **Evidence:** user capture 13:30 (Institution route): badge `● Audit chain verified`
  (green) with body text `Verified — all 0 records cryptographically signed.`
- **Why it matters:** verifying a 0-record chain is vacuously true but displayed as an
  affirmative green verification. The project's own evidence discipline requires
  verification claims to be grounded; an empty chain should read
  "No records yet — nothing to verify" (neutral state, not a green VERIFIED badge).
- **Status:** FIX IMPLEMENTED (2026-09-25) — RUNTIME VERIFICATION PENDING:
  - `apps/desktop/src/domain/institution/governance.ts` — new pure
    `auditIntegrityState(v)` maps intact+0-records → `empty`, missing count or no
    signing key → `unknown` (previously both rounded up to `verified`), broken/
    forged → `broken`, only intact+key+non-zero signed count → `verified`;
    `auditVerificationLabel` short-circuits an empty chain to
    "No records yet — nothing to verify.";
  - `GovernanceConsole.tsx` — badge gains a fourth state ("No audit records yet",
    neutral styling) and state-dependent `title` text (the old title claimed
    "verified by the kernel" unconditionally);
  - regression tests `auditVerification.test.ts` (+6: empty label, empty/unknown/
    verified/broken state mapping) — suite 14/14.

## D-03 — Chat list says "No chats yet" while a thread is rendered

- **Severity:** LOW-MEDIUM (state contradiction in the AI sidebar)
- **Evidence:** user captures 13:29 and 13:33: sidebar `Chats / + New /
  "No chats yet. Start a new conversation."` while the main pane displays an existing
  thread (`hi` → gate cards → error card).
- **Why it matters:** either the list fails to enumerate the active thread, or the
  active thread is not registered as a chat — users cannot return to a conversation
  they are visibly inside.
- **Status:** FIX IMPLEMENTED (2026-09-25, via the Phase 2A session-coherence work) —
  RUNTIME VERIFICATION PENDING: `loadSessions()` now preserves/derives the active
  session instead of dropping it, the chat store persists the active session id
  (`zylforge-ai-active-session`) and hydrates on mount, and the sidebar hydrates,
  opens, creates and deletes sessions through the same store — so the list and the
  rendered thread read from one source. Regression tests: session + sidebar + AI
  Engineer suites in the 101-test Phase 2A/2B run (all green), included in the
  full 775/775 run.

## D-04 — AI provider failures + stuck transcription error banner

- **Severity:** MEDIUM (feature down; stale error persists in UI)
- **Evidence:**
  - user captures 13:29/13:33: `Stream failed: AI_PROVIDER_UNAVAILABLE: provider
    returned HTTP 400 … credit insufficient balance: balance=0 … insufficient_user_quota`
    (provider `openai-compatible`, model `deepseek-v4-flash-vision-exp`) — **honest error
    rendering**, but the service is non-functional (quota exhausted at the gateway).
  - same shots: `AI_AUTH_ERROR: transcription endpoint returned HTTP 403 — HTTP node
    only allows access to inference API paths (/v1/chat/completions, …)` is displayed
    **persistently under the composer** in every shot, including shots where voice input
    was not being used — a stale banner from an earlier attempt.
- **Honest note:** these errors are correctly surfaced (no silent failure) — the defect
  is (i) an external quota/config blocker and (ii) banner lifecycle, not error honesty.
- **Status:** FIX IMPLEMENTED for the banner lifecycle (2026-09-24) — RUNTIME
  VERIFICATION PENDING (not closed):
  - kernel: a transcription 404 now reports `AI_TRANSCRIPTION_UNAVAILABLE` with a
    human explanation instead of `AI_NOT_FOUND: … 404 page not found`
    (`crates/kernel/src/ai/chat.rs` → `transcription_status_error`, +3 unit tests);
  - renderer: voice error lifecycle in `apps/desktop/src/components/ai/AiEngineer.tsx`
    — error phase preserved on end (`onEnd` no longer forces idle), stale voice notes
    cleared on send and on provider switch, missing-endpoint verdict rendered as a
    **neutral availability note** (not red) with the mic honestly disabled + explaining
    title; regression tests `AiEngineer.test.tsx` (2) and `voice.test.ts`
    (`isTranscriptionUnavailable`, 2);
  - direct probe (2026-09-24): `POST https://integrate.api.nvidia.com/v1/audio/transcriptions`
    → HTTP 404 — this provider genuinely exposes no STT endpoint; chat is unaffected.
- **Still OPEN within D-04:** the external quota/HTTP-400 provider blocker (ops, not repo).

## D-05 — Duplicate window controls inside the menu row

- **Severity:** LOW (visual confusion; possible stray chrome)
- **Evidence:** all four captures: at the right end of the File/Edit/…/Help menu row
  there is a `— □ ×` cluster plus a second `×` further right, while the native
  title-bar controls also exist at the top of the window.
- **Why it matters:** inner controls that mimic native minimize/maximize/close inside
  content are either (a) intentional dock/panel controls that need less window-like
  styling, or (b) stray chrome from a window-control component rendered twice.
- **Source audit (2026-09-25) — PRIMARY CLUSTER LOCATED (SOURCE evidence):**
  - The `— □ ×` cluster is `ApplicationShell.tsx:176-180`
    (`.shell-window-controls`, buttons wired to `windowControl(minimize /
    maximize-toggle / close)`), declared in the row-2 comment as intentional
    "native window controls".
  - `apps/desktop/src-tauri/tauri.conf.json` contains **no `decorations` key** →
    Tauri's default is decorations **on**, so the OS title bar renders its own
    minimize/maximize/close too — duplication is structural (custom controls +
    native title bar active simultaneously), not a double-render of the component.
  - No `data-tauri-drag-region` exists anywhere in the app, so the native title
    bar is also what makes the window draggable — switching to frameless would
    require a drag region and runtime verification; not attempted here.
  - The **second `×` further right** was not isolated to a source line; candidates
    by glyph search: `WorkspaceSwitcher.tsx:61` (close button),
    `Notifications.tsx:17` (error glyph), `AssemblyScreen.tsx:81` — position in
    the captures matches none unambiguously, so it stays unreproduced.
- **Status:** OPEN — SOURCE LOCATED for the primary cluster, not yet fixed: fix is a
  product decision (drop custom cluster vs. go frameless + drag region) needing
  runtime verification. Not in the approved 2026-09-25 fix batch.

## D-06 — Typo in Revolve hint text (source-confirmed)

- **Severity:** LOW (user-visible copy)
- **Evidence (SOURCE):** `apps/desktop/src/components/engineering/ModellingPanel.tsx:44`
  — `hint: "Revolv a profile around an axis."` (missing `e`; visible under the op row
  when Revolve is selected).
- **Status:** FIX VERIFIED — **closed (runtime re-demo 2026-09-25)** — source fix
  "Revolve a profile around an axis." with regression test
  `ModellingPanel.test.tsx` (`renders the Revolve hint with the correct spelling`)
  asserting the corrected copy AND that the old spelling does not render; runtime
  re-demo on the installed post-fix build selected Revolve and read the hint back
  exact (`d06-revolve-hint-20260925-032421.json` `result OK` / `hintExactFound true` /
  `typoFound false`, PNG `gt4-d06-revolve-hint-20260925-032421.png`).

## D-07 — Modelling panel: kernel ops unreachable (nameToId gap + no capability refetch)

- **Severity:** MEDIUM (buttons that appear available do nothing once capability IPC works)
- **Evidence (SOURCE):** `ModellingPanel.tsx:221-237` maps only 14 keys; 12 kernel
  operation names are unmapped (Box, Cylinder, Translate, Draft, Sphere, Cone, Torus,
  Scale, Rotate, Offset, Sew, Clean); `OPERATIONS` (`ModellingPanel.tsx:37-63`, 23
  entries) has no Box/Cylinder/Translate buttons; the capability fetch depends on
  `[invoke]` only (`ModellingPanel.tsx:251`) so availability is never re-read after a
  build completes. Kernel exposes 26 `PlannedOperation` variants / 26
  `available_operations` rows.
- **Status:** FIX VERIFIED — **closed (runtime re-demo 2026-09-25)** — source fix in
  place with 7 regression tests, re-demonstrated on the installed post-fix build:
  - the panel's local 14-key `nameToId` copy is gone; the capability fetch now maps
    names through the domain's single 26-name table `NAME_TO_OP` via
    `availableOpSet()` (`domain/modelling.ts`, now exported), so all 26 kernel
    operation names resolve — the nine panel buttons whose names were dropped
    (Sphere, Cone, Torus, Draft, Scale, Rotate, Offset, Sew, Clean) appear whenever
    the kernel reports them available;
  - new `capabilityEpoch` state bumps after every successful build and joins the
    capability-fetch effect deps (`[invoke, capabilityEpoch]`), so availability is
    re-read the moment geometry changes (e.g. Boolean unlocking at two bodies);
  - regression tests: `modelling.test.ts` `NAME_TO_OP` describe (3: full 26-name
    coverage, the nine historically-dropped ids, unknown-name tolerance) and
    `ModellingPanel.test.tsx` defect-fix describe (4: D-06 copy, two-phase
    filter-applied/full-list visibility, hide-unavailable, refetch-after-build) —
    both written to fail under the old code (the visibility test first proves the
    filter applies, so it cannot pass while `availableOps` is still `null`);
  - Box/Cylinder/Translate kernel names map to existing/neutral ids but have no
    panel buttons — first-tool-group scope, deliberately not buttoned here.
  - **runtime re-demo (2026-09-25, installed post-fix build):** pre-fix dump
    `stage2-final-20260924-144818.txt` L61–73 = 13 buttons with all nine names
    absent vs post-fix `gt4-chamfer-built-20260925-012307.png` = 22+ buttons
    including all nine; refetch-after-build proven by stage3's pre-build 9 →
    post-build 23 palette transition (`gt4-stage3-built-20260925-030105.png` +
    `stage3-sketch-20260925.json`). The refetch does **not** cover model *load*
    (mount + build only) — that residual gap is filed separately as **D-13**.

## D-08 — AI timeouts too short for reasoning models (connection test + stream bound)

- **Severity:** MEDIUM (working provider reported as failed; intermittent stream errors)
- **Evidence (SOURCE):** `apps/desktop/src-tauri/src/commands/ai.rs:232` hard-codes the
  connection test to 10 s; `ai.rs:340` binds the registered chat stream to 30 s;
  `ZYLFORGE_OPENAI_TIMEOUT_SECS` only affects the env-config path. Measured direct
  intent-prompt latency on the configured `z-ai/glm-5.3` was **63.5 s**, and the real
  first successful stream round trip took 23.1 s — so the 10 s test fails with
  `AI_TIMEOUT` (seen in the 2026-09-24 15:31+ capture: "Connection test failed …
  request timed out after 10000 ms") and 30 s streams intermittently die.
- **Status:** FIX IMPLEMENTED (2026-09-25) — `ai.rs:232` connection test 10 s → **90 s**
  and `ai.rs:340` registered-provider bound 30 s → **90 s** (which also raises
  `chat_timeout_cap()` to 95 s for the non-streaming path), each with a comment
  citing the measured 63.5 s intent latency / 23.1 s first stream round trip; the
  transcription path (`ai.rs:519`, 60 s) was left unchanged. No test asserted the
  old values. RUNTIME VERIFICATION PENDING (re-test the live connection + a
  reasoning-model stream on the rebuilt app).

## D-09 — Provider-derived AI state goes stale/wrong (chip precedence + no refresh + stale lastError)

- **Severity:** LOW-MED (honesty-language defect: wrong provenance shown while chat works)
- **Evidence (SOURCE):**
  - `apps/desktop/src/domain/aiCapabilities.ts:156` — `providers.find((p) => p.ready)`
    keeps registry/template-first order, so with a ready model provider present the chip
    still reads `AI: offline template` (user capture 2026-09-24 15:31+, top right);
    same precedence at `aiCapabilities.ts:113` (`textIntentSummary`) and
    `EngineeringCommandCenter.tsx:106`;
  - `apps/desktop/src/domain/ai/providerConfig.ts:518-521` — registering a credential
    does not refresh the capabilities report;
  - `providerConfig.ts:480` — a successful test/save path does not clear a stale
    `lastError`, so an old banner can outlive its failure.
- **Why it matters:** the chip is the page's provenance statement; showing "offline
  template" while a model-backed provider is active misstates what produced replies.
- **Status:** FIX IMPLEMENTED (2026-09-25) — RUNTIME VERIFICATION PENDING:
  - new exported `findActiveTextProvider()` in `aiCapabilities.ts` prefers
    ready + `modelDerived` over a ready template regardless of registry order; used
    by `textIntentSummary`, `aiStatusChip`, and `EngineeringCommandCenter.tsx`
    (parser label) — one precedence rule, three call sites;
  - `providerConfig.ts` `setCredentialSecret` now triggers `void get().refresh()`
    after storing a credential, so the capability report (and chip) reflect the new
    provider immediately;
  - `providerConfig.ts` successful refresh now clears stale `lastError`;
  - regression tests `aiCapabilities.test.ts` `provider precedence` describe (3:
    chip and summary name the model provider with BOTH ready, precedence helper's
    three-way result) — these fail under the old registry-order `find`.

---

## Non-defect observations (recorded so they are not re-discovered)

1. **Two drivers, one window:** user manual navigation (13:30 Institution ↔ 13:33 AI)
   overlapped this session's scripted leg (13:31), which is why the first scripted
   chamfer attempt reported `INCOMPLETE`. Not a product defect; coordination item.
2. **`Guest` status bar + `Engineer` clearance chip** = demo default (Local Demo
   workspace), consistent with the clearance matrix shown; not filed.
3. **`Local Ollama UNREACHABLE`** = honest provider probe result, not a defect.
4. **Viewport "No geometry loaded"** note correctly disclaims rendering — honest state.

5. **`sketchScreenVisible: false` in stage2 (2026-09-24) was a detection artifact, not
   a navigation failure.** Stage2's detector matched the exact route-heading name
   ("Engineering Workbench"); the mounted screen exposes its heading under a different
   accessible name, so the exact-name probe reported false while the sketch screen was
   in fact open. Stage3's marker-based detection ("Export SVG") records
   `sketchScreenVisible: true` for the same navigation leg, and stage2's own
   `sketchHeadingExact: false` alongside its later `sketchScreenMarker: "Export SVG"`
   shows the screen was reachable throughout. Navigation leg was never broken.
6. **AI conversation survived the full app restart.** The post-restart Engineering
   sidebar shows the pre-restart conversation verbatim
   (`gt4-d06-revolve-hint-20260925-032421.png`, boot 03:07 → capture 03:24), i.e. the
   session store persisted the thread to disk and restored it — incidental runtime
   corroboration of the AI Engineer session slice (Phase 2). Not a formal gate; the
   slice's authority remains its unit tests + `AI_ENGINEER_MULTIMODAL_SESSION_AUDIT.md`.

## Journey observations (2026-09-25) — D-10…D-14

Surfaced by the GT-4 stage2b/stage3 journeys on the rebuilt installed build. All five
are **recorded, not fixed** (approved fix scope for this batch was D-01…D-09); none
blocked a journey leg. Evidence classes as above.

### D-10 — Sketch-first session has no save affordance; sample auto-loads on mount

- **Severity:** MEDIUM (design/UX — a projectless session cannot save its sketch)
- **Evidence (SOURCE):** `StepViewer.tsx:323` (sample load: "it is NOT a saved
  project, so Save stays disabled and no recovery snapshot") and
  `StepViewer.tsx:371-373` upload path (same — Save disabled, no snapshot written);
  `StepViewer.tsx:1599-1601` auto-loads the bundled sample on workbench init
  whenever no recovery snapshot is pending (`else if (autoLoadSample &&
  !newProjectRequested)`), so boot without a snapshot always lands on the sample.
- **Evidence (JOURNEY):** stage3 deliberately loaded a real STEP via the path input
  first — that is what enabled Save (`stage3-sketch-20260925.json`:
  `saveBtnEnabled: true`, `saveOk: true`, `Project saved in 76 ms`) and seeded the
  recovery snapshot that later preserved the session. The naive "boot → 2D Sketch →
  draw → Save" flow has no enabled Save affordance. The sample-replacement half is
  **source-only**: snapshots from prior journeys were always pending this session, so
  `loadSample` never actually ran at runtime (`sampleLoadTiming` empty at both boots).
- **Status:** OPEN — OBSERVATION; needs a product decision (sketch-first save flow).

### D-11 — `<details>` summaries invisible to UIA; sketch toolbar occluded pre-invoke

- **Severity:** LOW (automation/accessibility finding; no user-facing breakage shown)
- **Evidence (SOURCE + UIA):** the workbench's collapsible section summaries
  ("Modelling Operations", "Load a model" — `StepViewer.tsx` ~1880/1889) carry
  `role="separator"` and surface as nameless `ControlType.Thumb` nodes whose children
  are invisible until expanded; stage3 needed the `Open-FileLoadSection` helper
  (scroll to the Thumb + click; expansion `attempts:1` recorded in
  `stage3-sketch-20260925.json` on all three legs). The sketch screen's tool toolbar
  renders behind shell chrome until a toolbar button is Invoked — UIA Invoke works
  offscreen and scroll-reveals the toolbar (observed +107 px layout shift during the
  stage3 draw leg).
- **Status:** OPEN — OBSERVATION (product/a11y decision; automation workaround proven
  in-file).

### D-12 — Recovery snapshot survives Save (stale banner on next boot)

- **Severity:** LOW (stale "Reload model" banner offers a pre-save state; Open Project unaffected)
- **Evidence (SOURCE + JOURNEY):** `clear_recovery_snapshot` (`StepViewer.tsx:526`)
  is project-scoped and only runs `if (currentProjectId)`; a load-seeded snapshot
  pre-dates the project id created by Save, so Save does not clear it. Stage3:
  `recoveryBannerOnBoot: true` → Save OK (9,137-byte file, sketch present) → app
  restart → `recoveryBannerOnReopen: true` — the banner still offers the pre-save
  snapshot. Open Project was unaffected (`openUsedChangedBanner: false`; counts
  identical three ways) — journey stayed green.
- **Status:** OPEN — OBSERVATION (mechanism located; not fixed — batch scope).

### D-13 — Operation palette not refetched after model load (mount + build only)

- **Severity:** MEDIUM (on a freshly opened project the face/secondary ops stay hidden until the first build)
- **Evidence (SOURCE):** the capability-fetch effect depends on
  `[invoke, capabilityEpoch]` only (`ModellingPanel.tsx:243`) while `capabilityEpoch`
  bumps solely after a successful build (`ModellingPanel.tsx:466`); the comment at
  `ModellingPanel.tsx:215-216` claims a model-change refetch that is not wired. After
  Load STEP / Open Project the palette therefore keeps the mount-time (empty-model)
  set — 9 constructive ops (Extrude, Loft, Sweep, Revolve, Work Plane, Work Axis,
  Sphere, Cone, Torus) — and 13 further buttons (Fillet, Chamfer, Hole, Shell,
  Rect/Circ Pattern, Mirror, Scale, Rotate, Offset, Sew, Clean, Draft) stay hidden
  until a build bumps the epoch (22 visible post-build, `Boolean` needs two bodies).
- **Evidence (JOURNEY):** pre-build stage3 palette = 9; post-build = 22
  (`gt4-stage3-built-20260925-030105.png`); minutes after stage3's restart + Open
  Project — model loaded, sidebar reading `6 faces · valid · watertight` — the palette
  still showed 9 (`gt4-probe-oppalette-late.png`; re-confirmed 03:24 in
  `gt4-d06-revolve-hint-20260925-032421.png`). Pre-existing (the comment documents the
  intended wiring), surfaced by stage3's before/after screenshots; it did not block the
  journey (Extrude is in the mount-time set).
- **Status:** OPEN — SOURCE LOCATED; not fixed — batch scope.

### D-14 — Approved feature does not persist into the project file (reopen restores base)

- **Severity:** MEDIUM if unintended — v0.1.0 scope question; needs product confirmation
- **Evidence (FILE + JOURNEY):** stage3 saved AFTER the approved extrude build
  (`stage3-sketch.zylforge.json`, 9,137 bytes): `approved_operations: []`,
  `history` holds only the `model-imported` entry (02:02:28Z, `box_10x20x30.step`),
  `geometry_summary` = base part (`face_count: 6`, `volume_mm3: 6000`) — while the
  session's build reported `Built. Measured volume 1885740.9903172737 mm³` (consistent
  with the real-mouse circle r≈244.95 mm × depth 10, i.e. a genuine OCCT measurement of
  the built solid, not of the base). On reopen the sidebar reads `6 faces · valid ·
  watertight` (= base part) and the "Recorded so far" authorship line is **absent**
  (pre-restart it read `1 student-authored, 0 AI-accepted, 0 AI-edited — 1 total`:
  `gt4-stage3-built-20260925-030105.png` vs `gt4-d06-revolve-hint-20260925-032421.png`)
  — consistent with the same pre-project-id keying as D-12 (mechanism not separately
  verified). The **sketch does persist** (`sketch` 1/1/0, three-way match), so A-24's
  sketch-scoped claim and stage3's gates are unaffected.
- **Open sub-question:** whether feature + authorship persistence is v0.1.0 scope
  (parametric `regen`/M-08 exists; `approved_operations` is the obvious carrier and is
  empty). Also unexplained: the live sidebar validation read `6 faces` both before and
  after the in-session build — validation appears bound to the loaded source rather
  than re-evaluated against the built session model.
- **Status:** OPEN — OBSERVATION; record, do not claim. Not fixed — batch scope.

## Summary

| ID | Sev | Class | Status |
|---|---|---|---|
| D-01 | MEDIUM | stuck panel over nav (orphaned ExperienceModeSwitcher.css → unstyled header overflow) | OPEN — SOURCE LOCATED (design + runtime verification needed) |
| D-02 | MEDIUM | green VERIFIED on empty chain | fix implemented + tests (runtime pending) |
| D-03 | LOW-MED | chat list/thread contradiction | fix implemented via Phase 2A session coherence (runtime pending) |
| D-04 | MEDIUM | provider quota down + stale error banner | banner fix implemented (runtime pending); quota OPEN |
| D-05 | LOW | duplicate window controls (custom cluster + native decorations both on) | OPEN — SOURCE LOCATED for primary cluster (product decision needed) |
| D-06 | LOW | "Revolv" typo (source) | **FIX VERIFIED — closed (runtime re-demo 2026-09-25)** |
| D-07 | MEDIUM | kernel ops unreachable from panel (nameToId/refetch) | **FIX VERIFIED — closed (runtime re-demo 2026-09-25)** |
| D-08 | MEDIUM | AI timeouts too short (test 10 s / stream 30 s) | fix implemented — 90 s/90 s (runtime pending) |
| D-09 | LOW-MED | stale/wrong provider chip + stale lastError | fix implemented + 3 tests (runtime pending) |
| D-10 | MEDIUM | sketch-first session: no save affordance; sample auto-load on mount | OPEN — OBSERVATION (journey surface; batch scope) |
| D-11 | LOW | details summaries `role=separator` invisible to UIA; sketch toolbar occluded pre-invoke | OPEN — OBSERVATION (a11y/automation; workaround proven) |
| D-12 | LOW | recovery snapshot survives Save → stale banner next boot | OPEN — OBSERVATION (mechanism located) |
| D-13 | MEDIUM | op palette not refetched after model load (mount + build only) | OPEN — SOURCE LOCATED (journey surface; batch scope) |
| D-14 | MEDIUM* | approved feature + authorship not persisted into project file (reopen = base) | OPEN — OBSERVATION (*scope question for product; record, do not claim) |

Fix-batch verification at time of writing: desktop unit **775/775** (91 files,
`tsc -b` exit 0), kernel lib **721/721**, kernel cloud-http **739/739**, workspace
`cargo test --workspace` **842/842**.
"No defect is closed until the rebuilt installed app re-demonstrates it" still stands —
**D-06 and D-07 now meet that bar** (2026-09-25 journey re-demo); the rest remain open
or runtime-pending exactly as listed.

**Public Claim Matrix: NO CHANGE. Media ledger: NO CHANGE** (no new external claim
arises from filing defects; captures stay in `.evidence/gt4/` until catalogued).
