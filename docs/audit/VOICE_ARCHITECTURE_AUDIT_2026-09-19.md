# VOICE ARCHITECTURE AUDIT

**Date:** 2026-09-19
**Repository:** C:\Projects\zylforge-mr
**Scope:** All voice, speech, audio, TTS, and STT infrastructure across ZylForge ecosystem
**Instruction:** Documentation only. No packages installed.

---

## EXECUTIVE SUMMARY

ZylForge has a **cloud-dependent STT pipeline** on Desktop (production-ready, gated behind `cloud-http`), **platform-native STT** on Android (via `SpeechRecognizer`), **simulated-only** STT on ZylCode, and **no voice code** on iOS. There is zero TTS capability anywhere. No local/offline speech engine exists in any crate or module. The existing Desktop pipeline is architecturally sound but cannot operate without a configured OpenAI-compatible provider.

**Key finding:** The voice subsystem is functional only when a cloud provider is configured. There is no offline path, no TTS, and no local STT fallback.

---

## EXISTING INFRASTRUCTURE INVENTORY

### Desktop (Tauri/Rust+TS) — zylforge-mr

| Component | Status | Location |
|-----------|--------|----------|
| MediaRecorder capture | **Working** | Frontend JS (WebView2) |
| `ai_transcribe_audio` command | **Working** | `commands/ai.rs:498` |
| `transcribe_audio` kernel fn | **Working** (gated) | `kernel/src/ai/chat.rs:1216` |
| Multipart POST to `/audio/transcriptions` | **Working** | `chat.rs:1233-1254` |
| `debug_voice_log` command | **Working** | `commands/ai.rs:117` |
| Capability report honesty | **Verified** | `main.rs:2667-2713` |

**Pipeline:**
1. Frontend: `getUserMedia()` → `MediaRecorder` → audio blob
2. Tauri command: `ai_transcribe_audio` receives `TranscribeAudioRequest`
3. Kernel: `transcribe_audio()` builds multipart body, POSTs to provider
4. Response: `TranscriptionResult { text, model }`

**Feature gate:** `#[cfg(feature = "cloud-http")]` — all STT code compiles out without this feature.

**Credential handling:** Uses native credential storage via `crate::credential::read_secret()`. Never logs API keys.

**Test coverage:** 15+ test cases including:
- Empty audio rejection (`chat.rs:1346`)
- Multipart body validity (`chat.rs:1325`)
- Capability report honesty (`main.rs:2667`)
- Voice log command (`main.rs:1800`)

### Android (Kotlin) — ZylForge Tutorial App

| Component | Status | Location |
|-----------|--------|----------|
| `SpeechRecognizer` integration | **Working** | `AiTutorScreen.kt:139` |
| `RecognitionListener` setup | **Working** | `AiTutorScreen.kt:155` |
| Permission handling | **Working** | `AiTutorScreen.kt:185` |
| Microphone permission error UI | **Working** | `AiTutorScreen.kt:185` |

**Pipeline:** Delegates to Android system-level `SpeechRecognizer` (Google). No third-party dependencies. No cloud configuration needed from user perspective.

**Limitation:** Platform-dependent accuracy, requires Google Play Services, no offline guarantee.

### ZylCode (Rust)

| Component | Status | Location |
|-----------|--------|----------|
| `VoiceProcessor` struct | **Simulated** | `zylcode-core/src/ai_input/voice_processor.rs:9` |
| `simulate_stt()` | **Hardcoded** | `voice_processor.rs:112` |
| Voice commands | **Registered** | `voice_processor.rs:32-57` |

**Reality:** Returns hardcoded text based on audio duration (`"Hello"`, `"Create a new React component"`, etc.). Comment on line 71: _"In a real implementation, this would use a STT engine like Whisper."_ No actual audio processing occurs.

### iOS

**No voice code.** Only a VoiceOver accessibility reference exists. No speech recognition, no TTS, no audio processing.

---

## CAPABILITY MODEL (V1-V5)

| Version | Capability | Desktop | Android | ZylCode | iOS |
|---------|------------|---------|---------|---------|-----|
| V1 | Speech to Text (cloud) | **Available** | **Available** | Simulated | None |
| V1 | Speech to Text (local) | None | Platform-dependent | None | None |
| V2 | Text to Speech | None | None | None | None |
| V3 | Push to Talk | Not implemented | Not implemented | Not implemented | None |
| V4 | Voice Conversation | Not planned for V1 | Not planned for V1 | Not planned for V1 | None |
| V5 | Engineering Voice Commands | Not planned for V1 | Not planned for V1 | Simulated only | None |

**Recommended first vertical:** V3 Push-to-talk ZylMind dictation.

---

## ARCHITECTURE DECISION RECORD

**Decision required:** Local-first vs cloud-only vs hybrid STT.

