export { parseCsv } from "./csv";

export const ITEM_TYPES = ["film", "show"] as const;
export const STATUSES = ["watchlist", "watching", "watched", "dropped"] as const;
export const SORTS = ["added", "score", "year", "title"] as const;
export const LIKED_FILTERS = ["true", "false", "none"] as const;
export const FRIEND_STATUSES = ["pending", "accepted", "declined"] as const;
/** How a pair stands from one side of it. Derived from a row, never stored. */
export const FRIEND_STATES = ["none", "friends", "incoming", "outgoing", "declined"] as const;
/** A list is yours alone, or open to everyone who has accepted you. No public yet. */
export const LIST_VISIBILITIES = ["private", "friends"] as const;

export type ItemType = (typeof ITEM_TYPES)[number];
export type Status = (typeof STATUSES)[number];
export type Sort = (typeof SORTS)[number];
export type LikedFilter = (typeof LIKED_FILTERS)[number];
export type FriendStatus = (typeof FRIEND_STATUSES)[number];
export type FriendState = (typeof FRIEND_STATES)[number];
export type ListVisibility = (typeof LIST_VISIBILITIES)[number];

export interface Page<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export interface ApiError {
  error: string;
}

// Table rows. src/contract.ts fails the build if these drift from the schema.

export interface User {
  id: number;
  githubId: string;
  googleId: string | null;
  handle: string;
  name: string | null;
  email: string | null;
  emailVerified: boolean;
  avatarUrl: string | null;
  createdAt: string;
}

/**
 * One row per pair, `userA` always the lower id. `requestedBy` carries the direction,
 * so pending means incoming or outgoing depending on which side is reading it.
 */
export interface Friendship {
  userA: number;
  userB: number;
  status: FriendStatus;
  requestedBy: number;
  createdAt: string;
  respondedAt: string | null;
}

/**
 * GET /api/auth/methods. The ways the signed-in account can get back in, so Settings can
 * offer to add one and refuse to remove the last.
 */
export interface SignInMethods {
  github: boolean;
  google: boolean;
  /** The login address when a password is set. Yours, so it is safe to show you. */
  password: { email: string; verified: boolean } | null;
}

/** What the API hands the browser about a person — never githubId, never email. */
export type PublicUser = Pick<User, "id" | "handle" | "name" | "avatarUrl" | "createdAt">;

/** The three numbers a profile rail shows. Public — they say size, not taste. */
export interface ProfileTotals {
  items: number;
  films: number;
  shows: number;
  episodes: number;
  minutes: number;
}

/** A person as they appear in a search result or a friends list. */
export interface UserCard extends PublicUser {
  state: FriendState;
}

/** GET /api/users/:handle. Public to anyone signed in, friend or not. */
export interface UserProfile extends UserCard {
  totals: ProfileTotals;
}

/** One row of GET /api/friends/feed: what a friend filed, and who they are. */
export interface FeedEntry {
  user: PublicUser;
  item: ItemRow;
}

/** GET /api/friends. Three buckets, newest first. */
export interface FriendLists {
  friends: PublicUser[];
  incoming: PublicUser[];
  outgoing: PublicUser[];
}

/**
 * A list of titles, made by hand. `open` lets accepted friends add to it; renaming and
 * deleting stay with the owner whatever it says.
 */
export interface List {
  id: number;
  userId: number;
  name: string;
  note: string | null;
  visibility: ListVisibility;
  open: boolean;
  createdAt: string;
  updatedAt: string;
}

/** A title in a list. Keyed by `tmdbKey`, because a list outlives any one archive. */
export interface ListEntry {
  listId: number;
  tmdbKey: string;
  addedBy: number;
  addedAt: string;
}

/** One row of GET /api/lists: the list, who owns it, and enough art to draw a cover. */
export interface ListRow extends List {
  owner: PublicUser;
  count: number;
  /** Up to four poster paths, newest addition first. */
  posters: (string | null)[];
}

/** A list entry as a page draws it — the title resolved out of `meta`. */
export interface ListTitle {
  tmdbKey: string;
  type: ItemType;
  title: string;
  year: number | null;
  posterPath: string | null;
  addedBy: PublicUser | null;
  addedAt: string;
  /** Your own archive row for this title, when you have one. Null when you don't. */
  itemId: number | null;
}

/** GET /api/lists/:id. `canAdd` and `canEdit` are this viewer's, not the list's. */
export interface ListDetail extends ListRow {
  titles: ListTitle[];
  canAdd: boolean;
  canEdit: boolean;
}

/** POST /api/lists, PATCH /api/lists/:id. */
export interface ListInput {
  name?: string;
  note?: string | null;
  visibility?: string;
  open?: boolean;
}

export interface Item {
  id: number;
  userId: number;
  tmdbKey: string | null;
  type: ItemType;
  title: string;
  year: number | null;
  status: Status;
  liked: boolean | null;
  score: number | null;
  note: string | null;
  addedAt: string;
  updatedAt: string;
}

