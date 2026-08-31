# Phase Theme Migration Report

**Date:** 2026-08-17
**Phase:** Component semantic-token migration + browser/accessibility verification

## Files changed (this continuation)

### Product source

```text
apps/desktop/src/shell.css   (added semantic-token WorkspaceSwitcher modal styles
                              + ProjectSwitcher guest-mode/workspace-icon states)
```

### Tests

```text
apps/desktop/src/domain/theme.test.tsx   (added THEME != CAPABILITY independence test)
```

### Documentation (rewritten)

```text
docs/audit/COMPONENT_TOKEN_MIGRATION.md
docs/audit/ACCESSIBILITY_VERIFICATION.md
docs/audit/BROWSER_THEME_VERIFICATION.md
docs/audit/PHASE_THEME_MIGRATION_REPORT.md
```

## Components migrated

The active shared styling for all seven requested components now resolves to
`--zf-*` semantic tokens:

1. ApplicationShell
2. MainNavigation
3. ApplicationMenu
4. CommandPalette
5. StatusBar
6. ProjectSwitcher
7. WorkspaceSwitcher

## Tokens migrated

Migrated active consumers to semantic roles for:

- surfaces / raised surfaces / input surfaces
- primary / secondary / muted / disabled text
- default / strong / focus borders
- accent / hover / active / muted / contrast
- selection / hover / disabled fills
- status success / warning / error / info / neutral
- engineering status states
- overlay shadows

No active `var(--bg)`, `var(--panel)`, `var(--panel-2)`, `var(--text)`,
`var(--text-dim)`, `var(--border)`, `var(--border-strong)`, `var(--accent)`,
`var(--accent-dim)`, `var(--ok)`, `var(--err)`, or `var(--warn)` consumers
remain in `styles.css` or `shell.css`.

## Compatibility aliases remaining

The aliases remain declared in `styles.css` for the explicitly deferred
legacy `apps/desktop/src/main.ts` runtime.

They were not deleted because legacy-runtime retirement is out of scope for
this phase.

## Tests executed

```text
npx tsc --noEmit
npm run build
npm test
cargo test --workspace
git diff --check
```

## Test results

```text
TypeScript: exit 0
Vite build: passed; 94 modules transformed
Frontend tests: 2 files, 20 tests passed, 0 failed
Rust workspace: 20 passed, 0 failed
git diff --check: passed (exit 0)
```

Vitest emitted Vite/esbuild deprecation warnings. They did not fail the suite.

## Verification classification

| Item | Classification |
|---|---|
| Legacy alias tokens (`--bg`/`--panel`/`--text`/`--accent`) removed from active shell | VERIFIED |
| Seven shell components use semantic tokens (active path) | VERIFIED (static source) |
| Theme persistence across remount | VERIFIED (unit test) |
| Document-root token application | VERIFIED (unit test) |
| THEME != EXPERIENCE/ROLE/CAPABILITY/WORKSPACE/INSTITUTIONAL/AUTH | VERIFIED (static + unit tests) |
| Full frontend test suite | VERIFIED (20/20) |
| Production build | VERIFIED |
| Rust workspace tests | VERIFIED (20/20) |
| Whitespace hygiene (`git diff --check`) | VERIFIED |
| Theme selector renders all six themes in a real browser | BLOCKED |
| Browser persistence after real reload | BLOCKED |
| `/welcome → theme → experience → role/context → workspace` browser flow | BLOCKED |
| Help/menu interaction in browser | BLOCKED |
| WCAG contrast / screen-reader behavior | BLOCKED |

## Browser verification status

```text
BLOCKED
```

Playwright is not installed/verified. No browser or browser-automation MCP is
connected. TestSprite has no configured project/target.

No browser verification claim is made.

## Accessibility status

Static inspection found:

- PASS: theme selector label/native keyboard control.
- PASS: shell/navigation labels.
- PASS: workspace/auth/workbench form labels.
- PASS: workbench tab/meter semantics.
- PASS: `:focus-visible` CSS using semantic `--zf-focus-ring`.
- WARNING: application menu lacks full `aria-haspopup`/`aria-expanded` keyboard behavior.
- WARNING: command palette focus trapping/restoration not verified; input is placeholder-only.
- WARNING: workspace-switcher close button is text-only `✕` without an accessible name.
- BLOCKED: WCAG contrast and screen-reader execution.

No WCAG compliance claim is made.

## MCP/tool status

| Tool | Status |
|---|---|
| Filesystem/terminal | CONNECTED in current session |
| Git | CONNECTED in current session |
| Web/browser | NONE CONNECTED |
| Stitch | NOT CONNECTED (skills present, MCP absent) |
| Figma | NOT CONNECTED |
| Playwright | NOT FOUND / UNVERIFIED |
| TestSprite | NO PROJECT/TARGET (CLI skills present) |
| GitHub | NOT VERIFIED THIS SESSION |

ZylForge project-local skills are available (15 `SKILL.md` files under
`.cline/skills/`). A skill file existing is not evidence of a connected MCP.

No external design or browser MCP was used.

## Remaining risks

1. Browser behavior is not verified.
2. Full contrast/accessibility behavior is not verified.
3. Hard-coded purple/indigo colors remain in unimported legacy component CSS.
4. Compatibility aliases remain for `main.ts`.
5. The application menu's keyboard semantics are incomplete.
6. Command palette lacks focus trap/restoration and an explicit input label.
7. Auth/authorization remain demo/localStorage scaffolding.
8. TestSprite cannot run without a project and target environment.

## Next recommended phase

**Adaptive First Interaction** (Intent → Experience → Role/Context →
Organisation Type → Workspace), preserving these invariants:

- USER != ORGANISATION
- USER != WORKSPACE
- USER != ROLE
- USER != CAPABILITY
- USER != EXPERIENCE
- THEME != EXPERIENCE
- THEME != ROLE
- THEME != CAPABILITY
- THEME != WORKSPACE
- THEME != INSTITUTIONAL_CONTEXT
- THEME != AUTHORIZATION