import { beforeEach, describe, expect, it } from "vitest";

import { addItems, addUser, api, get, idOf, json, post, seed } from "./helpers";

/** Awkward on purpose: a lowercase title, two LIKE wildcards, one item with no metadata. */
const library = () =>
  seed(
    [
      { title: "aardvark", type: "show", status: "watched", score: 9, year: 2021 },
      { title: "50% Off", status: "watchlist", year: 2019 },
      {
        title: "Home Video",
        status: "watched",
        liked: false,
        score: 3,
        year: 2020,
        tags: ["rewatch"],
      },
      {
        title: "Logan",
        tmdbKey: "movie:1",
        status: "watched",
        liked: true,
        score: 9,
        year: 2017,
        tags: ["rewatch", "comfort"],
        watches: [[null, null]],
      },
      {
        title: "Severance",
        tmdbKey: "tv:2",
        type: "show",
        status: "watching",
        liked: true,
        score: 9,
        year: 2022,
        tags: ["hazy"],
        watches: [
          [1, 1],
          [1, 2],
        ],
      },
      { title: "Zulu", status: "dropped", score: 5, year: 1964 },
      { title: "Under_score", status: "watched", year: 2000 },
    ],
    [
      {
        tmdbKey: "movie:1",
        title: "Logan",
        posterPath: "/logan.jpg",
        runtime: 137,
        genres: ["Action", "Drama"],
      },
      {
        tmdbKey: "tv:2",
        title: "Severance",
        posterPath: "/sev.jpg",
        runtime: 50,
        seasons: 2,
        episodes: 19,
        genres: ["Drama"],
        seasonRows: [
          [1, 9, 450],
          [2, 10, 500],
        ],
      },
    ],
  );

const titles = async (query: string) =>
  (await get(`/api/items${query}`)).items.map((i: any) => i.title);

beforeEach(library);

describe("GET /api/items — pagination", () => {
  it("returns everything on one page by default", async () => {
    const page = await get("/api/items");
    expect(page.total).toBe(7);
    expect(page.items).toHaveLength(7);
    expect(page.page).toBe(1);
    expect(page.limit).toBe(24);
    expect(page.hasMore).toBe(false);
  });

  it("walks every row exactly once across pages", async () => {
    const seen: number[] = [];
    for (let page = 1; page <= 4; page++) {
      const body = await get(`/api/items?limit=2&page=${page}`);
      expect(body.total).toBe(7);
      seen.push(...body.items.map((i: any) => i.id));
    }
    expect(seen).toHaveLength(7);
    expect(new Set(seen).size).toBe(7);
  });

  it("reports hasMore only while pages remain", async () => {
    expect((await get("/api/items?limit=2&page=3")).hasMore).toBe(true);
    expect((await get("/api/items?limit=2&page=4")).hasMore).toBe(false);
  });

  it("returns an empty page past the end rather than erroring", async () => {
    const body = await get("/api/items?limit=2&page=99");
    expect(body.items).toEqual([]);
    expect(body.total).toBe(7);
    expect(body.hasMore).toBe(false);
  });

  it("keeps tied rows stable across pages instead of reshuffling", async () => {
    // Three titles score 9. Without a tie-break SQLite may reorder them per query.
    const seen: number[] = [];
    for (let page = 1; page <= 4; page++) {
      const body = await get(`/api/items?sort=score&limit=2&page=${page}`);
      seen.push(...body.items.map((i: any) => i.id));
    }
    expect(new Set(seen).size).toBe(7);
  });
});

