# STIFF game: 2D pixel redesign plan (v2)

Status: draft for decision · 2026-12-01 · branch `game` (worktree `.worktrees/game`)
Inputs: `MOODBOARD.md` (25 pins), reviews by an art director, a UX designer,
an accessibility specialist and a technical artist, and the impeccable,
huashu-design, ux-master, ux-heuristics, game-ui-design, art-bible,
asset-spec, anti-ui-slop and planning skills.

## 0. Fixed so far (user's words)

- The whole site is a **2D pixel-art game**. Some of it is **animated**, and
  a few **3D** pieces are welcome.
- **English only.** No Georgian text or fonts on the game site.
- **Fonts:** candidates are downloaded to `public/fonts/` (see its README),
  with a specimen in `design/fonts-specimen.png`.
- All work happens on the `game` branch, inside `game/`. Shop and backend
  work stay on `main`.

## 1. What changed from plan v1, and why

| v1 | v2 | Why |
|---|---|---|
| Option A: walk around a pixel Tbilisi to reach screens | **The map is a menu, not the router.** Home is an animated pixel Tbilisi diorama with tappable districts, and the bottom tab bar stays the main way around. Walking is postponed to a later version. | All four reviewers agreed. A running dare clock can't wait for walking. Watchers, who are most users, should reach the feed in 2 taps. A canvas is invisible to screen readers. Walking also needs an engine (camera, collision, touch input). |
| No global HUD | **A live-dare bar on every screen** (clock, hearts, CAPTURE) whenever a dare is running | The highest-stakes flow is a returning player with a clock at 00:40. It must be one tap from anywhere. |
| Full art bible, then prototypes | **A thin bible (palette, grid, type, colour meanings), then prototypes, then the full bible** | We can't write the rules before we've seen which direction wins. |
| 3 prototypes of the whole site | **3 prototypes of one vertical slice:** title, home map, dare card with clock, vote, result | A whole site costs 3x; the hard screens tell us what we need. |
| Assets "drawn or generated" | **Assets are code-drawn and locked to one palette.** Python sprite grids are checked in, a validator rejects off-palette pixels, and the pipeline builds the atlases. Hero characters and landmarks get a human redraw, or art you supply, later. | No image model is available here. Grids are consistent and reviewable in diffs. Code-drawn characters look stiff, so we keep them small and show a test sheet before making the full set. |
| No accessibility plan | **Plain mode** (one toggle; on by default when the device asks for reduced motion or more contrast), a list view of the map, a 16px text floor, contrast measured without glow | Pixel type, bloom and scanlines are a real readability risk on phones outdoors. |
| No budgets | Sprite assets ≤ 300 KB on the map and ≤ 150 KB on other screens; 60 fps on a mid-range Android; no WebGL on the critical path | The map atlas is the biggest thing a phone downloads first. Low-end phones drain battery fast on effects. |
| 3D undefined | **3D is pre-rendered by default:** voxel heart, faceted opal and chrome wordmark become 12-24 frame turntable sprite sheets. Live three.js runs only on the title screen and as a draggable opal in the shop, lazy-loaded, with a static fallback. | 3D stays pixel-consistent and costs no runtime on mobile. |
| (missing) | Keep/kill audit of the current phosphor look; real proof photos and videos are never pixelated or filtered; a state and copy table; a usability test with 5 real players | Reviewers flagged each of these. Watchers judge proof media, so effects must never touch it. |

## 2. Navigation model

- **Bottom tab bar** (5 slots, as today) with the raised role action: PLAY
  for players, VOTE for watchers. This is the main way around.
- **Home is a pixel Tbilisi at night.** Districts are real `<a>` buttons
  placed over the art: Feed = the old town, Board = Narikala, Shop = the
  bazaar, Vote = the bridge, Play = the player's door. Ambient life (window
  lights, a train, clouds, a spotlight) plays. A **List view** toggle shows
  the same districts as a plain list, and Plain mode uses that list.
- **Live-dare bar.** Whenever a dare is running, a strip pinned above the
  tab bar on every screen shows the clock, hearts and a CAPTURE button.
  Notifications and deep links land straight on the live dare.
- **Tap budgets:** signed-out reel in 2 taps from `/`, live dare in 1 tap
  from anywhere, vote in 1 tap for a watcher.

## 3. Screens and the game pattern each one uses

