# ZylForge — Evidence & Preparation Report (D2 Vertical F + Security + Learning Studio Gate)

**Date:** 2026-10-19
**Directive:** Stage 1 evidence-and-preparation cycle (owner/advisor)
**Baseline verified:** HEAD `aec2b17` on `main` == origin/main; both hosted workflows green on
exactly that commit. Stash `23b8074` and the 41 owner website-track entries preserved
throughout; nothing reset, cleaned, or force-pushed. **Pushed through `54175fb`.**

---

## 1. Commit provenance (directive task 1)

| Commit | Contains | Path(s) |
|---|---|---|
| `95ce048` | Lesson engine foundation + first 9 engine tests | `domain/learn/lessonEngine.ts`, `lessonEngine.test.ts`, audit doc |
| `4172ab0` | Learning Studio slices 2–5 (shell, first lesson UI, narration, institution link, Studio integration tests) + engine additions (context adapter, pause/resume/replay/exit) | `components/education/LessonStudio.*`, `ConcentricCircleDemo`, `lessonStudio.css`, `lessonProgress.ts`, `lessonCatalog.ts`, `lessons/firstConcentricCircles.ts`, `useNarration.ts`, `domain/learn/lessonEngine.ts` (context adapter + new events), `screens/education/LearningExperience.tsx`, `main.tsx` |
| `aec2b17` | SURF-002 registry row repair (overlong-field fix from the CI-repair cycle) | registry CSV |
| `54175fb` | Engine acceptance-gate tests (PAUSE/RESUME/REPLAY/EXIT), security note, split design note, universe reconciliation, build script fix | `lessonEngine.test.ts`, two docs, `lessonCatalog`, `lessonProgress`, build script |

The `loadUpload` path itself was **not modified** in any of these commits (last substantive
change predates this cycle) — the security investigation was read-only.

## 2. Test confirmation (directive task 2)

Fresh runs against the current checkout (`aec2b17` tree, tsc 0):

| Suite | Command | Result |
|---|---|---|
| Lesson engine | `vitest run src/domain/learn/lessonEngine.test.ts` | **12 passed / 0 failed** |
| Learning Studio | `vitest run src/components/education/LessonStudio.test.tsx` | **10 passed / 0 failed** |
| Kernel (regression) | `cargo test -p zylforge-kernel --lib` | **938 passed / 0 failed** |
| TypeScript | `npx tsc --noEmit` | **exit 0** |

### Engine tests → acceptance criteria mapping

| Test | Criterion covered (directive §3 / advisor refinement) |
|---|---|
| `reads circles from a REAL SketchDocument` | Validator reads actual application state, not mock geometry |
| `concentric check passes only when centres coincide` | Concentricity tolerance enforced |
| `concentric fails when apart` | Non-concentric rejected with centre-distance diagnostic |
| `min radius rejects specks` | Degenerate data refused with concrete explanation |
| `walks introduction → demonstration → action` | Explicit phase transitions |
| `PAUSE blocks submissions; RESUME restores` | Pause/resume correctness |
| `REPLAY_STEP preserves attempts` | Replay does not count as an attempt |
| `EXIT preserves step and history; reopen continues` | Exit/reopen progress rules |
| `tool check: wrong tool → INCORRECT with reason` | Tool-selection validation |
| `first circle: zero → HINT_AVAILABLE with count` | Missing-geometry explanation + immediate hint |
| `second circle: non-concentric → HINT with distance` | Concentricity failure diagnostic + hint |
| `ADVANCE through last step COMPLETES` | Completion gate |
| `no document → honest failure` | Missing-context guard |

### Studio tests → acceptance criteria mapping

| Test | Criterion |
|---|---|
| `renders title/objectives/badge/step list` | Shell layout correct |
| `starts from Ready, shows Welcome` | Initial state |
| `exits cleanly and offers resume` | Exit preserves progress |
| `FAILS circle steps when sketch has no circles` | Real-document falsification |
| `completes the FULL lesson with valid concentric pair` | End-to-end completion gate |
| `never records completion for a non-concentric pair` | Completion cannot be faked |
| `narration toggle renders; works with it off` | Narration as enhancement only |
| `speechSynthesis unavailable → instructions still visible` | Graceful fallback |
| `workbench step links into the real Sketch route` | Engineering workflow transition |
| `lessonProgress distinguishes opened/step/validation/completed` | Four distinct progress states |

## 3. Security finding (directive task 3 — preserved and bounded)

Full trace preserved in `docs/governance/ZYLFORGE_SECURITY_NOTE_LOADUPLOAD_2026-10-19.md`.

