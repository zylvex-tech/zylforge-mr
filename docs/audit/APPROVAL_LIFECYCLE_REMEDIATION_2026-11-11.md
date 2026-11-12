# Native Approval Lifecycle Integrity Remediation — 2026-11-11

Remediation authorized 2026-11-11; implementation and verification executed
2026-11-11 → 2026-11-12. Follows `COPILOT_READINESS_AUDIT_2026-11-11.md`
(Defect D-19 / approval-chain findings, §7 and §15).

**Evidence classification used throughout** — every claim carries one of:

- **[SOURCE]** — verified by reading the source in this working tree.
- **[TEST]** — verified by an automated test that actually ran, in this session,
  with the exit code / counts quoted.
- **[RUNTIME]** — verified by running the packaged or running desktop app.
  **Nothing in this report is [RUNTIME].**
- **[NOT VERIFIED]** — stated as unproven on purpose.

---

## 1. Scope, authorization, and rules of engagement

Authorized work: replace the *pretend* approval chain with a genuine native
two-stage (planned → approved → executed) lifecycle so AI-proposed geometry can
only be built after an explicit native human approval bound to the exact plan;
make telemetry honest; scope export authorization; give the renderer
Approve/Reject UX; add automated tests; and produce this report.

Explicitly out of scope / prohibited, and observed:

- No commit, push, merge, or remote-branch operation was performed. **[SOURCE]**
  (working tree still dirty at report time: 48 modified + 12 untracked = 60
  `git status --short` entries; this remediation's own untracked files are
  `crates/kernel/src/plan/ledger.rs`,
  `apps/desktop/src/components/ai/ToolCallCard.test.tsx`, and this report).
- All pre-existing uncommitted user work was preserved untouched:
  `SettingsScreen.tsx`, `stt.ts`, `stt.test.ts.new`, `gen_gateway_key.rs`,
  `production/*`, `_audit_tmp/`, and the pre-existing `commands/ai.rs`,
  `projects.rs`, `sketch.rs` style diffs. **[SOURCE]**
- The running desktop app was not killed, restarted, or driven. **[SOURCE]**
  (no app-process commands were issued in this session.)
- No mock anywhere simulates a *successful* native approval: every test that
  exercises approval either calls the real ledger (Rust) or asserts that the
  native `approve_operation_plan` command was invoked and its real return value
  consumed (renderer). **[SOURCE]**, **[TEST]**

Deferred by earlier authorization (unchanged, still PROPOSED): Stage 1-2
`CapabilityCatalog`, Stage 3 tool-result follow-up loop (G-1), gaps G-3…G-6.

## 2. The defect, as found

**[SOURCE]** — all of the following were read from the pre-remediation tree:

1. `plan_geometry_operation` (native) planned **and authorized** in one step:
   the returned plan already carried a signed `ApprovalToken`. Planning was
   indistinguishable from approval.
2. `plan_modelling_operation` emitted `EventType::OperationApproved` at *plan
   time* — telemetry claimed a human approval that had never happened.
3. The renderer's only gate was client-side (a UI "approve" click); any caller
   holding a plan could invoke `execute_geometry_operation`. Nothing native
   recorded a human decision, so there was no way to reject a proposal, no
   replay protection, and no single-use semantics.
4. `export_geometry_operation` was gated only by token presence, with no
   relationship to any recorded decision.
5. UX: a multi-tool-call AI reply surfaced only its first tool call; the sidebar
   promised "approve it below" (D-19) while rendering no approval control.

## 3. Target architecture (as implemented)

```
Stage A  plan_*_operation           → kernel resolves + validates; ledger registers
                                      PENDING; no token exists; nothing executes
           │
Stage B  approve_operation_plan     → native human decision; ledger → APPROVED and
        / reject_operation_plan       issues the single HMAC token bound to that
           │                          exact plan  |  rejection → REJECTED (terminal)
Stage C  execute_geometry_operation → ledger validates decision + payload + token,
                                      atomically CONSUMES the authorization, then
                                      geometry runs in the isolated worker
Export   export_geometry_operation  → separate authorization scope: valid while
                                      APPROVED *or* CONSUMED; never consumes the
                                      execution authorization
```

- The ledger lives in the **kernel** (`crates/kernel/src/plan/ledger.rs`) and is
  held by the native layer behind a `Mutex` (`AppState.approval_ledger`). The
  renderer cannot reach it; it only ever sees plans. **[SOURCE]**
- Trusted-internal kernel callers (kernel tests, examples, model regeneration)
  keep the authorize-immediately API `plan_geometry_operation(request,
  authority)`; the Tauri command layer uses
  `plan_geometry_operation_unapproved` + ledger. **[SOURCE]**

