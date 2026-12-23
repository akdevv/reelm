import { eq } from "drizzle-orm";
import { Hono } from "hono";

import { db } from "@/db";
import {
  cancelImport,
  currentJob,
  ImportConflict,
  ImportTooBig,
  isActive,
  resumeImport,
  startImport,
  tick,
  toImportJob,
} from "@/lib/import";
import { viewer } from "@/lib/owner";
import type { App } from "@/lib/session";
import { importJobs } from "@/schema";

/**
 * Server-side imports. The browser uploads once; open tabs and the cron then process it a batch at a time.
 */
const app = new Hono<App>();

/** The raw file, JSON or CSV by content type. Uploading the same file resumes it. */
app.post("/", async (c) => {
  const csv = (c.req.header("content-type") ?? "").includes("csv");
  try {
    const job = await startImport(db(c.env.DB), viewer(c).id, await c.req.text(), csv);
    return c.json(toImportJob(job), 202);
  } catch (cause) {
    if (cause instanceof ImportConflict) return c.json({ error: cause.message }, 409);
    if (cause instanceof ImportTooBig)
      return c.json({ error: "That file is too big. The limit is 10 MB." }, 413);
    const message = cause instanceof Error ? cause.message : "";
    return c.json(
      {
        error:
          message === "nothing to import"
            ? "That file has no titles in it."
            : "That file could not be read. Use a reelm export, JSON or CSV.",
      },
      400,
    );
  }
});

app.get("/current", async (c) => {
  const job = await currentJob(db(c.env.DB), viewer(c).id);
  return c.json(job ? toImportJob(job) : null);
});

/** Process one batch. Safe from two tabs at once: only one does the work. */
app.post("/current/tick", async (c) => {
  const database = db(c.env.DB);
  const job = await currentJob(database, viewer(c).id);
  if (!job) return c.json(null);
  const work = tick(database, c.env.TMDB_API_KEY, job.id);
  // Closing or refreshing the tab drops the request; this lets the step finish anyway.
  c.executionCtx.waitUntil(work.catch(() => {}));
  const after = await work;
  return c.json(after ? toImportJob(after) : null);
});

/** Stop, keeping what's in. It can be resumed for 15 minutes. */
app.post("/current/cancel", async (c) => {
  const job = await cancelImport(db(c.env.DB), viewer(c).id);
  return c.json(job ? toImportJob(job) : null);
});

app.post("/current/resume", async (c) => {
  const job = await resumeImport(db(c.env.DB), viewer(c).id);
  return c.json(job ? toImportJob(job) : null);
});

/** Clear a finished or stopped job, and its file. A running one stays. */
app.delete("/current", async (c) => {
  const database = db(c.env.DB);
  const job = await currentJob(database, viewer(c).id);
  if (job && !isActive(job)) await database.delete(importJobs).where(eq(importJobs.id, job.id));
  return c.json(null);
});

export default app;
