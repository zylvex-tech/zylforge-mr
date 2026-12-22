"""
Derive website-ready brand assets from the owner-supplied logo artwork.

Source of truth (read-only):
  C:/Users/MBARIESERVICESLTD/OneDrive/Documents/Zylvex-Company-Docs/
    zylforge-logo.jpeg   1055x1491  vertical lockup, DARK blueprint ground
    zylcode-logo.jpeg    1254x1254  vertical lockup, WHITE ground
    zylvex-logo.jpeg     1230x1278  vertical lockup, WHITE ground

This script only CROPS, KEYS and RESIZES the approved artwork. It never
redraws, retypes or reinterprets a mark.

MEASURED FINDING that drives the whole design
---------------------------------------------
The metallic WORDMARKS are mid-tone and sit close in value to their own
ground, so they cannot be keyed cleanly in either direction: keyed off the
dark blueprint ground the ZylForge wordmark keeps a dark residue that is
visible on white, and keyed off white the Zylvex/ZylCode wordmarks keep a
light residue that is visible on dark. The saturated MARKS key cleanly.

The practical consequence is that each asset must be placed on a ground
matching its own artwork:

  ZylForge (dark ground)   -> present on dark surfaces
  Zylvex / ZylCode (white) -> present on light surfaces

Where a light surface must carry the ZylForge identity, the artwork is
presented on its own ground as a rounded plate rather than keyed.

Usage:
  python scripts/derive-brand-logos.py --src <dir> --out public/media/brand \
      --review <dir>
"""

import argparse
import os

import numpy as np
from PIL import Image, ImageDraw

SOURCES = {
    "zylforge": "zylforge-logo.jpeg",
    "zylcode": "zylcode-logo.jpeg",
    "zylvex": "zylvex-logo.jpeg",
}

# Content bands measured by row-ink profiling, in source pixel coordinates.
BANDS = {
    "zylforge": {"emblem": (250, 958), "wordmark": (952, 1128)},
    "zylcode": {"emblem": (52, 962), "wordmark": (978, 1186)},
    "zylvex": {"emblem": (48, 872), "wordmark": (948, 1222)},
}

# Ground colour sampled from the source corners, and the keying window.
GROUNDS = {
    "zylforge": np.array([5.0, 9.0, 15.0]),
    "zylcode": np.array([255.0, 255.0, 255.0]),
    "zylvex": np.array([255.0, 255.0, 255.0]),
}
KEY_LO = {"zylforge": 7.0, "zylcode": 7.0, "zylvex": 7.0}
KEY_HI = {"zylforge": 24.0, "zylcode": 22.0, "zylvex": 22.0}

DARK = "#09090b"  # zylforge theme canvas, for review composites only
LIGHT = "#ffffff"
WEBP_QUALITY = 88


def key_out(rgb: np.ndarray, ground: np.ndarray, lo: float, hi: float):
    """Return (colour, alpha) with the ground removed and the matte undone."""
    diff = np.abs(rgb - ground).max(axis=2)
    alpha = np.clip((diff - lo) / (hi - lo), 0.0, 1.0)

    # Remove the residual ground colour from partially transparent edge pixels,
    # otherwise every soft edge carries a light/dark halo onto the site canvas.
    a = alpha[..., None]
    colour = np.clip((rgb - (1.0 - a) * ground) / np.maximum(a, 1e-6), 0.0, 255.0)
    return colour, alpha


def tight(rgb, alpha, pad=6, thresh=12):
    """Crop to the bounding box of visible content, plus padding."""
    mask = alpha > (thresh / 255.0)
    rows = np.where(mask.any(axis=1))[0]
    cols = np.where(mask.any(axis=0))[0]
    if len(rows) == 0 or len(cols) == 0:
        return rgb, alpha
    h, w = alpha.shape
    t, b = max(0, rows.min() - pad), min(h, rows.max() + 1 + pad)
    l, r = max(0, cols.min() - pad), min(w, cols.max() + 1 + pad)
    return rgb[t:b, l:r], alpha[t:b, l:r]


