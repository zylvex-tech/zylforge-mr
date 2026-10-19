# ZylForge Product Overhaul — Stage 0 Audit & Stage 1 Specification

**Date:** 2026-10-19
**Directive:** Education/Learning-Studio overhaul master prompt (owner)
**Status:** STAGE 0 COMPLETE (read-only audit; zero files modified by this stage) · STAGE 1 specification below
**Baseline verified:** HEAD `02a9f80` on `main`; hosted CI green (CI + Windows Production Build, run for `ff8f9b8` and successors); local gates kernel 938/0, src-tauri 113/0, vitest 1076/1076, tsc 0.

---

## PART A — STAGE 0 BASELINE REPORT (verified facts)

### A.1 Repository state

- Path `C:\Projects\zylforge-mr`, branch `main`, HEAD `02a9f80`, up to date with origin.
- Owner website-track changes (41 entries: `apps/web/**`, `CANONICAL_TOOL_REGISTRY.md`, brand SVGs, media/) — **untouched and preserved**.
- stash@{0} `23b8074` intact. `evidence/` untracked per convention.
- Wave D2 status at audit time: Verticals **A, B, C, D shipped** (Slot/Polygon/Rectangle, Wedge/SweepCut/LoftCut, Rib/Web, HelicalThread — all UI_WIRED with kernel + IPC + domain + panel layers and tests). Remaining: **Vertical E (split), F (path pattern + reorder), G (direct modelling)** — see A.6.

### A.2 Application architecture (verified)

Rust kernel (`crates/kernel`, 57+ modules, 938 lib tests) → Tauri IPC (`apps/desktop/src-tauri`, 113 tests, ~85 commands) → React frontend (`apps/desktop/src`, vitest 1076). The geometry worker (`zylforge-step-parser` binary + session protocol) executes OCCT operations in an isolated process. All UI geometry flows through plan → approve → execute gates.

### A.3 Navigation inventory (verified against `App.tsx` + `productRegistry.ts`)

| Area | Route(s) | Component | Status | Treatment |
|---|---|---|---|---|
| Workspace | `/app/workspace` | StepViewer-based | LIVE | PRESERVE |
| Projects | `/app/projects` | project screens | LIVE | PRESERVE |
| Engineering (+ workbench, viewport, sketch, modelling, materials, machines, standards, production, analysis, release) | `/app/engineering/**` | StepViewer, SketchCanvas, ModellingPanel, FeaPanel, etc. | LIVE, actively developed (D2) | **PRESERVE — do not touch during education work** |
| AI Engineer | `/app/ai` | AiEngineer | LIVE | PRESERVE |
| **Education** | `/app/education`, `/education/modules`, `/education/modules/:id`, `/education/engineering|student|lecturer`, `/education/lecturer/submission-review` | LearningExperience, ModuleLibrary, ModulePlayer, EducationScreen, SubmissionReviewScreen | LIVE (existing implementation — see A.4) | **IMPROVE/INTEGRATE** |
| Institution | `/app/institution` | InstitutionScreen + AssignmentsBoard/Roster/Licensing/GovernanceConsole panels | LIVE | **IMPROVE/INTEGRATE** |
| Collaboration | `/app/collaboration` | collaboration screens | LIVE | PRESERVE |
| XR | `/app/xr` | xr screen | future-scoped | DEFER |

Classification rule applied: every route above is registered and routed in `App.tsx` (verified line-level); "IMPROVE" claims are scoped to education/institution per the directive.

### A.4 Education findings (verified)

**Existing implementation is SUBSTANTIAL — the overhaul is an integration/upgrade, not a greenfield build:**

