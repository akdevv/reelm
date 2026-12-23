import { eq } from "drizzle-orm";

import type { DB } from "@/db";
import { chunked } from "@/lib/chunk";
import { fetchTmdb, parseKey, type Kind, type TmdbPayload, type TmdbSeason } from "@/lib/tmdb";
import { meta, metaGenres, metaKeywords, metaSeasons } from "@/schema";

/**
 * TMDB answers up to 20 extra lookups inside one request. Three are always used; a show spends
 * the other 17 on its seasons (0 is specials), so most shows cost one request.
 */
const EXTRAS = ["keywords", "credits", "external_ids"];
const MAX_APPEND = 20;
const FIRST_SEASONS = MAX_APPEND - EXTRAS.length;

const append = (parts: string[]) => `?append_to_response=${parts.join(",")}`;
const seasonPaths = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => `season/${from + i}`);

/** Requests one title costs, given its season count. */
export const requestsFor = (seasons: number | null) =>
  1 + Math.ceil(Math.max(0, (seasons ?? 0) + 1 - FIRST_SEASONS) / MAX_APPEND);

function normalize(kind: Kind, d: TmdbPayload) {
  const isMovie = kind === "movie";
  return {
    tmdbKey: `${kind}:${d.id}`,
    title: (isMovie ? d.title : d.name) ?? "Untitled",
    originalTitle: (isMovie ? d.original_title : d.original_name) ?? null,
    overview: d.overview || null,
    releaseDate: (isMovie ? d.release_date : d.first_air_date) || null,
    posterPath: d.poster_path ?? null,
    // episode_run_time is often empty; null beats a made-up number.
    runtime: isMovie ? (d.runtime ?? null) : (d.episode_run_time?.[0] ?? null),
    seasons: isMovie ? null : (d.number_of_seasons ?? null),
    episodes: isMovie ? null : (d.number_of_episodes ?? null),
    language: d.original_language ?? null,
    voteAverage: d.vote_average ?? null,
    director: isMovie
      ? (d.credits?.crew?.find((p) => p.job === "Director")?.name ?? null)
      : d.created_by?.map((p) => p.name).join(", ") || null,
    imdbId: (isMovie ? d.imdb_id : d.external_ids?.imdb_id) ?? null,
    tmdbStatus: d.status ?? null,
    lastAiredSeason: isMovie ? null : (d.last_episode_to_air?.season_number ?? null),
    lastAiredEpisode: isMovie ? null : (d.last_episode_to_air?.episode_number ?? null),
    nextAirDate: isMovie ? null : (d.next_episode_to_air?.air_date ?? null),
    nextAirSeason: isMovie ? null : (d.next_episode_to_air?.season_number ?? null),
    nextAirEpisode: isMovie ? null : (d.next_episode_to_air?.episode_number ?? null),
    refreshedAt: new Date().toISOString(),
  };
}

const genresOf = (d: TmdbPayload) => (d.genres ?? []).map((g) => g.name);

const keywordsOf = (kind: Kind, d: TmdbPayload) =>
  ((kind === "movie" ? d.keywords?.keywords : d.keywords?.results) ?? []).map((k) => k.name);

/** Episodes without a runtime use the season median, then the show's per-episode figure. */
function seasonTotal(runs: (number | null | undefined)[], episodes: number, perEp: number | null) {
  const known = runs.filter((t): t is number => !!t).sort((a, b) => a - b);
  const median = known.length ? known[Math.floor(known.length / 2)] : perEp;
  if (!median) return null;
  return runs.length ? runs.reduce<number>((sum, t) => sum + (t || median), 0) : median * episodes;
}

type Fetch = <T>(path: string) => Promise<T | null>;
type Appended = Record<string, TmdbSeason | undefined>;

/** Seasons past the first request's reach come 20 at a time. */
async function seasonsOf(get: Fetch, id: string, d: TmdbPayload) {
  const perEp = d.episode_run_time?.[0] ?? null;
  const all = d.seasons ?? [];
  const details: Appended = { ...(d as unknown as Appended) };

  const later = all.filter((s) => s.season_number >= FIRST_SEASONS);
  for (let i = 0; i < later.length; i += MAX_APPEND) {
    const paths = later.slice(i, i + MAX_APPEND).map((s) => `season/${s.season_number}`);
    Object.assign(details, await get<Appended>(`/tv/${id}${append(paths)}`));
  }

  return all.map((s) => {
    const episodes = s.episode_count ?? 0;
    const runs = (details[`season/${s.season_number}`]?.episodes ?? []).map((e) => e.runtime);
    return { season: s.season_number, episodes, minutes: seasonTotal(runs, episodes, perEp) };
  });
}

/**
 * Fetches a title and returns the writes that store it, so an import can save several at once.
 * Null when TMDB has nothing or can't be reached.
 */
export async function fetchMeta(
  database: DB,
  apiKey: string,
  tmdbKey: string,
  { retry = true, onLimited }: { retry?: boolean; onLimited?: (waitMs: number) => void } = {},
) {
  const parsed = parseKey(tmdbKey);
  if (!parsed) return null;
  const [kind, id] = parsed;
  const get: Fetch = (path) => fetchTmdb(apiKey, path, retry, onLimited);

  const extras = kind === "tv" ? [...EXTRAS, ...seasonPaths(0, FIRST_SEASONS)] : EXTRAS;
  const d = await get<TmdbPayload>(`/${kind}/${id}${append(extras)}`);
  if (!d) return null;

  const row = normalize(kind, d);
  const genres = genresOf(d).map((genre) => ({ tmdbKey, genre }));
  const keywords = keywordsOf(kind, d).map((keyword) => ({ tmdbKey, keyword }));
  const seasons =
    kind === "tv" ? (await seasonsOf(get, id, d)).map((s) => ({ tmdbKey, ...s })) : [];

  const writes = [
    database.insert(meta).values(row).onConflictDoUpdate({ target: meta.tmdbKey, set: row }),
    database.delete(metaGenres).where(eq(metaGenres.tmdbKey, tmdbKey)),
    database.delete(metaKeywords).where(eq(metaKeywords.tmdbKey, tmdbKey)),
    database.delete(metaSeasons).where(eq(metaSeasons.tmdbKey, tmdbKey)),
    ...chunked(genres, 2).map((b) => database.insert(metaGenres).values(b)),
    ...chunked(keywords, 2).map((b) => database.insert(metaKeywords).values(b)),
    ...chunked(seasons, 4).map((b) => database.insert(metaSeasons).values(b)),
  ] as const;

  return { row, writes };
}

export async function ingestMeta(database: DB, apiKey: string, tmdbKey: string) {
  const found = await fetchMeta(database, apiKey, tmdbKey);
  if (!found) return null;
  // One batch, so a failure can't leave meta half-written.
  await database.batch(found.writes);
  return found.row;
}
