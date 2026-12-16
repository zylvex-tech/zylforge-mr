# G2_CAPABILITY_MATRIX — Core CAD Tool Universe

<!-- BEGIN GENERATED: capability-summary -->
> **GENERATED BLOCK - do not edit by hand.** Registry `docs/governance/ZYLFORGE_PRODUCTION_CAPABILITY_REGISTRY_V1.csv`
> holds **357 capabilities across 28 domains** -
> **82 proven** (23.0%), 88 UI_WIRED,
> 23 PARTIAL, 164 NOT_IMPLEMENTED.
> Code registers **41 modelling operations** in 7 groups, **42 MCP
> propose-only modelling tools**, **154 Tauri IPC commands**, **4 AI provider types**.
> Full table: `docs/generated/CAPABILITY_SUMMARY.md`. Regenerate: `node scripts/gen-capability-report.mjs`.
<!-- END GENERATED: capability-summary -->

> **HISTORICAL SNAPSHOT (2026-09-25).** The row-level narrative below is preserved as evidence of that date. It is superseded for counts and current status by the generated block above; some rows it lists as ABSENT have since shipped - check the registry before quoting.

**Date:** 2026-09-25 · **Baseline commit:** `49c5abebee5f5b58988e8c998eeb3cf60d507783`
(+2 unpushed; working tree dirty, preserved as found; all changes uncommitted)
**Authority:** `ZYLFORGE_MASTER_BUILD_MATRIX.md §4` (row-set, exit gates) ·
**Detail scope:** `ZYLFORGE_TOOL_CAPABILITY_CENSUS.md` (399 records, 19-field schema)
**Companion records:** `UI_DEFECTS_FOUND_2026-09-24.md` (G2 hygiene batch),
`AI_ENGINEER_MULTIMODAL_SESSION_AUDIT.md` (adjacent programme, not G2)

## 0. Evidence gate (inherited — never collapsed)

This matrix obeys `ZYLFORGE_MASTER_BUILD_MATRIX.md §0` verbatim:

- The 9-state ladder (ABSENT → SCAFFOLD → MOCK → IMPLEMENTED → WIRED → TESTED →
  RUNTIME VERIFIED → COMMISSIONED → PRODUCTION READY) is reported per row and is
  never collapsed.
- A menu button is not implementation; IPC registration is not runtime
  verification; **a unit test is not runtime verification**; documentation is not
  evidence of implementation.
- RUNTIME VERIFIED requires a **dated capture/log**. TESTED claims cite green test
  output from this session.
- Legacy `PARTIAL` labels map per layer to WIRED/TESTED with `Fail=partial`.
- Public Claim Matrix: **NO CHANGE**. Public display stays ROADMAP/BETA per
  `STATUS_VOCABULARY.md` mapping; nothing here licenses an AVAILABLE claim.

## 1. Evidence register (G2, dated)

