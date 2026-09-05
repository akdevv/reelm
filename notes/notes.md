# notes

Planning scratchpad for v2. Not user-facing — the README stays the guide for running v1.

v1 lives in `prototype/` now. v2 gets built at the repo root.

## Name: Reelm

Reel + realm. Five letters, one syllable, coined enough to own in search, and the pun
doesn't need explaining.

**Known friction:** one letter off "realm", so autocorrect and "did you mean: realm" will
nip occasionally. Survivable — Flickr, Tumblr and Letterboxd all shipped with the same thing.

To claim:

|         |                                                                                                                                         |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub  | `github.com/akdevv/reelm` — rename `movies-archive`, don't start fresh (GitHub redirects the old URL and v1's history is worth keeping) |
| npm     | `@akdevv/reelm` scope — sidesteps whether bare `reelm` is taken                                                                         |
| X       | `@reelm`; fallbacks `@reelmapp`, `@reelmhq` if squatted                                                                                 |
| Domains | **now required, not later** — see Auth below. `reelm.app` or `reelm.watch`                                                              |

Logo hook: the double-e. Two reels, two sprocket holes, two circles out of the letterforms.
Amber accent and Instrument Serif carry over from v1 unchanged.

## Stack (v2)

|           |                                                       |
| --------- | ----------------------------------------------------- |
| Frontend  | Vite + React + TypeScript (SPA, no meta-framework)    |
| Backend   | Hono on **Cloudflare Workers**                        |
| DB        | **Cloudflare D1** (managed SQLite)                    |
| Queries   | Drizzle ORM — migrations + types inferred from schema |
| Hosting   | One Worker serves both the API and the built SPA      |
| Auth      | GitHub OAuth in the Worker, sessions in D1            |
| Workspace | pnpm workspaces                                       |

Ruled out, with reasons:

- **Astro** — islands pay off when most of the page is static. Almost none of this app is;
  the whole thing would be one island. (Would fit a separate landing/docs site.)
- **Next.js** — RSC, streaming and caching solve problems this data size doesn't have, and
  self-hosting it is heavier than advertised.
- **TanStack Start** — good, too new to learn on. Revisit later.
- **Go** — genuinely tempting for the single static binary, but HTMX fights an app this
  interactive (arrow-key search nav, digit scoring, instant client-side filtering).

The deciding fact: the whole dataset fits in one HTTP response. No SSR, no streaming, no
route loaders. Load once, filter client-side — which is exactly why v1 feels instant.

### Why Cloudflare over Vercel

Vercel has no persistent disk. A SQLite file on a Vercel Function is ephemeral and
per-invocation — writes vanish, and concurrent instances split-brain. So Vercel forces the
DB off-box anyway (Turso/Neon), and Vercel's Hobby tier can't password-protect a production
deployment for free, so auth becomes hand-rolled too. Two extra moving parts for the same
result.

Cloudflare gives all three pieces on one free tier: D1 is SQLite, Workers runs Hono natively
(Hono was born on Workers), and Access is a real login wall that the app never has to know
about.

### What Workers costs us

This is the honest trade against the original "Node + `better-sqlite3` file" plan:

- **No `better-sqlite3`, no `node:sqlite`, no `fs`.** Workers is not Node. Every DB call goes
  through the D1 binding. Drizzle's `d1` driver covers this, so the schema is unchanged, but
  any code reaching for the filesystem has to go.
- **No `VACUUM INTO` file backups.** Replaced by `wrangler d1 export`. See Backups.
- **No `DATA_DIR`.** The data lives in D1, which is external by construction — the original
  decision ("data outside the repo") holds automatically now.
- **Free tier is not unlimited.** D1's free allowance (multi-GB storage, millions of row reads
  per day) is orders of magnitude past 267 titles. Not a concern at this size, but it is a
  ceiling that exists, unlike a file on your own disk.
- **CPU time limits per request.** Irrelevant for this workload. Would matter if TMDB
  backfill ran inside a request — it should be a queue or a manual script instead.

### Serving the SPA

Cloudflare recommends **Workers Static Assets** over a separate Pages project for new builds.
One Worker, one deploy, one domain, one Access application, no CORS. The Worker handles
`/api/*` and hands everything else to the static asset server, with SPA fallback to
`index.html` so client-side routes deep-link correctly.

This is why there's no `apps/pages` or separate frontend deploy below — `apps/web` builds to
`dist/`, and the Worker config points at it.

## Layout

