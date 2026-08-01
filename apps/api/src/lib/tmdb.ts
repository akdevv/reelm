import type { Context } from "hono";

const BASE_URL = "https://api.themoviedb.org/3";
const DAY = 86400;

type ctx = Context<{ Bindings: CloudflareBindings }>;

export interface TmdbPayload {
  id: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string | null;
  runtime?: number | null;
  episode_run_time?: number[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  original_language?: string;
  vote_average?: number;
  status?: string;
  imdb_id?: string | null;
  external_ids?: { imdb_id?: string | null };
  credits?: { crew?: { job?: string; name?: string }[] };
  created_by?: { name?: string }[];
  genres?: { name: string }[];
  keywords?: { keywords?: { name: string }[]; results?: { name: string }[] };
  seasons?: { season_number: number; episode_count?: number }[];
}

interface TmdbSearchResult {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string | null;
  vote_average?: number;
}

export interface TmdbSearchPage {
  results?: TmdbSearchResult[];
}

/** GET /tv/:id/season/:n — the only place per-episode runtimes exist. */
export interface TmdbSeason {
  episodes?: { runtime?: number | null }[];
}

export type Kind = "movie" | "tv";

/** Ours is film | show, TMDB's is movie | tv. */
export const TYPE = { movie: "film", tv: "show" } as const;

/** "movie:550" -> ["movie", "550"] */
export function parseKey(key: string): [Kind, string] | null {
  const [kind, id] = key.split(":");
  if ((kind !== "movie" && kind !== "tv") || !/^\d+$/.test(id ?? "")) return null;
  return [kind, id];
}

/** `path` brings its own query string. */
export async function fetchTmdb<T = TmdbPayload>(apiKey: string, path: string) {
  const res = await fetch(`${BASE_URL}${path}&api_key=${apiKey}`);
  if (!res.ok) {
    console.error(`tmdb ${res.status} for ${path.split("?")[0]}`);
    return null;
  }
  return (await res.json()) as T;
}

/** Edge-cached passthrough, never stored. `shape` trims before caching. */
export async function proxy<T = TmdbPayload>(
  c: ctx,
  path: string,
  ttl: (data: T) => number,
  shape: (data: T) => unknown = (data) => data,
) {
  const cache = caches.default;
  const key = new Request(c.req.url);

  const hit = await cache.match(key);
  if (hit) return hit;

  const data = await fetchTmdb<T>(c.env.TMDB_API_KEY, path);
  if (!data) return c.json({ error: "tmdb unavailable" }, 502);

  const res = Response.json(shape(data), {
    headers: { "cache-control": `public, max-age=${ttl(data)}` },
  });
  c.executionCtx.waitUntil(cache.put(key, res.clone()));
  return res;
}

export const ttl = {
  film: () => 30 * DAY,
  show: (d: TmdbPayload) => (d.status === "Returning Series" ? DAY : 30 * DAY),
  season: () => DAY,
  search: () => DAY,
};