| Evidence | Date | Result |
|---|---|---|
| `stage1-install-boot.json` + `gt4-boot-20260924-recapture.png` + `gt4-boot-uia-snapshot.txt` | 2026-09-24 13:27 +01:00 | install exit 0 (21,394,357-byte NSIS → `.verified-install\zylforge-desktop.exe`), boot 540 ms, real window 1414×882, UIA 904 elements, verdict `PH-08 NOT REPRODUCED`, result OK |
| `stage2-chamfer.json` + `stage2-final-20260924-144818.txt` + `gt4-extrude-plan/built-20260924-144818.png` + `gt4-chamfer-plan/built-20260924-144818.png` | 2026-09-24 14:48–14:49 | gate → approve → OCCT build for **extrude** and **chamfer**, measured volume, result OK; `sketchScreenVisible: false` → the sketch-route leg was NOT achieved in that run (**since shown to be an exact-name detection artifact** — see stage2b row) |
| `stage1b-install-boot-20260925.json` + boot PNG/UIA captures | 2026-09-25 01:22 | clean-slate NSIS install of the **post-fix rebuild** exit 0 (21,405,230-byte installer → exe 53,582,848 bytes), boot 599 ms, verdict `PH-08 NOT REPRODUCED` (second time), result OK |
| `stage2-chamfer-20260925.json` + `gt4-extrude-*/` + `gt4-chamfer-{plan,built}-20260925-012307.png` | 2026-09-25 01:23 | post-fix re-run: gate → approve → OCCT build GREEN for **extrude and chamfer**; `chamferBuilt` gate matched `Built. Measured volume`, PNG footer shows `Built. Measured volume 58682.666666666686 mm³, watertight`; sketch marker `Export SVG` = true with `sketchHeadingExact: false` → stage2's `sketchScreenVisible: false` was a detection artifact, navigation always worked |
| `stage3-sketch-20260925.json` + 10 `gt4-stage3-*.png` + `stage3-*-fail-*.txt` snapshots | 2026-09-25 03:01–03:03 | **result OK**: boot 542 ms → expand `Load a model` (attempts:1) → STEP load 258 ms → Tools→2D Sketch → circle drawn by real-mouse drag (status `Points: 1 / Segments: 1 / Constraints: 0`) → counts `1p/1s/0c` → Plan → Approve → `Built. Measured volume 1885740.9903172737 mm³` → recovery reload 152 ms (session sketch preserved) → Save 76 ms (9,137-byte file carries `sketch`) → restart 524 ms → Open Project 141 ms → counts identical three ways (`countsMatch` + `countsMatchFile` true) |
| `d06-revolve-hint-20260925-032421.json` + `gt4-d06-revolve-hint-20260925-032421.png` | 2026-09-25 03:24 | D-06 runtime re-demo: Revolve selected → hint reads exact `Revolve a profile around an axis.`, typo pattern absent, result OK; same capture shows palette still 9 buttons with the model loaded (D-13 corroboration) |
| commissioning §22 walkthrough (census `RT` = `walk 2026-09-06`) | 2026-09-06 | individually RUNTIME VERIFIED: B-01 box, B-02 cylinder, B-05 extrude, B-09 boolean, C-01 fillet, D-01 translate, H-01 STEP import, H-02 STEP export |

**Test baselines this session (source/test evidence only):**

| Suite | Result |
|---|---|
| `cargo test --workspace` (2026-09-25, log `%TEMP%\opencode\g2-cargo-ws-20260925.log`) | **842 passed / 0 failed / 0 ignored** (8 suites), exit 0 — includes src-tauri with the D-08 timeout edits |
| `cargo test -p zylforge-kernel --lib` | **721 / 721** (707 baseline + 14 Phase 2C image tests) |
| `cargo test -p zylforge-kernel --lib --features cloud-http` | **739 / 739** (723 baseline + 16) |
| Desktop `npx vitest run` (91 files) | **775 / 775** |
| Desktop `npx tsc -b` | exit 0 |

**Evidence-age caveat — resolved 2026-09-25:** the original stage1/stage2 captures
(2026-09-24) predate the defect batch (D-06/D-07 changed ModellingPanel copy and
capability filtering, D-08 changed src-tauri timeouts). The scheduled re-runs are done:
stage1b (01:22), stage2b (01:23), stage3 (03:01) and the D-06 re-demo (03:24) all ran
on the rebuilt fixed build. No promotion below rests on pre-fix evidence alone; only
the 2026-09-24 rows in this register remain pre-fix and are cited as superseded history.

## 2. Matrix — row-for-row with MASTER §4

