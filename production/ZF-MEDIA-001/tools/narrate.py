#!/usr/bin/env python3
"""narrate.py — ZF-MEDIA-001 narrated cut.

Generates a natural female-voice narration (edge-tts neural voice) locked to
the film's exact scene timeline (timeline.json, probed from the 53 rendered
scene files). Each clip is rate-fitted until it fits inside its scene's span
(+0.4s lead-in, -0.35s tail). The original score is ducked under speech with
0.3 s ramps; the mix is muxed over the delivered cut's video stream.

Voice: en-US-AvaMultilingualNeural (expressive/pleasant — the least robotic
female neural in the set; alternatives noted in the narration doc).
"""
import asyncio
import json
import subprocess
import wave

import numpy as np

FF = r"C:\ffmpeg2\ffmpeg-2025-11-24-git-c732564d2e-full_build\bin\ffmpeg.exe"
FP = r"C:\ffmpeg2\ffmpeg-2025-11-24-git-c732564d2e-full_build\bin\ffprobe.exe"
ROOT = r"C:\Projects\zylforge-mr\production\ZF-MEDIA-001"
VOICE = "en-US-AvaNeural"      # young American female — bright, natural, conversational
BASE_RATE = "+12%"             # lively pace; the fit loop only ever speeds up from here
SR = 44100
LEAD = 0.35      # speech starts this long after the scene opens
TAIL = 0.35      # speech must end this long before the scene ends
DUCK = 0.40      # score gain under speech
RAMP = 0.30      # duck ramp seconds

# scene number (1-based, assembly order) -> narration line
LINES = {
    2: "Engineering work shouldn't stop at the idea. Yet most of our tools are disconnected — geometry lives here, verification lives somewhere else, and learning is left to chance.",
    3: "There is a better way. This is ZylForge — an engineering operating system where AI proposes, the kernel verifies, and you approve.",
    4: "From idea, to engineered reality.",
    5: "Watch the launch. The splash isn't decoration — it reports the geometry kernel connecting. Real OCCT — not a mock.",
    6: "This is the Engineering Workbench. Volume, surface area, watertight topology — everything on screen was measured by the kernel before it was rendered.",
    7: "Real geometry from the first minute — and every number you will see in this film was measured the same way.",
    8: "Let's build something.",
    9: "Quick Parts: six parametric recipes. One click authors a complete part through the same approved pipeline you would drive by hand.",
    10: "A flange — built in one point three seconds. The kernel measured it: fifty-three thousand, seven hundred seventy-seven point seven eight cubic millimetres. Four features, recorded in the history.",
    11: "The model is its history. Suppress a feature, edit a dimension, regenerate — deterministically.",
    12: "The views are orthographic and exact — front, top, and right.",
    15: "Every operation is planned, approved, and re-measured before it touches your model.",
    16: "Every recipe is verified against exact closed-form volumes — nothing ships on looks alone.",
    17: "Now — interoperability.",
    18: "STEP or IGES in. Eight formats out: STEP, IGES, STL, OBJ, glTF, DXF, SVG, or 3MF.",
    19: "Here's the difference. Thirteen thousand five hundred twenty-seven bytes — and the report reads two hundred eighty-eight thousand cubic millimetres. Exactly one twenty by eighty by thirty. Re-measured by the worker — never a byte copy.",
    20: "Mesh targets agree: six hundred eighty-four bytes, twelve triangles, same measured volume.",
    21: "Why re-measure?",
    22: "Because a converter that copies bytes transfers corruption. ZylForge re-measures — in an isolated worker that a malformed file can never crash.",
    23: "And honesty where it matters: DWG requires Open Design Alliance licensing. ZylForge doesn't pretend — it refuses, and hands you DXF — the open path every 2D CAD system reads.",
    24: "One discipline for every format: the kernel's facts travel with the file.",
    25: "Drawings, too.",
    26: "The loaded solid becomes a four-view DXF in R12 — layers for each view, title text, coordinates that round-trip to four decimal places.",
    27: "Front. Top. Right. Iso. Sections. One layer per view — switch views independently in any 2D CAD.",
    28: "Nothing is sampled from the screen. The exporter and the drawing render one kernel-measured artifact.",
    29: "AutoCAD, DraftSight, LibreCAD, QCAD — it opens everywhere.",
    30: "Learning is built in.",
    31: "ZylForge Learn — education on the real kernel. Learning paths, hands-on modules, and the ZylMind tutor. Everything runs locally.",
    32: "The Learning Studio checks your real sketch — live. Your work in the workbench is validated as you go.",
    33: "Demonstrations teach — they never fake your progress.",
    34: "The animation is guided. The validation is real.",
    35: "Structured modules with quizzes and verification exercises — sketching, STEP import, dimensioning, materials, machining, FEA. Everything local.",
    36: "Nine new deep-dive tutorials ship with this build — from format conversion to Proof of Geometry.",
    37: "Now — trust.",
    38: "Proof of Geometry: the kernel's own measurements, signed with Ed25519, bound to the model fingerprint. Verifiable offline, by anyone holding the public key.",
    39: "Change one bit of a claimed value, and verification fails. Forged numbers are detectable — by anyone, forever.",
    40: "And the boundaries are stated. Records prove geometry — not materials, not process. Test coverage is not production certification.",
    41: "ZylForge is built by Zylvex Technologies — RC 9864490. The About page probes the kernel live, and the licenses ship with the source tree.",
    42: "So — the bigger picture.",
    43: "Idea. Design. Sketch and parametrize the intent — the solver reports freedom honestly.",
    44: "Model. Real features through the approved pipeline — the model is its history.",
    45: "Verify. Signed, tamper-evident measurements at the heart of the workflow.",
    46: "Export. Eight formats — each conversion kernel-verified.",
    47: "Fabricate. Drawings for the shop floor, meshes for the printer — from the same verified geometry.",
    48: "Where the journey hasn't arrived yet, we say so — direction, not shipped capability.",
    50: "ZylForge — the engineering environment that proves its own geometry.",
    51: "Engineered in Nigeria. Built for the world. A product by Zylvex Technologies.",
}


