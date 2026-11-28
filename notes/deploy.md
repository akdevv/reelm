# Deploying reelm

One Cloudflare Worker serves both halves. Static files come off the edge, everything else
falls through to Hono, and D1 sits behind it. The address is
`https://reelm.akdevv.workers.dev`.

Do the steps in order. Steps 1 to 3 are one-time setup in a browser; the rest is the
command sequence you will repeat on every deploy.

> **Shortcut:** the Deploy to Cloudflare button in the README does steps 4 to 7 for a new
> copy, and only needs a TMDB key. This runbook is for the existing deployment, and for
> anyone doing it by hand.

## Before you start

You need a Cloudflare account, a TMDB API key, and the ability to make a GitHub OAuth
app. Your local `.dev.vars` (repo root) already holds the three values you will need, though
two of them get replaced in step 2.

## 1. Claim the subdomain

Cloudflare dashboard, Workers & Pages, then Account details on the right. Set the
workers.dev subdomain to `akdevv`.

That middle segment is what makes the address `reelm.akdevv.workers.dev` rather than a
random string. Do it before the first deploy. Changing it later breaks every link you
have handed out.

## 2. Make a second GitHub OAuth app

A GitHub OAuth app holds exactly one callback URL, and `src/routes/auth.ts` never sends a
`redirect_uri`, so GitHub uses the registered one exactly as written. Pointing your
existing app at production would break local login.

So make a second one. GitHub, Settings, Developer settings, OAuth Apps, New OAuth App:

- Homepage URL: `https://reelm.akdevv.workers.dev`
- Authorization callback URL: `https://reelm.akdevv.workers.dev/api/auth/callback`

Keep the client id and secret to hand. Your `.dev.vars` keeps the localhost pair, so
`pnpm dev` carries on working.

## 2b. Make a Google OAuth client (optional)

Skip this and the Google button says it is switched off; GitHub and email keep working.

Google Cloud console, APIs & Services:

1. OAuth consent screen: External, app name `reelm`, your email as support contact.
   Scopes are the three defaults (`openid`, `email`, `profile`), so no review is needed.
   Publish it, or only test users you list can sign in.
2. Credentials, Create credentials, OAuth client ID, type Web application. Unlike GitHub,
   one Google client holds several callbacks, so add both:
   - `https://reelm.akdevv.workers.dev/api/auth/google/callback`
   - `http://localhost:5173/api/auth/google/callback`

Put the client id and secret in `.dev.vars` as `GOOGLE_CLIENT_ID` and
`GOOGLE_CLIENT_SECRET`, along with `PUBLIC_ORIGIN = "http://localhost:5173"`. That last
one is dev only: the browser is on Vite's port while the Worker hears wrangler's, and
Google must be sent the address the cookies live on. Production leaves it unset.

## 3. Log wrangler in

```bash
pnpm --filter @reelm/api exec wrangler login
```

A browser opens and asks you to authorise. Confirm it landed on the right account:

```bash
pnpm --filter @reelm/api exec wrangler whoami
```

## 4. Check the database exists

```bash
pnpm --filter @reelm/api exec wrangler d1 list
```

You want a database named `reelm` whose id matches `database_id` in
`wrangler.jsonc` (repo root since the Deploy button). Checked on 2026-09-07: it is there, created 2026-08-01, id
`c0151acd-3ac8-4024-bb1a-8f58a4070177`, and `num_tables` is 0 because the migrations have
never been applied remotely. So nothing to do here.

If it ever is missing, create it and paste the new id into `database_id`:

```bash
pnpm --filter @reelm/api exec wrangler d1 create reelm
```

## 5. Run the migrations

```bash
pnpm db:migrate
```

This is `wrangler d1 migrations apply DB --remote`. Eight migrations, and it prints each
one. Without `--remote` it writes to the local copy and production stays empty, which is
why there is a separate `db:migrate:local`.

The database is separate from the Worker, so this works before anything is deployed.

## 6. First deploy

```bash
pnpm run deploy
```

Say `run`. Plain `pnpm deploy` is a built-in pnpm command that does something else
entirely and will confuse you.

It builds the web app, then hands `wrangler deploy --minify` the Worker plus everything in
`apps/web/dist`. The first run uploads every asset, so it takes longer than later ones.

This is the step that creates the Worker. Until it finishes, `reelm` does not exist in
your account, which is why the dashboard shows no projects and why the next step could not
run before this one.

The site will load but nothing that needs a secret works yet. That is expected. Signing in
and adding a title both fail until step 7.

## 7. Upload the secrets

Secrets are stored on the Worker, so they can only be set once it exists. Three prompts,
one value each. Nothing is echoed back.

```bash
pnpm --filter @reelm/api exec wrangler secret put TMDB_API_KEY
pnpm --filter @reelm/api exec wrangler secret put GITHUB_CLIENT_ID
pnpm --filter @reelm/api exec wrangler secret put GITHUB_CLIENT_SECRET
# Only if you made a Google client in step 2b.
pnpm --filter @reelm/api exec wrangler secret put GOOGLE_CLIENT_ID
pnpm --filter @reelm/api exec wrangler secret put GOOGLE_CLIENT_SECRET
```

