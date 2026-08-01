import { Hono } from "hono";

import { db } from "@/db";
import { ingestMeta } from "@/lib/meta";
import { parseKey } from "@/lib/tmdb";
import { meta, metaGenres, metaKeywords, metaSeasons } from "@/schema";

const app = new Hono<{ Bindings: CloudflareBindings }>();

app.get("/", async (c) => c.json(await db(c.env.DB).select().from(meta)));
app.get("/genres", async (c) => c.json(await db(c.env.DB).select().from(metaGenres)));
app.get("/keywords", async (c) => c.json(await db(c.env.DB).select().from(metaKeywords)));
app.get("/seasons", async (c) => c.json(await db(c.env.DB).select().from(metaSeasons)));

/** Re-fetch one title: picks up newly aired seasons, and fills in what an import skipped. */
app.post("/:tmdbKey/refresh", async (c) => {
  const tmdbKey = c.req.param("tmdbKey");
  if (!parseKey(tmdbKey)) return c.json({ error: "invalid tmdbKey" }, 400);

  const row = await ingestMeta(db(c.env.DB), c.env.TMDB_API_KEY, tmdbKey);
  return row ? c.json(row) : c.json({ error: "tmdb unavailable" }, 502);
});

export default app;
