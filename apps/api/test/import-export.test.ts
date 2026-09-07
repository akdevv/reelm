import { env } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";

import { parseCsv } from "@reelm/shared";
import { api, get, post, reset, seed } from "./helpers";

/** A legacy export: composite id, movie/tv types, snake_case keys. */
const legacy = (over: Record<string, unknown> = {}) => ({
  id: "tmdb:movie:550",
  type: "movie",
  title: "Fight Club",
  year: 1999,
  status: "watched",
  liked: true,
  score: 9,
  tags: ["classic"],
  added_at: "2020-03-04T05:06:07Z",
  unwatched_seasons: [],
  ...over,
});

const importJson = (items: unknown) => post("/api/import", items);
const csvText = (res: Response) => res.text();

beforeEach(reset);

describe("POST /api/import — legacy files", () => {
  it("accepts a bare array", async () => {
    const body = await importJson([legacy()]);
    expect(body).toMatchObject({ created: 1, updated: 0 });
  });

  it("accepts our own { items } envelope too", async () => {
    expect((await importJson({ items: [legacy()] })).created).toBe(1);
  });

  it("translates a composite id into a tmdbKey", async () => {
    await importJson([legacy()]);
    const [item] = (await get("/api/items")).items;
    expect(item.tmdbKey).toBe("movie:550");
  });

  it("translates movie/tv into film/show", async () => {
    await importJson([legacy(), legacy({ id: "tmdb:tv:1399", type: "tv", title: "GoT" })]);
    const types = (await get("/api/items?sort=title")).items.map((i: any) => i.type);
    expect(types.sort()).toEqual(["film", "show"]);
  });

  it("preserves added_at verbatim — it is the whole 'recently added' order", async () => {
    await importJson([legacy()]);
    expect((await get("/api/items")).items[0].addedAt).toBe("2020-03-04T05:06:07Z");
  });

  it("stamps addedAt only when the file omits it", async () => {
    await importJson([legacy({ added_at: undefined })]);
    expect((await get("/api/items")).items[0].addedAt).not.toBe("2020-03-04T05:06:07Z");
  });

  it("defaults a null status to watched", async () => {
    await importJson([legacy({ status: null })]);
    expect((await get("/api/items")).items[0].status).toBe("watched");
  });
});

describe("POST /api/import — upserts", () => {
  it("is idempotent: the same file twice creates nothing new", async () => {
    await importJson([legacy()]);
    const second = await importJson([legacy()]);
    expect(second).toMatchObject({ created: 0, updated: 1 });
    expect((await get("/api/items")).total).toBe(1);
  });

  it("matches an existing row on tmdbKey even when the title changed", async () => {
    await importJson([legacy()]);
    await importJson([legacy({ title: "Fight Club (Director's Cut)" })]);
    const page = await get("/api/items");
    expect(page.total).toBe(1);
    expect(page.items[0].title).toBe("Fight Club (Director's Cut)");
  });

  it("matches a manual item on title and year", async () => {
    const manual = { type: "film", title: "Home Video", year: 2020, status: "watched" };
    await importJson([manual]);
    await importJson([{ ...manual, score: 7 }]);
    const page = await get("/api/items");
    expect(page.total).toBe(1);
    expect(page.items[0].score).toBe(7);
  });

  it("treats the same title in a different year as a different film", async () => {
    await importJson([
      { type: "film", title: "Dune", year: 1984 },
      { type: "film", title: "Dune", year: 2021 },
    ]);
    expect((await get("/api/items")).total).toBe(2);
  });

  it("replaces tags rather than accumulating them", async () => {
    await importJson([legacy()]);
    await importJson([legacy({ tags: ["fresh"] })]);
    expect((await get("/api/items")).items[0].tags).toEqual(["fresh"]);
  });
});

