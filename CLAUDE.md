# STIFF

Monorepo for the STIFF brand project. Each app has its own `package.json` —
always `cd` into the right one before running npm commands.

## Structure

- `frontend/` — the shop. Next.js 16 (App Router, `src/` dir, `@/*` alias) + TypeScript + Tailwind CSS v4
- `backend/` — NestJS 11 + TypeORM + PostgreSQL. One API for the shop and the game
- `game/` — the game's player app, same stack (`game` branch only)
- `presentation/` — the sponsor journal, a static export on Cloudflare (journal.stiff.ge)

There is no admin panel, no staff workspace and no game admin panel any more
(removed 2026-11-27; the code is kept in the tags `archive/admin`,
`archive/staff` and `archive/game-admin`). Every other retired branch
(`coming-soon`, the `cloudflare-migration-*` attempt) is likewise kept only as
an `archive/*` tag; the live branches are `main`, `stage`, `pre-prod` and
`game`. Admins are ordinary shop accounts
with `role=admin`, and the admin endpoints under `@Roles('admin')` still exist —
including `/api/game/admin/*`, which is due to be reworked before the game
launches.

## Commands

### Frontend (`frontend/`)

- `npm run dev` — dev server on http://localhost:3000 (Turbopack)
- `npm run build` — production build
- `npm run lint` — ESLint

### Backend (`backend/`)

- `npm run start:dev` — watch-mode dev server on http://localhost:4000
- `npm run build` — compile to `dist/`
- `npm run test` — Jest unit tests
- `npm run test:e2e` — e2e tests
- `npm run lint` — ESLint (flat config)
- `fly deploy` — deploy the API to Fly.io (`backend/fly.toml`)

### Game (`game/`, on the `game` branch)

- `npm run dev` — dev server on http://localhost:3003 (the port `corsOrigins()` expects)
- `npm run cf:deploy` — build and deploy the Cloudflare Worker `stiff-game`

## Hosting

Checked from outside on 2026-12-01 (`curl -sI`, `dig`; DNS for stiff.ge is on
Cloudflare, registrar Magticom):

| Site | Served by | Branch |
|---|---|---|
| stiff.ge, www.stiff.ge | Cloudflare Worker `stiff-game` (the **game**, custom domain) | `game` |
| game.stiff.ge | Cloudflare Worker `stiff-game` (same Worker) | `game` |
| journal.stiff.ge | Cloudflare Worker `stiff-journal` | `presentation/` on `main`, `npm run cf:deploy` |
| stage.stiff.ge, pre-prod.stiff.ge | Vercel project `stiff` (Basic auth) | `stage`, `pre-prod` |
| stiff-vert.vercel.app | Vercel project `stiff`, production (the **shop**) | `main` |
| API | Fly.io app `stiff-backend` (`stiff-backend.fly.dev`) | deployed by hand from `backend/` |

The game has already taken stiff.ge: the shop's production build on `main`
deploys to Vercel but has **no public domain**. The Vercel project `stiff`
still lists `stiff.ge` and `www.stiff.ge` (→ the old `coming-soon` branch);
both are dead entries, because a Worker custom domain wins over DNS. So the
shop's pages (`/clothing`, `/gallery`, `/cart`, collab QR links `/c/...`) are
404 on stiff.ge.

Legacy, still live on Vercel and due to be paused or deleted: `stiff-admin`
(admin.stiff.ge), `stiff-staff` (staff.stiff.ge), `stiff-presentation` (the
old investor deck on stiff-presentation.vercel.app).

The API runs as **exactly one Fly machine**. There is no Redis: rate limits
are counted in process memory and every `@Cron` job runs on every process
that boots, so a second machine would double every limit and run every job
twice. Scaling out needs a shared store (Redis, or Postgres advisory locks for
the jobs) first.

## Branches

| Branch | Carries | Deploys to |
|---|---|---|
| `main` | `frontend/` + `backend/` + `presentation/` | Vercel `stiff` production (shop), journal.stiff.ge |
| `stage`, `pre-prod` | same as `main` | stage.stiff.ge, pre-prod.stiff.ge |
| `game` | everything in `main` **plus** `game/` | stiff.ge, www.stiff.ge, game.stiff.ge |

`game` is a **superset** of `main`, not a sibling of it. One Nest app serves
both: `/api/*` is the shop and `/api/game/*` is the game, so
`backend/src/game/` lives on every branch while the `game/` Next.js app lives
only on its own.

### Where to put a change

- **Shop work** — anything in `frontend/`, or in `backend/`: products, cart,
  orders, promotions, returns, gallery, collab.
  → commit on **`main`** (or `stage` / `pre-prod` when the user names those).
- **Game front-end work** — anything in `game/`.
  → commit on **`game`**.
  What a screen *does* — a verdict, a score correction, the cheat rules — is
  `backend/src/game/`, and belongs on **`main`**.

Never author shop or backend work on `game`. It would reach the game Worker and
never reach the shop, and moving it later means rewriting history.

