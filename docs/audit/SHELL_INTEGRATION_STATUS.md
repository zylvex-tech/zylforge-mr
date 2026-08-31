# SHELL INTEGRATION STATUS

**Date:** 2026-08-17
**Supersedes:** the "Actual routed screens (in code)" finding in `CURRENT_FORENSIC_AUDIT.md` and its Recommendations #1, #2, and #5.

This document records the resolution of the single most critical finding in the forensic audit: **the React application shell was disconnected from the active app**. The current source now mounts the routed React shell. Build/source verification confirms the route tree compiles; browser/Tauri interaction is still unverified. The full product backend and authentication capabilities are not connected merely because their screens are reachable.

---

## 1. What changed

| Before (audit state) | After (this change) |
|----------------------|---------------------|
| `index.html` loaded vanilla `main.ts`; no `#root` mount | `index.html` mounts `#root` and loads `/src/main.tsx` |
| React app unreachable | React app is the active routed application |
| Actual routed screens: 1 (`/` — inline HTML) | Routed React screens: **48+ routes** across auth, welcome, help, and the `/app/*` information architecture |
| TypeScript build FAILED (3 errors) | TypeScript build **PASSES** |
| React-vs-vanilla decided | Decided: **React shell is authoritative**; vanilla `main.ts` retired |
| Help components existed, not routed | All 17 Help screens are routed |
| Auth components existed, not routed | All 5 auth screens are routed |
| ApplicationMenu items were inert `<div>`s | Menu items navigate via router |

---

## 2. Verification results (re-run this session)

| Check | Result |
|-------|--------|
| `cd apps/desktop && npx tsc --noEmit` | PASS (0 errors) |
| `cd apps/desktop && npm run build` | PASS (tsc + vite, 86 modules) |
| `cargo test --workspace` | PASS (20/20) |

---

## 3. Corrected route inventory

### Shell
`/app` → `ApplicationShell` (menu bar, project switcher, navigation, experience mode switcher, notifications, status bar, Ctrl+K command palette).

### Adaptive experience discovery
- `/` → redirects to `/welcome`
- `/welcome` → `IntentDiscovery` (goal → experience → context, navigates to the right domain)

### Authentication
| Route | Screen |
|-------|--------|
| `/auth/signin` | SignIn |
| `/auth/signup` | SignUp |
| `/auth/forgot-password` | ForgotPassword |
| `/auth/sso` | SSOConfiguration |
| `/auth/verify-email` | EmailVerification |

### Help (17 screens, all routed)
`/help/tutorials`, `/help/learning`, `/help/user-guide`, `/help/manuals`, `/help/documentation`, `/help/api`, `/help/shortcuts`, `/help/commands`, `/help/ai-guide`, `/help/concepts`, `/help/education`, `/help/whats-new`, `/help/release-notes`, `/help/troubleshooting`, `/help/diagnostics`, `/help/report`, `/help/about`.

### Primary information architecture (inside shell)
- **Workspace** — `/app/workspace`
- **Projects** — `/app/projects`
- **Engineering** — `/app/engineering` plus `/app/engineering/cad|geometry|validation|analysis|manufacturing` (and `/app/engineering/workbench` = live OCCT workbench)
- **AI** — `/app/ai`, `/app/ai/assistant|agents|models`
- **Education** — `/app/education` plus courses/learning/assignments/labs/projects/grades
- **Institution** — `/app/institution` plus departments/lecturers/students/courses/classes/curriculum/assignments/assessments/licensing/analytics
- **Collaboration** — `/app/collaboration`, `/app/collaboration/teams`
- **XR / Immersive** — `/app/xr`
- **Integrations** — `/app/integrations`, `/app/integrations/mcp`
- **Administration** — `/app/admin`

---

## 4. Honest connection states

Unconnected domains render via the shared `DomainScreen` component, which lists each planned capability with an explicit status tag and no fabricated functionality:

- **LIVE** — real OCCT kernel integration (the Engineering Workbench and AI-intent mock).
- **COMING ONLINE** — UI reachable, backend not implemented.
- **PLANNED** — designed, not yet started.
- **FUTURE** — deliberately deferred (XR/immersive; Unreal is intentionally excluded for now).

Institutional registration/administration, licensing, student/lecturer portals, course management, and the assignment system remain **not implemented** and are presented as coming online — not as working features.

---

## 5. Remaining (unchanged) audit findings

These findings from the original forensic audit are intentionally left open and are outside the scope of this change:

1. **MCP vacuum** — Stitch / Figma / Playwright / GitHub not configured (15 Stitch skills blocked).
2. **Semantic token drift** — design system mandates tokens; the shell uses hard-coded classes in `styles.css` / `shell.css`.
3. **Registry drift** — the screen registry still overstates the runtime surface (this document is the authoritative runtime inventory).
4. **Untracked user work** — 50+ untracked files remain uncommitted; no destructive git operations were performed.

---

## 6. Superseded recommendations

| Original recommendation | Status |
|-------------------------|--------|
| #1 Fix TypeScript build errors | DONE (3 errors fixed) |
| #2 Decide React-vs-vanilla strategy | DONE (React shell is authoritative) |
| #5 Wire Help screens and core routes into router | DONE (Help + full `/app/*` IA routed) |
| #3 Update stale audit docs | DONE (this document) |
| #4 Configure Stitch or Playwright MCP | OUT OF SCOPE (no MCP credentials/configuration available to this run) |