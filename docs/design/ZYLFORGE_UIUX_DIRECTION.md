# ZylForge MR — UI/UX Direction

**Date:** 2026-08-17  
**Status:** PRODUCT/DESIGN DIRECTION LOCKED; implementation partial  
**Repository:** `C:\Projects\zylforge-mr`  
**Authority:** This document records the current design direction and the verified implementation gap.

## 1. Product UX direction

ZylForge is one shared AI-native Engineering Operating System. It is not:

- a separate military product
- a separate education product
- a collection of unrelated visual applications
- a generic SaaS dashboard
- a technical command center exposed to every new user by default

The three primary product expressions are three experiences of the same platform:

1. **Adaptive First Interaction** — approachable entry point.
2. **Engineering Command Center** — Professional/Expert engineering workspace.
3. **Education / Immersive Learning** — first-class education connected to real engineering models, with XR as a future direction.

The same Rust/OCCT kernel, project model, capability system, and future governance model sit below all three expressions.

## 2. Adaptive First Interaction

The first interaction is a product feature, not merely an account form.

The intended progression is:

```text
Intent
  -> Experience level
  -> Role/context
  -> Institutional context
  -> Workspace requirement
  -> Project
```

Primary question:

> What are you here to do?

Current source options include:

- Learn engineering
- Study engineering
- Teach engineering
- Build something
- Analyse a design
- Research / analyse
- Run an engineering organisation
- Government / defence engineering
- Explore ZylForge

Experience options:

- **Guided** — I am learning or getting started.
- **Professional** — I use engineering tools in my work.
- **Expert** — I want the full engineering environment.

Institutional/workspace options now include:

- Personal
- Company
- University
- Polytechnic
- Research
- Government
- Defence/Aerospace
- No workspace yet

The interaction must use progressive disclosure. It must not expose every institutional or engineering option as an intimidating questionnaire.

### Current implementation

`apps/desktop/src/components/IntentDiscovery.tsx` now updates live:

- `ExperienceContext`
- `RoleContext`
- `InstitutionalContext`
- `WorkspaceContext`

The current provider and domain tests verify the institutional-context slice. Full browser-level flow verification remains open.

## 3. Engineering Command Center

The command center is the destination for Professional and Expert users, not the default first screen for unknown users.

Target structure:

```text
┌──────────────────────────────────────────────────────────────┐
│ ZYLFORGE   Project   Search   AI   Workspace   User           │
├────────┬───────────────────────────────────────┬─────────────┤
│ Home   │                                       │ Inspector   │
│ Project│             3D VIEWPORT               │ Geometry    │
│ CAD    │                                       │ Properties  │
│ AI     │                                       │ Validation  │
│ Validate│                                      │ AI          │
│ Analyze│                                       │             │
│ Edu    │                                       │             │
└────────┴───────────────────────────────────────┴─────────────┘
```

The workspace should progressively expose:

- Project/workspace navigation
- Geometry
- STEP workflows
- Validation
- Analysis
- AI assistance
- Inspector/property surfaces
- Command palette
- Precise system status

No visual mock should be labelled live unless the underlying Tauri/Rust/OCCT path exists.

## 4. Education and immersive learning

Education is a first-class ZylForge context, not a separate product.

The intended learning loop is:

```text
Course
  -> Concept
  -> Interactive model
  -> Engineering lab
  -> Experiment
  -> Engineering analysis
  -> Assessment
  -> Progress
```

The current repository has education route and registry scaffolding. Real education backend operations remain unimplemented.

Future XR/immersive work may connect engineering models, experiments, spatial interaction, and AI tutoring. XR is currently `FUTURE`, not live.

## 5. Six visual themes

Themes are user preferences and are independent of all domain and security state.

```text
THEME != EXPERIENCE
THEME != ROLE
THEME != CAPABILITY
THEME != INSTITUTIONAL_CONTEXT
THEME != WORKSPACE
THEME != AUTHORIZATION
```

