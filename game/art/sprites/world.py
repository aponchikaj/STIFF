"""
Night Tbilisi, in parallax layers, on the 180-wide portrait scene grid.

Procedural from a fixed seed so every build is identical. The landmarks are
simplified silhouettes of real places: the Narikala fortress walls on the
left hill, the TV tower mast on Mtatsminda, old-town houses with wooden
balconies, and the wave-shaped canopy of the Bridge of Peace over the Mtkvari.
"""
from __future__ import annotations
import math
import random

from PIL import Image

from lib import CLEAR, Asset, c, dither_on

W = 180


def sky(frames: int = 2, moon: bool = True, seed: int = 7) -> list[Image.Image]:
    h = 200
    rnd = random.Random(seed)
    stars = [(rnd.randrange(W), rnd.randrange(150), rnd.random()) for _ in range(70)]
    out = []
    for f in range(frames):
        img = Image.new("RGBA", (W, h), c("night0"))
        px = img.load()
        for y in range(h):
            t = y / h
            for x in range(W):
                if t > 0.55 and dither_on(x, y, (t - 0.55) / 0.45):
                    px[x, y] = c("night1")
                if t > 0.85 and dither_on(x + 1, y, (t - 0.85) / 0.15 * 0.6):
                    px[x, y] = c("night2")
        mx, my, mr = 152, 74, 8  # a crescent moon, clear of the wordmark
        if not moon:
            mx, my, mr = -100, -100, 0
        for yy in range(my - mr, my + mr + 1):
            for xx in range(mx - mr, mx + mr + 1):
                inside = (xx - mx) ** 2 + (yy - my) ** 2 <= mr * mr
                bite = (xx - mx - 4) ** 2 + (yy - my + 2) ** 2 <= (mr - 1) ** 2
                if inside and not bite:
                    px[xx, yy] = c("gold2" if xx < mx - 3 else "ice5")
        for i, (x, y, k) in enumerate(stars):
            if (x - mx) ** 2 + (y - my) ** 2 <= (mr + 2) ** 2:
                continue
            twinkle = (i + f) % 5 == 0
            if k > 0.9:
                col = "ice5" if not twinkle else "ice3"
                px[x, y] = c(col)
                if not twinkle and 0 < x < W - 1 and y > 0:
                    px[x - 1, y] = c("ice2")
                    px[x + 1, y] = c("ice2")
            elif k > 0.5:
                px[x, y] = c("ice3" if not twinkle else "night2")
            else:
                px[x, y] = c("night3" if not twinkle else "night1")
        out.append(img)
    return out


