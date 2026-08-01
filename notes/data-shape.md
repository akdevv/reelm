# data shape — final

The shape `schema.ts` gets built from. Supersedes the earlier draft in this file.

Companion to [notes.md](./notes.md).

---

## 1. The rules everything follows

**R1 — Two halves, never mixed.** Yours (unrecoverable) vs TMDB's (refetchable). Every table
belongs to exactly one. `DELETE FROM meta*` must always be a safe thing to do.

**R2 — No foreign keys between the halves, in either direction.** `item.tmdb_key` points at
`meta.tmdb_key` by convention, not constraint. This is what makes R1 true in practice: you can
wipe the whole TMDB cache, or add an item before its metadata arrives, and nothing breaks.

**R3 — Detailed TMDB data is never stored.** Cast, crew, overviews, backdrops, taglines,
trailers, episode titles, episode stills, air dates, reviews, images. Fetched live, cached at
the edge, never written to D1.

**R4 — Store only what we query.** If a field is filtered, sorted, searched, counted, or summed
across the library, it's a column. If it's only ever displayed for one item at a time, it's
live-fetched. This is the entire dividing line.

**R5 — The personal half is self-describing.** A backup of just your tables must be readable
without TMDB. That's why `item.title` exists even though `meta.title` also does (§9.1).

**R6 — Timestamps are ISO 8601 UTC text, stamped by code.** Never hand-written, never
backfilled. Carried from v1, for the same reason.

---

## 2. What we store, what we don't

This is the table you asked for.

### Stored — yours

|                                                     |                    |
| --------------------------------------------------- | ------------------ |
| status, score, liked                                | your opinion       |
| tags                                                | your grouping      |
| notes                                               | your words         |
| watch log (films + individual episodes, with dates) | your history       |
| added_at                                            | when you logged it |

### Stored — TMDB's, because we query it

| Field                              | Why it must be local                   |
| ---------------------------------- | -------------------------------------- |
| title, original_title              | search, sort                           |
| release_date                       | sort, decade filter, year display      |
| poster_path                        | every tile renders one                 |
| runtime                            | time-watched stat across whole library |
| seasons, episodes                  | progress math                          |
| genres                             | filter                                 |
| keywords                           | search                                 |
| language                           | foreign-film filter                    |
| vote_average                       | sort, tonight-picker                   |
| director                           | search, filter                         |
| imdb_id                            | Letterboxd/Trakt import matching       |
| per-season episode count + minutes | progress math + time-watched           |
| tmdb_status (Returning/Ended)      | refresh policy (§7)                    |

### Never stored — live-fetched and edge-cached

|                                              |                                       |
| -------------------------------------------- | ------------------------------------- |
| overview / plot                              | ~700 bytes × library, display-only    |
| cast, crew (except director)                 | display-only                          |
| backdrop, tagline, trailers, images          | display-only                          |
| episode titles, overviews, stills, air dates | display-only, and there are thousands |
| season overviews and posters                 | display-only                          |
| production companies, budget, revenue        | never used                            |
| TMDB recommendations / similar               | live endpoint, no reason to persist   |

**Rough shape of the split:** ~40 stored fields per title, versus the ~300 TMDB will hand you.

---

## 3. Layers

```
┌─ D1 (durable) ──────────────────────────────────────────┐
│                                                          │
│  YOURS                     TMDB'S (regenerable)          │
│  item                      meta                          │
│  item_tag                  meta_genre                    │
│  watch                     meta_keyword                  │
│                            meta_season                   │
│                                                          │
│  ↑ backed up obsessively   ↑ droppable any time          │
└──────────────────────────────────────────────────────────┘
             │
             │  one request on app load, ~everything
             ▼
┌─ browser ───────────────────────────────────────────────┐
│  full library in memory → instant filter, sort, search   │
└──────────────────────────────────────────────────────────┘

┌─ edge cache (evictable, not durable) ───────────────────┐
│  /api/tmdb/movie/:id      films        TTL 30d           │
│  /api/tmdb/tv/:id         shows        TTL 24h / 30d     │
│  /api/tmdb/tv/:id/season/:n  episodes  TTL 24h           │
│                                                          │
│  detail pages only. never written to D1.                 │
└──────────────────────────────────────────────────────────┘
```

