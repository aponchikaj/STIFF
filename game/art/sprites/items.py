"""Hearts, coins, the opal and the HUD icons."""
from __future__ import annotations
import math

from PIL import Image

from lib import CLEAR, Asset, c, grid, mask_from_grid, outline, pad, recolor, voxel_turntable

HEART = """
..OOO.....OOO..
.OHHRO...ORRRO.
OHWRRRO.ORRRRRO
OHRRRRRRRRRRRDO
ORRRRRRRRRRRRDO
ORRRRRRRRRRRDDO
.ORRRRRRRRRRDO.
..ORRRRRRRRDO..
...ORRRRRRDO...
....ORRRRDO....
.....ORRDO.....
......ODO......
.......O.......
"""
HEART_LEGEND = {"O": "red0", "R": "red2", "D": "red1", "H": "red3", "W": "white"}


def heart_full() -> Image.Image:
    return pad(grid(HEART, HEART_LEGEND), 16, 16, anchor="center")


def heart_empty() -> Image.Image:
    # Hollow, not grey-red: the empty state reads by shape, not by colour.
    return recolor(heart_full(), {"red0": "night4", "red2": "night1", "red1": "night1", "red3": "night2", "white": "night2"})


def heart_break() -> list[Image.Image]:
    full = heart_full()
    crack = [(7, 3), (7, 4), (6, 5), (7, 6), (8, 7), (7, 8), (6, 9), (7, 10), (7, 11), (7, 12)]
    frames = [full]
    flash = recolor(full, {"red0": "white"})
    frames.append(flash)
    cracked = full.copy()
    for x, y in crack:
        cracked.putpixel((x, y + 1), c("night0"))
    frames.append(cracked)

    def split(gap: int, drop: int, fade: bool) -> Image.Image:
        img = Image.new("RGBA", (16, 16), CLEAR)
        left = cracked.crop((0, 0, 8, 16))
        right = cracked.crop((8, 0, 16, 16))
        if fade:
            left = recolor(left, {"red2": "red1", "red3": "red2", "white": "red3"})
            right = recolor(right, {"red2": "red1", "red3": "red2", "white": "red3"})
        img.alpha_composite(left, (-gap, drop))
        img.alpha_composite(right, (gap, drop + 1))
        return img

    frames += [split(1, 0, False), split(2, 1, True), split(3, 3, True)]
    frames.append(heart_empty())
    return frames


def coin_spin(frames: int = 8) -> list[Image.Image]:
    out = []
    for f in range(frames):
        a = 2 * math.pi * f / frames
        half = max(0.6, 6.5 * abs(math.cos(a)))
        img = Image.new("RGBA", (16, 16), CLEAR)
        px = img.load()
        for y in range(16):
            for x in range(16):
                dx = (x + 0.5 - 8) / half
                dy = (y + 0.5 - 8) / 6.5
                d = dx * dx + dy * dy
                if d > 1:
                    continue
                if d > 0.62 or half < 1.6:
                    px[x, y] = c("gold0")
                elif dx < -0.1 and dy < 0.1:
                    px[x, y] = c("gold2")
                else:
                    px[x, y] = c("gold1")
        # the stamped notch: a vertical bar in the middle of the face
        if half > 3:
            for y in range(5, 11):
                img.putpixel((8, y), c("gold0"))
        out.append(img)
    return out


def gem_voxels(r: float = 5.0) -> dict:
    vox = {}
    n = int(r) + 1
    for x in range(-n, n + 1):
        for y in range(-n - 2, n + 1):
            for z in range(-n, n + 1):
                # a cut gem: a flat table on top, a long point below
                top = y < 0
                k = (abs(x) + abs(z)) + (abs(y) * (1.6 if top else 0.75))
                if top and y < -3:
                    continue
                if k <= r:
                    vox[(x, y, z)] = ""
    return vox


def heart_voxels() -> dict:
    mask = mask_from_grid(HEART)
    h = len(mask)
    vox = {}
    for y in range(h):
        for x in range(len(mask[0])):
            if not mask[y][x]:
                continue
            # rounded edges: border cells are thinner than the middle
            edge = any(
                not (0 <= y + dy < h and 0 <= x + dx < len(mask[0]) and mask[y + dy][x + dx])
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
            )
            depth = 1 if edge else 2
            for z in range(-depth, depth + 1):
                vox[(x, y, z)] = ""
    return vox


