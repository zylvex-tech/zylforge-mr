#!/usr/bin/env python3
"""assemble.py — ZF-MEDIA-001 film assembler.

Builds the 15-minute introduction film from REAL ZylForge captures:
  * video: seg-01-cold-launch.mp4 (real splash + kernel connect + workbench)
  * stills: CDP page captures of the running application (every pixel the app)
  * demo phase sequence: 8 CDP frames of the live lesson animation

Design: each scene is rendered to an intermediate 1920x1080/30fps segment
(Ken Burns zoom on stills via zoompan, restrained drawtext captions in the
brief's palette: dark graphite #0B0F16 stage, electric blue #007BFF headers,
grey body text), then all segments are concat-joined and the original
synthesized score is muxed underneath. Scene text states only what the
captured build actually does — claims are audited in
PRODUCTION_EVIDENCE_REPORT.md.
"""
import os
import subprocess

FF = r"C:\ffmpeg2\ffmpeg-2025-11-24-git-c732564d2e-full_build\bin\ffmpeg.exe"
ROOT = r"C:\Projects\zylforge-mr\production\ZF-MEDIA-001"
REC = os.path.join(ROOT, "03-recordings")
BUILD = os.path.join(ROOT, "04-film", "build")
FONT = "production/ZF-MEDIA-001/tools/fonts/segoeuib.ttf"
FONT_SB = "production/ZF-MEDIA-001/tools/fonts/seguisb.ttf"
os.makedirs(BUILD, exist_ok=True)

W, H, FPS = 1920, 1080, 30

# Timeline stretch: the beat list under-fills the 15:00 brief, so stills and
# slates hold longer (videos and the demo sequence keep their real length).
STRETCH = 1.65


def esc(t: str) -> str:
    # drawtext values: escape the parser-active characters (: , %) and turn
    # apostrophes into typographic quotes (a raw ' ends the quoted value).
    return (
        t.replace("\\", "\\\\")
        .replace("'", "\u2019")
        .replace(":", "\\:")
        .replace(",", "\\,")
        .replace("%", "\\%")
    )


def caption_filter(title, sub=None, accent="0x007BFF"):
    parts = []
    y_main = 940
    if title:
        parts.append(
            f"drawtext=fontfile={FONT_SB}:text='{esc(title)}':"
            f"fontcolor={accent}:fontsize=44:x=96:y={y_main}:"
            f"box=1:boxcolor=0x0B0F16B3:boxborderw=18"
        )
    if sub:
        parts.append(
            f"drawtext=fontfile={FONT}:text='{esc(sub)}':"
            f"fontcolor=0xC9D4DC:fontsize=26:x=96:y={y_main + 62}:"
            f"box=1:boxcolor=0x0B0F16B3:boxborderw=14"
        )
    return ",".join(p for p in parts if p)


def still_scene(idx, img, dur, title=None, sub=None, zoom="in"):
    """Ken Burns over a still: zoompan 1.0->1.06 (in) or 1.06->1.0 (out)."""
    dur = round(dur * STRETCH, 2)
    zexpr = "min(zoom+0.00030,1.07)" if zoom == "in" else "if(lte(on,1),1.07,max(1.001,zoom-0.00030))"
    vf = (
        f"scale=2400:1600:force_original_aspect_ratio=increase,crop=2400:1350,zoompan=z='{zexpr}':d={int(dur*FPS)}:s={W}x{H}:fps={FPS},"
        f"format=yuv420p,fade=t=in:st=0:d=0.5,fade=t=out:st={dur-0.5:.2f}:d=0.5"
    )
    cap = caption_filter(title, sub)
    if cap:
        vf += "," + cap
    out = os.path.join(BUILD, f"scene-{idx:03d}.mp4")
    subprocess.run(
        [FF, "-hide_banner", "-loglevel", "error", "-y", "-loop", "1", "-i", img,
         "-t", f"{dur}", "-vf", vf, "-r", str(FPS),
         "-c:v", "libx264", "-preset", "fast", "-crf", "19", "-pix_fmt", "yuv420p", out],
        check=True)
    print(f"scene {idx:03d}: still {dur}s  {os.path.basename(img)}")
    return out