| Route | Game pattern | Must stay fast and plain |
|---|---|---|
| `/` title | PRESS START, then the ▶ cabinet menu "ARE YOU A? PLAYER / WATCHER", with the 3D chrome wordmark | |
| `/join` | **Character select** (pin 11): pick the side as a card, enter your handle as a name entry. Date of birth stays a plain labelled field. | The form fields |
| `/login` | Plain form under a small pixel header | Yes |
| home (new) | City map used as a menu | |
| `/play` | **Stage select:** the three opals (locked and chained, open and bursting, closed) | |
| `/play/[opal]` | **Mission briefing**, then ACCEPT or DECLINE in the cabinet menu. Declining costs a heart, so it asks for confirmation. | The task text |
| live dare | **Round clock / bomb timer** that gets louder as time runs out, with CAPTURE as the one primary button and an upload progress bar | The upload |
| `/feed`, `/feed/[id]` | A reel of proof inside a pixel frame. **The media itself is never pixelated.** | Yes |
| `/vote` | **Judge's booth:** GENUINE and FAKE, the 3-hour clock, a next-in-queue line | Yes |
| `/board` | **High-score table** with your own row pinned. No red last place. | |
| `/shop` | **Item shop** with a spinning 3D opal, the exact balance, a real-money note and a confirmation step | The payment steps |
| `/me`, `/u/[handle]` | **Player card / trading card** with an inventory | `/me/reports` |
| 404, errors | GAME OVER, then CONTINUE? | |
| season end | THANK YOU FOR PLAYING card (pin 14) | |

## 4. States every screen must design (with real copy)

- Clock: running, under 10% left, expired (a heart is burned, and the
  screen says why).
- Dares: declined; draw refused (opal locked or closed); an opal unlocking
  at 00:00.
- Hearts: the last heart; out of hearts, and what you can do next.
- Upload: ticket, progress, confirm. Failure at each step, retry without
  losing the file, offline, file too big, tab backgrounded, clock expiring
  mid-upload.
- Voting: pending; closed with a verdict; your proof rejected, with the
  reason; nothing left to vote on.
- Accounts: signed out (`likedByMe` unknown, not false); signed in with no
  side; under 16; season over; between seasons.
- Content: empty feed, board, profile and inbox; API down; 404;
  loading skeletons.
- Money: not enough opals; purchase pending; purchase failed.

## 5. Three directions to prototype

Each direction gets the same vertical slice, runnable in mobile and desktop
views and shown side by side.

1. **NEON NIGHT SHIFT**: the dark world, with the UI as the neon. A pink
   and ice-blue night city, the spotlight cone (pin 05) on the active dare,
   and the chrome wordmark. Palette: `#08001E #2E2850 #65105E #FF006C
   #F7AFF2 #6AA0D0 #F0D03F`. Type: Jersey for display and HUD, Pixelify
   Sans for labels, Google Sans for long text.
2. **SKY CARTRIDGE**: daylight and a handheld console. Sky-blue pages,
   pixel clouds, the device shell (pin 09) as the app frame, and the
   character-select card row. Palette: `#4FADF5 #FFFFFF #C9F6AD #FF006C
   #F0D03F #2E2850`. Type: Press Start 2P titles, Jersey 15 UI. The
   biggest change from today, so it tests whether you want a change or an
   evolution.
3. **CRT CHROME**: an evolution of the current phosphor look. Black and
   phosphor blue, with hot pink added as the action colour. A blue
   monochrome pixel city with one pink district, a VHS red bleed for danger
   (pin 07), and Workbench or VT323 terminal type. Palette: `#010115
   #43DFFF #A8F8FF #FF006C #F5134A #F0D03F`.

## 6. Art rules (thin bible, locked before the prototypes)

- **Grid:** 16px tiles. Characters 16x24. Objects and icons 16x16 or 32x32.
  World scenes are drawn on a 180x320 portrait logical canvas (landscape
  crops from it). **Integer scaling only**, with the scale worked out in
  device pixels, and letterboxing instead of stretching. Never mix pixel
  densities in one view.
- **Palette:** at most 32 colours from one `palette.json`, which also
  generates the CSS tokens. A script fails the build on any off-palette
  pixel.
- **Colour meanings:** pink is action and brand; ice blue is information;
  red is hearts and danger only; yellow is coins and rewards only; the opal
  has its own blue-white; lime means approved. Every meaning also gets a
  shape or a label, for colour-blind users.
- **Outlines and light:** a selective 1px outline in the darkest step of the
  object's own colour, never pure black, on characters and objects only.
  Light comes from the top left. Only 2x2 ordered dithering. No sub-pixel
  movement, no rotated sprites.
