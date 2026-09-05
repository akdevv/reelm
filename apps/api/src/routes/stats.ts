import { STATUSES, type Stats, type Status } from "@reelm/shared";
import { and, eq } from "drizzle-orm";
import { Hono } from "hono";

import { db } from "@/db";
import { ownerId } from "@/lib/owner";
import type { App } from "@/lib/session";
import { seenBySeason, watchedMinutes } from "@/lib/minutes";
import { items, meta, metaGenres, metaSeasons, watches } from "@/schema";

const app = new Hono<App>();

/** One 10/10 title is a fluke, not a favourite genre. */
const GENRE_FLOOR = 3;
const TOP_N = 8;

const avg = (ns: number[]) => (ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : null);

/** Folded in JS: at a few hundred titles that beats a dozen GROUP BYs. */
app.get("/", async (c) => {
  const status = c.req.query("status") ?? "watched";
  if (status !== "all" && !STATUSES.includes(status as Status))
    return c.json({ error: "invalid status" }, 400);

  const database = db(c.env.DB);
  const owner = ownerId(c);
  const [rows, logged, genres, seasons] = await Promise.all([
    database
      .select({ item: items, meta })
      .from(items)
      .leftJoin(meta, eq(items.tmdbKey, meta.tmdbKey))
      .where(
        and(
          eq(items.userId, owner),
          status === "all" ? undefined : eq(items.status, status as Status),
        ),
      ),
    // Joined rather than read whole: another account's history must not reach the fold.
    database
      .select({ itemId: watches.itemId, season: watches.season, episode: watches.episode })
      .from(watches)
      .innerJoin(items, eq(watches.itemId, items.id))
      .where(eq(items.userId, owner)),
    database.select().from(metaGenres),
    database.select().from(metaSeasons),
  ]);

  const seasonsOf = new Map<string, typeof seasons>();
  for (const s of seasons) seasonsOf.set(s.tmdbKey, [...(seasonsOf.get(s.tmdbKey) ?? []), s]);

  const genresOf = new Map<string, string[]>();
  for (const g of genres) genresOf.set(g.tmdbKey, [...(genresOf.get(g.tmdbKey) ?? []), g.genre]);

  const watchesOf = new Map<number, typeof logged>();
  for (const w of logged) watchesOf.set(w.itemId, [...(watchesOf.get(w.itemId) ?? []), w]);

  const titles = rows.map(({ item, meta: m }) => {
    const seen = seenBySeason(watchesOf.get(item.id) ?? []);
    return {
      id: item.id,
      title: item.title,
      year: item.year,
      type: item.type,
      score: item.score,
      liked: item.liked,
      episodes: [...seen.values()].reduce((a, b) => a + b, 0),
      genres: item.tmdbKey ? (genresOf.get(item.tmdbKey) ?? []) : [],
      minutes: watchedMinutes(
        { type: item.type, status: item.status, runtime: m?.runtime ?? null },
        item.tmdbKey ? (seasonsOf.get(item.tmdbKey) ?? []) : [],
        seen,
      ),
    };
  });

  const films = titles.filter((t) => t.type === "film");
  const shows = titles.filter((t) => t.type === "show");
  const rated = titles.filter((t) => t.score !== null);
  const sum = (list: typeof titles) => list.reduce((n, t) => n + t.minutes, 0);

  const byGenre = new Map<string, { minutes: number; count: number; scores: number[] }>();
  for (const t of titles) {
    for (const genre of t.genres) {
      const g = byGenre.get(genre) ?? { minutes: 0, count: 0, scores: [] };
      g.minutes += t.minutes;
      g.count++;
      if (t.score !== null) g.scores.push(t.score);
      byGenre.set(genre, g);
    }
  }

  const decades = new Map<number, number>();
  for (const t of titles) {
    if (t.year)
      decades.set(
        Math.floor(t.year / 10) * 10,
        (decades.get(Math.floor(t.year / 10) * 10) ?? 0) + 1,
      );
  }

  const body: Stats = {
    status: status as Status | "all",
    counts: {
      items: titles.length,
      films: films.length,
      shows: shows.length,
      episodes: shows.reduce((n, t) => n + t.episodes, 0),
      rated: rated.length,
      liked: titles.filter((t) => t.liked === true).length,
      disliked: titles.filter((t) => t.liked === false).length,
    },
    minutes: { total: sum(titles), films: sum(films), shows: sum(shows) },
    averageScore: avg(rated.map((t) => t.score as number)),
    scoreSpread: Array.from(
      { length: 10 },
      (_, i) => rated.filter((t) => t.score === i + 1).length,
    ),
    genres: [...byGenre]
      .map(([genre, g]) => ({
        genre,
        minutes: g.minutes,
        count: g.count,
        averageScore: g.scores.length >= GENRE_FLOOR ? avg(g.scores) : null,
      }))
      .sort((a, b) => b.minutes - a.minutes),
    decades: [...decades]
      .map(([decade, count]) => ({ decade, count }))
      .sort((a, b) => a.decade - b.decade),
    topRated: rated
      .sort((a, b) => (b.score as number) - (a.score as number) || (b.year ?? 0) - (a.year ?? 0))
      .slice(0, TOP_N)
      .map((t) => ({ id: t.id, title: t.title, year: t.year, score: t.score as number })),
    topByMinutes: [...titles]
      .sort((a, b) => b.minutes - a.minutes)
      .slice(0, TOP_N)
      .map((t) => ({ id: t.id, title: t.title, minutes: t.minutes })),
  };

  return c.json(body);
});

export default app;