export interface Meta {
  tmdbKey: string;
  title: string;
  originalTitle: string | null;
  overview: string | null;
  releaseDate: string | null;
  posterPath: string | null;
  runtime: number | null;
  seasons: number | null;
  episodes: number | null;
  language: string | null;
  voteAverage: number | null;
  director: string | null;
  imdbId: string | null;
  tmdbStatus: string | null;
  lastAiredSeason: number | null;
  lastAiredEpisode: number | null;
  nextAirDate: string | null;
  nextAirSeason: number | null;
  nextAirEpisode: number | null;
  refreshedAt: string;
}

export interface MetaSeason {
  tmdbKey: string;
  season: number;
  episodes: number;
  minutes: number | null;
}

export interface Watch {
  id: number;
  itemId: number;
  season: number | null;
  episode: number | null;
  watchedOn: string | null;
  note: string | null;
  createdAt: string;
}

/** One row of GET /api/items. */
export interface ItemRow extends Item {
  posterPath: string | null;
  runtime: number | null;
  seasons: number | null;
  episodes: number | null;
  tags: string[];
}

/**
 * One row of GET /api/items/watching: where you are in something you started.
 *
 * Specials (season 0) are trackable but never counted here — a show is not "1 of 27"
 * because somebody logged a Christmas episode.
 */
export interface WatchingRow extends ItemRow {
  /** Distinct episodes logged against known seasons. A film in progress is 0. */
  watched: number;
  /** Episodes the show is known to have. 0 when TMDB has no seasons for it. */
  total: number;
  /** The first episode with nothing logged against it, or null for a film. */
  next: { season: number; episode: number } | null;
  /** When you last logged an episode. Null when the row was set to watching by hand. */
  lastAt: string | null;
  /**
   * Where the show stands for you:
   * - `ready`: aired episodes you haven't seen, and you've been at it lately.
   * - `waiting`: you've seen everything that has aired. `nextAir` says when more comes.
   * - `paused`: aired episodes waiting, but nothing logged for a month.
   */
  state: WatchingState;
  /** Aired episodes you haven't logged. What "3 new" counts. */
  available: number;
  /** TMDB's next scheduled episode, when it has one. */
  nextAir: { date: string | null; season: number; episode: number } | null;
}

export const WATCHING_STATES = ["ready", "waiting", "paused"] as const;
export type WatchingState = (typeof WATCHING_STATES)[number];

/** GET /api/items/:id. */
export interface ItemDetail extends Item {
  meta: Meta | null;
  tags: string[];
  genres: string[];
  keywords: string[];
  seasons: MetaSeason[];
  watches: Watch[];
  minutes: number;
}

/** POST /api/items, PATCH /api/items/:id. */
export interface ItemInput {
  tmdbKey?: string;
  type?: string;
  title?: string;
  year?: number | null;
  status?: string;
  score?: number | null;
  liked?: boolean | null;
  note?: string | null;
  tags?: unknown[];
  /**
   * A film's viewing day, `YYYY-MM-DD`, or null to forget it. Optional everywhere: a
   * title with no date still counts, it just has no place on a calendar.
   */
  watchedOn?: string | null;
}

/** POST /api/watch, POST /api/watch/season. */
export interface WatchInput {
  itemId?: number;
  season?: number | null;
  episode?: number | null;
  watchedOn?: string | null;
  note?: string | null;
  watched?: boolean;
}

/**
 * One app connected over MCP. Grants live in the OAuth provider's own store, not in D1,
 * so this is assembled from a grant and the client that holds it.
 */
export interface Connection {
  id: string;
  clientId: string;
  /** The client's registered name, or a stand-in when it registered without one. */
  name: string;
  logoUri: string | null;
  clientUri: string | null;
  connectedAt: string;
}

/** GET /api/export?format=json. Round-trips through POST /api/import. */
export interface ExportFile {
  exportedAt: string;
  items: ExportItem[];
}

/** id, userId and updatedAt are local bookkeeping; an import re-derives them. */
export interface ExportItem extends Omit<Item, "id" | "userId" | "updatedAt"> {
  tags: string[];
  watches: Pick<Watch, "season" | "episode" | "watchedOn">[];
}

/** POST /api/import. */
export interface ImportResult {
  created: number;
  updated: number;
  watches: number;
  skipped: { title: string; reason: string }[];
}

/** GET /api/stats. */
export interface Stats {
  status: Status | "all";
  counts: {
    items: number;
    films: number;
    shows: number;
    episodes: number;
    rated: number;
    liked: number;
    disliked: number;
  };
  minutes: { total: number; films: number; shows: number };
  averageScore: number | null;
  /** Index 0 is a score of 1. */
  scoreSpread: number[];
  genres: { genre: string; minutes: number; count: number; averageScore: number | null }[];
  decades: { decade: number; count: number }[];
  topRated: { id: number; title: string; year: number | null; score: number }[];
  topByMinutes: { id: number; title: string; minutes: number }[];
}

/** One row of GET /api/tmdb/search. Drops into POST /api/items unchanged. */
export interface SearchResult {
  tmdbKey: string;
  type: ItemType;
  title: string;
  year: number | null;
  posterPath: string | null;
  voteAverage: number | null;
}

/**
 * One shelf of GET /api/reccs: titles you don't have, and the title of yours they came
 * from. `seed` is null on the fallback shelf, where nothing of yours was involved and
 * saying otherwise would be a lie.
 */
export interface ReccRow {
  seed: { id: number; title: string } | null;
  titles: SearchResult[];
}
