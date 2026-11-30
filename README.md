# STIFF

Monorepo for STIFF: the shop (Next.js), the API (NestJS), the sponsor journal
(Next.js static export), and on the `game` branch the game (Next.js).

## Structure

- `frontend/` — Next.js (App Router, `src/`) + TypeScript + Tailwind CSS v4
- `backend/` — NestJS 11 + TypeORM + PostgreSQL, one API for the shop and the game
- `presentation/` — the sponsor journal (journal.stiff.ge)
- `game/` — the game's player app, on the `game` branch only

There is no Docker. Postgres is a hosted Supabase instance shared by local
development and production — treat every schema change as a production change.

## Getting started

### 1. Environment

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Fill `backend/.env` with the Supabase connection, JWT secrets, Cloudinary, and
the seed admin. The frontend defaults to `http://localhost:4000/api`.

### 2. Start the API (port 4000)

```bash
cd backend
npm install
npm run start:dev
```

Pending migrations run on boot unless `DB_MIGRATIONS_RUN=false`. Schema changes
go through `npm run migration:generate` / `migration:run` — TypeORM
`synchronize` is off everywhere.

API prefix: http://localhost:4000/api  
Health: http://localhost:4000/api/health

### 3. Start the site (port 3000)

```bash
cd frontend
npm install
npm run dev
```

http://localhost:3000

## Deploy

| What | Where | Branch |
|---|---|---|
| Game (`game/`) | Cloudflare Worker `stiff-game`, at **stiff.ge**, www.stiff.ge and game.stiff.ge | `game` |
| Shop (`frontend/`) | Vercel project `stiff`, production at stiff-vert.vercel.app (no public domain yet) | `main` |
| Journal (`presentation/`) | Cloudflare Worker `stiff-journal`, at journal.stiff.ge | `main`, deployed by hand: `cd presentation && npm run cf:deploy` |
| API (`backend/`) | Fly.io app `stiff-backend` (`backend/fly.toml`) | deployed by hand: `cd backend && fly deploy` |
| Stage / pre-prod | Vercel project `stiff` (Basic auth) | `stage`, `pre-prod` |

- **Shop** — `NEXT_PUBLIC_API_URL=/api`, `BACKEND_URL=https://stiff-backend.fly.dev`
  and `NEXT_PUBLIC_SITE_URL=https://stiff.ge` (anything else stays out of
  search indexes).
- **API** — exactly one Fly machine, always on. The scheduled jobs run on
  every process that boots, so a second machine would run each one twice.
- Branches `stage`, `pre-prod` and `main` are independent deploys, not a
  required promotion pipeline.
