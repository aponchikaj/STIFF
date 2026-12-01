"""
The chrome wordmark (pins 01, 16, 21): pixel letters filled with a chrome
horizon ramp (sky, white, then pink below the horizon), extruded in pink and
outlined. A one-pass shine sweeps across it. Chrome is the one place the
palette is used as a gradient, and it is still quantised to palette colours.
"""
from __future__ import annotations
from pathlib import Path

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

from lib import ART, CLEAR, GAME, Asset, c, outline

CACHE = ART / ".cache"


def pixel_font(slug: str) -> Path:
    CACHE.mkdir(exist_ok=True)
    out = CACHE / f"{slug}.ttf"
    if not out.exists():
        f = TTFont(GAME / "public" / "fonts" / slug / f"{slug}-latin.woff2")
        f.flavor = None
        f.save(out)
    return out


CHROME = ["ice5", "white", "ice4", "ice3", "night3", "pink4", "pink5", "pink3"]


def letters(text: str, slug: str, size: int) -> Image.Image:
    font = ImageFont.truetype(str(pixel_font(slug)), size)
    l, t, r, b = font.getbbox(text)
    img = Image.new("L", (r - l + 2, b - t + 2), 0)
    d = ImageDraw.Draw(img)
    d.fontmode = "1"  # no anti-aliasing: every pixel is on or off
    d.text((1 - l, 1 - t), text, font=font, fill=255)
    return img


def chrome(text: str = "STIFF", slug: str = "jersey-20", size: int = 40, depth: int = 3) -> Image.Image:
    mask = letters(text, slug, size)
    bbox = mask.getbbox()
    mask = mask.crop(bbox)
    w, h = mask.size
    img = Image.new("RGBA", (w + depth + 2, h + depth + 2), CLEAR)
    m = mask.load()
    px = img.load()
    # extrusion first, so the face sits on top of it
    for d in range(depth, 0, -1):
        col = c("pink1" if d > 1 else "pink2")
        for y in range(h):
            for x in range(w):
                if m[x, y]:
                    px[x + 1 + d, y + 1 + d] = col
    for y in range(h):
        band = CHROME[min(len(CHROME) - 1, int(y / h * len(CHROME)))]
        for x in range(w):
            if m[x, y]:
                px[x + 1, y + 1] = c(band)
    return outline(img, "night0")


def shine(base: Image.Image, frames: int = 12) -> list[Image.Image]:
    out = []
    w, h = base.size
    for f in range(frames):
        img = base.copy()
        px = img.load()
        x0 = int(-h + (w + 2 * h) * f / (frames - 1))
        for y in range(h):
            for x in (x0 + y // 2, x0 + y // 2 + 1):
                if 0 <= x < w:
                    p = px[x, y]
                    if p[3] and p != c("night0") and p not in (c("pink1"), c("pink2")):
                        px[x, y] = c("white")
        out.append(img)
    return out


def assets() -> list[Asset]:
    big = chrome()
    small = chrome(size=20, depth=2)
    return [
        Asset("type_wordmark_chrome", "type", shine(big), fps=12, note="Title wordmark: Jersey 20 in chrome with a pink extrusion. The shine sweeps once on load, then holds.", uses="title screen, season-end card"),
        Asset("type_wordmark_small", "type", [small], note="Small chrome mark for headers. Chrome stays on the wordmark, the score and one hero word per screen.", uses="top bar"),
        Asset("type_dare_accepted", "type", [chrome("DARE ACCEPTED", "jersey-15", 30, 2)], note="Hero word example: one chrome word per screen, never body text.", uses="briefing after ACCEPT"),
    ]