### Keeping `game` current

It takes shop and backend work by merging, never by having it authored there:

```bash
git checkout game && git merge main
```

The reverse direction never happens — `game` is not merged into `main`, or
the game app would land on the shop branch.

### Promotion

There is no mandatory pipeline. `stage` and `pre-prod` are independent deploys
for testing, not gates. Push to whichever branch the user names — "push to
main" means push directly to `main`.

To move the shop forward everywhere:

```bash
git checkout main     && git push origin main
git checkout stage    && git merge main && git push origin stage
git checkout pre-prod && git merge main && git push origin pre-prod
git checkout game     && git merge main && git push origin game
```

The API is not deployed by a push: run `fly deploy` from `backend/`.

### Migrations are shared

Every branch runs against the **same** hosted Supabase database, so a migration
merged anywhere is live everywhere. Two consequences:

- A migration must be safe for a branch that does not have the code for it yet.
  Add columns with defaults; do not drop something a deployed branch still
  reads.
- Migration timestamps must keep increasing across branches. Check
  `backend/src/migrations/` on `main` before choosing one, not just the branch
  you are on.

The `staff_*`, `admin_refresh_tokens` and `admin_audit_logs` tables are still
in the database on purpose; no code reads them. Dropping them is a separate,
later migration.

### Pushing workflows

`.github/workflows/` needs a token with the `workflow` scope. Without it the
push is rejected with *"refusing to allow a Personal Access Token to create or
update workflow"* — the fix is on the token, not the branch.

## Conventions

- **No Docker.** PostgreSQL runs as a local install on the machine
  (EDB installer, `/Library/PostgreSQL/`). Never add Docker files or suggest
  Docker-based workflows.
- All backend routes are prefixed with `/api` (set via `setGlobalPrefix`).
- Backend reads config from `backend/.env` via `@nestjs/config` (global).
  Database connection settings are `DB_HOST`, `DB_PORT`, `DB_USERNAME`,
  `DB_PASSWORD`, `DB_NAME`.
- TypeORM uses `autoLoadEntities` — register entities via
 `TypeOrmModule.forFeature` in feature modules.
- **`synchronize` is off everywhere.** Schema changes go through migrations in
 `backend/src/migrations/`, reviewed as code like any other change. After
 editing an entity, run `npm run migration:generate -- src/migrations/SomeName`,
 read the generated SQL, then `npm run migration:run`. Pending migrations also
 run automatically on boot unless `DB_MIGRATIONS_RUN=false`.
- The database is a **hosted Supabase Postgres**, shared by local development
 and the deployed site — there is real content in it (the gallery archive).
 Treat every schema change as a production change, and back up with
 `pg_dump --schema=public` (use `/Library/PostgreSQL/17/bin/pg_dump`; the
 Homebrew one is v14 and refuses the v17 server) before structural work.
- Global `ValidationPipe` with `whitelist` and `transform` is enabled —
  use `class-validator` decorators on DTOs.
- Frontend calls the API via `NEXT_PUBLIC_API_URL` from `frontend/.env.local`
  (default `http://localhost:4000/api`). Don't hardcode backend URLs.
- CORS on the backend allows only the known origins — `FRONTEND_URL`,
  `GAME_FRONTEND_URL` and the hardcoded stiff.ge / stiff.co hosts
  (`corsOrigins()` in `backend/src/configure-app.ts`, pinned by its spec).
- **One session type.** Shop tokens carry no audience, and `JwtAuthGuard`
  rejects any token that does (tokens left over from the removed staff and
  admin panels carried `stiff-staff` / `stiff-admin`). An admin is a shop
  account with `role=admin`; `RolesGuard` reads the role from the database
  user, never from the token. Pinned by
  `backend/src/common/guards/jwt-auth.guard.spec.ts`.
- Admin writes are **not audited** since the panel and its
  `admin_audit_logs` interceptor were removed. Bring an audit trail back with
  the next admin UI.

## Skills

