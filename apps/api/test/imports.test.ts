import { env } from "cloudflare:test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ImportJob } from "@reelm/shared";

import { db } from "@/db";
import { advanceImports, tick } from "@/lib/import";
import { PER_SECOND, reserve } from "@/lib/tmdb-budget";
import { addUser, api, get, json, reset, stubTmdb } from "./helpers";

const film = (id: number, title = `Film ${id}`) => ({
  tmdbKey: `movie:${id}`,
  type: "film",
  title,
  year: 2000,
  status: "watched",
  score: 8,
});

/** `n` films the stub doesn't know, so artwork fails fast. */
const file = (n: number, first = 1) => ({
  exportedAt: "2026-01-01",
  items: Array.from({ length: n }, (_, i) => film(first + i)),
});

const upload = async (body: unknown, type = "application/json") =>
  api("/api/imports", {
    method: "POST",
    headers: { "content-type": type },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const tickOnce = async () =>
  json<ImportJob | null>(await api("/api/imports/current/tick", { method: "POST" }));

/** Ticks until the job leaves `phase`, like an open tab does. */
async function runUntilNot(phase: ImportJob["phase"], limit = 100) {
  let job = await get<ImportJob>("/api/imports/current");
  for (let i = 0; job?.phase === phase && i < limit; i++) job = (await tickOnce())!;
  return job;
}

const cancel = async () =>
  json<ImportJob>(await api("/api/imports/current/cancel", { method: "POST" }));

const resume = async () =>
  json<ImportJob>(await api("/api/imports/current/resume", { method: "POST" }));

/** Every film exists on TMDB, with a poster. */
const anyFilm = (n: number, first = 1) =>
  stubTmdb(
    Object.fromEntries(
      Array.from({ length: n }, (_, i) => [
        `/movie/${first + i}`,
        { id: first + i, title: `Film ${first + i}`, poster_path: "/p.jpg" },
      ]),
    ),
  );

/** env.DB, counting the queries Cloudflare would: a batch is one. */
function counted() {
  const seen = { queries: 0 };
  const inner = new WeakMap<object, D1PreparedStatement>();
  const wrap = (statement: D1PreparedStatement): D1PreparedStatement => {
    const proxy = new Proxy(statement, {
      get(target, name) {
        if (name === "bind") return (...args: unknown[]) => wrap(target.bind(...args));
        const value = Reflect.get(target, name);
        if (typeof value !== "function") return value;
        return (...args: unknown[]) => {
          if (["all", "raw", "run", "first"].includes(String(name))) seen.queries++;
          return value.apply(target, args);
        };
      },
    });
    inner.set(proxy, statement);
    return proxy;
  };
  const d1 = {
    prepare: (query: string) => wrap(env.DB.prepare(query)),
    batch: (all: D1PreparedStatement[]) => {
      seen.queries++;
      return env.DB.batch(all.map((s) => inner.get(s) ?? s));
    },
  } as unknown as D1Database;
  return { database: db(d1), seen };
}

const count = async (table: string) =>
  (await env.DB.prepare(`select count(*) n from ${table}`).first<{ n: number }>())!.n;

beforeEach(reset);

describe("background import", () => {
  it("stores the file and writes it a batch at a time", async () => {
    stubTmdb();
    const res = await upload(file(60));
    expect(res.status).toBe(202);
    expect(await json<ImportJob>(res)).toMatchObject({ phase: "rows", total: 60, done: 0 });
    // The upload only stores the file.
    expect(await count("item")).toBe(0);

    const first = await tickOnce();
    expect(first).toMatchObject({ phase: "rows", done: 50, created: 50 });

    const after = await runUntilNot("rows");
    expect(after.done).toBe(60);
    expect(after.created).toBe(60);
    expect(await count("item")).toBe(60);
    expect(await count("import_chunk")).toBe(0);
  });

  it("reads CSV too", async () => {
    stubTmdb();
    const csv = "tmdbKey,type,title,status\nmovie:550,film,Fight Club,watched\n";
    expect((await upload(csv, "text/csv")).status).toBe(202);
    await runUntilNot("rows");
    expect(await count("item")).toBe(1);
  });

  it("fetches artwork after the rows, and retries a title TMDB fails on", async () => {
    const { calls } = stubTmdb({ "/movie/404": null });
    await upload({ items: [film(550, "Fight Club"), film(404, "Lost")] });
    const art = await runUntilNot("rows");
    expect(art).toMatchObject({ phase: "art", art: { total: 2, done: 0, failed: 0 } });

    const done = await runUntilNot("art");
    expect(done).toMatchObject({ phase: "done", art: { total: 2, done: 2, failed: 1 } });
    expect(calls.filter((c) => c === "/movie/404")).toHaveLength(3);
    const poster = await env.DB.prepare(
      "select poster_path p from meta where tmdb_key = 'movie:550'",
    ).first();
    expect(poster?.p).toBeTruthy();
  });

  it("only fetches artwork that is missing", async () => {
    stubTmdb();
    await upload({ items: [film(550, "Fight Club")] });
    await runUntilNot("rows");
    await runUntilNot("art");

    // The poster exists now, so nothing is fetched.
    await upload({ items: [film(550, "Fight Club")], again: true });
    expect(await runUntilNot("rows")).toMatchObject({ phase: "done", art: { total: 0 } });
  });

  it("resumes the same file from where it stopped", async () => {
    stubTmdb();
    const body = file(60);
    await upload(body);
    await tickOnce();
    // Stopped part-way, as five failed ticks leave it.
    await env.DB.prepare("update import_job set phase = 'failed', error = 'stopped'").run();

    const resumed = await json<ImportJob>(await upload(body));
    expect(resumed).toMatchObject({ phase: "rows", done: 50, error: null });
    const after = await runUntilNot("rows");
    expect(after).toMatchObject({ done: 60, created: 60 });
  });

  it("uploading the running file again changes nothing", async () => {
    stubTmdb();
    const body = file(60);
    await upload(body);
    await tickOnce();
    expect(await json<ImportJob>(await upload(body))).toMatchObject({ phase: "rows", done: 50 });
  });

  it("refuses a different file while one is running", async () => {
    stubTmdb();
    await upload(file(30));
    const res = await upload(file(5, 500));
    expect(res.status).toBe(409);
  });

  it("refuses a file it cannot read", async () => {
    expect((await upload("not json")).status).toBe(400);
    expect((await upload({ items: [] })).status).toBe(400);
  });

  it("pauses edits while rows are being written, not while artwork is", async () => {
    stubTmdb();
    await upload(file(30));
    const blocked = await api("/api/items", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "Mine", type: "film" }),
    });
    expect(blocked.status).toBe(423);
    expect((await api("/api/items")).status).toBe(200);

    await runUntilNot("rows");
    const id = (await env.DB.prepare("select id from item limit 1").first<{ id: number }>())!.id;
    const res = await api(`/api/items/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ score: 3 }),
    });
    expect(res.status).toBe(200);
  });

  it("two drivers at once never run the same batch twice", async () => {
    stubTmdb();
    await upload(file(30));
    const [a, b] = await Promise.all([tickOnce(), tickOnce()]);
    // Either one held the lease or they ran in turn; never both on the same rows.
    expect(await count("item")).toBe(Math.max(a!.done, b!.done));
    const after = await runUntilNot("rows");
    expect(after.created).toBe(30);
    expect(await count("item")).toBe(30);
  });

  it("a tick that finds the job held does nothing", async () => {
    stubTmdb();
    await upload(file(30));
    await env.DB.prepare("update import_job set lease_until = ?")
      .bind(Date.now() + 60_000)
      .run();
    expect(await tickOnce()).toMatchObject({ done: 0 });
    expect(await count("item")).toBe(0);
  });

  it("the cron carries a job on with no tab open", async () => {
    stubTmdb({ "/movie/1": null, "/movie/2": null });
    await upload(file(2));
    await advanceImports(db(env.DB), "test-key");
    const job = await get<ImportJob>("/api/imports/current");
    expect(job.done).toBe(2);
    expect(job.phase).not.toBe("rows");
  });

  it("a finished job can be cleared, a running one cannot", async () => {
    stubTmdb();
    await upload(file(30));
    await api("/api/imports/current", { method: "DELETE" });
    expect(await get("/api/imports/current")).not.toBeNull();

    await env.DB.prepare("update import_job set phase = 'done'").run();
    await api("/api/imports/current", { method: "DELETE" });
    expect(await get("/api/imports/current")).toBeNull();
  });
});

describe("cancel and resume", () => {
  it("keeps what's in, unlocks editing, and carries on when resumed", async () => {
    anyFilm(60);
    await upload(file(60));
    await tickOnce();

    const cancelled = await cancel();
    expect(cancelled).toMatchObject({ phase: "cancelled", done: 50 });
    const minutes = (cancelled.expiresAt! - Date.now()) / 60_000;
    expect(minutes).toBeGreaterThan(14);
    expect(minutes).toBeLessThanOrEqual(15);

    // Nothing moves while it's cancelled, and edits work again.
    expect(await tickOnce()).toMatchObject({ phase: "cancelled", done: 50 });
    await advanceImports(db(env.DB), "test-key");
    expect(await count("item")).toBe(50);
    const id = (await env.DB.prepare("select id from item limit 1").first<{ id: number }>())!.id;
    const edit = await api(`/api/items/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ score: 3 }),
    });
    expect(edit.status).toBe(200);

    expect(await resume()).toMatchObject({ phase: "rows", done: 50, expiresAt: null });
    expect(await runUntilNot("rows")).toMatchObject({ done: 60, created: 60 });
    expect(await count("item")).toBe(60);
  });

  it("a cancel that lands during a step wins", async () => {
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    anyFilm(60);
    await upload(file(60));
    await tickOnce();

    const real = globalThis.fetch;
    vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
      await held;
      return real(input);
    });
    const step = tickOnce();
    await vi.waitFor(async () => {
      const row = await env.DB.prepare("select lease_until n from import_job").first<{
        n: number;
      }>();
      expect(row!.n).toBeGreaterThan(0);
    });
    await cancel();
    release();
    expect((await step)!.phase).toBe("cancelled");
  });

  it("the same file picks a cancelled import back up", async () => {
    anyFilm(60);
    await upload(file(60));
    await tickOnce();
    await cancel();
    expect(await json<ImportJob>(await upload(file(60)))).toMatchObject({
      phase: "rows",
      done: 50,
    });
  });

  it("a file with one entry changed updates it, adds nothing twice, and refetches no artwork", async () => {
    anyFilm(60);
    await upload(file(60));
    await runUntilNot("rows");
    await runUntilNot("art");

    const { calls } = anyFilm(61);
    const edited = file(61);
    edited.items[4].score = 2;
    await upload(edited);
    await runUntilNot("rows");
    const done = await runUntilNot("art");

    expect(done).toMatchObject({ phase: "done", created: 1, updated: 60 });
    expect(await count("item")).toBe(61);
    expect(calls).toEqual(["/movie/61"]);
    const row = await env.DB.prepare("select score from item where tmdb_key = 'movie:5'").first();
    expect(row?.score).toBe(2);
  });

  it("an edited file can replace a cancelled import straight away", async () => {
    anyFilm(60);
    await upload(file(60));
    await tickOnce();
    await cancel();
    const edited = file(60);
    edited.items[0].title = "Renamed";
    expect(await json<ImportJob>(await upload(edited))).toMatchObject({ phase: "rows", done: 0 });
    await runUntilNot("rows");
    expect(await count("item")).toBe(60);
  });

  it("forgets a stopped import after its time is up, but not the titles", async () => {
    anyFilm(60);
    await upload(file(60));
    await tickOnce();
    await cancel();
    await env.DB.prepare("update import_job set expires_at = ?")
      .bind(Date.now() - 1)
      .run();

    expect(await get("/api/imports/current")).toBeNull();
    expect(await resume()).toBeNull();
    await advanceImports(db(env.DB), "test-key");
    expect(await count("import_job")).toBe(0);
    expect(await count("import_chunk")).toBe(0);
    expect(await count("item")).toBe(50);
  });
});

