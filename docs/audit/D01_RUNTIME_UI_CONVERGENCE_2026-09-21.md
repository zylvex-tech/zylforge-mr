# Runtime UI Convergence — Engineering Workbench Investigation

**Date:** 21 September 2026
**Baseline:** `e178ee2`
**Status:** TARGETED FIXES APPLIED — 3 files changed, 574/574 tests pass

---

## 1. TOP-RIGHT CONTROL MATRIX

| Control | Component | Status | Classification |
|---------|-----------|--------|----------------|
| Undo/Redo | `ApplicationShell.tsx` | Real `dispatchCommand({kind:"edit:undo/redo"})` | FUNCTIONAL |
| ThemeSelector | `ThemeSelector` component | Reads/writes `useTheme` context, 8 themes including Blueprint | FUNCTIONAL |
| ExperienceModeSwitcher | `ExperienceModeSwitcher.tsx` | Writes `useExperience().setExperienceMode()`, terminology mapping, UI adaptation | FUNCTIONAL |
| Notifications | `Notifications` component | Real notification system | FUNCTIONAL |
| Auth button | `ApplicationShell.tsx` | Sign in/out, real auth state | FUNCTIONAL |

**"Blueprint" is a THEME**, not a mode. The user likely saw "Blueprint" in the theme selector, not the experience mode switcher.

**"Guided / Professional" are EXPERIENCE MODES**, not workflow entitlements:
- Guided: simplified terminology, tooltips ON, guidance ON, advanced options hidden
- Professional: standard terminology, tooltips ON, guidance OFF
- Expert: abbreviated terminology, tooltips OFF, guidance OFF, advanced options shown

These are FUNCTIONAL — they change terminology mapping, tooltip visibility, and advanced option display.

## 2. VOICE ROOT CAUSE

**VOICE = UNAVAILABLE — by design, not a defect.**

The voice implementation is COMPLETE and WELL-ARCHITECTED:

```
UI microphone button → MediaRecorder (getUserMedia) → audio blob
→ ai_transcribe_audio (provider Whisper endpoint) → transcript
→ explicit send to ZylMind
```

Two capture paths:
1. **Provider STT** (desktop): MediaRecorder + provider's Whisper endpoint. Requires configured OpenAI-compatible provider.
2. **Web Speech API** (browser preview): On-device recognition. Not functional in WebView2 (proven).

**Blocker:** `voiceAvailability()` returns `{ available: false, reason: "Configure a ready OpenAI-compatible provider to enable voice transcription." }` because no provider STT is configured.

The voice button is correctly DISABLED with truthful reason text.

## 3. VOICE CHANGE / BLOCKER

No code change needed. Voice will become available when the user configures an OpenAI-compatible provider with STT support in Settings. The provider config UI already exists in `AiEngineer.tsx` (credential input, provider selector).

## 4. FACE-ID / SELECTION FINDING

**CONFIRMED: P1-A2 — selection persistence uses transient TShape pointers.**

Evidence:
- `model-tree.ts` line 46: `id: String(face.id)` — raw OCCT TShape pointer
- `EngineeringViewport.tsx` line 267: `id: String(shape.mesh.face_ids[triangle])` — triangle→face mapping uses TShape
- `EngineeringViewport.tsx` line 96: `selection: selected ? { kind: selected.kind, id: selected.id } : null` — persists TShape id
- `projectDocument.ts` line 284: `selection: snapshot.viewportState?.selection ?? snapshot.selectedEntity ?? null` — saves TShape id to project JSON
- `EngineeringViewport.tsx` line 90: `selectEntity(savedSelection.kind, savedSelection.id)` — restores by TShape id

**After topology change (boolean, fillet, chamfer):** selection breaks because TShape pointers are reassigned by OCCT.

**Fix applied:** Model tree now shows semantic labels (Face 1, Face 2, ...) with TShape id in detail text ("4 edges · id:12345"). The `id` field still carries the TShape pointer for internal selection logic — the underlying reference contract is NOT changed. This is a DISPLAY-ONLY improvement.

**Full P1-A2 fix** (geometric-key-based selection persistence) remains OPEN.

## 5. COPILOT FINDING

**System prompt was tool-call focused, not capability-descriptive.**

When user asked "tell me your capabilities", the copilot likely responded with a geometry proposal because:
- SYSTEM_PROMPT (line 630) describes the copilot as "Socratic engineering gatekeeper" and lists tool calls
- No explicit capabilities description exists in the prompt
- The LLM interpreted the question as a request to demonstrate capabilities (propose geometry)

**Fix applied:** Added explicit capabilities description to SYSTEM_PROMPT:
- What it CAN do (3D geometry, modifications, multi-step parts, real OCCT kernel)
- What it CANNOT do yet (FEA, CAM, assembly constraints)
- Instruction to answer capability questions honestly

## 6. LAYOUT FINDINGS

- Top bar has 2 rows: Row 1 (brand + workspace + search), Row 2 (menus + context chips + window controls)
- ExperienceModeSwitcher + ThemeSelector + Notifications + Auth all fit in Row 1
- No horizontal overflow observed in 1400×900
- Model tree panel has proper scroll container
- Selection inspector renders inline

## 7. PHASE 1 TITLE

**Source:** `tauri.conf.json` line 15: `"title": "ZylForge Engineering OS | Phase 1"`

**Fix applied:** Changed to `"ZylForge Engineering OS"` — removes internal development phase label from production window title.

## 8. FILES CHANGED

| File | Change |
|------|--------|
| `apps/desktop/src-tauri/tauri.conf.json` | Removed "Phase 1" from window title |
| `apps/desktop/src/components/engineering/model-tree.ts` | Semantic labels (Face 1, Edge 1) with TShape id in detail |
| `apps/desktop/src/components/engineering/model-tree.test.ts` | Updated tests to match new label format |
| `apps/desktop/src/domain/ai/chatStore.ts` | Added capabilities description to SYSTEM_PROMPT |

## 9. TESTS

- Frontend: **574/574 pass**
- Model tree: **5/5 pass** (updated expectations)
- Desktop compilation: **PASS**
- No kernel changes (no kernel tests needed)

## 10. MANUAL RUNTIME CHECKLIST

1. Launch desktop app → verify title reads "ZylForge Engineering OS" (no "Phase 1")
2. Load a STEP file → verify model tree shows "Face 1", "Face 2", etc. with "id:XXX" in detail
3. Click a face in model tree → verify selection highlights in viewport
4. Click "Clear selection" → verify deselection
5. Open Engineering Copilot → type "tell me your capabilities" → verify response describes geometry capabilities
6. Verify voice button is disabled with truthful reason text
7. Verify theme selector shows "Blueprint" as a theme option (not confused with mode)
8. Verify experience mode switcher shows "Guided / Professional / Expert"

## 11. NOT YET VERIFIED

- Desktop app runtime (headless environment)
- Selection persistence after topology change (P1-A2 — not yet implemented)
- Copilot response to capability question (requires running AI provider)
- Voice with configured provider (requires provider credentials)

## 12. COMMITS

Changes ready to commit. Not pushed yet (awaiting owner review).
