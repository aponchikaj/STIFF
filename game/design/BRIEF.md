# STIFF game: the full brief

What the site is, how the game works, and what the redesign has to be.
Compiled 2026-12-01 from the code (`backend/src/game/`, `game/src/`), the
project docs (`CLAUDE.md`, `game/README.md`, `game/VERSION-2-PLANNING.md`)
and the decisions made in this redesign. Anything not settled is marked
**[open]**.

---

## 1. What it is

STIFF is a Tbilisi streetwear brand, and this is its game: a **real-life
dare game** inspired by the film *Nerve*. Players accept timed dares from
the game, do them in the real world, film or photograph the proof, and hand
it in. Watchers judge whether each proof is genuine. A season lasts three
days, and the best players top the board.

- **Lives at:** stiff.ge, www.stiff.ge and game.stiff.ge (Cloudflare Worker
  `stiff-game`, from the `game` branch).
- **Language:** English only.
- **Audience:** 16+, in Tbilisi, on phones, often outdoors and in a hurry.
- **Account:** the same account as the STIFF shop. Signing up here signs you
  in on the shop too.

## 2. Who uses it

| Who | What they do |
|---|---|
| **Visitor (signed out)** | Reads everything: feed, board, shop, season. That is the hook. Can't like, vote or play. |
| **Player** | Draws dares, races the clock, hands in proof, earns Nerve and coins, has 3 hearts. |
| **Watcher** | Watches the feed, votes on whether proof is genuine, and earns coins for correct votes. Most users are watchers. |
| **Demoted / cheater** | A player who was moved to watcher. A cheater's comments are shown as "CHEATER WROTE A COMMENT". |
| **Admin** | An ordinary account with `role=admin`. The admin panel was removed. Its API is due to be reworked, and it is **not** part of this site. |

## 3. The rules (from the code)

### Joining
- **16+ strictly.** The age is checked at sign-up and again on joining a
  season.
- Sign-up asks for a **side (player or watcher), a handle, a password and a
  date of birth.** No email.
- **You pick your side once per season and can't change it yourself.** The
  game can move a player to watcher, but nothing moves a watcher to player.

### The season
- A season is **3 days = 3 opals: 001, 002 and 003**, one per day.
- Each opal is **open for 24 hours**: locked, then open, then closed. Only
  the open opal deals dares. Opal N is also the **difficulty tier** (day 1
  easy, day 3 hard).
- "Today" means Tbilisi time (`Asia/Tbilisi`).

### Dares
- Dares come from a reviewed pool: an AI writes them, a safety screen and
  an AI reviewer check them, and a person approves them.
- **25 blocked categories**, never allowed: drugs and alcohol, weapons,
  theft, trespass, roads and vehicles, heights, water, fire, dangerous
  eating, stunts, violence, self-harm, sexual content, touching people,
  minors, harassment and pranks on strangers, hate and politics,
  deception, privacy, disrupting businesses, live animals, medical,
  gambling, required spending, and a few more.
- Each dare has a **clock** (minutes, set per dare), a **proof type**
  (photo, video or either), a **Nerve reward** and a **coin reward**.
- **The clock:** a player draws a dare, then accepts or declines it.
  Accepting starts the clock. The clock runs on the server.
- **Saying no costs a heart.** Declining, giving up, or letting the clock
  hit zero each burns one heart.

### Hearts
- Every player has **3 hearts**. They only go down and never come back
  during a season.
- **Losing the last heart makes you a watcher** on the spot.

### Handing in proof
- **Photo** (JPEG, PNG or WebP, up to 12 MB), or **video** (MP4, WebM or
  MOV, 5 to 120 seconds, up to 40 MB). Recorded on your phone, no live
  streaming.
- A hand-in is **3 steps**: get an upload ticket, upload straight to
  storage, then confirm. **Only the confirm counts.** The upload link lasts
  15 minutes.

### Judging
- Once confirmed, the proof goes on the **feed** and is **open for watcher
  votes for 3 hours**. Watchers vote yes (done) or no. Votes can be changed
  until the window closes.
- An AI resolver then decides, using the photo, the task and the votes.
  **The vote is evidence, not the verdict.** Clips, and photos the AI
  can't call, go to a person.
- An **AI cheat detector** also checks proof. A confident cheating verdict
  (85% or more) zeroes the account and makes it a cheater. Less confident
  ones go to a person.

### Score and money
- **Nerve** is the score. It is earned by approved dares. It's never bought,
  never spent and never below zero. It ranks the season.
- **Coins** are earned from dares, and for watchers from correct "yes"
  votes (**2 to 5 coins**, then a **5-hour cooldown** on vote earnings).
  They are spent in the **coin shop** (items listed by admins, e.g. STIFF
  merch).
- **Opals** are coin packs **bought with real lari** (TBC or Bank of
  Georgia card). They are the same balance as coins, but unspent bought
  opals carry over to the next season.
- Nobody's coins go below zero. Every coin and Nerve change is written to
  an append-only ledger.