| # | Master §4 capability | Status (9-state) | Census scope | Evidence | Gap → next state |
|---|---|---|---|---|---|
| 1 | Tool census | **COMPLETE (document)** — master row "TO BE CREATED" is satisfied | 399 records, families A–P + 9 specialist | `ZYLFORGE_TOOL_CAPABILITY_CENSUS.md` — header L8 rewritten for the GT-4 captures; A-24/A-25 → RUNTIME VERIFIED (stage3), C-02 → RUNTIME VERIFIED (stage2b); gap rows A-35/A-36/B-15/M-15 appended | master row's census obligation discharged; remaining §5 item: user-screenshot catalogue (blocked on paths) |
| 2 | Existing 26 kernel ops | **TESTED** (row-level; **7 of 26** individually RUNTIME VERIFIED — now incl. C-02 on post-fix evidence) | all census rows invoking `PlannedOperation` | kernel lib 721/721, cloud-http 739/739, workspace 842/842 this session; 7 dated `walk 2026-09-06` captures + GT-4 stage2b re-proving extrude/chamfer 2026-09-25 | remaining ~19 ops need dated journey legs |
| 3 | 2D sketch environment | **RUNTIME VERIFIED** for entry/persistence/bridge (A-36/A-24/A-25); drawing tools A-01…A-10 WIRED, A-11…A-23 TESTED | Family A (36 records) | GT-4 stage3 2026-09-25 `result OK`: entry (marker `Export SVG`, `sketchScreenVisible: true`) → draw (`1p/1s/0c`) → bridge → OCCT build → save → restart → reopen, counts identical three ways; 11 frontend + 5 kernel sketch tests green | canvas drawing rows stay WIRED (kernel-solve mocked in jsdom); A-35 sketch-rect ABSENT recorded; stage2's `sketchScreenVisible: false` = exact-name detection artifact |
| 4 | Parametric part modelling | **TESTED** (extrude/box/cyl/boolean/fillet/chamfer/translate RUNTIME VERIFIED individually; revolve PARTIAL half-turn) | Families B, C (B-13/B-14/B-15, C-09…ABSENT) | census B-05 `walk 2026-09-06` + GT-4 stage2b GREEN **2026-09-25 on the fixed build** (extrude + chamfer, gate→approve→OCCT, measured volumes) | rib/coil/thread/emboss ABSENT; **cut-extrude ABSENT** — recorded as census B-15 (§3); census P1 tranche exit gate open |
| 5 | Direct modelling | **ABSENT** | D-08…D-11 ABSENT (`grep push/pull: 0`) | census absence scans | census P2 tranche |
| 6 | Multibody | **WIRED** (`Fail=partial`) | D-12 combine_bodies (multibody semantics kernel-only), B-09 boolean | boolean RUNTIME VERIFIED `walk 2026-09-06`; D-12 partial | named bodies + body management UI; D-14 rename = SCAFFOLD |
| 7 | Surface modelling | **TESTED** (F-01 sew, F-02 offset) — 12 of 14 F rows ABSENT | Family F | commissioning §22 (sew via F-01/D-05) | patch/boundary/trim/extend/freeform ABSENT |
| 8 | Assembly | **TESTED** (E-01…E-06, E-11; `Fail=partial` on E-08 interference UI) | Family E | 15 assembly tests green (solver: coincident/distance/perpendicular/parallel/angle); E-07 concentric ABSENT; E-13 live UI solve ABSENT | no installed journey (RT NONE on every E row); Angle solver honesty per census |
| 9 | Drawings | **WIRED** (G-01/G-03/G-04 doc generation; G-02 IMPLEMENTED — 0 component callers) | Family G | 14 engdoc tests green | interactive sheet workspace ABSENT (G-05…G-18 all ABSENT: views, dims, title block, PDF) |
| 10 | GD&T / PMI / MBD | **ABSENT** | G-09 ABSENT; no PMI family | census absence scan (`grep gdt: 0`) | census GD&T tranche |
| 11 | Sheet metal | **ABSENT** | no sheet-metal family; G-17 bend table ABSENT | census family index | census tranche |
| 12 | Weldments | **ABSENT** | G-16 weld symbols ABSENT | census absence scan | census tranche |
| 13 | Frame | **ABSENT** | — | census/master baseline | census tranche |
| 14 | Fasteners | **ABSENT** | — | census/master baseline | census tranche |
| 15 | Interoperability | **TESTED** (H-01/H-02 individually RUNTIME VERIFIED) | Family H | 9 interop + 11 step-parser tests green; `walk 2026-09-06` STEP import/export; H-09 IGES live path | H-03…H-08 exports are `WIRED reg-dead` (registered, no UI caller — dead-end honesty recorded in census); STL/OBJ/DWG/IFC import ABSENT |
| 16 | Measurement | **WIRED** (I-01…I-07) + **TESTED** numerics (K-10) | Families I, K | 7 measurement kernel tests + frontend `measurementResults`/`measurementResults` suites green | radius/diameter query blocked (documented blocker); I-08…I-11 mass/thickness/clearance/centroid ABSENT |
| 17 | Automation & extensibility | **SCAFFOLD** | Family O (registry entries; O-03 `reg-dead`, zero subscribers) | census invoke scan: commands exist, no caller | macros/API unconnected — no behaviour behind the menu |

## 3. First tool group (G2 tranche 1) — scope status