```
reelm/                          <- repo root
  pnpm-workspace.yaml
  package.json                  root scripts only, private
  .gitignore
  README.md                     setup-from-clone guide
  LICENSE                       MIT

  apps/
    web/                        @reelm/web — Vite + React + TS
      index.html
      vite.config.ts            dev proxy -> wrangler dev on :8787
      src/
        main.tsx
        App.tsx
        api.ts                  fetch wrappers, the only place URLs live
        components/
        lib/                    filtering, sorting, minutes() — pure fns, testable
      dist/                     build output, gitignored, uploaded by wrangler

    api/                        @reelm/api — Hono on Workers
      wrangler.jsonc            bindings, assets, migrations dir
      drizzle.config.ts
      src/
        index.ts                Hono app, routes, export default
        db.ts                   drizzle(c.env.DB) helper
        schema.ts               Drizzle table definitions
        tmdb.ts                 TMDB client (fetch-based, Workers-safe)
      drizzle/                  generated migration SQL — committed
      scripts/
        import-v1.ts            one-time: v1 JSON -> SQL

  packages/
    shared/                     @reelm/shared — Item/Meta types, used by both
      src/index.ts

  prototype/                    v1, frozen. Python + JSON. Reference only.
```

`shared` is the real payoff of TS on both sides — API and frontend can't disagree about the
data shape. No build step on it: raw `.ts` exports, consumed directly by both Vite and
Wrangler (both bundle TS).

## Schema

Keep v1's best decision: personal data and TMDB data stay separate, so the TMDB half is
always safe to drop and refetch.

```sql
-- yours. precious.
items              (id PK, type, title, year, status, liked, score, added_at)
item_tags          (item_id, tag)
unwatched_seasons  (item_id, season_number)

-- TMDB's. regenerable.
meta               (id PK, poster, overview, seasons, episodes, runtime)
meta_genres        (item_id, genre)
meta_seasons       (item_id, season_number, minutes)
```

`tags` and `genres` get normalized because they're filtered on. `meta_seasons` as rows turns
`watched_minutes()` into one SQL query instead of array arithmetic.

Deliberately **no foreign keys from `meta*` to `items`** — the TMDB half has to stay
droppable and re-fetchable on its own. FKs within the personal half (`item_tags`,
`unwatched_seasons` → `items`) do cascade.

D1 runs WAL and manages its own concurrency, so the old `PRAGMA journal_mode=WAL` line is
handled for us.

### Why SQLite over the JSON files

Not "JSON is for demos" — the real reason is concurrency. v1 is only safe because the Python
server is single-threaded. Hono is async and Workers can run many isolates at once, so two
overlapping writes would clobber each other in a whole-file rewrite.

**What it costs:** `git checkout HEAD~1 -- data/items.json` stops working as the undo. See
Backups for the replacement.

---

## Setup

### 0. Prerequisites

```bash
node -v          # >= 20
pnpm -v          # >= 9
pnpm add -g wrangler
wrangler login   # opens browser, authorizes the CLI against your CF account
```

A Cloudflare account (free) and — for Access — a domain on Cloudflare. See Auth.

### 1. Workspace root

```bash
cd /Users/ashish/Developer/me/experiments/movies-archive

cat > pnpm-workspace.yaml <<'EOF'
packages:
  - apps/*
  - packages/*
EOF

cat > package.json <<'EOF'
{
  "name": "reelm",
  "private": true,
  "scripts": {
    "dev": "pnpm -r --parallel dev",
    "build": "pnpm --filter @reelm/web build",
    "deploy": "pnpm build && pnpm --filter @reelm/api deploy",
    "db:generate": "pnpm --filter @reelm/api db:generate",
    "db:migrate": "pnpm --filter @reelm/api db:migrate",
    "db:migrate:local": "pnpm --filter @reelm/api db:migrate:local"
  }
}
EOF

cat > .gitignore <<'EOF'
node_modules/
dist/
.wrangler/
.dev.vars
*.local
EOF
```

No `onlyBuiltDependencies` needed — that was only for `better-sqlite3`'s native build. D1 has
no native step.

### 2. Shared types

