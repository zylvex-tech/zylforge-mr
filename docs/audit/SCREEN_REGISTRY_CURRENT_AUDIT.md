# SCREEN REGISTRY CURRENT AUDIT

**Date:** 2026-08-17
**Repository:** C:\Projects\zylforge-mr
**Source:** docs/design/SCREEN_REGISTRY.md, docs/design/ROUTE_REGISTRY.md, actual `apps/desktop/src/App.tsx` routes, current components, and `AUTHORITATIVE_CONTINUATION_AUDIT.md`.

> **Current authority note:** The old registry documents predate the React shell migration and contain historical counts/statuses. Current source truth is 50 `<Route>` declarations, 17 Help imports/routes, and 61 education registry definitions. Design-registry entries remain planned/scaffolded unless source and runtime evidence proves otherwise.
>
> **Product strategy note:** Institutional context is now a formal requirement. Registry additions must represent shared-platform context/workspace surfaces, not a separate military product. See `docs/architecture/INSTITUTIONAL_CONTEXT_ARCHITECTURE.md`.

---

## 1. REGISTRY SUMMARY

| Metric | Value |
|--------|-------|
| Total entries in SCREEN_REGISTRY.md | 126 |
| Confirmed unique screens | 99 |
| UI components (not standalone screens) | 7 |
| Duplicates | 2 |
| Future screens | 14 |
| Distinct product surfaces | 106 |

---

## 2. TIER DISTRIBUTION

| Tier | Screens | Components | Future |
|------|---------|------------|--------|
| TIER 0 — Foundation | 30 | 5 | 0 |
| TIER 1 — Core Engineering | 16 | 2 | 0 |
| TIER 2 — AI Engineering | 11 | 0 | 0 |
| TIER 3 — Education | 18 | 0 | 0 |
| TIER 4 — Institutional | 12 | 0 | 1 duplicate |
| TIER 5 — Collaboration | 8 | 0 | 3 |
| TIER 6 — Immersive/XR | 0 | 0 | 11 |
| TIER 7 — Ecosystem/Integrations | 9 | 0 | 4 |

---

## 3. DUPLICATES IDENTIFIED

| Screen ID | Name | Duplicate Of | Issue |
|-----------|------|--------------|-------|
| SCREEN-090 | License Management | SCREEN-083 (Licensing) | Same concept, different IDs |
| SCREEN-092 | Projects (Collaboration) | SCREEN-015 (Project Manager) | Same concept, different IDs |

**Action:** Merge SCREEN-090 into SCREEN-083. Merge SCREEN-092 into SCREEN-031 or SCREEN-015.

---

## 4. REGISTRY GAPS

### ID Gaps in Tier 0
- Registry jumps from SCREEN-028 to SCREEN-127.
- SCREEN-029 through SCREEN-126 are missing from Tier 0 block but appear in later tiers.
- This is an organizational inconsistency, not a data loss.

### Implementation State Gaps
| State | Count | Notes |
|-------|-------|-------|
| PLANNED | 76 | No component file |
| SCAFFOLDED | 20 | Help screens only |
| PARTIALLY_CONNECTED | 3 | App shell, workspace, STEP/validation |
| CONNECTED | 0 | None |
| TESTED | 0 | None |
| PRODUCTION_READY | 0 | None |

---

## 5. ACTUAL CODEBASES ROUTES vs REGISTRY

**Registered routes:** 126
**Actual routes in App.tsx:** 3 (`/`, `/app`, `/app/*`)
**Actual routed screens:** 1 (inline HTML workspace)

| Registry Route | Component File | Route Wired | Status |
|----------------|---------------|-------------|--------|
| / | index.html (inline) | YES | ACTIVE |
| /app | ApplicationShell.tsx | NO (React not mounted) | BLOCKED |
| /help/tutorials | Tutorials.tsx | NO | SCAFFOLDED |
| /help/learning | LearningCenter.tsx | NO | SCAFFOLDED |
| /help/user-guide | UserGuide.tsx | NO | SCAFFOLDED |
| /help/engineering-manuals | EngineeringManuals.tsx | NO | SCAFFOLDED |
| /help/documentation | Documentation.tsx | NO | SCAFFOLDED |
| /help/api-docs | ApiDocs.tsx | NO | SCAFFOLDED |
| /help/shortcuts | KeyboardShortcuts.tsx | NO | SCAFFOLDED |
| /help/commands | CommandReference.tsx | NO | SCAFFOLDED |
| /help/ai-guide | AiGuide.tsx | NO | SCAFFOLDED |
| /help/concepts | EngineeringConcepts.tsx | NO | SCAFFOLDED |
| /help/education | EducationGuide.tsx | NO | SCAFFOLDED |
| /help/whats-new | WhatsNew.tsx | NO | SCAFFOLDED |
| /help/release-notes | ReleaseNotes.tsx | NO | SCAFFOLDED |
| /help/troubleshooting | Troubleshooting.tsx | NO | SCAFFOLDED |
| /help/diagnostics | Diagnostics.tsx | NO | SCAFFOLDED |
| /help/report | ReportProblem.tsx | NO | SCAFFOLDED |
| /help/about | About.tsx | NO | SCAFFOLDED |
| All other 106 screens | None | NO | PLANNED |

---

## 6. ORPHAN COMPONENTS

These components exist in `apps/desktop/src/components/` but have no route and no clear screen registry entry:

| Component | Possible Screen | Status |
|-----------|----------------|--------|
| ApplicationShell.tsx | SCREEN-004 | Partial |
| MainNavigation.tsx | SCREEN-005 | Partial |
| ProjectSwitcher.tsx | SCREEN-006 | Partial |
| CommandPalette.tsx | SCREEN-007 | Partial |
| Notifications.tsx | SCREEN-008 | Partial |
| StatusBar.tsx | SCREEN-010 | Partial |
| SignIn.tsx | SCREEN-129 | Partial |
| SignUp.tsx | SCREEN-130 | Partial |
| ForgotPassword.tsx | SCREEN-131 | Partial |
| EmailVerification.tsx | SCREEN-132 | Partial |
| SSOConfiguration.tsx | SCREEN-133 | Partial |
| WorkspaceSwitcher.tsx | SCREEN-134 | Partial |
| GuestNavigation.tsx | No screen ID | ORPHAN |
| ExperienceModeSwitcher.tsx | No screen ID | ORPHAN |
| ExperienceAdaptedButton.tsx | No screen ID | ORPHAN |
| IntentDiscovery.tsx | SCREEN-127 | Partial |

---

## 7. NAVIGATION INTEGRITY

| Navigation Entry | Target Route | Target Exists | Route Wired |
|------------------|--------------|---------------|-------------|
| Workspace | /app/workspace | NO component | NO |
| Projects | /app/projects | NO component | NO |
| AI | /app/ai/assistant | NO component | NO |
| Education | /app/education | NO component | NO |
| Collaboration | /app/collaboration/teams | NO component | NO |
| XR | /app/xr | NO component | NO |
| Integrations | /app/integrations/mcp | NO component | NO |
| Administration | /app/institution | NO component | NO |

**Result:** Main navigation is a scaffold with 8 broken links.

---

## 8. RECOMMENDATIONS

1. Merge duplicates SCREEN-090 → SCREEN-083 and SCREEN-092 → SCREEN-031.
2. Fix ID numbering consistency in Tier 0.
3. Assign screen IDs to orphan components (GuestNavigation, ExperienceModeSwitcher, ExperienceAdaptedButton).
4. Wire at least `/app` and Help routes into App.tsx.
5. Ensure every registry entry maps to either a component file or an explicit "PLANNED — no component" marker.
