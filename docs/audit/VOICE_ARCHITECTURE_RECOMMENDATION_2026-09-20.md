# VOICE ARCHITECTURE RECOMMENDATION

| Field | Value |
|---|---|
| **Date** | 2026-09-20 |
| **Status** | BLOCKED — no audio libraries installed |
| **Prior audit** | `VOICE_ARCHITECTURE_AUDIT_2026-09-19.md` (203 lines) |

---

## 1. CURRENT STATE

### Evidence
- `ai_transcribe_audio` IPC command registered in `main.rs`
- No audio libraries in `Cargo.toml` dependencies
- No audio permissions configured in `tauri.conf.json`
- No STT/TTS pipeline exists
- No audio runtime installed
- `VOICE_ARCHITECTURE_AUDIT_2026-09-19.md` confirms no audio runtime

### Status
**BLOCKED** — Voice is a registered stub. No STT/TTS pipeline exists. No audio permissions configured.

---

## 2. ARCHITECTURE OPTIONS

### Option A: Local STT/TTS (Privacy-First)
- **STT:** Whisper.cpp (local, no network)
- **TTS:** Local TTS engine (e.g., Piper, Coqui)
- **Pros:** Full privacy, works offline, no API costs
- **Cons:** Large model downloads, slower inference, limited language support

### Option B: Cloud STT/TTS (Quality-First)
- **STT:** OpenAI Whisper API, Google STT, Azure STT
- **TTS:** OpenAI TTS, Google TTS, Azure TTS
- **Pros:** High quality, fast inference, many languages
- **Cons:** Requires network, API costs, privacy concerns

### Option C: Hybrid (Recommended)
- **STT:** Local Whisper.cpp for offline, cloud API for quality
- **TTS:** Local Piper for offline, cloud API for quality
- **Pros:** Best of both worlds, graceful degradation
- **Cons:** More complex implementation

---

## 3. RECOMMENDATIONS

### For the 20–30 September Execution Master Prompt

1. **Do not include voice in any demo or marketing.** No audio pipeline exists.

2. **Do not install audio libraries yet.** Product is not stable enough.

3. **Do design the voice architecture** so it can be implemented cleanly later:
   - STT pipeline (local + cloud)
   - TTS pipeline (local + cloud)
   - Audio permissions (microphone, speaker)
   - Real-time streaming (WebSocket)
   - Language detection
   - Noise cancellation
   - Voice commands (engineering-specific)

4. **Focus on the core product first.** Voice can be added once the product works end-to-end.

---

## 4. VOICE ARCHITECTURE (Future)

### Components Needed

| Component | Purpose | Priority |
|---|---|---|
| STT pipeline | Speech-to-text | P3 (when voice features needed) |
| TTS pipeline | Text-to-speech | P3 (when voice features needed) |
| Audio permissions | Microphone/speaker access | P3 (when voice features needed) |
| Real-time streaming | Live audio processing | P3 (when voice features needed) |
| Language detection | Auto-detect spoken language | P4 (when multilingual needed) |
| Noise cancellation | Clean audio input | P4 (when quality needed) |
| Voice commands | Engineering-specific commands | P4 (when voice UX needed) |

### Implementation Approach

1. **Start with STT** — Simple transcription (offline-first)
2. **Add TTS** — Simple speech output (offline-first)
3. **Add audio permissions** — Microphone/speaker access
4. **Add real-time streaming** — Live audio processing
5. **Add language detection** — Auto-detect spoken language
6. **Add noise cancellation** — Clean audio input
7. **Add voice commands** — Engineering-specific commands

---

## 5. VOICE IN COMPETITIVE LANDSCAPE

### SolidWorks
- No voice features
- No STT/TTS
- Manual input only

### Autodesk
- No voice features
- No STT/TTS
- Manual input only

### ZylForge (Opportunity)
- Voice-native engineering could be a differentiator
- "Hey ZylForge, create a 10mm box" — NL → geometry
- "Hey ZylForge, run FEA on this part" — NL → analysis
- "Hey ZylForge, export to STEP" — NL → export

### Key Insight
Voice is a potential differentiator but requires significant infrastructure. Do not claim voice capabilities until the pipeline is implemented and verified.

---

## 6. DECISION LOG

| Decision | Rationale | Date |
|---|---|---|
| Voice is BLOCKED | No audio libraries installed | 2026-09-20 |
| Voice not in demo | No audio pipeline exists | 2026-09-20 |
| Voice architecture designed for future | Product not stable enough | 2026-09-20 |