---

## 4. Schema

Pseudo-schema. Types indicative.

### Yours

```
item
  id            integer   PK, autoincrement
  tmdb_key      text      UNIQUE, nullable    -- "movie:550" | "tv:1399". null = not on TMDB
  type          text      NOT NULL            -- film | show
  title         text      NOT NULL            -- YOUR title. see §9.1
  year          integer   nullable            -- snapshot, same reason as title
  status        text      NOT NULL            -- watchlist | watching | watched | dropped
  liked         integer   nullable            -- 1 | 0 | null. null = no opinion
  score         integer   nullable            -- 1..10
  note          text      nullable            -- what you think of it
  added_at      text      NOT NULL            -- ISO. stamped by code, never by hand
  updated_at    text      NOT NULL

  -- no explicit indexes. PK and UNIQUE already create them. see §9.9

item_tag
  item_id       integer   -> item.id ON DELETE CASCADE
  tag           text
  PK (item_id, tag)

watch                                          -- films AND episodes. one table. see §9.2
  id            integer   PK, autoincrement
  item_id       integer   -> item.id ON DELETE CASCADE
  season        integer   nullable             -- null for films
  episode       integer   nullable             -- null for films
  watched_on    text      nullable             -- ISO date. null = "watched, date unknown"
  note          text      nullable
  created_at    text      NOT NULL

  INDEX (item_id, season, episode)   -- the one index that earns its place. see §9.9
  -- deliberately NOT unique: repeated rows = rewatches
```

### TMDB's

```
meta
  tmdb_key       text     PK                   -- "movie:550" | "tv:1399"
  title          text     NOT NULL
  original_title text     nullable
  release_date   text     nullable             -- full ISO date; year derived
  poster_path    text     nullable             -- path only, not full URL
  runtime        integer  nullable             -- film: total. show: avg per episode
  seasons        integer  nullable             -- excludes specials
  episodes       integer  nullable             -- excludes specials
  language       text     nullable             -- "en", "ja"
  vote_average   real     nullable
  director       text     nullable
  imdb_id        text     nullable
  tmdb_status    text     nullable             -- "Returning Series" | "Ended" | "Canceled"
  refreshed_at   text     NOT NULL

meta_genre
  tmdb_key      text  -> meta.tmdb_key ON DELETE CASCADE
  genre         text
  PK (tmdb_key, genre)

meta_keyword                                   -- for search only. cut if unwanted (§9.5)
  tmdb_key      text  -> meta.tmdb_key ON DELETE CASCADE
  keyword       text
  PK (tmdb_key, keyword)

meta_season
  tmdb_key      text     -> meta.tmdb_key ON DELETE CASCADE
  season        integer                        -- 0 = specials
  episodes      integer  NOT NULL
  minutes       integer  nullable              -- real season total from TMDB
  PK (tmdb_key, season)
```

**Seven tables. Three yours, four TMDB's.**

---

## 5. How shows work

### Marking

Per-episode is the only thing actually stored. Everything else is an operation on top of it.

| Action         | What happens                                                  |
| -------------- | ------------------------------------------------------------- |
| mark episode   | insert one `watch` row                                        |
| unmark episode | delete all `watch` rows for that episode                      |
| mark season    | insert rows for episodes 1..N — N from `meta_season.episodes` |
| unmark season  | delete all rows for that season                               |
| mark show      | mark every season except specials                             |

This is why `meta_season.episodes` has to be stored even though episode _details_ aren't. You
cannot mark a season complete without knowing how long it is.

### Progress

Derived, never stored:

```sql
SELECT s.season, s.episodes AS total, COUNT(DISTINCT w.episode) AS seen
FROM meta_season s
LEFT JOIN watch w
  ON w.item_id = :item AND w.season = s.season
WHERE s.tmdb_key = :key AND s.season > 0
GROUP BY s.season
```

- **season complete** — `seen >= total`
- **show complete** — every non-special season complete
- **next episode** — lowest `(season, episode)` with no `watch` row, `season > 0`
- **specials (season 0)** are trackable but excluded from completion. Nobody should be blocked
  from "finished" by an OVA they skipped.

### Statuses

Four, unified across films and shows:

| status      | meaning                                                               |
| ----------- | --------------------------------------------------------------------- |
| `watchlist` | want to watch, haven't started                                        |
| `watching`  | actively in it                                                        |
| `watched`   | finished                                                              |
| `dropped`   | unfinished and not currently watching — paused, stalled, or abandoned |

Per your answer, `dropped` absorbs what I'd earlier split into `incomplete`. One state for
"started, didn't finish", whatever the reason.

**Status is stored, not derived.** Completion is derivable from episode rows, but `watching` vs
`dropped` is _intent_ — identical episode data, different meaning. Only you know which.

Suggested transitions, applied in one function so the rules live in one place:

```
watchlist  --first episode marked-->      watching
watching   --last episode marked-->       watched
watching   --no activity 60d-->           dropped      (suggest, don't force)
dropped    --any episode marked-->        watching
watched    --episode unmarked-->          watching
```

The 60-day rule should surface as a prompt ("still watching X?"), never a silent write.

---

## 6. The live layer

Detail pages hit the Worker, which proxies TMDB and caches at the edge.

```
GET /api/tmdb/movie/:id          film + credits + videos + external_ids
GET /api/tmdb/tv/:id             show + credits + videos + external_ids
GET /api/tmdb/tv/:id/season/:n   season with full episode list
```

Implementation is the same three lines each time: check `caches.default`, miss → fetch TMDB →
put in cache with a TTL → return. Nothing touches D1.

**Why proxy instead of calling TMDB from the browser:** the API key. A direct client call ships
your key to anyone who opens devtools. The proxy keeps it a `wrangler secret`. This isn't
optional — it's the reason the route exists at all.

TTLs:

|                  |                           |
| ---------------- | ------------------------- |
| films            | 30d — they don't change   |
| ended shows      | 30d                       |
| running shows    | 24h — new episodes appear |
| seasons/episodes | 24h                       |

The edge cache is evictable and non-durable by design. That's what makes it a cache and not
storage, which is the rule you set.

**Honest cost:** if TMDB is down or you're offline, detail pages degrade. You still get title,
year, poster, runtime, genres, your score, your tags, and your full episode progress — because
all of that is stored. You lose cast, plot, and episode titles until it's back. That's the
trade R3 buys, stated plainly.

---

## 7. Refresh

`meta.refreshed_at` per row, so refresh is selective instead of v1's all-or-nothing
`backfill --refresh`.

|                        |                                        |
| ---------------------- | -------------------------------------- |
| films                  | never — a film's metadata is immutable |
| ended / canceled shows | never                                  |
| running shows          | ~30 days                               |

Running shows matter specifically because a stale `seasons`/`episodes` count silently corrupts
both the progress bar and the time-watched stat. `tmdb_status` is stored purely so this policy
can run automatically.

---

## 8. Derived, never columns

Storing any of these creates two sources of truth that drift:

| Value                    | From                                                             |
| ------------------------ | ---------------------------------------------------------------- |
| year                     | `release_date`                                                   |
| season / show completion | `watch` rows vs `meta_season.episodes`                           |
| next episode             | same                                                             |
| episodes watched         | `COUNT(DISTINCT episode)`                                        |
| times rewatched          | `COUNT(*)` on `watch`                                            |
| time watched, film       | `runtime × count(watch rows)`                                    |
| time watched, show       | `Σ (meta_season.minutes / meta_season.episodes) × episodes seen` |
| is in library            | row exists                                                       |
| decade                   | `release_date`                                                   |
| alphabetical order       | `Intl.Collator` client-side (§9.10)                              |

Show time-watched is an approximation — per-episode runtime averaged across the season, since
episode runtimes aren't stored. Off by a few percent on shows with a feature-length finale.
Accurate enough for a stat, and it's the same approach v1 used.

---

## 9. Decisions

### 9.1 `item.title` and `item.year` duplicate `meta.title`

Deliberate. Two reasons:

1. **Non-TMDB items.** A short film, a student project, a home video — `tmdb_key` is null and
   there is no meta row. The title has to live somewhere.
2. **The personal half must survive alone.** If the TMDB cache is wiped (which R1 says must
   always be safe), a library of rows with no titles is not a readable backup.