## 4. Kernel changes

| Change | Evidence |
|---|---|
| New `PlanApprovalLedger`: `Pending → Approved → Consumed / Rejected`, TTL-bound proposals, integrity checks (payload hashes, plan id, HMAC via `ApprovalAuthority`), atomic `authorize_execution` (single-use), separate `authorize_export` | **[SOURCE]** `crates/kernel/src/plan/ledger.rs` |
| `plan_geometry_operation_unapproved(request)` — plan without authorizing; `plan_geometry_operation` retains trusted-internal auto-authorize with a "TRUSTED-INTERNAL USE ONLY" doc | **[SOURCE]** `crates/kernel/src/plan/mod.rs` |
| New `EventType` variants: `OperationPlanned`, `HumanApproved`, `AuthorizationIssued`, `HumanRejected`, `OperationFailed`; legacy `OperationApproved` kept for wire compatibility | **[SOURCE]** `crates/kernel/src/telemetry.rs` |
| Ledger semantics pinned by 11 kernel tests (see §10) + wire-name test for all six event names | **[TEST]** `cargo test -p zylforge-kernel --lib` → **1039 passed / 0 failed / 0 ignored**, `zf-kernel-approval.log` |

## 5. Native command layer (Tauri)

**[SOURCE]** `apps/desktop/src-tauri/src/commands/geometry.rs`,
`commands/startup.rs`, `main.rs`:

- `AppState` gains `approval_ledger: Mutex<PlanApprovalLedger>` (initialized in
  the state constructor and in the test constructor).
- `plan_geometry_operation` / `plan_modelling_operation`: plan **unapproved**,
  register `Pending`, emit `IntentReceived` + `OperationPlanned`; they never
  emit `OperationApproved` and never return a token.
- Three new commands: `approve_operation_plan` (emits `HumanApproved` then
  `AuthorizationIssued`), `reject_operation_plan` (emits `HumanRejected`),
  `operation_plan_status` (read-only lifecycle state). Registered in
  `generate_handler!` → **132 registered commands = 132 definitions**.
- `execute_geometry_operation` now gates through
  `execute_geometry_operation_gated(state, approved)` → ledger
  `authorize_execution` **before** any geometry/undo state is touched, emits
  `OperationStarted`/`OperationExecuted`/`OperationFailed`; defence-in-depth
  `verify_approved` still runs inside the inner function before the undo
  snapshot.
- `export_geometry_operation` gates through `authorize_export` (valid in
  `Approved | Consumed`, never consumes).
- IPC registry drift is machine-enforced: the W1-07 test asserts definitions ↔
  registration set equality both ways. **[TEST]** (part of the desktop suite,
  §11).

## 6. Renderer changes (the renderer is untrusted)

**[SOURCE]**, all under `apps/desktop/src/`:

- `domain/geometryOperation.ts` — `approval_token` is now
  `ApprovalToken | null`; a token, when present, must be fully bound to *that*
  plan or parsing fails; new `authorized` reducer action swaps the pending plan
  for the natively authorized one so execution/export carry the issued token.
- `services/ipcGeometryService.ts` — new `approveOperationPlan` /
  `rejectOperationPlan`; the service refuses to call execute without a parsed
  plan carrying a native token; `provenanceFromExecution` still refuses a
  tokenless plan.
- `domain/ai/useAiViewportBridge.ts` — new `planModelling`,
  `approveAndExecute` (Stage B then C), `reject`; `executeApprovedGoal` /
  `executeModellingOp` now plan → approve natively → execute.
- `components/engineering/ModellingPanel.tsx` — `readPlan` accepts Stage-A
  plans (`approval_token: null`) but rejects plans missing
  `plan_id`/`summary`/`operation` and rejects a token whose `plan_id` doesn't
  match; the approve handler calls `approve_operation_plan` first and executes
  only the returned authorized plan.
- `components/StepViewer.tsx` — approve → `authorized` dispatch → execute, so a
  later STEP export presents the token the ledger actually issued.
- `components/ai/ToolCallCard.tsx` — full state machine
  (`planning/pending/approving/built/rejected/failed/unsupported`), a
  synchronous single-shot `decidedRef` guard (one card = one decision), bridge
  held in a ref so the mount-time planning effect never re-runs/cancels, and
  stage-accurate honest failure text (plan / approve / reject / execute).
- `domain/ai/chatStore.ts` + `components/ai/AiEngineer.tsx` +
  `components/AIContextSidebar.tsx` — every tool call in a reply gets its own
  approval card (`toolCalls` array; legacy `toolCall` = first entry).