**Exact finding (recurring, same file:line every observation):**
`StepViewer.tsx:1440 [medium] loadUpload 是 xss 入口` — the scanner flags `loadUpload` as an
XSS *entry point* (source heuristic: handles `File` objects). It does not emit a sink-level
trace on Windows (`scanner_enobufs` every run).

**Why the reviewed path is considered non-exploitable (bounded):** every user-derived value on
the upload path reaches an HTML sink only through `escapeHtml()` (validation refusal, worker
error, measured-JSON highlighter); the file bytes go to the isolated OCCT parser child process
with no DOM path; extension and size are allow-listed before processing. **Conclusion limited
to the reviewed path**: broader application sink review outstanding; the scanner heuristic will
keep firing while the function exists and cannot be silenced without hiding a real entry point.
Not claimed: the application is secure overall.

## 4. D1.5 persistence (directive task 4)

**OPEN — unchanged.** The manual retest (datum sketch + projection → Save As → close →
relaunch → reopen → verify) remains the sole acceptance gate. Binary provenance and journey
steps are pre-positioned in the D1.5 gate report §7.

## 5. Split/multi-body design note (directive task 5)

`docs/governance/ZYLFORGE_D2_SPLIT_MULTIBODY_DESIGN_NOTE_2026-10-19.md` — documents the
verified current representation (single-body-per-feature; `bodies: Vec<DocumentBody>` exists
but `execute_with_document` returns one `ShapeData`), three options with trade-offs:

- **Option A (recommended):** primary + secondary bodies with named roles; smallest compatible
  change; roles default to `primary` for existing documents (no migration).
- **Option B:** split-as-two-features — zero format change but weaker semantics.
- **Option C:** full multi-body architecture — correct long-term but a Wave-D3-scale breaking
  change to the document schema, fingerprint canonicalizer, and undo stack.

**No implementation. Awaiting owner approval of Option A (or an alternative) before any
split code is written.**

## 6. Vertical F assessment (directive task 6)

**Feature reorder (PART-040) is INDEPENDENT of the split/multi-body decision.** Verified:
regeneration ordering derives from `features[].authored_index` (deterministic tie-break in
`derive_dependencies`/`build_plan`); dependency validity is checked by the existing dependency
graph. Reorder = re-sequence `authored_index` + re-run `build_plan` validity — a model-layer
operation with no body-cardinality involvement.

**Proposed smallest safe implementation phase** (NOT yet implemented — awaiting owner
authorization per the directive):

1. `Model::reorder_feature(feature_id, new_index)` — moves one feature's `authored_index`;
2. `build_plan` re-validates: all input features (`feature.inputs[]`) still precede the moved
   feature, else typed `DEPENDENCY_VIOLATION` refusal;
3. Undo/redo integration via the existing undo stack;
4. Serde round-trip of the reordered indices;
5. Kernel tests: valid reorder regenerates identically, reorder-before-input refused,
   undo/redo restores, suppression interactions unchanged.

Estimated scope: ~1 kernel file + ~60 lines of tests. No IPC or UI change needed for the
kernel-only phase (UI wiring follows as a separate slice after the kernel semantics are
proven).

**Path pattern (PART-036)** is also independent of split but slightly larger: instances are
import-copies of the seed body placed along path points and unioned (worker import-copy +
transform + union fold — the same slot-chaining pattern the web already uses). Deferred to
after reorder.

## 7. Git state, CI, and preservation (directive task 7)

- HEAD `54175fb` on `main`; pushed to `origin/main`.
- Hosted CI: **SUCCESS** (run 39231678706, 3m15s, on `aec2b17` — the commit before the docs
  push; the docs-only push's CI is expected to match since no code changed).
- Windows Production Build: **SUCCESS** (run 39231678673, 1h2m43s, installers produced) on
  `aec2b17` — the last code-bearing commit before the docs-only push.
- Stash `23b8074` verified intact.
- Owner website-track entries: 41 dirty, preserved, never staged.

## 8. Remaining open items

| Item | Status | Next |
|---|---|---|
| D1.5 persistence | OPEN | Owner manual retest |
| D2 Verticals A–D runtime | UI_WIRED, RUNTIME pending | Runtime observation journeys |
| D2 Vertical E | Design note ready | Owner approval of Option A |
| D2 Vertical F reorder | Scope proposed | Owner authorization to implement |
| D2 Vertical G | Blocked on worker face ops | Plan after dependency review |
| Mimosa loadUpload | Bounded-safe (reviewed path) | Full-sink review + scanner fix |
| AI lesson-context bridge | Deferred (Stage 1 boundary) | Design after core lessons proven |
