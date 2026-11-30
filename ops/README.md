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

| Host | Served by | Branch |
|---|---|---|
| `www.stiff.ge` (`stiff.ge` redirects to it) | Vercel project `stiff`, Root Directory `frontend` | `main` |
| `game.stiff.ge` | Cloudflare Worker `stiff-game` (custom domain) | `game`, deployed with `npm run cf:deploy` from `game/` |
| `stage.stiff.ge`, `pre-prod.stiff.ge` | Vercel project `stiff` (Basic auth) | `stage`, `pre-prod` |
| `journal.stiff.ge` | Cloudflare Worker `stiff-journal` | `presentation/`, deployed by hand |
| API (`stiff-backend.fly.dev`) | Fly.io app `stiff-backend` | `fly deploy` from `backend/` |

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
admin panel (`admin.stiff.co`) are gone, along with their branches. Their code
is in the tags `archive/admin`, `archive/staff` and `archive/game-admin`. The
Vercel projects `stiff-admin` and `stiff-staff` and the old Render service were
paused rather than deleted.
