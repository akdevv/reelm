import { and, avg, countDistinct, desc, eq, gte, inArray, isNotNull, max, or } from "drizzle-orm";
import { Hono, type Context } from "hono";
import type { FriendRecc, ReccRow, ReccSearch, SearchResult } from "@reelm/shared";

import { db } from "@/db";
import { ownerId } from "@/lib/owner";
import type { App } from "@/lib/session";
import { items, meta, metaGenres } from "@/schema";
import { otherId, rowsFor } from "@/lib/friends";
import { rateLimit } from "@/lib/limit";
import { GENRE_IDS, readMoods, stripLike, type Mood } from "@/lib/moods";
import {
  cached,
  fetchTmdb,
  parseKey,
  toResult,
  toResults,
  type Kind,
  type TmdbSearchPage,
  type TmdbSearchResult,
} from "@/lib/tmdb";

const app = new Hono<App>();

const DEFAULT_ROWS = 3;
const MAX_ROWS = 5;
const PER_ROW = 12;
const MIN_SEEDS = 1;
/** What counts as loved. Reccs built from a 7 ("fine") are weak. */
const LOVED = 8;

const DAY = 86_400;
const MONTH = 30 * DAY;

/**
 * Shelves of titles you don't have, one per loved title of yours.
 * TMDB's /recommendations does the matching; we pick the seeds and remove what you own.
 * TMDB answers are cached at the edge for a month, so this runs per request.
 */
app.get("/", async (c) => {
  const rows = Number(c.req.query("rows") ?? DEFAULT_ROWS);
  if (!Number.isInteger(rows) || rows < 1 || rows > MAX_ROWS)
    return c.json({ error: `rows must be 1-${MAX_ROWS}` }, 400);

  const database = db(c.env.DB);
  const owner = ownerId(c);

  const [seeds, owned] = await Promise.all([
    database
      .select({ id: items.id, title: items.title, tmdbKey: items.tmdbKey })
      .from(items)
      .where(
        and(
          eq(items.userId, owner),
          eq(items.status, "watched"),
          isNotNull(items.tmdbKey),
          or(eq(items.liked, true), gte(items.score, LOVED)),
        ),
      )
      // Score first, then recency, so the shelves change as you watch.
      .orderBy(desc(items.score), desc(items.addedAt), desc(items.id))
      .limit(rows),
    database
      .select({ tmdbKey: items.tmdbKey })
      .from(items)
      .where(and(eq(items.userId, owner), isNotNull(items.tmdbKey))),
  ]);

  // Remove titles you already have from every shelf.
  const have = new Set(owned.map((row) => row.tmdbKey!));
  const keep = (list: SearchResult[]) => list.filter((r) => !have.has(r.tmdbKey)).slice(0, PER_ROW);

  if (seeds.length < MIN_SEEDS) return c.json(await popular(c, keep));

  const shelves = await Promise.all(
    seeds.map(async (seed): Promise<ReccRow> => {
      const parsed = parseKey(seed.tmdbKey!);
      if (!parsed) return { seed: { id: seed.id, title: seed.title }, titles: [] };

      const [kind, id] = parsed;
      const page = await cached<TmdbSearchPage>(c, `recs/${kind}/${id}`, MONTH, () =>
        fetchTmdb<TmdbSearchPage>(c.env.TMDB_API_KEY, `/${kind}/${id}/recommendations?`),
      );

      return {
        seed: { id: seed.id, title: seed.title },
        // Take the kind from the seed; this endpoint doesn't always send `media_type`.
        titles: keep((page?.results ?? []).map((r) => toResult(kind as Kind, r))),
      };
    }),
  );

  const filled = shelves.filter((shelf) => shelf.titles.length > 0);
  return c.json(filled.length ? filled : await popular(c, keep));
});

/**
 * The fallback when nothing is loved yet, or TMDB has nothing for your seeds.
 * The web labels it as trending, not personal.
 */
async function popular(
  c: Context<App>,
  keep: (list: SearchResult[]) => SearchResult[],
): Promise<ReccRow[]> {
  const page = await cached<TmdbSearchPage>(c, "trending/week", DAY, () =>
    fetchTmdb<TmdbSearchPage>(c.env.TMDB_API_KEY, "/trending/all/week?"),
  );
  const titles = keep(toResults(page ?? {}));
  return titles.length ? [{ seed: null, titles }] : [];
}

const FRIEND_RECCS = 20;

/**
 * Titles your friends loved (8+ or liked) that you don't have.
 * Ranked by how many friends loved it, then their average score.
 */