def hills(frames: int = 2, landmarks: bool = True) -> list[Image.Image]:
    h = 90
    out = []
    for f in range(frames):
        img = Image.new("RGBA", (W, h), CLEAR)
        px = img.load()
        for x in range(W):
            # two hills: Narikala (left) and Mtatsminda (right, higher)
            left = 62 - 18 * math.exp(-((x - 38) / 30) ** 2)
            right = 64 - 26 * math.exp(-((x - 142) / 30) ** 2)
            top = int(min(left, right, 66))
            if not landmarks:
                top = int(66 - 6 * math.sin(x / W * math.pi * 2) ** 2)
            for y in range(top, h):
                px[x, y] = c("night1" if y > top + 1 else "night2")
        if not landmarks:
            out.append(img)
            continue
        # Narikala fortress wall with crenellations along the left ridge
        for x in range(14, 66):
            ridge = int(62 - 18 * math.exp(-((x - 38) / 30) ** 2))
            wall_top = ridge - 6
            for y in range(wall_top, ridge + 1):
                px[x, y] = c("night3")
            if x % 4 < 2:
                px[x, wall_top - 1] = c("night3")
            px[x, wall_top] = c("night4")
        for tx in (22, 50):  # two towers
            ridge = int(62 - 18 * math.exp(-((tx - 38) / 30) ** 2))
            for y in range(ridge - 13, ridge):
                for x in range(tx - 3, tx + 4):
                    px[x, y] = c("night3")
            for x in range(tx - 3, tx + 4, 2):
                px[x, ridge - 14] = c("night3")
            px[tx, ridge - 9] = c("gold1")  # a lit slit window
        # TV tower: a lattice mast on the right peak, with blinking red lights
        base_y = 38
        for y in range(base_y - 34, base_y + 1):
            spread = max(0, (y - (base_y - 34)) // 8)
            for x in (142 - spread, 142 + spread):
                px[x, y] = c("night3")
            if (y - base_y) % 6 == 0:
                for x in range(142 - spread, 142 + spread + 1):
                    px[x, y] = c("night3")
        for i, ly in enumerate((base_y - 35, base_y - 22, base_y - 10)):
            on = (i + f) % 2 == 0
            px[142, ly] = c("red2" if on else "red0")
        out.append(img)
    return out


def houses(frames: int = 2) -> list[Image.Image]:
    h = 100
    rnd = random.Random(21)
    blocks = []
    x = 0
    while x < W:
        bw = rnd.choice([14, 16, 18, 20, 24])
        bh = rnd.randint(44, 80)
        blocks.append((x, bw, bh, rnd.random() < 0.55, rnd.random() < 0.35))
        x += bw + rnd.choice([0, 0, 1, 2])
    windows = []
    for bx, bw, bh, balcony, pitched in blocks:
        top = h - bh
        for wy in range(top + 8, h - 6, 8):
            for wx in range(bx + 3, bx + bw - 3, 5):
                roll = rnd.random()
                col = "night0" if roll < 0.45 else rnd.choice(["gold1", "gold1", "pink4", "ice4", "gold2"])
                windows.append((wx, wy, col, rnd.random() < 0.15))
    out = []
    for f in range(frames):
        img = Image.new("RGBA", (W, h), CLEAR)
        px = img.load()
        for bx, bw, bh, balcony, pitched in blocks:
            top = h - bh
            for y in range(top, h):
                for xx in range(bx, min(bx + bw, W)):
                    edge = xx in (bx, bx + bw - 1) or y == top
                    px[xx, y] = c("night0" if edge else "night2")
            if pitched:  # a pitched tin roof
                for i in range(bw // 2):
                    for xx in (bx + i, bx + bw - 1 - i):
                        if 0 <= xx < W and top - 1 - i // 2 >= 0:
                            px[xx, top - 1 - i // 2] = c("night3")
            if balcony:  # carved wooden balcony: a rail and posts across the facade
                by = top + 16
                for xx in range(bx - 1, min(bx + bw + 1, W)):
                    if 0 <= xx < W:
                        px[xx, by] = c("night4")
                        if (xx - bx) % 3 == 0:
                            px[xx, by + 1] = c("night4")
                            px[xx, by + 2] = c("night4")
                        px[xx, by + 3] = c("night3")
        for wx, wy, col, flicker in windows:
            if wx + 1 >= W:
                continue
            if flicker and f % 2 == 1:
                col = "night0" if col != "night0" else "gold1"
            for dy in range(3):
                for dx in range(2):
                    px[wx + dx, wy + dy] = c(col)
        out.append(img)
    return out


def bridge(frames: int = 2) -> list[Image.Image]:
    """The Bridge of Peace: a wave canopy of lights over the river."""
    h = 60
    out = []
    for f in range(frames):
        img = Image.new("RGBA", (W, h), CLEAR)
        px = img.load()
        # the river
        for y in range(30, h):
            for x in range(W):
                px[x, y] = c("night0")
                if dither_on(x, y, 0.18) and (x // 7 + y + f) % 3 == 0:
                    px[x, y] = c("night1")
        # deck
        for x in range(10, 170):
            px[x, 28] = c("night3")
            px[x, 29] = c("night2")
        # the canopy: a long low wave
        for x in range(10, 170):
            y = int(18 + 5 * math.sin((x - 10) / 160 * math.pi * 3))
            px[x, y] = c("ice4")
            px[x, y + 1] = c("ice2")
            if (x + f * 3) % 6 == 0:
                px[x, y] = c("cyan")
            if x % 12 == 0:
                for yy in range(y + 2, 28):
                    px[x, yy] = c("ice1")
            # the light's reflection in the water
            ry = 31 + (28 - y)
            if x % 3 == 0 and ry < h and (ry + f) % 2 == 0:
                px[x, ry] = c("ice2")
        out.append(img)
    return out


def spotlight() -> list[Image.Image]:
    """The cone that marks whoever is playing (pin 05). Dithered, on palette."""
    w, h = 64, 112
    img = Image.new("RGBA", (w, h), CLEAR)
    px = img.load()
    for y in range(h):
        half = 4 + (y / h) * 26
        for x in range(w):
            d = abs(x + 0.5 - w / 2)
            if d > half:
                continue
            level = (0.06 + 0.16 * (1 - d / half)) * (0.4 + 0.6 * y / h)
            if dither_on(x, y, level):
                px[x, y] = c("ice5" if d < half * 0.5 else "ice4")
    # the pool of light on the floor
    for y in range(h - 14, h):
        for x in range(w):
            dx = (x + 0.5 - w / 2) / 30
            dy = (y + 0.5 - (h - 7)) / 6.5
            if dx * dx + dy * dy <= 1 and dither_on(x, y, 0.4):
                px[x, y] = c("ice4")
    return [img]


def assets() -> list[Asset]:
    return [
        Asset("bg_sky", "world", sky(), fps=2, note="Layer 0: night sky, dithered toward the horizon, twinkling stars.", uses="home map, title"),
        Asset("bg_sky_fill", "world", sky(moon=False, seed=13), fps=2, note="Sky without the moon, for the side copies on wide screens.", uses="wide screens"),
        Asset("bg_hills_fill", "world", hills(landmarks=False), fps=0, note="Low hills with no landmarks, for the side copies on wide screens.", uses="wide screens"),
        Asset("bg_hills", "world", hills(), fps=2, note="Layer 1: Narikala walls and towers (left), the TV tower on Mtatsminda with blinking lights (right).", uses="home map, title"),
        Asset("bg_houses", "world", houses(), fps=2, note="Layer 2: old-town houses with wooden balconies; some windows flicker.", uses="home map"),
        Asset("bg_bridge", "world", bridge(), fps=4, note="Layer 3: the Bridge of Peace's wave canopy and its reflection in the Mtkvari.", uses="home map (Vote district)"),
        Asset("fx_spotlight", "world", spotlight(), note="The spotlight on the active player. Dithered, never a soft gradient.", uses="briefing, live dare, feed hero"),
    ]