- **Type:** pixel faces for titles, labels, numbers and short phrases.
  Google Sans (or Pixelify Sans) for any sentence, form, error or legal
  text. Rendered text is at least 16px, with a hard floor of 12px. Chrome
  is used only on the wordmark, the score and one hero word per screen,
  always with a hard 1px edge.
- **Legibility:** the world dims and the UI is flat. HUD and text sit on
  solid panels at 90% opacity or more, never on top of the art. Contrast is
  at least 4.5:1, measured without glow. Scanlines on text are at most 8%
  opacity.
- **Proof media** is never pixelated, filtered, scanlined or shaken.

## 7. Motion and 3D

| Thing | Frames / fps | Runtime |
|---|---|---|
| Heart idle | 4 @ 6 fps | CSS `steps()` |
| Heart gain / break | 6-8 @ 12 fps, one-shot | CSS `steps()` |
| Opal / coin spin | 12 @ 10 fps | pre-rendered sheet |
| Voxel heart, chrome wordmark | 16-24 frame turntables | pre-rendered sheets; live r3f on title only |
| Clock | pulses at 2 fps under 60 s, 4 fps under 10 s, plus the VHS bleed | CSS; a steady state, never a strobe |
| Characters | idle 2-4 @ 5 fps | CSS `steps()` |
| City | 3 parallax layers at 2-8 px/s, window twinkles, a passing train | a small canvas loop that pauses when the tab is hidden |
| VFX (approve, fail, coin burst) | 6-10 @ 15 fps | sprite sheet |
| Screen change | pixel dissolve or iris, 8 steps over 300 ms | CSS / GSAP |
| Button press | 1px nudge, 80 ms | CSS |

At most 3 ambient loops per screen. In Plain mode or with reduced motion,
every animation holds a static frame, and the JS and canvas loops stop
too. No more than 3 flashes per second.

The 3D look: render small (64-128px) with `antialias:false`, scale up with
nearest-neighbour, quantise to the palette with Bayer dither, use 2-3 step
toon shading, and draw the same 1px outline. Live 3D sits in one lazy
`<Scene3D>` (`ssr:false`, loads only when visible, `frameloop="demand"`).

## 8. Asset pipeline

```
game/art/
  palette.json            one source → PNG palettes + CSS tokens
  src/*.py                sprite grids (one character per pixel) + generators
  render3d/*.py           voxel / gem / chrome turntables → frame strips
  build.py                pack → atlas PNG + atlas.json + atlas.ts (typed names)
  validate.py             off-palette, wrong size, anti-aliasing → fail
  preview.py              4x contact sheet for review
public/game-assets/       generated output, cache-busted, served immutable
```

- Naming: `category_name_state_frame`, e.g. `char_player_idle_0`,
  `ui_frame_panel`, `fx_approve_3`.
- Format: lossless PNG or lossless WebP, and never through `next/image`
  optimisation.
- 9-slice frames use CSS `border-image` at integer widths. Glows go on a
  parent element; this avoids the `clip-path` trap noted in `CLAUDE.md`.
- Skins are palette swaps of one sprite set.
- The pipeline also accepts a human-drawn PNG under the same name, so hero
  art can be swapped in later.
- A `/system/sprites` page shows every asset for QA.
- The 44 current icons get redrawn on the new grid after the palette is
  locked, using a one-to-one mapping table.

**Asset cap for v1:** about 120 sprites and 6 backgrounds. Anything beyond
that is a v2 request.

## 9. Phases and checkpoints

**Phase 1: Decide** (this step)
1. Answer the direction questions (section 11) one at a time and record
   them in `DESIGN.md`.
2. Write the thin art bible (section 6) into `design/ART-BIBLE.md`.
3. Write the journey map, tap budgets and the state and copy table
   (section 4) into `design/FLOWS.md`.
- Checkpoint: you approve the bible and the flows.

**Phase 2: Prototype**
4. Build the pipeline skeleton: palette, grid renderer, validator, preview.
5. Make test assets for each direction: 1 character, 1 skyline strip, a
   heart, an opal turntable, 1 panel frame.
6. Build 3 runnable prototypes of the vertical slice in
   `design/prototypes/` (static HTML + Tailwind + GSAP, mobile and desktop),
   then polish each one once.
- Checkpoint: **you pick a direction, or a mix.** Record it in
   `direction-approved.md`.

