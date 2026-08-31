# Runtime Stabilization — Menu & Navigation Truth Pass

**Date:** 2026-08-25
**Branch:** `codex/zylforge-engineering-core`
**Scope:** Demonstrated-runtime-defect repair only. No new product capabilities, no
architecture redesign, OCCT workbench preserved. Stops at the runtime-stabilization gate.

## Demonstrated defect (evidence)
User-reported symptom: application menus "not responding / effectively dead" on several
screens. Root cause traced in source (read-only) to the command-bus subscription topology:

- `dispatchCommand` → `emit` iterated listeners and **silently returned nothing** when no
  handler matched the event kind (`commandBus.ts`) — no error, no feedback.
- The always-mounted `ApplicationShell` subscribes only to `ui:*` + `window:*`
  (`ApplicationShell.tsx`).
- 14 command kinds (`viewport:*`, `selection:*`, `edit:undo/redo`, `geometry:*`,
  `project:*`) are subscribed **only inside `StepViewer`**, which mounts on
  `/app/engineering` (Command Center embeds `<StepViewer autoLoadSample/>`) and
  `/app/engineering/workbench`.
- `edit:cut` / `edit:copy` / `edit:paste` had **no subscriber anywhere**.

Consequence: on screens that don't mount `StepViewer`, those menu items dispatched into the
void — appearing "dead."

## Repair (smallest, architecture-consistent)
- **Command bus** now tracks a per-kind active-handler count (`handlerCounts`, reactive) and
  `dispatchCommand` **returns whether a handler ran** — never a silent no-op. Added
  `isCommandActive(kind)`. Existing listener/`emit`/`subscribe` API preserved.
- **Application menu** disables any `kind:"command"` item whose handler is not currently
  mounted (title: "Not available in this context"); `navigate` / command-palette items remain
  always available. Disabled items do not dispatch.
- **`edit:cut/copy/paste`** now render **disabled** everywhere (no handler exists) rather than
  looking actionable — honest until a real document/selection model backs them.

## Findings that required NO change (verified, not assumed)
- **Engineering navigation is acceptable.** `/app/engineering` → `EngineeringCommandCenter`
  which embeds the **live** `<StepViewer autoLoadSample/>` and links to
  `/app/engineering/workbench`; it is an honest gateway, not an empty scaffold. Not repointed.
- **Workspace / Projects screens are honestly labeled.** `WorkspaceScreen` uses the real
  workspace context + recent-projects and "local / no cloud dependency" badges; no fabricated
  production claims. Left unchanged.

## Tests added / changed
- `commandBus.test.ts`: active-handler tracking, multi-handler counting, and
  `dispatchCommand` returning handled/unhandled. (existing behavior tests retained)
- `ApplicationMenu.test.tsx`: a context command renders **disabled** with no handler and
  **enabled** once a handler mounts.

## Verification (this pass)
- `npm run build` (tsc + vite): **0 errors**.
- `npm test` (Vitest): **55 files / 350 tests passed** (+5; no regressions).
- `cargo test --workspace`: unchanged by this pass (no Rust modified); last run **193/0**.

## Production truth (unchanged where unproven)
- The menu now behaves truthfully: no command silently no-ops; unavailable commands are
  visibly disabled. This is **UNIT-verified** (tests) — it is **NOT** promoted to RUNTIME
  VERIFIED. WebView2 click-through remains the user's verification step.
- Nothing here promotes any capability to LIVE on the basis of source/tests alone.

## Files changed
- `apps/desktop/src/domain/commandBus.ts`
- `apps/desktop/src/components/ApplicationMenu.tsx`
- `apps/desktop/src/domain/commandBus.test.ts`
- `apps/desktop/src/components/ApplicationMenu.test.tsx`
- `apps/desktop/src/industrial.css` (disabled-item style)
- `docs/audit/RUNTIME_STABILIZATION_MENU_TRUTH.md` (this file)

## Remaining runtime verification (user)
Run `npm.cmd run tauri dev` and confirm: off-workbench, Edit/Selection/View/Run command items
appear **disabled**; on Engineering / workbench they are **enabled** and act; Edit
Cut/Copy/Paste are disabled everywhere; Go/navigation items work globally.