Scope as mandated: reference planes/axes · sketch-on-plane · line/circle/rect/arc ·
coincident/horizontal/vertical/dimensional constraints · sketch save/load ·
extrude + cut-extrude · feature tree with deps · viewport selection/inspection ·
undo/redo + reopen.

| Scope item | Status | Evidence / source | Honest note |
|---|---|---|---|
| Reference planes/axes | **IMPLEMENTED** (B-11/B-12) + **WIRED** (C-17 mgmt) | census B-11/B-12: `CreateWorkPlane`/`CreateWorkAxis`, commissioning §22 CONNECTED | **metadata-only, no OCCT** — the datum exists as a record, not a B-rep plane; never presented as a modelling surface |
| Sketch-on-plane | **RUNTIME VERIFIED** (entry + draw) — census A-36 added | stage3 2026-09-25: Tools → 2D Sketch entry (marker `Export SVG`, `sketchScreenVisible: true`), circle drawn on the sketch grid, bridged → built → persisted (`stage3-sketch-20260925.json`) | plane = the sketch environment's implicit 2D plane; **no user-selectable datum plane** (B-11/B-12 metadata-only) — `Persist=partial` noted in census A-36; stage2's `false` was a detection artifact |
| Sketch line / arc / circle | **WIRED** (A-02/A-03/A-04, draw via `SketchCanvas`) | census; A-26 canvas tests (3) + screen tests (4) cover line/point drawing + restore | drawing tools are wired-with-tests but their census rows stay WIRED (kernel-solve mocked in jsdom) |
| Sketch **rect** | **ABSENT** | `SketchTool` = select/point/line/arc/circle/spline/dimension/trim/extend — no rect variant | rectangle exists only as the parametric extrude **profile** (`ModellingPanel` `profileShape: "rectangle"`); scope discrepancy recorded, not papered over — **census A-35 ABSENT row appended (2026-09-25)** |
| Coincident / horizontal / vertical / dimensional constraints | **TESTED** | A-11/A-12/A-13/A-17 (plus A-14…A-16, A-18/A-19, A-21…A-23); A-20 `sketch_solve` TESTED, 5 kernel sketch tests | typed validation, honest-failure tests; RT NONE (unit level) |
| Sketch save/load | **RUNTIME VERIFIED** (A-24) | stage3 2026-09-25: Save → 9,137-byte file carrying `sketch` (1p/1s/0c) → restart → Open Project → counts identical three ways (`countsMatch` + `countsMatchFile` true); recovery `Reload model` also preserved the session sketch (152 ms) | sketch-scoped: the approved **feature** is not persisted — D-14 observation (§4) |
| Sketch → extrude bridge | **RUNTIME VERIFIED** (A-25) | stage3 2026-09-25: canvas circle → `Sketch Profile` → counts `1p/1s/0c` → Plan enabled → Approve → `Built. Measured volume 1885740.9903172737 mm³` (fragment-reassembled UIA text); honest refusal of open/branch/multi-loop (Plan stays disabled) still unit-tested | — |
| Extrude | **RUNTIME VERIFIED** | census B-05 `walk 2026-09-06`; GT-4 stage2 (2026-09-24) + **stage2b GREEN 2026-09-25 on the fixed build** (plan/built PNGs, measured volumes) | stage2b supersedes the pre-fix capture |
| Cut-extrude | **ABSENT as a dedicated op** | `PlannedOperation::ExtrudeProfile { profile, vector_mm }` has no cut flag (`plan/mod.rs:46`); no `CutExtrude` variant | real material removal is `BooleanActive { Subtract }` (B-09 RUNTIME VERIFIED, tool-body required) or `HoleActive` — two gated ops, not one profile-driven cut; **census B-15 ABSENT row appended (2026-09-25)**; tranche-2 work |
| Feature tree with deps | **WIRED** (C-18) | tree built/renamed by operation order; dependency column maintained | new entries not persisted (census evidence); → TESTED needs tree persistence tests |
| Viewport selection / inspection | **WIRED** (I-12/I-13/I-14) | selection service → `InspectionPanel`; geometry 134 tests behind it; frontend `selection.test` (5) | panels wired, no dated runtime capture |
| Undo / redo | **WIRED** (source) | `hooks/useUndoRedo.ts` (`summary.undo_depth`), `ApplicationShell` undo/redo buttons, `undo_snapshot/undo_operation/redo_operation/undo_redo_summary` all registered (`main.rs:2052-2055`); kernel plan/undo tests 11; `ModellingPanel.tsx:410` snapshots before each op | **census M-15 row added (2026-09-25)** — stack resets on model load (`main.rs:601-602`); no dated runtime capture, button→restore path not journey-proven |
| Reopen | **RUNTIME VERIFIED** for the source+sketch leg; **D-14 gap** for feature/authorship | stage3 2026-09-25: Save (76 ms) → restart (524 ms) → Open Project (141 ms) → sketch counts identical three ways; recovery banner present on reopen (D-12) and never gated the flow | base model + import history restored; approved feature NOT in file (`approved_operations: []`, `geometry_summary` = base box) and authorship counter absent → **D-14** (product scope question, §4); "identical state" is therefore partial — recorded, not claimed |

