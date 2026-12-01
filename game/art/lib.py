"""
Shared tools for the STIFF pixel pipeline.

Every sprite is drawn from data (a text grid, a voxel set or a small
procedural rule) and coloured only from palette.json. Nothing here
anti-aliases, so every output pixel is a palette colour or fully transparent,
and validate() proves it.
"""
from __future__ import annotations

import json
import math
from dataclasses import dataclass, field
from pathlib import Path

from PIL import Image

ART = Path(__file__).resolve().parent
GAME = ART.parent

_pal = json.loads((ART / "palette.json").read_text())
COLORS: dict[str, tuple[int, int, int, int]] = {
    k: (int(v[1:3], 16), int(v[3:5], 16), int(v[5:7], 16), 255)
    for k, v in _pal["colors"].items()
}
RAMPS: dict[str, list[str]] = _pal["ramps"]
PALETTE_NAME: str = _pal["name"]
CLEAR = (0, 0, 0, 0)


def c(name: str) -> tuple[int, int, int, int]:
    return COLORS[name]


def ramp(name: str) -> list[tuple[int, int, int, int]]:
    return [COLORS[k] for k in RAMPS[name]]


# ----------------------------------------------------------------- grids --

def grid(rows: str, legend: dict[str, str | None]) -> Image.Image:
    """
    Draw a sprite from a text grid: one character per pixel. `.` and space
    are transparent; every other character must be in the legend, mapped to
    a palette name. Rows are stripped of the leading newline and must all be
    the same width.
    """
    lines = [ln for ln in rows.strip("\n").split("\n")]
    w = max(len(ln) for ln in lines)
    img = Image.new("RGBA", (w, len(lines)), CLEAR)
    px = img.load()
    for y, ln in enumerate(lines):
        for x, ch in enumerate(ln.ljust(w, ".")):
            if ch in ". ":
                continue
            name = legend.get(ch)
            if name is None:
                raise ValueError(f"grid char {ch!r} has no legend entry")
            px[x, y] = COLORS[name]
    return img


def mask_from_grid(rows: str) -> list[list[bool]]:
    lines = rows.strip("\n").split("\n")
    w = max(len(ln) for ln in lines)
    return [[ch not in ". " for ch in ln.ljust(w, ".")] for ln in lines]


def outline(img: Image.Image, color: str, diagonal: bool = False) -> Image.Image:
    """Add a 1px outline in `color` around every opaque pixel (outside only)."""
    w, h = img.size
    out = Image.new("RGBA", (w, h), CLEAR)
    src = img.load()
    dst = out.load()
    nbrs = [(1, 0), (-1, 0), (0, 1), (0, -1)]
    if diagonal:
        nbrs += [(1, 1), (-1, -1), (1, -1), (-1, 1)]
    for y in range(h):
        for x in range(w):
            if src[x, y][3]:
                continue
            for dx, dy in nbrs:
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3]:
                    dst[x, y] = COLORS[color]
                    break
    out.alpha_composite(img)
    return out


def pad(img: Image.Image, w: int, h: int, anchor: str = "bottom") -> Image.Image:
    """Centre `img` on a w x h transparent canvas (bottom-aligned by default)."""
    out = Image.new("RGBA", (w, h), CLEAR)
    x = (w - img.width) // 2
    y = h - img.height if anchor == "bottom" else (h - img.height) // 2
    out.alpha_composite(img, (x, y))
    return out


def recolor(img: Image.Image, mapping: dict[str, str]) -> Image.Image:
    """Palette swap: replace each palette colour named in `mapping`."""
    table = {COLORS[a]: COLORS[b] for a, b in mapping.items()}
    out = img.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            p = px[x, y]
            if p in table:
                px[x, y] = table[p]
    return out


BAYER4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def dither_on(x: int, y: int, level: float) -> bool:
    """Ordered (Bayer 4x4) dither: True where a pixel of coverage `level` lands."""
    return (BAYER4[y % 4][x % 4] + 0.5) / 16 < level


# --------------------------------------------------------------- voxels --

