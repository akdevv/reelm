/**
 * The shape of GET /api/tmdb/movie/:id and /api/tmdb/tv/:id — TMDB's payload, passed
 * through by the worker with credits, videos and external_ids appended. Only the fields
 * the page draws are typed here; the rest is along for the ride.
 *
 * One interface for both, every field optional. The two payloads overlap on almost
 * everything that gets drawn and differ on a handful of keys, and a union would make
 * every component narrow before it could read a backdrop. Which kind a title is comes
 * from the archive's own `detail.type`, not from sniffing this.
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
  /** JustWatch's data, per country. Rides the same call — see `where-to-watch.tsx`. */
  "watch/providers"?: { results?: Record<string, CountryProviders> };
}

export interface WatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path?: string | null;
  display_priority?: number;
}

/**
 * One country's answer. `link` is JustWatch's page for the title — TMDB's terms require
 * it to be shown wherever this data is, so nothing here renders without it.
 */
export interface CountryProviders {
  link?: string;
  flatrate?: WatchProvider[];
  free?: WatchProvider[];
  ads?: WatchProvider[];
  rent?: WatchProvider[];
  buy?: WatchProvider[];
}

/** GET /api/tmdb/tv/:id/season/:n — the only place episode names and air dates live. */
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
  /** The 16:9 frame TMDB keeps for an episode. Often missing on older shows. */
  still_path?: string | null;
  /** "standard" unless it opens or closes a run — TMDB marks those explicitly. */
  episode_type?: string;
}

/** Only the ones worth a word on the card; "standard" is every other episode. */
export const EPISODE_TAGS: Record<string, string> = {
  premiere: "Premiere",
  finale: "Finale",
  mid_season_finale: "Mid-season finale",
  mid_season_premiere: "Mid-season premiere",
};

/** "17 Apr 2011". Nothing for a date TMDB hasn't got. */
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

export interface TmdbCrew {
  id: number;
  name: string;
  job?: string;
  department?: string;
}

export interface TmdbVideo {
  key: string;
  site?: string;
  type?: string;
  name?: string;
  official?: boolean;
}

/** "movie:550" -> "550", and nothing for a show or an untracked title. */
export const filmTmdbId = (tmdbKey: string | null | undefined) =>
  tmdbKey?.startsWith("movie:") ? tmdbKey.slice("movie:".length) : null;

/** "tv:1399" -> "1399". */
export const showTmdbId = (tmdbKey: string | null | undefined) =>
  tmdbKey?.startsWith("tv:") ? tmdbKey.slice("tv:".length) : null;

export const tmdbImage = (path: string | null | undefined, size: string) =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : null;

/**
 * A backdrop that spans the viewport needs more than the 1280px default on a retina
 * display, and a phone should never pay for it. The browser picks.
 */
export const backdropSrcSet = (path: string | null | undefined) =>
  path
    ? [
        `${tmdbImage(path, "w780")} 780w`,
        `${tmdbImage(path, "w1280")} 1280w`,
        `${tmdbImage(path, "original")} 1920w`,
      ].join(", ")
    : undefined;

/** An official YouTube trailer if there is one, the first YouTube clip if there isn't. */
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

/** TMDB writes an unknown budget as 0, which would otherwise read as "made for nothing". */
export const money = (amount: number | undefined) => (amount ? MONEY.format(amount) : null);

/** The jobs worth naming, in the order a poster would credit them. */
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
 * One line per job, with everyone who held it — TMDB happily lists three producers.
 *
 * A show has no director worth naming: episodes each have their own, and the credit
 * that means something is the creator's, which TMDB keeps outside the crew list. So it
 * is put at the head of the same structure and everything downstream stays the same.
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

/** Every country TMDB has an answer for, sorted by name rather than by code. */
export const providerCountries = (tmdb: TmdbTitle | null) =>
  Object.keys(tmdb?.["watch/providers"]?.results ?? {}).sort((a, b) =>
    countryName(a).localeCompare(countryName(b)),
  );

const REGIONS = new Intl.DisplayNames(undefined, { type: "region" });

/** "GB" -> "United Kingdom". Falls back to the code for anything Intl doesn't know. */
export const countryName = (code: string) => {
  try {
    return REGIONS.of(code) ?? code;
  } catch {
    return code;
  }
};

/**
 * Where the viewer probably is: the region on their locale, then the US, then whatever
 * the title has. A guess is enough — the picker is right there, and the choice sticks.
 *
 * ponytail: no country column on the user row. Add one when a second surface needs the
 * same answer, or when the guess is wrong often enough to be worth a round trip.
 */
export function guessCountry(available: string[]) {
  const region = new Intl.Locale(navigator.language).region ?? "";
  return available.includes(region)
    ? region
    : available.includes("US")
      ? "US"
      : (available[0] ?? "");
}
