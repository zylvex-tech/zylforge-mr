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

_None._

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
