import { eq } from "drizzle-orm";

import type { DB } from "@/db";
import { chunked } from "@/lib/chunk";
import { fetchTmdb, parseKey, type Kind, type TmdbPayload, type TmdbSeason } from "@/lib/tmdb";
import { meta, metaGenres, metaKeywords, metaSeasons } from "@/schema";

const APPEND = "?append_to_response=keywords,credits,external_ids";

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

/** How many seasons to fetch at once. Fetching all at once got us rate-limited. */
const SEASON_LANES = 4;

/** One call per season: a 20-season show is 21 subrequests, under the 50 limit. */
async function seasonsOf(apiKey: string, kind: Kind, id: string, d: TmdbPayload) {
  if (kind === "movie") return [];
  const perEp = d.episode_run_time?.[0] ?? null;

  const one = async (s: NonNullable<TmdbPayload["seasons"]>[number]) => {
    const episodes = s.episode_count ?? 0;
    const detail = await fetchTmdb<TmdbSeason>(apiKey, `/tv/${id}/season/${s.season_number}?`);
    const runs = (detail?.episodes ?? []).map((e) => e.runtime);
    return { season: s.season_number, episodes, minutes: seasonTotal(runs, episodes, perEp) };
  };

  const all = d.seasons ?? [];
  const out: Awaited<ReturnType<typeof one>>[] = [];
  for (let i = 0; i < all.length; i += SEASON_LANES)
    out.push(...(await Promise.all(all.slice(i, i + SEASON_LANES).map(one))));
  return out;
}

export async function ingestMeta(database: DB, apiKey: string, tmdbKey: string) {
  const parsed = parseKey(tmdbKey);
  if (!parsed) return null;
  const [kind, id] = parsed;

  const d = await fetchTmdb(apiKey, `/${kind}/${id}${APPEND}`);
  if (!d) return null;

  const row = normalize(kind, d);
  const genres = genresOf(d).map((genre) => ({ tmdbKey, genre }));
  const keywords = keywordsOf(kind, d).map((keyword) => ({ tmdbKey, keyword }));
  const seasons = (await seasonsOf(apiKey, kind, id, d)).map((s) => ({ tmdbKey, ...s }));

  // One batch, so a failure can't leave meta half-written.
  await database.batch([
    database.insert(meta).values(row).onConflictDoUpdate({ target: meta.tmdbKey, set: row }),
    database.delete(metaGenres).where(eq(metaGenres.tmdbKey, tmdbKey)),
    database.delete(metaKeywords).where(eq(metaKeywords.tmdbKey, tmdbKey)),
    database.delete(metaSeasons).where(eq(metaSeasons.tmdbKey, tmdbKey)),
    ...chunked(genres, 2).map((b) => database.insert(metaGenres).values(b)),
    ...chunked(keywords, 2).map((b) => database.insert(metaKeywords).values(b)),
    ...chunked(seasons, 4).map((b) => database.insert(metaSeasons).values(b)),
  ]);

  return row;
}
