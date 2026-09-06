import type { Context } from "hono";

const BASE_URL = "https://api.themoviedb.org/3";
const DAY = 86_400;
const MONTH = 30 * DAY;

type AppContext = Context<{ Bindings: CloudflareBindings }>;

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

/** Episode runtimes are only available from TMDB's season endpoint. */
export interface TmdbSeason {
  episodes?: { runtime?: number | null }[];
}

export type Kind = "movie" | "tv";

export const TYPE = { movie: "film", tv: "show" } as const;

export function parseKey(key: string): [Kind, string] | null {
  const [kind, id] = key.split(":");
  if ((kind !== "movie" && kind !== "tv") || !/^\d+$/.test(id ?? "")) return null;
  return [kind, id];
}

export async function fetchTmdb<T = TmdbPayload>(apiKey: string, path: string) {
  let res: Response;
  try {
    // Without this a hung connection (a blocked or hijacked DNS answer for
    // api.themoviedb.org, say) never settles and the page spins forever.
    res = await fetch(`${BASE_URL}${path}&api_key=${apiKey}`, {
      signal: AbortSignal.timeout(8_000),
    });
  } catch (cause) {
    console.error(`tmdb unreachable for ${path.split("?")[0]}`, cause);
    return null;
  }
  if (!res.ok) {
    console.error(`tmdb ${res.status} for ${path.split("?")[0]}`);
    return null;
  }
  return (await res.json()) as T;
}

/**
 * Bumped whenever the shape of what we cache changes — appending watch/providers, say.
 * The old entries stay in the cache until they expire, but nothing reads them again, so
 * a title someone opened last week doesn't sit there missing a field for a month.
 */
const SHAPE = 2;

export async function proxy<T = TmdbPayload>(
  c: AppContext,
  path: string,
  ttl: (data: T) => number,
  shape: (data: T) => unknown = (data) => data,
) {
  const cache = caches.default;
  const key = new Request(`${c.req.url}${c.req.url.includes("?") ? "&" : "?"}v=${SHAPE}`);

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
  film: () => MONTH,
  show: (data: TmdbPayload) => (data.status === "Returning Series" ? DAY : MONTH),
  season: () => DAY,
  search: () => DAY,
};
