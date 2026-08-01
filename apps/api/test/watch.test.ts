import { env } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";

import { api, get, idOf, json, post, seed } from "./helpers";

const statusOf = async (title: string) => (await get(`/api/items/${await idOf(title)}`)).status;

const show = (title: string, status = "watchlist") => ({
  title,
  type: "show" as const,
  tmdbKey: "tv:2",
  status,
});

beforeEach(() =>
  seed(
    [{ title: "Logan", status: "watchlist" }, show("Severance")],
    [
      {
        tmdbKey: "tv:2",
        title: "Severance",
        runtime: 50,
        seasonRows: [
          // Season 0 is where TMDB parks the specials.
          [0, 4, 100],
          [1, 3, 150],
          [2, 2, 100],
        ],
      },
    ],
  ),
);

describe("POST /api/watch", () => {
  it("marks a film watched", async () => {
    await post("/api/watch", { itemId: await idOf("Logan") });
    expect(await statusOf("Logan")).toBe("watched");
  });

  it("moves a show to watching on the first episode", async () => {
    await post("/api/watch", { itemId: await idOf("Severance"), season: 1, episode: 1 });
    expect(await statusOf("Severance")).toBe("watching");
  });

  it("marks a show watched once every real season is complete", async () => {
    const itemId = await idOf("Severance");
    for (const [season, episodes] of [
      [1, 3],
      [2, 2],
    ]) {
      for (let episode = 1; episode <= episodes; episode++) {
        await post("/api/watch", { itemId, season, episode });
      }
    }
    expect(await statusOf("Severance")).toBe("watched");
  });

  it("does not let unwatched specials block completion", async () => {
    // Season 0 has 4 episodes and none are logged above, yet the show is complete.
    const itemId = await idOf("Severance");
    for (const [season, episodes] of [
      [1, 3],
      [2, 2],
    ]) {
      for (let episode = 1; episode <= episodes; episode++) {
        await post("/api/watch", { itemId, season, episode });
      }
    }
    expect(await statusOf("Severance")).toBe("watched");
  });

  it("records a rewatch as a second row rather than deduping", async () => {
    const itemId = await idOf("Severance");
    await post("/api/watch", { itemId, season: 1, episode: 1 });
    await post("/api/watch", { itemId, season: 1, episode: 1 });
    const watches = await get("/api/watch");
    expect(watches.filter((w: any) => w.itemId === itemId)).toHaveLength(2);
  });

  it("leaves dropped alone while nothing is logged", async () => {
    const itemId = await idOf("Severance");
    await env.DB.prepare("update item set status = 'dropped' where id = ?").bind(itemId).run();

    // A delete that matches nothing still runs syncStatus.
    await api(`/api/watch?itemId=${itemId}`, { method: "DELETE" });
    expect(await statusOf("Severance")).toBe("dropped");
  });

  it("lets a logged episode pull a show back out of dropped", async () => {
    const itemId = await idOf("Severance");
    await env.DB.prepare("update item set status = 'dropped' where id = ?").bind(itemId).run();

    await post("/api/watch", { itemId, season: 1, episode: 1 });
    expect(await statusOf("Severance")).toBe("watching");
  });

  it("never arrives at dropped by arithmetic — an emptied show falls back to the watchlist", async () => {
    const itemId = await idOf("Severance");
    await post("/api/watch", { itemId, season: 1, episode: 1 });
    await api(`/api/watch?itemId=${itemId}`, { method: "DELETE" });
    expect(await statusOf("Severance")).toBe("watchlist");
  });

  it("requires an itemId", async () => {
    const res = await api("/api/watch", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ season: 1 }),
    });
    expect(res.status).toBe(400);
  });

  it("404s for an unknown item", async () => {
    const res = await api("/api/watch", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ itemId: 999999 }),
    });
    expect(res.status).toBe(404);
  });
});