def video_scene(idx, src, start, dur, title=None, sub=None):
    vf = (
        f"scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,"
        f"format=yuv420p,fade=t=in:st=0:d=0.5,fade=t=out:st={dur-0.5:.2f}:d=0.5"
    )
    cap = caption_filter(title, sub)
    if cap:
        vf += "," + cap
    out = os.path.join(BUILD, f"scene-{idx:03d}.mp4")
    subprocess.run(
        [FF, "-hide_banner", "-loglevel", "error", "-y", "-ss", f"{start}",
         "-i", src, "-t", f"{dur}", "-vf", vf, "-an", "-r", str(FPS),
         "-c:v", "libx264", "-preset", "fast", "-crf", "19", "-pix_fmt", "yuv420p", out],
        check=True)
    print(f"scene {idx:03d}: video {dur}s  {os.path.basename(src)} +{start}s")
    return out


def color_scene(idx, dur, title, sub, accent="0x007BFF", big=False):
    """Generated graphite stage with title (brand cards / section slates)."""
    dur = round(dur * STRETCH, 2)
    size = 64 if big else 44
    vf = (
        f"color=c=0x0B0F16:s={W}x{H}:d={dur},format=yuv420p,"
        f"drawgrid=w=120:h=120:t=1:color=0x13202EB0,"
        f"fade=t=in:st=0:d=0.5,fade=t=out:st={dur-0.5:.2f}:d=0.5,"
        f"drawtext=fontfile={FONT_SB}:text='{esc(title)}':fontcolor={accent}:"
        f"fontsize={size}:x=(w-text_w)/2:y=(h-text_h)/2"
    )
    if sub:
        vf += (
            f",drawtext=fontfile={FONT}:text='{esc(sub)}':fontcolor=0xC9D4DC:"
            f"fontsize=28:x=(w-text_w)/2:y=(h+text_h)/2+64"
        )
    out = os.path.join(BUILD, f"scene-{idx:03d}.mp4")
    subprocess.run(
        [FF, "-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi",
         "-i", f"color=c=0x0B0F16:s={W}x{H}:d={dur}",
         "-vf", vf.replace(f"color=c=0x0B0F16:s={W}x{H}:d={dur},format=yuv420p,", ""),
         "-t", f"{dur}", "-r", str(FPS),
         "-c:v", "libx264", "-preset", "fast", "-crf", "19", "-pix_fmt", "yuv420p", out],
        check=True)
    print(f"scene {idx:03d}: slate {dur}s  {title[:40]}")
    return out


def demo_sequence(idx, frames, per=1.6, title=None, sub=None):
    """The live lesson animation, phase by phase (real CDP frames)."""
    inputs = []
    n0 = len(frames)
    total = per + (n0 - 1) * (per - 0.4)
    for f in frames:
        # every input must span the WHOLE sequence: chained xfades pull frames
        # from each input across the full timeline
        inputs += ["-loop", "1", "-t", f"{total:.2f}", "-i", f]
    n = len(frames)
    chains = []
    prev = "[0:v]"
    offset = per - 0.4
    for i in range(1, n):
        outl = f"[v{i}]"
        chains.append(
            f"{prev}[{i}:v]xfade=transition=fade:duration=0.4:offset={offset:.2f}{outl}"
        )
        prev = outl
        offset += per - 0.4
    total = per + (n - 1) * (per - 0.4)
    cap = caption_filter(title, sub)
    tail = f"{prev}scale=1920:1080,format=yuv420p{',' + cap if cap else ''}[vout]"
    fc = ";".join(chains) + ";" + tail
    out = os.path.join(BUILD, f"scene-{idx:03d}.mp4")
    subprocess.run(
        [FF, "-hide_banner", "-loglevel", "error", "-y", *inputs,
         "-filter_complex", fc, "-map", "[vout]", "-t", f"{total:.2f}", "-r", str(FPS),
         "-c:v", "libx264", "-preset", "fast", "-crf", "19", "-pix_fmt", "yuv420p", out],
        check=True)
    print(f"scene {idx:03d}: demo seq {total:.1f}s ({n} phases)")
    return out


R = os.path.join

# ─── SCENE TIMELINE (target ≈ 900 s) ────────────────────────────────────────
scenes = []
i = 0

# ACT I — the introduction (0:00–2:00)
i += 1; scenes.append(color_scene(i, 7.0, "ZYLVEX TECHNOLOGIES LTD", "presents", big=True))
i += 1; scenes.append(still_scene(i, R(REC, "b1-workbench.png"), 12.0,
    "ENGINEERING SHOULD MOVE BEYOND THE IDEA.",
    "Design, modelling, verification and fabrication — one engineering environment.", zoom="out"))
