# ZylForge MR — Toolchain Status

**Date:** 2026-08-17  
**Repository:** `C:\Projects\zylforge-mr`  
**Protected path:** `C:\Projects\zylforge` — not inspected for implementation and not modified  
**Scope:** Phase 0 toolchain discovery only

## Repository/toolchain identity

| Item | Evidence | Status |
|---|---|---|
| Active repository | `git rev-parse --show-toplevel` | VERIFIED: `C:\Projects\zylforge-mr` |
| Branch | `git status --short --branch` | VERIFIED: `master` |
| HEAD | `git rev-parse HEAD` | VERIFIED: `9fdd060` |
| Rust | `rustc`, `cargo` available | VERIFIED |
| Node/npm/npx | executable discovery | VERIFIED |
| Tauri | `apps/desktop/src-tauri` and manifest | VERIFIED |
| React/Vite | `package.json`, `src/main.tsx` | VERIFIED |
| OCCT geometry | Rust kernel source/tests | VERIFIED |
| Protected repository | existence check only | VERIFIED: not used as active project |

## Current working-tree state

- 7 modified tracked files.
- 21 untracked Git status entries, including directories.
- Existing user changes were preserved.
- No reset, checkout, commit, push, or deletion performed.
- `usb-demo/zylforge-desktop.exe` remains an untracked generated artifact.

## Fresh verification

| Command | Result |
|---|---|
| `cargo test --workspace` | VERIFIED: 20 passed, 0 failed |
| `npx tsc --noEmit` | VERIFIED: exit 0 |
| `npm run build` | VERIFIED: Vite build passed; 91 modules transformed |
| `npm test` | VERIFIED: 1 file, 13 tests passed |
| `git diff --check` | VERIFIED: passed; CRLF warnings only |

Vitest emitted Vite/esbuild deprecation warnings. They did not fail the test run.

## Project-local skills

Current `.cline/skills/` contains 15 skill files:

```text
zylforge-ai
zylforge-audit
zylforge-collaboration
zylforge-core
zylforge-design-system
zylforge-education
zylforge-engineering
zylforge-figma
zylforge-institutional
zylforge-mcp
zylforge-qa
zylforge-security
zylforge-stitch
zylforge-uiux
zylforge-xr
```

They are **AVAILABLE AS FILES**. File presence is not proof that their external MCP dependencies are connected.

## MCP/tool status

| Tool/MCP | Configured | Authenticated | Invoked/tested | Status |
|---|---:|---:|---:|---|
| Filesystem/terminal | N/A | N/A | Yes | CONNECTED in current Hermes session |
| Git | N/A | N/A | Yes | CONNECTED in current Hermes session |
| Web/browser research | N/A | N/A | Limited | AVAILABLE; browser attach previously required interactive approval |
| TestSprite CLI | `opencode.json` | Yes | CLI preflight yes | AUTHENTICATED, NO PROJECT |
| TestSprite project | No project returned | N/A | Project list invoked | NOT CONFIGURED |
| Stitch | No | No | No | BLOCKED |
| Figma | No | No | No | BLOCKED |
| Playwright executable | No | N/A | Discovery only | NOT FOUND / NOT VERIFIED |
| GitHub | No | No | No | BLOCKED |
| FreeCAD | No evidence | N/A | No | NOT VERIFIED |
| Fusion 360 | No evidence | N/A | No | NOT VERIFIED |
| Unreal | No evidence | N/A | No | NOT PRESENT / FUTURE ONLY |

Environment-variable presence was checked by name only:

- `TESTSPRITE_API_KEY`: SET
- `OPENAI_API_KEY`: UNSET in this shell
- `FIGMA_TOKEN`: UNSET
- `STITCH_API_KEY`: UNSET
- `GITHUB_TOKEN`: UNSET

No secret values were read or printed.

## Design-reference status

The product-owner supplied concept images are recorded as directional input in:

```text
docs/design/ZYLFORGE_UIUX_DIRECTION.md
```

The referenced image-analysis tool was not available in this session. No independent visual extraction or Stitch/Figma design inspection is claimed.

## Toolchain blockers

1. Stitch requires configuration and authentication.
2. Figma requires configuration and authentication.
3. Playwright is not installed or verified.
4. TestSprite has valid CLI authentication but no project and no deployed target URL.
5. Browser interaction remains unverified because Chrome remote-debugging approval was required.

## Decision

Phase 0 is complete as an audit. No toolchain connection was fabricated and no credentials were invented. No product implementation should begin from MCP assumptions that are not listed as tested above.
