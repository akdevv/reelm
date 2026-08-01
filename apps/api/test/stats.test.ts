import { beforeEach, describe, expect, it } from "vitest";

import { api, get, reset, seed } from "./helpers";

/** Five watched films over three genres, one part-watched show, one watchlist entry. */
const library = () =>
  seed(
    [
      {
        title: "A",
        tmdbKey: "movie:1",
        year: 2011,
        score: 8,
        liked: true,
        watches: [[null, null]],
      },
      {
        title: "B",
        tmdbKey: "movie:2",
        year: 2012,
        score: 6,
        liked: true,
        watches: [[null, null]],
      },
      {
        title: "C",
        tmdbKey: "movie:3",
        year: 2013,
        score: 10,
        liked: false,
        watches: [[null, null]],
      },
      { title: "D", tmdbKey: "movie:4", year: 1994, score: 8, watches: [[null, null]] },
      { title: "E", tmdbKey: "movie:5", year: 1995, watches: [[null, null]] },
      {
        title: "Show",
        tmdbKey: "tv:6",
        type: "show",
        year: 2022,
        score: 7,
        watches: [
          [1, 1],
          [1, 2],
        ],
      },
      { title: "Later", year: 2024, status: "watchlist", score: 9 },
    ],
    [
      { tmdbKey: "movie:1", runtime: 100, genres: ["Drama", "Action"] },
      { tmdbKey: "movie:2", runtime: 100, genres: ["Drama"] },
      { tmdbKey: "movie:3", runtime: 200, genres: ["Drama"] },
      { tmdbKey: "movie:4", runtime: 50, genres: ["Action"] },
      { tmdbKey: "movie:5", runtime: 50, genres: ["Horror"] },
      { tmdbKey: "tv:6", runtime: 50, seasonRows: [[1, 4, 200]] },
    ],
  );

beforeEach(library);

describe("GET /api/stats", () => {
  it("defaults to the watched scope", async () => {
    const s = await get("/api/stats");
    expect(s.status).toBe("watched");
    expect(s.counts.items).toBe(6);
  });

  it("splits films from shows", async () => {
    const s = await get("/api/stats");
    expect(s.counts).toMatchObject({ films: 5, shows: 1 });
  });

  it("totals minutes and splits them by kind", async () => {
    const s = await get("/api/stats");
    // Films 100+100+200+50+50 = 500; the show is 2 of 4 episodes at 200 = 100.
    expect(s.minutes).toEqual({ total: 600, films: 500, shows: 100 });
  });

  it("counts episodes watched, not episodes that exist", async () => {
    expect((await get("/api/stats")).counts.episodes).toBe(2);
  });

  it("averages only the rated titles", async () => {
    const s = await get("/api/stats");
    expect(s.counts.rated).toBe(5);
    expect(s.averageScore).toBeCloseTo((8 + 6 + 10 + 8 + 7) / 5, 5);
  });

  it("counts liked and disliked separately from unrated", async () => {
    expect((await get("/api/stats")).counts).toMatchObject({ liked: 2, disliked: 1 });
  });

  it("indexes the score spread from 1, not 0", async () => {
    const spread = (await get("/api/stats")).scoreSpread;
    expect(spread).toHaveLength(10);
    expect(spread[7]).toBe(2); // two 8s
    expect(spread[9]).toBe(1); // one 10
    expect(spread[0]).toBe(0);
  });

  it("ranks genres by time watched", async () => {
    const [top] = (await get("/api/stats")).genres;
    expect(top.genre).toBe("Drama");
    expect(top.minutes).toBe(400);
    expect(top.count).toBe(3);
  });

  it("withholds an average score from genres below the floor of three", async () => {
    const genres = (await get("/api/stats")).genres;
    const byName = Object.fromEntries(genres.map((g: any) => [g.genre, g]));
    expect(byName.Drama.averageScore).toBeCloseTo(8, 5); // 3 rated -> qualifies
    expect(byName.Action.averageScore).toBeNull(); // 2 rated -> a fluke
    expect(byName.Horror.averageScore).toBeNull();
  });

  it("buckets releases by decade, ascending", async () => {
    expect((await get("/api/stats")).decades).toEqual([
      { decade: 1990, count: 2 },
      { decade: 2010, count: 3 },
      { decade: 2020, count: 1 },
    ]);
  });

  it("ranks top titles by score, breaking ties on the newer release", async () => {
    const top = (await get("/api/stats")).topRated;
    expect(top[0]).toMatchObject({ title: "C", score: 10 });
    expect(top.slice(1, 3).map((t: any) => t.title)).toEqual(["A", "D"]);
  });

  it("ranks top titles by time watched", async () => {
    expect((await get("/api/stats")).topByMinutes[0]).toMatchObject({ title: "C", minutes: 200 });
  });

  it("scopes to the watchlist", async () => {
    const s = await get("/api/stats?status=watchlist");
    expect(s.counts.items).toBe(1);
    // Time you have not spent yet is not time watched.
    expect(s.minutes.total).toBe(0);
  });

  it("scopes to everything", async () => {
    expect((await get("/api/stats?status=all")).counts.items).toBe(7);
  });

  it("rejects an unknown status", async () => {
    expect((await api("/api/stats?status=nope")).status).toBe(400);
  });

  it("survives an empty library", async () => {
    await reset();
    const s = await get("/api/stats");
    expect(s.counts.items).toBe(0);
    expect(s.averageScore).toBeNull();
    expect(s.minutes.total).toBe(0);
    expect(s.topByMinutes).toEqual([]);
    expect(s.genres).toEqual([]);
    expect(s.scoreSpread).toEqual(Array(10).fill(0));
  });
});
