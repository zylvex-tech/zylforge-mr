# ZYLFORGE REAL PRODUCT CAPTURE LOG — Gate 1B (2026-09-18/19)

**Environment:** Windows 10 (build 26200), debug build `zylforge-desktop.exe` @ repo HEAD `06f950b` + uncommitted fix `useUndoRedo.ts` contract repair, frontend dev server `127.0.0.1:1420` (Vite 5.4.21, host pinned IPv4), Tauri 2 WebView2.
**Method:** `PrintWindow(PW_RENDERFULLCONTENT)` window-content capture (never screen-grabs — no desktop/other-window content can leak in). UI driven via UI Automation (accessibility tree), not pixel coordinates, where possible. App was driven through its own controls; no application behavior was modified to make captures attractive. The two temporary diagnostics injected during boot-crash investigation (`index.html` error reporter + vite request logger) were **reverted** after the investigation (commit history documents them).
**Privacy incident (contained):** initial `CopyFromScreen` test captured an overlapping personal browser window; file deleted immediately, tool rewritten to PrintWindow before any further capture.

## Verified defects found & fixed during capture (Gate 1A bonus)

| Defect | Severity | Status |
|---|---|---|
| Desktop app blank-window boot crash: `useUndoRedo` expected `undo_descriptions[]` arrays; kernel `undo_redo_summary` returns `last_undo_description` Optionals. `undefined[0]` render throw + no root error boundary → entire WebView unmounted on every boot. Fixed: normalized IPC contract (`last_*` fields) + defensive `normalizeSummary` + root ErrorBoundary in `main.tsx`. | **P0** (app unbootable) | FIXED, verified by capture (app renders) |
| Dev-server IPv4/IPv6 split-brain: Node ≥17 binds Vite to `[::1]` only; WebView2 resolves localhost→127.0.0.1 → ERR_CONNECTION_REFUSED. Fixed: `host: "127.0.0.1"` in vite.config + `devUrl` pinned. | P1 (dev env) | FIXED, verified |
| Release build shows only a 159×27 stub window; real window never appears (kernel inits fine). | **P1** (release build broken) | REPRODUCED, NOT FIXED — blocks release capture; next P0/P1 candidate |
| WebView2 strips `--remote-debugging-port` from `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS` in this Tauri 2 setup. | P3 (dev tooling) | documented |
| F12 devtools attach works in debug build (used for console evidence). | — | used |

## Capture register

