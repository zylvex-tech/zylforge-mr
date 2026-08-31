# ZylForge Phase 3 — Command Center + Education Pre-Implementation Audit

**Date:** 2026-08-17
**Repository:** `C:\Projects\zylforge-mr`
**Trigger:** Hermes execution prompt — PHASE 0 pre-implementation audit
**Verdict:** NO architectural contradiction found → PROCEED with bounded implementation.

---

## 0. Executive summary

The adaptive first-interaction implementation is authoritative and intact. Theme is
independent of experience/role/capability/workspace/organisation. The invariants hold:

- `USER != ORGANISATION != WORKSPACE != ROLE != CAPABILITY != EXPERIENCE`
- `THEME != ANY work context`

**Real backend is narrow and already connected:** exactly three Tauri commands are live
(`get_kernel_status`, `load_step_file`, `nl_to_intent`). `load_step_file` returns a
single-solid aggregate (volume, area, bbox, watertightness, face/edge **counts**).
There is **no** entity-level OCCT surface, no project persistence, no model tree data,
and **no education backend whatsoever**.

`/app/engineering` and `/app/education` already exist as **honest scaffold screens**, not as
the destinations the prompt requires. The work is therefore an **upgrade-in-place** of those
surfaces into (A) a Command Center and (B) a first-class education experience, reusing the
live `StepViewer` workbench as the single connected geometry region — never fabricating
geometry, education data, or XR.

---

## 1. Architecture invariants verification

| Invariant | Owner | Status |
|---|---|---|
| Intent independent of role/capability | `IntentContext.tsx` | HELD — separate storage key, no auth coupling |
| Experience ≠ role | `ExperienceContext.tsx` | HELD — docstring: presentation only, not authorization |
| Role ≠ capability | `RoleContext.tsx` / `CapabilityContext.tsx` | HELD — separate contexts |
| Workspace ≠ organisation | `WorkspaceContext.tsx` | HELD (types + comment) |
| Theme ≠ everything | `ThemeContext.tsx` / `domain/theme.ts` | HELD — 6 themes, semantic `--zf-*` only |
| Institutional context = experience signal | `InstitutionalContext.tsx` | HELD — context descriptor, no auth |
| Adaptive routing is a router, not a builder | `firstInteraction.ts::resolveDestination` | HELD — routes to destinations, doesn't build them |

**No contradiction.** One note (not a blocker): `CapabilityContext.tsx` exposes
`setPermissionsByRole` and a set of `useCan*` hooks that hardcode `true`/`false`. These are
unused scaffold stubs. They must **not** be wired as authorization in this phase; roles map
to capability *defaults*, not to hard entitlement. I will leave them untouched and add no
authorization-gated UI.

---

## 2. Existing engineering surfaces (as-built)

### Screens / components
- `components/screens/DomainScreens.tsx`
  - `EngineeringScreen` — mounts `DomainScreen` at `/app/engineering`; lists capability cards
    (CAD / Geometry / Validation / Analysis / Manufacturing) all `coming-online` except the
    workbench which is `live`.
- `components/screens/DomainScreen.tsx` — the honest scaffold pattern: `LIVE / COMING ONLINE /
  PLANNED / FUTURE / NOT CONNECTED`.
- `components/StepViewer.tsx` — **the only live engineering surface**. Rendered at
  `/app/engineering/workbench`. Direct DOM/`invoke` implementation; loads STEP, shows real
  OCCT measurements + a clearly-labelled mock AI intent parser.
- `components/MainNavigation.tsx` — includes `Engineering` → `/app/engineering`.

### Routes (as-registered in `App.tsx`)
```
/app/engineering                                   -> EngineeringScreen (DomainScreen scaffold)
/app/engineering/workbench                         -> StepViewer (LIVE)
/app/engineering/cad|geometry|validation
  |analysis|manufacturing                          -> EngineeringScreen (same scaffold, duplicated)
```
Duplicate finding: the five `/app/engineering/*` sub-routes all render the **same**
`EngineeringScreen`. These are placeholder deep-links, not distinct screens.

### Real backend capabilities (verified in `src-tauri/src/main.rs`)
| Tauri command | Returns | Status |
|---|---|---|
| `get_kernel_status` | static kernel string | LIVE |
| `load_step_file(path)` | solid aggregate JSON | LIVE |
| `nl_to_intent(prompt)` | **template mock intent** | LIVE (mock, honestly labelled) |

