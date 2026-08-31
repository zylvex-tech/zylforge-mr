# Adaptive First Interaction

**Status:** Implemented (frontend orchestration)
**Date:** 2026-08-17
**Scope:** `apps/desktop` React shell only. No backend, licensing, institutional, or authentication changes.

---

## 1. Purpose

ZylForge must understand the person before exposing the full engineering
workstation. The first screen is **not an onboarding form** — it is the beginning
of ZylForge's context about the user.

> **ZylForge should not ask a new user to understand ZylForge before ZylForge
> understands the user.**

A first-time user may be a student, lecturer, researcher, engineer, designer,
technician, enterprise user, government user, defence/aerospace user, or
administrator. They should first encounter a welcoming, understandable
experience; the Engineering Command Center remains the professional/expert
destination.

---

## 2. State flow

```
INTENT → EXPERIENCE → ROLE / CONTEXT → ORGANISATION → WORKSPACE → RESULT
```

Each durable value is written into the **single context that owns it**, not into
a monolithic onboarding store:

| Field | Owner | Written by the flow? |
|-------|-------|----------------------|
| intent | `IntentContext` (`zylforge-intent`) | Yes |
| experience | `ExperienceContext` (`zylforge-experience`, `zylforge-experience-mode`) | Yes |
| role | `RoleContext` (`zylforge-roles`) | Yes (via `roleIdToUserRole`) |
| institutional context | `InstitutionalContext` (`zylforge-institutional-context`) | Yes |
| workspace requirement | `WorkspaceContext` (`zylforge-workspace`) | Yes |
| theme | `ThemeContext` (`zf-theme`) | **No** (preference only) |
| authentication | `AuthenticationContext` (`zylforge-auth`) | **No** (read-only) |
| completed | `ExperienceContext.onboardingCompleted` | Yes |

The flow also persists a **discovery record** (`zylforge-first-interaction`) for
resume and diagnostics. This record is an orchestration artifact, **not a second
source of truth** — the runtime reads each context from its owner.

---

## 3. Screen flow

`/` redirects to `/welcome`, which renders `AdaptiveFirstInteraction`.

1. **Intent** — "What brings you to ZylForge?" (Learn, Design, Engineer,
   Analyse, Manufacture, Research, Teach, Manage, Explore with AI, Other).
2. **Experience** — "How should ZylForge speak to you?" (Guided / Professional
   / Expert). Controls presentation complexity only.
3. **Role / Context** — "Which kind of work fits you right now?" (Student,
   Lecturer, Engineer, Designer, Researcher, Technician, Manager,
   Administrator, Other).
4. **Organisation** — "What kind of place do you work or learn in?"
   (Personal, Education, Research, Enterprise, Government, Defence / Aerospace).
5. **Workspace** — "Which workspace do you want to enter?" (Personal,
   Engineering, Learning, Research, Team, Institutional).
6. **Result** — an adaptive headline + destination, with theme choice and a
   guest/signed-in note.

---

## 4. Routing rules

Pure, deterministic `resolveDestination(state)`:

| Condition | Result kind | Route |
|-----------|-------------|-------|
| guest / explore intent | guided-workspace | `/app/workspace` |
| student | learning-workspace | `/app/education/student` |
| lecturer / teach | teaching-workspace | `/app/education/lecturer` |
| learn intent | learning-workspace | `/app/education/learning` |
| manage / administrator / manager | institution | `/app/institution` |
| research / researcher / research org | research-workspace | `/app/engineering` |
| engineering intent + expert | command-center | `/app/engineering` |
| engineering intent + professional/guided | engineering-workspace | `/app/engineering` |
| fallback | guided-workspace | `/app/workspace` |

The flow **routes toward** the Engineering Command Center and the Education
vertical; it does **not build** those destinations in this phase.

---

## 5. State ownership & independence rules

Preserved invariants:

```
USER != ORGANISATION
USER != WORKSPACE
USER != ROLE
USER != CAPABILITY
USER != EXPERIENCE

THEME != EXPERIENCE
THEME != ROLE
THEME != CAPABILITY
THEME != WORKSPACE
THEME != INSTITUTIONAL_CONTEXT
THEME != AUTHORIZATION
```

- **Role is not authorization.** `roleIdToUserRole` maps only the four
  authorization-relevant descriptors (student, lecturer→instructor, engineer,
  administrator) into `RoleContext`; designer/researcher/technician/manager/other
  carry no authorization meaning and map to `null`.
- **Workspace is not organisation.** `WorkspaceContext.workspaceRequirement`
  uses the workspace-type vocabulary, decoupled from the organisation-type
  vocabulary. One user may belong to multiple workspaces; one workspace may
  contain multiple users.
- **Theme is never assigned from role/context.** The result screen offers theme
  as an independent preference; the flow never writes it.

---

## 6. Guest behavior

- Guest exploration is never blocked by authentication.
- Guest selections persist as **local demo persistence** (`localStorage`) and
  are clearly labelled as saved "locally on this device".
- Guest state remains distinctly separate from authenticated state.
- The existing `GuestDataContext` migration path is unchanged; migration stays
  explicit.

---

## 7. Authentication boundary

```
FIRST INTERACTION → DISCOVERY → GUEST EXPERIENCE → AUTH WHEN REQUIRED → WORKSPACE
```

Authentication is **not** implemented in this phase. The flow reads
`AuthenticationContext` only to display an honest "guest" vs "signed-in" note.
`localStorage` authentication is **never** presented as production security.

---

## 8. Education & engineering behavior

- **Education** is a first-class context. Student/lecturer/learn/teach route into
  the existing Education vertical.
- **Engineering** routes by experience level: expert → Command Center;
  professional → engineering workspace; guided → guided workspace.
- No education or engineering backend is fabricated; existing LIVE / COMING
  ONLINE / PLANNED / FUTURE labels remain honest.

---

## 9. Theming

All new CSS uses semantic `--zf-*` tokens, which are defined identically across
the six themes (Core, Arctic, Blueprint, Graphite, Aurora, Light). The flow does
not assign a theme.

---

## 10. Accessibility

The flow provides:

- Keyboard navigation via native buttons and a labelled `radiogroup`.
- Visible focus rings via `:focus-visible` and `--zf-focus-ring`.
- Semantic buttons with `role="radio"` / `aria-checked`.
- An associated label for the theme select.
- Progress indication (`role="status"` / `aria-live`).
- Screen-reader-meaningful text, with the heading focused on step change.
- Clear current selection (`.selected` + `aria-checked`).

No WCAG compliance claim is made; verification is limited to source-level review
until browser tooling is available.

---

## 11. Known limitations

- Real authentication, institutional, licensing, education, and XR backends are
  intentionally out of scope.
- No browser verification (no Playwright/browser MCP available this session).
- The Engineering Command Center and full Education visual redesigns are not
  part of this phase.