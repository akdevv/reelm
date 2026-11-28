# Launching Reelm

Everything for getting Reelm in front of people: the posts, written and ready to paste,
and the order to post them in. Edit the voice where it isn't yours.

**The goal:** people sign up on the live site, star the repo, and some deploy their own
copy.

**The hook:** you can ask Claude about your own watch history. Lead with it everywhere.
Every app has an archive and stats; almost none have an MCP server your AI can actually
use. Second hook: open source, one click to deploy your own, free to run.

---

## 0. Before posting anything

A broken sign-up or a fake-looking screenshot on launch day costs more than waiting a
week. Do all of this first.

- [ ] Merge PRs #13 and #14 and this one, then deploy (Actions → Deploy, or
      `pnpm run deploy`). Check `/health` and sign up with a fresh email.
- [ ] Set `RESEND_API_KEY` and `MAIL_FROM` so password reset works. People forget
      passwords within a week.
- [ ] Set up Google sign-in. It's the one most people will use.
- [ ] Retake the README screenshots on the live site with real posters
      (`docs/screenshots/`). The current ones use placeholder art.
- [ ] Record the MCP demo video (script in §6) and make a 6–8 second GIF of the Watching
      page for the top of the README.
- [ ] Create a demo account with a nice archive (50+ titles, a few shows in progress,
      notes and tags), so you can screenshot it and let people look around.
- [ ] Press the Deploy to Cloudflare button yourself on a second account. The first
      stranger who tries it shouldn't be the one who finds it broken.
- [ ] Repo settings (§12): description, topics, website, social preview image.
- [ ] Pin the launch tweet. Put the live link and the repo in your X bio.

---

## 1. What Reelm is, at three lengths

**One line**

> An open-source movie and TV tracker you can talk to. Ask Claude about your own watch
> history.

**Two lines**

> Reelm is a private ledger for every film and show you've watched: scores, notes, hours,
> what's next. It has an MCP server, so Claude or ChatGPT can answer questions about your
> actual archive. Open source, one-click deploy to Cloudflare.

**Paragraph**

> Reelm tracks what you watch: films and shows from TMDB, a score, a thumb, tags, private
> notes, optionally the day you watched it. It works out what's next on every show
> you're halfway through, and knows "not aired yet" from "you stopped". It also runs an
> MCP server, so you can add it to Claude or ChatGPT as a connector and ask "what should I
> watch tonight from my watchlist, under two hours?" and get an answer from your own data.
> It's one Cloudflare Worker (Hono, D1, React), MIT licensed, and the Deploy button gets
> you your own copy with one API key.

---

## 2. The launch thread

Post Tuesday–Thursday, 8–10am US Eastern (6:30–8:30pm IST). Video in tweet 1, everything
else as replies. Put the links in the last tweet, not the first: X shows link tweets to
fewer people.

