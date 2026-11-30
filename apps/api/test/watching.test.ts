import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";

import { db } from "@/db";
import { refreshAiring } from "@/lib/refresh";
import { fixtures, get, seed, stubTmdb } from "./helpers";

const show = (tmdbKey: string, extra: Record<string, unknown> = {}) => ({
  tmdbKey,
  title: tmdbKey,
  seasonRows: [
    [1, 3, 150],
    [2, 3, 150],
  ] as [number, number, number][],
  ...extra,
});

/** Sets what TMDB said about airing on a meta row the seed made. */
const airing = (tmdbKey: string, last: [number, number] | null, next?: [string, number, number]) =>
  env.DB.prepare(
    `update meta set last_aired_season = ?, last_aired_episode = ?,
       next_air_date = ?, next_air_season = ?, next_air_episode = ?, tmdb_status = ?
     where tmdb_key = ?`,
  )
    .bind(
      last?.[0] ?? null,
      last?.[1] ?? null,
      next?.[0] ?? null,
      next?.[1] ?? null,
      next?.[2] ?? null,
      "Returning Series",
      tmdbKey,
    )
    .run();

const recent = new Date().toISOString();

describe("GET /api/items/watching state", () => {
  it("is ready when aired episodes are waiting, and counts only aired ones", async () => {
    await seed(
      [{ title: "A", type: "show", tmdbKey: "tv:1", status: "watching", watches: [[1, 1]] }],
      [show("tv:1")],
    );
    // S2 is announced but only S2E1 has aired.
    await airing("tv:1", [2, 1], ["2099-01-01", 2, 2]);
    await env.DB.prepare("update watch set created_at = ?").bind(recent).run();

    const [row] = await get("/api/items/watching");
    expect(row.state).toBe("ready");
    expect(row.next).toEqual({ season: 1, episode: 2 });
    // S1E2, S1E3, S2E1 — not S2E2 or S2E3.
    expect(row.available).toBe(3);
    expect(row.nextAir).toEqual({ date: "2099-01-01", season: 2, episode: 2 });
  });

  it("is waiting once you've seen everything that has aired", async () => {
    await seed(
      [
        {
          title: "A",
          type: "show",
          tmdbKey: "tv:1",
          status: "watching",
          watches: [
            [1, 1],
            [1, 2],
            [1, 3],
            [2, 1],
          ],
        },
      ],
      [show("tv:1")],
    );
    await airing("tv:1", [2, 1], ["2099-01-01", 2, 2]);

    const [row] = await get("/api/items/watching");
    expect(row.state).toBe("waiting");
    expect(row.available).toBe(0);
    expect(row.next).toEqual({ season: 2, episode: 2 });
  });

  it("is paused after a month with nothing logged", async () => {
    await seed(
      [{ title: "A", type: "show", tmdbKey: "tv:1", status: "watching", watches: [[1, 1]] }],
      [show("tv:1")],
    );
    await env.DB.prepare("update watch set created_at = '2020-01-01T00:00:00.000Z'").run();
    await env.DB.prepare("update item set updated_at = '2020-01-01T00:00:00.000Z'").run();

    expect((await get("/api/items/watching"))[0].state).toBe("paused");
  });

  it("treats every listed episode as aired when TMDB hasn't said", async () => {
    await seed(
      [{ title: "A", type: "show", tmdbKey: "tv:1", status: "watching", watches: [[1, 1]] }],
      [show("tv:1")],
    );
    await env.DB.prepare("update watch set created_at = ?").bind(recent).run();
    const [row] = await get("/api/items/watching");
    expect(row.available).toBe(5);
    expect(row.nextAir).toBeNull();
  });
});

describe("refreshAiring", () => {
  it("refetches stale running shows people are watching, and leaves the rest", async () => {
    await seed(
      [
        { title: "Running", type: "show", tmdbKey: "tv:1399", status: "watching" },
        { title: "Ended", type: "show", tmdbKey: "tv:2", status: "watching" },
        { title: "Shelved", type: "show", tmdbKey: "tv:3", status: "watchlist" },
      ],
      [show("tv:1399"), show("tv:2"), show("tv:3")],
    );
    await env.DB.prepare("update meta set tmdb_status = 'Ended' where tmdb_key = 'tv:2'").run();

    const { calls } = stubTmdb({
      "/tv/1399": {
        ...fixtures.tv1399,
        status: "Returning Series",
        last_episode_to_air: { season_number: 8, episode_number: 5, air_date: "2019-05-12" },
        next_episode_to_air: { season_number: 8, episode_number: 6, air_date: "2099-05-19" },
      },
    });

    const done = await refreshAiring(db(env.DB), "key");
    expect(done).toEqual(["tv:1399"]);
    expect(calls.filter((c) => !c.includes("/season/"))).toEqual(["/tv/1399"]);

    const row = await env.DB.prepare(
      "select next_air_date, last_aired_episode from meta where tmdb_key = 'tv:1399'",
    ).first();
    expect(row).toEqual({ next_air_date: "2099-05-19", last_aired_episode: 5 });

    // Fresh now, so a second run right after has nothing to do.
    expect(await refreshAiring(db(env.DB), "key")).toEqual([]);
  });
});