### Option 1: Keep Cloud-Only Path (Status Quo)

| Aspect | Detail |
|--------|--------|
| What exists | OpenAI-compatible `/audio/transcriptions` endpoint |
| Pros | Works now, production-tested, 15+ test cases |
| Cons | Requires configured provider, no offline operation |
| Privacy | Audio leaves device |
| Cost | Per-call API pricing |
| Risk | Provider outage = no STT |

### Option 2: Add Local STT Engine

| Engine | Pros | Cons |
|--------|------|------|
| `whisper.cpp` via ONNX | High accuracy, local, no API cost | Large model (40-150MB), CPU usage |
| `vosk` | Lightweight, offline, multiple languages | Lower accuracy than Whisper |
| Platform-native (Android/iOS) | Zero dependencies, system-optimized | Platform-dependent, not cross-platform |
| `piper` (TTS only) | Local TTS | Not an STT solution |

**Dependency implications:** `whisper-rs` or `vosk` would add Rust crate dependencies. Currently zero speech crates in any `Cargo.toml`.

### Option 3: Hybrid (Cloud Primary, Local Fallback)

| Aspect | Detail |
|--------|--------|
| What it means | Cloud STT when provider available, local when not |
| Pros | Best of both, graceful degradation |
| Cons | Two code paths to maintain, larger binary |
| Privacy | Local path keeps audio on device |
| Architecture | Needs runtime detection + fallback routing |

### Current Evidence

```
# Verified: no speech dependencies in any manifest
grep "cpal|rodio|hound|whisper|vosk|piper" **/*.toml → 0 matches
grep "speech|whisper|audio" **/*.json → 0 matches
```

---

## PRIVACY REQUIREMENTS

1. **Audio data must never be logged.** The existing `debug_voice_log` writes diagnostic metadata only, never audio content.
2. **API keys must never be logged or returned in responses.** Verified: `transcribe_audio()` uses `config.api_key` in headers only, never in error messages.
3. **Local STT path must process audio entirely on-device.** No network calls when operating in local mode.
4. **Audio blobs must be dropped after transcription.** The `TranscribeAudioRequest.audio: Vec<u8>` is consumed, not stored.
5. **Capability report must honestly reflect availability.** Verified: `ai_capability_report` returns `speech_to_text.available: false` when no provider is configured.

---

## TEST REQUIREMENTS

### Existing Coverage (Desktop)

- Empty audio rejection
- Multipart body format validation
- Capability report honesty (STT + realtime voice)
- Voice diagnostic log command
- Provider credential resolution
- Timeout and transport error handling

### Required for Any New Voice Feature

| Test Category | Requirement |
|---------------|-------------|
| Unit tests | All STT/TTS functions must have pure unit tests |
| Integration tests | End-to-end audio capture → transcription → result |
| Error states | Permission denied, no device, empty audio, timeout |
| Feature gate | `#[cfg(feature = "cloud-http")]` compilation verified |
| Capability report | New capabilities must be honestly reported |
| Privacy | No audio data in logs, no API keys in error messages |
| Platform-specific | Android `SpeechRecognizer` lifecycle, iOS permission flow |

---

## DEPENDENCY TRACKING REQUIREMENTS

| Rule | Detail |
|------|--------|
| No silent additions | Any new speech crate must be added to workspace `Cargo.toml` |
| Feature-gated | All optional speech dependencies behind cargo features |
| Binary size impact | Report model/dependency size before merging |
| License audit | Verify license compatibility (Whisper.cpp = MIT, Vosk = Apache 2.0) |
| Vendored models | If local STT, model files must be in `vendor/` or downloaded at runtime |
| Audit trail | This document is the baseline; update it when dependencies change |

---

## RECOMMENDED NEXT STEPS

1. **V3 Push-to-Talk implementation** — Add a microphone button to ZylMind that records audio on press, releases on release, and sends to the existing `ai_transcribe_audio` pipeline. No new dependencies needed.

2. **Local STT evaluation** (separate work) — Benchmark `whisper.cpp` ONNX vs `vosk` on target hardware. Measure: accuracy, latency, binary size, memory usage, offline capability.

3. **TTS evaluation** — Survey options: `piper` (local), platform-native (`AVSpeechSynthesizer` on iOS, Android TTS API), or cloud TTS API.

4. **Android voice parity** — The Android `SpeechRecognizer` integration works but has no push-to-talk UX. Align with Desktop V3.

5. **iOS voice bootstrap** — Implement `SFSpeechRecognizer` for V1 STT when iOS target is active.

6. **ZylCode voice replace** — Replace `simulate_stt()` with real engine call when V1 local STT is ready.

7. **Update this audit** when any voice dependency is added or architecture changes.

---

*This audit is documentation only. No packages were installed. No code was modified.*
