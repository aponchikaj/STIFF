# STIFF game: design decisions

Decisions from the direction interview, one per question, in the user's
own terms. `PLAN.md` holds the plan, and `BRIEF.md` holds the game rules
and constraints.

| # | Date | Decision |
|---|---|---|
| 0a | 2026-12-01 | The whole site is a 2D pixel-art game. Some of it is animated, and a few 3D pieces are welcome. |
| 0b | 2026-12-01 | English only. No Georgian text or fonts. |
| 1 | 2026-12-01 | **Navigation.** The bottom tab bar is the main way around. Home is an animated pixel Tbilisi: districts are tappable, and a list view is the fallback. While a dare is running, a live-dare bar (clock, hearts, CAPTURE) shows on every screen. Walking around the map is postponed. |
| 2 | 2026-12-01 | **Mood: night** (taken as accepted with "okay", recommendation stood). A neon pink and ice-blue night city. Dawn colours appear only on the season-end card. Sky Cartridge (daylight) is still built as one of the three prototypes, for comparison. |
| 3 | 2026-12-01 | **Mobile first.** Phones are the design target; tablet and desktop adapt from them. See PLAN.md §13. |
| 4 | 2026-12-01 | **AI dares may include harmless pranks on strangers.** Harassment and humiliation stay banned. Planned in PLAN.md §12; backend change on `main`, not built yet. |
