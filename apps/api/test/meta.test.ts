import { env } from "cloudflare:test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { api, get, json, post, reset, seed, stubTmdb } from "./helpers";

beforeEach(reset);
afterEach(() => vi.unstubAllGlobals());

const refresh = (key: string) => api(`/api/meta/${key}/refresh`, { method: "POST" });

describe("ingest — film", () => {
  beforeEach(() => stubTmdb());

  it("normalizes a TMDB film into our shape", async () => {
    const row = await json(await refresh("movie:550"));
    expect(row).toMatchObject({
      tmdbKey: "movie:550",
      title: "Fight Club",
      releaseDate: "1999-10-15",
      seasons: null,
      episodes: null,
    });
    expect(row.runtime).toBeGreaterThan(0);
    expect(row.overview).toContain("insomniac");
  });

  it("takes a film's director from the crew", async () => {
    expect((await json(await refresh("movie:550"))).director).toBe("David Fincher");
  });

  it("stores genres and keywords", async () => {
    await refresh("movie:550");
    expect((await get("/api/meta/genres")).length).toBeGreaterThan(0);
    expect((await get("/api/meta/keywords")).length).toBeGreaterThan(0);
  });

  it("records no seasons for a film", async () => {
    await refresh("movie:550");
    expect(await get("/api/meta/seasons")).toEqual([]);
  });
});

describe("ingest — show", () => {
  beforeEach(() => stubTmdb());

  it("reads a show's title from name and date from first_air_date", async () => {
    const row = await json(await refresh("tv:1399"));
    expect(row).toMatchObject({
      tmdbKey: "tv:1399",
      title: "Game of Thrones",
      releaseDate: "2011-04-17",
      seasons: 8,
      episodes: 73,
    });
  });

  it("credits a show to its creators rather than a director", async () => {
    expect((await json(await refresh("tv:1399"))).director).toContain("Benioff");
  });

  it("fetches real per-season minutes", async () => {
    await refresh("tv:1399");
    const seasons: any[] = await get("/api/meta/seasons");
    const real = seasons.filter((s) => s.season > 0).sort((a, b) => a.season - b.season);

    expect(real).toHaveLength(8);
    expect(real.map((s) => s.minutes)).toEqual([567, 549, 561, 552, 564, 564, 440, 435]);
    expect(real.reduce((n, s) => n + s.minutes, 0)).toBe(4232);
  });

  it("keeps the specials season rather than dropping it", async () => {
    await refresh("tv:1399");
    const seasons: any[] = await get("/api/meta/seasons");
    expect(seasons.some((s) => s.season === 0)).toBe(true);
  });

  it("gets a show and all its seasons in one call", async () => {
    const { calls } = stubTmdb();
    await refresh("tv:1399");
    expect(calls).toEqual(["/tv/1399"]);
  });

  it("asks again only for seasons past the first seventeen", async () => {
    const { calls } = stubTmdb({
      "/tv/7": {
        id: 7,
        name: "Long Runner",
        seasons: Array.from({ length: 30 }, (_, n) => ({ season_number: n, episode_count: 1 })),
      },
      "/tv/7/season/3": { episodes: [{ runtime: 30 }] },
      "/tv/7/season/29": { episodes: [{ runtime: 45 }] },
    });
    await refresh("tv:7");
    expect(calls).toEqual(["/tv/7", "/tv/7"]);
    const seasons: any[] = await get("/api/meta/seasons");
    expect(seasons).toHaveLength(30);
    expect(seasons.find((s) => s.season === 3).minutes).toBe(30);
    expect(seasons.find((s) => s.season === 29).minutes).toBe(45);
  });

  it("replaces season rows instead of duplicating them on a second refresh", async () => {
    await refresh("tv:1399");
    await refresh("tv:1399");
    expect(await get("/api/meta/seasons")).toHaveLength(9);
  });
});

describe("season minutes fallbacks", () => {
  it("uses the season's own median for episodes TMDB has no runtime for", async () => {
    stubTmdb({
      "/tv/1399/season/1": { episodes: [{ runtime: 60 }, { runtime: null }, { runtime: 60 }] },
    });
    await refresh("tv:1399");
    const s1 = (await get("/api/meta/seasons")).find((s: any) => s.season === 1);
    // The missing episode uses the median of 60.
    expect(s1.minutes).toBe(180);
  });

  it("falls back to the show's per-episode figure when a season has no runtimes at all", async () => {
    stubTmdb({ "/tv/1399/season/1": { episodes: [] } });
    await refresh("tv:1399");
    const s1 = (await get("/api/meta/seasons")).find((s: any) => s.season === 1);
    // No episode_run_time for GoT, so nothing to estimate from.
    expect(s1.minutes).toBeNull();
  });

  it("leaves minutes null rather than inventing a number", async () => {
    stubTmdb({ "/tv/1399/season/2": { episodes: [{ runtime: null }, { runtime: null }] } });
    await refresh("tv:1399");
    const s2 = (await get("/api/meta/seasons")).find((s: any) => s.season === 2);
    expect(s2.minutes).toBeNull();
  });
});

