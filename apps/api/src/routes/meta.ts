import { Hono } from "hono";

import { db } from "@/db";
import { meta, metaGenres, metaKeywords, metaSeasons } from "@/schema";

const app = new Hono<{ Bindings: CloudflareBindings }>();

// Whole tables — the client filters. data-shape.md 3
app.get("/", async (c) => c.json(await db(c.env.DB).select().from(meta)));
app.get("/genres", async (c) => c.json(await db(c.env.DB).select().from(metaGenres)));
app.get("/keywords", async (c) => c.json(await db(c.env.DB).select().from(metaKeywords)));
app.get("/seasons", async (c) => c.json(await db(c.env.DB).select().from(metaSeasons)));

export default app;
