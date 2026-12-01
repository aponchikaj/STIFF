"""
Player and watcher. 16x24, front-facing, hood up.

These are test sprites: the art bible's character silhouette, on palette,
to judge scale and readability. The final hero characters are expected to be
redrawn (see PLAN.md, risks).
"""
from __future__ import annotations
from PIL import Image

from lib import CLEAR, Asset, grid, recolor

BODY = """
................
.....KKKKKK.....
....KPPPPPPK....
...KPPPPPPPPK...
...KPPhhhhPPK...
...KPhsssshPK...
...KPsessesPK...
...KPssssssPK...
...KPPsddsPPK...
..KKPPPKKPPPKK..
.KpPPPPPPPPPPpK.
.KpPPPwwwwPPPpK.
.KpPPPPPPPPPPpK.
KspPPPPPPPPPPpsK
KspPPPPPPPPPPpsK
.KKppppppppppKK.
..KjjjjjjjjjjK..
..KjJjjjjjjJjK..
..KjjjjKKjjjjK..
..KjjjK..KjjjK..
..KjjjK..KjjjK..
.KwwwwK..KwwwwK.
.KKKKKK..KKKKKK.
................
"""

LEGEND = {
    "K": "night0",
    "P": "pink3",
    "p": "pink1",
    "h": "night1",
    "s": "skin2",
    "e": "night0",
    "d": "skin1",
    "w": "white",
    "j": "ice1",
    "J": "ice2",
}

# The watcher holds their phone up: the screen glows in their right hand.
WATCHER_PHONE = [(13, 11, "night0"), (14, 11, "night0"), (13, 12, "cyan"), (14, 12, "ice5"), (13, 13, "cyan"), (14, 13, "cyan")]


def breathe(img: Image.Image) -> Image.Image:
    """Second idle frame: the upper body sinks one pixel, the legs stay put."""
    out = Image.new("RGBA", img.size, CLEAR)
    out.alpha_composite(img.crop((0, 16, 16, 24)), (0, 16))
    out.alpha_composite(img.crop((0, 0, 16, 16)), (0, 1))
    return out


def player() -> list[Image.Image]:
    base = grid(BODY, LEGEND)
    return [base, base, breathe(base), breathe(base)]


def watcher() -> list[Image.Image]:
    base = recolor(grid(BODY, LEGEND), {"pink3": "ice3", "pink1": "ice2", "ice1": "night2", "ice2": "night3"})
    for x, y, col in WATCHER_PHONE:
        from lib import c

        base.putpixel((x, y), c(col))
    return [base, base, breathe(base), breathe(base)]


def assets() -> list[Asset]:
    return [
        Asset("char_player_idle", "characters", player(), fps=4, note="Player: pink hoodie, hood up. Test sprite for scale and silhouette.", uses="map, join (character select), briefing", status="test"),
        Asset("char_watcher_idle", "characters", watcher(), fps=4, note="Watcher: ice-blue hoodie, phone up and glowing.", uses="map, join, vote booth", status="test"),
        Asset(
            "char_player_cheater",
            "characters",
            [recolor(f, {"pink3": "night3", "pink1": "night2"}) for f in player()],
            fps=4,
            note="Palette swap example: a demoted or cheater account loses the colour.",
            uses="feed comments, profile",
            status="test",
        ),
    ]
