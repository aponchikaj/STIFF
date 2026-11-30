# ops

## CI lives at `.github/workflows/ci.yml`

Pushing anything under `.github/workflows/` requires a token carrying the
**`workflow`** scope. Without it the push fails with:

```
refusing to allow a Personal Access Token to create or update workflow
`.github/workflows/ci.yml` without `workflow` scope
```

That rejects the **entire push**, including every unrelated commit.

### What it runs

| Job | On |
|---|---|
| Backend — lint, typecheck, unit tests | `main`, `stage`, `pre-prod`, `game`, PRs |
| Migrations — apply, revert, re-apply against a throwaway Postgres | same |
| Frontend — lint, typecheck, build | same |

The migrations job is the important one: it proves a migration applies to an
empty schema and rolls back cleanly *before* it can reach the shared Supabase
database that also serves production.

### If a push is ever rejected for this again

The stored credential lost the scope, or is a different token than you think.
Note that creating a new token on GitHub does **not** change what git uses —
the old one stays in the macOS keychain until you clear it:

```bash
printf "protocol=https\nhost=github.com\n\n" | git credential-osxkeychain erase
```

The next push then prompts for username and token. Give it one with
**`workflow`** ticked (classic) or **Workflows: Read and write** (fine-grained).

## Which host serves which app

DNS for stiff.ge is on Cloudflare.

Checked from outside on 2026-12-01.

| Host | Served by | Branch |
|---|---|---|
| `stiff.ge`, `www.stiff.ge` | Cloudflare Worker `stiff-game` (custom domain) — the **game** | `game` |
| `game.stiff.ge` | Cloudflare Worker `stiff-game` (custom domain) | `game` |
| `stage.stiff.ge`, `pre-prod.stiff.ge` | Vercel project `stiff` (Basic auth) | `stage`, `pre-prod` |
| `stiff-vert.vercel.app` | Vercel project `stiff`, Root Directory `frontend` — the **shop**, no public domain | `main` |
| `journal.stiff.ge` | Cloudflare Worker `stiff-journal` | `presentation/`, deployed by hand |
| API (`stiff-backend.fly.dev`) | Fly.io app `stiff-backend` | `fly deploy` from `backend/` |

`stiff-game` got a new version at 2026-11-30 20:19 UTC, four minutes after
`game` was pushed, with nobody running `cf:deploy`. A Workers Builds Git
connection may be deploying it on push; check Workers & Pages → `stiff-game`
→ Settings → Build before relying on either.

On Vercel the production branch is under **Settings → Environments →
Production → Branch Tracking**, not Settings → Git.

A Cloudflare Worker custom domain wins over a DNS record for the same host.
So if `stiff.ge` serves the game instead of the shop, check the Worker's
custom domains (Workers & Pages → `stiff-game` → Settings → Domains & Routes)
before you look at Vercel.

Verify from the outside rather than by eye:

```bash
for h in www game stage; do curl -sSI -m 20 "https://$h.stiff.ge" | grep -iE '^(server|x-vercel-id):' | sed "s/^/$h: /"; done
```

`server: Vercel` means the shop; `server: cloudflare` with no `x-vercel-id`
means the Worker.

## Removed (2026-11-27)

The admin panel (`admin.stiff.ge`), staff workspace (`staff.stiff.ge`) and game
admin panel (`admin.stiff.co`) are gone from the repo, along with their
branches. Their code is in the tags `archive/admin`, `archive/staff` and
`archive/game-admin`; `coming-soon` and the `cloudflare-migration-*` branches
are in `archive/*` tags too (2026-12-01). The old Render service no longer
answers (`x-render-routing: no-server`).

**Not yet done:** the Vercel projects `stiff-admin` and `stiff-staff` are still
live (both return 200 on 2026-12-01) and talk to the production API. Pause
them under Settings → General → Pause project, or delete them.
