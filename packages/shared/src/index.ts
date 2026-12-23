export { parseCsv } from "./csv";

export const ITEM_TYPES = ["film", "show"] as const;
export const STATUSES = ["watchlist", "watching", "watched", "dropped"] as const;
export const SORTS = ["added", "score", "year", "title"] as const;
export const LIKED_FILTERS = ["true", "false", "none"] as const;
export const FRIEND_STATUSES = ["pending", "accepted", "declined"] as const;
/** How a pair stands from one side. Worked out from the row, never stored. */
export const FRIEND_STATES = ["none", "friends", "incoming", "outgoing", "declined"] as const;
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
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  handle: string;
  createdAt: Date;
  updatedAt: Date;
}

/** One row per pair, `userA` the lower id. `requestedBy` gives the direction. */
export interface Friendship {
  userA: string;
  userB: string;
  status: FriendStatus;
  requestedBy: string;
  createdAt: string;
  respondedAt: string | null;
}

/** A user as the API returns them: never the email. */
export interface PublicUser {
  id: string;
  handle: string;
  /** Null when they never gave one. */
  name: string | null;
  avatarUrl: string | null;
  createdAt: string;
}

/** Public: size, not taste. */
export interface ProfileTotals {
  items: number;
  films: number;
  shows: number;
  episodes: number;
  minutes: number;
}

export interface UserCard extends PublicUser {
  state: FriendState;
}

/** GET /api/users/:handle. Visible to anyone signed in. */
export interface UserProfile extends UserCard {
  totals: ProfileTotals;
}

/** One row of GET /api/friends/feed. */
export interface FeedEntry {
  user: PublicUser;
  item: ItemRow;
}

/** GET /api/friends. Newest first. */
export interface FriendLists {
  friends: PublicUser[];
  incoming: PublicUser[];
  outgoing: PublicUser[];
}

/** `open` lets accepted friends add titles. Only the owner can rename or delete. */
export interface List {
  id: number;
  userId: string;
  name: string;
  note: string | null;
  visibility: ListVisibility;
  open: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Keyed by `tmdbKey`, since lists are shared across archives. */
export interface ListEntry {
  listId: number;
  tmdbKey: string;
  addedBy: string;
  addedAt: string;
}

/** One row of GET /api/lists. */
export interface ListRow extends List {
  owner: PublicUser;
  count: number;
  /** Up to four, newest first. */
  posters: (string | null)[];
}

export interface ListTitle {
  tmdbKey: string;
  type: ItemType;
  title: string;
  year: number | null;
  posterPath: string | null;
  addedBy: PublicUser | null;
  addedAt: string;
  /** Your own item for this title, or null. */
  itemId: number | null;
}

/** GET /api/lists/:id. `canAdd` and `canEdit` are for this viewer. */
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
  userId: string;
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

/** One row of GET /api/items/watching. Specials (season 0) aren't counted. */
export interface WatchingRow extends ItemRow {
  /** Episodes watched in known seasons. 0 for a film. */
  watched: number;
  /** 0 when TMDB has no seasons. */
  total: number;
  /** Null for a film. */
  next: { season: number; episode: number } | null;
  /** Null when set to watching by hand. */
  lastAt: string | null;
  /**
   * - `ready`: unseen aired episodes, watched recently.
   * - `waiting`: caught up; `nextAir` says when more comes.
   * - `paused`: unseen aired episodes, nothing logged for a month.
   */
  state: WatchingState;
  /** Unseen aired episodes ("3 new"). */
  available: number;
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
  /** A film's watch date, `YYYY-MM-DD`, or null to clear it. */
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

/** An app connected over MCP, built from a grant and its client. */
export interface Connection {
  id: string;
  clientId: string;
  /** Falls back to a placeholder when the client sent none. */
  name: string;
  logoUri: string | null;
  clientUri: string | null;
  connectedAt: string;
}

/** GET /api/export?format=json. Re-importable through POST /api/import. */
export interface ExportFile {
  exportedAt: string;
  items: ExportItem[];
}

/** Re-created on import. */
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

/**
 * GET /api/imports/current. Editing is paused during `rows`; artwork is fetched alongside, and
 * `art` finishes it. `failed` and `cancelled` can be resumed until `expiresAt`.
 */
export interface ImportJob extends ImportResult {
  id: number;
  phase: "rows" | "art" | "done" | "failed" | "cancelled";
  total: number;
  done: number;
  art: { total: number; done: number; failed: number };
  error: string | null;
  /** Milliseconds since the epoch. Null unless the import stopped early. */
  expiresAt: number | null;
}

/** GET /api/reccs/friends. */
export interface FriendRecc extends SearchResult {
  /** Friends who scored it 8+ or liked it. */
  lovedBy: number;
}

/** GET /api/reccs/search: by mood ("crime thriller") or title ("like Up"). */
export interface ReccSearch {
  mode: "mood" | "like";
  /** Mood search: the genres matched. */
  matched: string[];
  /** Title search: the title matched. */
  seed: SearchResult | null;
  titles: SearchResult[];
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

/** One row of GET /api/tmdb/search, in the shape POST /api/items takes. */
export interface SearchResult {
  tmdbKey: string;
  type: ItemType;
  title: string;
  year: number | null;
  posterPath: string | null;
  voteAverage: number | null;
}

/**
 * One shelf of GET /api/reccs. `seed` is the title of yours it came from; null on the fallback shelf.
 */
export interface ReccRow {
  seed: { id: number; title: string } | null;
  titles: SearchResult[];
}
