# Build rules for the pixel redesign (read before touching a screen)

The direction is decided: **Neon Night Shift**, a 2D pixel-art night
Tbilisi. Read `design/DESIGN.md` (decisions), `design/PLAN.md` §2-§7 and
§13 (navigation, screens, states, art rules, motion, mobile), and
`design/BRIEF.md` (game rules). This file is the short version for
implementers.

## Foundation (already built, use it, don't fork it)

- **Tokens** in `src/app/globals.css`. Old names, new values:
  - `void` #08001E (page), `surface` / `surface-2` / `surface-3`
    (night1-3, panels rise lighter).
  - `blue` and `cyan` are now ice-blue *information* colours.
  - **`pink` #FF006C is the action colour**: primary buttons, the active
    tab, the selected cabinet item. Also `pink-deep`, `pink-dark`,
    `pink-soft`, `pink-pale`.
  - `heart` is lives and danger only; `coin` is coins only; `good` means
    approved; `opal` #43DFFF is the opal's own colour.
  - Text: `ink`, `ink-muted`, `ink-faint`. Never hardcode a hex in a
    component; if a colour is missing, add a token.
- **Fonts:**
  - `font-display` is Jersey 20: headlines and big numbers.
  - `font-pixel` is Jersey 15: buttons, HUD and labels, uppercase.
  - `font-label` is Pixelify Sans: mixed-case short labels.
  - `font-body` is Google Sans: every sentence, form, error and rule.
  - Pixel faces never set a paragraph.
- **Sprites:** `<Sprite name scale />` in `src/components/sprite.tsx`.
  Names are typed in `src/lib/sprites.ts` (from
  `public/game-assets/atlas.json`). Scale is an integer only.
  - Animated ones play with CSS `steps()` and hold still under reduced
    motion.
  - Useful names: `heart_full`, `heart_empty`, `heart_break`,
    `heart_voxel_spin`, `coin_spin`, `opal_spin`, `icon_opal`,
    `icon_clock`, `icon_camera`, `icon_eye`, `icon_nerve`, `ui_cursor`,
    `fx_approve`, `fx_fail`, `fx_coin_burst`, `type_wordmark_chrome`,
    `type_wordmark_small`, `type_dare_accepted`, `char_player_idle`,
    `char_watcher_idle`.
- **City:** `<CityScene fit="contain|cover" cast={{player, watchers,
  spotlight}} dim={0..1} still>` in `src/components/city-scene.tsx`. It
  exposes `--px` (the integer scale in CSS px), `--scene-x` and
  `--scene-y`, so children can be positioned in scene pixels:
  `left: calc(var(--scene-x) + var(--px) * 90)`.
- The existing icon set (`<Icon>` from `src/components/icon.tsx`) still
  works and stays until its redraw. Prefer a sprite where one exists.

## Look

- **The world dims; the UI is flat.** Text and controls sit on solid
  panels (`bg-surface` at 90% opacity or more) with a 1-2px border. Text
  never sits directly on the city art.
- **Stepped pixel corners, no border-radius.** Use the `.frame-step`
  clip-path (or the existing `.frame-notch`). Glows go on a parent,
  because `clip-path` clips `filter` and `box-shadow` on the same element
  (the trap in `CLAUDE.md`).
- Glow is decoration only: at most 3px on small text, and contrast is
  computed without it.
- Chrome type (the `type_*` sprites) only for the wordmark, the score and
  one hero word per screen.
- **Players' proof photos and videos are never pixelated, filtered,
  scanlined or covered by effects.**
- No eyebrow or kicker labels above headings, no gradient text, no emoji
  as icons, no same-size icon-card grids as page structure.

## Copy

English only, the product's own words: dare, opal, Nerve, hearts, hand
in, watcher, player, season. Buttons name their action (ACCEPT DARE, HAND
IN, BUY 50 OPALS). Errors say what happened and what to do next.

## Mobile first (most users are on phones)

- Design at 375px first, then 390 and 430, then 768 and 1280+. No
  horizontal page scroll at 320px.
- Touch targets at least 44x44 with 8px gaps. Primary actions in the bottom
  third.
- Use `min-h-dvh`. Add `env(safe-area-inset-*)` padding on fixed bars.
  Inputs at least 16px.
- The content column is at most 560px wide on large screens, centred, with
  the city behind it.
- Text at least 16px for sentences and 12px absolute minimum for pixel
  labels (prefer 14px or more).

## Motion

Sprite loops at their own fps. UI transitions are 150-300ms ease-out. Use
one authored moment per screen, not an entrance animation on everything.
`prefers-reduced-motion` stops everything; JS loops must check
`usePrefersReducedMotion()`. Never flash more than 3 times a second.

## Don't break

- Data flow: `src/lib/api/*` and `src/lib/queries/*` stay as they are. Use
  the existing hooks. Never call `apiFetch` from a component.
- Every state the screen already handles (loading, empty, error,
  signed-out with `likedByMe === null`, expired, locked) stays handled.
  Restyle it; don't drop it.
- `npm run typecheck && npm run lint` must pass for the files you touched.
- Don't edit files owned by another workstream (your brief lists yours).
  If you need a shared primitive changed, say so in your report.