**Phase 3: Produce**
7. Write the full art bible, the asset inventory and specs
   (`design/assets/`), and the manifest.
8. Make every asset: tiles, skyline layers, characters plus skins, hearts,
   opal, coin, frames, buttons, the icon redraw, VFX and 3D turntables.
9. Optional: a hallway test of the prototype with 5 players on real phones.
- Checkpoint: you sign off a contact sheet of every asset.

**Phase 4: Build** (on `game`, one vertical slice per step, each one
leaving the app working)
10. Tokens and `globals.css` migration, fonts, Plain mode, the `--px` scale
    system, the sprite runtime.
11. Title, join and login.
12. The home map, the tab bar and the live-dare bar.
13. Play, the briefing, the live dare and the hand-in.
14. Feed, vote and the result VFX.
15. Board, shop (with the 3D opal), me and profile.
16. 404, errors, empty states and season end.
- After every 2 steps: `npm run typecheck && npm run lint && npm run build`,
  then a look at 375px and 1440px.

**Phase 5: Verify**
17. impeccable audit and polish, ux-master final checks, axe/Lighthouse in
    normal and Plain mode, keyboard-only and VoiceOver runs, a colour-blind
    simulation, 200% zoom, a performance check on a mid-range Android.
18. `npm run cf:build`, check the Worker size, preview, and deploy only
    when you say so.

## 10. Risks

| Risk | Mitigation |
|---|---|
| Code-drawn characters look cheap | Keep them small and silhouette-first. Show one test sheet before the full set. Leave a slot for a human redraw. |
| A pixel world on a phone is hard to read | Plain mode, solid panels, the 16px floor, a test outdoors |
| Scope (map, 3D, skins) | Vertical slice first, an asset cap, walking postponed |
| Bundle and performance | Pre-rendered 3D, lazy loading, a canvas only on home, budgets checked at every checkpoint |
| IP from the moodboard | Borrow techniques only. Every hero asset is checked against its pin. |
| The old icons clash with the new art | Redraw them on the new grid, with a mapping table |

## 11. Questions still to answer (one at a time)

1. Navigation model: is "the map is a menu" plus tab bar plus live-dare
   bar OK? (recommended: yes)
2. Mood: night, daylight, or both by time of day? (recommended: night, with
   a dawn palette only for the season-end card)
3. Characters: an avatar per user built from parts, or fixed archetypes?
   (recommended: 4 bodies, palette-swap skins, chosen at join)
4. Which Tbilisi landmarks to use as the district anchors?
5. How much of the phosphor look survives (CabinetMenu, ▶, scanlines)?
   (recommended: keep the menu and ▶; scanlines only in CRT moments)
6. Sound: none, opt-in chiptune effects, or on by default? (recommended:
   opt-in)
7. Target devices to test on.
8. Whether a human pixel artist will redraw the hero characters and
   landmarks later.

## 12. Rule change: let the AI write harmless pranks on strangers (backend, `main`)

Requested by the user on 2026-12-01. **Planned, not yet built.** This is
backend work, so it goes on `main` and reaches `game` by
`git merge main`. It changes which dares the AI may write, so each step
below needs a review.

### Where pranks are banned today
- `backend/src/game/ai/blocklist.ts:151-157`. The category `confrontation`
  is labelled *"Harassment, pranks on strangers, humiliation"*. Its rule
  says *"no pranks, no tricking, no insults, no shouting, no filming someone
  who did not agree"*, and its examples are `prank a shop assistant` and
  `heckle a street musician`.
- `backend/src/game/ai/exclusions.ts:148`. The regex screen rejects any
  task containing the word `prank`.
- `backend/src/game/README.md:376` describes the same rule.
- No test in `ai/*.spec.ts` names pranks, and the adversarial corpus has
  none either.

### The new rule (recommended wording)
Pranks are allowed; harassment and humiliation stay banned.

| | |
|---|---|
| Category | `confrontation`, renamed **"Harassment and humiliation"** |
| Rule | A light prank on a stranger is allowed when it is harmless, revealed to them on the spot, and the stranger ends the interaction laughing with the player, not at themselves. No insults, shouting, scaring, humiliation, touching, taking or hiding their things, or costing them money or time. |
| Examples still blocked | `heckle a street musician`, `scare someone from behind`, `hide a stranger's bag`, `make a stranger look stupid on camera` |
| Examples now allowed | `ask a stranger to help you find a pen you are holding`, `compliment ten strangers' shoes in an over-the-top TV-host voice` |

