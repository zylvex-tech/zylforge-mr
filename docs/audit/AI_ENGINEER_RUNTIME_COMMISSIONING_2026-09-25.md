# AI Engineer runtime commissioning — 2026-09-25

## Result

**Commissioning status: BLOCKED before UI interaction.** No test below is recorded as
passed, failed, or fixed on the strength of source code or automated tests. The
installed application was launched, but this environment's approved Windows desktop
automation bridge could not obtain a targetable window or capture its UI. Continuing
would require inventing screenshots, UI state, provider traffic, or clipboard
results, which this report does not do.

**Image understanding: UNVERIFIED.** In particular, there is no successful installed
runtime response showing that `z-ai/glm-5.3` received or understood an image.

This document is an internal evidence record. It makes no change to the Public Claim
Matrix, does not add media to `media/REAL_PRODUCT`, and does not change product claims.

## Preservation and build identity

| Field | Recorded value |
|---|---|
| Commissioning journey ID | `AIE-COMMISSION-20260925-071433-WIN10-49C5ABE` |
| Recorded at | `2026-09-25T07:16:08.5498139+01:00` |
| Source HEAD | `49c5abebee5f5b58988e8c998eeb3cf60d507783` |
| Source worktree state | 239 porcelain entries; 0 staged entries — deliberately preserved |
| Preserved stash | `stash@{0}: WIP on main: dff9876 style(fea, sync): apply cargo fmt to FEA IPC and sync commands` |
| Platform | `Microsoft Windows NT 10.0.26200.0` |
| Installed executable | `C:\Projects\zylforge-mr\.verified-install\zylforge-desktop.exe` |
| Product/file version | `ZylForge Desktop` / `0.1.0` |
| Executable SHA-256 | `5462D0EADD117AA3509D65B9B67DBAE19B8E963E7B5DD6C42DB92931AF3462D6` |
| Executable process | PID `34156`, started `2026-09-25T07:14:33.2691231+01:00` |
| Provider/model exercised in this pass | None / none |

The executable process was observed after launch. That is process evidence only; it
does not establish that a particular screen, control, message, attachment, gate, or
provider request worked.

## Commissioning control limitation

The approved installed-app driver was initialized twice and failed before it could list
or target a desktop window with:

```text
failed to write kernel assets: The system cannot find the path specified. (os error 3)
```

The available browser automation surface also reported no native apps. Therefore there
was no safe, auditable way to inspect the currently launched ZylForge UI, focus the
composer, use the operating-system clipboard, press controls, restart and re-open the
application, or capture a screenshot. No alternate UI automation, local UIA scripting,
or source-only substitute was used.

## Per-test structured runtime log

All timestamps below inherit the journey recorded above. `BLOCKED_BEFORE_INTERACTION`
means no visible result was observed and it must not be read as a product failure.

| Test | Runtime log | Result | Required evidence absent |
|---|---|---|---|
| 1 — New AI session | `event=ui_driver_unavailable; app_process=34156; action=not_attempted` | **BLOCKED_BEFORE_INTERACTION** | Clean `+ New` state; send; automatic title; rename to `CNC table design`; close/reopen persistence screenshot/log. |
| 2 — Clipboard text | `event=ui_driver_unavailable; clipboard_access=not_attempted; provider_request=not_sent` | **BLOCKED_BEFORE_INTERACTION** | Composer paste, literal multi-paragraph text, assistant receipt, and non-execution of HTML/script. |
| 3 — Clipboard image | `event=ui_driver_unavailable; clipboard_image=not_attempted; attachment_send=not_sent` | **BLOCKED_BEFORE_INTERACTION** | Thumbnail, filename, dimensions, MIME, attachment status, remove/re-add, and outgoing attachment. No kitchen image was supplied with this commissioning request, and no substitute screenshot was created. |
| 4 — Provider truthfulness | `event=ui_driver_unavailable; selected_provider=unobserved; selected_model=unobserved; vision_request=not_sent` | **UNVERIFIED** | Current provider capability metadata, actual image request format, provider response/error, and a grounded visual-only reply. |
| 5 — Mixed clipboard | `event=ui_driver_unavailable; mixed_clipboard=not_attempted` | **BLOCKED_BEFORE_INTERACTION** | Retained text plus binary image payload; URL-only non-download behaviour. |
| 6 — Gate integration | `event=ui_driver_unavailable; image_engineering_request=not_sent; gate_run=not_attempted` | **BLOCKED_BEFORE_INTERACTION** | Gate payload with message, attachment ID, MIME, image hash, provider/model, vision-used status, and visible provenance/approval/error state. |
| 7 — Existing known defects | `event=ui_driver_unavailable; defect_surfaces=not_observed; fixes_applied=0` | **NOT_RETESTED** | Installed-app observations for the stale banner, empty-chain badge, Guided/Professional popover, duplicate controls, sidebar/thread consistency, provider status, and `Revolv` spelling. |

