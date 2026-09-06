import { describe, expect, it } from "vitest";
import type { ReccRow } from "@reelm/shared";

import { addItems, addUser, api, get, seed, stubTmdb } from "./helpers";

/** One TMDB result row, thin enough to read at a glance. */
const result = (id: number, title: string) => ({
  id,
  title,
  name: title,
  release_date: "2019-05-30",
  first_air_date: "2019-05-30",
  poster_path: `/${id}.jpg`,
  vote_average: 8.1,
});

const recommendations = (...rows: ReturnType<typeof result>[]) => ({ results: rows });

/**
 * A distinct id per test, because the shelves cache at the edge under the seed's key and
 * the cache outlives the test that filled it.
 */
let next = 1000;
const freshKey = () => `movie:${++next}`;

const loved = (tmdbKey: string, title = "Parasite") => ({
  title,
  tmdbKey,
  status: "watched",
  liked: true,
  score: 10,
});

describe("GET /api/reccs", () => {
  it("builds one shelf per loved title, naming the seed it came from", async () => {
    const key = freshKey();
    const [, id] = key.split(":");
    await seed([loved(key)]);
    stubTmdb({
      [`/movie/${id}/recommendations`]: recommendations(result(1, "Memories of Murder")),
    });

    const rows = await get<ReccRow[]>("/api/reccs");
    expect(rows).toHaveLength(1);
    expect(rows[0].seed?.title).toBe("Parasite");
    expect(rows[0].titles.map((t) => t.title)).toEqual(["Memories of Murder"]);
    // The shape POST /api/items takes, so a card can add one without a second lookup.
    expect(rows[0].titles[0]).toMatchObject({ tmdbKey: "movie:1", type: "film", year: 2019 });
  });

  it("drops what you already archived", async () => {
    const key = freshKey();
    const [, id] = key.split(":");
    await seed([loved(key), { title: "Mine already", tmdbKey: "movie:77" }]);
    stubTmdb({
      [`/movie/${id}/recommendations`]: recommendations(
        result(77, "Mine already"),
        result(78, "New to me"),
      ),
    });

    const rows = await get<ReccRow[]>("/api/reccs");
    expect(rows[0].titles.map((t) => t.tmdbKey)).toEqual(["movie:78"]);
  });

  it("asks TMDB about the shows as shows", async () => {
    const key = `tv:${++next}`;
    const [, id] = key.split(":");
    await seed([{ ...loved(key, "Severance"), type: "show" }]);
    const { calls } = stubTmdb({
      [`/tv/${id}/recommendations`]: recommendations(result(5, "Andor")),
    });

    const rows = await get<ReccRow[]>("/api/reccs");
    expect(calls).toContain(`/tv/${id}/recommendations`);
    expect(rows[0].titles[0]).toMatchObject({ tmdbKey: "tv:5", type: "show" });
  });

  it("falls back to trending when nothing is loved yet, and says so with a null seed", async () => {
    await seed([{ title: "Fine, I guess", tmdbKey: "movie:900", score: 5 }]);
    stubTmdb({
      "/trending/all/week": {
        results: [{ ...result(31, "Trending thing"), media_type: "movie" }],
      },
    });

    const rows = await get<ReccRow[]>("/api/reccs");
    expect(rows).toEqual([
      expect.objectContaining({
        seed: null,
        titles: [expect.objectContaining({ title: "Trending thing" })],
      }),
    ]);
  });

  it("falls back when the seed's recommendations are all things you have", async () => {
    const key = freshKey();
    const [, id] = key.split(":");
    await seed([loved(key), { title: "Mine already", tmdbKey: "movie:77" }]);
    stubTmdb({
      [`/movie/${id}/recommendations`]: recommendations(result(77, "Mine already")),
      "/trending/all/week": {
        results: [{ ...result(32, "Trending thing"), media_type: "tv" }],
      },
    });

    const rows = await get<ReccRow[]>("/api/reccs");
    expect(rows.map((r) => r.seed)).toEqual([null]);
  });

  it("keeps a friend's taste out of your shelves", async () => {
    const key = freshKey();
    const [, id] = key.split(":");
    await seed([loved(key)]);
    const them = await addUser("someone", "other-session");
    await addItems(them, [{ title: "Their favourite", tmdbKey: "movie:4242", score: 10 }]);
    const { calls } = stubTmdb({
      [`/movie/${id}/recommendations`]: recommendations(result(9, "Ours")),
    });

    await get<ReccRow[]>("/api/reccs");
    expect(calls).not.toContain("/movie/4242/recommendations");
  });

  it("rejects a rows count outside 1-5", async () => {
    await seed([]);
    expect((await api("/api/reccs?rows=0")).status).toBe(400);
    expect((await api("/api/reccs?rows=9")).status).toBe(400);
    expect((await api("/api/reccs?rows=two")).status).toBe(400);
  });
});
