import type { Context } from "hono";

import type { App } from "@/lib/session";
import type { SearchResult } from "@reelm/shared";
import { env } from "cloudflare:workers";

// Only the end-to-end tests set TMDB_URL, to point at a fake TMDB.
const baseUrl = () =>
  (env as Partial<CloudflareBindings>).TMDB_URL ?? "https://api.themoviedb.org/3";
const DAY = 86_400;
const MONTH = 30 * DAY;

type AppContext = Context<App>;

interface TmdbAiring {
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
  vote_count?: number;
  genre_ids?: number[];
  original_language?: string;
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
 * A TMDB row in the shape POST /api/items takes.
 * `kind` is passed in because `media_type` is missing on some endpoints.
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

/** Films and shows only; multi-search also returns people. */
export const toResults = (d: TmdbSearchPage): SearchResult[] =>
  (d.results ?? [])
    .filter((r) => r.media_type === "movie" || r.media_type === "tv")
    .map((r) => toResult(r.media_type as Kind, r));

export function parseKey(key: string): [Kind, string] | null {
  const [kind, id] = key.split(":");
  if ((kind !== "movie" && kind !== "tv") || !/^\d+$/.test(id ?? "")) return null;
  return [kind, id];
}

const RETRY_STATUS = new Set([429, 500, 502, 503, 504]);
const RETRY_WAIT_MS = 500;

/**
 * One GET against TMDB. Null when there's nothing or it can't be reached.
 * Retries once on a dropped connection, 429 or 5xx, honoring Retry-After.
 * `onLimited` hears about a 429 that isn't retried, with the wait TMDB asked for (0 if none).
 */
export async function fetchTmdb<T = TmdbPayload>(
  apiKey: string,
  path: string,
  retry = true,
  onLimited?: (waitMs: number) => void,
): Promise<T | null> {
  const name = path.split("?")[0];
  const again = async (waitMs: number): Promise<T | null> => {
    await new Promise((resolve) => setTimeout(resolve, waitMs));
    return fetchTmdb<T>(apiKey, path, false, onLimited);
  };

  let res: Response;
  try {
    // Without a timeout, a hung connection never settles.
    res = await fetch(`${baseUrl()}${path}&api_key=${apiKey}`, {
      signal: AbortSignal.timeout(8_000),
    });
  } catch (cause) {
    console.error(`tmdb unreachable for ${name}`, cause);
    return retry ? again(RETRY_WAIT_MS) : null;
  }
  if (!res.ok) {
    console.error(`tmdb ${res.status} for ${name}`);
    const after = Number(res.headers.get("retry-after"));
    if (res.status === 429 && !retry) onLimited?.(after > 0 ? after * 1000 : 0);
    if (retry && RETRY_STATUS.has(res.status)) {
      return again(after > 0 ? Math.min(after * 1000, 3_000) : RETRY_WAIT_MS);
    }
    return null;
  }
  return (await res.json()) as T;
}

/** Bump when the cached shape changes, so old entries are never read again. */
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

type CacheHost = {
  req: { url: string };
  executionCtx: { waitUntil: (promise: Promise<unknown>) => void };
};

/**
 * The same edge cache `proxy` uses, for TMDB calls that aren't routes of their own.
 * Keyed on the Worker's origin (the Cache API refuses other hosts). Only public TMDB data is cached.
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
  // Don't cache a TMDB outage.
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