Display rule: show `meta.title` when present, fall back to `item.title`. `item.title` is set
once at add time and never auto-updated — it's _your_ name for the thing. They can legitimately
differ when TMDB retitles something.

### 9.2 One `watch` table, not two

The first draft had `watch` for films and `watched_episode` for shows. That's the same fact
twice with different column names.

One table, `season`/`episode` nullable. A film watch has both null. It handles films,
rewatches, individual episodes, bulk season marks, dates, and per-viewing notes — and it's the
one structure that makes Letterboxd/Trakt import possible, since those exports are dated watch
logs.

No unique constraint on `(item_id, season, episode)`: duplicate rows _are_ the rewatch history.

### 9.3 Our own PK, not TMDB's

v1 used the TMDB id directly. **Latent collision:** TMDB numbers movies and TV separately, so
movie `550` and TV `550` are different titles with the same id. v1 has avoided it by luck.

`item.id` is ours. `tmdb_key` is `"movie:550"` — single-column joins, no composite-key noise,
readable in the DB, namespaced if another source ever appears (`"imdb:tt0137523"`), and
nullable so non-TMDB items are possible.

`tmdb_key` is `UNIQUE` and nullable — SQLite permits multiple NULLs in a unique column, which
is exactly the behaviour wanted: one row per TMDB title, unlimited untracked items.

### 9.4 No recommendation tables

Per your answer: recs are an AI model, not a feature-vector algorithm. That's the right call and
it removes the whole `meta_keyword`-for-recs / `meta_cast` question — **a model already knows
what Fight Club is.** It doesn't need keywords to infer tone; it needs your library and your
scores.

So recs need **zero schema changes**. Feed the model what's already stored:

```
title, year, type, score, liked, status, genres, director, tags
```

One thing to add _when recs ship_, not now — a small table for "don't suggest this again":

```
rec_feedback (tmdb_key, action, created_at)   -- dismissed | not_interested
```

Flagged because it's user data, and user data is the kind that's painful to backfill. Three
columns, add it the day the feature lands.

### 9.5 `meta_keyword` is for search, not recs

You picked title + tags + keywords for search scope. Keywords stay, justified by search alone —
they cover a lot of what plot search would ("heist", "time loop", "found family") at ~150
bytes/title instead of ~700.

**Cut it freely if title + tags turns out to be enough.** One table, one fetch field, no other
structure depends on it.

Search scope, corrected: `title`, `original_title`, `tags`, `keywords`, `director`. **Not
cast** — cast isn't stored.

### 9.6 No IMDb rating

TMDB doesn't expose IMDb ratings, only its own `vote_average`. Per your answer we show TMDB's
and skip the second API entirely. `imdb_id` is still stored — it costs ~12 bytes and it's the
matching key for a Letterboxd/Trakt import later.

### 9.7 `liked` and `score` stay independent, both nullable

`liked` is three-valued: yes / no / no opinion. Most of a library is "no opinion", which is
genuinely different from "disliked". `score` is separate — you can love something you'd rate a 6. Carried from v1.

### 9.8 No `unwatched_season`, no `show_progress`

v1's `unwatched_season` tracked the inverse of what episode rows now track directly. The first
draft added a `show_progress` pointer; it's derivable from the same rows. Both deleted — one
source of truth for where you are in a show.

### 9.9 Almost no explicit indexes

At 10,000 rows a full scan in SQLite is sub-millisecond. Indexes cost write time and space, and
the query planner will often ignore a low-cardinality one anyway — a `status` index over four
distinct values is usually slower than the scan it replaces.

What we get for free:

- `PRIMARY KEY` creates an index. So `item.id`, `meta.tmdb_key`, and every composite PK
  (`item_tag`, `meta_genre`, `meta_keyword`, `meta_season`) are already indexed.
- `UNIQUE` creates an index too. So `item.tmdb_key` needs no separate declaration.

The single explicit index is `watch (item_id, season, episode)`. It earns its place because
it's a per-episode existence check the show page runs repeatedly, on the only table that grows
without bound — tens of thousands of rows at a full library.

Everything else gets added when a query is measurably slow, not before.

### 9.10 No `sort_title`