i += 1; scenes.append(still_scene(i, R(REC, "b1-workbench-alt.png"), 11.0,
    "Disconnected tools slow engineering down.",
    "Geometry here. Verification elsewhere. Learning nowhere. There is a better way.", zoom="in"))
i += 1; scenes.append(color_scene(i, 8.0, "ZYLFORGE", "From idea to engineered reality.", big=True))
i += 1; scenes.append(video_scene(i, R(REC, "seg-01-cold-launch.mp4"), 1.0, 12.5,
    "Launching ZylForge",
    "The real splash: kernel status line, Zylvex Technologies Ltd · RC 9864490"))
i += 1; scenes.append(still_scene(i, R(REC, "b1-workbench.png"), 10.0,
    "The Engineering Workbench",
    "CAD · Geometry · AI intent — the kernel connects before anything renders.", zoom="in"))
i += 1; scenes.append(still_scene(i, R(REC, "b2-viewport-iso.png"), 11.0,
    "Real geometry from the first minute",
    "The bundled sample solid: measured volume, surface area, watertight topology.", zoom="in"))
i += 1; scenes.append(color_scene(i, 6.0, "ACT II — THE ENGINEERING WORKBENCH", "Real operations on real geometry"))

# ACT II — engineering workbench (2:00–4:30 = 150s)
i += 1; scenes.append(still_scene(i, R(REC, "b2-quickparts.png"), 13.0,
    "Quick Parts — one-click parametric recipes",
    "Every recipe authors real model features through the approved pipeline.", zoom="in"))
i += 1; scenes.append(still_scene(i, R(REC, "b2-build-result.png"), 12.0,
    "The Flange builds in seconds",
    "flange built in 1.3s — kernel-measured volume 53,777.78 mm³, 4 features in the history.", zoom="in"))
i += 1; scenes.append(still_scene(i, R(REC, "b2-viewport-iso.png"), 11.0,
    "The model regenerates from its feature history",
    "ExtrudeProfile · BooleanBody · HoleBody — the part is its recorded features.", zoom="out"))
i += 1; scenes.append(still_scene(i, R(REC, "b2-viewport-front.png"), 9.0,
    "Front view — orthographic and exact", None, zoom="in"))
i += 1; scenes.append(still_scene(i, R(REC, "b2-viewport-top.png"), 9.0,
    "Top view", None, zoom="out"))
i += 1; scenes.append(still_scene(i, R(REC, "b2-viewport-right.png"), 9.0,
    "Right view", None, zoom="in"))
i += 1; scenes.append(video_scene(i, R(REC, "seg-02-workbench-build.mp4"), 8.0, 20.0,
    "Working the workbench",
    "Every operation is planned, approved and re-measured by the kernel."))
i += 1; scenes.append(still_scene(i, R(REC, "b2-build-progress1.png"), 10.0,
    "Quick Parts: six verified recipes",
    "Drilled plate · bearing block · flange · stepped shaft · corner bracket · spacer tube.", zoom="in"))
i += 1; scenes.append(color_scene(i, 6.0, "ACT III — FORMAT CONVERSION & INTEROPERABILITY", "Convert anything. Prove the result."))

# ACT III — conversion (4:30–7:00 = 150s)
i += 1; scenes.append(still_scene(i, R(REC, "b3-convert-form.png"), 14.0,
    "Universal conversion — STEP or IGES in",
    "STEP, IGES, STL, OBJ, glTF, DXF, SVG or 3MF out — from the Engineering Workbench.", zoom="in"))
i += 1; scenes.append(still_scene(i, R(REC, "b3-convert-report.png"), 14.0,
    "The conversion report — kernel-verified",
    "Wrote 13,527 bytes — volume 288,000 mm³, 6 faces, watertight. The re-measured proof, not a byte copy.", zoom="in"))
i += 1; scenes.append(still_scene(i, R(REC, "b3-convert-stl.png"), 12.0,
    "Mesh targets too — STL for the printer",
    "684 bytes = 12 triangles: exactly the box tessellation. Volume agrees: 288,000 mm³.", zoom="in"))
i += 1; scenes.append(color_scene(i, 9.0, "Why re-measure?",
    "ZylForge reloads the geometry in an isolated OCCT worker — and reports what it measured."))
i += 1; scenes.append(still_scene(i, R(REC, "b3-convert-report.png"), 11.0,
    "The isolated OCCT worker",
    "Malformed files are contained in a throwaway process — they can never crash the app.", zoom="out"))
