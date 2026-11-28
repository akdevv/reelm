# Reelm.

A private ledger for films and television: what you watched, what you made of it, and the
hours it came to. It runs on one Cloudflare Worker, and you can ask Claude or ChatGPT about
your own archive through its MCP server.

![Home: shows in progress, what's up next, and what you finished](docs/screenshots/home.webp)

## What it does

- **Archive.** Films and shows from TMDB, each with a status, a 1–10 score, a thumb, tags,
  a private note and, optionally, the day you watched it.
- **Watching.** Every show you're part-way through, sorted into _ready to watch_, _waiting
  on new episodes_ (with the next air date) and _paused_. One tap logs the next episode.
- **Stats.** Hours watched, genres by time and by score, score spread, biggest time sinks,
  and decades.
- **Lists and friends.** Hand-made lists you can share with friends or open for them to
  add to. Friends can read each other's archives, but never each other's notes.
- **MCP server.** Connect `https://<your-worker>/mcp` as a custom connector and ask
  _"what should I watch tonight from my watchlist?"_ about your own data. It uses OAuth,
  so there are no keys to paste.
- **Sign in** with Google, GitHub, or an email and password, with password reset by email.
- **Installable.** Add it to your home screen and it opens like an app, even offline.

<p>
  <img src="docs/screenshots/watching.webp" alt="Watching: ready, waiting and paused shows" width="62%" />
  <img src="docs/screenshots/phone-title.webp" alt="A title on a phone: your take, the day you watched it, tags and a note" width="30%" />
</p>

![Stats: time watched, genres, score spread, highest rated and decades](docs/screenshots/stats.webp)

## How it's built

| Part              | What                                                                          |
| ----------------- | ----------------------------------------------------------------------------- |
| `apps/web`        | React 19, React Router, Tailwind 4, Vite. Built into static files.            |
| `apps/api`        | Hono on Cloudflare Workers, D1 (SQLite) through Drizzle, KV for OAuth grants. |
| `packages/shared` | Types both sides agree on.                                                    |

The site and API are one Worker on one origin. Built files are served from the edge, and
everything under `/api`, `/mcp` and `/oauth` reaches the Worker. Film and show data comes
from [TMDB](https://www.themoviedb.org/) and is cached in D1. A cron keeps air dates current
for shows people are watching.

## Run it locally

You need Node 22, pnpm, a [TMDB API key](https://www.themoviedb.org/settings/api) and a
[GitHub OAuth app](https://github.com/settings/developers) with the callback
`http://localhost:5173/api/auth/callback`.

```bash
git clone https://github.com/akdevv/reelm && cd reelm
pnpm install
cp apps/api/.dev.vars.example apps/api/.dev.vars   # fill in TMDB and GitHub
pnpm --filter @reelm/api db:migrate:local
pnpm dev                                           # web on :5173, API on :8787
```

Open http://localhost:5173. Google sign-in and email are optional; leave their variables
empty and the app hides them. In dev, password-reset links are printed to the API console.

```bash
pnpm test          # API (Workers runtime) and web tests
pnpm lint && pnpm format:check
```

## Deploy your own

It fits in Cloudflare's free plan. [`notes/deploy.md`](notes/deploy.md) walks through it
from a fresh account: the D1 database, secrets, migrations, the first deploy, and the
optional Google and email setup. After that, either run `pnpm run deploy` or use the
**Deploy** workflow in GitHub Actions. CI runs on every push.

## Licence

MIT. Film and TV data and images come from TMDB; this product uses the TMDB API but is
not endorsed or certified by TMDB.
