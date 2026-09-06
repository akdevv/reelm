import { SELF, env } from "cloudflare:test";
import { describe, expect, it } from "vitest";

import { addUser, api, get, json, post, seed, stubTmdb } from "./helpers";

/** The signed-in "tester", and Ada with her own session. */
const withAda = async () => {
  await seed(
    [],
    [
      { tmdbKey: "movie:550", title: "Fight Club", posterPath: "/fc.jpg" },
      { tmdbKey: "movie:680", title: "Pulp Fiction" },
    ],
  );
  return addUser("ada", "ada-session");
};

const asAda = (path: string, init?: RequestInit) =>
  SELF.fetch(`http://test${path}`, {
    ...init,
    headers: { cookie: "sid=ada-session", ...init?.headers },
  });

const adaJson = async <T = any>(path: string, init?: RequestInit) =>
  json<T>(await asAda(path, init));

const befriend = async () => {
  await api("/api/friends/ada", { method: "POST" });
  await asAda("/api/friends/tester", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ status: "accepted" }),
  });
};

const makeList = (body: unknown = { name: "Comfort films" }) => post("/api/lists", body);

const addTitle = (id: number, tmdbKey = "movie:550") =>
  api(`/api/lists/${id}/entries`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ tmdbKey }),
  });

describe("lists", () => {
  it("creates one, holds a title, and counts it", async () => {
    await withAda();
    const list = await makeList({ name: "  Comfort films  ", note: "for a bad week" });
    expect(list.name).toBe("Comfort films");
    expect(list.visibility).toBe("private");
    expect(list.open).toBe(false);

    expect((await addTitle(list.id)).status).toBe(201);

    const detail = await get(`/api/lists/${list.id}`);
    expect(detail.count).toBe(1);
    expect(detail.posters).toEqual(["/fc.jpg"]);
    expect(detail.titles[0]).toMatchObject({
      tmdbKey: "movie:550",
      type: "film",
      title: "Fight Club",
      itemId: null,
    });
    expect(detail.canAdd).toBe(true);
    expect(detail.canEdit).toBe(true);
  });

  it("fetches meta for a title nobody has archived", async () => {
    await withAda();
    const { calls } = stubTmdb();
    const list = await makeList();

    expect((await addTitle(list.id, "movie:551")).status).toBe(502);
    expect(calls).toContain("/movie/551");

    // The seeded meta row is already there, so a second add costs no TMDB call.
    const before = calls.length;
    await addTitle(list.id, "movie:550");
    expect(calls.length).toBe(before);
  });

  it("adding the same title twice is one row", async () => {
    await withAda();
    const list = await makeList();
    await addTitle(list.id);
    await addTitle(list.id);
    expect((await get(`/api/lists/${list.id}`)).count).toBe(1);
  });

  it("points an entry at your own archive row when you have one", async () => {
    await seed(
      [{ title: "Fight Club", tmdbKey: "movie:550" }],
      [{ tmdbKey: "movie:550", title: "Fight Club" }],
    );
    const list = await makeList();
    await addTitle(list.id);

    const { results } = await env.DB.prepare(
      "select id from item where tmdb_key = 'movie:550'",
    ).all<{
      id: number;
    }>();
    expect((await get(`/api/lists/${list.id}`)).titles[0].itemId).toBe(results[0].id);
  });

  it("renames, re-scopes and deletes — owner only", async () => {
    await withAda();
    const list = await makeList();

    const patched = await json(
      await api(`/api/lists/${list.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Best of 2026", visibility: "friends", open: true }),
      }),
    );
    expect(patched).toMatchObject({ name: "Best of 2026", visibility: "friends", open: true });

    expect((await asAda(`/api/lists/${list.id}`, { method: "DELETE" })).status).toBe(404);
    expect((await api(`/api/lists/${list.id}`, { method: "DELETE" })).status).toBe(200);
    expect((await api(`/api/lists/${list.id}`)).status).toBe(404);
  });

  it("refuses a nameless list and an invented visibility", async () => {
    await withAda();
    expect((await api("/api/lists", postBody({ name: "   " }))).status).toBe(400);
    expect((await api("/api/lists", postBody({ name: "x", visibility: "public" }))).status).toBe(
      400,
    );
  });
});

describe("who can see a list", () => {
  it("keeps a private list private, friendship or not", async () => {
    await withAda();
    await befriend();
    const list = await makeList();

    expect((await asAda(`/api/lists/${list.id}`)).status).toBe(404);
    expect(await adaJson("/api/lists?user=tester")).toEqual([]);
  });

  it("opens a friends list to a friend, and to nobody else", async () => {
    await withAda();
    const list = await makeList({ name: "Shared", visibility: "friends" });
    await addTitle(list.id);

    // A stranger sees neither the list nor the archive it hangs off.
    expect((await asAda(`/api/lists/${list.id}`)).status).toBe(404);
    expect((await asAda("/api/lists?user=tester")).status).toBe(404);

    await befriend();
    expect((await adaJson(`/api/lists/${list.id}`)).count).toBe(1);
    expect((await adaJson("/api/lists?user=tester")).map((l: any) => l.name)).toEqual(["Shared"]);
  });
});

describe("collaborating", () => {
  it("lets a friend add to an open list, but not to a closed one", async () => {
    await withAda();
    await befriend();
    const closed = await makeList({ name: "Mine", visibility: "friends" });
    const open = await makeList({ name: "Ours", visibility: "friends", open: true });

    expect(
      (await asAda(`/api/lists/${closed.id}/entries`, postBody({ tmdbKey: "movie:550" }))).status,
    ).toBe(403);
    expect(
      (await asAda(`/api/lists/${open.id}/entries`, postBody({ tmdbKey: "movie:550" }))).status,
    ).toBe(201);

    const detail = await get(`/api/lists/${open.id}`);
    expect(detail.titles[0].addedBy.handle).toBe("ada");
  });

  it("a collaborator removes their own addition and nobody else's", async () => {
    await withAda();
    await befriend();
    const list = await makeList({ name: "Ours", visibility: "friends", open: true });
    await addTitle(list.id, "movie:550");
    await asAda(`/api/lists/${list.id}/entries`, postBody({ tmdbKey: "movie:680" }));

    // Ada added movie:680; tester's movie:550 is not hers to remove.
    expect(
      (await asAda(`/api/lists/${list.id}/entries/movie:550`, { method: "DELETE" })).status,
    ).toBe(404);
    expect(
      (await asAda(`/api/lists/${list.id}/entries/movie:680`, { method: "DELETE" })).status,
    ).toBe(200);

    // The owner may remove anything left, whoever put it there.
    expect(
      (await api(`/api/lists/${list.id}/entries/movie:550`, { method: "DELETE" })).status,
    ).toBe(200);
    expect((await get(`/api/lists/${list.id}`)).count).toBe(0);
  });
});

/** POST/PATCH plumbing, so the assertions above stay one line each. */
function postBody(body: unknown, method = "POST"): RequestInit {
  return { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) };
}
