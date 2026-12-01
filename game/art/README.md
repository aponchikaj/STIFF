# game/art: the pixel asset pipeline

Every sprite in the game is drawn by code from data (text grids, voxel sets,
small procedural rules) and coloured only from `palette.json`. One command
builds everything, checks every pixel and refreshes the asset room.

```bash
cd game && python3 art/build.py      # Python 3.9+, Pillow, fontTools
open design/assets.html              # the asset room: every asset, live
```

## Layout

| Path | What it is |
|---|---|
| `palette.json` | The single 32-colour palette, plus named ramps. Nothing may use another colour. |
| `lib.py` | Grid renderer, outline, palette swap, Bayer dither, the voxel turntable renderer, and `validate()` |
| `sprites/world.py` | Night Tbilisi parallax layers (sky with moon, Narikala and the TV tower, old-town houses, the Bridge of Peace) and the spotlight |
| `sprites/characters.py` | Player and watcher, 16x24, with the idle breath; the cheater palette swap |
| `sprites/items.py` | Hearts (full, empty, break), coin spin, voxel heart and opal turntables (3D), HUD icons |
| `sprites/ui.py` | Stepped-corner 9-slice panels, the button (normal and pressed), the ▶ cursor |
| `sprites/fx.py` | Approve, fail and coin-burst one-shots |
| `sprites/wordmark.py` | Chrome wordmark and hero words, rendered from the self-hosted Jersey fonts |
| `planned.json` | What is still to make, by phase; listed in the asset room |
| `viewer.html` | Template for `design/assets.html` (the build fills it in) |

## Output

- `public/game-assets/<category>/<name>.png`: one horizontal strip of frames
  per asset, lossless PNG.
- `public/game-assets/atlas.json`: name, frame size, frame count, fps, loop,
  status, where it is used.
- `design/assets.html`: a self-contained page that works offline and from a
  file. It shows the live scene, every asset animating, the palette and the
  to-do list.

## Rules the build enforces

- Every opaque pixel is a palette colour, and nothing is semi-transparent.
  The build fails otherwise.
- All frames of an asset are the same size.

## Rules the art follows (see `design/PLAN.md` §6)

- 16px tiles, 16x24 characters, a 180x320 portrait scene. Integer scaling
  only (`image-rendering: pixelated`, never `next/image` optimisation).
- Colour meanings: pink is action, ice is information, red is hearts and
  danger only, gold is coins only, lime means approved.
- The 3D is pre-rendered: `voxel_turntable()` ray-marches a voxel set at low
  resolution, shades it into palette bands and outlines it, so it sits next
  to the 2D art without looking pasted in.
- `status: test` marks first-pass sprites made to judge scale and style. The
  hero characters are expected to be redrawn.