A Guided student and an Expert aerospace engineer may use the same theme. A university and an enterprise may use the same theme.

### Theme 01 — ZylForge Core

Default ZylForge identity:

- Near-black engineering foundation
- Restrained cyan accent
- White/light-gray typography
- Precision technical UI
- Strong viewport contrast
- Premium engineering OS tone

### Theme 02 — Arctic

Clean technical/high-clarity theme:

- Dark navy foundation
- Cool cyan/ice accents
- High contrast
- Instrumentation-inspired surfaces
- Long-session readability

### Theme 03 — Blueprint

Modern engineering-drawing language:

- Deep technical blue foundation
- Blueprint-inspired accents
- Subtle grid/technical-line motifs
- Strong suitability for education and engineering
- No literal full-screen blueprint treatment

### Theme 04 — Graphite

Industrial/manufacturing language:

- Graphite/charcoal foundation
- Neutral industrial surfaces
- Strong panel separation
- Manufacturing and workshop suitability
- Dense technical presentation

### Theme 05 — Aurora

AI/research/XR language:

- Dark foundation
- Cyan/indigo/purple spectrum
- Restrained atmospheric gradients
- Research and AI orientation
- No excessive glow or cyberpunk styling

### Theme 06 — Light

Accessibility, education, presentation and daylight theme:

- Light neutral foundation
- Dark text
- Restrained cyan accents
- Clear surfaces and boundaries
- Classroom/documentation/demo suitability

## 6. Theme architecture

There must be one design system, not six separate UI implementations.

```text
ZylForge Design System
  ├── Semantic tokens
  └── Shared components
        ├── Buttons
        ├── Cards
        ├── Panels
        ├── Menus
        ├── Forms
        ├── Viewports
        └── Status indicators
```

Themes provide token values. Components consume semantic tokens.

Canonical token families:

```css
--zf-bg-primary
--zf-bg-secondary
--zf-surface
--zf-surface-elevated
--zf-text-primary
--zf-text-secondary
--zf-text-muted
--zf-accent
--zf-accent-hover
--zf-border
--zf-success
--zf-warning
--zf-danger
--zf-info
--zf-grid
--zf-viewport
--zf-panel
--zf-shadow
```

A seventh theme must be addable by supplying token values rather than rewriting components.

## 7. Current implementation audit

| Requirement | Current status | Evidence |
|---|---|---|
| Adaptive first interaction | PARTIAL | `IntentDiscovery.tsx` and Phase 2I contexts |
| Guided/Professional/Expert modes | PARTIAL | `ExperienceContext.tsx`, `ExperienceModeSwitcher.tsx` |
| Engineering command center | SCAFFOLD/PARTIAL | routed shell and workbench exist; broader capabilities are labelled |
| Education expression | SCAFFOLD | education registry/screens exist; backend absent |
| XR expression | FUTURE | no XR runtime found |
| ZylForge Core theme | PARTIAL/IMPLEMENTED FOUNDATION | Core token set and default fallback exist |
| Arctic theme | IMPLEMENTED FOUNDATION | semantic token set exists; full visual review pending |
| Blueprint theme | IMPLEMENTED FOUNDATION | semantic token set exists; full visual review pending |
| Graphite theme | IMPLEMENTED FOUNDATION | semantic token set exists; full visual review pending |
| Aurora theme | IMPLEMENTED FOUNDATION | semantic token set exists; full visual review pending |
| Light theme | IMPLEMENTED FOUNDATION | semantic token set and selector option exist |
| Semantic `--zf-*` token system | PARTIAL/IMPLEMENTED FOUNDATION | domain token map and CSS fallback exist; component migration remains |
| Theme persistence | IMPLEMENTED FOUNDATION | `ThemeProvider` owns `zf-theme` persistence |
| Theme context/provider | IMPLEMENTED FOUNDATION | `ThemeContext.tsx` |
| Theme selector | IMPLEMENTED FOUNDATION | shell-native six-option selector |
| Theme independence from context | FOCUSED-TESTED | provider has no other context ownership |
| Cross-theme accessibility | NOT VERIFIED | no automated visual/accessibility run |

