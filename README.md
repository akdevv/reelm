![Reelm. Everything you've watched. Now ask it something.](docs/screenshots/banner.webp)

# Reelm

A film and TV tracker that Claude and ChatGPT can read. Log what you watch, score it, keep
your place in every show, then ask "what's on my watchlist under two hours?" and get an
answer from your own archive.

**[Try it](https://reelm.akdevv.workers.dev)** or [host your own](#host-your-own). It's free either way.

![The archive on desktop, and shows in progress on a phone](docs/screenshots/archive.webp)

## What you get

- Films and shows in one place, with scores, tags and private notes.
- The next episode of every show you're halfway through. One tap logs it.
- Where each title is streaming.
- Stats, including how many days of your life went into TV. Sorry in advance.
- Lists, and friends who can see your scores but never your notes.
- JSON and CSV export, so you can leave whenever you like.

![Stats on desktop, and a film page on a phone](docs/screenshots/stats.webp)

## Ask your archive

Reelm has an MCP server built in. In Claude, ChatGPT or any other MCP client, add this as a
custom connector and sign in:

```
https://reelm.akdevv.workers.dev/mcp
```

There's no API key to copy. Then try:

- "Which shows did I drop?"
- "Log the next episode of Severance."
- "Pick something for tonight, based on what I gave a 9."

You can disconnect an app any time in Settings.

## Host your own

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/akdevv/reelm)

The button sets up the database and deploys everything to your Cloudflare account. The free
plan is enough for personal use. It asks for two things:

- `TMDB_API_KEY`, a free v3 key from [TMDB](https://www.themoviedb.org/settings/api)
- `BETTER_AUTH_SECRET`, any long random string (`openssl rand -base64 32`)

Google sign-in and password reset emails are optional. [`.env.example`](.env.example) lists
the keys they need.

<details>
<summary>Deploy from the terminal instead</summary>

Clone the repo, run `pnpm install`, then create a database and a KV namespace:

```bash
pnpm exec wrangler login
pnpm exec wrangler d1 create reelm
pnpm exec wrangler kv namespace create OAUTH_KV
```

Replace the two ids in `wrangler.jsonc` with yours, then deploy and add the secrets:

```bash
pnpm run deploy
pnpm exec wrangler secret put TMDB_API_KEY
pnpm exec wrangler secret put BETTER_AUTH_SECRET
```

</details>

## Run it locally

You need Node 22 and pnpm.

```bash
git clone https://github.com/akdevv/reelm && cd reelm
pnpm install
cp .env.example .env     # fill in the two required keys
pnpm db:migrate:local
pnpm dev                 # http://localhost:5173
```

`pnpm test` runs the API and web tests.

## Under the hood

One Cloudflare Worker serves the site, the API and the MCP server. The API is
[Hono](https://hono.dev) with Drizzle on D1, in `apps/api`. The site is React and Tailwind,
in `apps/web`. The API tests run in the real Workers runtime.

Found a bug or want something added? [Open an issue](https://github.com/akdevv/reelm/issues).

## Licence

[MIT](LICENSE). Titles and artwork come from [TMDB](https://www.themoviedb.org), and
streaming info from JustWatch. This product uses the TMDB API but is not endorsed or
certified by TMDB.