i += 1; scenes.append(still_scene(i, R(REC, "b3-convert-form.png"), 12.0,
    "DWG — the honest absence",
    "DWG needs Open Design Alliance licensing; the converter refuses it and says why. DXF is the open path.", zoom="in"))
i += 1; scenes.append(still_scene(i, R(REC, "b4-dxf-export.png"), 13.0,
    "Eight targets, one discipline",
    "Same report discipline for every format: the kernel's facts travel with the file.", zoom="out"))
i += 1; scenes.append(color_scene(i, 6.0, "ACT IV — TECHNICAL DRAWINGS", "From solid to DXF R12"))

# ACT IV — drawings (7:00–8:30 = 90s)
i += 1; scenes.append(still_scene(i, R(REC, "b4-dxf-export.png"), 14.0,
    "Drawing → DXF (2D)",
    "Wrote 2,889 bytes of DXF (R12, 4 views) — FRONT · TOP · RIGHT · ISO layers, SECTIONS, title text.", zoom="in"))
i += 1; scenes.append(color_scene(i, 10.0, "What is inside the DXF",
    "FRONT / TOP / RIGHT / ISO / SECTIONS / ZYLFORGE — coordinates round-trip to four decimals."))
i += 1; scenes.append(still_scene(i, R(REC, "b2-viewport-iso.png"), 11.0,
    "The drawing is regenerated from kernel-measured edges",
    "Nothing is sampled from the screen — the exporter and the on-screen drawing render one artifact.", zoom="in"))
i += 1; scenes.append(color_scene(i, 9.0, "Open in any 2D CAD",
    "DXF R12 is the most widely supported interchange dialect — AutoCAD, DraftSight, LibreCAD, QCAD, BricsCAD."))
i += 1; scenes.append(color_scene(i, 6.0, "ACT V — THE LEARNING STUDIO", "Learn on the real kernel"))

# ACT V — learning (8:30–10:30 = 120s)
i += 1; scenes.append(still_scene(i, R(REC, "b5-learn-catalog.png"), 12.0,
    "ZylForge Learn — education built on the real OCCT kernel",
    "Learning paths, hands-on modules, ZylMind tutor — everything runs locally.", zoom="in"))
i += 1; scenes.append(still_scene(i, R(REC, "b5-lesson-studio.png"), 13.0,
    "The Learning Studio",
    "Guided interactive lessons validated against your real sketch — your work is checked live.", zoom="in"))
i += 1; scenes.append(demo_sequence(i,
    [R(REC, f"demo-phase-{k}.png") for k in range(1, 9)], per=1.7,
    title="Watch: the plane, the centre point, the circles",
    sub="The lesson's live procedural demonstration — deterministic, guided, honest."))
i += 1; scenes.append(still_scene(i, R(REC, "demo-phase-7.png"), 10.0,
    "Demonstrations never fake your progress",
    "Guided animations teach; the studio validates your REAL sketch in the workbench.", zoom="in"))
i += 1; scenes.append(still_scene(i, R(REC, "demo-phase-2.png"), 11.0,
    "Module library — structured and hands-on",
    "CAD sketching · STEP import · dimensioning · materials · machining · FEA — with quizzes and verification exercises.", zoom="in"))
i += 1; scenes.append(color_scene(i, 9.0, "Nine new deep-dive tutorials",
    "Conversion · DXF drawing · Threads · Split body · Proof of Geometry · Solver · Undo · Quick Parts · AI gate"))
i += 1; scenes.append(color_scene(i, 6.0, "ACT VI — GEOMETRY PROOF & RELIABILITY", "The kernel is the root of trust"))

# ACT VI — proof (10:30–12:00 = 90s)
i += 1; scenes.append(still_scene(i, R(REC, "b6-proof-records.png"), 14.0,
    "Proof of Geometry — Ed25519-signed records",
    "Volume 53,777.78 mm³ and watertightness, bound to the model fingerprint — verifiable offline.", zoom="in"))
i += 1; scenes.append(still_scene(i, R(REC, "b6-proof-tampered.png"), 12.0,
    "The tamper demo — verdict: tampered",
    "Change one bit of a claimed value and verification fails. Forged numbers are detectable, by anyone, forever.", zoom="in"))
i += 1; scenes.append(color_scene(i, 10.0, "Honest boundaries",
    "Records prove geometry — kernel measurements at signing time. Not material or process certification."))
