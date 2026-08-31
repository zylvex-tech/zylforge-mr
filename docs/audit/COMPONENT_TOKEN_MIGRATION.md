# Component Semantic-Token Migration

**Date:** 2026-08-17
**Phase:** Component semantic-token migration + browser/accessibility gate (continuation)

## Scope

Migrated the active shared shell styling without redesigning layout or behavior.

The requested components are styled through `styles.css` and `shell.css`:

1. ApplicationShell
2. MainNavigation
3. ApplicationMenu
4. CommandPalette
5. StatusBar
6. ProjectSwitcher
7. WorkspaceSwitcher

## Migration status

| Component | Status | Evidence |
|---|---|---|
| ApplicationShell | MIGRATED | shell/header/action surfaces use `--zf-*` roles |
| MainNavigation | MIGRATED | nav surfaces/focus/active use `--zf-*` roles |
| ApplicationMenu | MIGRATED | menu surfaces, text, borders, focus use `--zf-*` roles |
| CommandPalette | MIGRATED | modal/input/result surfaces use `--zf-*` roles |
| StatusBar | MIGRATED | surface/border/text use `--zf-*` roles |
| ProjectSwitcher | MIGRATED | button + `guest-mode` + `workspace-icon` states use `--zf-*` roles |
| WorkspaceSwitcher | MIGRATED (this continuation) | full modal now has `--zf-*` styles in `shell.css` |

### Continuation fix (2026-08-17)

The prior report marked `ProjectSwitcher` and `WorkspaceSwitcher` as
"MIGRATED ACTIVE STYLES" while a targeted re-audit found that:

- `.workspace-switcher*` modal classes had **no** active styles in
  `styles.css`/`shell.css` — the only definitions lived in the unimported
  `WorkspaceSwitcher.css`, so the rendered modal was unstyled.
- `.project-switcher-button.guest-mode` and
  `.project-switcher-button .workspace-icon` had no active styles.

Semantic-token styles for both were added to `shell.css`. The unimported
`WorkspaceSwitcher.css` and `ProjectSwitcher.css` remain untouched (dead in
the active path).

## Semantic mappings used

| Legacy purpose | Semantic token |
|---|---|
| Application background | `--zf-surface-app` |
| Panel/background | `--zf-surface-panel` |
| Raised/hover panel | `--zf-surface-panel-raised` |
| Input surface | `--zf-surface-input` |
| Primary text | `--zf-text-primary` |
| Secondary/muted text | `--zf-text-muted` |
| Disabled text | `--zf-text-disabled` |
| Default border | `--zf-border-default` |
| Strong border | `--zf-border-strong` |
| Focus border | `--zf-border-focus` |
| Accent/action/focus | `--zf-accent` / `--zf-focus-ring` |
| Accent hover | `--zf-accent-hover` |
| Accent contrast text | `--zf-accent-contrast` |
| Accent muted fill | `--zf-accent-muted` |
| Selection / active fill | `--zf-selection` |
| Hover fill | `--zf-hover` |
| Disabled fill | `--zf-disabled` |
| Success/live | `--zf-status-success` |
| Warning/coming online | `--zf-status-warning` |
| Error/invalid | `--zf-status-error` |
| Info | `--zf-status-info` |
| Warning contrast | `--zf-status-warning-contrast` |
| Overlay shadows | `--zf-shadow-overlay` |

## Compatibility aliases

The aliases remain declared in `styles.css`:

```css
--bg
--panel
--panel-2
--border
--border-strong
--text
--text-dim
--accent
--accent-dim
--ok
--err
--warn
```

Targeted active-shell search found **no** remaining `var(--bg)` /
`var(--panel)` / `var(--text)` / `var(--accent)` (and related alias)
consumers in `styles.css` or `shell.css`.

They remain because `apps/desktop/src/main.ts` is an explicitly deferred
legacy runtime. The file is not imported by the active
`index.html → main.tsx` path and is reserved for a separate retirement
decision.

## Remaining hard-coded CSS

The active shared styles (`styles.css`, `shell.css`) contain:

- `:root` token-definition values (expected).
- overlay scrim `rgba(0, 0, 0, 0.5)` (intentional semantic exception).

Separate **unimported** legacy component CSS files still contain hard-coded
purple/indigo brand values (`#667eea`, `#764ba2`, `#1a1a2e`, `#2a2a4e`,
`#3a3a5e`, `#a0a0ff`), including:

```text
apps/desktop/src/components/ProjectSwitcher.css
apps/desktop/src/components/WorkspaceSwitcher.css
apps/desktop/src/components/SignIn.css
apps/desktop/src/components/SignUp.css
apps/desktop/src/components/ForgotPassword.css
apps/desktop/src/components/EmailVerification.css
apps/desktop/src/components/SSOConfiguration.css
apps/desktop/src/components/GuestNavigation.css
apps/desktop/src/components/ExperienceAdaptedButton.css
apps/desktop/src/components/ExperienceModeSwitcher.css
apps/desktop/src/components/IntentDiscovery.css
```

These are **dead in the active application path** (no component imports CSS
files; only `main.tsx` imports `styles.css` + `shell.css`). Their retirement
or migration should be handled explicitly rather than silently deleted.

## Functional scope

No routing, IPC, OCCT, authentication scaffolding, education scaffolding, or
lifecycle labels were changed.