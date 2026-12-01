"""Panels, buttons and the cabinet cursor. Stepped corners, never rounded."""
from __future__ import annotations
from PIL import Image

from lib import CLEAR, Asset, c, grid


def stepped_box(w: int, h: int, border: str, fill: str, inner: str | None = None, step: int = 2) -> Image.Image:
    """A box with stepped (pixel) corners: the art bible's 'no radius' rule."""
    img = Image.new("RGBA", (w, h), CLEAR)
    px = img.load()

    def inside(x: int, y: int, inset: int) -> bool:
        x0, y0, x1, y1 = inset, inset, w - 1 - inset, h - 1 - inset
        if not (x0 <= x <= x1 and y0 <= y <= y1):
            return False
        # cut the corner: a staircase of `step` pixels
        dx = min(x - x0, x1 - x)
        dy = min(y - y0, y1 - y)
        return dx + dy >= step

    for y in range(h):
        for x in range(w):
            if inside(x, y, 1):
                px[x, y] = c(fill)
            elif inside(x, y, 0):
                px[x, y] = c(border)
    if inner:
        for y in range(h):
            for x in range(w):
                if inside(x, y, 1) and not inside(x, y, 2):
                    px[x, y] = c(inner)
    return img


def button(pressed: bool) -> Image.Image:
    w, h = 48, 16
    img = Image.new("RGBA", (w, h), CLEAR)
    face = stepped_box(w, h - 1, "night0", "pink3", step=2)
    px = face.load()
    for x in range(3, w - 3):
        px[x, 1] = c("pink4")  # top light edge
        px[x, h - 3] = c("pink2")  # lower shade
    if pressed:
        img.alpha_composite(face, (0, 1))
    else:
        shadow = stepped_box(w, h - 1, "night0", "pink1", step=2)
        img.alpha_composite(shadow, (0, 1))
        img.alpha_composite(face, (0, 0))
    return img


CURSOR = """
P.......
PPP.....
PPPPP...
PPPPPPP.
PPPPP...
PPP.....
P.......
"""


def assets() -> list[Asset]:
    cursor = grid(CURSOR, {"P": "pink3"})
    blank = Image.new("RGBA", cursor.size, CLEAR)
    return [
        Asset("ui_panel", "ui", [stepped_box(24, 24, "pink3", "night1", inner="night3")], note="9-slice source: 8px corners, stretch the middle. Text panels sit on this, never on the art.", uses="every card, dialog, briefing"),
        Asset("ui_panel_info", "ui", [stepped_box(24, 24, "ice3", "night1", inner="ice1")], note="Information variant (ice blue).", uses="rules, hints, system messages"),
        Asset("ui_panel_danger", "ui", [stepped_box(24, 24, "red2", "night1", inner="red0")], note="Danger variant: clock under 10%, last heart.", uses="live-dare bar (urgent), out of hearts"),
        Asset("ui_button", "ui", [button(False), button(True)], fps=0, note="Primary button, normal and pressed (1px press). Label is real text in the DOM.", uses="ACCEPT, CAPTURE, BUY"),
        Asset("ui_cursor", "ui", [cursor, blank], fps=2, note="The cabinet-menu caret. Blinks at 2 fps; holds solid under reduced motion.", uses="title, dialogs, menus"),
    ]
