# Reelm

Track the films and shows you watch: scores, notes, episode progress and the hours it all
adds up to. Ask Claude or ChatGPT about your own watch history through its MCP server.
Free, open source, and it runs on a single Cloudflare Worker.

**[Try it at reelm.akdevv.workers.dev](https://reelm.akdevv.workers.dev)** or deploy your
own copy:

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/akdevv/reelm)

![Home: shows in progress, what's up next, and what you finished](docs/screenshots/home.webp)

## What it does

- **Archive.** Films and shows from TMDB, each with a status, a 1–10 score, a thumb, tags,
  a private note and, optionally, the day you watched it.
- **Watching.** Every show you're part-way through, sorted into _ready to watch_, _waiting
  on new episodes_ (with the next air date) and _paused_. One tap logs the next episode.
- **Something new.** Ask for a mood or a film you loved and get titles you haven't seen,
  weighted by what you scored highest. Every title shows where it's streaming in your
  country (via JustWatch).
- **Stats.** Hours watched, genres by time and by score, score spread, biggest time sinks,
  and decades.
- **Lists and friends.** Hand-made lists you can share with friends or open for them to
  add to. Friends can read each other's archives, but never each other's notes.
- **MCP server.** Connect `https://<your-worker>/mcp` as a custom connector and ask
  _"what should I watch tonight from my watchlist?"_ about your own data. It uses OAuth,
  so there are no keys to paste.
- **Sign in** with Google, or an email and password, with optional password reset by email. Auth
  is [Better Auth](https://www.better-auth.com), running in the Worker against D1.
- **Your data, your call.** Export everything as JSON or CSV, import it back (or into your
  own copy), and delete your account from Settings.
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

## Deploy your own

**One click:** press **Deploy to Cloudflare** above. Cloudflare copies the repo to your
GitHub, creates the D1 database and KV namespace, and asks for two secrets: a free
[TMDB API key](https://www.themoviedb.org/settings/api) and `BETTER_AUTH_SECRET`, any long
random string. It builds, runs the migrations and deploys. Email and password sign-in
works straight away. Google and email reset are optional secrets you can add later in
the Worker's settings.

**By hand:** create your own database and KV namespace, and put their ids in
`wrangler.jsonc`. Deploy once, then add the two secrets:

```bash
pnpm --filter @reelm/api exec wrangler login
pnpm --filter @reelm/api exec wrangler d1 create reelm
pnpm --filter @reelm/api exec wrangler kv namespace create OAUTH_KV
pnpm run deploy
pnpm --filter @reelm/api exec wrangler secret put TMDB_API_KEY
pnpm --filter @reelm/api exec wrangler secret put BETTER_AUTH_SECRET
```

After the first time it's `pnpm run deploy`, or the **Deploy** workflow in GitHub Actions.
CI runs on every push.

It fits in Cloudflare's free plan for personal use.

## Run it locally

You need Node 22, pnpm and a [TMDB API key](https://www.themoviedb.org/settings/api).

```bash
git clone https://github.com/akdevv/reelm && cd reelm
pnpm install
cp .env.example .env            # add your TMDB key; the rest is optional
pnpm db:migrate:local
pnpm dev                          # web on :5173, API on :8787
```

Open http://localhost:5173 and create an account with an email and password. To add
Google sign-in, or email, uncomment their lines in `.env`. In dev,
password-reset links are printed to the API console.

```bash
pnpm test          # API (Workers runtime) and web tests
pnpm lint && pnpm format:check
```

## Licence

MIT. Film and TV data and images come from TMDB; this product uses the TMDB API but is
not endorsed or certified by TMDB.