CLOCK = """
.....OOOOO.....
...OOiiiiiOO...
..OiiiiwiiiiO..
.OiiiiiwiiiiiO.
.OiiiiiwiiiiiO.
OiiiiiiwiiiiiiO
OwiiiiiwiiiiiwO
OiiiiiiwwwwiiiO
OiiiiiiiiiiiiiO
.OiiiiiiiiiiiO.
.OiiiiiiiiiiiO.
..OiiiiwiiiiO..
...OOiiiiiOO...
.....OOOOO.....
"""

CAMERA = """
...............
.....OOOO......
....OppppO.....
.OOOOOOOOOOOOO.
OppppppppppppqO
OpppOOOOOppppqO
OppOiiiiiOpppqO
OppOicwiiOpppqO
OppOiiiiiOpppqO
OppOiiiiiOpppqO
OpppOOOOOppppqO
OppppppppppppqO
.OOOOOOOOOOOOO.
"""

EYE = """
...............
.....OOOOO.....
...OOiiiiiOO...
..OiiiOOOiiiO..
.OiiiOcccOiiiO.
OiiiOccwccOiiiO
OiiiOcccccOiiiO
.OiiiOcccOiiiO.
..OiiiOOOiiiO..
...OOiiiiiOO...
.....OOOOO.....
"""

BOLT = """
.........OOO..
........OppO..
.......OppO...
......OppO....
.....OppO.....
....OppOOOOO..
...OppppppppO.
..OOOOOppppO..
......OpppO...
.....OppO.....
....OppO......
...OppO.......
...OpO........
...OO.........
"""


def icon(rows: str, legend: dict) -> Image.Image:
    return pad(grid(rows, legend), 16, 16, anchor="center")


def assets() -> list[Asset]:
    heart_spin = voxel_turntable(heart_voxels(), "red", size=32, frames=16, scale=1.9, tilt=0.12, outline_color="red0")
    opal_spin = voxel_turntable(gem_voxels(), "opal", size=24, frames=12, scale=1.75, tilt=0.35, outline_color="ice0")
    opal_icon = voxel_turntable(gem_voxels(4.2), "opal", size=16, frames=12, scale=1.45, tilt=0.35, outline_color="ice0")[1]
    return [
        Asset("heart_full", "hud", [heart_full()], note="One life. Red is used for hearts and danger only.", uses="HUD, live-dare bar, me"),
        Asset("heart_empty", "hud", [heart_empty()], note="A lost life: hollow shape, so it reads without colour.", uses="HUD"),
        Asset("heart_break", "hud", heart_break(), fps=12, loop=False, note="One-shot when a heart burns (decline, give up, clock at zero).", uses="live dare, briefing"),
        Asset("heart_voxel_spin", "3d", heart_spin, fps=12, three_d=True, note="Pre-rendered voxel turntable (pin 24). Plays when a heart is shown big: title, out-of-hearts.", uses="title, out-of-hearts screen"),
        Asset("coin_spin", "hud", coin_spin(), fps=10, note="Coins. Gold is coins only.", uses="shop, rewards, vote payout"),
        Asset("opal_spin", "3d", opal_spin, fps=10, three_d=True, note="Faceted gem turntable. Opals are the bought currency.", uses="shop hero, opal packs"),
        Asset("icon_opal", "icons", [opal_icon], note="Small opal mark, cut from the turntable.", uses="balance, prices"),
        Asset("icon_clock", "icons", [icon(CLOCK, {"O": "ice1", "i": "night1", "w": "ice5"})], uses="clock, live-dare bar"),
        Asset("icon_camera", "icons", [icon(CAMERA, {"O": "night0", "p": "pink3", "q": "pink1", "i": "ice1", "c": "cyan", "w": "white"})], uses="CAPTURE, hand-in"),
        Asset("icon_eye", "icons", [icon(EYE, {"O": "ice1", "i": "ice4", "c": "ice2", "w": "white"})], uses="watchers, views"),
        Asset("icon_nerve", "icons", [icon(BOLT, {"O": "pink0", "p": "pink3"})], note="Nerve, the score. Pink, because Nerve is the brand's verb.", uses="board, HUD"),
    ]
