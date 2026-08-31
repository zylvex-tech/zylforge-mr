# UI BASELINE

> **Current authority (2026-08-17):** The current frontend entrypoint is React via `src/main.tsx`; this document's earlier vanilla-entrypoint claims are historical. Use `AUTHORITATIVE_CONTINUATION_AUDIT.md` for current verification status.

**Date:** 2026-08-17
**Repository:** C:\Projects\zylforge-mr

---

## 1. CURRENT APPLICATION ARCHITECTURE

| Layer | Technology | Status |
|-------|-----------|--------|
| Active UI | Inline HTML (`index.html`) + vanilla TS (`main.ts`) | ACTIVE |
| React scaffold | `App.tsx`, `ApplicationShell.tsx`, components/ | DISCONNECTED |
| Routing | React Router (in scaffold) | NOT ACTIVE |
| State management | Zustand, React Hook Form, TanStack Query (scaffold) | NOT ACTIVE |
| Build | Vite + TypeScript | BROKEN (3 TS errors) |

**Critical finding:** The running application does NOT use React. `index.html` loads `/src/main.ts` directly. The React app exists as untracked files but is not mounted.

---

## 2. ACTIVE UI STATES

### 2.1 Workspace (inline HTML)
- **Route:** `/`
- **File:** `apps/desktop/index.html` (163 lines)
- **Script:** `apps/desktop/src/main.ts` (423 lines)
- **Functionality:**
  - STEP file drop zone and path input
  - Load STEP button (calls Tauri IPC `load_step_file`)
  - AI intent textarea (mock NL→EIM via `nl_to_intent`)
  - Output panel with tabs: Geometry, Intent, Manufacturing, Logs
  - Manufacturing tab shows explicit "Phase 3 — Not implemented yet" placeholder
  - Status bar with kernel version, last operation, memory usage
  - Preview mode banner when not running in Tauri

### 2.2 React Scaffold (disconnected)
- **Files:** `App.tsx`, `ApplicationShell.tsx`, `MainNavigation.tsx`, `ProjectSwitcher.tsx`, `StatusBar.tsx`, `CommandPalette.tsx`, `Notifications.tsx`, `ApplicationMenu.tsx`
- **Contexts:** `AuthenticationContext.tsx`, `ExperienceContext.tsx`, `GuestDataContext.tsx`, `WorkspaceContext.tsx`, `RoleContext.tsx`, `CapabilityContext.tsx`
- **Status:** Files exist but are not imported or mounted by `index.html`.

---

## 3. ROUTE REGISTRY (ACTUAL)

| Route | Component | Wired | Functional |
|-------|-----------|-------|------------|
| `/` | index.html (inline) | YES | YES (geometry + mock AI) |
| `/app` | ApplicationShell (React) | NO | NO |
| `/app/*` | ApplicationShell (React) | NO | NO |

**No other routes are registered.**

---

## 4. NAVIGATION (ACTUAL)

| Menu | Items | Functional |
|------|-------|------------|
| Top bar | Brand, project label, theme toggle, settings | PARTIAL (settings disabled) |
| Main nav (React scaffold) | Workspace, Projects, AI, Education, Collaboration, XR, Integrations, Administration | NOT ACTIVE |
| Application menu | File, Edit, Selection, View, Go, Run, Tools, Window, Help | NOT ACTIVE (component exists, not mounted) |

---

## 5. HELP SYSTEM (SCAFFOLDED)

17 help components exist in `apps/desktop/src/components/help/`:

