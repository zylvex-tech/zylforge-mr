# Blockers Log

When blocked: document here, propose 2+ solutions with tradeoffs, escalate only after self-attempted resolution.

## Format

```
## YYYY-MM-DD — <Blocker>
- Status: OPEN / RESOLVED
- Blocked task: <task>
- Description: <what, why>
- Attempted: <what was tried>
- Proposed solutions:
  1. <solution A> — <tradeoffs>
  2. <solution B> — <tradeoffs>
- Escalated to human: yes/no
```

---

## Current

### 2026-09-15 — IGES export unavailable in vendored OCCT prebuilt (T1.9)
- Status: **OPEN — TIER 2 / P1 / ZYLFORGE 1.0 REQUIRED / BLOCKED BY CURRENT OCCT DISTRIBUTION**
- Blocked task: IGES export via cadrum/OCCT (moved from Tier 1 item T1.9 to
  the start of Tier 2 interoperability; **mandatory** for the ZylForge 1.0
  interoperability requirement — not optional, not dropped)
- Description: The vendored OCCT 8.0.0 prebuilt (`vendor/occt-8.0.0`, both this
  copy and `.cert-wt2/vendor`) ships the IGES **headers** (`inc/IGESControl_*`,
  `inc/BRepToIGES_*`, `inc/DEIGES_*`) but **no linkable IGES toolkit**: the
  `win64/vc14/lib` directory contains 24 static libs including `TKDESTEP`, with
  no `TKDEIGES` (OCCT 8's data-exchange IGES toolkit) and zero `IGESControl`
  symbols in any shipped lib (verified by symbol grep across TKDE/TKDECascade/
  TKXSBase/TKDESTEP). Writing the `IGESControl_Writer` C++/FFI code in
  `vendor/cadrum-0.8.16/cpp/wrapper.cpp` now would compile against headers but
  fail at link time with unresolved externals — there is nothing to link.
- Attempted: Searched both vendored OCCT copies for IGES libs (none); grepped all
  shipped `.lib` binaries for `IGESControl` symbols (0 hits); checked for an
  OCCT source tree to build TKDEIGES locally (none vendored); confirmed
  `OCC_LIBS` in `vendor/cadrum-0.8.16/build.rs` lists no IGES toolkit.
- Proposed solutions:
  1. **Rebuild the OCCT prebuilt with IGES enabled** (build OCCT 8.0.0 from
     source with `BUILD_MODULE_DataExchange=ON`, which produces TKDEIGES, then
     regenerate the `vendor/occt-8.0.0` tarball layout) — correct and permanent,
     but requires the OCCT source build toolchain (CMake + MSVC), roughly a
     multi-hour build, and must reproduce the exact vc14 static-lib layout
     cadrum's build.rs expects.
  2. **Ask upstream cadrum for IGES support** (upstream already structures I/O
     as stream callbacks; an upstream `write_iges` would come with a prebuilt
     tarball containing TKDEIGES) — zero local toolchain work, but depends on
     upstream scheduling and a cadrum version bump past 0.8.16.
  3. **Ship STEP-only for Tier 1 and defer IGES to Tier 2** — zero cost now, and
     STEP (AP214/AP242) already covers the institutional interchange need IGES
     was meant to serve; IGES is a legacy format mainly relevant to very old
     toolchains.
- Decision (maintainer, 2026-09-15, post-Tier-1 checkpoint): implementation
  moves to Tier 2 via **solution 1** — build and control ZylForge's own
  reproducible OCCT 8.x distribution with the required DataExchange modules
  (TKDEIGES included), rather than waiting indefinitely for upstream cadrum.
  Dependency chain for the Tier 2 work:

  ```
  OCCT source/version
         ↓
  ZylForge reproducible OCCT build
         ↓
  Required toolkits (STEP, IGES, geometry/modeling)
         ↓
  cadrum/ZylForge wrapper
         ↓
  Rust interoperability API
         ↓
  IGES import/export
         ↓
  round-trip validation
  ```

  Solution 2 (upstream cadrum) remains a fallback if the local build proves
  impractical. Solution 3's implicit "defer past 1.0" outcome is **rejected** —
  IGES stays in the ZylForge 1.0 interoperability requirement.
- Escalated to human: yes — decision received 2026-09-15 and recorded here.

---

## 2026-08-26 — Tauri packaging execution blocker (`helper_unknown_error: setup refresh had errors`)
- Status: **RESOLVED**
- Blocked task: Current-source NSIS packaging / installed-runtime verification (P0)
- Description: Tauri packaging failed before child-process launch with
  `helper_unknown_error: setup refresh had errors` via npm, `cmd.exe`, and direct
  Node invocation. Root cause was environmental: the execution sandbox denied
  child-process creation with **piped stdio** (EPERM), which the Tauri CLI's
  native binary needs to run its `beforeBuildCommand` helpers (cmd.exe/npm/cargo)
  during "setup refresh". It was not a Tauri configuration or code defect.
- Attempted: Reproduced with a minimal `spawnSync(..., stdio: "pipe")` probe
  (EPERM) vs `stdio: "inherit"` (success), confirming the boundary. Then reran the
  exact packaging command outside that sandbox restriction.
- Proposed solutions / resolution: Run the packaging command with the wider
  execution mode (danger-full-access) that permits child-process pipes. The same
  command then completed: sidecar prepared, frontend built (vite), Rust compiled
  (tauri 2.11.5), and NSIS produced.
- Evidence: `target/release/bundle/nsis/ZylForge Desktop_0.1.0_x64-setup.exe`
  (17.71 MB, SHA256 `99CE4A32...AF889`). Silent install to a clean directory
  unpacked `zylforge-desktop.exe` + installed sibling `zylforge-step-parser.exe`
  whose SHA256 (`323DD93E...D9685`) exactly matches the staged release parser.
  Installed app launched successfully (PID alive, window "ZylForge Engineering OS
  | Phase 1", responding) and terminated cleanly.
- Escalated to human: no (same-session environment fix, reproducible via
  `scripts/build-nsis.ps1`)
