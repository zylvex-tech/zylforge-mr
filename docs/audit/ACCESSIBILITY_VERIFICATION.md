# Accessibility Verification

**Date:** 2026-08-17
**Scope:** Static inspection after active shell semantic-token migration

## Classification summary

| Area | Classification | Evidence |
|---|---|---|
| Theme selector label | PASS | native `<select aria-label="Theme">` |
| Theme selector keyboard reachability | PASS SOURCE | native select; rendered browser not run |
| Application shell brand label | PASS | `aria-label="ZylForge home"` |
| Primary navigation label | PASS | `nav aria-label="Primary"` |
| Application menu label | PASS | `nav aria-label="Application menu"` |
| Command palette dialog label | PASS SOURCE | `role="dialog"`, `aria-modal`, label |
| Command palette focus trap | WARNING | no trap/focus restoration verified |
| Form labels | PASS SOURCE | auth, workspace, and workbench labels found |
| Workspace switcher form labels | PASS SOURCE | `label htmlFor="workspaceName"` / `workspaceType` |
| Workbench tabs | PASS SOURCE | tablist/tab/tabpanel relationships present |
| Workbench meter | PASS SOURCE | meter values and label present |
| Focus visibility | PASS SOURCE | `:focus-visible` rules and semantic `--zf-focus-ring` token |
| Workspace switcher close button | WARNING | text-only `✕` without `aria-label` |
| Command palette input label | WARNING | placeholder-only, no explicit label |
| Status communication | WARNING | status colors tokenized, full non-color review pending |
| Menu keyboard navigation | WARNING | menu triggers lack `aria-haspopup`/`aria-expanded`; hover CSS drives dropdown visibility |
| Screen-reader behavior | BLOCKED | no screen-reader run |
| WCAG contrast | BLOCKED | no automated contrast/browser audit available |
| Reduced motion | PARTIAL | reduced-motion rule exists in styles; complete theme review pending |

## Important limitations

This is static source inspection only. It does not prove:

- actual keyboard traversal
- actual focus order
- screen-reader output
- WCAG AA/AAA compliance for every theme/component combination
- browser rendering behavior
- color-blind usability

## Findings requiring future work

1. Add explicit menu semantics and keyboard-open/close behavior.
2. Add focus trapping/restoration for the command palette.
3. Add an accessible name for the workspace-switcher close button.
4. Add an explicit label to the command palette search input.
5. Add automated contrast checks for all six token sets and rendered component pairs.
6. Review lifecycle/status indicators for non-color alternatives.
7. Run browser accessibility tooling when Playwright or equivalent is available.

No claim of WCAG compliance is made.