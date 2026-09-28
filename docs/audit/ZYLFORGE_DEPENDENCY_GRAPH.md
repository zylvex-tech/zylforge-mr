# ZylForge — Master Dependency Graph

**Purpose.** Map the blocking edges between build groups G0–G10, the census families
(`docs/audit/ZYLFORGE_TOOL_CAPABILITY_CENSUS.md`, 399 records), and the hard gates that
constrain execution. Every edge below cites evidence from this repository or from the
companion audit documents. No edge is inferred from roadmap prose alone.

**Method.** Edges were derived from: (1) census `Dep` cells (per-record blocking ids),
(2) source-level grounding greps recorded in the census Evidence cells, (3) baseline
test evidence, (4) group definitions from the master build matrix
(`docs/audit/ZYLFORGE_MASTER_BUILD_MATRIX.md`). This document is a planning artifact:
nothing here claims a capability state — states live in the census and matrix only.

**Status model reminder (never collapsed).**
`ABSENT → SCAFFOLD → MOCK → IMPLEMENTED → WIRED → TESTED → RUNTIME VERIFIED → COMMISSIONED → PRODUCTION READY`.
A dependency edge being *satisfied* means the provider has reached the state the
consumer needs — not that the consumer has advanced.

---

## 1. Hard gates (apply across all groups)

| Gate | Rule | Blocks | Evidence |
|---|---|---|---|
| GT-1 Voice/Live ADR gate | No AI-runtime installs (Whisper, PyTorch, ONNX, CUDA, Ollama, WebRTC, speech SDKs) until `docs/architecture/VOICE_LIVE_AI_RUNTIME_ADR_DRAFT.md` selects a runtime | All G6 execution beyond planning | Master prompt rule; ADR is DRAFT (no decision ratified) |
| GT-2 Media capture gate | `media/REAL_PRODUCT` captures only from commissioned journeys; Wave B/C captures blocked until the owning journeys commission | G7 evidence packs, G10 launch media | `docs/MEDIA_RECOMMENDATIONS_2026-09-22.md` |
| GT-3 Dependency-install gate | ESLint (and any other new dev-dependency) requires explicit install authorization | G0 P2 quality tooling | Install mandate; ESLint currently absent from repo |
| GT-4 Evidence ceiling | No census cell may claim `RUNTIME VERIFIED` or higher on this session's evidence alone (source/tests/build only; no runtime capture taken this session) | Any state upgrade requiring runtime proof | Session scope: source greps + `cargo test` + prior frontend test run |
| GT-5 Git freeze | No commits, pushes, resets, or cleans until explicitly authorized; found-state preserved (13 content-diff files +1551/−92, `Cargo.toml` EOL-only, 42 untracked, 1 stash, `main` ahead 2) | All groups (process gate) | `git status` / `git stash list` captured this session |

---

## 2. Group dependency matrix (G0–G10)

Legend: **Depends on** = must be green (per its own exit bar) before this group's work
is meaningful; **Blocks** = downstream groups gated by this group; census families =
the record families this group consumes or produces.