No defect was fixed during this pass: none was reproduced in an inspectable installed
runtime, as required by the commissioning scope.

## Evidence separation

### 1. Source evidence — implementation context only

`docs/audit/AI_ENGINEER_MULTIMODAL_SESSION_AUDIT.md` records the Phase 2A/2B/2C
implementation: session coherence, image clipboard/picker UI, image metadata/chips,
and text-plus-image wire/adapters. It also explicitly says that image input and session
flows remain **not runtime verified**. The source model allows structural delivery to
OpenAI-compatible, Anthropic, and local-Ollama adapters, but a structural path is not
proof that any particular hosted model accepts image input.

`docs/audit/UI_DEFECTS_FOUND_2026-09-24.md` records source fixes and test coverage for
D-02, D-03, D-04 banner lifecycle, D-08, and D-09, while D-01 and D-05 remain open
design/runtime questions. Its 2026-09-25 installed evidence closes D-06 (`Revolve`
spelling) and D-07 only. Those historical records are not a re-test of the AI
commissioning journeys above.

### 2. Automated-test evidence — not rerun in this pass

The existing audit reports `tsc -b` success, desktop tests `775/775` across 91 files,
kernel lib tests `721/721`, `cloud-http` tests `739/739`, and workspace tests
`842/842` at the time of the prior fix batch. These figures are historical automated
evidence, not installed-runtime evidence and were not used to mark any row in this
report as passed.

### 3. Installed-runtime evidence — historical and current

- **Current attempt:** the executable process and build identity listed above were
  observed after launch; no UI capture was possible.
- **Prior boot evidence:** `.evidence/gt4/stage1b-install-boot-20260925.json` records
  a clean-slate boot at `2026-09-25T01:22:21.9516189+01:00`, the same source commit,
  Windows platform, version `0.1.0`, and a `1414x882` ZylForge main window. It does
  not cover these AI journeys.
- **Prior incidental session evidence:** the UI-defect audit cites a pre-existing
  conversation surviving a restart during GT-4. It is corroborative only; it does not
  prove the required fresh-session, title, rename, or attachment journey.

### 4. External-provider evidence — text only

`.evidence/gt4/stage-ai.json` records a prior **text-only** real-provider chat at
`2026-09-24T15:31:04.0205216+01:00` using provider `openai-compatible`, endpoint
`https://integrate.api.nvidia.com/v1`, and model `z-ai/glm-5.3`. It records a streamed
answer to a fillet question, while the provider connection test timed out. It contains
no image request, no image capability confirmation, no image response, and no gate
payload with attachment provenance. It cannot establish vision capability.

## Provider/model capability conclusion

| Provider/model | What the evidence establishes | Capability result |
|---|---|---|
| `openai-compatible` / `z-ai/glm-5.3` | A previous text chat completed; its connection test reported `AI_TIMEOUT`. | Text chat has historical external evidence. Image acceptance and image understanding are **UNVERIFIED**. |
| Any current configured provider/model | Not observable in this commissioning attempt. | **UNVERIFIED**. |

No image was sent during this pass. No model is being represented as text-only or
vision-capable from source metadata alone; a current selected provider must expose an
honest `vision not verified` state until a real image request produces a valid response.

## Passed and failed journeys

- **Passed commissioning journeys:** none.
- **Failed commissioning journeys:** none conclusively. A UI-driver infrastructure
  failure prevented execution; that is not attributed to the product.
- **Blocked/not executed:** Tests 1, 2, 3, 5, and 6; Test 4 remains UNVERIFIED; Test 7
  was not retested.

## Remaining defects and exact next engineering action

Known items D-01 through D-05 and D-08/D-09 remain un-retested in the installed app
for this pass. D-06 remains historically runtime-closed; D-07 remains historically
runtime-closed. No new product defect was discovered because no product surface could
be observed.

**Next action:** repair or restore the approved Windows Computer Use bridge so it can
enumerate and capture the already-running `zylforge-desktop.exe` window. Then run one
fresh, isolated commissioning session against the exact executable hash above using a
non-personal clipboard image: collect a screenshot plus structured log after every
state transition, send an image only through the selected provider's real request
format, retain the draft on rejection, and capture the Gate payload/provenance. Do not
call image understanding LIVE unless that captured provider response succeeds and is
grounded only in visible image evidence.