describe("GET /api/items — filters", () => {
  it("filters by status", async () => {
    expect((await titles("?status=watched")).sort()).toEqual([
      "Home Video",
      "Logan",
      "Under_score",
      "aardvark",
    ]);
  });

  it("filters by type", async () => {
    expect(await titles("?type=show")).toHaveLength(2);
    expect(await titles("?type=film")).toHaveLength(5);
  });

  it("separates liked, disliked and unrated", async () => {
    expect((await titles("?liked=true")).sort()).toEqual(["Logan", "Severance"]);
    expect(await titles("?liked=false")).toEqual(["Home Video"]);
    expect((await titles("?liked=none")).sort()).toEqual([
      "50% Off",
      "Under_score",
      "Zulu",
      "aardvark",
    ]);
  });

  it("filters by tag", async () => {
    expect((await titles("?tag=rewatch")).sort()).toEqual(["Home Video", "Logan"]);
  });

  it("filters by genre through the TMDB half", async () => {
    expect((await titles("?genre=Drama")).sort()).toEqual(["Logan", "Severance"]);
    expect(await titles("?genre=Action")).toEqual(["Logan"]);
  });

  it("excludes manual items from a genre filter — they have no metadata to match", async () => {
    expect(await titles("?genre=Nonexistent")).toEqual([]);
  });

  it("searches titles case-insensitively", async () => {
    expect(await titles("?q=vera")).toEqual(["Severance"]);
    expect(await titles("?q=SEVER")).toEqual(["Severance"]);
  });

  it("treats % in a search as a literal, not a wildcard", async () => {
    expect(await titles("?q=50%25")).toEqual(["50% Off"]);
    expect(await titles("?q=%25")).toEqual(["50% Off"]);
  });

  it("treats _ in a search as a literal, not a single-character wildcard", async () => {
    expect(await titles("?q=_")).toEqual(["Under_score"]);
    expect(await titles("?q=r_s")).toEqual(["Under_score"]);
  });

  it("ignores a blank search", async () => {
    expect(await titles("?q=%20")).toHaveLength(7);
  });

  it("ands filters together", async () => {
    expect((await titles("?type=film&status=watched&tag=rewatch")).sort()).toEqual([
      "Home Video",
      "Logan",
    ]);
  });

  it("counts the filtered set, not the whole library", async () => {
    expect((await get("/api/items?status=watched")).total).toBe(4);
  });
});

describe("GET /api/items — sorting", () => {
  it("sorts by recently added by default", async () => {
    expect((await titles(""))[0]).toBe("Under_score");
  });

  it("sorts titles case-insensitively", async () => {
    // A byte-wise sort would put every lowercase title after "Zulu".
    expect(await titles("?sort=title")).toEqual([
      "50% Off",
      "aardvark",
      "Home Video",
      "Logan",
      "Severance",
      "Under_score",
      "Zulu",
    ]);
  });

  it("sorts by score descending with unrated last", async () => {
    const list = await titles("?sort=score");
    expect(list.slice(0, 3).sort()).toEqual(["Logan", "Severance", "aardvark"]);
    expect(list.slice(-2).sort()).toEqual(["50% Off", "Under_score"]);
  });

  it("sorts by release year descending", async () => {
    expect((await titles("?sort=year"))[0]).toBe("Severance");
    expect((await titles("?sort=year")).at(-1)).toBe("Zulu");
  });
});

describe("GET /api/items — payload", () => {
  it("joins poster and runtime from the metadata half", async () => {
    const [logan] = (await get("/api/items?q=Logan")).items;
    expect(logan.posterPath).toBe("/logan.jpg");
    expect(logan.runtime).toBe(137);
  });

  it("leaves metadata null for a manual item instead of omitting the fields", async () => {
    const [manual] = (await get("/api/items?q=Under")).items;
    expect(manual).toMatchObject({ posterPath: null, runtime: null, seasons: null });
  });

  it("includes tags as an array, empty when there are none", async () => {
    const [logan] = (await get("/api/items?q=Logan")).items;
    expect(logan.tags.sort()).toEqual(["comfort", "rewatch"]);
    expect((await get("/api/items?q=Zulu")).items[0].tags).toEqual([]);
  });
});

describe("GET /api/items — validation", () => {
  it.each([
    ["?page=0", "bad page"],
    ["?page=-1", "bad page"],
    ["?page=abc", "bad page"],
    ["?page=1.5", "bad page"],
    ["?limit=0", "limit must be 1-100"],
    ["?limit=101", "limit must be 1-100"],
    ["?status=nope", "invalid status"],
    ["?type=movie", "invalid type"],
    ["?liked=yes", "invalid liked"],
    ["?sort=random", "invalid sort"],
  ])("rejects %s", async (query, error) => {
    const res = await api(`/api/items${query}`);
    expect(res.status).toBe(400);
    expect((await json(res)).error).toBe(error);
  });

  it("accepts the maximum limit", async () => {
    expect((await api("/api/items?limit=100")).status).toBe(200);
  });
});

