import { env, SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

import { addUser, api, get, idOf, json, seed } from "./helpers";

const patch = (path: string, body: unknown) =>
  api(path, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const filmWatches = (itemId: number) =>
  env.DB.prepare(
    "select watched_on from watch where item_id = ? and season is null and episode is null",
  )
    .bind(itemId)
    .all<{ watched_on: string | null }>();

describe("a film's viewing day", () => {
  it("is optional, and saving one creates the film's watch row", async () => {
    await seed([{ title: "Dune" }]);
    const id = await idOf("Dune");
    expect((await filmWatches(id)).results).toHaveLength(0);

    expect((await patch(`/api/items/${id}`, { watchedOn: "2026-03-12" })).status).toBe(200);
    expect((await filmWatches(id)).results).toEqual([{ watched_on: "2026-03-12" }]);
  });

  it("moves rather than piles up, and null forgets it", async () => {
    await seed([{ title: "Dune", watches: [[null, null]] }]);
    const id = await idOf("Dune");

    await patch(`/api/items/${id}`, { watchedOn: "2026-03-12" });
    await patch(`/api/items/${id}`, { watchedOn: "2026-04-01" });
    expect((await filmWatches(id)).results).toEqual([{ watched_on: "2026-04-01" }]);

    await patch(`/api/items/${id}`, { watchedOn: null });
    expect((await filmWatches(id)).results).toEqual([{ watched_on: null }]);
  });

  it("refuses a day that isn't one, or is in the future", async () => {
    await seed([{ title: "Dune" }]);
    const id = await idOf("Dune");
    for (const watchedOn of ["2026-02-30", "12/03/2026", "2999-01-01"])
      expect((await patch(`/api/items/${id}`, { watchedOn })).status).toBe(400);
  });

  it("is ignored on a show, which is dated per episode", async () => {
    await seed([{ title: "Severance", type: "show" }]);
    const id = await idOf("Severance");
    expect((await patch(`/api/items/${id}`, { watchedOn: "2026-03-12" })).status).toBe(200);
    expect((await filmWatches(id)).results).toHaveLength(0);
  });
});

describe("dating an episode", () => {
  it("dates one watch, and only your own", async () => {
    await seed([{ title: "Severance", type: "show", watches: [[1, 1]] }]);
    const watch = (await get("/api/watch"))[0];

    const res = await patch(`/api/watch/${watch.id}`, { watchedOn: "2026-01-05" });
    expect(res.status).toBe(200);
    expect((await json(res)).watchedOn).toBe("2026-01-05");

    const other = await addUser("other", "other-session");
    const [{ id: theirItem }] = (
      await env.DB.prepare(
        "insert into item (user_id, type, title) values (?, 'show', 'Theirs') returning id",
      )
        .bind(other)
        .all<{ id: number }>()
    ).results;
    const [{ id: theirWatch }] = (
      await env.DB.prepare(
        "insert into watch (item_id, season, episode) values (?, 1, 1) returning id",
      )
        .bind(theirItem)
        .all<{ id: number }>()
    ).results;
    expect((await patch(`/api/watch/${theirWatch}`, { watchedOn: "2026-01-05" })).status).toBe(404);
  });
});

describe("notes", () => {
  it("trims, clears when empty, and refuses a novel", async () => {
    await seed([{ title: "Dune" }]);
    const id = await idOf("Dune");

    await patch(`/api/items/${id}`, { note: "  saw it in IMAX  " });
    expect((await get(`/api/items/${id}`)).note).toBe("saw it in IMAX");

    await patch(`/api/items/${id}`, { note: "   " });
    expect((await get(`/api/items/${id}`)).note).toBeNull();

    expect((await patch(`/api/items/${id}`, { note: "x".repeat(2001) })).status).toBe(400);
  });

  it("are searchable in your own archive", async () => {
    await seed([
      { title: "Past Lives", note: "watched on the flight home" },
      { title: "Dune", note: "IMAX" },
    ]);
    const { items } = await get("/api/items?q=flight");
    expect(items.map((i: { title: string }) => i.title)).toEqual(["Past Lives"]);
  });

  it("stay private when a friend reads your archive", async () => {
    const me = await seed([{ title: "Past Lives", note: "cried on the flight" }]);
    const friend = await addUser("friend", "friend-session");
    await env.DB.prepare(
      "insert into friendship (user_a, user_b, requested_by, status) values (?, ?, ?, 'accepted')",
    )
      .bind(Math.min(me, friend), Math.max(me, friend), me)
      .run();

    const asFriend = (path: string) =>
      SELF.fetch(`http://test${path}`, { headers: { cookie: "sid=friend-session" } }).then(
        (r) => r.json() as Promise<any>,
      );

    const list = await asFriend("/api/items?user=tester");
    expect(list.items[0].title).toBe("Past Lives");
    expect(list.items[0].note).toBeNull();

    const detail = await asFriend(`/api/items/${list.items[0].id}?user=tester`);
    expect(detail.note).toBeNull();

    // And a friend can't find it by what you wrote, either.
    expect((await asFriend("/api/items?user=tester&q=flight")).items).toHaveLength(0);
  });
});