**1/**

> I built a movie & TV tracker you can talk to.
>
> I asked Claude "what should I watch tonight, under 2 hours, something I'll actually
> like?" and it answered from my own watch history.
>
> It's called Reelm. Open source, runs on Cloudflare for $0. 🧵

_(attach: the 30s MCP demo video)_

**2/**

> Letterboxd knows films. TV Time knows shows. Neither lets your AI read them.
>
> Reelm keeps both in one archive: score, thumb, tags, private notes, the day you
> watched it. Then it exposes all of it over MCP, so Claude/ChatGPT can search, log and
> recommend from your real data.

**3/**

> The part I use every day: the Watching page.
>
> Every show I'm halfway through, split into
> → ready to watch
> → waiting on new episodes (with the air date)
> → paused (nothing logged in a month)
>
> One tap logs the next episode.

_(attach: Watching page screenshot or GIF)_

**4/**

> The stats page is the one people screenshot.
>
> Hours watched, genres by time vs genres by score, your score spread, the biggest time
> sinks. Turns out I've given [N] hours of my life to [show] and regret none of it.

_(attach: stats screenshot. Swap in your own real numbers.)_

**5/**

> The MCP server has 20 tools: search, log an episode, add to a list, get recommendations,
> pull stats.
>
> It uses OAuth, so there's no API key to copy. Paste the URL into Claude as a custom
> connector, sign in, done.

**6/**

> The stack, for the curious:
>
> • one Cloudflare Worker serving the site, API, MCP and OAuth
> • Hono + Drizzle + D1 (SQLite)
> • React 19 + Tailwind 4
> • 315 tests running in the real Workers runtime
>
> Fits in the free plan.

**7/**

> It's MIT licensed. One click deploys your own copy to Cloudflare. It asks for a TMDB
> key and nothing else.
>
> Try it: https://reelm.akdevv.workers.dev
> Code: https://github.com/akdevv/reelm
>
> A ⭐ helps more than you'd think. What should I build next?

---

## 3. Feature tweets, one a day for the week after

Standalone posts. Each has one idea and one image. Quote-tweet the launch thread on the
first two.

**Day 1: the MCP flex**

> Things I've asked Claude about my own watch history this week:
>
> "which shows did I drop and never finish?"
> "what's my highest-rated film from the 2000s?"
> "add Shogun to my watchlist and log S1E1"
>
> All answered from my real data over Reelm's MCP server:
> https://github.com/akdevv/reelm

**Day 2: notes**

> Every title in Reelm has a private note.
>
> "watched on the flight home"
> "third time. the stairs."
> "with the whole family on Diwali"
>
> Search finds them. Friends can see your scores but never your notes. Some things are
> just for you.

**Day 3: the airing logic**

> Small thing I'm weirdly proud of:
>
> "S2 E2" looks the same whether the episode is out or airs in March.
>
> So Reelm stores TMDB's last-aired episode, and a cron refreshes it every 3 hours for
> shows people are watching. "Ready" and "caught up" are different now.

**Day 4: phone**

> Reelm on a phone: bottom tab bar, one-tap episode logging, and you can install it to
> your home screen like an app. It opens offline too.
>
> No app store. No 200MB download.

_(attach: phone screenshots side by side)_

**Day 5: deploy button**

> You can have your own Reelm in about 2 minutes:
>
> 1. press "Deploy to Cloudflare"
> 2. paste a free TMDB key
> 3. that's it
>
> Cloudflare creates the database, runs the migrations and deploys. Your data, your
> account, $0.
>
> https://github.com/akdevv/reelm

**Day 6: ask for input**

> Movie people: what's the one thing Letterboxd / Trakt / TV Time gets wrong for you?
>
> Building Reelm in the open and choosing what's next from the replies.

**Day 7: weekend recap**

> Reelm, week 1:
> • [N] people signed up
> • [N] ⭐ on GitHub
> • [N] self-hosted copies
> • most requested: [thing]
>
> Building [thing] next. Thanks to everyone who tried it 🙏

_(Fill in real numbers. Small honest numbers do fine; "build in public" readers like
watching them grow.)_

---

## 4. Technical threads (developers bookmark these)

These get you followers who star repos. Post one every 3–4 days after launch.

### 4a. "A table rebuild on Cloudflare D1 can silently delete your data"

**1/**

> I almost wiped every user's data with a one-line schema change on Cloudflare D1.
>
> The change: make a column nullable. In SQLite that means rebuilding the table. On D1
> that can cascade-delete everything that references it. 🧵

**2/**

> SQLite can't ALTER a column to drop NOT NULL. Drizzle (and every tool) generates:
>
> create new table → copy rows → DROP old table → rename
>
> Fine on your laptop, because tools turn foreign keys off first:
> PRAGMA foreign_keys = OFF

**3/**

> D1 doesn't let you turn foreign keys off. The closest thing is
> PRAGMA defer_foreign_keys = on, and deferring a constraint doesn't stop an ON DELETE
> CASCADE from firing.
>
> And DROP TABLE runs an implicit DELETE FROM first. Every row, every cascade.

**4/**

> My `user` table is referenced by items, watches, lists, sessions, friendships, all with
> ON DELETE CASCADE.
>
> So "make github_id nullable" = "delete every archive on the site."

**5/**

> What I did instead: no rebuild.
>
> The column stays NOT NULL. Accounts without GitHub store a `none:<uuid>` placeholder,
> and one helper, hasGithub(user), is the only code allowed to ask.
>
> Less pretty, zero risk. There's a comment on the column so future me doesn't "fix" it.

**6/**

> Rules I follow on D1 now:
> • read every generated migration before applying it
> • DROP TABLE on a parent table = 🚨
> • additive migrations only (ADD COLUMN, CREATE TABLE)
> • new unique columns get a separate CREATE UNIQUE INDEX
>
> Code: https://github.com/akdevv/reelm

### 4b. "Password hashing on Cloudflare Workers, without bcrypt"

**1/**

> Adding email + password login to a Cloudflare Worker taught me more than I expected.
> No bcrypt, no argon2, a CPU budget per request, and a few ways to leak who has an
> account. 🧵

**2/**

> bcrypt/argon2 need WASM on Workers. PBKDF2-SHA256 is built into Web Crypto.
>
> Workers caps PBKDF2 at 100,000 iterations, so that's the floor and the ceiling. I store
> the count inside the hash (`pbkdf2-sha256$100000$salt$hash`) so it can rise later
> without a migration.

**3/**

> Leak #1: timing.
>
> If "no such email" returns in 2ms and "wrong password" in 40ms, anyone can enumerate
> your users. So an unknown email still runs a full dummy hash. Same words, same time.

**4/**

> Leak #2: password reset.
>
> "Forgot password" always says "if that email has an account, a link is on its way",
> and the email is sent after the response (waitUntil), so the timing doesn't say
> anything either.

**5/**

> The scary one: account pre-hijacking.
>
> Attacker signs up with YOUR email + their password. Later you "Continue with Google".
> If the app auto-links by email, the attacker is already inside your account.
>
> Rule: only a verified email joins accounts. A typed-in email never does.

**6/**

> Also:
> • failed logins throttled per email and per IP in D1
> • login only accepts JSON, which kills login CSRF via HTML forms
> • reset links are single-use, hashed at rest, 1 hour
> • a reset signs out every other session
>
> All of it is in the repo: https://github.com/akdevv/reelm

### 4c. "Giving your app an MCP server with OAuth, not API keys"

**1/**

> Most MCP servers want you to paste an API key into a config file.
>
> Reelm's doesn't. You paste a URL into Claude, sign in, approve, done. Here's how,
> on one Cloudflare Worker. 🧵

**2/**

> @cloudflare's workers-oauth-provider does the hard part: dynamic client registration,
> token endpoint, both discovery docs. A client that has never seen your server can
> register itself and connect.

**3/**

> The app only owns the consent screen. If you're signed out, you go to the login page,
> sign in any way you like, and land back on "Allow Claude to read your archive?"

**4/**

> Then the tools are just your API, called as the user who approved. 20 of them: search,
> log a watch, add to a list, stats, recommendations.
>
> The prompt engineering is in the tool descriptions: say when to use each one, what it
> returns, and what NOT to assume.

**5/**

> Result: "log S2E4 of Slow Horses and tell me how many episodes are left" just works,
> from Claude's chat box.
>
> Code: https://github.com/akdevv/reelm (see apps/api/src/mcp)

---

## 5. Replies and quote-tweet lines

Keep these ready. Replying fast in the first hour matters more than anything else.

- **"How is this different from Letterboxd?"**
  > Letterboxd is films + a social network. Reelm is films and shows in one private
  > archive, with notes only you see, TV progress tracking, and an MCP server so your AI
  > can use it. And you can self-host it.
- **"Why not just use Trakt?"**
  > Trakt is great at syncing. Reelm is more about your own take: scores, notes, stats,
  > and asking Claude about it. Plus it's yours to deploy.
- **"Is it free?"**
  > Yes. The hosted one is free, and your own copy runs on Cloudflare's free plan.
- **"Can I import my Letterboxd data?"**
  > Not yet, it's next on the list. Reelm already imports its own JSON export, so
  > Letterboxd's CSV is a column mapping away.
- **Someone reports a bug**
  > Thank you! Fixing it now. Mind opening an issue so I can ping you when it's live?
  > [repo]/issues

---

## 6. The 30-second demo video

The video is the launch tweet. Screen-record at 1080p, crop to the window, no music
needed, subtitles burned in (most people watch muted).

| Time   | Screen                                                                                                                     | Caption                            |
| ------ | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| 0–3s   | Reelm home, scroll the shelves                                                                                             | "my movie & TV archive"            |
| 3–6s   | Claude, Settings → Connectors, paste the `/mcp` URL                                                                        | "connected to Claude"              |
| 6–16s  | Type: _"What should I watch tonight from my watchlist? Under 2 hours, something like the films I rated 9+."_ Let it answer | "it reads my real history"         |
| 16–22s | Type: _"Log Slow Horses S2E4 and tell me how many are left."_                                                              | "and can write to it"              |
| 22–27s | Cut to Reelm's Watching page, the episode is ticked                                                                        | "✓ synced"                         |
| 27–30s | Repo page with the Deploy button                                                                                           | "open source, one click to deploy" |

Record two takes and use the one where Claude's answer is shortest.

---

## 7. Show HN

Post Tuesday–Thursday, 8–9am US Eastern. Stay around for 3 hours to answer comments. Don't
ask anyone to upvote: HN penalises it.

**Title**

> Show HN: Reelm – a self-hosted movie and TV tracker you can query with Claude (MCP)

**URL:** https://github.com/akdevv/reelm

**Text**

> Hi HN, I built Reelm because my watch history was spread across Letterboxd (films),
> TV Time (shows), and a notes app (what I actually thought), and none of them let me ask
> questions of it.
>
> It's a private archive for films and TV from TMDB: score, thumb, tags, private notes,
> optional watch dates. It tracks the next episode for every show in progress and tells
> "not aired yet" apart from "you stopped", using a cron that refreshes air dates. There's
> a stats page, lists, and friends who can read each other's archives (but not notes).
>
> The part I find most useful is the MCP server. You add the URL to Claude or ChatGPT as a
> custom connector, sign in with OAuth (no API keys), and it gets 20 tools over your
> archive: search, log an episode, add to a list, stats, recommendations. "What's the
> best-rated thing on my watchlist under two hours?" gets answered from my own data.
>
> It's one Cloudflare Worker (Hono, Drizzle, D1; React 19 on the front), MIT licensed,
> with a Deploy to Cloudflare button that needs only a TMDB key. A few things I learned
> along the way are in the repo, e.g. that rebuilding a parent table on D1 cascades
> deletes, because foreign keys can't be turned off.
>
> Hosted version: https://reelm.akdevv.workers.dev. Happy to answer anything about the
> MCP/OAuth setup or the Workers side.

---

## 8. Reddit

Read each subreddit's self-promotion rules first. Post as a person, answer every comment,
and don't cross-post the same text on the same day.

### r/selfhosted

**Title:** Reelm – self-hosted movie & TV tracker with an MCP server (Cloudflare Workers, one-click deploy)

> I've been building Reelm, an open-source alternative to Letterboxd + TV Time for people
> who want their watch history on their own account.
>
> • Films and shows (TMDB data), scores, tags, private notes, optional watch dates
> • Next-episode tracking that knows "not aired yet" from "you stopped"
> • Stats: hours, genres, score spread, decades
> • Export as JSON or CSV, import JSON, so your data isn't locked in
> • MCP server with OAuth, so Claude/ChatGPT can query and update your archive
>
> It runs on Cloudflare Workers + D1, not Docker. I know that's a different kind of
> self-hosted: it's your account and your data, but on Cloudflare's free plan rather than
> your box. The Deploy button needs one TMDB key.
>
> Repo: https://github.com/akdevv/reelm. Feedback very welcome, especially on what
> would make it worth switching to.

_(Expect "where's the Docker image?" Say honestly that it's Workers-native for now, and
that a Docker image is on the list if enough people ask. It's a good `good first issue`.)_

### r/CloudFlare

**Title:** Built a full app on one Worker: site + API + MCP server + OAuth, D1, cron, rate limits

> Sharing in case it's useful as a reference. Reelm is a movie/TV tracker running
> entirely on one Worker:
>
> • static site via assets with `run_worker_first` for `/api`, `/mcp`, `/oauth`
> • D1 via Drizzle (and a lesson: don't rebuild parent tables, cascades fire)
> • workers-oauth-provider for the MCP server's OAuth
> • cron trigger to refresh TV air dates within the subrequest budget
> • rate-limit bindings on the TMDB proxy and sign-up
> • 315 tests in the real runtime with vitest-pool-workers
> • Deploy to Cloudflare button (wrangler.jsonc had to move to the repo root for it)
>
> https://github.com/akdevv/reelm

### r/webdev (Showoff Saturday only)

**Title:** [Showoff Saturday] A movie tracker you can ask Claude about: React 19, Hono, Cloudflare D1

> _(Use the r/selfhosted text, swap the self-hosting paragraph for the stack, and attach
> the Watching page GIF.)_

### r/developersIndia

**Title:** Built an open-source movie/TV tracker with an MCP server on Cloudflare Workers. AMA about the stack

> _(Use the r/CloudFlare text, plus a line about building it alongside your job at Revway.
> That subreddit likes the side-project story.)_

### r/ClaudeAI and r/mcp

**Title:** I gave Claude read/write access to my movie & TV history via MCP (OAuth, no API keys)

> _(Use thread 4c as the post body, plus the demo video.)_

---

## 9. LinkedIn and Peerlist

**LinkedIn** (professional framing; your Revway and YC-startup network is here)

> I shipped a side project I've been building: Reelm, an open-source movie & TV tracker
> with an MCP server.
>
> The part I'm proudest of isn't a feature. It's how much one Cloudflare Worker can
> do: the website, the API, an OAuth server, an MCP endpoint for Claude and ChatGPT, a
> cron job and rate limiting, all on the free plan, with 315 tests running in the real
> runtime.
>
> A few things I learned:
> → On D1, a table rebuild can cascade-delete your data, because foreign keys can't be
> switched off
> → "Not aired yet" and "you stopped watching" look identical unless you store when the
> last episode aired
> → An MCP server with OAuth is far nicer than one that asks for an API key
>
> It's MIT licensed, with a one-click deploy. Link in the comments 👇

_(Put the link in the first comment. LinkedIn shows posts with links to fewer people.)_

**Peerlist:** submit to Project Spotlight with the two-line pitch from §1, the demo video,
and the stack tags (React, Cloudflare, Hono, TypeScript, MCP).

---

## 10. Blog post (dev.to / Hashnode / your blog)

Cross-post with a canonical link to your own blog (akdevv.com) so the SEO credit is yours.

**Title:** Rebuilding a table on Cloudflare D1 can delete your data. Here's what to do instead.

**Tags:** cloudflare, sqlite, database, webdev

> I wanted to make one column nullable. On SQLite that's a table rebuild, and on
> Cloudflare D1 a table rebuild can cascade-delete every row that references the table.
> Here's why, and the boring fix I shipped instead.
>
> ## The change
>
> Reelm, my open-source movie tracker, started with GitHub as the only way to sign in,
> so `user.github_id` was `NOT NULL UNIQUE`. Adding Google and email sign-in meant some
> users would have no GitHub id. The obvious change is to drop `NOT NULL`.
>
> ## Why that's a rebuild
>
> SQLite's `ALTER TABLE` can add, rename and drop columns, but it can't change a column's
> constraints. Every migration tool, Drizzle included, does what SQLite's docs
> recommend: create `user_new`, copy the rows, `DROP TABLE user`, rename. On your laptop
> the tool runs `PRAGMA foreign_keys = OFF` first, and it's fine.
>
> ## Why it's dangerous on D1
>
> D1 always enforces foreign keys and doesn't let you turn them off. It offers
> `PRAGMA defer_foreign_keys = on`, which defers _constraint checks_ to the end of the
> transaction, but referential _actions_ like `ON DELETE CASCADE` still fire.
>
> And `DROP TABLE` isn't a metadata-only operation: with foreign keys on, SQLite first
> runs an implicit `DELETE FROM` on the table, which fires every cascade. In Reelm,
> items, watches, lists, sessions and friendships all reference `user` with
> `ON DELETE CASCADE`. The "harmless" migration would have emptied the site.
>
> ## What I did instead
>
> Nothing clever. The column stays `NOT NULL`. Accounts without GitHub store a
> placeholder, `none:<uuid>`, and a single helper is the only code allowed to interpret
> it:
>
> ```ts
> export const hasGithub = (user: { githubId: string }) => !user.githubId.startsWith("none:");
> ```
>
> The column has a comment explaining why, so nobody "cleans it up" later. Everything
> new was purely additive: `ADD COLUMN google_id`, a separate `CREATE UNIQUE INDEX`
> (SQLite won't add a `UNIQUE` column in place), and a new `password` table.
>
> ## The checklist I use now
>
> 1. Read every generated migration before applying it.
> 2. `DROP TABLE` on anything that's referenced is a red flag on D1.
> 3. Prefer additive changes: new columns, new tables, new indexes.
> 4. If you truly need a rebuild, rebuild the children first or move data to a new table
>    and switch reads over. Never drop the parent in place.
>
> Reelm is open source, and the migration is in the repo if you want to see it:
> https://github.com/akdevv/reelm

_(Before publishing, check the D1 claims against Cloudflare's current D1 foreign-keys
docs and link them. Platform behaviour changes.)_

---

## 11. MCP directories (lasting, free discovery)

People searching for MCP servers find you here months later.

**awesome-mcp-servers** (open a PR on punkpeye/awesome-mcp-servers, under the
entertainment/media category, keeping their format):

> - [akdevv/reelm](https://github.com/akdevv/reelm) 📇 ☁️ - Your movie & TV watch history: search, log episodes, lists, stats and recommendations. OAuth, no API keys.

**mcp.so, Glama, PulseMCP, Smithery** (submit via their forms):

- **Name:** Reelm
- **Short description:** Ask Claude about your own movie & TV history. Search your
  archive, log episodes, manage lists, get stats and recommendations.
- **Long description:** the paragraph from §1.
- **Transport:** Streamable HTTP, OAuth 2.1 with dynamic client registration.
- **URL:** https://reelm.akdevv.workers.dev/mcp

---

## 12. Repo settings

- **Description:** `Open-source movie & TV tracker with an MCP server. Ask Claude about your watch history. One-click deploy to Cloudflare.`
- **Website:** https://reelm.akdevv.workers.dev
- **Topics:** `mcp` `mcp-server` `cloudflare-workers` `cloudflare-d1` `hono` `react`
  `movies` `tv-shows` `letterboxd-alternative` `trakt` `self-hosted` `tmdb` `drizzle-orm`
  `typescript`
- **Social preview** (Settings → General → Social preview, 1280×640): the home screenshot
  with "Reelm. Your watch history, now with an MCP server" on it. This image is what shows
  when anyone shares the repo link.
- Open 5–8 issues labelled `good first issue` (Letterboxd import, Trakt import, Docker
  image, a stats card export, keyboard shortcuts). Contributors become stargazers and
  promoters.
- Turn on Discussions so "how do I…" questions don't become issues.

---

## 13. Two-week schedule

| Day     | X                                                                    | Elsewhere                        |
| ------- | -------------------------------------------------------------------- | -------------------------------- |
| Mon     | Teaser: one screenshot, "shipping something tomorrow"                | Final checks (§0)                |
| **Tue** | **Launch thread (§2)**                                               | Show HN, 8–9am ET. LinkedIn post |
| Wed     | Day 1 feature tweet (MCP)                                            | r/ClaudeAI + r/mcp               |
| Thu     | Day 2 (notes)                                                        | r/selfhosted                     |
| Fri     | Day 3 (airing logic)                                                 | MCP directory submissions        |
| Sat     | Day 4 (phone)                                                        | r/webdev Showoff Saturday        |
| Sun     | Day 6 (ask for input)                                                | Reply to everything              |
| Mon     | Technical thread 4a (D1)                                             | Publish the blog post (§10)      |
| Tue     | Day 5 (deploy button)                                                | r/CloudFlare, Peerlist           |
| Thu     | Technical thread 4b (passwords)                                      | r/developersIndia                |
| Sat     | Day 7 recap with real numbers                                        |                                  |
| Mon     | Technical thread 4c (MCP OAuth)                                      |                                  |
| Then    | Ship the most-requested feature, tweet it as "you asked, I built it" |                                  |

---

## 14. What to watch

- **Stars and traffic:** GitHub → Insights → Traffic shows referrers. It tells you which
  post worked.
- **Sign-ups:** `select count(*) from user where created_at > '2026-12-01'` in the D1
  console.
- **Errors after launch:** Workers Logs, filter `event = error` (see `notes/deploy.md`).
  Check twice on launch day.
- **Deploys:** forks with a `wrangler.jsonc` change are people who pressed the button.

---

## 15. Things to be careful about

- **Don't overclaim.** "Fits in the free plan" is true for personal use. Password hashing
  (PBKDF2, 100k rounds) can exceed the free plan's 10ms CPU per request under load; it's
  in `notes/deploy.md`. If sign-ins start failing with error 1102 after launch, that's
  why.
- **TMDB's terms:** the README credits TMDB. Keep the credit anywhere you show posters,
  including the video.
- **Screenshots** in the repo use placeholder posters until you retake them (§0).
- **Never buy stars or ask for upvotes on HN.** Both get noticed and both backfire.