```bash
mkdir -p packages/shared/src

cat > packages/shared/package.json <<'EOF'
{
  "name": "@reelm/shared",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "exports": { ".": "./src/index.ts" }
}
EOF

cat > packages/shared/src/index.ts <<'EOF'
export type ItemType = "film" | "show";
export type Status = "watched" | "watchlist" | "dropped";

export type Item = {
  id: number;
  type: ItemType;
  title: string;
  year: number | null;
  status: Status;
  liked: boolean | null;
  score: number | null;
  added_at: string;
  tags: string[];
  unwatched_seasons: number[];
};

export type Meta = {
  id: number;
  poster: string | null;
  overview: string | null;
  seasons: number | null;
  episodes: number | null;
  runtime: number | null;
  genres: string[];
  season_minutes: Record<number, number>;
};
EOF
```

### 3. Frontend

```bash
pnpm create vite apps/web --template react-ts

cd apps/web
npm pkg set name=@reelm/web
npm pkg set dependencies.@reelm/shared=workspace:*
npm pkg set scripts.dev="vite --port 5173"
cd ../..
```

Add the dev proxy to `apps/web/vite.config.ts`, inside `defineConfig({...})`:

```ts
server: {
  proxy: { "/api": "http://localhost:8787" },
},
```

In dev, Vite serves the SPA on `:5173` and forwards `/api/*` to `wrangler dev` on `:8787`.
In production the Worker serves both, so `apps/web/src/api.ts` always uses relative
`/api/...` paths — no environment switching, no base-URL config.

### 4. Backend (Worker)

```bash
mkdir -p apps/api/src apps/api/scripts

cat > apps/api/package.json <<'EOF'
{
  "name": "@reelm/api",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "wrangler dev --port 8787",
    "deploy": "wrangler deploy",
    "db:generate": "drizzle-kit generate",
    "db:migrate:local": "wrangler d1 migrations apply reelm --local",
    "db:migrate": "wrangler d1 migrations apply reelm --remote",
    "typegen": "wrangler types"
  }
}
EOF
```

Install:

```bash
pnpm --filter @reelm/api add hono drizzle-orm @reelm/shared
pnpm --filter @reelm/api add -D wrangler drizzle-kit @cloudflare/workers-types
pnpm install
```

`apps/api/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "es2022",
    "module": "esnext",
    "moduleResolution": "bundler",
    "strict": true,
    "jsx": "react-jsx",
    "noEmit": true,
    "types": ["@cloudflare/workers-types"]
  },
  "include": ["src", "scripts", "drizzle.config.ts"]
}
```

`types: ["@cloudflare/workers-types"]` and **not** `@types/node` — that's the guardrail that
makes `fs`/`path`/`process` fail to typecheck instead of failing at runtime in production.

### 5. Create the D1 database

```bash
wrangler d1 create reelm
```

Prints a `database_id`. Paste it into the config below. This is not a secret — it's fine to
commit.

`apps/api/wrangler.jsonc`:

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "reelm",
  "main": "src/index.ts",
  "compatibility_date": "2026-08-01",
  "compatibility_flags": ["nodejs_compat"],

  // Serve the built SPA. Everything the Worker doesn't answer falls through to here,
  // and unknown paths return index.html so client-side routes deep-link.
  "assets": {
    "directory": "../web/dist",
    "not_found_handling": "single-page-application",
  },

  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "reelm",
      "database_id": "PASTE_FROM_wrangler_d1_create",
      "migrations_dir": "drizzle",
    },
  ],

  "observability": { "enabled": true },
}
```

### 6. Schema + migrations

`apps/api/src/schema.ts`:

```ts
import { sqliteTable, text, integer, primaryKey } from "drizzle-orm/sqlite-core";

export const items = sqliteTable("items", {
  id: integer("id").primaryKey(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  year: integer("year"),
  status: text("status").notNull().default("watched"),
  liked: integer("liked", { mode: "boolean" }),
  score: integer("score"),
  addedAt: text("added_at").notNull(),
});

export const itemTags = sqliteTable(
  "item_tags",
  {
    itemId: integer("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    tag: text("tag").notNull(),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.tag] })],
);

export const unwatchedSeasons = sqliteTable(
  "unwatched_seasons",
  {
    itemId: integer("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    seasonNumber: integer("season_number").notNull(),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.seasonNumber] })],
);

// TMDB's half — no FK to items on purpose, must stay droppable.
export const meta = sqliteTable("meta", {
  id: integer("id").primaryKey(),
  poster: text("poster"),
  overview: text("overview"),
  seasons: integer("seasons"),
  episodes: integer("episodes"),
  runtime: integer("runtime"),
});

export const metaGenres = sqliteTable(
  "meta_genres",
  {
    itemId: integer("item_id").notNull(),
    genre: text("genre").notNull(),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.genre] })],
);

export const metaSeasons = sqliteTable(
  "meta_seasons",
  {
    itemId: integer("item_id").notNull(),
    seasonNumber: integer("season_number").notNull(),
    minutes: integer("minutes").notNull(),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.seasonNumber] })],
);
```

`apps/api/drizzle.config.ts`:

```ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
});
```

Generate-only — no `dbCredentials`, no API token. `drizzle-kit` writes numbered `.sql` files
into `drizzle/`, and `wrangler d1 migrations apply` runs them. That skips the `d1-http` driver
setup entirely and keeps migrations as reviewable, committed SQL.

```bash
pnpm db:generate        # schema.ts -> drizzle/0000_*.sql   (commit this)
pnpm db:migrate:local   # apply to the local dev DB
pnpm db:migrate         # apply to the real D1 (do before first deploy)
```

Local D1 lives in `apps/api/.wrangler/` and is gitignored. Delete that directory to reset dev
data.

### 7. DB helper + routes

`apps/api/src/db.ts`:

```ts
import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