- `screens/education/`: LearningExperience (93 ln), EducationScreen (239 ln), educationScreens.ts (307 ln), InstitutionScreen (120 ln).
- `components/education/`: ModuleLibrary, ModulePlayer, LessonBuilderPanel, CourseManagementPanel, StudentAssignmentsPanel, SubmissionReview(+Screen), MyProgressPanel, FeaValidationReportPanel — most with tests.
- `components/learn/LessonRenderer.tsx` (474 ln) + `domain/learn/`: learnModel.ts, learnProgressStore.ts, pathProgress.ts, content/ (~1,138 ln domain).
- `domain/education/`: educationContent + progressStore + provenance (N3 academic provenance: per-feature origin + assist tiers, kernel-stamped).
- 11 education routes registered; education is reachable from the existing top navigation (no shell replacement needed).

**Gap classification against the directive's A–R capability list (verified by inspection):**
- EXISTS: structured lessons/content model (learnModel), progress store, lesson rendering, module library/player, lecturer submission review, student assignments, course management, lesson builder, progress panels, academic provenance, route integration.
- PARTIAL: step validation (content model exists; validation against REAL application state not wired), narration (mentions in LessonRenderer; no dedicated narration/caption engine), retry/replay semantics (partial), AI-assisted explanations (AI Engineer exists separately; no lesson-context bridge).
- MISSING: demonstration media engine (SVG/CSS procedural animations), caption/transcript pipeline, hint system, completion criteria tied to kernel state, institutional assignment→lesson deep-linking.
- UNVERIFIED: anything requiring a running desktop session (runtime journeys pending).

### A.5 Institution findings (verified)

Panels for assignments board, roster, licensing status, governance console exist and are routed. The directive's 7-step lecturer→student workflow maps onto existing infrastructure: CourseManagementPanel (1–2), StudentAssignmentsPanel (3–5), SubmissionReview (6), progressStore + provenance (7). Missing: lesson-level deep-linking from assignments into the interactive lesson workspace, cohort progress aggregation.

### A.6 Wave D2 coordination (verified — no disruption)

D2 remaining work is KERNEL-SIDE only: Vertical E (split body/face — requires **multi-body feature output**, a genuine architectural gap: `execute_with_document` returns one `ShapeData`; `ExecuteOutcome::Multi` exists in the worker but is not plumbed through the document layer), Vertical F (path pattern — composable via import-copy+transform+union; feature reorder — kernel-only model operation), Vertical G (direct modelling — needs worker face-adaptation ops). **None of these touch the education/institution frontend.** The education overhaul can proceed in parallel safely IF it stays inside `screens/education`, `components/education`, `components/learn`, `domain/education`, `domain/learn` and does not modify kernel or IPC contracts.

### A.7 Rendering/media findings (verified)

- No SVG animation framework installed; React + CSS conventions dominate; three.js present for the 3D viewport; vitest + testing-library for tests.
- Narration: the desktop app already ships the Web Speech stack for AI voice INPUT (`domain/ai/voice`); `speechSynthesis` (output) is available in WebView2 but unused — a zero-dependency narration option.
- The lesson "Two Concentric Circles" maps onto REAL capabilities: the sketch canvas has a circle tool (`circleProfile`, sketch circles), the kernel sketch solver validates circles/constraints, and `SketchDocument` state exposes circle entities + centres for REAL validation (concentricity = equal centres; both circles present). A fully REAL first lesson is achievable without any fake CAD.

### A.8 AI integration findings

AI Engineer exists with provider registry, streaming, approval gates. Lesson-context bridge does not exist. The boundary: lessons may SEND lesson context (step, objective, mistake history) as prompt context; the AI must never execute geometry mutations — that remains behind the approval gate.

### A.9 Test baseline (verified this session)

kernel 938/0 · src-tauri 113/0 · vitest 1076/1076 · tsc 0 · hosted CI green ×2 workflows. Education-domain suites (progressStore, provenance, educationContent, LessonRenderer, SubmissionReview, etc.) are inside the 1076 and green.

---

## PART B — STAGE 1 SPECIFICATION: ZylForge Learning Studio

### B.1 Product shape

The Learning Studio is **not a new app**. It is the upgraded `/app/education` experience built from the existing components, plus a new **lesson engine foundation** that connects lessons to real application state.

### B.2 Design system (extends existing Zinc/teal glass tokens; no framework swap)