describe("a step that goes wrong", () => {
  it("leaves nothing half-written, waits, and then finishes", async () => {
    anyFilm(10);
    await upload(file(10));
    // The save shares a transaction with the rows, so breaking one must undo the other.
    await env.DB.prepare(
      "create trigger boom before update of cursor on import_job begin select raise(abort, 'boom'); end",
    ).run();
    try {
      expect(await tickOnce()).toMatchObject({ phase: "rows", done: 0 });
      expect(await count("item")).toBe(0);
    } finally {
      await env.DB.prepare("drop trigger boom").run();
    }
    const row = await env.DB.prepare("select failures, lease_until l from import_job").first<{
      failures: number;
      l: number;
    }>();
    expect(row!.failures).toBe(1);
    expect(row!.l).toBeGreaterThan(Date.now());

    await env.DB.prepare("update import_job set lease_until = 0").run();
    expect(await runUntilNot("rows")).toMatchObject({ done: 10, created: 10 });
  });
});

describe("rows", () => {
  it("keeps two titles that share a name and year but not a TMDB id", async () => {
    anyFilm(2);
    await upload({ items: [film(1, "Twins"), film(2, "Twins")] });
    await runUntilNot("rows");
    expect(await count("item")).toBe(2);
  });

  it("stores tags, episodes and titles without a TMDB id", async () => {
    stubTmdb();
    await upload({
      items: [
        { type: "film", title: "Home Video", year: 2020, status: "watched", tags: ["a", "b", "a"] },
        {
          type: "show",
          title: "Home Series",
          status: "watching",
          watches: [
            { season: 1, episode: 1, watchedOn: "2024-01-01" },
            { season: 1, episode: 2, watchedOn: null },
          ],
        },
      ],
    });
    expect(await runUntilNot("rows")).toMatchObject({ phase: "done", created: 2, watches: 3 });
    expect(await count("item_tag")).toBe(2);
    expect(await count("watch")).toBe(3);
  });
});

