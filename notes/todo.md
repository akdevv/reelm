# Todo

What is next, in the order I would build it. Each item says what already exists, so nobody
re-reads the code to find out.

Nothing here is started. Friends shipped in PR #5.

---

## 1. Reccs

A real recc engine, not a rail bolted onto the home page.

Signals already in the database:

- your scores, likes and tags
- `meta_genre` and `meta_keyword`, filled in per title at ingest. The strongest content
  signal we have, and nothing reads them yet
- your watch history, including how far into a show you got before stopping
- friends' scores, now that those rows are readable
- TMDB's own similar and recommended lists, for an archive too empty to learn from

Open questions:

- Computed per request, or a nightly job writing a table? Per request is simple and gets
  slow. A job needs a Cron Trigger and somewhere to put the rows.
- Cold start. A new account has nothing to learn from. Fall back to TMDB, or to what
  friends rated highly?
- Does a recc explain itself? "Because you liked Parasite" is a different data shape than
  a bare ranked list.
- Where does it live? Its own page, a home shelf, or both.

Size: large. This is the one that needs a design pass before any code.

---

## 2. UI and UX pass

Ashish asked for this. I do not yet know what "it" means: the recc system that does not
exist yet, the friends pages that just shipped, or the whole app.

Answer that before planning anything here.

---

## 3. Custom lists, shared

Lists a person makes by hand. "Best of 2026", "Comfort films", "Watch with Sam". Other
people can add to them.

Open questions:

- Who can join a list? Accepted friends only, which reuses the friendship table, or anyone
  by handle, which needs its own membership table and invites.
- Can a list hold a title that is not in anybody's archive? If yes, a list row points at a
  `tmdb_key` rather than an `item`.
- Is a list public, private, or friends-only? That is a third visibility rule after items
  and profiles.
- Can a collaborator remove somebody else's addition?

Size: medium. The table is small. The permission questions are the work.

Lists and reccs feed each other. A list is a strong signal about taste, and reccs can
suggest what to add to one.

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

## 5. Where to watch

Netflix, Prime, and so on, per title, per country.

TMDB gives this through `/movie/{id}/watch/providers` and the same path for tv. The data is
JustWatch's, and TMDB's terms say a link back to JustWatch has to appear with it.

What exists: the TMDB proxy in `src/routes/tmdb.ts` and the meta ingest in `src/lib/meta.ts`,
which already uses `append_to_response`. Providers can ride along on the calls we make now.

Open questions:

- Store providers in `meta`, or fetch live? They change often, so a stored copy goes stale.
  A daily cache is probably the answer.
- Which country? Providers differ per region. Guess from the request, or ask once and keep
  it on the user row.
- Only on a title page, or as a filter on the archive? "What on my watchlist is on Netflix
  tonight" is the useful version, and it needs the stored copy.

Size: small to medium, if providers ride the existing ingest.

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
