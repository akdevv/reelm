/**
 * Mood words to TMDB genres. Films and shows use different genre ids, so each word lists both.
 * An empty list means films only.
 */
export interface Mood {
  label: string;
  movie: number[];
  tv: number[];
  /** Original language, for words that mean a country's industry more than a genre. */
  language?: string;
}

const M = {
  action: 28,
  adventure: 12,
  animation: 16,
  comedy: 35,
  crime: 80,
  documentary: 99,
  drama: 18,
  family: 10751,
  fantasy: 14,
  history: 36,
  horror: 27,
  music: 10402,
  mystery: 9648,
  romance: 10749,
  scifi: 878,
  thriller: 53,
  war: 10752,
  western: 37,
};

const T = {
  actionAdventure: 10759,
  animation: 16,
  comedy: 35,
  crime: 80,
  documentary: 99,
  drama: 18,
  family: 10751,
  mystery: 9648,
  scifiFantasy: 10765,
  warPolitics: 10768,
  western: 37,
};

const MOODS: Record<string, Mood> = {
  action: { label: "Action", movie: [M.action], tv: [T.actionAdventure] },
  adventure: { label: "Adventure", movie: [M.adventure], tv: [T.actionAdventure] },
  animation: { label: "Animation", movie: [M.animation], tv: [T.animation] },
  anime: { label: "Anime", movie: [M.animation], tv: [T.animation], language: "ja" },
  comedy: { label: "Comedy", movie: [M.comedy], tv: [T.comedy] },
  crime: { label: "Crime", movie: [M.crime], tv: [T.crime] },
  documentary: { label: "Documentary", movie: [M.documentary], tv: [T.documentary] },
  drama: { label: "Drama", movie: [M.drama], tv: [T.drama] },
  family: { label: "Family", movie: [M.family], tv: [T.family] },
  fantasy: { label: "Fantasy", movie: [M.fantasy], tv: [T.scifiFantasy] },
  history: { label: "History", movie: [M.history], tv: [T.warPolitics] },
  horror: { label: "Horror", movie: [M.horror], tv: [] },
  musical: { label: "Music", movie: [M.music], tv: [] },
  mystery: { label: "Mystery", movie: [M.mystery], tv: [T.mystery] },
  romance: { label: "Romance", movie: [M.romance], tv: [] },
  scifi: { label: "Sci-fi", movie: [M.scifi], tv: [T.scifiFantasy] },
  thriller: { label: "Thriller", movie: [M.thriller], tv: [T.mystery, T.crime] },
  war: { label: "War", movie: [M.war], tv: [T.warPolitics] },
  western: { label: "Western", movie: [M.western], tv: [T.western] },
  kdrama: { label: "K-drama", movie: [M.drama], tv: [T.drama], language: "ko" },
  bollywood: { label: "Bollywood", movie: [], tv: [], language: "hi" },
  feelgood: { label: "Feel-good", movie: [M.comedy, M.family], tv: [T.comedy, T.family] },
};

const ALIASES: Record<string, string> = {
  actions: "action",
  animated: "animation",
  cartoon: "animation",
  cartoons: "animation",
  funny: "comedy",
  comedies: "comedy",
  docs: "documentary",
  documentaries: "documentary",
  docu: "documentary",
  kids: "family",
  historical: "history",
  scary: "horror",
  music: "musical",
  romantic: "romance",
  love: "romance",
  space: "scifi",
  suspense: "thriller",
  thrillers: "thriller",
  mysteries: "mystery",
  korean: "kdrama",
  hindi: "bollywood",
  cozy: "feelgood",
  wholesome: "feelgood",
  heist: "crime",
  detective: "mystery",
  sad: "drama",
};

const FILLER = new Set(
  "a an the and or with some something me i im i'm want to watch good great like movie movies film films show shows series tv kind of type sort feel feeling mood in for".split(
    " ",
  ),
);

const words = (q: string) =>
  q
    .toLowerCase()
    .replace(/science[\s-]*fiction|sci[\s-]*fi/g, "scifi")
    .replace(/feel[\s-]*good/g, "feelgood")
    .replace(/k[\s-]*dramas?/g, "kdrama")
    .split(/[^a-z']+/)
    .filter(Boolean);

/**
 * A query counts as moods only if every meaningful word is a mood word.
 * "crime thriller" is moods; "the dark knight" is a title.
 */
export function readMoods(q: string): Mood[] | null {
  const meaningful = words(q).filter((w) => !FILLER.has(w));
  if (!meaningful.length) return null;
  const moods = meaningful.map((w) => MOODS[ALIASES[w] ?? w]);
  if (moods.some((m) => !m)) return null;
  return [...new Set(moods as Mood[])];
}

/** "Something like Walter Mitty" → "Walter Mitty". */
export const stripLike = (q: string) =>
  q
    .trim()
    .replace(/^(i want |give me |show me )?(something |anything |stuff )?(similar to|like)\s+/i, "")
    .trim();

/** Genre names (as meta_genre stores them) to TMDB ids. */
export const GENRE_IDS: Record<string, number[]> = {
  Action: [28, 10759],
  Adventure: [12, 10759],
  "Action & Adventure": [28, 12, 10759],
  Animation: [16],
  Comedy: [35],
  Crime: [80],
  Documentary: [99],
  Drama: [18],
  Family: [10751],
  Kids: [10762, 10751],
  Fantasy: [14, 10765],
  "Science Fiction": [878, 10765],
  "Sci-Fi & Fantasy": [878, 14, 10765],
  History: [36, 10768],
  "War & Politics": [10752, 10768],
  War: [10752, 10768],
  Horror: [27],
  Music: [10402],
  Mystery: [9648],
  Romance: [10749],
  Thriller: [53],
  Western: [37],
};