describe("GET /api/items/:id", () => {
  it("returns the full detail payload", async () => {
    const body = await get(`/api/items/${await idOf("Severance")}`);
    expect(body.title).toBe("Severance");
    expect(body.tags).toEqual(["hazy"]);
    expect(body.genres).toEqual(["Drama"]);
    expect(body.watches).toHaveLength(2);
    expect(body.meta.posterPath).toBe("/sev.jpg");
    expect(body.seasons.map((s: any) => s.season)).toEqual([1, 2]);
  });

  it("computes watched minutes from the episode log", async () => {
    // 2 of season 1's 9 episodes, at 450 minutes for the season.
    expect((await get(`/api/items/${await idOf("Severance")}`)).minutes).toBe(100);
  });

  it("returns empty metadata lists for a manual item", async () => {
    const body = await get(`/api/items/${await idOf("Zulu")}`);
    expect(body).toMatchObject({ genres: [], keywords: [], seasons: [], meta: null });
  });

  it("404s for an unknown id", async () => {
    expect((await api("/api/items/999999")).status).toBe(404);
  });

  it("400s for a non-numeric id", async () => {
    expect((await api("/api/items/abc")).status).toBe(400);
  });

  it("does not shadow /api/items/tags", async () => {
    const res = await api("/api/items/tags");
    expect(res.status).toBe(200);
    expect(Array.isArray(await json(res))).toBe(true);
  });
});

describe("POST /api/items", () => {
  it("creates a manual item without touching TMDB", async () => {
    const res = await api("/api/items", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "film", title: "  Manual Entry  ", year: 1999 }),
    });
    expect(res.status).toBe(201);
    const body = await json(res);
    expect(body.title).toBe("Manual Entry");
    expect(body.status).toBe("watched");
  });

  it("dedupes tags", async () => {
    await post("/api/items", { type: "film", title: "Tagged", tags: ["a", "a", " a ", "b"] });
    const [item] = (await get("/api/items?q=Tagged")).items;
    expect(item.tags.sort()).toEqual(["a", "b"]);
  });

  it.each([
    [{ title: "No Type" }, "invalid type"],
    [{ type: "movie", title: "Bad Type" }, "invalid type"],
    [{ type: "film", title: "   " }, "title required"],
    [{ type: "film", title: "Bad Status", status: "nope" }, "invalid status"],
    [{ type: "film", title: "Bad Score", score: 0 }, "score must be 1-10"],
    [{ type: "film", title: "Bad Score", score: 11 }, "score must be 1-10"],
    [{ type: "film", title: "Bad Score", score: 5.5 }, "score must be 1-10"],
    [{ type: "film", title: "Bad Tags", tags: "nope" }, "tags must be array"],
    [{ type: "film", title: "Bad Key", tmdbKey: "nonsense" }, "invalid tmdbKey"],
  ])("rejects %j", async (body, error) => {
    const res = await api("/api/items", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    expect(res.status).toBe(400);
    expect((await json(res)).error).toBe(error);
  });

  it("rejects a non-object body", async () => {
    const res = await api("/api/items", { method: "POST", body: "not json" });
    expect(res.status).toBe(400);
  });
});

describe("PATCH /api/items/:id", () => {
  it("leaves unspecified fields alone", async () => {
    const id = await idOf("Logan");
    await api(`/api/items/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ score: 7 }),
    });
    const body = await get(`/api/items/${id}`);
    expect(body.score).toBe(7);
    expect(body.liked).toBe(true);
    expect(body.title).toBe("Logan");
    expect(body.year).toBe(2017);
  });

  it("clears a field when explicitly sent as null", async () => {
    const id = await idOf("Logan");
    await api(`/api/items/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ score: null, liked: null }),
    });
    expect((await get(`/api/items/${id}`)).score).toBeNull();
  });

  it("replaces tags wholesale", async () => {
    const id = await idOf("Logan");
    await api(`/api/items/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tags: ["fresh"] }),
    });
    expect((await get(`/api/items/${id}`)).tags).toEqual(["fresh"]);
  });

  it("404s for an unknown id", async () => {
    const res = await api("/api/items/999999", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ score: 5 }),
    });
    expect(res.status).toBe(404);
  });

  it("rejects an invalid score", async () => {
    const res = await api(`/api/items/${await idOf("Logan")}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ score: 99 }),
    });
    expect(res.status).toBe(400);
  });
});