i += 1; scenes.append(still_scene(i, R(REC, "b6-about.png"), 13.0,
    "About ZylForge — the live kernel probe",
    "Zylvex Technologies Ltd (RC 9864490) · OCCT 8.0.0 via cadrum · licenses recorded and shipped.", zoom="in"))
i += 1; scenes.append(color_scene(i, 6.0, "ACT VII — THE BIGGER PICTURE", "One environment, one chain of custody"))

# ACT VII — bigger picture (12:00–13:45 = 105s)
i += 1; scenes.append(still_scene(i, R(REC, "b2-quickparts.png"), 12.0,
    "IDEA → DESIGN", "Sketch and parametrize the intent — the solver reports DOF honestly.", zoom="in"))
i += 1; scenes.append(still_scene(i, R(REC, "b2-build-result.png"), 12.0,
    "→ MODEL", "Real features through the approved pipeline — the model is its history.", zoom="out"))
i += 1; scenes.append(still_scene(i, R(REC, "b6-proof-records.png"), 12.0,
    "→ VERIFY", "Kernel measurements, signed records, tamper-evident by construction.", zoom="in"))
i += 1; scenes.append(still_scene(i, R(REC, "b3-convert-report.png"), 12.0,
    "→ EXPORT", "STEP, IGES, STL, OBJ, glTF, DXF, SVG, 3MF — each conversion kernel-verified.", zoom="out"))
i += 1; scenes.append(still_scene(i, R(REC, "b4-dxf-export.png"), 12.0,
    "→ FABRICATE", "Drawings for the shop floor; meshes for the printer — from the same verified geometry.", zoom="in"))
i += 1; scenes.append(color_scene(i, 10.0, "Where the journey continues",
    "Immersive/XR, DWG licensing, FEA and CAM depth — direction, not shipped capability."))
i += 1; scenes.append(color_scene(i, 6.0, "ACT VIII — CLOSING", None))

# ACT VIII — closing (13:45–15:00 = 75s)
i += 1; scenes.append(still_scene(i, R(REC, "b2-viewport-iso.png"), 12.0,
    "ZylForge", "The engineering environment that proves its own geometry.", zoom="out"))
i += 1; scenes.append(still_scene(i, R(REC, "b6-about.png"), 11.0,
    "ENGINEERED IN NIGERIA. BUILT FOR THE WORLD.",
    "A product by Zylvex Technologies Ltd.", zoom="in"))
i += 1; scenes.append(color_scene(i, 10.0, "ZYLFORGE", "From idea to engineered reality.", big=True))
i += 1; scenes.append(color_scene(i, 12.0, "zylvex.com", "© 2026 Zylvex Technologies Ltd — All rights reserved."))

total = 0.0
for s in scenes:
    r = subprocess.run([FF, "-hide_banner", "-i", s], capture_output=True, text=True)
    for line in r.stderr.splitlines():
        if "Duration:" in line:
            mm, rest = line.split("Duration:")[1].split(",")
            h, m, sec = mm.strip().split(":")
            total += int(h) * 3600 + int(m) * 60 + float(sec)
print(f"\nTOTAL: {total:.1f}s ({int(total//60)}:{int(total%60):02d}) across {len(scenes)} scenes")

with open(os.path.join(BUILD, "concat.txt"), "w") as f:
    for s in scenes:
        f.write(f"file '{s}'\n")

final = os.path.join(ROOT, "04-film", "ZYLFORGE_OFFICIAL_INTRODUCTION_15MIN.mp4")
subprocess.run(
    [FF, "-hide_banner", "-loglevel", "error", "-y",
     "-f", "concat", "-safe", "0", "-i", os.path.join(BUILD, "concat.txt"),
     "-i", os.path.join(ROOT, "04-film", "score.wav"),
     "-filter_complex", "[0:v]format=yuv420p[v];[1:a]volume=1.0,afade=t=out:st=884:d=14[a]",
     "-map", "[v]", "-map", "[a]", "-t", "900",
     "-c:v", "libx264", "-preset", "medium", "-crf", "20",
     "-c:a", "aac", "-b:a", "192k",
     "-movflags", "+faststart", final],
    check=True)
print("FINAL:", final)
r = subprocess.run([FF, "-hide_banner", "-i", final], capture_output=True, text=True)
for line in r.stderr.splitlines():
    if "Duration:" in line:
        print("final duration:", line.split("Duration:")[1].split(",")[0].strip())