`.claude/skills/` holds **439 skills**, curated for this repo. Sources: the
original 50, [alirezarezvani/claude-skills](https://github.com/alirezarezvani/claude-skills),
plus stack-specific skills from Anthropic, Vercel, Supabase, obra/superpowers,
mattpocock, AccessLint and others. Skills for stacks we do not use have been
removed — see "Deliberately absent" below.

### Check the skills before you plan — every session, every non-trivial prompt

**Before writing a plan or touching code, run this. It is the roster (~1.6k
tokens) and it is cheap:**

```bash
ls .claude/skills | grep -vE '\.md$' | tr '\n' ' ' | fold -s -w 100
```

Then pull what the task needs into the session:

1. **Scan** the names against the task at hand.
2. **Confirm the fit.** `.claude/skills/INDEX.md` has one line per skill,
   grouped into 12 buckets (stack, testing, security, SEO, marketing, media,
   product, business, meta). Search it rather than reading it whole:
   ```bash
   grep -i "<keyword>" .claude/skills/INDEX.md
   ```
3. **Load it.** `Skill: <name>` runs the full workflow; reading
   `.claude/skills/<name>/SKILL.md` directly is enough when you only want its
   guidance. Load several when several apply — they compose.
4. **Say which skills you loaded and why** before starting the work.

Rules of thumb: prefer a skill over improvising when one covers the task; when
several overlap, load the most specific; stack-specific beats generic
(`nestjs-best-practices` over `senior-backend` for NestJS work). If nothing
fits, proceed normally — do not force one.

Skills ship their own `scripts/` and `references/`; run a skill's scripts from
that skill's own directory so relative paths resolve. The Python tools are
stdlib-only.

### Start here, by task

- **Backend (NestJS 11 / TypeORM / Postgres)** — `nestjs-best-practices`,
  `supabase`, `api-design-principles`, `api-design-reviewer`,
  `database-schema-designer`, `migration-architect`, `sql-database-assistant`
- **Frontend (Next 16 App Router / React 19 / Tailwind v4)** —
  `nextjs-app-router-patterns`, `react-best-practices`, `react-state-management`,
  `composition-patterns`, `tailwind-css-patterns`, `react-view-transitions`,
  `frontend-design`, `ui-ux-pro-max`
- **TypeScript** — `typescript-advanced-types`, `typescript-patterns`
- **Testing / debugging** — `test-driven-development`, `tdd-guide`,
  `webapp-testing`, `browser-qa`, `systematic-debugging`, `diagnosing-bugs`,
  `senior-qa`, `coverage`
- **Security** (we take payments and hold customer data) —
  `security-review-sentry`, `security-and-hardening`, `appsec`,
  `auth-implementation-patterns`, `js-security-audit`, `secrets-management`
- **Accessibility** — `accessibility-scan`, `accessibility-audit`,
  `accessibility-fix`, `a11y-audit`
- **Git / CI / review** — `ci-cd-patterns`, `devops-cicd`, `pr-review-expert`,
  `requesting-code-review`, `receiving-code-review`, `resolving-merge-conflicts`,
  `verification-before-completion`, `using-git-worktrees`
- **Planning** — `brainstorming`, `writing-plans`, `executing-plans`,
  `domain-modeling`, `to-spec`, `to-tickets`
- **Storefront growth / SEO** — `seo-audit`, `seo-technical`, `seo-content`,
  `schema-markup`, `site-architecture`, `page-cro`, `aeo`
- **Marketing / content** — `marketing-skills`, `content-engine`,
  `article-writing`, `copywriting`, `social-content`, `email-sequence`
- **Image / video / visual** — `canvas-design`, `algorithmic-art`,
  `banner-design`, `theme-factory`, `slack-gif-creator`, `demo-video`,
  `video-content-strategist`, `youtube-full`, `data-visualization`
- **AI video / Higgsfield** — `seedance-fashion-lookbook`, `seedance-ecommerce-ad`,
  `seedance-product-360`, `seedance-social-hook`, `seedance-brand-story` for
  prompts; `higgsfield-image-auto`, `seedance-auto-generate`, `ugc-video-auto`
  to submit them (Playwright MCP). Generation spends Higgsfield credits —
  confirm before clicking Generate. The connected Higgsfield MCP can generate
  directly instead of driving the browser.
- **Claude Code itself** — `claude-md-improver`, `skill-development`,
  `hook-development`, `claude-automation-recommender`, `write-a-skill`

### Deliberately absent

Do not re-add these; they were removed as irrelevant to this stack. If a task
seems to need one, the premise is probably wrong.

C#/.NET, Java/Kotlin, Go, Rust · Docker, Kubernetes, Helm, Terraform ·
AWS/Azure/GCP/Snowflake architecture · Stripe/PayPal (we use our own
bank-transfer, card and COD providers) · Jira/Confluence/Atlassian ·
Firebase/Convex/Clerk/Shopify/PlanetScale · mobile/native apps (App Store,
Apple HIG) · ML/CV/data-engineering · medical-device and clinical regulatory
(FDA, ISO 13485, MDR 745) · SOC 2 / ISO 27001 / ISO 42001 / EU AI Act.

### Renamed on install

Clashed with a built-in, an existing skill, or each other; frontmatter updated
to match the directory.

| Installed as | Was | Source |
|---|---|---|
| `hub-init`, `hub-run`, `hub-status` | `init`, `run`, `status` | agenthub |
| `ar-run`, `ar-status` | `run`, `status` | autoresearch-agent |
| `playwright-init` | `init` | playwright-pro |
| `handoff-engineering` | `handoff` | engineering (productivity's kept `handoff`) |
| `cold-email-cs`, `copywriting-cs`, `programmatic-seo-cs` | same names | clashed with skills already here, which were kept |
| `security-review-sentry` | `security-review` | getsentry/skills (clashed with a built-in) |
| `design-system-uiux` | `design-system` | ui-ux-pro-max |
