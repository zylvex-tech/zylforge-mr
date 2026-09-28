# AI Engineer — Multimodal & Session Forensic Audit

- **Date:** 2026-09-24
- **Scope:** the AI Engineer screen's composer and attachment pipeline, clipboard/paste
  handling, provider/model registry, provider adapters, gate-evaluation contract,
  Tauri commands, chat/session persistence, current tests and runtime evidence.
- **Method:** source inspection only ("Repository is Truth"). Every classification below
  cites the exact source location or evidence file. Tests are NOT runtime verification;
  runtime claims require dated installed-app evidence (none is asserted here for the
  changes introduced by this audit's follow-up work).
- **Status vocabulary:** LIVE (implemented AND demonstrated in the installed app with
  dated evidence), PARTIAL (implemented + unit-tested, no installed-app demonstration),
  MOCK (test-only double visible in product paths), STUB (wired but inert), BROKEN
  (present but contradicts its own contract), BLOCKED (correct code, external blocker),
  MISSING (no source exists).

---

## 1. Architecture map (as-found)

```
AiEngineer.tsx (composer, chips, gate cards)
  ├─ attachments.ts        validate → read → AttachmentDescriptor {id,name,kind,summary,context}
  │    text  → context block injected as a system message (chatStore.buildChatRequest)
  │    step  → kernel `load_step_bytes` → measured summary → context block
  ├─ chatStore.ts          thread state; buildChatRequest → {provider,model,messages[{role,content}],
  │                        temperature,tools} → Tauri `ai_chat_stream_start` / `ai_chat_send`
  ├─ gateStore.ts          `gate_evaluate` decision card (parseGateResponse, provenance)
  ├─ providerConfig.ts     4 configs → localStorage `zylforge-ai-providers`; credential → OS vault;
  │                        capability report ← Tauri `ai_capabilities`
  └─ ChatSessionSidebar.tsx + sessionStore.ts
                           localStorage `zylforge-ai-sessions` (index) + `zylforge-ai-chat-{id}`

Tauri (apps/desktop/src-tauri/src/commands/ai.rs, gate.rs)
  ai_chat_send / ai_chat_stream_start → serde into kernel `ChatRequest`
  ai_transcribe_audio, ai_register_provider, ai_capabilities, gate_evaluate

Kernel (crates/kernel/src/ai/)
  chat.rs      ChatRequest/ChatMessage, validate_chat_request, template reply, stream worker
  providers/cloud.rs   OpenAiCompatibleProvider, AnthropicProvider   (no Gemini exists)
  providers/local.rs   LocalProvider (Ollama)
  providers/template.rs  offline TemplateProvider (explicit is_template: true)
```

Wire shape (kernel `chat.rs:45-65`): `ChatMessage { role: String, content: String }`
with `#[serde(deny_unknown_fields)]`. **Text-only by construction.**

---

## 2. The three reported problems — root causes

### P1 — "Unsupported file images.jpg. Supported: txt, csv, json, md, step, stp."

- **Source:** `apps/desktop/src/domain/ai/attachments.ts:68-84` (`validateAttachment`),
  reached from `AiEngineer.tsx:292-309` (`onFiles`) via the picker's
  `accept=".txt,.csv,.json,.md,.step,.stp"` (`AiEngineer.tsx:799`).
- `attachmentKindForName` (`attachments.ts:52-57`) recognises only TEXT_EXTENSIONS +
  STEP_EXTENSIONS; every other extension returns `null` and the validator emits the
  rejection string. **Classification of image attachment acceptance: MISSING** (by
  design of the current model, not by a typo).

### P2 — Pasted image cannot become visual input

- **No paste handler exists on the AI Engineer screen.** The only `onPaste` in the whole
  renderer is `components/EmailVerification.tsx:69` (OTP digits). Grep for
  `onPaste|clipboardData|addEventListener("paste")` over `apps/desktop/src` returns that
  one file. No drag/drop handler exists either (`onDrop|onDrag` in `components/ai`: 0).
- Even if bytes were captured, **no path carries them to a provider**: kernel
  `ChatMessage` has no image field; a grep for
  `image|vision|multimodal|base64|data:image` across `crates/kernel/src/ai` returns
  **zero matches**; `buildChatRequest` (`chatStore.ts:675-708`) emits
  `{role, content: string}` only (`aiContract.ts:9-12`).
- **Classification: MISSING at every layer** (UI capture, wire contract, kernel
  serialization, provider adapters).

### P3 — Poor sessions ("New chat 16:40"), un-renamable, list ≠ displayed thread

Four independent source defects compose this:

1. **`loadSessions()` is dead code.** `sessionStore.ts:216-220` is never called from any
   component (grep: only the definition + docs). The sidebar's `sessions` state therefore
   starts empty every boot → the "No chats yet" contradiction in defect D-03
   (`UI_DEFECTS_FOUND_2026-09-24.md`, user captures 13:29/13:33). After a restart the
   index exists on disk but is never hydrated, so renames/past sessions appear to vanish.
   **Classification: BROKEN.**
2. **`switchSession` is never wired.** `chatStore.ts:1040-1057` (save current → load
   target → set `activeSessionId`) has no caller. Sidebar clicks call only
   `setActiveSession(s.id)` (`ChatSessionSidebar.tsx:86,88`), which moves the highlight
   without touching the displayed thread → **list/thread divergence**. **BROKEN.**
3. **`+ New` only mints a meta row.** `handleNewChat` → `createSession()`
   (`ChatSessionSidebar.tsx:15-17`) sets `sessionStore.activeSessionId` but the chat
   thread keeps showing the old conversation, still pointed at by the old
   `chatStore.activeSessionId` (always `null` — see 4). **BROKEN.**
4. **`refreshSessionMeta` is dead code** (`sessionStore.ts:148-163`) → the title stays at
   its seed `"New chat"` (`sessionStore.ts:111`) forever; the list renders
   `title + formatTime(updatedAt)` (`ChatSessionSidebar.tsx:109-114`), which is what the
   user reads as **"New chat 16:40"**. Title generation from the first message exists
   (`generateTitle`, `sessionStore.ts:90-94`) but its only caller is unreachable.
   **STUB → effect: BROKEN naming.**
5. **`activeSessionId` is never persisted** (`initialChatState.activeSessionId: null`,
   `chatStore.ts:885`), so even a wired switch would not survive a restart; message
   persistence for sessions (`persistSessionMsgs`) is reachable only from the unwired
   `switchSession`. **STUB.**

Rename itself (`renameSession`, `sessionStore.ts:138-142`) persists correctly — it is
*unreachable* after restart (defect 1) and *misattributed* while the list diverges from
the thread (defect 2), which is why it presents as "cannot be meaningfully renamed".

---

## 3. Capability classification

| # | Capability | Status | Evidence (source / file) |
|---|---|---|---|
| 1 | Socratic flow: intent → assistant turn → `gate_evaluate` → card → approve | **LIVE** | `gateStore.ts` + `gate_evaluate` kernel tests (`src-tauri/main.rs:3126+`) + stage-2 journey (`.evidence/gt4/stage2-final-20260924-144818.txt`) + user captures 13:29–13:33 |
| 2 | Chat text + streaming to a real provider | **LIVE** | `.evidence/gt4/stage-ai.json`, `gt4-ai-chat-20260924-153104.png` — provenance `openai-compatible · z-ai/glm-5.3 · model-derived · streamed`, persistence across restart |
| 3 | Composer file picker — text (.txt/.csv/.json/.md) | **PARTIAL** | `attachments.ts` + 12 unit tests (`attachments.test.ts`); no installed-app attachment capture |
| 4 | Composer file picker — STEP measurement | **PARTIAL** | `load_step_bytes` path + 2 unit tests; no installed-app capture |
| 5 | Attachment chips + remove-before-send | **PARTIAL** | `AiEngineer.tsx:749-764,754-760`; no dedicated test as-found |
| 6 | Image attachment (picker/drop/paste) | **MISSING** | `attachments.ts:52-84` rejects; no `onPaste`/`onDrop` in `components/ai` |
| 7 | Preview thumbnails / dimensions / MIME / size | **MISSING** | `AttachmentDescriptor` (`attachments.ts:19-25`) has no such fields |
| 8 | Clipboard text paste into composer | **MISSING** | no paste handler on the AI screen (browser default still inserts text) |
| 9 | Image bytes on the wire contract | **MISSING** | `aiContract.ts:9-12` `ChatMessagePayload {role, content}` |
| 10 | Kernel `ChatMessage` image field | **MISSING** | `chat.rs:45-50`; 0 matches for image/base64/vision in `crates/kernel/src/ai` |
| 11 | OpenAI-compatible adapter image serialization | **MISSING** | `cloud.rs:205-209` (chat), `chat.rs:713-719` (stream worker) — `content: m.content` string |
| 12 | Anthropic adapter image blocks | **MISSING** | `cloud.rs:359-364`, `chat.rs:725-740` |
| 13 | Local Ollama adapter image field | **MISSING** | `local.rs:190-196` |
| 14 | Gemini adapter | **MISSING** | no `gemini` match anywhere in `*.rs`; registry exposes openai-compatible/anthropic/local/template only |
| 15 | Vision eligibility model (`visionEligible`) | **MISSING** | no modality data in `RichProviderCapability` (`providerConfig.ts:103-115`) |
| 16 | Provider registry + config persistence | **LIVE** | `providerConfig.ts` localStorage `zylforge-ai-providers` + stage-ai restart evidence |
| 17 | Credential handling (OS vault, raw key never in renderer/repo) | **LIVE** | `credential_set` path + `providerConfig.ts:518-531`; NVIDIA key probe evidence (session record) |
| 18 | OpenAI-compatible adapter (non-stream + stream worker) | **LIVE** | stage-ai streamed chat evidence (see #2); mock-transport tests `cloud.rs:415+` |
| 19 | Anthropic adapter | **PARTIAL** | mock-transport unit tests (`cloud.rs:506+`, `chat.rs` SSE parsers); no runtime evidence in this workspace |
| 20 | Local Ollama adapter | **PARTIAL** | unit tests (`local.rs:283+`); no runtime evidence |
| 21 | Offline template provider | **LIVE** | honest `is_template: true` reply, kernel test `chat.rs:1096+`; preview banner `AiEngineer.tsx:441-446` |
| 22 | Voice STT (mic → provider `/audio/transcriptions`) | **BLOCKED** | direct probe 2026-09-24: NVIDIA endpoint HTTP 404; honest handling fix implemented in D-04 (tests green, runtime pending) |
| 23 | Session list hydration | **BROKEN** | `loadSessions` never called (§2.1); defect D-03 |
| 24 | Session ↔ thread switching | **BROKEN** | `switchSession` never called (§2.2) |
| 25 | `+ New` behavior | **BROKEN** | mints meta only; thread/highlight diverge (§2.3) |
| 26 | Session title generation | **BROKEN** | `refreshSessionMeta` unreachable → permanent "New chat" + clock (§2.4) |
| 27 | Session rename | **PARTIAL** | `renameSession` works + persists, but unreachable across restart while hydration is broken (§2.5) |
| 28 | Legacy thread persistence (restart) | **LIVE** | `persistChatMessages`/`loadChatMessages` + stage-ai restart evidence + `chatStore.test.ts:352+` |
| 29 | Per-session message persistence | **STUB** | `persistSessionMsgs` reachable only from unwired `switchSession` (`chatStore.ts:1045`) |
| 30 | `activeSessionId` persistence | **MISSING** | `initialChatState` hard `null` (`chatStore.ts:885`) |
| 31 | Gate request/response contract | **LIVE** | `gateStore.ts:51-61,120-144` strict parse + tests (`gateStore.test.ts:139+`) |
| 32 | Local/private status | **LIVE** | chat + sessions in renderer localStorage; only provider-bound requests leave the machine |

Legend for what is deliberately NOT claimed: no installed-app run has demonstrated
image input end-to-end; nothing in this audit asserts image understanding, OCR, or
provider vision success.

---

## 4. Tests as-found (current inventory)

- `domain/ai/attachments.test.ts` — 14 tests (extension, caps, measured shape, read,
  load_step_bytes, processAttachment).
- `domain/ai/chatStore.test.ts` — pure helpers, send flows, persistence (legacy key).
- `domain/ai/sessionStore.test.ts` — **does not exist.**
- `components/ai/ChatSessionSidebar.test.tsx` — **does not exist.**
- `components/ai/AiEngineer.test.tsx` — 2 tests (D-04 voice lifecycle), chatStore mocked.
- `domain/ai/gateStore.test.ts`, `providerConfig.test.ts`, `voice.test.ts`, `markdown.test.ts`.
- Kernel: `cargo test -p zylforge-kernel --lib --features cloud-http` → **723 passed /
  EXITCODE=0 (2026-09-24)**; workspace `cargo test --workspace` green (2026-09-24).

## 5. Runtime evidence as-found (`.evidence/gt4/`)

- `stage-ai.json` + `gt4-ai-chat-20260924-153104.png` — provider READY, streamed chat,
  restart persistence (OK_TEST_TIMEOUT on the connection test).
- `stage2-final-20260924-144818.txt` + plan/built PNGs — gate → approve → OCCT build.
- `stage-ai-chat-fail-20260924-151017/152426.txt` — honest provider failures recorded.
- **No evidence exists for image input or session-list flows** → those classifications
  stay source-level until an installed-app journey runs.

## 6. Constraints carried into Phase 2

1. Additive changes only — the Socratic gate flow, kernel execution, credential
   handling, themes, navigation, and evidence discipline stay untouched.
2. Images reach a provider **only** through the real `ChatRequest` → adapter path;
   `visionEligible` is a structural statement about the provider family (which wire
   format it accepts), never a claim that a given model interpreted pixels. A provider
   that rejects image input must surface its real error.
3. Session fixes must make the list, the highlight, and the displayed thread the same
   state at all times (hydrate → wire → persist → register).
4. Everything ships with unit tests; runtime verification is a separate, later,
   evidence-producing step.

## 7. Phase 2 implementation results (2026-09-25)

All three phases below are **implemented and unit-tested**; none is RUNTIME
VERIFIED. The Public Claim Matrix is unchanged.

### 7.1 Phase 2A — session coherence

- One source of truth: `ACTIVE_SESSION_KEY = "zylforge-ai-active-session"` in the
  chat store (`loadActiveSessionId`/`persistActiveSessionId`); `loadSessions()`
  preserves the active session instead of dropping it; `refreshSessionMeta()`
  updates count/last-message/title in place; `attachSession`/`detachSession` wire
  the sidebar; `switchSession` swaps coherently; the session mirror subscription
  deliberately skips id-changes; the sidebar hydrates/opens/creates/deletes through
  the store; AiEngineer hydrates on mount and registers its session on first use.
- Effect: the list, the highlight, and the rendered thread read the same state —
  the D-03 contradiction class is fixed at the store level.

### 7.2 Phase 2B — image input (renderer)

- New `domain/ai/attachments.ts` image model: 4 MiB/image, 6 images/message caps;
  `resolveImageMime` (declared MIME wins; `image/jpg`→`image/jpeg`; decode probe is
  the real gate); `validateAttachment`; `imageSendVerdict` (template-offline or
  unknown provider family → the image is **excluded with an inline note**, never
  silently dropped; openai-compatible/anthropic/local-ollama → structural send);
  `bytesToBase64` chunked; injectable `probeImageDimensions` for thumbnails.
- Composer: file picker (accept `.png,.jpg,.jpeg,.webp,.gif` + MIME), drag-and-drop
  (footer handlers + `aie-drop-active`), Ctrl/Cmd+V image paste AND text paste AND
  mixed clipboard, multiple images per message, remove-before-send chips with
  thumbnail + `width×height · mime · bytes` metadata, honest inline
  `imageNotes`, keyboard-accessible buttons with aria-labels.
- `buildChatRequest` carries `images` only on user-role messages when the verdict
  passes; excluded images append `[image not sent to the model — …]`; missing bytes
  become session-only notes; `AiEngineer.send` passes `providerKind`.

### 7.3 Phase 2C — kernel wire (Rust)

- `ImageAttachment {mime_type, data_base64}` on `ChatMessage` with
  `#[serde(default)]` — pre-image payloads still deserialize (text-only wire shape
  byte-identical, asserted); `deny_unknown_fields` still rejects unknown fields.
- Validation: `SUPPORTED_IMAGE_MIME_TYPES` (png/jpeg/webp/gif),
  `MAX_IMAGES_PER_MESSAGE = 8`, `MAX_IMAGE_BASE64_CHARS = 5_592_408` (≈4 MiB),
  base64 structural checks (multiple-of-4 length, charset, ≤2 terminal padding),
  images-on-user-turns-only.
- Adapter serialization: OpenAI content parts with `data:` URLs, Ollama `images`
  array, Anthropic base64 `source` blocks — wired into both the streaming
  (`stream_request` arms) and non-streaming (cloud/local) paths.

### 7.4 Verification at time of writing

- Desktop: `tsc -b` exit 0; **775/775 tests across 91 files** (Phase 2A+2B touched
  suites: 101/101; AiEngineer 15/15).
- Kernel: lib **721/721** (707 baseline + 14 image tests); `cloud-http`
  **739/739** (723 baseline + 16, incl. 2 streaming-body tests).
- Workspace `cargo test --workspace` re-run recorded with the fix batch (see the
  G2 evidence ledger).

### 7.5 Still NOT established (runtime + capability)

1. Image input has never been driven through the installed app (paste → chip → send
   → provider response). No evidence file exists for it.
2. Whether `z-ai/glm-5.3` actually accepts/vision-processes image input is
   **unverified** — `visionEligible` stays a structural wire-format statement; the
   first real provider-path probe will surface either a genuine response or the
   provider's genuine error.
3. Session sidebar flows (switch/rename/persist across restart) await the
   installed-app journey leg.
