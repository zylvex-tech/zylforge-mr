# ADR DRAFT — Voice / Live AI Runtime Selection

**Status:** DRAFT — no decision ratified.
**Scope of this draft:** hardware inventory, runtime option analysis, and the decision
framework only. It deliberately stops short of a selection so that no install follows
from reading it.
**Gate:** Per the master build prompt, **no AI-runtime dependencies may be installed**
(Whisper, PyTorch, ONNX Runtime, CUDA, Ollama, WebRTC, speech SDKs, or any model
weights) until this ADR leaves DRAFT with an explicit ratified decision.

---

## 1. Context

G6 (ZylMind + Live/Voice AI) needs: speech-to-text (STT), text-to-speech (TTS), voice
activity detection (VAD), and (for live/realtime sessions) a transport. None of these
runtimes exist in the repository today:

- No STT/TTS/speech-engine code or dependency is present in any `Cargo.toml` or
  `package.json` (grep basis: the DO-NOT-INSTALL list has no hits in dependency files).
- The only voice-adjacent surface is `debug_voice_log` — **registered but never invoked**
  (one of the 8 dead IPC commands).
- P-family (AI & assistant, 18 census records) contains no live-audio records wired to a
  runtime.

Choosing a runtime is a one-way-ish decision (model formats, native deps, and transport
choices shape the crate/package graph), so it gets an ADR before any install.

---

## 2. Hardware inventory (this machine)

| Component | Detail |
|---|---|
| CPU | Intel Core i7-10810U — 6 cores / 12 threads (Comet Lake-U, 15 W class) |
| RAM | 32 GB |
| Machine | HP ZBook Firefly 14 G7 (mobile workstation) |
| iGPU | Intel UHD Graphics (shared memory) |
| dGPU | NVIDIA Quadro P520 — 4 GB VRAM, **Pascal architecture: no tensor cores** |
| OS | Windows 11 Pro, build 10.0.26200 |
| Secrets | None real on this machine — only `sk-...` placeholder strings in docs |

**Implication:** any local neural STT/TTS would run effectively CPU-bound (Pascal has no
Tensor Cores; 4 GB VRAM is tight even for quantised models). 32 GB RAM is comfortable
for a mid-size local model, but the CPU is a laptop U-series part — realtime factor for
large local models is the open risk.

---

## 3. Options considered (analysis only — none selected)

| Option | STT/TTS | VAD | Latency (expected) | Offline | Privacy | Install weight | Fit on this hardware |
|---|---|---|---|---|---|---|---|
| **A. Cloud API** (managed STT/TTS) | Vendor models | Vendor or local | Low (network-bound) | No — network required | Audio leaves the machine (DPA needed) | Small SDK or plain HTTPS — no native runtimes | Excellent; zero local compute |
| **B. Fully local** (Whisper-class STT + local TTS, CPU or CUDA) | Self-hosted | Local | High on U-series CPU; CUDA path weak (no tensor cores) | Yes | Audio never leaves machine | **Large**: model weights + inference runtime — all currently forbidden by the gate | Marginal; 4 GB Pascal is a poor CUDA target |
| **C. Hybrid (provisional front-runner)** — cloud STT/TTS + **local VAD** | Cloud | **Local** (energy/spectral VAD in-app) | Low; VAD avoids cloud round-trips for silence | Partial — capture works offline, transcription needs network | Audio only leaves machine when the user is actually speaking | VAD is pure DSP — **no new native dependency**; cloud via HTTPS | Strong; matches hardware reality |
| **D. OS-native speech** (Windows Speech APIs / WinRT) | OS-provided | OS or local | Medium; OS-version dependent | Varies | OS vendor terms | No repo dependency — OS capability only | Unproven here; API surface differs per Windows build |

### Decision criteria (weights to be set at ratification)

1. **Latency budget** for live conversational turn-taking (target TBD, e.g. p95 < 2 s to first audio).
2. **Offline requirement** — is offline voice a launch requirement or a later phase?
3. **Privacy posture** — may audio leave the machine? (Needs explicit product/legal answer.)
4. **Cost envelope** — cloud per-minute spend at expected session volume.
5. **Install weight** — forbidden list; anything native must clear this ADR first.
6. **Maintenance** — model upgrades, API version pinning, failure/fallback behavior.
7. **Windows 11 build drift** (OS-native option only).

---

## 4. Provisional position (STAYS DRAFT)

**Provisional: Option C — cloud-first STT/TTS with local VAD.** Rationale: the hardware
cannot be strengthened before G6 (fixed Pascal dGPU), cloud quality/latency beats
CPU-bound local models, and local VAD can be implemented in-app with zero new
dependencies — so part of G6's pipeline is buildable *under* the gate while the
ratification questions are answered.

This position is **not a decision**. It is void if any of the ratification questions
below resolve differently than assumed.

---

## 5. DO-NOT-INSTALL list (in force while this ADR is DRAFT)

- Whisper (any build: Python, `whisper.cpp`, faster-whisper)
- PyTorch / torchvision / torchaudio
- ONNX Runtime (any flavor, incl. `ort`, DirectML, CUDA EP)
- CUDA / cuDNN / TensorRT toolchains
- Ollama / llama.cpp / any local LLM server
- WebRTC stacks (`webrtc-rs`, `aiortc`, etc.)
- Cloud/vendor speech SDKs (`@azure/*`, `@google-cloud/speech`, `@aws-sdk/*` transcribe, Deepgram/Vercel/etc. SDKs)
- Model weights of any kind (`.bin`, `.onnx`, `.gguf`, `.safetensors`, etc.)

Plain HTTPS calls to a ratified vendor API are *not* a native install — but choosing
the vendor **is** the ratification this ADR has not made.

---

## 6. Ratification checklist (all must be answered to leave DRAFT)

- [ ] Offline voice: requirement, phase-2, or out of scope?
- [ ] Privacy: is cloud audio acceptable? (yes/no + DPA/vendor requirements)
- [ ] Latency budget agreed (p95 first-audio target)
- [ ] Vendor shortlist evaluated (min. 2) **or** local-runtime exception granted
- [ ] Cost model at projected session volume accepted
- [ ] Fallback behavior defined (cloud outage / no-mic / no-permission)
- [ ] Microphone permission flow specified for Tauri/WebView2 (Windows)
- [ ] Explicit **install authorization** recorded for whatever the decision requires
- [ ] ADR moved DRAFT → ACCEPTED with date + decider name; DO-NOT-INSTALL list lifted
      or narrowed to match the decision

---

## 7. Consequences

**If ratified as Option C:** G6 may build the session pipeline (capture → local VAD →
cloud STT → assistant → cloud TTS), the gate lifts for the ratified vendor SDK (or plain
HTTPS client), and `debug_voice_log` either becomes a real, invoked diagnostic or is
removed as dead IPC.

**If the gate is never lifted:** G6 stays planning-only; P-family live-audio records
remain ABSENT; no census cell in P/O may claim above their grounded source states.

**Until then:** this document authorizes nothing. No dependency installs. No vendor
signups. No model downloads.
