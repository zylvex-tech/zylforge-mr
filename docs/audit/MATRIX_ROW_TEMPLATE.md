# ZylForge Matrix Row Template

## Column definitions
| Column | Required content | Never contains |
|---|---|---|
| Capability | Short, stable name — matches an existing row unless a genuinely new capability is being added | A vague feature area ("AI stuff") |
| User journey | One arrow-chain sentence: literal action → action → result | Implementation detail |
| Frontend | What UI/component exists, named specifically | "UI exists" with no component name |
| Native/backend | What backend/service/kernel logic exists, named specifically | Assumed backend not yet written |
| Persistence | What is actually saved, where, and how (or "None") | "Persistence TBD" |
| Security | The actual boundary enforced (or "absent" if none) | Silence on security when it matters |
| Tests | Concrete test count/type, e.g. "25 native + 84 kernel tests" | "Tested" with no number/type |
| Runtime verification | The exact installed-app journey run and its result, or "NOT VERIFIED" | "Should work" / "Probably fine" |
| Dependencies | What this is blocked or gated on, if anything | Blank when a real dependency exists |
| Status | Exactly one of: LIVE, PARTIAL, SCAFFOLD, MOCK, PLANNED, BLOCKED | Any other word, or two statuses hedged together |
| Blocking reason | Only filled for BLOCKED/PARTIAL — the specific mechanical reason | A restated status ("it's partial because it's partial") |
| Next action | The single most useful next step | A wishlist of unrelated future features |

## Blank row (copy this)
| Capability | User journey | Frontend | Native/backend | Persistence | Security | Tests | Runtime verification | Dependencies | Status | Blocking reason | Next action |
|---|---|---|---|---|---|---|---|---|---|---|---|
| _ | _ -> _ -> _ | _ | _ | _ | _ | _ | _ | _ | _ | _ | _ |

## Worked example (for calibration — matches the real matrix)
| Capability | User journey | Frontend | Native/backend | Persistence | Security | Tests | Runtime verification | Dependencies | Status | Blocking reason | Next action |
|---|---|---|---|---|---|---|---|---|---|---|---|
| STEP import | Choose STEP -> isolated parser -> OCCT result -> viewport | StepViewer and upload validation | Rust isolated parser, OCCT, Tauri IPC | Source path/project reference | Size limits, sibling-only production parser, bounded child output | 25 native + 84 kernel tests include parser paths | Installed import not verified | Current-source package, GUI | PARTIAL | Installed user journey missing | Clean install and load sample/external STEP |

## Rules for the updater skill when applying this template
1. Copy the blank row shape exactly — column count and order never change.
2. Fill "Runtime verification" last, after evidence exists — not as a placeholder while planning the work.
3. If a cell would otherwise be empty, write "None" or "absent" explicitly — never leave a cell blank.
4. "Status" and "Runtime verification" must agree: a LIVE status requires
   a described, passed installed-app journey in that same row, not "tests pass."
5. When editing an existing row, only change the cells with new evidence —
   leave the rest identical to avoid rewriting history that's still true.
