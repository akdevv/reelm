import { Hono } from "hono";
import type { SearchResult } from "@reelm/shared";
import { TYPE, proxy, ttl, type TmdbSearchPage } from "@/lib/tmdb";

const app = new Hono<{ Bindings: CloudflareBindings }>();

// watch/providers rides along rather than costing a second round trip. TMDB's terms
// require the JustWatch link that comes with it to be shown wherever it is — the title
// page does, in `where-to-watch.tsx`.
const APPEND = "?append_to_response=credits,videos,external_ids,watch/providers";
const numeric = (s: string) => /^\d+$/.test(s);

/** Shaped for the add dialog — drops into POST /api/items unchanged. */
const toResults = (d: TmdbSearchPage): SearchResult[] =>
  (d.results ?? [])
    .filter((r) => r.media_type === "movie" || r.media_type === "tv")
    .map((r) => {
      const kind = r.media_type as "movie" | "tv";
      const date = kind === "movie" ? r.release_date : r.first_air_date;
      return {
        tmdbKey: `${kind}:${r.id}`,
        type: TYPE[kind],
        title: (kind === "movie" ? r.title : r.name) ?? "Untitled",
        year: date ? Number(date.slice(0, 4)) || null : null,
        posterPath: r.poster_path ?? null,
        voteAverage: r.vote_average ?? null,
      };
    });

app.get("/search", (c) => {
  const q = (c.req.query("q") ?? "").trim();
  if (!q) return c.json({ error: "q required" }, 400);
  if (q.length > 200) return c.json({ error: "q too long" }, 400);

  const page = c.req.query("page") ?? "1";
  if (!numeric(page)) return c.json({ error: "bad page" }, 400);

  // multi covers films and shows. People come back too, filtered in toResults.
  const path = `/search/multi?query=${encodeURIComponent(q)}&include_adult=false&page=${page}`;
  return proxy<TmdbSearchPage>(c, path, ttl.search, toResults);
});

app.get("/movie/:id", (c) => {
  const id = c.req.param("id");
  if (!numeric(id)) return c.json({ error: "bad id" }, 400);
  return proxy(c, `/movie/${id}${APPEND}`, ttl.film);
});

app.get("/tv/:id", (c) => {
  const id = c.req.param("id");
  if (!numeric(id)) return c.json({ error: "bad id" }, 400);
  return proxy(c, `/tv/${id}${APPEND}`, ttl.show);
});

app.get("/tv/:id/season/:n", (c) => {
  const { id, n } = c.req.param();
  if (!numeric(id) || !numeric(n)) return c.json({ error: "bad id" }, 400);
  return proxy(c, `/tv/${id}/season/${n}?`, ttl.season);
});

export default app;