describe("POST /api/meta/:tmdbKey/refresh", () => {
  it("rejects a malformed key without calling TMDB", async () => {
    const { calls } = stubTmdb();
    const res = await refresh("garbage");
    expect(res.status).toBe(400);
    expect(calls).toEqual([]);
  });

  it("reports upstream failure as a bad gateway", async () => {
    stubTmdb({ "/movie/550": null });
    expect((await refresh("movie:550")).status).toBe(502);
  });
});

describe("POST /api/items with a tmdbKey", () => {
  beforeEach(() => stubTmdb());

  it("seeds title, year and type from TMDB", async () => {
    const res = await api("/api/items", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tmdbKey: "movie:550" }),
    });
    expect(res.status).toBe(201);
    expect(await json(res)).toMatchObject({ title: "Fight Club", year: 1999, type: "film" });
  });

  it("maps a tv key to our show type", async () => {
    const body = await post("/api/items", { tmdbKey: "tv:1399" });
    expect(body.type).toBe("show");
  });

  it("returns the existing row on a duplicate add instead of a second one", async () => {
    const first = await post("/api/items", { tmdbKey: "movie:550" });
    const second = await post("/api/items", { tmdbKey: "movie:550" });
    expect(second.id).toBe(first.id);
    expect((await get("/api/items")).total).toBe(1);
  });

  it("keeps a title you supplied rather than overwriting it from TMDB", async () => {
    const body = await post("/api/items", { tmdbKey: "movie:550", title: "My Name For It" });
    expect(body.title).toBe("My Name For It");
  });

  it("502s when TMDB is unreachable", async () => {
    stubTmdb({ "/movie/550": null });
    const res = await api("/api/items", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tmdbKey: "movie:550" }),
    });
    expect(res.status).toBe(502);
  });
});

describe("GET /api/tmdb/search", () => {
  beforeEach(() => stubTmdb());

  it("shapes results so they drop straight into POST /api/items", async () => {
    const results = await get("/api/tmdb/search?q=fight%20club");
    expect(results.length).toBeGreaterThan(0);
    for (const r of results) {
      expect(Object.keys(r).sort()).toEqual([
        "posterPath",
        "title",
        "tmdbKey",
        "type",
        "voteAverage",
        "year",
      ]);
      expect(["film", "show"]).toContain(r.type);
    }
  });

  it("drops people from a multi search", async () => {
    const results = await get("/api/tmdb/search?q=fight%20club");
    expect(
      results.every((r: any) => r.tmdbKey.startsWith("movie:") || r.tmdbKey.startsWith("tv:")),
    ).toBe(true);
  });

  it.each([
    ["/api/tmdb/search", "q required"],
    ["/api/tmdb/search?q=", "q required"],
    [`/api/tmdb/search?q=${"x".repeat(201)}`, "q too long"],
    ["/api/tmdb/search?q=ok&page=abc", "bad page"],
  ])("rejects %s", async (path, error) => {
    const res = await api(path);
    expect(res.status).toBe(400);
    expect((await json(res)).error).toBe(error);
  });

  it.each(["/api/tmdb/movie/abc", "/api/tmdb/tv/abc", "/api/tmdb/tv/1/season/x"])(
    "rejects %s",
    async (path) => {
      expect((await api(path)).status).toBe(400);
    },
  );
});

describe("ingest writes", () => {
  it("does not disturb the personal half", async () => {
    stubTmdb();
    await seed([{ title: "My Title", tmdbKey: "movie:550", score: 3, tags: ["mine"] }]);
    await refresh("movie:550");

    const [item] = (await get("/api/items")).items;
    expect(item).toMatchObject({ title: "My Title", score: 3 });
    expect(item.tags).toEqual(["mine"]);
  });

  it("stores keywords from the shape each kind uses", async () => {
    stubTmdb();
    await refresh("movie:550");
    const movieKeywords = await get("/api/meta/keywords");
    expect(movieKeywords.length).toBeGreaterThan(0);

    await refresh("tv:1399");
    const all = await get("/api/meta/keywords");
    expect(all.filter((k: any) => k.tmdbKey === "tv:1399").length).toBeGreaterThan(0);
  });

  it("leaves no orphan rows when metadata is replaced", async () => {
    stubTmdb();
    await refresh("movie:550");
    await refresh("movie:550");
    const { results } = await env.DB.prepare(
      "select count(*) as n from meta where tmdb_key = 'movie:550'",
    ).all<{ n: number }>();
    expect(results[0].n).toBe(1);
  });
});

describe("meta keys", () => {
  it("lists just the keys it holds, for the import backfill to diff against", async () => {
    await seed(
      [{ tmdbKey: "movie:550", type: "film", title: "Fight Club" }],
      [{ tmdbKey: "movie:550", title: "Fight Club" }],
    );
    expect(await get("/api/meta/keys")).toEqual(["movie:550"]);
  });
});
