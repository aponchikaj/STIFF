# Fonts

## CC Pixel Arcade — you have to supply the files

The brand face, in two roles: **CC Pixel Arcade Display** for headlines and
big numbers, **CC Pixel Arcade** for labels, buttons and the HUD. It is a
commercial licence from Comicraft (John Roshell, 2015) —
<https://myfonts.com/fonts/comicraft/pixel-arcade> or
<https://fontspring.com/fonts/comicraft/pixel-arcade> — and the files are
deliberately **not** in this repo. Shipping them without a webfont licence
is the one thing that turns a type purchase into a problem.

Buy the **web** licence, convert to woff2 if it does not come that way, and
drop the files here under exactly these names:

```
public/fonts/CCPixelArcadeDisplay.woff2   ← headlines (font-display)
public/fonts/CCPixelArcade.woff2          ← labels, buttons, HUD (font-pixel)
```

The `@font-face` rules at the bottom of `src/app/globals.css` already point
at those paths. Nothing else needs changing — add the files and every pixel
role switches over on the next reload. Then:

- re-measure `GLYPH_ADVANCE` in `src/components/wordmark.tsx`, which sizes
  the title-screen mark to the viewport from the face's average advance;
- look at the board and the play screen at 390px wide — the stand-in's
  metrics are not the real face's, so line-breaks will move.

## Silkscreen — installed, the stand-in

`Silkscreen-Regular.woff2` and `Silkscreen-Bold.woff2` are here, under the
SIL Open Font License (`Silkscreen-OFL.txt`). `globals.css` declares them as
**"STIFF Pixel"** with `size-adjust: 120%`, because Silkscreen's capitals are
0.70em tall and the screens were sized for a face whose capitals fill ~0.875em
— without it every 9–10px HUD label came out a fifth smaller. Bold carries
the display role, regular the labels.

It is self-hosted rather than loaded through `next/font` only because
`next/font` cannot set `size-adjust` on the face itself.

## Helvetica Neue — system

Sentences use the system copy via the `--font-body` stack. Not bundled: it
ships with macOS and iOS, and on Android/Windows the stack falls through to
Arial, which is the closest metric match. No file to add.

## Redesign candidates (added 2026-12-01)

Downloaded from Google Fonts for the 2D pixel redesign, as self-hosted
`woff2` with the `latin` and `latin-ext` subsets only. Each family is in its
own folder (`<slug>/<slug>-latin.woff2`, `<slug>-latin-ext.woff2`). Nothing
loads them yet; the prototypes pick from them, and the folders the chosen
direction doesn't use get deleted. A specimen with the game's own copy is
`design/fonts-specimen.png`.

The site is English only, so no Georgian subsets are kept.

| Folder | Face | Role it could play |
|---|---|---|
| `jersey-10`, `jersey-15`, `jersey-20` | Jersey | Bold arcade display and HUD; the most readable heavy pixel face here |
| `pixelify-sans` | Pixelify Sans (variable 400-700) | Mixed-case labels and short sentences |
| `press-start-2p` | Press Start 2P | Classic 8-bit titles. Wide, so use only for short words |
| `vt323` | VT323 | Terminal and CRT voice ("SHALL WE PLAY A GAME?") |
| `sixtyfour`, `workbench` | Sixtyfour, Workbench | Scanline and CRT display faces for hero words |
| `jacquard-12`, `jacquard-24`, `jacquarda-bastarda-9` | Jacquard | Pixel blackletter, the pixel answer to the board's chrome blackletter |
| `tiny5`, `micro-5`, `bytesized` | Tiny5, Micro 5, Bytesized | Very small pixel sizes; HUD micro-labels only |
| `handjet`, `doto` | Handjet, Doto | Condensed and dot-matrix numerals, candidates for the clock |
| `google-sans` | Google Sans (variable) | Non-pixel body text for long sentences, forms and legal copy |

All except Google Sans are SIL Open Font License 1.1 (Google Fonts'
listing). Confirm Google Sans's licence on its Google Fonts page before
shipping it, and copy each chosen family's `OFL.txt` next to its files when
the shortlist is final.