def to_rgba(colour: np.ndarray, alpha: np.ndarray) -> Image.Image:
    return Image.fromarray(
        np.dstack([colour, alpha * 255.0]).astype(np.uint8), mode="RGBA"
    )


def resize_to_width(im: Image.Image, width: int) -> Image.Image:
    if im.width <= width:
        return im
    return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)


def fit_square(im: Image.Image, size: int, pad_ratio: float = 0.08) -> Image.Image:
    """Centre artwork on a transparent square canvas."""
    inner = round(size * (1 - 2 * pad_ratio))
    scale = min(inner / im.width, inner / im.height)
    w, h = max(1, round(im.width * scale)), max(1, round(im.height * scale))
    scaled = im.resize((w, h), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.paste(scaled, ((size - w) // 2, (size - h) // 2), scaled)
    return canvas


def rounded_plate(im: Image.Image, radius_ratio: float = 0.14) -> Image.Image:
    """Give an opaque crop rounded corners so it reads as a deliberate plate."""
    w, h = im.size
    radius = round(min(w, h) * radius_ratio)
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius, fill=255)
    out = im.convert("RGBA")
    out.putalpha(mask)
    return out


def on_ground(im: Image.Image, colour: str, pad: int = 14) -> Image.Image:
    """Composite transparent artwork over a flat colour, for review only."""
    bg = Image.new("RGBA", (im.width + 2 * pad, im.height + 2 * pad), colour)
    bg.paste(im, (pad, pad), im)
    return bg.convert("RGB")


def square_icon(im: Image.Image, size: int, ground: tuple, pad_ratio: float = 0.1):
    """Centre opaque artwork on a filled square. Used for the home-screen icon."""
    canvas = Image.new("RGB", (size, size), ground)
    inner = round(size * (1 - 2 * pad_ratio))
    scale = min(inner / im.width, inner / im.height)
    w, h = max(1, round(im.width * scale)), max(1, round(im.height * scale))
    canvas.paste(im.resize((w, h), Image.LANCZOS), ((size - w) // 2, (size - h) // 2))
    return canvas


def save(im: Image.Image, path: str, rows: list, kind: str):
    if path.endswith(".webp"):
        im.save(path, format="WEBP", quality=WEBP_QUALITY, method=6)
    else:
        im.save(path, optimize=True)
    rows.append(
        (os.path.basename(path), im.width, im.height, kind, os.path.getsize(path))
    )


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--review", required=True)
    args = ap.parse_args()

    os.makedirs(args.out, exist_ok=True)
    os.makedirs(args.review, exist_ok=True)
    rows: list = []

    for key, filename in SOURCES.items():
        src = Image.open(os.path.join(args.src, filename)).convert("RGB")
        rgb = np.asarray(src).astype(np.float32)
        colour, alpha = key_out(
            rgb, GROUNDS[key], KEY_LO[key], KEY_HI[key]
        )
        em_top, em_bottom = BANDS[key]["emblem"]
        wm_top, wm_bottom = BANDS[key]["wordmark"]

        # --- lockup (mark over wordmark), keyed transparent ----------------
        lc, la = tight(colour[em_top:wm_bottom], alpha[em_top:wm_bottom])
        lockup = resize_to_width(to_rgba(lc, la), 560)
        save(lockup, os.path.join(args.out, f"{key}-lockup.webp"), rows,
             "lockup/keyed")
        for name, ground in (("dark", DARK), ("light", LIGHT)):
            on_ground(lockup, ground).save(
                os.path.join(args.review, f"{key}-lockup-on-{name}.png"))

        # --- mark, keyed transparent, square -------------------------------
        # The ZylForge mark is deliberately NOT emitted keyed: its own dark
        # faces sit on the artwork's dark ground, so keying drags a dark box
        # around it that is plainly visible on a light surface. Zylvex and
        # ZylCode are saturated marks on white and key cleanly.
        if key != "zylforge":
            ec, ea = tight(colour[em_top:em_bottom], alpha[em_top:em_bottom])
            mark = fit_square(to_rgba(ec, ea), 256)
            save(mark, os.path.join(args.out, f"{key}-mark.png"), rows,
                 "mark/keyed")
            for name, ground in (("dark", DARK), ("light", LIGHT)):
                on_ground(mark, ground).save(
                    os.path.join(args.review, f"{key}-mark-on-{name}.png"))

        # --- keyed wordmark, only where it survives its own ground ---------
        # The ZylForge wordmark keeps a dark residue, so it is only usable on
        # dark surfaces and is therefore shipped. The Zylvex and ZylCode
        # wordmarks keep a light residue that no surface on this site can hide,
        # so they are deliberately not shipped as standalone keyed wordmarks.
        if key == "zylforge":
            wc, wa = tight(colour[wm_top:wm_bottom], alpha[wm_top:wm_bottom])
            wordmark = resize_to_width(to_rgba(wc, wa), 900)
            save(wordmark, os.path.join(args.out, "zylforge-wordmark.webp"), rows,
                 "wordmark/keyed")
            on_ground(wordmark, DARK).save(
                os.path.join(args.review, "zylforge-wordmark-on-dark.png"))

    # --- ZylForge opaque plates, for light surfaces ------------------------
    # The ZylForge artwork is drawn on a dark blueprint ground whose values sit
    # too close to the mark's own dark faces to key. On a light surface it is
    # therefore presented on the artwork's own ground, rounded into a plate.
    src = Image.open(os.path.join(args.src, SOURCES["zylforge"])).convert("RGB")
    rgb = np.asarray(src).astype(np.uint8)

    wm_top, wm_bottom = BANDS["zylforge"]["wordmark"]
    plate = rounded_plate(
        resize_to_width(Image.fromarray(rgb[wm_top:wm_bottom], "RGB"), 900)
    )
    save(plate, os.path.join(args.out, "zylforge-wordmark-plate.webp"), rows,
         "wordmark/plate")
    on_ground(plate, LIGHT).save(
        os.path.join(args.review, "zylforge-wordmark-plate-on-light.png"))

    em_top, em_bottom = BANDS["zylforge"]["emblem"]
    tile = rounded_plate(
        fit_square(
            Image.fromarray(rgb[em_top:em_bottom], "RGB").convert("RGBA"),
            320,
            0.02,
        ),
        0.16,
    )
    on_ground(tile, LIGHT).save(
        os.path.join(args.review, "zylforge-mark-tile-on-light.png"))
    favicon = tile.resize((128, 128), Image.LANCZOS)
    save(favicon, os.path.join(args.out, "zylforge-favicon.png"), rows,
         "favicon/plate")

    # Home-screen icon. Replaces the 2026-09-18 provisional compact-Z raster at
    # the same path, so no reference in index.html or prerender.mjs changes.
    # Deliberately full-bleed and opaque: iOS applies its own corner radius.
    emblem = Image.fromarray(rgb[em_top:em_bottom], "RGB")
    icon = square_icon(emblem, 180, tuple(int(v) for v in GROUNDS["zylforge"]))
    icon.save(os.path.join(args.out, "apple-touch-icon.png"), optimize=True)
    rows.append(("apple-touch-icon.png", icon.width, icon.height,
                 "icon/plate", os.path.getsize(
                     os.path.join(args.out, "apple-touch-icon.png"))))
    on_ground(icon.convert("RGBA"), LIGHT).save(
        os.path.join(args.review, "apple-touch-icon-on-light.png"))

    print(f"{'file':<34}{'w':>6}{'h':>6}  {'kind':<16}{'size':>10}")
    for name, w, h, kind, size in rows:
        print(f"{name:<34}{w:>6}{h:>6}  {kind:<16}{size/1024:>8.1f} KB")
    print(f"{'TOTAL':<34}{'':>12}  {'':<16}{sum(r[4] for r in rows)/1024:>8.1f} KB")


if __name__ == "__main__":
    main()
