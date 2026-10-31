#!/usr/bin/env python3
"""gen_music.py — ORIGINAL scratch score for ZF-MEDIA-001 (synthesized here,
no third-party samples; safe for publication). Restrained ambient bed:
low drones (A1/A2 + fifth), slow filtered-noise swells, a soft 60-bpm pulse,
long fades — mixed low to leave narration space throughout."""
import math
import struct
import wave

SR = 44100
DUR = 925.0  # seconds (film 900s + tail)
N = int(SR * DUR)

buf = [0.0] * N

# --- drones: A1 55Hz, A2 110Hz, E2 82.4Hz (fifth), slow amplitude LFOs -------
for freq, amp, lfo_rate, phase in [
    (55.0, 0.16, 1 / 47.0, 0.0),
    (110.0, 0.10, 1 / 61.0, 1.3),
    (82.41, 0.07, 1 / 71.0, 2.6),
    (220.0, 0.035, 1 / 83.0, 4.1),
]:
    for i in range(N):
        t = i / SR
        lfo = 0.6 + 0.4 * math.sin(2 * math.pi * lfo_rate * t + phase)
        buf[i] += amp * lfo * math.sin(2 * math.pi * freq * t + phase)

# --- soft pulse every 2 s (60 bpm): low thump, -24 dB ------------------------
pulse_len = int(0.35 * SR)
for start in range(0, N - pulse_len, 2 * SR):
    for i in range(pulse_len):
        t = i / SR
        env = math.exp(-t * 9.0)
        buf[start + i] += 0.045 * env * math.sin(2 * math.pi * 48.0 * t)

# --- slow noise swells (rising/falling every ~53 s) --------------------------
import random

random.seed(20261031)
lp = 0.0
for i in range(N):
    t = i / SR
    swell = max(0.0, math.sin(2 * math.pi * t / 106.0)) ** 3
    lp = 0.9995 * lp + 0.0005 * (random.random() * 2 - 1)
    buf[i] += 2.2 * lp * swell

# --- normalize to -14 dBFS peak, then global fades ---------------------------
peak = max(abs(v) for v in buf)
target = 10 ** (-14 / 20)
g = target / peak
fade_in = int(6.0 * SR)
fade_out = int(14.0 * SR)
for i in range(N):
    v = buf[i] * g
    if i < fade_in:
        v *= i / fade_in
    if i > N - fade_out:
        v *= (N - i) / fade_out
    buf[i] = v

with wave.open("production/ZF-MEDIA-001/04-film/score.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, v)) * 32767)) for v in buf))
print("score.wav written:", DUR, "s")