**No renderer path mints, verifies, or trusts an approval** — approval and
rejection only happen through native commands. **[SOURCE]**, **[TEST]** (§10).

## 7. Telemetry honesty

**[SOURCE]** + **[TEST]**:

| Situation | Before | After |
|---|---|---|
| Plan resolved | `OperationApproved` (false) | `OperationPlanned` |
| Human approved (native) | — | `HumanApproved` + `AuthorizationIssued` |
| Human rejected | — | `HumanRejected` |
| Execution started / finished | — | `OperationStarted` / `OperationExecuted` |
| Authorized but worker failed | — | `OperationFailed` (authorization stays spent) |

Wire names are snake_case; `operation_approved` remains a valid serialized name
for legacy consumers, pinned by
`new_lifecycle_events_serialize_with_their_stable_wire_names`. **[TEST]**
No consumer matches `EventType` exhaustively (the `match` in `commands/ai.rs`
is over `StreamEvent`; no frontend switch over telemetry wire names), so the
new variants break nothing. **[SOURCE]**

## 8. Export authorization scope

Design decision (made from source evidence, not invented): the execute-then-export
workflow must keep working, and export must never be a back door to execution.

- `authorize_export` accepts `Approved` **or** `Consumed`, never `Pending`,
  never `Rejected`, requires payload match + unexpired token, and does **not**
  mutate state — so export can never consume execution authorization, and
  execution can never be replayed via export. **[SOURCE]**, **[TEST]**
  (`execution_authorization_is_single_use_and_export_stays_available`,
  `pending_plans_cannot_be_exported`, `rejection_is_terminal_and_rejected_plans_cannot_run_or_export`).

## 9. Multi-tool-call approval surfacing (D-19 closure)

**[SOURCE]**, **[TEST]**: replies with several tool calls now render one
`ToolCallCard` per call in both the AI Engineer route and the sidebar, and the
sidebar's "approve it below" promise is fulfilled by a real
`Approve & build` / `Reject` control pair that is disabled until the native
plan exists — with an assertion that planning alone invoked neither
`approve_operation_plan` nor `execute_geometry_operation`.

## 10. Automated tests added or updated

| Suite | Tests | What they pin |
|---|---|---|
| `crates/kernel/src/plan/ledger.rs` (new) | 11 | pending→approved flow issues the only token; determinism + duplicate refusal; **concurrent execution attempts cannot both succeed**; single-use consumption with export still available; expiry; modified payload refused with valid token; only registered pending plans approve; pending cannot export; rejection terminal; cross-plan token refused; plans with tokens cannot be registered (integrity checked) |
| `crates/kernel/src/telemetry.rs` | +1 | stable wire names of all five new events + legacy `operation_approved` |
| `src-tauri/src/main.rs` tests (new) | 3 | `execute_geometry_operation_gated`: never-approved plan refused with `PLAN_NOT_APPROVED` and **builds nothing / captures no undo frame**; approved payload runs once then replay refused with `PLAN_ALREADY_EXECUTED`; rejected plan refused with `PLAN_REJECTED` **even when the payload carries a genuinely signed token** |
| `src/components/ai/ToolCallCard.test.tsx` (new) | 7 | plans natively on mount and executes nothing; Approve calls native approval *before* execution and passes the issued token; Reject is terminal; double-click = exactly one approval + one execution; unsupported tool call surfaced honestly; modelling op planned via `plan_modelling_operation` with its `op` tag; failed native approval reported honestly with nothing executed |
| `ModellingPanel.test.tsx` (updated) | 38 | Stage-A plan with `approval_token: null` is reviewable but not executed; approve goes through `approve_operation_plan` before `execute_geometry_operation`; incomplete plan refused ("no operation to approve"); fixtures now model the real Stage-A/Stage-B contract |
| `AIContextSidebar.test.tsx` (updated) | 8 | D-19 surface: `Approve & build` + `Reject` enabled only after the native plan; planning never approves/executes |
| `chatStore.test.ts` (updated) | 39 | every tool call survives into `toolCalls` (one card each) |
| `geometryOperation.test.ts` (updated) | — | Stage-A plan parses with `null` token; provenance still refuses a tokenless execution |

## 11. Verification ledger

Commands actually run in this session (never claimed otherwise):

