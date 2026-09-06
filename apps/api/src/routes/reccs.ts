import { and, desc, eq, gte, isNotNull, or } from "drizzle-orm";
import { Hono, type Context } from "hono";
import type { ReccRow, SearchResult } from "@reelm/shared";

import { db } from "@/db";
import { ownerId } from "@/lib/owner";
import type { App } from "@/lib/session";
import { items } from "@/schema";
import {
  cached,
  fetchTmdb,
  parseKey,
  toResult,
  toResults,
  type Kind,
  type TmdbSearchPage,
} from "@/lib/tmdb";

const app = new Hono<App>();

const DEFAULT_ROWS = 3;
const MAX_ROWS = 5;
/** A shelf scrolls, but nobody scrolls forever. */
const PER_ROW = 12;
/** Below this there is nothing to learn from, and a guess dressed as taste is worse than none. */
const MIN_SEEDS = 1;
/** What counts as loved. A 7 is "fine", and reccs built off "fine" are how you get sludge. */
const LOVED = 8;

const DAY = 86_400;
const MONTH = 30 * DAY;

/**
 * Shelves of titles you don't have, one per thing of yours they came from.
 *
 * The engine is TMDB's, not ours: `/recommendations` is already built from what people
 * who liked a title went on to like, which beats anything a genre-overlap score would
 * produce off the columns we store. Our whole job is choosing the seeds, subtracting what
 * you already archived, and saying which seed each shelf answers.
 *
 * Per request rather than a nightly job: the expensive part is the TMDB call, it is
 * public data, and it caches at the edge for a month. What is left is two D1 reads and a
 * `Set` lookup per candidate.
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
      // Score first so a 10 seeds a shelf ahead of a bare thumbs-up, then recency, so the
      // shelves move as you watch things rather than being the same three forever.
      .orderBy(desc(items.score), desc(items.addedAt), desc(items.id))
      .limit(rows),
    database
      .select({ tmdbKey: items.tmdbKey })
      .from(items)
      .where(and(eq(items.userId, owner), isNotNull(items.tmdbKey))),
  ]);

  // Yours are subtracted from every shelf, seeds included: a recc you have already
  // archived is not a recc, it is a reminder.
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
        // Recommendations for a film are films, so the kind comes from the seed rather
        // than from a `media_type` this endpoint does not always send.
        titles: keep((page?.results ?? []).map((r) => toResult(kind as Kind, r))),
      };
    }),
  );

  // A seed TMDB knows nothing about, or one whose every recc you own, leaves an empty
  // shelf. Drop it rather than render a heading over nothing.
  const filled = shelves.filter((shelf) => shelf.titles.length > 0);
  return c.json(filled.length ? filled : await popular(c, keep));
});

/**
 * The fallback, for an archive with nothing loved in it yet and for the day TMDB has
 * nothing to say about any of your seeds.
 *
 * It is labelled as what it is on the web side. Calling a trending list personal is the
 * fastest way to stop being believed about the shelves that are.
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

export default app;
