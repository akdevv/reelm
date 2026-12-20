import type { ItemDetail, ItemType } from "@reelm/shared";

/**
 * TMDB's movie/tv payload as the worker passes it through (with credits, videos and
 * external_ids). Only fields we draw are typed. One interface for both kinds, all
 * optional; the kind comes from `detail.type`.
 */
export interface TmdbTitle {
  id: number;

  /** Films. */
  title?: string;
  tagline?: string | null;
  overview?: string | null;
  backdrop_path?: string | null;
  poster_path?: string | null;
  release_date?: string;
  runtime?: number | null;
  budget?: number;
  revenue?: number;
  imdb_id?: string | null;

  /** Shows. */
  name?: string;
  first_air_date?: string;
  last_air_date?: string;
  episode_run_time?: number[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  in_production?: boolean;
  type?: string;
  networks?: { id: number; name: string }[];
  created_by?: { id: number; name: string }[];

  /** Both. */
  status?: string;
  homepage?: string | null;
  original_language?: string;
  original_title?: string;
  spoken_languages?: { english_name?: string; name?: string }[];
  production_companies?: { id: number; name: string; logo_path?: string | null }[];
  production_countries?: { name: string }[];
  vote_average?: number;
  vote_count?: number;
  genres?: { id: number; name: string }[];
  credits?: {
    cast?: TmdbCast[];
    crew?: TmdbCrew[];
  };
  videos?: { results?: TmdbVideo[] };
  external_ids?: { imdb_id?: string | null };
  /** JustWatch data per country. See `where-to-watch.tsx`. */
  "watch/providers"?: { results?: Record<string, CountryProviders> };
}

export interface WatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path?: string | null;
  display_priority?: number;
}

/** One country's providers. `link` is required by TMDB's terms wherever this is shown. */
export interface CountryProviders {
  link?: string;
  flatrate?: WatchProvider[];
  free?: WatchProvider[];
  ads?: WatchProvider[];
  rent?: WatchProvider[];
  buy?: WatchProvider[];
}

/** GET /api/tmdb/tv/:id/season/:n: episode names and air dates. */
export interface TmdbSeason {
  season_number?: number;
  name?: string;
  overview?: string | null;
  air_date?: string | null;
  poster_path?: string | null;
  episodes?: TmdbEpisode[];
}

export interface TmdbEpisode {
  id: number;
  episode_number: number;
  name?: string;
  overview?: string | null;
  air_date?: string | null;
  runtime?: number | null;
  vote_average?: number;
  /** The 16:9 still. Often missing on older shows. */
  still_path?: string | null;
  /** "standard" unless it's a premiere or finale. */
  episode_type?: string;
}

/** "17 Apr 2011", or nothing. */
export const shortDate = (value: string | null | undefined) => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

export interface TmdbCast {
  id: number;
  name: string;
  character?: string;
  profile_path?: string | null;
  order?: number;
}

interface TmdbCrew {
  id: number;
  name: string;
  job?: string;
  department?: string;
}

interface TmdbVideo {
  key: string;
  site?: string;
  type?: string;
  name?: string;
  official?: boolean;
}

/** "movie:550" -> "550"; nothing for a show or a manual entry. */
export const filmTmdbId = (tmdbKey: string | null | undefined) =>
  tmdbKey?.startsWith("movie:") ? tmdbKey.slice("movie:".length) : null;

/** "tv:1399" -> "1399". */
export const showTmdbId = (tmdbKey: string | null | undefined) =>
  tmdbKey?.startsWith("tv:") ? tmdbKey.slice("tv:".length) : null;

export const tmdbImage = (path: string | null | undefined, size: string) =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : null;

/**
 * Full-width backdrops need more than 1280px on retina; phones get smaller ones. The
 * browser picks.
 */