### Mock / demo capabilities
- AI intent parsing: template output, not derived from the prompt. Labelled a mock in `StepViewer`.
- Manufacturing / wall-thickness: explicitly "not checked (Phase 3)".
- Everything else in `ENGINEERING_CAPABILITY_MATRIX.md` marked `SCAFFOLDED` / `FUTURE` /
  `BACKEND REQUIRED` is **not** connected.

### Backend absent (must remain COMING ONLINE / NOT CONNECTED)
Project→Model→Body→Solid→Face→Edge entity hierarchy, per-entity properties, model tree,
selection, viewport/3D rendering, constraints, measurements, manufacturing, cost, export,
cloud sync, collaboration, and all education data.

---

## 3. Existing education surfaces (as-built)

- `screens/education/educationScreens.ts` — canonical data registry with **61 screen defs**
  across 5 groups (`education-home`, `student`, `lecturer`, `institution`,
  `engineering-education`), each with a deterministic `SCREEN ID → ROUTE` and honest status.
- `screens/education/EducationScreen.tsx` — renders the registry; group hub + individual
  screen views, all via `DomainScreen`.
- `screens/education/InstitutionScreen.tsx` — institution group view.
- `app/App.tsx` composes `EDUCATION_SCREENS` into routes so IDs can't drift from routes.

### Gaps
- The **Course → Concept → Engineering Object → 3D Model → Experiment → Observation →
  Analysis → Assessment** learning path is **not modelled** — it is only implied by scattered
  screen names (`lesson`, `interactive-lesson`, `engineering-lab`, `assignment`,
  `assessment`). There is no `LearningObject`/`PresentationMode` abstraction.
- Student vs lecturer surfaces are differentiated only by *separate screen lists*, not by a
  shared learning-object model rendered under presentation mode/role.
- No education data; every non-live surface is already correctly labelled `COMING ONLINE`.

---

## 4. Duplicate functionality

1. `/app/engineering/*` sub-routes duplicate the parent `EngineeringScreen` scaffold.
2. `EducationScreen` (DomainScreens.tsx) duplicates the `EducationScreen` vertical
   (`screens/education/EducationScreen.tsx`) — the DomainScreens version is **dead** because
   the real one is imported in `App.tsx`.
3. `InstitutionScreen` (DomainScreens.tsx) duplicates `screens/education/InstitutionScreen.tsx`.

Recommended reuse: keep the canonical education vertical; remove/ignore the DomainScreens
education/institution duplicates (do not route them).

---

## 5. Reuse recommendations

- **Live geometry region:** reuse `StepViewer` (do not fork). The Command Center and the
  education "Engineering Object / 3D Model" step both surface the same connected
  `load_step_file` path.
- **Honest-labelling pattern:** reuse `DomainScreen` + `LifecycleStatus` vocabulary.
- **Education registry:** keep `EDUCATION_SCREENS` as the roster; add a learning-path
  *presentation layer* on top rather than new duplicate screens.
- **Theme:** no new tokens beyond the existing `--zf-*` set.

---

## 6. STOP-condition review

| STOP condition | Finding | Blocker? |
|---|---|---|
| Architecture contradiction | none found | No |
| Existing screen duplicates proposed screen | `/app/engineering` exists (scaffold) | Yes → upgrade, do not add new route |
| Required backend capability absent | entity-level OCCT / education data absent | Anticipated → label honestly, do not fabricate |
| Dependency missing | none (React 19 / Tauri 2 / Vitest present) | No |
| MCP unavailable | Playwright/Stitch/Figma not connected | Browser verification will be **BLOCKED** |
| Implementation would fabricate functionality | mitigated by honest labelling | No |
| Affects `C:\Projects\zylforge` | untouched | No |

**Decision:** proceed. The "duplicate screen" and "absent backend" findings are the *expected
state* the prompt describes, handled by upgrading-in-place and honest labelling rather than by
fabrication.

---

## 7. Lifecycle vocabulary in use

`LIVE`, `COMING ONLINE`, `PLANNED`, `FUTURE`, `NOT CONNECTED` — implemented as
`LifecycleStatus` in `DomainScreen.tsx` and re-labelled in `EducationScreen.tsx`.

---

*Audit complete. Next: PHASE 3B/3C — Engineering Command Center information architecture + implementation.*