"""
Build every pixel asset, check it, and write the asset room.

    cd game && python3 art/build.py

Outputs
  public/game-assets/<category>/<name>.png   one horizontal frame strip per asset
  public/game-assets/atlas.json              name, size, frames, fps, loop, uses
  design/assets.html                         the asset room: a self-contained page
                                             showing every asset, the palette, a
                                             live scene and what is still to make

Fails (exit 1) if any asset has an off-palette or semi-transparent pixel.
"""
from __future__ import annotations

import base64
import io
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent / "sprites"))

from lib import COLORS, GAME, PALETTE_NAME, RAMPS, Asset, validate  # noqa: E402

import characters  # noqa: E402
import fx  # noqa: E402
import items  # noqa: E402
import ui  # noqa: E402
import wordmark  # noqa: E402
import world  # noqa: E402

OUT = GAME / "public" / "game-assets"
VIEWER = GAME / "design" / "assets.html"
TEMPLATE = Path(__file__).resolve().parent / "viewer.html"
PLANNED = Path(__file__).resolve().parent / "planned.json"


def strip(asset: Asset):
    from PIL import Image

    w, h = asset.size
    sheet = Image.new("RGBA", (w * len(asset.frames), h), (0, 0, 0, 0))
    for i, fr in enumerate(asset.frames):
        sheet.alpha_composite(fr, (i * w, 0))
    return sheet


def main() -> int:
    assets: list[Asset] = []
    for mod in (world, characters, items, ui, fx, wordmark):
        assets += mod.assets()

    failed = False
    for a in assets:
        errs = validate(a)
        if errs:
            failed = True
            print(f"FAIL {a.name}: {'; '.join(errs)}")
    if failed:
        return 1

    OUT.mkdir(parents=True, exist_ok=True)
    manifest = []
    for a in assets:
        sheet = strip(a)
        rel = f"{a.category}/{a.name}.png"
        (OUT / a.category).mkdir(exist_ok=True)
        buf = io.BytesIO()
        sheet.save(buf, "PNG", optimize=True)
        (OUT / rel).write_bytes(buf.getvalue())
        manifest.append(
            {
                "name": a.name,
                "category": a.category,
                "file": rel,
                "w": a.size[0],
                "h": a.size[1],
                "frames": len(a.frames),
                "fps": a.fps,
                "loop": a.loop,
                "status": a.status,
                "threeD": a.three_d,
                "uses": a.uses,
                "note": a.note,
                "bytes": len(buf.getvalue()),
                "data": base64.b64encode(buf.getvalue()).decode(),
            }
        )

    built = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    atlas = {
        "palette": PALETTE_NAME,
        "built": built,
        "assets": [{k: v for k, v in m.items() if k != "data"} for m in manifest],
    }
    (OUT / "atlas.json").write_text(json.dumps(atlas, indent=2) + "\n")

    palette = {
        "name": PALETTE_NAME,
        "colors": {k: "#%02X%02X%02X" % v[:3] for k, v in COLORS.items()},
        "ramps": RAMPS,
    }
    planned = json.loads(PLANNED.read_text())
    page = (
        TEMPLATE.read_text()
        .replace("/*__ASSETS__*/[]", json.dumps(manifest))
        .replace("/*__PALETTE__*/{}", json.dumps(palette))
        .replace("/*__PLANNED__*/[]", json.dumps(planned))
        .replace("__BUILT__", built)
        .replace("__FONT_JERSEY__", base64.b64encode((GAME / "public/fonts/jersey-15/jersey-15-latin.woff2").read_bytes()).decode())
    )
    VIEWER.write_text(page)

    total = sum(m["bytes"] for m in manifest)
    print(f"ok: {len(manifest)} assets, {sum(m['frames'] for m in manifest)} frames, {total / 1024:.1f} KB")
    print(f"    {OUT.relative_to(GAME)}/  and  {VIEWER.relative_to(GAME)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