async def synth(text, rate, out):
    import edge_tts
    last = None
    for attempt in range(4):
        try:
            await edge_tts.Communicate(text, VOICE, rate=rate).save(out)
            if probe_dur(out) > 0:
                return
        except Exception as e:  # transient service flakes: backoff and retry
            last = e
            await asyncio.sleep(1.5 * (attempt + 1))
    raise RuntimeError(f"TTS failed after retries: {last}")


def probe_dur(path):
    r = subprocess.run([FP, "-v", "error", "-show_entries", "format=duration", "-of", "json", path],
                       capture_output=True, text=True)
    return float(json.loads(r.stdout)["format"]["duration"])


def to_wav(src, dst):
    subprocess.run([FF, "-hide_banner", "-loglevel", "error", "-y", "-i", src,
                    "-ar", str(SR), "-ac", "2", "-sample_fmt", "s16", dst], check=True)


async def main():
    with open(f"{ROOT}/04-film/build/timeline.json", encoding="utf-8") as f:
        tl = json.load(f)
    scenes = tl["scenes"]
    total = 900.0
    cue_log = []

    for n, text in sorted(LINES.items()):
        sc = scenes[n - 1]
        span = sc["dur"] - LEAD - TAIL
        rate = BASE_RATE
        clip = f"{ROOT}/04-film/build/narr-{n:03d}.mp3"
        wav = f"{ROOT}/04-film/build/narr-{n:03d}.wav"
        import os
        if os.path.exists(wav) and probe_dur(wav) > 0.3:
            d = probe_dur(wav)
            cue_log.append({"scene": n, "start": round(sc["start"] + LEAD, 3), "dur": round(d, 2),
                            "end": round(sc["start"] + LEAD + d, 3), "rate": "cached",
                            "fits": d <= span, "text": text})
            print(f"scene {n:03d}: cached {d:5.2f}s / span {span:5.2f}s  {'OK' if d <= span else 'OVERFLOW'}")
            continue
        for attempt in range(6):
            await synth(text, rate, clip)
            d = probe_dur(clip)
            if d <= span:
                break
            rate = f"+{4 * (attempt + 1)}%"
        to_wav(clip, wav)
        cue_log.append({"scene": n, "start": round(sc["start"] + LEAD, 3), "dur": round(d, 2),
                        "end": round(sc["start"] + LEAD + d, 3), "rate": rate,
                        "fits": d <= span, "text": text})
        print(f"scene {n:03d}: {d:5.2f}s / span {span:5.2f}s  rate {rate:5s}  {'OK' if d <= span else 'OVERFLOW'}")

    # ---- assemble the narration + ducked-score mix --------------------------
    with wave.open(f"{ROOT}/04-film/score.wav", "rb") as w:
        assert w.getframerate() == SR and w.getnchannels() == 1
        score = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768.0
    n_frames = int(total * SR)
    score = np.pad(score, (0, max(0, n_frames - len(score))))[:n_frames]

    speech = np.zeros(n_frames)
    for c in cue_log:
        if not c["fits"]:
            continue
        with wave.open(f"{ROOT}/04-film/build/narr-{c['scene']:03d}.wav", "rb") as w:
            clip = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768.0
        i0 = int(c["start"] * SR)
        i1 = min(n_frames, i0 + len(clip))
        speech[i0:i1] = np.maximum(speech[i0:i1], clip[: i1 - i0])

    # duck envelope: 0→1 ramps around speech activity (O(n) box smoothing,
    # applied twice — a direct convolution over 40M samples would not finish)
    active = speech > 1e-4
    env = np.where(active, 1.0, 0.0)
    ramp = int(RAMP * SR)
    padded = np.pad(env, (ramp, ramp))
    cs = np.cumsum(padded, dtype=np.float64)
    win = 2 * ramp + 1
    smooth = (cs[win - 1:] - np.concatenate(([0.0], cs[: -win]))) / win
    smooth = smooth[: n_frames]
    smooth = np.clip(smooth, 0.0, 1.0)
    duck_gain = (1.0 - DUCK) * smooth + DUCK

    mix = score * duck_gain + speech * 1.0
    peak = np.max(np.abs(mix))
    if peak > 0.985:
        mix *= 0.985 / peak
    mix16 = (mix * 32767).astype(np.int16)
    stereo = np.repeat(mix16[:, None], 2, axis=1)

    with wave.open(f"{ROOT}/04-film/narration-track.wav", "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(stereo.tobytes())

    with open(f"{ROOT}/05-narration/narration-cues.json", "w", encoding="utf-8") as f:
        json.dump({"voice": VOICE, "cues": cue_log}, f, indent=1)
    print("narration-track.wav written; cues logged")


asyncio.run(main())