- Backgrounds: existing `--zf-*` charcoal/navy surfaces; accents: existing teal `#00D4C8` primary + engineering blue; educational highlight: a single controlled magenta token (`--zf-edu-accent`) reserved for active guidance highlights.
- All new components use existing panel/button/label conventions (`governance-block`, `panel ai-panel`, `field-label`) so the Studio reads as native ZylForge.
- Reduced-motion: honour `prefers-reduced-motion` in every animation component; keyboard-operable controls.

### B.3 Lesson engine (minimal evolvable core)

New `domain/learn/lessonEngine.ts`:
- `LessonStep` = { id, kind: "explanation" | "demonstration" | "action" | "validation", title, instruction, narrationRef?, captionRef?, highlightTarget?, actionSpec?, validate?, hints[], maxRetries }.
- `LessonState` machine: READY → INTRODUCTION → DEMONSTRATING → AWAITING_STUDENT_ACTION → VALIDATING → CORRECT/INCORRECT(+HINT_AVAILABLE) → … → COMPLETED (explicit pause/replay/exit; no hidden timers — narration advances by user or explicit duration).
- Validation = pure functions over an injected `LessonContext` (the real `SketchDocument` for sketch lessons) — NO silent geometry mutation; student actions go through the existing canvas tools/edit bridge only.

### B.4 First lesson: "Your First Sketch: Two Concentric Circles"

All steps map to verified real capabilities (sketch circle tool + document validation):
1. Welcome (explanation) 2. Demonstration (procedural SVG animation: plane, centre, circle) 3. Action: select Circle tool (validate: tool === "circle") 4. Action: draw first circle (validate: doc has ≥1 circle) 5. Demonstration: concentric = same centre 6. Action: draw second circle (validate: ≥2 circles) 7. Validation: centres coincide within tolerance (real doc coordinates) 8. Error explanations (missing circles / not concentric / too small) 9. Completion + link into `/app/engineering/sketch` for the real workbench.
- **No mock geometry engine** — the lesson validates the REAL SketchDocument; demonstration SVGs are clearly labelled procedural demonstrations (Category 2 media per the directive).

### B.5 Narration & accessibility (stage-1 scope)

`speechSynthesis` (Web Speech, already in the Tauri/WebView stack, zero new dependencies, no cloud) with explicit fallback: every step's full text is always visible; narration is an enhancement. Pause/replay/skip per step; captions = the instruction text itself.

### B.6 Institution integration (stage-1 scope)

Add "assign lesson" to CourseManagementPanel storing lessonId (existing progressStore); MyProgressPanel shows lesson completion. The full 7-step workflow rides existing panels — no new auth surface.

### B.7 Implementation slices (each separately shippable, education-files-only)

1. `lessonEngine.ts` (model + machine + tests) — pure domain, zero UI risk.
2. `LessonStudio.tsx` shell inside `/app/education` hosting the engine + LessonRenderer conventions.
3. Concentric-circles lesson content + real SketchDocument validation + SVG demonstration component.
4. Narration (speechSynthesis) + reduced-motion.
5. Institution assignment↔lesson linking.

### B.8 Acceptance criteria (stage 1)

- All education changes confined to the five education/learn paths (verified by commit diff).
- tsc 0; education-related vitest suites green; new lessonEngine suite green (machine transitions, retry, hint, completion, real-document validation functions).
- Lesson completion requires REAL concentric circles in the SketchDocument — falsified by deliberately wrong documents in tests.
- No kernel/IPC contract modified; no capability claims beyond evidence; nothing marked OWNER_ACCEPTED.

### B.9 Explicit blockers / coordination notes

- D2 Verticals E/F/G continue kernel-side; zero overlap with education paths.
- SURF-002 (standalone helix curve) BLOCKED on worker curve output (recorded in registry) — irrelevant to the first lesson.
- AI lesson-context bridge: designed boundary documented; implementation deferred (safe).
- Multi-body split (PART-028/029): needs document-layer multi-body output — D2 owner decision, independent of education work.
