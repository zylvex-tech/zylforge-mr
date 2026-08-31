# ZylForge MR — Theme System

**Date:** 2026-08-17  
**Status:** PHASE 3 FOUNDATION IMPLEMENTED; full visual redesign not implemented

## Theme IDs

The authoritative theme type is `ThemeId` in:

```text
apps/desktop/src/domain/theme.ts
```

Exactly six IDs exist:

```text
core
arctic
blueprint
graphite
aurora
light
```

Display metadata is defined once in `THEME_METADATA`.

## ThemeProvider

The authoritative provider is:

```text
apps/desktop/src/contexts/ThemeContext.tsx
```

It owns only:

- current theme
- theme selection
- theme persistence
- application of semantic CSS variables

It does not own:

- authentication
- experience
- role
- workspace
- capability
- institutional context
- authorization

The provider is composed at the application root and the shell consumes it through `ThemeSelector`.

## Persistence

The current local preference key remains:

```text
zf-theme
```

The provider:

1. Reads the key on initialization.
2. Falls back to `core` for an invalid/missing value.
3. Applies the selected theme to `document.documentElement`.
4. Writes the selected theme back to the same key.
5. Sets `color-scheme` to light only for the Light theme.

Theme persistence is local preference state, not security state.

## Semantic token architecture

Semantic tokens are defined in `THEME_TOKENS` and applied by `ThemeProvider`.

The token categories are:

- Surface
- Text
- Border
- Accent
- Status
- Interaction
- Engineering lifecycle/status

Examples:

```css
--zf-surface-app
--zf-surface-panel
--zf-surface-panel-raised
--zf-surface-panel-sunken
--zf-surface-overlay
--zf-surface-input

--zf-text-primary
--zf-text-secondary
--zf-text-muted
--zf-text-disabled
--zf-text-inverse

--zf-border-subtle
--zf-border-default
--zf-border-strong
--zf-border-focus

--zf-accent
--zf-accent-hover
--zf-accent-active
--zf-accent-muted
--zf-accent-contrast

--zf-status-success
--zf-status-warning
--zf-status-error
--zf-status-info
--zf-status-neutral
```

Engineering status tokens include:

```css
--zf-engineering-valid
--zf-engineering-invalid
--zf-engineering-warning
--zf-engineering-unverified
--zf-engineering-live
--zf-engineering-coming-online
--zf-engineering-planned
--zf-engineering-future
```

## CSS migration strategy

`styles.css` now defines the semantic token fallback values for ZylForge Core and maps the old short variables to semantic roles:

```css
--bg       -> --zf-surface-app
--panel    -> --zf-surface-panel
--panel-2  -> --zf-surface-panel-raised
--text     -> --zf-text-primary
--text-dim -> --zf-text-muted
--accent   -> --zf-accent
```

These aliases are temporary compatibility seams. They allow the existing UI to remain stable while components migrate gradually. This was intentionally not a blind global replacement.

The component-specific hard-coded color inventory remains open for later controlled migration.

## Theme characteristics

| Theme | Character |
|---|---|
| Core | Default dark cyan-forward ZylForge engineering identity |
| Arctic | Cool, clear, high-contrast technical workspace |
| Blueprint | Structured technical drawing influence |
| Graphite | Restrained industrial engineering environment |
| Aurora | Modern research/AI accent treatment without excessive effects |
| Light | Bright, clear education/documentation/presentation theme |

## Independence rules

Theme selection must not alter:

```text
experience
role
capability
workspace
institutional context
authentication
authorization
routing
```

The theme provider has no access to those state domains. The focused tests preserve this separation and verify theme changes do not mutate representative values from those domains.

## Accessibility

The foundation includes semantic focus, selection, disabled, status, and engineering-state tokens. The theme selector is a native keyboard-accessible `<select>` with a visible swatch and focus outline.

Still required in a future browser/accessibility pass:

- WCAG contrast validation for every component/theme combination.
- Browser keyboard traversal.
- Screen-reader validation.
- Non-color-only validation/status review.
- Visual regression across all six themes.

## Tests

Committed tests:

```text
apps/desktop/src/domain/theme.test.tsx
```

They verify:

- exact six-theme vocabulary
- Core identity values
- required-token completeness for all themes
- state independence
- local persistence
- restoration after remount
- document-root token application

## Scope boundary

This phase does not implement:

- a full visual redesign
- a new command-center layout
- education backend behavior
- XR behavior
- authentication/security changes
- duplicate vanilla-runtime retirement
- browser visual QA

Those remain separate batches.
