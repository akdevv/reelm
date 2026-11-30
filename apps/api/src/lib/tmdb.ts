import type { Context } from "hono";

import type { App } from "@/lib/session";
import type { SearchResult } from "@reelm/shared";

const BASE_URL = "https://api.themoviedb.org/3";
const DAY = 86_400;
const MONTH = 30 * DAY;

type AppContext = Context<App>;

/** An episode as TMDB's show payload names it: just enough to place it. */
export interface TmdbAiring {
  air_date?: string | null;
  season_number?: number;
  episode_number?: number;
}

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
  last_episode_to_air?: TmdbAiring | null;
  next_episode_to_air?: TmdbAiring | null;
  imdb_id?: string | null;
  external_ids?: { imdb_id?: string | null };
  credits?: { crew?: { job?: string; name?: string }[] };
  created_by?: { name?: string }[];
  genres?: { name: string }[];
  keywords?: { keywords?: { name: string }[]; results?: { name: string }[] };
  seasons?: { season_number: number; episode_count?: number }[];
}

export interface TmdbSearchResult {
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

/**
 * One TMDB row as the add dialog and the recc shelves both want it — the shape POST
 * /api/items takes unchanged.
 *
 * `kind` is passed in rather than read off the row: `media_type` is only there on the
 * multi-search and trending endpoints, and absent on `/movie/:id/recommendations`, where
 * the answer is simply the kind you asked about.
 */
export const toResult = (kind: Kind, r: TmdbSearchResult): SearchResult => {
  const date = kind === "movie" ? r.release_date : r.first_air_date;
  return {
    tmdbKey: `${kind}:${r.id}`,
    type: TYPE[kind],
    title: (kind === "movie" ? r.title : r.name) ?? "Untitled",
    year: date ? Number(date.slice(0, 4)) || null : null,
    posterPath: r.poster_path ?? null,
    voteAverage: r.vote_average ?? null,
  };
};

/** Films and shows only. People come back from a multi-search too. */
export const toResults = (d: TmdbSearchPage): SearchResult[] =>
  (d.results ?? [])
    .filter((r) => r.media_type === "movie" || r.media_type === "tv")
    .map((r) => toResult(r.media_type as Kind, r));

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

/** All `cached` needs of a context: where to build the key, and where to park the write. */
export type CacheHost = {
  req: { url: string };
  executionCtx: { waitUntil: (promise: Promise<unknown>) => void };
};

/**
 * The same edge cache `proxy` uses, for a TMDB call that is not a route of its own.
 *
 * `/api/reccs` fans out to a handful of TMDB endpoints and returns one merged body, so
 * there is no request URL to key the parts on. The key is built on the Worker's own
 * origin because the Cache API refuses a key from another host, and `/__tmdb/` is not a
 * route, so it can never collide with a real one.
 *
 * What is stored is public TMDB data, never anything of yours — two accounts that both
 * loved the same film share the fetch.
 */
export async function cached<T>(
  c: CacheHost,
  key: string,
  seconds: number,
  compute: () => Promise<T | null>,
): Promise<T | null> {
  const store = caches.default;
  const request = new Request(new URL(`/__tmdb/${key}?v=${SHAPE}`, c.req.url));

  const hit = await store.match(request);
  if (hit) return (await hit.json()) as T;

  const value = await compute();
  // A TMDB outage must not be cached for a month.
  if (value === null) return null;

  c.executionCtx.waitUntil(
    store.put(
      request,
      Response.json(value, { headers: { "cache-control": `public, max-age=${seconds}` } }),
    ),
  );
  return value;
}

export const ttl = {
  film: () => MONTH,
  show: (data: TmdbPayload) => (data.status === "Returning Series" ? DAY : MONTH),
  season: () => DAY,
  search: () => DAY,
};