app.get("/friends", async (c) => {
  const database = db(c.env.DB);
  const me = ownerId(c);
  const friendIds = (await rowsFor(database, me))
    .filter((row) => row.status === "accepted")
    .map((row) => otherId(row, me));
  if (!friendIds.length) return c.json([] as FriendRecc[]);

  const [loved, owned] = await Promise.all([
    database
      .select({
        tmdbKey: items.tmdbKey,
        type: items.type,
        title: max(items.title),
        year: max(items.year),
        posterPath: max(meta.posterPath),
        voteAverage: max(meta.voteAverage),
        lovedBy: countDistinct(items.userId),
        avgScore: avg(items.score),
      })
      .from(items)
      .leftJoin(meta, eq(meta.tmdbKey, items.tmdbKey))
      .where(
        and(
          inArray(items.userId, friendIds),
          isNotNull(items.tmdbKey),
          eq(items.status, "watched"),
          or(eq(items.liked, true), gte(items.score, LOVED)),
        ),
      )
      .groupBy(items.tmdbKey, items.type)
      .orderBy(desc(countDistinct(items.userId)), desc(avg(items.score)))
      .limit(FRIEND_RECCS * 4),
    database
      .select({ tmdbKey: items.tmdbKey })
      .from(items)
      .where(and(eq(items.userId, me), isNotNull(items.tmdbKey))),
  ]);

  const have = new Set(owned.map((row) => row.tmdbKey));
  const out: FriendRecc[] = loved
    .filter((row) => !have.has(row.tmdbKey))
    .slice(0, FRIEND_RECCS)
    .map((row) => ({
      tmdbKey: row.tmdbKey!,
      type: row.type,
      title: row.title ?? "Untitled",
      year: row.year,
      posterPath: row.posterPath,
      voteAverage: row.voteAverage,
      lovedBy: row.lovedBy,
    }));
  return c.json(out);
});

const SEARCH_RESULTS = 20;
const MIN_VOTES = 200;
/** A title's first keywords say the most about it. */
const SEED_KEYWORDS = 8;

/**
 * Your taste as genre weights: the share of your loved titles with each genre. One query, no TMDB calls.
 */
async function tasteOf(c: Context<App>) {
  const rows = await db(c.env.DB)
    .select({ tmdbKey: items.tmdbKey, genre: metaGenres.genre })
    .from(items)
    .innerJoin(metaGenres, eq(metaGenres.tmdbKey, items.tmdbKey))
    .where(
      and(
        eq(items.userId, ownerId(c)),
        eq(items.status, "watched"),
        or(eq(items.liked, true), gte(items.score, LOVED)),
      ),
    );
  const titles = new Set(rows.map((r) => r.tmdbKey)).size;
  const weight = new Map<number, number>();
  for (const { genre } of rows)
    for (const id of GENRE_IDS[genre] ?? []) weight.set(id, (weight.get(id) ?? 0) + 1 / titles);
  // 0 to 1: how much of what you love shares this title's genres.
  return (genres: number[] = []) =>
    genres.length ? genres.reduce((sum, id) => sum + (weight.get(id) ?? 0), 0) / genres.length : 0;
}

/** 0 to 1. A 7.5 with 3,000 votes beats a 9.2 with 11. */
const quality = (r: TmdbSearchResult) =>
  ((r.vote_average ?? 0) / 10) * Math.min(1, Math.log10((r.vote_count ?? 0) + 1) / 3);

const overlap = (a: number[] = [], b: number[] = []) => {
  const union = new Set([...a, ...b]).size;
  return union ? a.filter((id) => b.includes(id)).length / union : 0;
};

const tmdb = (c: Context<App>, key: string, ttl: number, path: string) =>
  cached<TmdbSearchPage>(c, key, ttl, () => fetchTmdb<TmdbSearchPage>(c.env.TMDB_API_KEY, path));

/**
 * One search box, two meanings. "crime thriller" is a mood: discover by genre.
 * "something like Walter Mitty" is a title: its recommendations plus similar titles.
 * Ranked by fit, quality and your favourite genres. Titles you own are removed.
 */