| Component | Screen ID | Route | Status |
|-----------|-----------|-------|--------|
| Tutorials.tsx | SCREEN-011 | /help/tutorials | SCAFFOLDED |
| LearningCenter.tsx | SCREEN-012 | /help/learning | SCAFFOLDED |
| UserGuide.tsx | SCREEN-013 | /help/user-guide | SCAFFOLDED |
| EngineeringManuals.tsx | SCREEN-014 | /help/engineering-manuals | SCAFFOLDED |
| Documentation.tsx | SCREEN-015 | /help/documentation | SCAFFOLDED |
| ApiDocs.tsx | SCREEN-016 | /help/api-docs | SCAFFOLDED |
| KeyboardShortcuts.tsx | SCREEN-017 | /help/shortcuts | SCAFFOLDED |
| CommandReference.tsx | SCREEN-018 | /help/commands | SCAFFOLDED |
| AiGuide.tsx | SCREEN-019 | /help/ai-guide | SCAFFOLDED |
| EngineeringConcepts.tsx | SCREEN-020 | /help/concepts | SCAFFOLDED |
| EducationGuide.tsx | SCREEN-021 | /help/education | SCAFFOLDED |
| WhatsNew.tsx | SCREEN-022 | /help/whats-new | SCAFFOLDED |
| ReleaseNotes.tsx | SCREEN-023 | /help/release-notes | SCAFFOLDED |
| Troubleshooting.tsx | SCREEN-024 | /help/troubleshooting | SCAFFOLDED |
| Diagnostics.tsx | SCREEN-025 | /help/diagnostics | SCAFFOLDED |
| ReportProblem.tsx | SCREEN-026 | /help/report | SCAFFOLDED |
| About.tsx | SCREEN-027 | /help/about | SCAFFOLDED |

**None of these are routed.**

---

## 6. AUTHENTICATION UI (SCAFFOLDED)

| Component | Screen ID | Route | Status |
|-----------|-----------|-------|--------|
| SignIn.tsx | SCREEN-129 | /auth/signin | SCAFFOLDED |
| SignUp.tsx | SCREEN-130 | /auth/signup | SCAFFOLDED |
| ForgotPassword.tsx | SCREEN-131 | /auth/forgot-password | SCAFFOLDED |
| EmailVerification.tsx | SCREEN-132 | /auth/verify-email | SCAFFOLDED |
| SSOConfiguration.tsx | SCREEN-133 | /auth/sso | SCAFFOLDED |

**None of these are routed.**

---

## 7. EXPERIENCE / GUEST UI (SCAFFOLDED)

| Component | Screen ID | Route | Status |
|-----------|-----------|-------|--------|
| GuestNavigation.tsx | — | — | ORPHAN |
| ExperienceModeSwitcher.tsx | — | — | ORPHAN |
| ExperienceAdaptedButton.tsx | — | — | ORPHAN |
| IntentDiscovery.tsx | SCREEN-127 | /onboarding/intent | SCAFFOLDED |

---

## 8. DESIGN SYSTEM COMPLIANCE (ACTIVE UI)

| Check | index.html / main.ts | Design System Spec |
|-------|----------------------|--------------------|
| Background color | Hard-coded CSS classes | Token-defined |
| Accent color | Hard-coded CSS classes | Token-defined |
| Typography | System font stack in CSS | Inter + JetBrains Mono |
| Engineering states | Partial (badges, meter) | Comprehensive |
| Semantic tokens | NOT USED | Required |
| Dark theme | Yes (`data-theme="dark"`) | Supported |

**Result:** Active UI does not use the defined semantic design tokens.

---

## 9. ACCESSIBILITY (ACTIVE UI)

| Check | Status | Evidence |
|-------|--------|----------|
| ARIA labels | PARTIAL | `aria-label` on buttons, drop zone |
| Keyboard navigation | PARTIAL | `tabindex="0"` on drop zone |
| Live regions | PARTIAL | `aria-live="polite"` on badges, timing |
| Semantic HTML | PARTIAL | `<header>`, `<main>`, `<section>`, `<footer>` |
| Focus indicators | UNKNOWN | Not audited visually |
| Color contrast | UNKNOWN | Not measured |

---

## 10. RESPONSIVE BEHAVIOR

| Check | Status |
|-------|--------|
| Viewport meta tag | PRESENT |
| Responsive CSS | UNKNOWN (styles.css not audited for media queries) |
| Mobile layout | NOT DESIGNED |

---

## 11. BUILD / DEPLOY BASELINE

| Command | Result |
|---------|--------|
| `cargo test --workspace` | 20/20 PASSED |
| `npm run build` | FAILED (3 TypeScript errors) |
| `npm run dev` | Not executed |
| `npm run tauri dev` | Not executed |

---

## 12. VISUAL QA STATUS

| QA Activity | Status |
|-------------|--------|
| Screenshot capture | NOT PERFORMED |
| Browser interaction test | NOT PERFORMED |
| Accessibility snapshot | NOT PERFORMED |
| Console error check | NOT PERFORMED |
| Responsive check | NOT PERFORMED |
| Visual regression | NOT PERFORMED |

**Reason:** Playwright MCP is not configured.