def voxel_turntable(
    voxels: dict[tuple[int, int, int], str],
    ramp_name: str,
    size: int,
    frames: int,
    scale: float = 1.0,
    tilt: float = 0.0,
    outline_color: str | None = None,
    light: tuple[float, float, float] = (-0.45, -0.6, -0.65),
    spin: str = "y",
) -> list[Image.Image]:
    """
    A tiny ray-marched voxel renderer for pixel turntables.

    `voxels` maps grid cells to a ramp name (or "" for the default ramp).
    Each frame rotates the object about its vertical axis; every pixel is
    shaded into 3-4 flat bands of a palette ramp from the exposed face's
    normal, so the result is already on-palette. `outline_color` draws the
    1px selective outline the art bible asks for.
    """
    if not voxels:
        return []
    xs = [p[0] for p in voxels]
    ys = [p[1] for p in voxels]
    zs = [p[2] for p in voxels]
    cx = (min(xs) + max(xs) + 1) / 2
    cy = (min(ys) + max(ys) + 1) / 2
    cz = (min(zs) + max(zs) + 1) / 2
    filled = set(voxels)
    lx, ly, lz = light
    ln = math.sqrt(lx * lx + ly * ly + lz * lz)
    lx, ly, lz = lx / ln, ly / ln, lz / ln

    def normal(v):
        x, y, z = v
        nx = (1 if (x + 1, y, z) not in filled else 0) - (1 if (x - 1, y, z) not in filled else 0)
        ny = (1 if (x, y + 1, z) not in filled else 0) - (1 if (x, y - 1, z) not in filled else 0)
        nz = (1 if (x, y, z + 1) not in filled else 0) - (1 if (x, y, z - 1) not in filled else 0)
        n = math.sqrt(nx * nx + ny * ny + nz * nz) or 1
        return nx / n, ny / n, nz / n

    out = []
    span = max(max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs)) + 1
    depth = span * 1.5
    ct, st = math.cos(tilt), math.sin(tilt)
    for f in range(frames):
        a = 2 * math.pi * f / frames
        ca, sa = math.cos(a), math.sin(a)
        img = Image.new("RGBA", (size, size), CLEAR)
        px = img.load()
        for py in range(size):
            for pxx in range(size):
                u = (pxx + 0.5 - size / 2) / scale
                v = (py + 0.5 - size / 2) / scale
                hit = None
                t = -depth
                while t < depth:
                    # view space -> object space (undo tilt about X, then spin)
                    vx, vy, vz = u, v * ct - t * st, v * st + t * ct
                    if spin == "y":
                        ox = vx * ca + vz * sa
                        oz = -vx * sa + vz * ca
                        oy = vy
                    else:
                        ox, oy, oz = vx, vy, vz
                    cell = (math.floor(ox + cx), math.floor(oy + cy), math.floor(oz + cz))
                    if cell in filled:
                        hit = cell
                        break
                    t += 0.2
                if hit is None:
                    continue
                nx, ny, nz = normal(hit)
                # rotate normal into view space
                if spin == "y":
                    wx = nx * ca - nz * sa
                    wz = nx * sa + nz * ca
                else:
                    wx, wz = nx, nz
                wy = ny * ct + wz * st
                wz2 = -ny * st + wz * ct
                d = wx * lx + wy * ly + wz2 * lz
                r = ramp(voxels[hit] or ramp_name)
                lvl = max(0.0, min(0.999, (d + 0.25) / 1.15))
                band = 1 + int(lvl * (len(r) - 1))
                band = min(band, len(r) - 1)
                px[pxx, py] = r[band]
        if outline_color:
            img = outline(img, outline_color)
        out.append(img)
    return out


# ------------------------------------------------------------- registry --

@dataclass
class Asset:
    name: str
    category: str
    frames: list[Image.Image]
    fps: int = 0
    loop: bool = True
    note: str = ""
    status: str = "test"  # test | placeholder | final
    uses: str = ""
    three_d: bool = False
    tags: list[str] = field(default_factory=list)

    @property
    def size(self) -> tuple[int, int]:
        return self.frames[0].size


def validate(asset: Asset) -> list[str]:
    """Every pixel is a palette colour or fully transparent; frames match."""
    errors = []
    allowed = set(COLORS.values())
    w, h = asset.size
    for i, fr in enumerate(asset.frames):
        if fr.size != (w, h):
            errors.append(f"frame {i} is {fr.size}, expected {(w, h)}")
        for p in fr.getdata():
            if p[3] == 0:
                continue
            if p[3] != 255:
                errors.append(f"frame {i}: semi-transparent pixel {p}")
                break
            if p not in allowed:
                errors.append(f"frame {i}: off-palette pixel {p}")
                break
    return errors
