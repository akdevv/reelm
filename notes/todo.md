# Todo

What is next, in the order I would build it. Each item says what already exists, so nobody
re-reads the code to find out.

Friends shipped in PR #5. Lists, where-to-watch and reccs shipped on
`feat/lists-and-providers`.

---

## 1. Reccs — shipped

Shelves of "because you liked X" on the home page, built on TMDB's own
`/recommendations` rather than on anything we compute. How the open questions came out:

- **Per request, not a nightly job.** Three TMDB calls, each edge-cached for a month
  because the answer is public data. No cron trigger, no table.
- **Cold start** falls back to `/trending/all/week`, labelled "Popular this week" rather
  than dressed up as taste.
- **It explains itself**, which is why there are three narrow shelves instead of one
  merged ranked one. A shelf headed "Because you liked Parasite" is exactly true.
- **Where it lives:** the home page only. `GET /api/reccs` would serve a `/reccs` page
  unchanged if one is ever wanted.

Clicking a poster opens the title rather than filing it. `/discover/film/:tmdbId` is the
title page with no archive row behind it — `TitlePage` takes a `preview` flag and builds
what it reads from TMDB's payload, so there is no second page and no new endpoint.

`meta_genre`, `meta_keyword` and friends' scores are all still unread by this, and the
`rec_feedback` table in [data-shape.md](./data-shape.md) §9.4 is still unbuilt.

Where it could go next, in the order I would do it: seeds picked across genres rather than
by score, if the shelves start looking repetitive; friends' scores as a second source; the
`rec_feedback` table the first time somebody complains about seeing the same film twice.

---

## 2. UI and UX pass

Ashish asked for this. I do not yet know what "it" means: the recc system that does not
exist yet, the friends pages that just shipped, or the whole app.

Answer that before planning anything here.

---

## 3. Custom lists, shared — shipped

Built on `feat/lists-and-providers`. What the open questions came out as:

- **Who can join.** Nobody joins. A list carries an `open` flag; when it is on, every
  accepted friend can add to it. No membership table, no second invite flow. A per-list
  crew is the upgrade if one is ever actually wanted.
- **A title nobody has archived.** Yes. `list_entry` points at a `tmdb_key`, and the add
  route ingests meta if it is missing, so a list draws posters for titles no account
  holds. It also means a friend's entry resolves on your side — item ids are per-user.
- **Visibility.** `private` or `friends`. No public: every route today needs a session,
  and public means an unauthenticated read path plus a share-link story.
- **Removing somebody else's addition.** The owner can remove anything; a collaborator
  only what they added, which is what `added_by` is for.

Where it lives: `/lists`, `/lists/:id`, a Lists link in the navbar, a Lists button on a
friend's profile, and "Add to a list" in the title page's menu. `apps/api/src/routes/lists.ts`
is the whole API; `apps/api/test/lists.test.ts` covers the permission questions.

---

## 4. What you are watching

Mostly shows, so the archive should be better at shows in progress.

What exists:

- the "Carry on" shelf on the home page, which lists items with status `watching`
- the season and episode grid on a title page
- `syncStatus` in `src/lib/status.ts`, which promotes a show to `watched` once every season
  is complete

What is missing:

- next episode up. Nothing computes "you are on S3E4", and that is the single fact a
  half-watched show needs to show.
- a page for shows in progress, rather than one shelf on the home page
- how long since you last logged an episode, so a show you quietly abandoned can say so
- air dates for a show still running, so "nothing left to watch yet" is different from
  "you stopped"

Size: medium. Next-episode is the piece everything else hangs off.

---

## 5. Where to watch — shipped

Providers ride `append_to_response` on the calls `src/routes/tmdb.ts` already makes, so
there is no new endpoint and no second round trip. How the open questions came out:

- **Stored or live.** Live, edge-cached with the rest of the payload. Nothing is written
  to D1, so nothing goes stale. That leaves the archive filter unbuilt — see below.
- **Country.** Guessed from the browser locale, then the US, then whatever the title has,
  with a picker in the section that remembers the choice in `localStorage`. No column on
  the user row until a second surface needs the same answer.
- **JustWatch.** TMDB's terms require the link, so the section renders nothing at all
  without one.

Still open: **"what on my watchlist is on Netflix tonight."** That needs a stored copy —
a `meta_provider` table filled at ingest and refreshed daily — and it is the version worth
building next if the title-page block turns out to get used.

---

## 6. MCP — shipped

The archive is an MCP server at `/mcp` on the Worker, behind OAuth. A friend pastes the
address into Claude, ChatGPT or Cursor, signs in with GitHub, approves it once, and their
client can read the archive, file titles and log episodes. Twenty tools.

How the open questions came out:

- **Where it lives.** In the Worker, not a package. `workers-oauth-provider` wraps the
  Hono app and owns the token, registration and discovery endpoints; the app serves the
  one consent screen the provider cannot answer for itself.
- **Auth.** Approving mints an ordinary session row and puts its token in the encrypted
  grant, because an authorised client is a long-lived session by another name. Tools
  re-enter through `app.fetch`, so no permission rule is written twice.
- **Revoking.** Settings lists connected apps with a Disconnect button. The list reads
  the session, never `?user=`, so a friend's connections can never appear on your page.

The stdio package under `apps/mcp` is gone. It needed a clone, Node and a cookie pasted
out of DevTools, and once the remote server worked it was a second copy of twenty tool
definitions waiting to drift.

Still open: Claude's connector list ignores the `icons` field a server sends, so reelm
shows as a letter there. That is a client limitation with an open issue upstream, not
something to fix here.

---

## Smaller things

- **Watched dates.** `watch.watched_on` exists and the API accepts it. Nothing in the web
  ever sets it, so every row has a null date. You cannot backfill a date you never
  recorded, so the longer this waits the more history is lost. Cheap to add.
- **Notifications.** A friend request only reaches you when you open the app. Email or web
  push is the next step, and both are a bigger job than the navbar count was.
- **README.** One line long. The repo is meant to be public and self-hostable, so it needs
  setup from a clone and a screenshot.
- **Deploy config.** `wrangler.jsonc` has no `assets` block and the root `package.json` has
  no `deploy` script. Both are needed before the first deploy, or the Worker ships without
  the site. Two lines.
- **Letterboxd and Trakt import.** Column mapping onto the import route that already exists.
  Worth doing only if there is a history to bring across.

## Done, so not worth listing again

- Shows in progress on the home page. That is the "Carry on" shelf.
- TMDB backfill. Every title in the local database has its meta row.