export const backdropSrcSet = (path: string | null | undefined) =>
  path
    ? [
        `${tmdbImage(path, "w780")} 780w`,
        `${tmdbImage(path, "w1280")} 1280w`,
        `${tmdbImage(path, "original")} 1920w`,
      ].join(", ")
    : undefined;

/** An official YouTube trailer, else the first YouTube clip. */
export function trailerUrl(film: TmdbTitle | null) {
  const videos = (film?.videos?.results ?? []).filter((video) => video.site === "YouTube");
  const trailer =
    videos.find((video) => video.type === "Trailer" && video.official) ??
    videos.find((video) => video.type === "Trailer") ??
    videos[0];
  return trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null;
}

const MONEY = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

/** TMDB writes an unknown budget as 0. */
export const money = (amount: number | undefined) => (amount ? MONEY.format(amount) : null);

/** Jobs worth naming, in poster credit order. */
const CREW_ORDER = [
  "Director",
  "Screenplay",
  "Writer",
  "Story",
  "Director of Photography",
  "Original Music Composer",
  "Editor",
  "Executive Producer",
  "Producer",
];

/**
 * One line per job, with everyone who held it. Shows put the creator first instead of a
 * director.
 */
export function keyCrew(title: TmdbTitle | null) {
  const byJob = new Map<string, string[]>();

  const creators = (title?.created_by ?? []).map((person) => person.name);
  if (creators.length > 0) byJob.set("Creator", creators);

  for (const person of title?.credits?.crew ?? []) {
    if (!person.job || !CREW_ORDER.includes(person.job)) continue;
    const names = byJob.get(person.job) ?? [];
    if (!names.includes(person.name)) names.push(person.name);
    byJob.set(person.job, names);
  }
  return ["Creator", ...CREW_ORDER]
    .filter((job) => byJob.has(job))
    .map((job) => ({ job, names: byJob.get(job)! }));
}

/**
 * A TMDB payload shaped as an `ItemDetail`, for a title you haven't archived. `id` 0 and
 * an empty `addedAt` matter: nothing links to item 0, and Details hides "Added".
 */
export function previewDetail(type: ItemType, tmdbId: string, tmdb: TmdbTitle): ItemDetail {
  const date = type === "show" ? tmdb.first_air_date : tmdb.release_date;

  return {
    id: 0,
    userId: "",
    tmdbKey: `${type === "show" ? "tv" : "movie"}:${tmdbId}`,
    type,
    title: (type === "show" ? tmdb.name : tmdb.title) ?? "Untitled",
    year: date ? Number(date.slice(0, 4)) || null : null,
    status: "watchlist",
    liked: null,
    score: null,
    note: null,
    addedAt: "",
    updatedAt: "",
    meta: {
      tmdbKey: `${type === "show" ? "tv" : "movie"}:${tmdbId}`,
      title: (type === "show" ? tmdb.name : tmdb.title) ?? "Untitled",
      originalTitle: tmdb.original_title ?? null,
      overview: tmdb.overview ?? null,
      releaseDate: date ?? null,
      posterPath: tmdb.poster_path ?? null,
      runtime: tmdb.runtime ?? tmdb.episode_run_time?.[0] ?? null,
      seasons: tmdb.number_of_seasons ?? null,
      episodes: tmdb.number_of_episodes ?? null,
      language: tmdb.original_language ?? null,
      voteAverage: tmdb.vote_average ?? null,
      director: null,
      imdbId: tmdb.imdb_id ?? tmdb.external_ids?.imdb_id ?? null,
      tmdbStatus: tmdb.status ?? null,
      // Previews never ask what's next.
      lastAiredSeason: null,
      lastAiredEpisode: null,
      nextAirDate: null,
      nextAirSeason: null,
      nextAirEpisode: null,
      refreshedAt: "",
    },
    genres: (tmdb.genres ?? []).map((genre) => genre.name),
    // Keywords aren't appended to this call.
    keywords: [],
    tags: [],
    seasons: [],
    watches: [],
    minutes: 0,
  };
}