| ID | File | Screen/Workflow | Classification | Runtime verification performed | Public-use approval |
|---|---|---|---|---|---|
| ZF-CAP-001 | `2026-09-18/ZF-CAP-001-shell.png` (+ `2026-09-19/ZF-CAP-001-shell.png` wide variant) | Engineering Workbench, kernel connected, bundled sample `box_10x20x30.step` watertight, model tree with real face/edge dimensions | **REAL_PRODUCT** | kernel status chip "Kernel: ZylForge Kernel v0.1.0 \| OCCT 8.0.0 geometry engine (real, not mock)"; live model tree | **APPROVED** for zylforge.com (hero-capable) |
| ZF-CAP-010 | `2026-09-18/ZF-CAP-010-ai-engineer.png` | AI Engineer: Socratic gatekeeper, provider registry (Offline template READY / OpenAI-compatible READY / Local Ollama NOT CONFIGURED), "secret never stored or displayed" | **REAL_PRODUCT** | provider statuses read from native registry at capture time | **APPROVED** (AI/ZylMind claims pages) |
| ZF-CAP-020 | `2026-09-18/ZF-CAP-020-education.png` | Education module library: 9 interactive modules (CAD Sketching, STEP Import & Inspection, GD&T, Materials, Machining 101, Intro FEA…), "0/9 modules completed", local-first | **REAL_PRODUCT** | module cards render with real step/quiz counts | **APPROVED** (Learn surfaces) |
| ZF-CAP-021 | `2026-09-18/ZF-CAP-021-institution.png` | Institution: workshop governance, clearance matrix (Operator/Engineer/Administrator × CAD op/STEP export/G-code/material override), "Audit chain verified — all 0 records", honestly "Not connected" | **REAL_PRODUCT** | clearance matrix renders from RBAC domain data | **APPROVED** (Institution surfaces; caption must retain honest empty-state) |
| ZF-CAP-030 | `2026-09-19/ZF-CAP-030-projects.png` | Projects surface | **REAL_PRODUCT** | renders | Approved (supporting) |
| ZF-CAP-031 | `2026-09-18/ZF-CAP-031-workspace.png` | Workspace picker | **REAL_PRODUCT** | renders | Approved (supporting) |
| ZF-CAP-040 | `2026-09-18/ZF-CAP-040-settings.png` + `2026-09-19/ZF-CAP-040-settings.png` | Settings: "API key (stored natively, never displayed)", AI AUTO-MODE "Manual — every AI proposal requires your approval before building" | **REAL_PRODUCT** | — | **APPROVED** (security/trust claims) |
| ZF-CAP-050 | `2026-09-18/ZF-CAP-050-collaboration.png` | Collaboration surface | **REAL_PRODUCT** | renders | Approved (supporting) |
| ZF-CAP-060 | `2026-09-18/ZF-CAP-060-integrations.png` | Integrations surface | **REAL_PRODUCT** | renders | Approved (supporting) |
| ZF-CAP-070/071 | `2026-09-18/ZF-CAP-070-ai-intent.png`, `ZF-CAP-071-ai-plan.png` | Intent entry + AI/provider 401 error state | **INTERNAL_EVIDENCE** (shows pre-fix stale-key 401) | demonstrates honest error surfacing | Internal only |
| ZF-CAP-072/073 | `2026-09-18/ZF-CAP-072-ai-built.png`, `ZF-CAP-073-ai-built-retry.png` | Post-approve states (missed-click attempts) | **REJECTED** (stale layout, misleading) | — | do not publish |
| ZF-CAP-080/081 | `2026-09-19/ZF-CAP-080-provider-configured.png`, `ZF-CAP-081-provider-refreshed.png` | Provider configuration, credential flow, connection test | **INTERNAL_EVIDENCE** (contains blurred key metadata from stale key; superseded) | — | Internal only |
| ZF-CAP-090 | `2026-09-19/ZF-CAP-090-ai-plan-live.png` | **Kernel plan**: "Create an axis-aligned box, 100×50×20 mm… Expected volume 100000 mm³ — the kernel will measure the real value on execution. Dimensions parsed deterministically from the request text by the kernel planner (not derived by a language model)." | **REAL_PRODUCT** | plan text produced live in-app | **APPROVED** — flagship honesty asset |
| ZF-CAP-091 | `2026-09-19/ZF-CAP-091-ai-built.png` | **Built + measured**: `primitive:box(100x50x20mm)` in model tree; "Built — V=100,000.00 mm³, 6 faces / 12 edges (measured by OCCT)" | **REAL_PRODUCT** | OCCT-measured volume matches plan | **APPROVED** — flagship |
| ZF-CAP-092 | `2026-09-19/ZF-CAP-092-step-export.png` | Export STEP path + result state | **REAL_PRODUCT** | file on disk verified (below) | **APPROVED** |
| ZF-CAP-093 | `2026-09-19/ZF-CAP-093-iges-export.png` | IGES validation refusal + copilot panel "The AI proposed a 100×50×20 mm box… create_primitive_box(dx_mm:100, dy_mm:5…" (tool-call trace visible) | **REAL_PRODUCT** | shows validation working | **APPROVED** |
| — | `C:/exports/box_100x50x20.step` (15,374 B) | ISO-10303-21 AP214, `Open CASCADE STEP processor 8.0` | **ENGINEERING_OUTPUT** | head content verified | **APPROVED** (gallery/download) |
| — | `C:/exports/box_100x50x20.igs` (13,527 B) | IGES 5.3, `Open CASCADE IGES processor 8.0` | **ENGINEERING_OUTPUT** | head verified | **APPROVED** (gallery/download) |
| — | step-parser re-import JSON (below) | Round-trip verification | **ENGINEERING_OUTPUT** | see below | **APPROVED** |

## Round-trip proof (headless, isolated process)

```
zylforge-step-parser.exe --step-parser C:/exports/box_100x50x20.step
→ ok:true | volume_mm3=99999.99999999997 (planned 100000) | is_watertight:true
  closed_shell:true | orientation_consistency:"consistent"
  6 faces / 12 edges | edge lengths exact 100/50/20 mm
  source_file:"C:/exports/box_100x50x20.step"
```

**Claim unlocked (REAL_PRODUCT, runtime-verified 2026-09-19):** "ZylForge turns a natural-language dimensioned request into a kernel plan, builds real OCCT geometry after explicit approval, measures it (V=100,000 mm³), exports STEP (AP214) and IGES (5.3), and re-imports the export watertight with identical measured volume."

## NOT captured (honest gaps)

- FEA / Simulate surface under load (engine exists; no governed capture yet).
- CAM/G-code surface.
- ZylMind chat with live cloud model (provider ready but not exercised in a capture).
- Release-build window (blocked by the P1 stub-window defect above).
- Android/iOS surfaces.

## Tools created (reusable, governed)

`docs/media/tools/capture-window.ps1` (PrintWindow capture, PID-selectable), `list-windows.ps1`, `click-at.ps1` (coordinate fallback), `uia-click.ps1` / `uia-click-class.ps1` (accessibility-tree invocation), `drive-workflow.ps1` (maximized-layout driver), `configure-ai-provider.ps1` (env-var key → native credential store; never writes the key to disk).