describe("limits", () => {
  it("stays inside the free plan's 50 queries, for a step and for a whole cron run", async () => {
    anyFilm(400);
    await upload(file(400));
    const { id } = (await env.DB.prepare("select id from import_job").first<{ id: number }>())!;

    const one = counted();
    await tick(one.database, "test-key", id);
    await tick(one.database, "test-key", id);
    expect(one.seen.queries / 2).toBeLessThanOrEqual(12);

    // Four people importing at once share the run.
    for (const n of [1, 2, 3]) {
      await addUser(`other${n}`, `token-${n}`);
      await api("/api/imports", {
        method: "POST",
        headers: { authorization: `Bearer token-${n}`, "content-type": "application/json" },
        body: JSON.stringify(file(120)),
      });
    }
    for (let run = 0; run < 3; run++) {
      const { calls } = anyFilm(400);
      const cron = counted();
      await advanceImports(cron.database, "test-key");
      expect(cron.seen.queries).toBeLessThan(50);
      expect(calls.length).toBeLessThan(50);
    }
  }, 30_000);

  it("fetches artwork while rows are still going in", async () => {
    const { calls } = anyFilm(120);
    await upload(file(120));
    await tickOnce();
    const second = await tickOnce();
    expect(second).toMatchObject({ phase: "rows", done: 100 });
    expect(second!.art.done).toBe(6);
    expect(calls).toHaveLength(6);
  });

  it("shares one TMDB allowance between everybody", async () => {
    const database = db(env.DB);
    const now = vi.spyOn(Date, "now").mockReturnValue(1_800_000_000_999);
    try {
      expect(await reserve(database, PER_SECOND)).toBe(true);
      expect(await reserve(database, 1)).toBe(false);
      now.mockReturnValue(1_800_000_001_000);
      expect(await reserve(database, 1)).toBe(true);
    } finally {
      now.mockRestore();
    }
  });

  it("stops asking when TMDB says to slow down, and doesn't hold it against the title", async () => {
    const { calls } = stubTmdb({
      "/movie/1": () =>
        new Response("slow down", { status: 429, headers: { "retry-after": "30" } }),
    });
    await upload(file(1));
    await runUntilNot("rows");
    await tickOnce();
    expect(calls).toHaveLength(1);

    const waiting = await tickOnce();
    expect(calls).toHaveLength(1);
    expect(waiting).toMatchObject({ phase: "art", art: { done: 0, failed: 0 } });
    const row = await env.DB.prepare("select paused_until n from tmdb_budget").first<{
      n: number;
    }>();
    expect(row!.n - Date.now()).toBeGreaterThan(25_000);
  });
});
