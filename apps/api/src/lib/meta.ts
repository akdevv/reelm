import { eq } from "drizzle-orm";

import type { DB } from "@/db";
import { fetchTmdb, parseKey, type Kind, type TmdbPayload } from "@/lib/tmdb";
import { meta, metaGenres, metaKeywords, metaSeasons } from "@/schema";

const APPEND = "?append_to_response=keywords,credits,external_ids";

function normalize(kind: Kind, d: TmdbPayload) {
  const isMovie = kind === "movie";
  return {
    tmdbKey: `${kind}:${d.id}`,
    title: (isMovie ? d.title : d.name) ?? "Untitled",
    originalTitle: (isMovie ? d.original_title : d.original_name) ?? null,
    releaseDate: (isMovie ? d.release_date : d.first_air_date) || null,
    posterPath: d.poster_path ?? null,
    // TMDB often leaves episode_run_time empty. Null beats a made-up number.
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
    refreshedAt: new Date().toISOString(),
  };
}

const genresOf = (d: TmdbPayload) => (d.genres ?? []).map((g) => g.name);

const keywordsOf = (kind: Kind, d: TmdbPayload) =>
  ((kind === "movie" ? d.keywords?.keywords : d.keywords?.results) ?? []).map((k) => k.name);

const seasonsOf = (d: TmdbPayload) =>
  (d.seasons ?? []).map((s) => ({
    season: s.season_number,
    episodes: s.episode_count ?? 0,
    // ponytail: real minutes cost one TMDB call per season. Backfill when a
    // season detail page is opened.
    minutes: null,
  }));

/** Fetch a title and replace its four meta rows. Called by add, refresh and import. */
export async function ingestMeta(database: DB, apiKey: string, tmdbKey: string) {
  const parsed = parseKey(tmdbKey);
  if (!parsed) return null;
  const [kind, id] = parsed;

  const d = await fetchTmdb(apiKey, `/${kind}/${id}${APPEND}`);
  if (!d) return null;

  const row = normalize(kind, d);
  const genres = genresOf(d).map((genre) => ({ tmdbKey, genre }));
  const keywords = keywordsOf(kind, d).map((keyword) => ({ tmdbKey, keyword }));
  const seasons = seasonsOf(d).map((s) => ({ tmdbKey, ...s }));

  // Delete-then-insert beats diffing at this size. One batch, so a failure
  // can't leave meta half-written.
  await database.batch([
    database.insert(meta).values(row).onConflictDoUpdate({ target: meta.tmdbKey, set: row }),
    database.delete(metaGenres).where(eq(metaGenres.tmdbKey, tmdbKey)),
    database.delete(metaKeywords).where(eq(metaKeywords.tmdbKey, tmdbKey)),
    database.delete(metaSeasons).where(eq(metaSeasons.tmdbKey, tmdbKey)),
    ...(genres.length ? [database.insert(metaGenres).values(genres)] : []),
    ...(keywords.length ? [database.insert(metaKeywords).values(keywords)] : []),
    ...(seasons.length ? [database.insert(metaSeasons).values(seasons)] : []),
  ]);

  return row;
}