app.get("/search", rateLimit("SEARCH_LIMIT"), async (c) => {
  const q = (c.req.query("q") ?? "").trim();
  if (q.length < 2 || q.length > 100) return c.json({ error: "q must be 2-100 characters" }, 400);

  const database = db(c.env.DB);
  const [taste, owned] = await Promise.all([
    tasteOf(c),
    database
      .select({ tmdbKey: items.tmdbKey })
      .from(items)
      .where(and(eq(items.userId, ownerId(c)), isNotNull(items.tmdbKey))),
  ]);
  const have = new Set(owned.map((row) => row.tmdbKey));

  const scored = new Map<string, { result: SearchResult; score: number }>();
  const add = (kind: Kind, r: TmdbSearchResult, score: number) => {
    const result = toResult(kind, r);
    if (have.has(result.tmdbKey)) return;
    const prev = scored.get(result.tmdbKey);
    scored.set(result.tmdbKey, { result, score: (prev?.score ?? 0) + score });
  };
  const ranked = () =>
    [...scored.values()]
      .sort((a, b) => b.score - a.score)
      .slice(0, SEARCH_RESULTS)
      .map((s) => s.result);

  const moods = readMoods(q);
  if (moods) {
    await Promise.all(
      (["movie", "tv"] as const).map(async (kind) => {
        const wanted = moods.map((m) => m[kind]).filter((ids) => ids.length);
        const language = moods.find((m) => m.language)?.language;
        // Skip a mood with no genre on this side ("horror" has none for shows), unless a language alone is enough ("bollywood").
        if (
          wanted.length < moods.filter((m) => !m.language).length ||
          (!wanted.length && !language)
        )
          return;
        const genres = [...new Set(wanted.flat())];
        const path =
          `/discover/${kind}?sort_by=popularity.desc&vote_count.gte=100&include_adult=false` +
          (genres.length ? `&with_genres=${genres.join("|")}` : "") +
          (language ? `&with_original_language=${language}` : "");
        const page = await tmdb(
          c,
          `discover/${kind}/${genres.join("-")}/${language ?? ""}`,
          DAY,
          path,
        );
        for (const r of page?.results ?? []) {
          // Share of the asked-for moods this title matches.
          const fit = wanted.filter((ids) => ids.some((id) => r.genre_ids?.includes(id))).length;
          add(
            kind,
            r,
            2 * (wanted.length ? fit / wanted.length : 1) + quality(r) + 0.5 * taste(r.genre_ids),
          );
        }
      }),
    );
    const body: ReccSearch = {
      mode: "mood",
      matched: moods.map((m: Mood) => m.label),
      seed: null,
      titles: ranked(),
    };
    return c.json(body);
  }

  const term = stripLike(q);
  const found = await tmdb(
    c,
    `find/${encodeURIComponent(term.toLowerCase())}`,
    DAY,
    `/search/multi?query=${encodeURIComponent(term)}&include_adult=false`,
  );
  const hit = (found?.results ?? []).find((r) => r.media_type === "movie" || r.media_type === "tv");
  if (!hit) {
    const body: ReccSearch = { mode: "like", matched: [], seed: null, titles: [] };
    return c.json(body);
  }

  const kind = hit.media_type as Kind;
  const seedKey = `${kind}:${hit.id}`;
  const keywords = await cached<{ id: number }[]>(
    c,
    `keywords/${kind}/${hit.id}`,
    MONTH,
    async () => {
      const d = await fetchTmdb<{ keywords?: { id: number }[]; results?: { id: number }[] }>(
        c.env.TMDB_API_KEY,
        `/${kind}/${hit.id}/keywords?`,
      );
      return d ? (d.keywords ?? d.results ?? []) : null;
    },
  );
  const kw = (keywords ?? []).slice(0, SEED_KEYWORDS).map((k) => k.id);
  const genres = (hit.genre_ids ?? []).slice(0, 2);

  const [recs, recs2, sharing, similar] = await Promise.all([
    tmdb(c, `recs/${kind}/${hit.id}`, MONTH, `/${kind}/${hit.id}/recommendations?`),
    tmdb(c, `recs2/${kind}/${hit.id}`, MONTH, `/${kind}/${hit.id}/recommendations?page=2`),
    // Titles sharing the seed's keywords and genres, which recommendations often miss.
    kw.length
      ? tmdb(
          c,
          `sharing/${kind}/${hit.id}`,
          MONTH,
          `/discover/${kind}?sort_by=vote_count.desc&include_adult=false&with_keywords=${kw.join("|")}&with_genres=${genres.join(",")}`,
        )
      : Promise.resolve(null),
    tmdb(c, `similar/${kind}/${hit.id}`, MONTH, `/${kind}/${hit.id}/similar?`),
  ]);

  // Score each candidate once, even if it's in several lists. Higher up a list counts for more.
  const pool = new Map<number, { r: TmdbSearchResult; from: number }>();
  const fromList = (list: TmdbSearchResult[] | undefined, weight: number, offset = 0) =>
    (list ?? []).forEach((r, i) => {
      if (`${kind}:${r.id}` === seedKey) return;
      const prev = pool.get(r.id);
      pool.set(r.id, { r, from: (prev?.from ?? 0) + weight * (1 - (i + offset) / 50) });
    });
  // Recommendations count most, shared keywords next. TMDB's "similar" is noisy, so it only nudges.
  fromList(recs?.results, 2);
  fromList(recs2?.results, 2, 20);
  fromList(sharing?.results, 1.5);
  fromList(similar?.results, 0.5);

  for (const { r, from } of pool.values()) {
    // Ratings with this few votes are unreliable.
    if ((r.vote_count ?? 0) < MIN_VOTES) continue;
    add(
      kind,
      r,
      from + overlap(r.genre_ids, hit.genre_ids) + 2 * quality(r) + 0.5 * taste(r.genre_ids),
    );
  }

  const body: ReccSearch = {
    mode: "like",
    matched: [],
    seed: toResult(kind, hit),
    titles: ranked(),
  };
  return c.json(body);
});

export default app;
