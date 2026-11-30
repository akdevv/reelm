import { Hono } from "hono";
import { rateLimit } from "@/lib/limit";
import type { App } from "@/lib/session";
import { proxy, toResults, ttl, type TmdbSearchPage } from "@/lib/tmdb";

const app = new Hono<App>();

// Every TMDB call spends the app's one API key, so this is the one to protect.
app.use("*", rateLimit("SEARCH_LIMIT"));

// watch/providers rides along rather than costing a second round trip. TMDB's terms
// require the JustWatch link that comes with it to be shown wherever it is — the title
// page does, in `where-to-watch.tsx`.
const APPEND = "?append_to_response=credits,videos,external_ids,watch/providers";
const numeric = (s: string) => /^\d+$/.test(s);

app.get("/search", async (c) => {
  const q = (c.req.query("q") ?? "").trim();
  if (!q) return c.json({ error: "q required" }, 400);
  if (q.length > 200) return c.json({ error: "q too long" }, 400);

  const page = c.req.query("page") ?? "1";
  if (!numeric(page)) return c.json({ error: "bad page" }, 400);

  // multi covers films and shows. People come back too, filtered in toResults.
  const path = `/search/multi?query=${encodeURIComponent(q)}&include_adult=false&page=${page}`;
  return proxy<TmdbSearchPage>(c, path, ttl.search, toResults);
});

app.get("/movie/:id", async (c) => {
  const id = c.req.param("id");
  if (!numeric(id)) return c.json({ error: "bad id" }, 400);
  return proxy(c, `/movie/${id}${APPEND}`, ttl.film);
});

app.get("/tv/:id", async (c) => {
  const id = c.req.param("id");
  if (!numeric(id)) return c.json({ error: "bad id" }, 400);
  return proxy(c, `/tv/${id}${APPEND}`, ttl.show);
});

app.get("/tv/:id/season/:n", async (c) => {
  const { id, n } = c.req.param();
  if (!numeric(id) || !numeric(n)) return c.json({ error: "bad id" }, 400);
  return proxy(c, `/tv/${id}/season/${n}?`, ttl.season);
});

export default app;