TMDB is the same key as local. The two GitHub values are the ones from step 2, not the
ones in `.dev.vars`.

Check they all landed:

```bash
pnpm --filter @reelm/api exec wrangler secret list
```

Setting a secret takes effect on the live Worker straight away. No redeploy needed.

## 8. Check it worked

```bash
curl https://reelm.akdevv.workers.dev/health
```

Expect `{"status":"ok"}`. That one request reaches the Worker and touches D1, so it proves
both.

Then in a browser:

1. Open `https://reelm.akdevv.workers.dev`. The site loads.
2. Sign in with GitHub. You land back on the home page signed in.
3. Add a title. It comes back with a poster, which means TMDB is reachable.
4. Reload on a page like `/lists`. It renders rather than 404s.

## 9. Connect an MCP client

The archive is now an MCP server at `https://reelm.akdevv.workers.dev/mcp`, behind the
same GitHub sign-in as the site.

In Claude: Settings, Connectors, Add custom connector, paste that address, Connect. You
approve it once on a consent screen and it can read your archive, file titles and log
episodes. The same address works in ChatGPT, Cursor and anything else that speaks MCP.

Connected apps are listed under Settings in reelm, each with a Disconnect button.

## Deploying again

Everything after the first time is one command:

```bash
pnpm run deploy
```

Secrets persist across deploys, and `pnpm run deploy` applies any new migrations before
it deploys, so there is no separate step.

Or from GitHub: Actions, Deploy, Run workflow. It runs the checks, the migrations and
the deploy, and needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as repository
secrets. CI (`.github/workflows/ci.yml`) runs on every push and pull request on its own.

## Optional: email

Password reset and email confirmation go through [Resend](https://resend.com). Without
it both are hidden and everything else works.

1. Add and verify a sending domain in Resend (DNS records it shows you).
2. Create an API key with sending access.
3. Upload both:

```bash
pnpm --filter @reelm/api exec wrangler secret put RESEND_API_KEY
pnpm --filter @reelm/api exec wrangler secret put MAIL_FROM   # Reelm <hello@your-domain>
```

In dev, leave them out of `.dev.vars` and the links are printed to the wrangler console.

## What runs by itself

- **Cron, every three hours.** Refreshes air dates for shows people are watching
  (`src/lib/refresh.ts`). Cloudflare dashboard, Workers, reelm, Settings, Triggers shows it.
- **Rate limits.** Declared under `ratelimits` in `wrangler.jsonc`, no setup needed.

## Finding errors

Every error, from the Worker, the cron or a browser, is one log line with
`"event":"error"`. Cloudflare dashboard, Workers, reelm, Logs, then filter on
`event = error`. Group by `message` to see what is happening most; `source` says whether
it came from `api`, `browser` or `cron`. An alert on that query's count is the cheapest
error tracker there is.

## When something breaks

**Login bounces to `/login?error=state`.** The callback URL on the OAuth app does not
match, or the `gh_state` cookie was dropped. Check the app from step 2 has the exact
callback URL including `/api/auth/callback`.

**Google says `redirect_uri_mismatch`.** The callback on the Google client is not the
address the browser is on. In dev, check `PUBLIC_ORIGIN` is set; in production, check it
is not.

**Password sign-in fails with error 1102 on the free plan.** Hashing a password costs
PBKDF2 100,000 rounds, which can run past the free plan's 10 ms CPU budget. The paid
plan's limit is far above it. Lowering `ITERATIONS` in `src/lib/password.ts` also works,
and existing hashes keep verifying because each one records its own count.

**Login bounces to `/login?error=github`.** GitHub refused the token exchange. Usually the
client id and secret in the secrets do not belong to the same OAuth app.

**`Worker "reelm" not found` from a secret command.** The Worker is not deployed yet. Run
step 6 first. Secrets live on the Worker and there is nowhere to put them until it exists.

**A page 404s on hard refresh but works when you click to it.** The `assets` block lost
`not_found_handling`. React Router's client routes have no file behind them.

**An `/api` call returns HTML.** A built file is shadowing the route. Check
`run_worker_first` still lists `/api/*` in `wrangler.jsonc`.

**`no such table: item`.** Step 5 did not run, or ran without `--remote`.

**`pnpm run deploy` cannot find `../web/dist`.** The web build failed. Run
`pnpm build` alone and read the TypeScript errors.

## Still open after this

- **Custom domain.** `reelm.akdevv.workers.dev` is free and permanent. A real domain costs
  about $10 a year through Cloudflare Registrar and needs no code change.
- **The MCP session.** A pasted cookie expires and cannot be revoked on its own. Personal
  access tokens on the API are the fix.
- **The MCP transport.** Once this is live, the same tools over Streamable HTTP at `/mcp`
  on this Worker would drop both the local process and the cookie paste.