export const db = (d1: D1Database) => drizzle(d1, { schema });
```

`apps/api/src/index.ts`:

```ts
import { Hono } from "hono";
import { db } from "./db";
import { items, meta } from "./schema";

type Env = { Bindings: { DB: D1Database; TMDB_API_KEY: string } };

const app = new Hono<Env>();

app.get("/api/items", async (c) => c.json(await db(c.env.DB).select().from(items).all()));
app.get("/api/meta", async (c) => c.json(await db(c.env.DB).select().from(meta).all()));

export default app;
```

Flat `/api/items` + `/api/meta` returning whole tables, matching "the whole dataset fits in
one HTTP response". Joining in tags/genres/seasons happens when the frontend actually needs
them shaped — not before.

Note there is **no `export default { fetch }` wrapper and no asset handling in code**. The
`assets` binding runs ahead of the Worker for anything that matches a built file, and
`not_found_handling` covers the rest.

### 8. Secrets

TMDB key never goes in `wrangler.jsonc`.

```bash
# local dev — file is gitignored
echo 'TMDB_API_KEY = "..."' > apps/api/.dev.vars

# production
wrangler secret put TMDB_API_KEY
```

### 9. Run it

```bash
pnpm dev
```

Two servers: Vite on `http://localhost:5173` (open this one), `wrangler dev` on `:8787`
serving `/api/*` against the local D1.

Check:

```bash
curl -s localhost:8787/api/items    # -> []
```

---

## Migration from v1

One-time. `prototype/data/items.json` + `meta.json` → SQL → D1.

The 267 titles and the backfilled per-season runtimes carry across untouched — ~420 TMDB
calls not worth redoing.

```bash
node apps/api/scripts/import-v1.ts > /tmp/seed.sql

wrangler d1 execute reelm --local  --file=/tmp/seed.sql   # try it locally first
wrangler d1 execute reelm --remote --file=/tmp/seed.sql   # then for real
```

The script reads the JSON, emits `INSERT` statements, and must:

- Preserve `added_at` verbatim. **Never regenerate it.** v1's whole "recently added" ordering
  is those stamps, one per save, in watch order — the same rule that's in v1's CLAUDE.md.
  A fresh `Date.now()` on import destroys the real order permanently.
- Fan `tags` out into `item_tags`, `genres` into `meta_genres`, `season_minutes` into
  `meta_seasons` rows.
- Be re-runnable: `INSERT OR REPLACE`, so a bad import can be fixed and re-run.

Verify before trusting it:

```bash
wrangler d1 execute reelm --remote --command "SELECT count(*) FROM items"
wrangler d1 execute reelm --remote --command \
  "SELECT title, added_at FROM items ORDER BY added_at DESC LIMIT 5"
```

Count should be 267 and the last five should be the last five you actually added.

---

## Deploy

```bash
pnpm deploy
```

That's `pnpm build` (Vite → `apps/web/dist`) then `wrangler deploy`, which uploads the Worker
and the static assets together. First deploy gives `reelm.<subdomain>.workers.dev`.

**Migrations do not run on deploy.** Run `pnpm db:migrate` yourself, before the deploy that
needs it. Schema change checklist:

1. edit `src/schema.ts`
2. `pnpm db:generate` → review the generated SQL, commit it
3. `pnpm db:migrate:local`, test
4. `pnpm db:migrate` (production)
5. `pnpm deploy`

### CI (later, optional)