Considered and dropped. Alphabetical order that files "The Matrix" under M is a real need, but
SQLite can't sort it correctly anyway: its default collation is byte-order, so `Amélie` lands
after `Zodiac`, and `COLLATE NOCASE` only fixes ASCII case. Fixing that in a stored column means
folding accents at write time and recomputing whenever TMDB retitles something.

The browser already holds the whole library, and `Intl.Collator` handles articles, case, and
accents correctly with no column and nothing to keep in sync:

```js
const collator = new Intl.Collator("en", { sensitivity: "base" });
items.sort((a, b) => collator.compare(sortKey(a.title), sortKey(b.title)));
```

Revisit only if sorting ever has to happen in SQL — which means server-side pagination, which
means a library past ~20k.

---

## 10. Size check

Grid payload per item, layer "yours + tile":

```
id, tmdb_key, type, title, year, poster_path, runtime,
status, liked, score, added_at, genres[], tags[], seen/total
≈ 280 bytes as JSON
```

| Library   | Payload raw | gzipped                   |
| --------- | ----------- | ------------------------- |
| 267 today | ~75 KB      | ~15 KB                    |
| 1,000     | ~280 KB     | ~55 KB                    |
| 10,000    | ~2.8 MB     | ~480 KB                   |
| 50,000    | ~14 MB      | breaks — needs pagination |

Comfortable to ~10k, uncomfortable past ~20k. Your stated range fits with headroom.

D1 storage at 10,000 items, including keywords, genres, seasons, and ~30k watch rows: **well
under 100 MB** against a multi-GB free tier. Storage is not a constraint at any size you'll
reach.

---

## 11. Edge cases the schema handles

| Case                                      | Handled by                                                               |
| ----------------------------------------- | ------------------------------------------------------------------------ |
| item added before metadata fetched        | R2 — no FK, meta arrives later                                           |
| whole TMDB cache wiped                    | R5 — `item.title` keeps the library readable                             |
| item not on TMDB at all                   | `tmdb_key` nullable                                                      |
| movie 550 vs TV 550                       | `tmdb_key` prefix (§9.3)                                                 |
| same film watched 4 times                 | 4 `watch` rows                                                           |
| watched it, don't know when               | `watched_on` nullable                                                    |
| show gains a season while you're watching | `refreshed_at` + `tmdb_status` (§7)                                      |
| specials you'll never watch               | season 0 excluded from completion (§5)                                   |
| unmarking an episode of a finished show   | status → `watching` (§5)                                                 |
| TMDB down while browsing                  | tile data stored, detail degrades (§6)                                   |
| deleting an item                          | cascades to tags + watch history — **confirm in UI**, it's unrecoverable |
| duplicate add                             | `UNIQUE(tmdb_key)` → upsert, no dupes (v1 behaviour preserved)           |

---

## 12. Changes from v1

| v1                                | Here                       | Why                                  |
| --------------------------------- | -------------------------- | ------------------------------------ |
| `id` = TMDB id                    | own `id` + `tmdb_key`      | collision bug, non-TMDB items (§9.3) |
| `added_at` doubles as watch date  | `added_at` + `watch` table | two different facts                  |
| `unwatched_seasons`               | per-episode `watch` rows   | you asked for episode tracking       |
| status: watched/watchlist/dropped | + `watching`               | shows need an in-progress state      |
| meta keyed by item id             | keyed by `tmdb_key`        | cache independent of your library    |
| meta stored overview etc.         | detail never stored        | R3                                   |
| `backfill --refresh` = everything | `refreshed_at` per row     | films never change (§7)              |

Migration note: v1's `added_at` values move to `item.added_at` unchanged and are **not** copied
into `watch.watched_on`. You don't know those dates. Inventing them is exactly the failure v1's
CLAUDE.md warns about.

---

## 13. Still open

1. **Unmarking a rewatched episode** deletes every row for it, not just the latest. Simplest
   behaviour; revisit only if per-episode rewatch history turns out to matter.
2. **`note` on both `item` and `watch`** — item-level for "what I think of this", watch-level
   for "this particular viewing". Both is expressive and slightly redundant. Keeping both.
3. **Streaming availability** — region-scoped, changes weekly. If wanted, it's a live-only call
   with a short TTL, never a table.
4. **Custom ordered lists** — tags cover unordered grouping. Add `list` / `list_item(position)`
   only if ordering actually matters.