describe("DELETE /api/items/:id", () => {
  it("cascades to tags and watch history", async () => {
    const id = await idOf("Severance");
    expect((await api(`/api/items/${id}`, { method: "DELETE" })).status).toBe(200);

    const tags = await get("/api/items/tags");
    expect(tags.some((t: any) => t.itemId === id)).toBe(false);
    const watches = await get("/api/watch");
    expect(watches.some((w: any) => w.itemId === id)).toBe(false);
  });

  it("404s for an unknown id", async () => {
    expect((await api("/api/items/999999", { method: "DELETE" })).status).toBe(404);
  });
});

describe("what you are part-way through", () => {
  /** A show with three seasons of 3, and a film nobody has finished. */
  const midway = () =>
    seed(
      [
        {
          title: "Halfway",
          type: "show",
          tmdbKey: "tv:1399",
          status: "watching",
          watches: [
            [1, 1],
            [1, 2],
            [1, 3],
            [2, 1],
          ],
        },
        { title: "Started it", tmdbKey: "movie:550", status: "watching" },
        { title: "Done", tmdbKey: "movie:680", status: "watched" },
      ],
      [
        {
          tmdbKey: "tv:1399",
          title: "Halfway",
          seasonRows: [
            [0, 2, 40],
            [1, 3, 120],
            [2, 3, 120],
            [3, 3, 120],
          ],
        },
      ],
    );

  it("says how far in you are and which episode is next", async () => {
    await midway();
    const rows = await get("/api/items/watching");

    const show = rows.find((row: any) => row.title === "Halfway");
    expect(show).toMatchObject({ watched: 4, total: 9, next: { season: 2, episode: 2 } });
    expect(show.lastAt).not.toBeNull();

    // Specials are trackable but never part of the count: season 0 has two episodes and
    // neither the total nor the next episode knows about them.
    expect(show.total).toBe(9);
  });

  it("leaves a film without episode arithmetic", async () => {
    await midway();
    const film = (await get("/api/items/watching")).find((row: any) => row.title === "Started it");
    expect(film).toMatchObject({ watched: 0, total: 0, next: null });
  });

  it("carries only what you are actually watching", async () => {
    await midway();
    const titles = (await get("/api/items/watching")).map((row: any) => row.title);
    expect(titles).toContain("Halfway");
    expect(titles).not.toContain("Done");
  });

  it("is not read as an item id, and refuses a silly limit", async () => {
    await midway();
    expect((await api("/api/items/watching")).status).toBe(200);
    expect((await api("/api/items/watching?limit=0")).status).toBe(400);
  });

  it("stays out of somebody else's shows", async () => {
    const me = await midway();
    const ada = await addUser("ada", "ada-session");
    await addItems(ada, [{ title: "Hers", tmdbKey: "movie:12", status: "watching" }]);

    const titles = (await get("/api/items/watching")).map((row: any) => row.title);
    expect(titles).not.toContain("Hers");
    expect(me).toBeTruthy();
  });
});

describe("what you already have", () => {
  it("answers with the ids of the ones already archived", async () => {
    await seed([
      { title: "Kept", tmdbKey: "movie:550" },
      { title: "Also kept", tmdbKey: "tv:1399" },
      { title: "Hand typed", tmdbKey: null },
    ]);

    const have = await get("/api/items/have?keys=movie:550,movie:99999,tv:1399");
    expect(Object.keys(have).sort()).toEqual(["movie:550", "tv:1399"]);
    expect(have["movie:550"]).toBe(await idOf("Kept"));
  });

  it("is empty without keys, and refuses a bagful", async () => {
    await seed([{ title: "Kept", tmdbKey: "movie:550" }]);

    expect(await get("/api/items/have")).toEqual({});
    const many = Array.from({ length: 61 }, (_, i) => `movie:${i}`).join(",");
    expect((await api(`/api/items/have?keys=${many}`)).status).toBe(400);
  });

  it("never answers for somebody else's archive", async () => {
    await seed([]);
    const ada = await addUser("ada", "ada-session");
    await addItems(ada, [{ title: "Hers", tmdbKey: "movie:550" }]);

    expect(await get("/api/items/have?keys=movie:550")).toEqual({});
  });
});