## 4. G2 hygiene — UI defect batch (authoritative record: `UI_DEFECTS_FOUND_2026-09-24.md`)

| ID | Sev | Status (2026-09-25) |
|---|---|---|
| D-01 stuck panel over nav | MEDIUM | OPEN — SOURCE LOCATED (orphaned `ExperienceModeSwitcher.css` never imported → unstyled 2-line switcher overflows the 34 px industrial header row; width-dependent, reconciles boot vs user captures); design decision + runtime verification required |
| D-02 green VERIFIED on empty chain | MEDIUM | fix implemented + 6 tests (`auditIntegrityState` empty/unknown states; label "No records yet — nothing to verify") — runtime pending |
| D-03 chat list/thread contradiction | LOW-MED | fix implemented via Phase 2A session coherence — runtime pending |
| D-04 provider quota + stale banner | MEDIUM | banner-lifecycle fix implemented (regression tests); quota exhaustion OPEN (gateway-side) |
| D-05 duplicate window controls | LOW | OPEN — SOURCE LOCATED (custom `shell-window-controls` at `ApplicationShell.tsx:176-180` + native decorations default-on: no `decorations` key in `tauri.conf.json`, no drag-region); second `×` glyph not isolated; product decision required |
| D-06 "Revolv" typo | LOW | **FIX VERIFIED — closed (runtime re-demo 2026-09-25)**: hint read back exact (`d06-revolve-hint-20260925-032421.json` result OK, `hintExactFound` true, typo pattern absent, PNG) + regression test |
| D-07 kernel ops unreachable (nameToId/refetch) | MEDIUM | **FIX VERIFIED — closed (runtime re-demo 2026-09-25)**: pre-fix dump `stage2-final-20260924-144818.txt` = 13 buttons with all nine dropped names absent → post-fix `gt4-chamfer-built-20260925-012307.png` = 22 with all nine; refetch proven by stage3's 9 → 22 transition; +7 tests (domain 26-name table + `capabilityEpoch`) |
| D-08 AI timeouts too short | MEDIUM | fix implemented (10 s → 90 s test; 30 s → 90 s stream bound) — runtime pending |
| D-09 stale provider chip / stale lastError | LOW-MED | fix implemented (`findActiveTextProvider` precedence, refresh-after-credential, lastError clear) + 3 tests — runtime pending |
| D-10 sketch-first save affordance / sample auto-load | MEDIUM | OPEN — OBSERVATION (journey surface; batch scope) — source `StepViewer.tsx:323/371-373/1599-1601` |
| D-11 summaries `role=separator` invisible to UIA; sketch toolbar occluded pre-invoke | LOW | OPEN — OBSERVATION (a11y/automation; workaround proven in stage3 script) |
| D-12 recovery snapshot survives Save → stale banner | LOW | OPEN — OBSERVATION (mechanism: project-scoped clear, `StepViewer.tsx:526`) |
| D-13 op palette not refetched after model load | MEDIUM | OPEN — SOURCE LOCATED (`ModellingPanel.tsx:243` deps, `:466` sole epoch bump; `:215-216` comment claims unwired model-change refetch); surfaced by stage3, probe-proven |
| D-14 approved feature + authorship not persisted into project file | MEDIUM* | OPEN — OBSERVATION (*product scope question) — `stage3-sketch.zylforge.json`: `approved_operations: []`, history import-only, `geometry_summary` = base; sketch persists, feature/authorship do not |

