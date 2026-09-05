import { SELF, env } from "cloudflare:test";
import { describe, expect, it } from "vitest";

import { addItems, addUser, api, get, json, seed } from "./helpers";

/** A signed-in "tester", and Ada beside them with her own account and session. */
const withAda = async () => {
  await seed([{ title: "Mine", tmdbKey: "movie:550" }]);
  const ada = await addUser("ada", "ada-session");
  await addItems(ada, [{ title: "Hers", tmdbKey: "movie:680", score: 8 }]);
  return ada;
};

/** Ada's item id — what a read of her archive has to reach, and a write must not. */
const hersId = async () => {
  const { results } = await env.DB.prepare("select id from item where title = 'Hers'").all<{
    id: number;
  }>();
  return results[0].id;
};

const accept = async () => {
  await api("/api/friends/ada", { method: "POST" });
  await respond("tester", "accepted");
};

const asAda = (path: string, init?: RequestInit) =>
  SELF.fetch(`http://test${path}`, {
    ...init,
    headers: { cookie: "sid=ada-session", ...init?.headers },
  });

const respond = (handle: string, status: "accepted" | "declined") =>
  asAda(`/api/friends/${handle}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ status }),
  });

const handles = (list: { handle: string }[]) => list.map((u) => u.handle);

describe("friendship", () => {
  it("sends, shows up on both sides, and accepts", async () => {
    await withAda();
    expect((await api("/api/friends/ada", { method: "POST" })).status).toBe(201);

    expect(handles((await get("/api/friends")).outgoing)).toEqual(["ada"]);
    expect(handles((await json(await asAda("/api/friends"))).incoming)).toEqual(["tester"]);

    expect((await respond("tester", "accepted")).status).toBe(200);

    expect(handles((await get("/api/friends")).friends)).toEqual(["ada"]);
    expect((await get("/api/users/ada")).state).toBe("friends");
    expect(handles((await json(await asAda("/api/friends"))).friends)).toEqual(["tester"]);
  });

  it("refuses a second request by name when theirs is already waiting", async () => {
    await withAda();
    await api("/api/friends/ada", { method: "POST" });

    const clash = await asAda("/api/friends/tester", { method: "POST" });
    expect(clash.status).toBe(409);
    expect((await json(clash)).error).toContain("@tester already sent you a request");

    // Still one request, still theirs to answer.
    const { results } = await env.DB.prepare("select count(*) as n from friendship").all<{
      n: number;
    }>();
    expect(results[0].n).toBe(1);
  });

  it("sends the same request twice without making a second one", async () => {
    await withAda();
    await api("/api/friends/ada", { method: "POST" });
    const again = await api("/api/friends/ada", { method: "POST" });

    expect(again.status).toBe(200);
    expect((await json(again)).state).toBe("outgoing");
    expect(handles((await get("/api/friends")).outgoing)).toEqual(["ada"]);
  });

  it("carries the friend state into a handle search", async () => {
    await withAda();
    await api("/api/friends/ada", { method: "POST" });
    expect((await get("/api/users?q=ad")).map((u: { state: string }) => u.state)).toEqual([
      "outgoing",
    ]);

    // Never yourself: you cannot be your own friend.
    expect(await get("/api/users?q=tester")).toEqual([]);
  });

  it("unfriends from either side, and leaves nothing behind", async () => {
    await withAda();
    await api("/api/friends/ada", { method: "POST" });
    await respond("tester", "accepted");

    expect((await api("/api/friends/ada", { method: "DELETE" })).status).toBe(200);
    expect((await get("/api/users/ada")).state).toBe("none");
    expect((await get("/api/friends")).friends).toEqual([]);

    const { results } = await env.DB.prepare("select count(*) as n from friendship").all<{
      n: number;
    }>();
    expect(results[0].n).toBe(0);
  });

  it("cancels a request you sent", async () => {
    await withAda();
    await api("/api/friends/ada", { method: "POST" });
    expect((await api("/api/friends/ada", { method: "DELETE" })).status).toBe(200);
    expect(handles((await json(await asAda("/api/friends"))).incoming)).toEqual([]);
  });

  it("lets nobody but the recipient answer a request", async () => {
    await withAda();
    await api("/api/friends/ada", { method: "POST" });

    // The sender accepting their own request would be the whole point defeated.
    const self = await api("/api/friends/ada", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: "accepted" }),
    });
    expect(self.status).toBe(404);
    expect((await get("/api/users/ada")).state).toBe("outgoing");
  });

  it("makes a decline final for the sender, and reversible for the decliner", async () => {
    await withAda();
    await api("/api/friends/ada", { method: "POST" });
    await respond("tester", "declined");

    expect((await get("/api/users/ada")).state).toBe("declined");
    expect((await api("/api/friends/ada", { method: "POST" })).status).toBe(409);

    // A declined pair is in nobody's list — the row exists to stop a repeat, not to read.
    expect((await get("/api/friends")).outgoing).toEqual([]);
    expect((await json(await asAda("/api/friends"))).incoming).toEqual([]);

    // The one who declined sees a clean slate, and may start their own.
    expect((await json(await asAda("/api/users/tester"))).state).toBe("none");
    expect((await asAda("/api/friends/tester", { method: "POST" })).status).toBe(201);
    expect((await get("/api/users/ada")).state).toBe("incoming");

    const { results } = await env.DB.prepare("select count(*) as n from friendship").all<{
      n: number;
    }>();
    expect(results[0].n).toBe(1);
  });

  it("refuses yourself and an unknown handle", async () => {
    await withAda();
    expect((await api("/api/friends/tester", { method: "POST" })).status).toBe(400);
    expect((await api("/api/friends/nobody", { method: "POST" })).status).toBe(404);
  });
});

describe("a friend's archive", () => {
  it("shows a stranger nothing, not even that it is there", async () => {
    await withAda();
    const id = await hersId();

    for (const path of [
      "/api/items?user=ada",
      `/api/items/${id}?user=ada`,
      "/api/items/tags?user=ada",
      "/api/watch?user=ada",
      "/api/stats?user=ada",
    ]) {
      expect((await api(path)).status, path).toBe(404);
    }
  });

  it("grants nothing while the request is only pending", async () => {
    await withAda();
    await api("/api/friends/ada", { method: "POST" });

    expect((await api("/api/items?user=ada")).status).toBe(404);
    expect((await api("/api/stats?user=ada")).status).toBe(404);
    // And nothing leaks the other way either, while she has not answered.
    expect((await asAda("/api/items?user=tester")).status).toBe(404);
  });

  it("opens the reads once accepted, both ways", async () => {
    await withAda();
    await accept();

    const theirs = await get("/api/items?user=ada");
    expect(theirs.items.map((i: { title: string }) => i.title)).toEqual(["Hers"]);
    expect((await get(`/api/items/${await hersId()}?user=ada`)).score).toBe(8);
    expect((await get("/api/stats?user=ada")).counts.items).toBe(1);

    const mine = await json(await asAda("/api/items?user=tester"));
    expect(mine.items.map((i: { title: string }) => i.title)).toEqual(["Mine"]);

    // Without the parameter you are still reading your own.
    expect((await get("/api/items")).items.map((i: { title: string }) => i.title)).toEqual([
      "Mine",
    ]);
  });

  it("never lets a friend write to the other's rows", async () => {
    await withAda();
    await accept();
    const id = await hersId();

    expect(
      (
        await api(`/api/items/${id}?user=ada`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ score: 1 }),
        })
      ).status,
    ).toBe(404);
    expect((await api(`/api/items/${id}?user=ada`, { method: "DELETE" })).status).toBe(404);
    expect(
      (
        await api("/api/watch?user=ada", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ itemId: id }),
        })
      ).status,
    ).toBe(404);

    const { results } = await env.DB.prepare("select score from item where id = ?")
      .bind(id)
      .all<{ score: number | null }>();
    expect(results[0].score).toBe(8);
  });

  it("files a write sent with ?user= in your own archive, not theirs", async () => {
    await withAda();
    await accept();

    const created = await json(
      await api("/api/items?user=ada", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "film", title: "Ours" }),
      }),
    );

    const { results } = await env.DB.prepare("select user_id from item where id = ?")
      .bind(created.id)
      .all<{ user_id: number }>();
    const { results: me } = await env.DB.prepare(
      "select id from user where handle = 'tester'",
    ).all<{ id: number }>();
    expect(results[0].user_id).toBe(me[0].id);
  });

  it("keeps an export to your own archive, friend or not", async () => {
    await withAda();
    await accept();

    const file = await get("/api/export?user=ada");
    expect(file.items.map((i: { title: string }) => i.title)).toEqual(["Mine"]);
  });

  it("closes again on unfriend", async () => {
    await withAda();
    await accept();
    expect((await api("/api/items?user=ada")).status).toBe(200);

    await api("/api/friends/ada", { method: "DELETE" });
    expect((await api("/api/items?user=ada")).status).toBe(404);
  });

  it("404s a handle that does not exist, the same as one that is not yours", async () => {
    await withAda();
    expect((await api("/api/items?user=nobody")).status).toBe(404);
  });
});

describe("what friends have been filing", () => {
  it("is empty until somebody accepts", async () => {
    await withAda();
    expect(await get("/api/friends/feed")).toEqual([]);

    await api("/api/friends/ada", { method: "POST" });
    expect(await get("/api/friends/feed")).toEqual([]);
  });

  it("carries a friend's titles, and who filed them", async () => {
    await withAda();
    await accept();

    const feed = await get("/api/friends/feed");
    expect(feed).toHaveLength(1);
    expect(feed[0].user.handle).toBe("ada");
    expect(feed[0].item.title).toBe("Hers");
    // Never your own rows: you know what you archived.
    expect(feed.map((e: { item: { title: string } }) => e.item.title)).not.toContain("Mine");
  });

  it("stops carrying them when the friendship ends", async () => {
    await withAda();
    await accept();
    await api("/api/friends/ada", { method: "DELETE" });
    expect(await get("/api/friends/feed")).toEqual([]);
  });

  it("refuses a limit outside the range", async () => {
    await withAda();
    expect((await api("/api/friends/feed?limit=0")).status).toBe(400);
    expect((await api("/api/friends/feed?limit=500")).status).toBe(400);
  });
});

describe("finding people", () => {
  it("matches a display name as well as a handle", async () => {
    await withAda();
    await env.DB.prepare("update user set name = 'Ada Lovelace' where handle = 'ada'").run();

    expect((await get("/api/users?q=lovelace")).map((u: { handle: string }) => u.handle)).toEqual([
      "ada",
    ]);
    expect((await get("/api/users?q=ADA")).map((u: { handle: string }) => u.handle)).toEqual([
      "ada",
    ]);
  });
});
