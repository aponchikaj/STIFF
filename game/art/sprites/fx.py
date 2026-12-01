"""One-shot effects: approve, fail, coin burst. 24x24, 8 frames, 15 fps."""
from __future__ import annotations
import math
import random

from PIL import Image

from lib import CLEAR, Asset, c

S = 24


def sparkle(px, x: int, y: int, r: int, core: str, ray: str) -> None:
    if 0 <= x < S and 0 <= y < S:
        px[x, y] = c(core)
    for i in range(1, r + 1):
        for dx, dy in ((i, 0), (-i, 0), (0, i), (0, -i)):
            if 0 <= x + dx < S and 0 <= y + dy < S:
                px[x + dx, y + dy] = c(ray)


def approve() -> list[Image.Image]:
    out = []
    rnd = random.Random(3)
    points = [(rnd.uniform(0, 2 * math.pi), rnd.uniform(0.6, 1.0)) for _ in range(6)]
    for f in range(8):
        img = Image.new("RGBA", (S, S), CLEAR)
        px = img.load()
        t = f / 7
        if f < 3:
            sparkle(px, 12, 12, 1 + f * 2, "white", "lime2")
        for a, k in points:
            d = 2 + t * 10 * k
            x, y = int(12 + math.cos(a) * d), int(12 + math.sin(a) * d)
            if f < 7:
                sparkle(px, x, y, 1 if f < 5 else 0, "lime2" if f < 4 else "lime1", "lime1" if f < 4 else "lime0")
        out.append(img)
    return out


def fail() -> list[Image.Image]:
    out = []
    puffs = [(8, 16, 3), (14, 17, 4), (11, 13, 3)]
    for f in range(8):
        img = Image.new("RGBA", (S, S), CLEAR)
        px = img.load()
        for i, (x0, y0, r0) in enumerate(puffs):
            r = r0 + f * 0.5
            yc = y0 - f * 1.4 - i
            col = "night4" if f < 3 else "night3" if f < 6 else "night2"
            for y in range(S):
                for x in range(S):
                    if (x - x0) ** 2 + (y - yc) ** 2 <= r * r and (f < 6 or (x + y) % 2 == 0):
                        px[x, y] = c(col)
        out.append(img)
    return out


def coin_burst() -> list[Image.Image]:
    out = []
    rnd = random.Random(11)
    bits = [(rnd.uniform(-1.6, 1.6), rnd.uniform(-3.2, -1.6)) for _ in range(9)]
    for f in range(8):
        img = Image.new("RGBA", (S, S), CLEAR)
        px = img.load()
        for i, (vx, vy) in enumerate(bits):
            x = int(12 + vx * f)
            y = int(16 + vy * f + 0.45 * f * f)
            if 0 <= x < S - 1 and 0 <= y < S - 1:
                col = "gold2" if (i + f) % 3 == 0 else "gold1"
                px[x, y] = c(col)
                px[x + 1, y] = c("gold0")
        out.append(img)
    return out


def assets() -> list[Asset]:
    return [
        Asset("fx_approve", "fx", approve(), fps=15, loop=False, note="Proof approved. Lime is approval only.", uses="vote result, feed, me"),
        Asset("fx_fail", "fx", fail(), fps=15, loop=False, note="Rejected or expired: a puff of smoke, no flashing.", uses="vote result, clock expired"),
        Asset("fx_coin_burst", "fx", coin_burst(), fps=15, loop=False, note="Coins paid out.", uses="vote payout, task reward"),
    ]