Verification (2026-09-25): desktop **775/775** (91 files, `tsc -b` exit 0),
workspace cargo **842/842**, kernel lib **721/721**, kernel cloud-http **739/739**.
**No defect is closed until the rebuilt installed app re-demonstrates it** —
**D-06 and D-07 now meet that bar**; D-01/D-02/D-03/D-04/D-05/D-08/D-09 remain
open or runtime-pending; D-10…D-14 are recorded observations (not fixed — batch scope).

## 5. Promotions — completed 2026-09-25 & what remains

Completed against the rebuilt fixed build (each with dated artifacts in §1):

1. ✅ Rebuilt unsigned Tauri build → reinstalled to `.verified-install` (stage1b
   01:22, exit 0, exe 53,582,848 bytes).
2. ✅ Re-ran the chamfer journey on the fixed build (stage2b 01:23 GREEN — extrude
   and chamfer both built, measured volumes).
3. ✅ GT-4 stage3 sketch journey GREEN 03:01 (entry → draw → bridge → build →
   save → restart → reopen) — **A-24/A-25 → RUNTIME VERIFIED** and the
   sketch-on-plane entry proven (census **A-36** row added at RUNTIME VERIFIED).
4. ✅ **C-02 chamfer → RUNTIME VERIFIED** on post-fix stage2b evidence.
5. ✅ Census header L8 rewritten; gap rows appended: **M-15** undo/redo (WIRED),
   **A-35** sketch-rect (ABSENT), **B-15** cut-extrude (ABSENT), **A-36**
   sketch-on-plane (RUNTIME VERIFIED); record total **396 → 399**.
6. ✅ `G1_FINAL_EVIDENCE_LEDGER` §12/§13.7 + `G1_CLOSURE_AND_G2_HANDOVER`
   §1/§3/§9/§10/§12 updated; `UI_DEFECTS_FOUND_2026-09-24.md` closed D-06/D-07
   and filed D-10…D-14.
7. ❌ User's four 13:29–13:33 screenshots NOT catalogued — file paths unknown
   (blocker, needs user input for `media/REAL_PRODUCT/CAPTURE_LOG.md`).

Remaining:

8. D-04 (also D-02/D-03/D-08/D-09) runtime verification only via an AI-side
   installed-app re-demo — the CAD journeys did not touch those surfaces.
9. New observations D-10…D-14 (§4) — recorded, not fixed (batch scope); D-14 in
   particular needs a product answer on feature/authorship persistence.
10. Next G2 step: expand the foundational group (Loft, Sweep, Revolve, Hole,
    Shell, Patterns, Mirror); ~19 kernel ops still lack dated journey legs.

## 6. Honest limitations

- **Tests ≠ runtime.** Cells below TESTED rest on green output from this
  session, never on observed app behaviour; RUNTIME VERIFIED cells cite dated §1
  captures. Nothing in this matrix renders the viewport — journeys gate on UIA
  text, file state, and OCCT-measured volumes, not on visual inspection of the
  built geometry.
- **The 2026-09-24 stage1/stage2 captures remain pre-fix** and are cited only as
  superseded history; all promotions above rest on the 2026-09-25 stage1b/stage2b/
  stage3/D-06 captures taken on the rebuilt fixed build.
- **Feature persistence is not demonstrated — D-14:** reopen restores the base
  source + sketch only; `approved_operations` is empty and the authorship counter
  was absent post-restart. Whether feature/authorship persistence is v0.1.0 scope
  is an open product question — recorded, not claimed.
- **D-13:** the op palette refetches on mount and after a build, but not after
  model load — a freshly opened project shows only the 9 constructive ops until
  the first build bumps the epoch.
- **Workplanes are metadata-only** (B-11/B-12): no OCCT surface behind them.
- **Cut-extrude and sketch-rect are absent** despite appearing in the
  first-tool-group scope — recorded as ABSENT (census B-15 / A-35) rather than
  reinterpreted; revolve remains PARTIAL (half-turn, `Fail=partial`).
- **Vision capability of `z-ai/glm-5.3` is unverified** (adjacent programme):
  `visionEligible` is a structural wire-format statement only.
- **Code signing remains a separate blocker**; local builds are unsigned.
  SolidWorks images remain references only.
- **W1-10** (23/40 media ledger sources absent) and **W1-08** (ESLint blocked on
  the dependency-install mandate) remain open.
- Public Claim Matrix: **NO CHANGE**.
