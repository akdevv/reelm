# Todo

What is next, in the order I would build it. Each item says what already exists, so nobody
re-reads the code to find out.

Friends shipped in PR #5. Lists and where-to-watch shipped on `feat/lists-and-providers`.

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
