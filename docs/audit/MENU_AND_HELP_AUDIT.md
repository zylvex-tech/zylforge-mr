# ZylForge Menu and Help Audit

**Date:** 2026-08-17  
**Authority:** `AUTHORITATIVE_CONTINUATION_AUDIT.md`

## Top-level menus

`apps/desktop/src/components/ApplicationMenu.tsx` contains all required menus:

```text
File, Edit, Selection, View, Go, Run, Tools, Window, Help
```

## Status

- Router navigation items are defined for primary destinations.
- Operational commands are mostly `PLANNED` or `BACKEND_REQUIRED`.
- Command Palette opens and navigates, but its search input does not filter commands.
- Browser click verification was not completed because Chrome requested interactive remote-debugging approval.

## Help routes

`App.tsx` imports and routes 17 Help components:

- Tutorials
- Learning Center
- User Guide
- Engineering Manuals
- Documentation
- API Documentation
- Keyboard Shortcuts
- Command Reference
- AI Assistant Guide
- Engineering Concepts
- Education Guide
- What's New
- Release Notes
- Troubleshooting
- Diagnostics
- Report Problem
- About

Status: **SCAFFOLD / SOURCE-ROUTED; runtime interaction NOT VERIFIED**.

## Open issue

`SignUp.tsx` links to `/help/terms` and `/help/privacy`, but those routes are not declared in `App.tsx`.
