# ZF-MEDIA-001 — Narration Delivery Note (updated 2026-11-01 — V2)

## What was produced

| File | Description |
|---|---|
| `04-film/ZYLFORGE_INTRODUCTION_NARRATED_V2_AvaNeural.mp4` | **The deliverable** — 15:00.00 film with the V2 narration. The old `…_NARRATED.mp4` was DELETED so the slow first pass can never be replayed by mistake. |
| `04-film/narration-track.wav` | Narration + ducked score as a standalone 44.1 kHz stereo track |
| `05-narration/subtitles-narration.srt` | Subtitles generated from the ACTUAL V2 cue timings (47 cues) |
| `05-narration/narration-cues.json` | Every cue: scene number, start, duration, end, text — the sync record |
| `05-narration/voice-audition-avaneural.mp3` | Audition at +12% (approved by founder) |
| `05-narration/voice-audition-avaneural-v2.mp3` | Audition at the V2 pace (+16%) — same sentence, for A/B |
| `04-film/build/narr-*.mp3/.wav` | The 47 individual voice clips (kept for re-edits) |
| `tools/narrate.py` | Regenerates everything: rate-fits each clip to its scene window |

## Voice (V2 — after founder feedback)

**en-US-AvaNeural** at base rate **+16%** — young American female, bright and
brisk. History: pass 1 (AvaMultilingual at default pace) was rejected as slow
and flat; pass 2 (AvaNeural +12%) had the approved voice but both passes
shipped under the same filename, so the rejected slow mix stayed replayable —
that filename is now retired and V2 is versioned. If +16% ever feels rushed,
`BASE_RATE` in `tools/narrate.py` is the single knob. Other voices, same
knob family: `en-US-EmmaNeural`, `en-US-JennyNeural`, `en-GB-SoniaNeural`,
`en-NG-EzinneNeural`.

## Sync guarantee

Narration is locked to the scene timeline probed from the 53 rendered scene
files (the delivered cut, exact to the frame):

- Each clip starts 0.45 s after its scene opens and was **rate-fitted**
  (0 → +24% in 4% steps) until it ends at least 0.35 s before the scene ends.
- **Verified programmatically: zero violations** — no cue crosses a scene
  boundary, no two cues overlap. 326.1 s of speech across 47 cues.
- The original score ducks to 40% under speech with 0.3 s ramps and returns
  to full between lines. Peak −4.3 dBFS — clean headroom.

## What is spoken where (summary)

Scene-by-scene coverage follows the film's acts: challenge (scene 2–3) →
reveal + splash (4–5) → workbench (6–7) → ACT II build + banner read-aloud
(9–12) → ACT III conversion with the report numbers read out (18–24,
including the DWG honesty line) → ACT IV DXF (26–29) → ACT V learning
(31–36) → ACT VI proof + tamper + boundaries (38–41) → ACT VII journey
(43–48) → closing (50–51). Act slates carry short verbal handles
("Now — interoperability."), and the final two cards stay music-only.

## Important — the YouTube link

The link supplied (`https://youtu.be/6NGauCs9djI`) resolves to **"Can You
Actually Host an AI Coding Model on a Budget? Let's Test It."** — a
different upload on the Zylvex channel, not the ZylForge introduction film.
The narration was therefore built against the **delivered 15:00.00 cut**
(the only version the timing can be exact against). If the YouTube upload is
this same file, the narration syncs as-is; if the uploaded cut differs, send
the exact file (or its duration/scene list) and the cues will be re-fit.

## Not published

Nothing was uploaded anywhere — the narrated MP4 is delivered locally for
review. Suggested voice check before publishing: listen to scenes 10 (the
numbers read-aloud), 19 (the conversion report), and 39 (the tamper line).
