# ZylForge MR - Safe Phase 1 Plan

**Date:** 2026-08-18
**Status:** Planning only; no product source changes made
**Scope:** Honest Release 0.1 engineering workbench

## Evidence and Scope

This plan is grounded in:

- `docs/audit/AUTHORITATIVE_CONTINUATION_AUDIT.md`
- `docs/audit/SHELL_INTEGRATION_STATUS.md`
- `docs/architecture/FOUNDATION_REVIEW.md`
- `docs/architecture/ENGINEERING_CAPABILITY_MATRIX.md`
- `docs/architecture/STATE_ARCHITECTURE.md`

The requested `ARCHITECTURE_CONVERGENCE_PLAN.md` was not found in the repository. It must be supplied or created as a separate decision record before any plan item that depends on it is treated as authoritative.

The repository currently contains one confirmed working product foundation: Rust/OCCT geometry with isolated STEP ingestion. The React/Tauri shell builds and routes, but many surfaces are scaffolding. Phase 1 must preserve the kernel and reduce claims to verified behavior.

## Non-Negotiable Rules

1. Do not delete core architecture merely because its backend is incomplete.
2. Do not present a route, button, badge, or status as operational unless an end-to-end test proves it.
3. Keep planned capabilities discoverable only in documentation or an explicitly labelled roadmap view, not as executable product controls.
4. Preserve the Rust/OCCT and isolated-parser path unchanged until a focused change has tests and a rollback point.
5. Do not weaken or delete tests to make the build pass.
6. Do not commit secrets, generated binaries, browser profiles, screenshots, or build output without an explicit repository policy requiring them.

## Phase 0 - Recovery Gate

The requested backup branch and snapshot commit are currently blocked by workspace permissions: `.git` is read-only and the approval service rejected elevated Git access. No claim of a completed snapshot should be made until the following are executed successfully by an authorized environment:

```text
git switch -c backup/pre-recovery-snapshot
git add .
git diff --cached --stat
git commit -m "chore: pre-recovery snapshot of current uncommitted state"
git switch master
git status --short --branch
```

Before staging, inspect the staged file list and exclude secrets, credentials, generated browser profiles, temporary screenshots, and build artifacts unless the repository explicitly tracks them. The user-requested `git add .` should not override this safety check.

## Phase 1A - Runtime Capability Inventory

Create a machine-readable inventory mapping every visible control to its implementation boundary:

| Surface | Required evidence | Release 0.1 decision |
|---|---|---|
| STEP loading | Tauri IPC + OCCT result + integration test | Keep visible |
| Geometry metrics | Real values rendered from IPC response | Keep visible |
| Kernel status | Actual IPC health check, not static copy | Keep visible only when verified |
| Face/edge selection | Entity IDs, hit testing, and measurement IPC | Hide until implemented |
| AI intent | Real provider/inference contract and tests | Hide; show offline state only |
| Cloud sync/collaboration | Backend transport and persistence tests | Remove controls |
| Education/institution operations | Durable backend and authorization tests | Remove operational controls |
| XR/immersive | Runtime and device integration | Keep out of Release 0.1 |

This inventory is the gate for every subsequent UI change.

## Phase 1B - Honesty Pass

### 1. Replace false operational affordances

Search `apps/desktop/src` for `COMING ONLINE`, `LIVE`, `PLANNED`, `FUTURE`, `MOCK`, `BACKEND_REQUIRED`, and `LOCAL DEMO PERSISTENCE`. Classify each occurrence by whether it is:

- an accurate status label;
- a visible control implying execution;
- documentation text;
- test fixture text.

Remove or hide only controls that imply unavailable functionality. Preserve accurate explanatory copy where it prevents user deception. Do not bulk-delete all status labels.

### 2. AI intent panel

The audit identifies current AI behavior as mock/rule-based. Until a real provider boundary exists:

- remove the executable AI intent controls from the Release 0.1 workbench;
- retain a non-interactive status element: `AI Intent Engine: Offline - awaiting real inference`;
- do not call or display mock confidence, mock parsed intent, or fabricated AI output;
- keep `nl_to_intent` behind an explicit development/test boundary until its contract is real and tested.

### 3. Preview and kernel status

The preview banner is valid in browser mode but must not be used as a permanent product state. Implement one capability probe:

- browser preview: show `Preview mode` and disable kernel actions;
- Tauri runtime with successful IPC probe: show `Kernel connected`;
- Tauri runtime with failed probe: show a truthful error and disable dependent actions.

The UI must never infer connectivity from build mode alone.

## Phase 1C - Local Authentication Decision

Do not replace the current authentication architecture with a hardcoded master password or a casually stored hash. The audit confirms localStorage authentication is not a security boundary, but the proposed `.auth` file and hardcoded default credential are also not production-grade authentication.

Before implementation, decide the Release 0.1 threat model:

1. **Demo-local mode:** clearly label auth as local demo identity and do not call it secure authentication.
2. **Local secured mode:** use OS credential storage or a platform secret/keychain integration, with Rust-owned session state and tests.

For either option:

- `AuthenticationContext` remains the sole React state owner;
- components must not write `zylforge-auth` directly;
- credentials and session material must not be persisted in browser localStorage;
- sign-in, sign-out, restart behavior, failure paths, and lockout policy require tests;
- server-side authorization is still required before claiming multi-user security.

## Phase 1D - Real Workbench Vertical Slice

Implement in this order, with a commit and tests after each slice:

1. Tauri health probe and truthful runtime status.
2. STEP load from the existing isolated parser.
3. Render a real geometry representation or an explicit non-renderable state. Do not label a metrics-only view as a 3D viewport.
4. Display volume, area, bounding box, center, face count, edge count, validity, and watertightness from the IPC response.
5. Add entity selection only after stable entity IDs and hit-testing exist in the backend.
6. Add face/edge measurement IPC and integration tests.
7. Add local project persistence only after its format, crash behavior, and recovery path are specified.

The known multi-solid limitation must be fixed or displayed explicitly before Release 0.1 claims general STEP support.

## Verification Gates

Every Phase 1 slice must pass:

- `npx tsc --noEmit`
- `npm run build`
- `npm test -- --run`
- `cargo test --workspace`
- runtime browser/Tauri verification for the changed path
- accessibility check for changed controls
- no new console errors or warnings
- `git diff --check`

Tests must prove behavior, not merely component presence. No test may be deleted because it exposes an implementation gap.

## Explicitly Deferred

The following remain outside Release 0.1 until real backends exist:

- cloud persistence and synchronization;
- collaboration and teams;
- education operations and institutional administration;
- licensing and seat management;
- production authentication and server authorization;
- real AI provider routing and inference;
- XR/immersive runtime;
- MCP marketplace/integration claims.

## Exit Criteria

Phase 1 is complete only when the user can reliably:

```text
Open the desktop app
-> observe truthful runtime status
-> load a supported STEP file
-> see real OCCT-derived geometry data
-> inspect only capabilities that are actually wired
-> save and reopen a documented local project
```

Anything outside that loop must be hidden, clearly deferred, or documented as unavailable.