describe("DELETE /api/watch", () => {
  it("demotes a film back to the watchlist when its last viewing goes", async () => {
    const itemId = await idOf("Logan");
    await post("/api/watch", { itemId });
    expect(await statusOf("Logan")).toBe("watched");

    await api(`/api/watch?itemId=${itemId}`, { method: "DELETE" });
    expect(await statusOf("Logan")).toBe("watchlist");
  });

  it("drops only the requested episode", async () => {
    const itemId = await idOf("Severance");
    await post("/api/watch", { itemId, season: 1, episode: 1 });
    await post("/api/watch", { itemId, season: 1, episode: 2 });

    const res = await api(`/api/watch?itemId=${itemId}&season=1&episode=1`, { method: "DELETE" });
    expect((await json(res)).deleted).toBe(1);
    expect((await get("/api/watch")).filter((w: any) => w.itemId === itemId)).toHaveLength(1);
  });

  it("drops every rewatch of an episode, not just one", async () => {
    const itemId = await idOf("Severance");
    await post("/api/watch", { itemId, season: 1, episode: 1 });
    await post("/api/watch", { itemId, season: 1, episode: 1 });
    const res = await api(`/api/watch?itemId=${itemId}&season=1&episode=1`, { method: "DELETE" });
    expect((await json(res)).deleted).toBe(2);
  });

  it("demotes a complete show when an episode is removed", async () => {
    const itemId = await idOf("Severance");
    for (const [season, episodes] of [
      [1, 3],
      [2, 2],
    ]) {
      for (let episode = 1; episode <= episodes; episode++) {
        await post("/api/watch", { itemId, season, episode });
      }
    }
    await api(`/api/watch?itemId=${itemId}&season=2&episode=1`, { method: "DELETE" });
    expect(await statusOf("Severance")).toBe("watching");
  });

  it("requires an itemId", async () => {
    expect((await api("/api/watch", { method: "DELETE" })).status).toBe(400);
  });
});

describe("POST /api/watch/season", () => {
  it("marks every episode of a season", async () => {
    const itemId = await idOf("Severance");
    const body = await post("/api/watch/season", { itemId, season: 1 });
    expect(body.marked).toBe(3);
    expect(await statusOf("Severance")).toBe("watching");
  });

  it("only fills the gaps on a second pass", async () => {
    const itemId = await idOf("Severance");
    await post("/api/watch", { itemId, season: 1, episode: 2 });
    expect((await post("/api/watch/season", { itemId, season: 1 })).marked).toBe(2);
  });

  it("unmarks a season", async () => {
    const itemId = await idOf("Severance");
    await post("/api/watch/season", { itemId, season: 1 });
    const body = await post("/api/watch/season", { itemId, season: 1, watched: false });
    expect(body.deleted).toBe(3);
    expect(await statusOf("Severance")).toBe("watchlist");
  });

  it("inserts a season far past D1's 100-variable statement cap", async () => {
    // A specials season really can run to hundreds of episodes.
    await seed(
      [{ title: "Long Runner", type: "show", tmdbKey: "tv:9", status: "watchlist" }],
      [{ tmdbKey: "tv:9", title: "Long Runner", runtime: 20, seasonRows: [[1, 300, 6000]] }],
    );
    const itemId = await idOf("Long Runner");
    expect((await post("/api/watch/season", { itemId, season: 1 })).marked).toBe(300);

    const { results } = await env.DB.prepare("select count(*) as n from watch where item_id = ?")
      .bind(itemId)
      .all<{ n: number }>();
    expect(results[0].n).toBe(300);
  });

  it("requires both itemId and season", async () => {
    const res = await api("/api/watch/season", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ itemId: await idOf("Severance") }),
    });
    expect(res.status).toBe(400);
  });

  it("404s for a season the metadata does not know", async () => {
    const res = await api("/api/watch/season", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ itemId: await idOf("Severance"), season: 99 }),
    });
    expect(res.status).toBe(404);
  });

  it("400s for an item with no metadata at all", async () => {
    const res = await api("/api/watch/season", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ itemId: await idOf("Logan"), season: 1 }),
    });
    expect(res.status).toBe(400);
  });
});