GitHub Actions on push to `main`: `pnpm install`, `pnpm build`, `wrangler deploy` with a
`CLOUDFLARE_API_TOKEN` repo secret. Not worth setting up until deploying by hand gets
annoying — it's one command.

---

## Auth — GitHub OAuth

**Superseded the Cloudflare Access plan.** Access is a login wall, not an account system:
signup is an invite added by hand in the dashboard, capped at 50 users, and it needs a
domain before it protects anything. That is a dead end for friends, who have to be able to
sign themselves up — so auth moved into the app.

The Worker owns it, in `src/routes/auth.ts` and `src/lib/session.ts`:

```
GET  /api/auth/github    random state -> HttpOnly state cookie -> 302 to github authorize
GET  /api/auth/callback  state cookie === state param (CSRF) -> exchange code -> GET /user
                         -> upsert user by github_id -> session -> sid cookie -> 302 /
GET  /api/auth/me        current user, or null
POST /api/auth/logout    delete the session row, clear the cookie
```

Decisions worth keeping:

- **The cookie holds a random 32-byte token; the table holds its SHA-256.** A dump of
  `session` is otherwise a set of live, replayable cookies.
- **`HttpOnly; SameSite=Lax; Path=/`, 30 days,** and `Secure` only over https so Safari
  does not drop it on localhost.
- **Rolling expiry** inside the last 7 days, so a session in daily use never runs out —
  and expired rows for that user are swept on their next sign-in, since nothing else runs.
- **`read:user` only.** GitHub hides email by default and nothing here needs it, so
  `user.email` is nullable and there is no second call to `/user/emails`.
- **Handle is seeded from the GitHub login**, lowercased and suffixed on collision. It is
  ours once issued: it is in URLs, and later in friend requests.
- Everything under `/api/*` except `/api/auth/*` requires a session, unknown routes
  included — a stranger should not be able to probe which endpoints exist. The TMDB proxy
  is behind it too; it spends our API key.

Setup: an OAuth App at github.com/settings/applications/new with callback
`http://localhost:5173/api/auth/callback`, then `GITHUB_CLIENT_ID` and
`GITHUB_CLIENT_SECRET` in `apps/api/.dev.vars`. Production wants a **second** OAuth App
for its own callback, with the secrets set through `wrangler secret put` — a dev secret
sitting on a laptop should not be able to mint production sessions.

## Friends — mutual, request and accept

The seams the auth branch left behind, used: `ownerId` in `src/lib/owner.ts` and the handle
guard in `src/routes/users.ts`. Nothing else about a read route changed.

### One row per pair, not two directed rows

```sql
friendship (user_a, user_b, status, requested_by, created_at, responded_at,
            PRIMARY KEY (user_a, user_b),
            CHECK (user_a < user_b))
```

The pair is stored **ordered** — `user_a` is always the lower id — so (3,7) and (7,3) are the
same row and the primary key rejects a duplicate, or a crossing request, without a line of
application code. A friendship is one fact; two directed rows can disagree, and D1 gives you
`batch()` rather than a transaction to stop them.

`requested_by` carries the whole direction: pending and you sent it is outgoing, pending and
they sent it is incoming. The five states the UI reads (`none`, `outgoing`, `incoming`,
`friends`, `declined`) are derived from one row in `stateOf()`, never stored.

### What a decline does

**Terminal for whoever sent it.** They see `declined` and a second request 409s. The person
who declined sees `none` and can send their own, which turns the same row around rather than
opening a second one. So a decline can only be undone by the person who made it — which is
the point, and it is why v1 needs no blocking table at all.

Not chosen: a cooldown (slower spam, not none), and full blocking (a status plus `blocked_by`,
a clause in every visibility check and in handle search, and a Blocked list to unblock from).

### What opens, and when

- **Public to anyone signed in:** name, handle, avatar, joined, and `totals` — titles, films,
  shows, episodes, minutes. Size is not taste. `profileTotals()` shares its minute maths with
  `/api/stats` so the two can never disagree about what an hour is, but carries none of the
  fold — no scores, no genres, no favourites.
- **Accepted friends:** the archive, whole. Items, scores, notes, tags, watch history, stats.
  A pending request grants nothing.
- **Nobody, ever:** `/api/export` is the viewer's own archive whatever `?user=` says. An
  export is a copy taken away, not a read.

