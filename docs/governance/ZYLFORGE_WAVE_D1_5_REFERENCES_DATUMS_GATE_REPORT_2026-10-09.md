# ZylForge Wave D1.5 — References / Datum Foundation: Gate Report

**Date:** 2026-10-09
**Status:** **IMPLEMENTED — OWNER GATE PENDING** (D1.5 does NOT self-close; every
ladder state below stops at the owner's acceptance boundary).
**Baseline:** `cb1a3b5` (D1.4 checkpoint, published to origin/main 2026-10-08).
**Range delivered:** `cb1a3b5..ff658f3` (10 commits) + this report's docs commit.
**Owner directives honored:** scope amendment keeps SKETCH-013 projected/
associative geometry INSIDE D1.5 (frozen §4 governs); REF-003 stays
PARTIAL/FOUNDATION (origin ≠ user datum-point); no push / merge / tag; the 45
owner-dirty website-track entries and stash@{0} are preserved untouched.

---

## 0. Starting repository state (verified, not assumed)

- HEAD at open: `cb1a3b5` == origin/main (D1.4 checkpoint, 38 commits pushed
  fast-forward, remote verified 0/0).
- stash@{0} `23b8074` intact. Owner website-track dirty entries intact.
- D1.5 opened from the published checkpoint with a fresh plan (owner opening
  directive phases 0–14), then implemented vertical by vertical.

## 1. Canonical scope table (registry-read)

| ID | Canonical name | State at open | Final status |
|---|---|---|---|
| REF-014 | Origin reference | NOT in registry | **IMPLEMENTED** (kernel TESTED) |
| REF-015 | Principal datum planes | NOT in registry | **RUNTIME_VERIFIED** (2026-10-09, MANUAL-006 journey) |
| REF-016 | Principal datum axes | NOT in registry | **IMPLEMENTED** (kernel TESTED) |
| REF-017 | Sketch support reference | NOT in registry | **IMPLEMENTED** (kernel attachment + resolver TESTED) |
| REF-018 | Reference validity | NOT in registry | **PARTIAL** (five-state contract, see §4) |
| REF-003 | Datum point / UCS | PARTIAL | **PARTIAL / FOUNDATION** (owner constraint retained) |
| SKETCH-013 | Projected geometry | NOT_IMPLEMENTED | **IMPLEMENTED** (kernel + IPC TESTED; intersection geometry future scope) |

No ladder state was promoted beyond its evidence. REF-015 is the only row at
RUNTIME_VERIFIED: it is the only one with a runtime journey recorded (§5).

## 2. What was built (verticals in owner-approved order)

### Vertical 1 — kernel principal datum system (`b5e7cb1`, `44e349e`, `80c5cd5`)

`crates/kernel/src/model/datum.rs`: seven deterministic VIRTUAL datums
(`datum-origin`, `datum-plane-xy/xz/yz`, `datum-axis-x/y/z`). Derived, never
stored: every model owns them, serde round-trips without schema migration, and
reopen-after-save is recomputation, not restoration. Frames are the
conventional right-handed ones (XY n=+Z; XZ n=−Y; YZ n=+X), and the XY base
frame reproduces model space exactly. Graph integration: a `FeatureRef`
parameter pointing at a datum validates as resolvable but adds NO ordering edge
(datums are virtual roots — ordering against them would be meaningless); a
genuinely missing non-datum reference still fails. Offset work planes may hang
from principal datum planes (`44e349e`). Datum planes are first-class
attachment supports through ONE resolver shared with work planes
(`Model::plane_frame_of`, `80c5cd5`) — used by profile-plane validation at
authoring AND at regeneration, and by the extrude/cut-extrude attachment
resolver. `DATUM_ORIGIN_ID` as a plane fails with a typed error (an origin is
not a plane).

### Vertical 2 — frontend reference surface (`dff62c2`)

`apps/desktop/src/domain/datums.ts` mirrors the kernel constants (frontend
authority for display names). `DatumTree` renders the seven principal datums
with per-datum visibility toggles — display-only honesty: no delete/rename
controls exist for datums that are derived. The Sketch canvas draws datum
overlay lines under geometry. The ModellingPanel plane selector offers the
three datum planes as first-class supports alongside work planes.

### Vertical 3 — SKETCH-013 associative projection (`a84bbe6`, owner scope amendment)

`SketchProjection{projected, source}` in the solver: four residual rows pin the
projected edge's endpoints to its source edge every solve, so an upstream edit
propagates through the projection. `validate_projections` refuses self-,
duplicate-, missing-source- and cyclic relations truthfully
(SKETCH_PROJECTION_INVALIDATED — a broken relation invalidates, it never
silently re-binds). Deleting a participant cascades the relation and the
projected segment in the document replay. IPC carries `projections` both ways;
the canvas Project tool creates the relation as one undo transaction; projected
segments render in a distinct style. **Intersection geometry (projecting where
edges cross) is NOT implemented and is recorded as future scope** — the
registered capability is the associative projected line.

### Vertical 4 — provenance stamp (owner-gate recovery, D1.4 closure)

Compile-time `ZLF_GIT_SHA`/`ZLF_BUILD_TIME` surface through
`get_build_provenance` and the StatusBar ("build eab6cf7 · 2026-10-07T…"),
closing the D1.4 retest #5 root cause (stale binary identified as provenance).

## 3. Defect MANUAL-006 — datum-blind plane resolution (found by owner manual test, FIXED + runtime-verified)

**Symptom:** authoring an extrude whose profile plane was a principal datum
plane failed at plan/build in the running app, while the kernel tests for datum
attachment were green.

**Root cause:** the authoring and regeneration paths resolved the profile
plane through the work-plane feature table only — datum ids are virtual and
have no feature row, so the resolver returned "plane not found" for exactly the
references D1.5 had just made selectable.

**Fix:** `ff658f3` — a single plane-resolution dispatcher
(`Model::plane_frame_of`) is used consistently across authoring, regeneration
re-check, and attachment resolution; datum planes dispatch to
`model::datum::datum_plane_frame`.

**Runtime verification (2026-10-09, `scripts/d15-manual006-verify.ps1`):**
Go to Modelling Workspace → Extrude → rectangle 100×60, depth 10 → Plane =
"XY Plane (datum)" (UI state confirmed by the panel's attachment governance
note) → Plan this feature → Approve and build → the panel reported
**"Built. Measured volume 60000 mm³, watertight"** with no
REFERENCE_INVALIDATED. Evidence: `evidence/d14-runtime/recovery/manual006-verify.png`,
`evidence/d14-runtime/recovery/manual006-log.txt` (untracked evidence tree,
per convention).

**Automation notes for the record (constraints other journeys will hit):**
WebView2 exposes CSS `text-transform: uppercase` in UIA names — the panel
selects are "SHAPE"/"PLANE", the dimension edits "WIDTH (MM)"/"HEIGHT (MM)";
the plane combobox supports only Text/ScrollItem UIA patterns (no Value/
ExpandCollapse), and the OS never grants foreground to this window on
activation — SendKeys only lands after a real click grants foreground. The
journey therefore click-opens the select and commits "XY Plane (datum)" with
Home/Down/Enter, verified by the panel's governance-note text switch.

## 4. REF-018 reference-validity contract (partial, by evidence)

RESOLVED and INVALIDATED are implemented (EntityRef resolution + typed datum
resolver errors; projection invalidation). AMBIGUOUS exists in EntityResolution.
SUPPRESSED does NOT yet occur — virtual datums cannot be suppressed — and the
registry records that as documented-absent, not fabricated. A user datum point
(REF-003 beyond the origin foundation) remains NOT implemented per the owner's
constraint.

## 5. Persistence journey status (honest scope)

- Datum supports, projected relations, and offset-from-datum survive the
  kernel serde round trip (tests) and the document save/reopen domain replay.
- The automated owner journey (`scripts/d15-owner-journey.ps1`) drives build →
  sketch → offset → project → save-as; its close/relaunch/reopen leg remains
  MANUAL — repeated UIA blockers (foreground denial, select popup) make the
  automated reopen step unreliable, and per the standing rule automation is not
  substituted for the owner gate. D1.4's owner-accepted persistence lifecycle
  (checkpoint `cb1a3b5`) remains the runtime precedent; the D1.5 owner retest
  should repeat Save As → close → relaunch → reopen with a datum-supported
  sketch and a projected relation present.

## 6. Regression gates at this boundary

Measured 2026-10-09 after `ff658f3` (fresh runs, full outputs):
`evidence/d14-runtime/recovery/vitest-full-2026-10-09.log`.

| Gate | Result |
|---|---|
| `cargo test --workspace` | **1087 passed / 0 failed** — kernel 941, src-tauri 111, step-parser 12, release-verifier 17, daemon 6 (workspace exit 0; per-crate runs confirm each suite) |
| desktop vitest | **1068 passed / 0 failed** across 119 files (clean run; one earlier same-day run showed a worker flake "1 error" at 1055 while cargo compiled in parallel — clean rerun exit 0, no errors) |
| `tsc --noEmit` | 0 errors (exit 0) |

## 7. Commit-range audit (unpushed work at this boundary)

Nothing has been pushed beyond `cb1a3b5`. The D1.5 range is:

```
b5e7cb1  feat(kernel, D1.5): principal datum reference system + graph integration
be03ce2  docs(governance): record D1.5 definition discrepancy and its resolution
80c5cd5  feat(kernel, D1.5): datum planes become first-class attachment supports
44e349e  feat(kernel, D1.5): offset planes may hang from principal datum planes
dff62c2  feat(desktop, D1.5): principal datums visible and selectable — tree, plane options, overlays
cc1a7ae  docs(governance): D1.5 registry rows — REF-014..018 added, REF-003 PARTIAL/FOUNDATION
a84bbe6  feat(sketch, D1.5): SKETCH-013 associative projected geometry
56e01de  docs(governance): SKETCH-013 NOT_IMPLEMENTED -> IMPLEMENTED
ff0a08a  chore(scripts): D1.5 owner persistence journey
ff658f3  fix(kernel, D1.5): virtual principal datums resolve consistently across authoring and regeneration
```

## 8. What D1.5 does NOT claim

- No intersection geometry for projections (future scope, recorded on
  SKETCH-013).
- No user datum points, no datum sets beyond the seven principals (REF-003
  stays PARTIAL/FOUNDATION).
- No SUPPRESSED reference state (cannot occur for virtual datums).
- No owner acceptance: every state above stops at IMPLEMENTED /
  RUNTIME_VERIFIED pending the owner gate. D1.5 is not closed by this report.