### Source evidence

`apps/desktop/src/styles.css` currently defines a dark root and one light override:

```text
[data-theme="light"]
```

`apps/desktop/src/main.tsx` currently persists:

```text
zf-theme
```

The active CSS uses short variables including:

```text
--bg
--panel
--panel-2
--border
--text
--text-dim
--accent
```

The repository also contains hard-coded color families in component-specific CSS, including legacy purple/indigo values. These must be inventoried and migrated deliberately; they should not be replaced through a blind global search.

## 8. Theme persistence requirements

Theme selection must:

- persist across reload
- remain a user preference
- work for guest users where appropriate
- migrate correctly if guest data becomes authenticated
- not affect authorization
- not affect role
- not affect capability
- not affect institutional context
- not affect workspace membership

Persistence should be owned by one authoritative preference/theme context rather than arbitrary components writing localStorage.

## 9. Theme selector requirements

The future selector should show:

- Theme name
- Visual preview
- Selected state
- Readability/accessibility indication where useful
- Keyboard-accessible controls
- Non-color-only selection state

It should be available through Preferences/Settings. It may also be exposed from the user menu if that fits the existing shell.

## 10. Accessibility requirements

All themes must maintain:

- readable text
- accessible contrast
- visible focus states
- keyboard navigation
- clear selected states
- reduced-motion compatibility
- non-color-only status indicators
- engineering-data readability
- high-contrast compatibility where supported

Cyan, indigo, purple, or glow must never be the only state communication.

## 11. Design research status

The product owner supplied concept-image references on 2026-08-17 for three visual expressions:

1. Adaptive first interaction — welcoming, calm, human-calibrating, progressively revealing complexity.
2. Engineering command center — technically dense but calm, structured around viewport, model tree, inspector, validation, AI, and status.
3. Education/immersive learning — visually approachable, progress-oriented, connected to interactive 3D models, labs, experimentation, assessment, and future XR.

These references reinforce the direction in this document: the first screen should not look like a CAD workstation; the Professional/Expert command center is a later destination; education should be a first-class engineering context rather than a conventional LMS.

The supplied image files were not independently vision-analyzed in this audit because the referenced `vision_analyze` tool was not available in the current Hermes tool session. They are therefore recorded as product-owner design direction, not as independently verified external research or extracted design tokens.

Current MCP evidence remains:

- Stitch: BLOCKED/not configured
- Figma: BLOCKED/not configured
- Playwright: not installed/verified
- TestSprite: authenticated CLI but no project configured

Therefore no claim is made that Stitch or Figma research was performed.

## 12. Implementation order

1. Audit and consolidate current design tokens.
2. Establish semantic `--zf-*` tokens while preserving current rendering.
3. Add a theme domain/provider with tests.
4. Add six token sets.
5. Add the six-theme selector and persistence.
6. Validate theme independence from experience, role, capability and institutional context.
7. Polish Adaptive First Interaction.
8. Polish the Professional/Expert Command Center.
9. Polish Education/Immersive Learning surfaces.
10. Run frontend tests/build and browser QA where a real browser tool is connected.

Do not redesign the whole application in one change.

## 13. Non-negotiable product rules

- One ZylForge platform.
- No military product fork.
- No education product fork.
- No theme-specific component architectures.
- No fabricated backend or XR capability.
- No claims of institutional partnership or deployment.
- No claim that localStorage is security.
- No claim of browser QA without an actual browser run.

## 14. Recommended next implementation batch

The Theme Foundation is now implemented as a controlled foundation. The next bounded batch is **component token migration and browser/accessibility verification**:

1. Migrate the highest-priority shell components from compatibility aliases to direct semantic tokens.
2. Add contrast checks for all six themes.
3. Run browser verification for selector persistence and shell rendering.
4. Review component-specific hard-coded color families.
5. Retire the duplicate vanilla runtime in a separate Phase 2J cleanup batch.
