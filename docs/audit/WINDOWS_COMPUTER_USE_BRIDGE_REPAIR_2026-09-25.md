# Windows Computer Use Bridge Repair — 2026-09-25

## Scope and preservation baseline

This is a bridge-only forensic record. No ZylForge product source, Public Claim
Matrix, REAL_PRODUCT media, credentials, or existing commissioning evidence was
changed. No reset, cleanup, or stash operation was performed.

| Check | Observed value |
| --- | --- |
| Intended repository | `C:\Projects\zylforge-mr` |
| HEAD | `49c5abebee5f5b58988e8c998eeb3cf60d507783` |
| Staged files | 0 |
| Stash | `stash@{0}: WIP on main: dff9876 style(fea, sync): apply cargo fmt to FEA IPC and sync commands` |
| Pre-existing worktree entries | 240 (the requested baseline said 239; this report does not alter or normalize them) |
| Commissioning audit | Present and intentionally unmodified: `docs/audit/AI_ENGINEER_RUNTIME_COMMISSIONING_2026-09-25.md` |

## Forensic finding

The Windows UI-control bridge is not implemented in the ZylForge repository.
It is supplied by the Codex runtime package:

`C:\Users\MBARIESERVICESLTD\AppData\Local\OpenAI\Codex\runtimes\cua_node\df473e5367fa2b42\bin\node_modules\@oai\sky`

Its configured unified-control launcher enables only `browser` surfaces
(`CUA_REPL_ENABLED_SURFACES=browser`). The native Windows helper and adjacent
runtime files are present, including:

- `...\@oai\sky\bin\windows\codex-computer-use.exe`
- `...\@oai\sky\bin\windows\swift\x64\codex-computer-use-swift.exe`
- `...\@oai\sky\bin\windows\swift\x64\manifest.json`
- `...\@oai\sky\bin\windows\swift\x64\MSVCP140.dll`
- `...\@oai\sky\bin\windows\swift\x64\VCRUNTIME140.dll`
- `...\@oai\sky\bin\windows\swift\x64\VCRUNTIME140_1.dll`

The launcher resolves its helper from an absolute package-relative path, not
from the ZylForge repository working directory. Its native-pipe mode requires
`SKY_CUA_NATIVE_PIPE_DIRECTORY`; no ZylForge asset directory is read by that
launcher. Therefore a product-code asset-path change would not repair this
bridge.

## Reproducible bridge feedback loop

The approved control-surface inventory was run without targeting or modifying
any window. It returned no native apps and failed before window enumeration:

```text
Browsers: Error: Unable to load browser request-header policy. Retry the browser command.
```

The failure originated in the generated bridge runtime at:

`C:\Users\MBARIE~1\AppData\Local\Temp\.tmpu2HcjQ\kernel.js:1595`

The generated runtime directory exists and contains `kernel.js` and
`worker-runtime.js`. This establishes a red-capable bridge-only test: the
control-surface inventory must successfully enumerate a native Windows surface
before an application can be targeted.

## Asset-path preflight / doctor evidence

The following absolute-path preflight was run from
`C:\Projects\zylforge-mr`. It uses the deterministic per-user asset location
`%LOCALAPPDATA%\ZylForge\computer-use\assets`, creates missing directories
recursively, and verifies a unique test file can be created and deleted. The
test file is removed immediately; no user content is removed.

| Item | Resolved absolute path | Exists | Writable | Create/delete test | Error |
| --- | --- | --- | --- | --- | --- |
| Process working directory | `C:\Projects\zylforge-mr` | yes | n/a | n/a | none |
| Executable directory | `C:\Projects\zylforge-mr.verified-install` | no | no | not attempted | none (directory absent) |
| Asset directory | `C:\Users\MBARIESERVICESLTD\AppData\Local\ZylForge\computer-use\assets` | yes | yes | passed | none |
| Temporary directory | `C:\Users\MBARIESERVICESLTD\AppData\Local\Temp` | yes | yes | passed | none |

The preflight created the asset directory recursively and logged its resolved
path. It did not fall back to a relative path. This proves neither permissions,
antivirus, nor path length prevents creation in the proposed deterministic
asset location. It does **not** claim that the vendor-managed Codex bridge uses
that location, because its installed configuration does not expose such a
setting.

## Exact remaining blockers

1. The required executable is absent:
   `C:\Projects\zylforge-mr.verified-install\zylforge-desktop.exe`.
   Windows reports `ERROR_FILE_NOT_FOUND` (2). Consequently the stated
   SHA-256 cannot be independently verified and the executable cannot be
   relaunched.
2. The approved bridge is configured browser-only and its inventory fails on
   request-header-policy loading before native window targeting. The exact
   observed generated-runtime path is
   `C:\Users\MBARIE~1\AppData\Local\Temp\.tmpu2HcjQ\kernel.js:1595`.
3. No source or supported configuration hook for the kernel-assets writer was
   found in the ZylForge repository. Editing the vendor-managed Codex runtime
   would be outside this repository and is not a safe repair.

## Commissioning status

No executable was launched, no ZylForge window was targeted, and none of the
seven commissioning journeys was attempted. No journey is marked pass or fail.
No vision capability is marked LIVE.

## Required handoff

Provide the missing verified-install directory/executable and a Codex runtime
configuration that enables the Windows native control surface (or an official
bridge build exposing its asset-directory setting). Then rerun the bridge
inventory, verify native window targeting, and only then execute the seven
commissioning journeys with screenshots and structured logs after every state
transition.