| Check | Result | Class |
|---|---|---|
| `cargo check -p zylforge-desktop` | exit 0 (1m36s) | [TEST] |
| `cargo test -p zylforge-kernel --lib` | **1039 passed / 0 failed / 0 ignored** (`zf-kernel-approval.log`) | [TEST] |
| `cargo test -p zylforge-desktop -- --test-threads=1` | **123 passed / 0 failed / 0 ignored** (`zf-desktop-test4.log`, includes the W1-07 132↔132 registry test and the 3 new gate tests) | [TEST] |
| `npx tsc --noEmit` (= `npm run lint` in `apps/desktop`) | exit 0 | [TEST] |
| `npm run build` (`apps/desktop`: `tsc` + `vite build`) | exit 0, bundle built in 1m26s | [TEST] |
| `npx vitest run` (full frontend suite) | **144 files, 1269 passed + 1 skipped, 0 failed** (exit 0; run in this session immediately before this report was written) | [TEST] |
| `python scripts/capability_drift_check.py` | exit 0 — kernel/daemon/MCP = 39 ops, worker 32/32 | [TEST] |
| `python scripts/registry_check.py` | exit 0 — 354 rows, 0 malformed | [TEST] |
| `rustfmt --edition 2021 --check crates/kernel/src/plan/ledger.rs` | exit 0 (new file is fmt-clean; the five pre-existing non-fmt-clean files were restored to HEAD and carry only my functional edits — no repo-wide `cargo fmt` was run) | [TEST] |
| IPC command count | 132 definitions = 132 `generate_handler!` entries (the raw-grep 137 includes 5 string literals inside the tests module) | [SOURCE] + [TEST] (W1-07) |
| Packaged/running app exercise of approve → build → export | **not run** — evidence gate: no [RUNTIME] claim is made | [NOT VERIFIED] |

## 12. Documentation reconciliation

**[SOURCE]**:

- `apps/desktop/src/docs/help/documentation/api.md` — 129 → **132** commands;
  the three new commands documented with their exact semantics.
- `docs/architecture/PLATFORM_ARCHITECTURE.md`, `docs/architecture/MODELLING_CAPABILITY_MATRIX.md`
  — IPC counts corrected to 132; the capability-matrix evidence cell now states
  the *method* (list parse + W1-07 set-equality test) instead of a raw grep that
  also matches test-module string literals.
- `apps/desktop/src/docs/help/api/zylforge-api.md` — new commands added.

## 13. Deliberate design decisions (and why)

1. **Authorization is consumed *before* geometry is built.** A worker failure
   therefore requires re-plan + re-approve. Chosen deliberately: it is the only
   ordering that makes replay impossible under concurrency (proved by
   `concurrent_execution_attempts_cannot_both_succeed`), and it fails closed.
2. **Export is a separate scope, valid while Approved *or* Consumed.** Preserves
   the real execute-then-export workflow without letting export grant or spend
   execution rights.
3. **Legacy `OperationApproved` wire name retained** for telemetry consumers,
   while no new code path emits it — wire compatibility without continued
   dishonesty.
4. **Trusted-internal kernel API kept** (`plan_geometry_operation` with
   authority) for kernel tests/examples/regeneration; the command layer is
   switched to the unapproved planner. Smallest coherent change.
5. **Rust formatting:** `rustfmt` on the five legacy files churned unrelated
   pre-existing code (all five were already non-fmt-clean at HEAD). Those files
   were restored to HEAD and only functional edits re-applied — the five touched
   Rust files now diff at **294 insertions / 17 deletions** (functional command
   and gate code plus the three new native gate tests) alongside the new
   `ledger.rs` (611 lines). **Repo-wide `cargo fmt` must not be run on this tree.**

## 14. Remaining limitations / explicitly unverified

1. **No runtime/GUI verification [NOT VERIFIED].** The approval flow has been
   exercised by automated tests at the kernel, native-command, and renderer
   levels, but *not* by driving the packaged app (evidence gate; the running app
   was not disturbed). A human clicking Approve in the shipped UI, and a real
   STEP export after a real build, remain to be demonstrated in the running app.
2. **Renderer tests use mocked native responses** for the approve→execute
   sequence (the Tauri IPC layer cannot run under vitest). Honesty is preserved
   by asserting *which* commands were called and in what order; the ledger's
   real semantics are covered by the Rust tests. This boundary is stated here
   rather than glossed: renderer green ≠ native approval proven — the native
   proof is §11's Rust rows.
3. **Nothing is committed.** All of the above is uncommitted working-tree state;
   commit/push was explicitly reserved for separate authorization.
4. **Concurrent-session caveat:** the working tree contains other uncommitted
   work (§1); test results are results *of the whole tree as found*, not of this
   remediation's files alone.
5. **Deferred items unchanged** (still PROPOSED, out of scope): G-1
   tool-result follow-up loop, `CapabilityCatalog` stages 1-2, G-3/G-4/G-5/G-6.
6. **Plan TTL** is enforced from wall-clock `unix_now()`; system clock jumps
   backward could extend a review window. Accepted for now (documented in
   `ledger.rs`), noted as a hardening item.