A read names an archive with `?user=<handle>`. `archiveOwner` middleware resolves it once per
request, checks the friendship, and 404s a refusal — never 403, which would confirm the
archive is there. Writes never call `ownerId`, so `?user=` on a POST is not an error, it is
simply not read: the row lands on the account that sent it.

```
GET    /api/friends          { friends, incoming, outgoing }
POST   /api/friends/:handle  send; 409 by name if theirs is already waiting
PATCH  /api/friends/:handle  { status: accepted | declined } — recipient only
DELETE /api/friends/:handle  unfriend, or cancel one you sent
GET    /api/users?q=         find by handle, substring, never yourself
GET    /api/users/:handle    identity + totals + your state with them
```

### Testing it without a second GitHub account

`apps/api/scripts/seed-people.mjs` (`pnpm --filter @reelm/api seed:people`) writes three
people — @ada, @grace, @linus — with archives, and a session row for each whose token is
`dev-<handle>`. The users and sessions go straight into local D1; the titles are added
through the running API as those users, so TMDB ingest and every validation rule are the
app's own rather than a second copy of them in a script.

`--me <handle>` also wires them to a real account: @ada and @grace accepted, @linus still
asking — so the friends page has all three states on it the first time it opens.

Be one of them by setting `sid=dev-ada` as a cookie (DevTools > Application > Cookies), in a
second browser profile so your own session survives. Faster for a loop: stay signed in as
yourself and act as them from the terminal —
`curl -b sid=dev-ada -X PATCH -H 'content-type: application/json' -d '{"status":"accepted"}'
localhost:8787/api/friends/<your-handle>`.

The script refuses `--remote`. A session token in plain text is exactly the thing that must
never exist against the real database.

### Web

`/friends` is the three lists and the search field. A friend's archive is the archive page
reading a different owner — same grid, same filters, minus the writes — and a title inside it
is the same title page with everything that changes a row taken off it. Their numbers are
`/stats?user=<handle>`.

## Backups

Nothing about the personal data should exist only inside a managed service.

```bash
# full SQL dump — run on a schedule, keep in the repo or somewhere offline
wrangler d1 export reelm --remote --output backups/reelm-$(date +%Y%m%dT%H%M%S).sql
```

Also keep v1's habit: an endpoint or script that exports the personal half back to
`items.json`, committed to git. SQLite as the runtime store, **JSON as the diffable audit
trail** — that's what preserves "look at the diff and see exactly what changed", which the
move off flat files otherwise takes away.

Cloudflare has its own D1 time-travel restore (point-in-time within a retention window).
Useful, but it's the vendor's copy of your data — it is not a backup on its own.

---

## Decisions already made

- **Multi-user, as of the auth branch.** Every personal row hangs off `user`, and reads take
  their owner from one helper (`src/lib/owner.ts`) so "someone else's archive, if they are a
  friend" is a change in one function. `meta*` stays global — TMDB data belongs to nobody, so
  a second account costs no extra API calls.
- **Friends: mutual, one row per pair, decline is terminal.** See the section above. Reads open
  on acceptance through `archiveOwner`; writes never widen. Export stays the viewer's own.
- **Self-hostable, public repo.** Needs: LICENSE (MIT), setup-from-clone README (someone else
  runs `wrangler d1 create` and gets their own `database_id`), screenshot.
- **Data lives outside the repo.** Free now — it's in D1. The rule that still needs enforcing:
  no `items.json` with real watch history committed to a public repo, and no `database_id` or
  API tokens in code. `database_id` is fine; secrets go through `wrangler secret`.
- **No `HOST` warning needed anymore.** That bullet existed because a Node server bound to
  `0.0.0.0` silently exposes write access to the LAN. Access replaces it. Its descendant is
  the `workers_dev: false` step above — the same failure mode wearing a different hat.

## Still open

- Feature backlog from the planning chat: tonight-picker, watched dates, TMDB
  recommendations, in-progress shows, import from Letterboxd/Trakt. Not captured here yet.
- Where TMDB backfill runs. It's ~420 sequential API calls — too long for one request. Cron
  Trigger, Queue, or just a local script hitting `--remote`. Local script is almost certainly
  enough.
- Whether `shared` needs runtime code (validation, `minutes()`) or stays types-only. Types-only
  until something actually needs to be shared twice.
- Friends has no notifications and no activity feed — you find out somebody asked by opening
  the page. A count on the navbar link is the smallest thing that would fix it.
- Nothing tells you a friend added something. A "recently archived by friends" rail on the
  front page is the obvious next thing, and it is a read of rows that are already open.