### Ways a player becomes a watcher
1. Cheating (a confident AI verdict, or an admin).
2. **Fewer than 4 dares handed in on a day** the season ran (checked each
   night).
3. Reaching zero on everything (the zero-balance sweep).
4. Losing the last heart.

An admin can undo a wrong call.

### The board
- It **ranks, it never cuts.** Nobody is eliminated by their position.
- `/me` shows 3 rows above and below you. Ties go to whoever reached the
  score first.

### Archived (code kept, switched off)
- **Clans** (2 people) and **clan wars** (betting coins on clans) are off.
  The redesign doesn't design them.

### Coming in Version 2 [open, not built]
`VERSION-2-PLANNING.md` proposes **real money per dare** (about 0.50 lari
for easy and 1 lari for medium), a lari wallet with withdrawal to a bank,
and strict separation of money, coins and opals. It depends on licences and
banks. Design room for a wallet later, but don't design it now.

## 4. Screens that exist today

| Route | What it does |
|---|---|
| `/` | Title screen: "Are you a? ▶ PLAYER / WATCHER", plus log in |
| `/join` | Sign up with a side, handle, password and date of birth |
| `/login` | Log in |
| `/play` | The 3 opals (locked, open, closed) |
| `/play/[opal]` | Draw a dare, see the brief, accept or decline, the clock, hand in |
| `/feed`, `/feed/[id]` | A reel of proof, likes and comments |
| `/vote` | Vote on open hand-ins |
| `/board` | The season leaderboard |
| `/shop` | Coin shop items and opal packs |
| `/me`, `/me/reports` | Your account, activity, inbox and your reports |
| `/u/[handle]` | Someone's profile |
| `/system` | A developer tool. Not a designed screen. |
| 404 | Not found |

New in the redesign: a **home map**, a **live-dare bar** and a
**season-end card**.

## 5. Technical constraints

- Next.js 16 (App Router), React 19, Tailwind v4, TypeScript. It runs on
  **port 3003** locally, because the API's CORS expects it.
- It talks to the NestJS API at `/api/game/*` (Fly.io). Each backend
  controller has a matching module in `src/lib/api/`, and each endpoint has
  a React Query hook in `src/lib/queries/`.
- It deploys as a **Cloudflare Worker** with `npm run cf:deploy`, and only
  when you say so.
- Clocks are worked out from `expiresAt` locally and never polled.
- Animation libraries already installed: framer-motion, GSAP, Lenis,
  three / r3f / drei, and others.
- Before calling anything done: `npm run typecheck && npm run lint &&
  npm run build`, then look at it.

## 6. What the redesign must be

### Decided by you
- **The whole site is a 2D pixel-art game**, some of it animated, with a
  few 3D pieces.
- **English only**, no Georgian.
- The moodboard is the Pinterest "Design" board, analysed in
  `MOODBOARD.md`. It has three threads: Y2K chrome and neon type, 16-bit
  pixel night cities, and arcade screens.
- **Navigation:** the bottom tab bar stays the main way around. Home is an
  animated pixel Tbilisi where you tap districts. A live-dare bar shows on
  every screen while a dare runs. Walking around the map comes later.
- Fonts are pixel faces from the candidates in `public/fonts/`, plus a
  plain face for long text.

### Rules from the design reviews (proposed; locked in the art bible)
- **One game pattern per screen:** character select (join), stage select
  (play), mission briefing (dare), bomb timer (live dare), judge's booth
  (vote), high-score table (board), item shop (shop), player card (me),
  GAME OVER / CONTINUE? (errors), THANK YOU FOR PLAYING (season end).
- **Pixel rules:** a 16px tile grid; characters are 16x24; integer scaling
  only; one palette of at most 32 colours, checked by script; a 1px outline
  in the object's own dark colour; light from the top left.
- **Colour meanings:** pink is action; ice blue is information; red is
  hearts and danger only; yellow is coins only; the opal has its own
  colour; lime means approved. Every meaning also gets a shape or a label.
- **Readability:** text is at least 16px; text sits on solid panels, never
  on the art; contrast is at least 4.5:1 without glow; there's a Plain mode
  toggle; the map has a list view; touch targets are at least 44px.
- **Players' proof photos and videos are never pixelated, filtered or
  covered with effects.**
- **Fast paths stay fast:** feed, vote, upload, login and payment have no
  animation in the way. Signed-out reel in 2 taps, live dare in 1 tap.
- **3D** is pre-rendered pixel turntables (voxel heart, opal, chrome
  wordmark). Live 3D only on the title screen and the shop opal.
- **Budgets:** about 300 KB of sprites on the map and 150 KB on other
  screens, 60 fps on a mid-range Android.
- **No copying moodboard IP** (GTA, Spider-Man, Mario). Borrow techniques
  only, and use Tbilisi landmarks.

## 7. Still to decide
See `PLAN.md` §11: mood (night or day), characters (avatars or fixed
types), which landmarks, how much of today's phosphor look survives, sound,
test devices, and whether a human artist redraws the hero art later.
