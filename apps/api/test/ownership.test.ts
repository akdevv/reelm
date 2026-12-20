import { env } from "cloudflare:test";
import { expect, it, describe } from "vitest";

import { addItems, addUser, api, get, json, seed } from "./helpers";

/** `seed` creates the signed-in user; `other` is a different user. */
const twoArchives = async () => {
  await seed([{ title: "Mine", tmdbKey: "movie:550", score: 9 }]);
  const other = await addUser("stranger", "other-session");
  await addItems(other, [{ title: "Theirs", tmdbKey: "movie:680" }]);
  return other;
};

describe("archives are separate", () => {
  it("lists only your own items", async () => {
    await twoArchives();
    const page = await get("/api/items");
    expect(page.items.map((i: { title: string }) => i.title)).toEqual(["Mine"]);
    expect(page.total).toBe(1);
  });

  it("404s a read of someone else's item rather than showing it", async () => {
    const other = await twoArchives();
    const { results } = await env.DB.prepare("select id from item where user_id = ?")
      .bind(other)
      .all<{ id: number }>();
    expect((await api(`/api/items/${results[0].id}`)).status).toBe(404);
  });

  it("refuses to edit or delete someone else's item", async () => {
    const other = await twoArchives();
    const { results } = await env.DB.prepare("select id from item where user_id = ?")
      .bind(other)
      .all<{ id: number }>();
    const id = results[0].id;

    expect(
      (await api(`/api/items/${id}`, { method: "PATCH", body: JSON.stringify({ score: 1 }) }))
        .status,
    ).toBe(404);
    expect((await api(`/api/items/${id}`, { method: "DELETE" })).status).toBe(404);

    const { results: after } = await env.DB.prepare("select score from item where id = ?")
      .bind(id)
      .all<{ score: number | null }>();
    expect(after[0].score).toBeNull();
  });

  it("counts only your own titles in stats", async () => {
    await twoArchives();
    const s = await get("/api/stats");
    expect(s.counts.items).toBe(1);
  });

  it("exports only your own archive", async () => {
    await twoArchives();
    const file = await get("/api/export");
    expect(file.items.map((i: { title: string }) => i.title)).toEqual(["Mine"]);
  });

  it("lets two people archive the same title", async () => {
    const other = await twoArchives();
    await addItems(other, [{ title: "Mine, theirs too", tmdbKey: "movie:550" }]);

    const { results } = await env.DB.prepare(
      "select count(*) as n from item where tmdb_key = 'movie:550'",
    ).all<{
      n: number;
    }>();
    // Unique per user, so both can have it.
    expect(results[0].n).toBe(2);
  });

  it("resolves any handle, but hands over identity and size only", async () => {
    await twoArchives();
    const me = await get("/api/users/tester");
    expect(me.handle).toBe("tester");

    // Profiles are public; archive contents aren't.
    const them = await get("/api/users/stranger");
    expect(them.handle).toBe("stranger");
    expect(them.email).toBeUndefined();
    expect(them.state).toBe("none");
    expect(them.totals.items).toBe(1);

    expect((await api("/api/users/nobody")).status).toBe(404);
  });

  it("keeps someone else's watch log out of yours", async () => {
    const other = await twoArchives();
    const { results } = await env.DB.prepare("select id from item where user_id = ?")
      .bind(other)
      .all<{ id: number }>();

    const res = await api("/api/watch", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ itemId: results[0].id }),
    });
    expect(res.status).toBe(404);
    expect(await json(await api("/api/watch"))).toEqual([]);
  });
});