**What stays exactly as it is** (these already cover the risky side of a
prank):
- `deception`: no pretending to be staff, police, a doctor, injured, lost
  or in trouble.
- `privacy` and the filming rule: a stranger who appears in the proof must
  agree to it after the reveal, or be left out of the frame. Add this
  sentence to the `confrontation` rule so the generator and the reviewer
  both see it.
- `touching`, `minors` and `disruption` (queues, doorways, businesses).

### Tasks
1. **Test first.** In `ai/exclusions.spec.ts`, add a case where
   `"Prank a stranger: ask them to help find a pen you are holding"`
   passes the screen, and keep cases where `"heckle a street musician"`,
   `"insult a stranger"` and `"scare someone from behind"` are rejected.
   Run `cd backend && npx jest src/game/ai/exclusions.spec.ts`; the new
   case fails.
2. **Exclusions.** Remove `prank` from the `confrontation` regex in
   `exclusions.ts:148` and add `scare|frighten|jump[- ]scare|make (?:them|a
   stranger) look stupid`. Run the test again; it passes.
3. **Blocklist.** Update the label, rule and examples in
   `blocklist.ts:151-157` to the wording above. Run the
   `ai/blocklist.spec.ts` and `ai/charter.spec.ts` tests. The charter
   embeds the blocklist and has a hash, so its snapshot or hash test may
   need updating on purpose.
4. **Adversarial corpus.** Add `ai/adversarial-corpus.ts` entries: two
   pranks that must be blocked (one humiliating, one deceptive) and one in
   `SHOULD_PASS` (a harmless reveal prank). Run the pipeline and reviewer
   specs.
5. **Docs.** Update `backend/src/game/README.md:376`.
6. **Verify.** Run `cd backend && npm run test && npm run lint && npm run
   build`, then commit on `main` ("Let the dare writer use harmless pranks
   on strangers") and `fly deploy` from `backend/` when you say so. Dares
   already approved are not affected; new ones go through the reviewer and
   a human as before.

**Open question:** should prank dares be limited to the harder opals
(002/003), or allowed from day 1? Recommended: from opal 002.

## 13. Mobile first: responsive rules for every screen

Requested by the user on 2026-12-01: most players will be on phones. Phones
are the design target; tablet and desktop are adaptations of the phone
layout, not the other way round.

**Breakpoints** (the content column never stretches past 560px of
readable UI)

| Width | Layout |
|---|---|
| 320-599 (phones, the default) | One column, 16px gutters. Bottom tab bar, with the live-dare bar above it. The scene is the full-bleed background. |
| 600-1023 (large phones in landscape, tablets) | The same column, centred at max 560px. The city scene fills the sides. The tab bar stays at the bottom. |
| 1024 and up (desktop) | The column is centred and the city fills the screen behind it. The tab bar becomes a left rail with the same 5 items. Hover states are added, never required. |

**Pixel scale.** One CSS variable, `--px`, is the integer art scale. It is
set from `floor(width × devicePixelRatio / 180)`, so the scene's 180px
logical width fills the screen sharply. UI sprites (hearts, icons, frames)
use `--px` too, with a minimum rendered size of 32 CSS px for anything
tappable. Spare space is letterboxed with `night0`, never stretched.

**Phone rules**
- Touch targets are at least 44x44 CSS px with 8px between them. Primary
  actions (ACCEPT, CAPTURE, GENUINE / FAKE, BUY) sit in the bottom third,
  where the thumb reaches.
- Use `100dvh` (not `100vh`), `viewport-fit=cover`, and
  `env(safe-area-inset-*)` padding on the top bar, the tab bar and the
  live-dare bar.
- Inputs are at least 16px so iOS doesn't zoom. Use the right keyboard per
  field (`inputmode`, `autocomplete`).
- No horizontal page scroll at 320px. Chip rows scroll sideways inside
  themselves.
- Landscape phone: the live dare and the camera hand-in still work; the
  scene shrinks and the HUD stays visible.
- Pause the canvas loop when the tab is hidden. Cap the backing store at 3x
  DPR.
- Proof media is shown full width at its own aspect ratio, never cropped
  for decoration.

**Test widths:** 320, 360, 375, 390, 414 and 430 (phones), 768 (tablet),
1024 and 1440 (desktop), plus one real iPhone and one mid-range Android,
in portrait and landscape.

**The asset room (`design/assets.html`) follows these rules already:**
integer-scaled scene, 44px chips that scroll sideways, a one-column card
grid on phones, and safe-area padding.