| Group | Depends on | Blocks | Census families / records | Known blocking defects (evidence) |
|---|---|---|---|---|
| **G0 Product Integrity & Verification** | — (root) | G1–G10 (all) | Cross-cutting: registry truth, persistence, build health | P0: `learn_store_save`/`learn_store_load` invoked but never registered → silent data loss **(W1-01 GREEN: handlers + tests, workspace 791/791)**. P1: keyboard interception (`ApplicationShell.tsx` swallowed keys, registry claimed LIVE) **(W1-02 GREEN: gate + PLANNED statuses, 602/602)**, `apps/web` typecheck failures (`Nav.tsx` THEMES + `t` at :213) **(W1-03 GREEN: `tsc -b` 0 + full build exit 0)**, flaky persistence test (PID-only `tmp_dir()`) **(W1-04 GREEN: run-unique dirs, 3×10 module + workspace green)**, 8 dead IPC **(W1-07 GREEN: MARK decision — kept + annotated "backend registered, no UI caller yet", 0 UI call sites, registry 103/103 + guardrail test)**, phantom doc APIs (8 names + phantom `ZylForgeClient`, 21 methods, 0 source files) **(W1-07 GREEN: sweep = 0 across 114 md + extended truth-up; deferred: plugin/menu + LMS fiction)**; homepage dangling CTAs + media-ledger sources **(W1-09 GREEN / W1-10 capture-blocked)**. P2: no ESLint **(W1-08 OPEN, install-gated)**; bundle 1,663.85 kB |
| **G1 Engineering Model Foundation** | G0 (persistence integrity) | G2, G3, G4, G9 | A (34), B (14), C (20), D (14), M (14) | Sketch surface wired (`sketch_solve` registered `main.rs:2047`, `SketchCanvas.tsx` 1,339 lines) but **no sketch persistence, no sketch→extrude bridge, 0 frontend sketch tests**; kernel 14 constraint variants vs canvas 12 types (union drift); M-family lifecycle records mostly ABSENT; **physical-properties mass defect CLOSED (G1-01 GREEN: workbench grams-as-kg 1000× display error fixed via `massForVolume ÷ 1000`, hand-calc tests 16.2 g kernel / 0.27 kg frontend, CAD matrix §8 Mass → VALIDATED)** |
| **G2 Core CAD Tool Universe** | G1 | G3, G4, G5, G9 | All A–P (278 records) | Breadth work only meaningful on a persistent, regenerating model; `PlannedOperation` = 26 variants (16+10 union), `FeatureKind` = 27 (26 + STEP import) |
| **G3 Analysis & Verification** | G1, G2 (geometry inputs) | G4 (analysis-informed mfg), G7 (verification evidence), G10 | FEA (16), I (16), K (16) | FEA is the healthiest specialist: `fea_supported_check:1252`, `fea_mesh_generate:1268`, `fea_run_analysis:1370`, `fea_run_thermal:1398`, `fea_run_modal:1440`, `topopt_run:1525` registered + invoked from `FeaPanel.tsx` with tests; buckling/contact/harmonic/report ABSENT (FEA-13…16) |
| **G4 Manufacturing & Fabrication** | G2, G3 | G5 (fabrication deliverables), G10 | CAM (24), L (14), FAB (12), COST (8) | CAM core TESTED (36 kernel tests + CamPanel.test) but `cam_extract_face_boundary` = reg-dead (`main.rs:1657`, 0 frontend invokes); turning/simulation/5-axis/adaptive ABSENT; FAB 10/12 ABSENT (only FAB-09 SCAFFOLD); COST margin/tax/erp ABSENT |
| **G5 Industrial Verticals** (structural steel first) | G2, G4 (drawings + fabrication docs) | G7, G10 | STR (18), PIP (12), ELE (10) + drawing G (18) | **STR entirely ABSENT** (0 structural module in kernel's 25 pub mods); owed cross-deps: G-16 weld symbols → **STR-12 ABSENT**, G-17 bend table → **FAB-11 ABSENT**; PIP/ELE entirely ABSENT |
| **G6 ZylMind + Live/Voice AI** | **GT-1 (ADR gate)**, G0, P (18) | G7 (AI governance), G9 (assistant surfaces), G8 (learning loops) | P (18), parts of O (16) | No STT/TTS/runtime code present; `debug_voice_log` = registered-but-dead IPC; installs prohibited until ADR ratifies |
| **G7 Evidence / Governance / Enterprise** | G0, GT-2 | G10 | N (20), RT cells across all 399 records | 12 of 399 RT cells are now dated (8 × `walk 2026-09-06`; A-24/A-25/A-36 via GT-4 stage3 and C-02 via stage2b, 2026-09-25) — the remaining RT cells are `NONE`; fake permission hooks (`CapabilityContext.tsx:196–214`); `submission_attest` + `submission_model_evaluate` registered-but-dead |
| **G8 Knowledge / Learn / UX** | G0 (learn persistence), G2–G4 (docs must match reality) | G9 (help surfaces), G10 | Help corpus: 114 md files (18 top + 12 sub + ~100 articles), 20 media placeholders; api help group media 100% absent | Learn-progress save/load broken (same P0 as G0 — `learnProgressStore.ts`); help content drifts from capability truth (phantom doc APIs) |
| **G9 Platform & Connected Ecosystem** | G0, G2, G6, G8 | G10 | H (20), O (16), DT (10), registry/routes | Registry = `PRODUCT_COMMANDS` 68 (LIVE 64, PLANNED `edit.cut/copy/paste` since W1-02, PARTIAL `auth.sign-in`) + `PRODUCT_ROUTES` 38 (LIVE 37, PARTIAL `/auth/signin`) = 106 (101 LIVE · 3 PLANNED · 2 PARTIAL); digital twin kernel-only (12 tests: state, time-series, ingest, alerts, smoothing, MQTT×4, OPC-UA hello) — **DT-08 network loop ABSENT, DT-09 UI ABSENT, DT-10 historian ABSENT**; DXF export exists (`interop.rs:308`, test :644) but `interop_export`/`interop_export_iges` reg-dead |
| **G10 Commissioning & Commercial Release** | G0–G9 (each per its exit bar) + GT-2 | — (terminal) | All 399 records must reach their target states; E2E op inventory per commissioning matrix §22 | Cannot start media/E2E commissioning until owning journeys reach `RUNTIME VERIFIED` (GT-2, GT-4) |

---

## 3. Critical path

The shortest chain whose completion makes every other group's work *verifiable*:

```
G0 (P0 persistence + build truth)
  └─> G1 (model persistence + sketch→feature bridge + constraint union)
        └─> G2 (A–P breadth on a regenerating model)
              ├─> G3 (FEA / inspection / integrity on real geometry)
              │     └─> G4 (CAM + fab docs + costing on analysed geometry)
              │           └─> G5 (steel first: STR on drawings + fab docs)
              ├─> G6 (blocked by GT-1 until ADR ratifies)
              └─> G7 (evidence capture starts only once runtime proof exists)
                    └─> G8 (docs/learn track reality, never lead it)
                          └─> G9 (platform surfaces over stable features)
                                └─> G10 (commissioning + release)
```

Parallelizable after G1: **G6 planning** (ADR drafting — no installs) and **G8 audit of
help drift** can proceed while G2/G3 build. G7 evidence capture is serial behind GT-2.

---

## 4. Cross-group blocking edges (census `Dep` targets owed across groups)

| Source record | Owes | Target record | Target state today | Consequence |
|---|---|---|---|---|
| G-16 drawing.weld_symbol | weld symbol schedule | **STR-12** steel.weld_symbols | ABSENT | G-16 cannot rise above ABSENT until STR-12 exists |
| G-17 drawing.bend_table | sheet-metal bend table | **FAB-11** fab.bend_table | ABSENT | G-17 blocked identically; `k.factor`/`sheet metal` greps = 0 |
| H-18 pointcloud.import | point-cloud core | **PC-01** pointcloud.core | ABSENT | No point-cloud module (kernel 25 pub mods; crates grep = 0) |
| J-07 material.fatigue (WIRED) | static analysis path | **FEA-01** fea.run_analysis | TESTED | **Satisfied** — J-07 flows via `fea.ts:119` / `main.rs:1370` |
| L-12 plate.list | cut/stock list kernel | **G-02** engdoc.cut_list | IMPLEMENTED (corrected this session) | Kernel kerf + cut list exist (`engdoc/mod.rs:194/201/207/405`); L-12 still needs its own plate-list surface — **L-12 owns plate list, FAB must not re-row it** |
| FAB-10 fab.plasma_cut | kerf math | engdoc cut list (kernel) | kernel owns kerf | kerf evidence = `engdoc/mod.rs:194/246/265/430` (kernel, not UI-only) |
| A-04 sketch (WIRED) | persistence + sketch→extrude | G1 foundation work | open | Sketch cannot reach TESTED without persistence + bridge + tests |
| Learn progress (P0) | save/load IPC registration | `learn_store_save`/`learn_store_load` | **unregistered** | Data-loss defect: invokes exist, handlers do not → G0 cannot close until W1-01 lands |

### Dependency conflicts resolved (do not re-open without new evidence)

1. **G-02 status conflict** — legacy claim "WIRED | EngDoc screen" contradicted by zero
   component callers (`engdoc_generate_cut_list`: only `engdoc.ts:75`, `main.rs:1782/2040`;
   `EngineeringPackagePanel.tsx:111` imports `generateDrawing, generateBom` only).
   **Resolved:** census row corrected to IMPLEMENTED, UI `— (no component callers)`;
   reg+inv remains valid.
2. **Plate-list duplication** — L-12 `plate.list` exists (ABSENT, Dep G-02). FAB family
   deliberately contains **no** plate/cut-list row. **Resolved:** single owner = L-12.
3. **Kerf ownership** — kerf lives in the kernel (`engdoc/mod.rs`), not frontend-only.
   **Resolved:** FAB-10 evidence cites kernel lines.
4. **Operation-count drift** — matrix "26 `PlannedOperation` variants" (16+10 union) vs
   commissioning §0 (24 geometry + workplane/workaxis = 26) vs `FeatureKind` 27
   (26 + STEP Import). **Resolved:** all three are consistent; 27 = 26 + import.

---

## 5. Wave-1 seed edges (see `docs/audit/WAVE1_EXECUTION_BOARD.md`)

| Wave-1 item | Unblocks |
|---|---|
| W1-01 register `learn_store_save`/`learn_store_load` | G0 P0 exit; G8 learn-progress truth |
| W1-02 keyboard interception fix + honest cut/copy/paste statuses | G0 P1 UX truth; G8 |
| W1-03 `apps/web` typecheck fix | G0 P1 build health; G9 web surface |
| W1-04 flaky persistence test → unique per-test dirs | G0 P1 verification trust (flaky = no trust) |
| W1-05 native project lifecycle verify/complete | G0 P1; M-family (G1) entry condition |
| W1-06 credential re-scan | G0 P0 security |
| W1-07 8 dead IPC + phantom doc APIs — wire or remove, honestly | G0 P1 registry truth; G7/G9 |
| W1-08 ESLint (last, behind GT-3) | G0 P2 quality tooling |

---

## 6. Evidence ceiling statement

This graph cites source locations, test counts, and prior baseline runs
(`cargo test --workspace`: **790 passed / 0 failed / 0 ignored**; frontend **600/600**
from the prior session). **No census cell claims `RUNTIME VERIFIED` or higher on this
session's evidence alone.** Runtime capture (GT-4) is future work owned by G7.