describe("POST /api/import — watch history", () => {
  it("gives a watched film the single viewing its status implies", async () => {
    // Without this, syncStatus would later demote the film to the watchlist.
    await importJson([legacy()]);
    const watches = await get("/api/watch");
    expect(watches).toHaveLength(1);
    expect(watches[0]).toMatchObject({ season: null, episode: null });
  });

  it("gives a watchlisted film no viewing", async () => {
    await importJson([legacy({ status: "watchlist" })]);
    expect(await get("/api/watch")).toHaveLength(0);
  });

  it("does not add a second viewing to a film that already has history", async () => {
    await importJson([legacy()]);
    await importJson([legacy()]);
    expect(await get("/api/watch")).toHaveLength(1);
  });

  it("reports a show whose episode counts are not known yet", async () => {
    const body = await importJson([legacy({ id: "tmdb:tv:2", type: "tv", title: "Severance" })]);
    expect(body.skipped).toEqual([
      { title: "Severance", reason: "show progress needs metadata — refresh, then import again" },
    ]);
    expect(body.watches).toBe(0);
  });

  it("expands unwatched_seasons once the metadata exists", async () => {
    await seed(
      [],
      [
        {
          tmdbKey: "tv:2",
          title: "Severance",
          seasonRows: [
            [0, 4, 100],
            [1, 3, 150],
            [2, 2, 100],
          ],
        },
      ],
    );
    const body = await importJson([
      legacy({ id: "tmdb:tv:2", type: "tv", title: "Severance", unwatched_seasons: [2] }),
    ]);

    expect(body.skipped).toEqual([]);
    // Season 1 only: season 2 is unwatched and season 0 is specials.
    const watches = await get("/api/watch");
    expect(watches).toHaveLength(3);
    expect(new Set(watches.map((w: any) => w.season))).toEqual(new Set([1]));
  });

  it("restores an explicit watch log unchanged", async () => {
    await importJson([
      {
        type: "show",
        title: "Severance",
        tmdbKey: "tv:2",
        watches: [
          { season: 1, episode: 1, watchedOn: "2024-01-01" },
          { season: 1, episode: 2, watchedOn: null },
        ],
      },
    ]);
    const watches = await get("/api/watch");
    expect(watches).toHaveLength(2);
    expect(watches[0].watchedOn).toBe("2024-01-01");
  });

  it("imports a show with more episodes than D1 allows variables in one statement", async () => {
    await seed([], [{ tmdbKey: "tv:1399", title: "GoT", seasonRows: [[1, 73, 4232]] }]);
    const body = await importJson([
      legacy({ id: "tmdb:tv:1399", type: "tv", title: "GoT", unwatched_seasons: [] }),
    ]);
    expect(body.watches).toBe(73);
    expect(await get("/api/watch")).toHaveLength(73);
  });
});

describe("POST /api/import — bad input", () => {
  it("skips bad rows with a reason and still imports the good ones", async () => {
    const body = await importJson([
      legacy(),
      { type: "film", title: "No Status", status: "nonsense" },
      { type: "blah", title: "Bad Type" },
      { type: "film", title: "" },
    ]);
    expect(body.created).toBe(1);
    expect(body.skipped.map((s: any) => s.reason)).toEqual([
      'unknown status "nonsense"',
      'unknown type "blah"',
      "no title",
    ]);
  });

  it("rejects a non-array body", async () => {
    const res = await api("/api/import", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ nope: true }),
    });
    expect(res.status).toBe(400);
  });

  it("rejects an empty import", async () => {
    const res = await api("/api/import", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "[]",
    });
    expect(res.status).toBe(400);
  });

  it("clamps an out-of-range score to null rather than failing the row", async () => {
    await importJson([legacy({ score: 99 })]);
    expect((await get("/api/items")).items[0].score).toBeNull();
  });
});

describe("GET /api/export", () => {
  beforeEach(() =>
    seed(
      [
        {
          title: 'Good, Bad and "Ugly"',
          tmdbKey: "movie:1",
          year: 1966,
          score: 9,
          liked: true,
          tags: ["classic", "rewatch"],
          note: "line one",
          watches: [[null, null]],
        },
        {
          title: "Severance",
          type: "show",
          tmdbKey: "tv:2",
          status: "watching",
          watches: [
            [1, 1],
            [1, 2],
          ],
        },
      ],
      [
        { tmdbKey: "movie:1", title: "GBU", runtime: 161, genres: ["Western", "Drama"] },
        { tmdbKey: "tv:2", title: "Severance", runtime: 50, seasonRows: [[1, 9, 450]] },
      ],
    ),
  );

  it("rejects an unknown format", async () => {
    expect((await api("/api/export?format=xml")).status).toBe(400);
  });

  it("offers the file as a download", async () => {
    const res = await api("/api/export?format=json");
    expect(res.headers.get("content-disposition")).toMatch(/attachment; filename="reelm-.*\.json"/);
  });

  it("serves CSV as CSV, not JSON", async () => {
    const res = await api("/api/export?format=csv");
    expect(res.headers.get("content-type")).toContain("text/csv");
  });

  it("round-trips through import without changing anything", async () => {
    const before = await get("/api/export?format=json");
    await post("/api/import", before);
    const after = await get("/api/export?format=json");
    expect(after.items).toEqual(before.items);
  });

  it("escapes commas and quotes so the CSV parses back to the original values", async () => {
    const rows = parseCsv(await csvText(await api("/api/export?format=csv")));
    const gbu = rows.find((r) => r.title.startsWith("Good"))!;
    expect(gbu.title).toBe('Good, Bad and "Ugly"');
    expect(gbu.tags).toBe("classic|rewatch");
    expect(gbu.genres).toBe("Western|Drama");
  });

  it("reports watched minutes per title", async () => {
    const rows = parseCsv(await csvText(await api("/api/export?format=csv")));
    expect(rows.find((r) => r.title.startsWith("Good"))!.minutes).toBe("161");
    // 2 of season 1's 9 episodes at 450 minutes.
    expect(rows.find((r) => r.title === "Severance")!.minutes).toBe("100");
  });

  it("counts episodes watched", async () => {
    const rows = parseCsv(await csvText(await api("/api/export?format=csv")));
    expect(rows.find((r) => r.title === "Severance")!.episodesWatched).toBe("2");
  });
});

