import { env } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import type { ImportJob } from "@reelm/shared";

import { db } from "@/db";
import { advanceImports } from "@/lib/import";
import { api, get, json, reset, stubTmdb } from "./helpers";

const film = (id: number, title = `Film ${id}`) => ({
  tmdbKey: `movie:${id}`,
  type: "film",
  title,
  year: 2000,
  status: "watched",
  score: 8,
});

/** `n` films TMDB doesn't know, so artwork fails fast. */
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
    expect(first).toMatchObject({ phase: "rows", done: 25, created: 25 });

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
    expect(resumed).toMatchObject({ phase: "rows", done: 25, error: null });
    const after = await runUntilNot("rows");
    expect(after).toMatchObject({ done: 60, created: 60 });
  });

  it("uploading the running file again changes nothing", async () => {
    stubTmdb();
    const body = file(60);
    await upload(body);
    await tickOnce();
    expect(await json<ImportJob>(await upload(body))).toMatchObject({ phase: "rows", done: 25 });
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
