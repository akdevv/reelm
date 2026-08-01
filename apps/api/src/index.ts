import { Hono } from "hono";

import data from "@/routes/data";
import items from "@/routes/items";
import meta from "@/routes/meta";
import stats from "@/routes/stats";
import tmdb from "@/routes/tmdb";
import watch from "@/routes/watch";

const app = new Hono<{ Bindings: CloudflareBindings }>();

app.get("/", (c) =>
  c.json({
    name: "reelm",
    description: "A personal film and TV archive.",
  }),
);

app.get("/health", async (c) => {
  await c.env.DB.prepare("SELECT 1").first();
  return c.json({ status: "ok" });
});

app.route("/api/items", items);
app.route("/api/watch", watch);
app.route("/api/meta", meta);
app.route("/api/tmdb", tmdb);
app.route("/api/stats", stats);
app.route("/api", data);

export default app;