describe("CSV import", () => {
  it("creates items from a hand-written CSV", async () => {
    const body = await post(
      "/api/import",
      'type,title,year,status,score,tags\nmovie,"Logan, Again",2017,watched,8,a|b\n',
      "text/csv",
    );
    expect(body.created).toBe(1);
    const [item] = (await get("/api/items")).items;
    expect(item.title).toBe("Logan, Again");
    expect(item.type).toBe("film");
    expect(item.tags.sort()).toEqual(["a", "b"]);
  });

  it("never reads a CSV as 'watched every season'", async () => {
    // CSV carries no per-episode history, so a show's partial progress has to survive.
    await seed(
      [
        {
          title: "Severance",
          type: "show",
          tmdbKey: "tv:2",
          status: "watching",
          watches: [[1, 1]],
        },
      ],
      [
        {
          tmdbKey: "tv:2",
          title: "Severance",
          seasonRows: [
            [1, 9, 450],
            [2, 10, 500],
          ],
        },
      ],
    );
    const csv = await csvText(await api("/api/export?format=csv"));
    await post("/api/import", csv, "text/csv");

    expect(await get("/api/watch")).toHaveLength(1);
  });

  it("leaves an existing film's rewatches intact", async () => {
    await seed([
      {
        title: "Logan",
        tmdbKey: "movie:1",
        watches: [
          [null, null],
          [null, null],
        ],
      },
    ]);
    const csv = await csvText(await api("/api/export?format=csv"));
    await post("/api/import", csv, "text/csv");
    expect(await get("/api/watch")).toHaveLength(2);
  });
});

describe("import scale", () => {
  it("handles a few hundred titles in one request", async () => {
    const many = Array.from({ length: 300 }, (_, i) => ({
      type: "film",
      title: `Title ${i}`,
      year: 2000 + (i % 20),
      status: "watched",
    }));
    const body = await importJson(many);
    expect(body.created).toBe(300);

    const { results } = await env.DB.prepare("select count(*) as n from item").all<{ n: number }>();
    expect(results[0].n).toBe(300);
  });
});

describe("import concurrency", () => {
  /**
   * Two imports of the same file can overlap: a retry, or a client that fires twice.
   * Both delete a title's tags and both write them back, and before the tag insert
   * ignored conflicts the loser took the whole request down with a 500.
   */
  it("survives the same batch arriving twice at once", async () => {
    const batch = [
      {
        tmdbKey: "movie:603",
        type: "film",
        title: "The Matrix",
        year: 1999,
        tags: ["hazy", "rewatch"],
      },
      {
        tmdbKey: "movie:604",
        type: "film",
        title: "The Matrix Reloaded",
        year: 2003,
        tags: ["hazy"],
      },
    ];

    const send = () =>
      api("/api/import", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(batch),
      });

    const [a, b] = await Promise.all([send(), send()]);
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);

    // One item per title, and each tag written once, however the two runs interleaved.
    const items = await env.DB.prepare("select count(*) as n from item").all<{ n: number }>();
    expect(items.results[0].n).toBe(2);
    const tags = await env.DB.prepare("select count(*) as n from item_tag").all<{ n: number }>();
    expect(tags.results[0].n).toBe(3);
  });
});
