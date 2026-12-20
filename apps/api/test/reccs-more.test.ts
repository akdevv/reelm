import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import type { FriendRecc, ReccSearch } from "@reelm/shared";

import { addItems, addUser, get, seed, stubTmdb } from "./helpers";

/** An accepted friendship, ids in the order the table requires. */
async function befriend(a: string, b: string) {
  const [userA, userB] = a < b ? [a, b] : [b, a];
  await env.DB.prepare(
    "insert into friendship (user_a, user_b, status, requested_by) values (?, ?, 'accepted', ?)",
  )
    .bind(userA, userB, a)
    .run();
}

describe("GET /api/reccs/friends", () => {
  it("ranks what more friends loved first, and leaves out what you have", async () => {
    const me = await seed([{ title: "Mine", tmdbKey: "movie:3" }]);
    const ada = await addUser("ada", "ada-s");
    const bo = await addUser("bo", "bo-s");
    const stranger = await addUser("cy", "cy-s");
    await befriend(me, ada);
    await befriend(me, bo);

    await addItems(ada, [
      { title: "Both loved", tmdbKey: "movie:1", score: 9 },
      { title: "Ada only", tmdbKey: "movie:2", score: 10 },
      { title: "Mine", tmdbKey: "movie:3", score: 10 },
      { title: "Meh", tmdbKey: "movie:4", score: 5 },
    ]);
    await addItems(bo, [{ title: "Both loved", tmdbKey: "movie:1", score: 8 }]);
    await addItems(stranger, [{ title: "Stranger's", tmdbKey: "movie:9", score: 10 }]);

    const rows = await get<FriendRecc[]>("/api/reccs/friends");
    expect(rows.map((r) => [r.title, r.lovedBy])).toEqual([
      ["Both loved", 2],
      ["Ada only", 1],
    ]);
  });

  it("is empty with no friends", async () => {
    await seed([]);
    expect(await get("/api/reccs/friends")).toEqual([]);
  });
});

const row = (id: number, genres: number[], over: Record<string, unknown> = {}) => ({
  id,
  title: `T${id}`,
  name: `T${id}`,
  release_date: "2010-01-01",
  first_air_date: "2010-01-01",
  poster_path: `/${id}.jpg`,
  vote_average: 7.5,
  vote_count: 2000,
  genre_ids: genres,
  ...over,
});

describe("GET /api/reccs/search", () => {
  it("reads genre words as a mood, ranking titles that fit every word first", async () => {
    await seed([{ title: "Have it", tmdbKey: "movie:12" }]);
    const { calls } = stubTmdb({
      "/discover/movie": { results: [row(10, [80]), row(11, [80, 53]), row(12, [80, 53])] },
      "/discover/tv": { results: [row(20, [80])] },
    });

    const body = await get<ReccSearch>("/api/reccs/search?q=crime%20thriller%20movies");
    expect(body.mode).toBe("mood");
    expect(body.matched).toEqual(["Crime", "Thriller"]);
    // 11 matches both words; 12 does too but you already have it.
    expect(body.titles[0].tmdbKey).toBe("movie:11");
    expect(body.titles.map((t) => t.tmdbKey)).not.toContain("movie:12");
    expect(calls).toContain("/discover/movie");
  });

  it("anime means Japanese animation", async () => {
    await seed([]);
    let url = "";
    stubTmdb();
    const real = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const u = String(input);
      if (u.includes("/discover/movie")) url = u;
      return u.includes("/discover/") ? Response.json({ results: [] }) : real(input);
    }) as typeof fetch;

    await get<ReccSearch>("/api/reccs/search?q=Anime");
    expect(url).toContain("with_genres=16");
    expect(url).toContain("with_original_language=ja");
  });

  it("reads anything else as a title, and finds things like it", async () => {
    await seed([]);
    stubTmdb({
      "/search/multi": {
        results: [{ ...row(500, [12, 35]), media_type: "movie", title: "Walter Mitty" }],
      },
      "/movie/500/recommendations": { results: [row(501, [12, 35]), row(502, [27])] },
      "/movie/500/similar": { results: [row(500, [12]), row(503, [12, 35])] },
      "/movie/500/keywords": { keywords: [{ id: 9 }] },
      // Shares the seed's keywords but has only 12 votes, so it's left out.
      "/discover/movie": { results: [row(504, [12, 35], { vote_count: 12 })] },
    });

    const body = await get<ReccSearch>("/api/reccs/search?q=something%20like%20walter%20mitty");
    expect(body.mode).toBe("like");
    expect(body.seed?.title).toBe("Walter Mitty");
    const keys = body.titles.map((t) => t.tmdbKey);
    expect(keys).not.toContain("movie:500");
    expect(keys[0]).toBe("movie:501");
    expect(keys).toContain("movie:503");
    expect(keys).not.toContain("movie:504");
  });

  it("says so when the title is not found", async () => {
    await seed([]);
    stubTmdb({ "/search/multi": { results: [] } });
    const body = await get<ReccSearch>("/api/reccs/search?q=zzqqxx%20nothing");
    expect(body).toMatchObject({ mode: "like", seed: null, titles: [] });
  });
});
