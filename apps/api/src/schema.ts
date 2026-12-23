import { sql } from "drizzle-orm";
import { FRIEND_STATUSES, ITEM_TYPES, LIST_VISIBILITIES, STATUSES } from "@reelm/shared";
import {
  check,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  unique,
} from "drizzle-orm/sqlite-core";

const now = sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`;

// Better Auth's tables. Property names are what Better Auth expects; columns stay snake_case.
// Its dates are Date objects, so these use timestamp_ms while archive tables use ISO text.
const stamp = (name: string) => integer(name, { mode: "timestamp_ms" });

export const users = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  /** Ours, not Better Auth's. Used in profile URLs and friend search. */
  handle: text("handle").notNull().unique(),
  createdAt: stamp("created_at").notNull(),
  updatedAt: stamp("updated_at").notNull(),
});

export const sessions = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: stamp("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: stamp("created_at").notNull(),
    updatedAt: stamp("updated_at").notNull(),
  },
  (table) => [index("session_user_idx").on(table.userId)],
);

/**
 * One row per sign-in method: `credential` holds the password hash, `google` the Google account.
 */
export const accounts = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: stamp("access_token_expires_at"),
    refreshTokenExpiresAt: stamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: stamp("created_at").notNull(),
    updatedAt: stamp("updated_at").notNull(),
  },
  (table) => [index("account_user_idx").on(table.userId)],
);

/** Email link tokens: confirming an address, resetting a password. */
export const verifications = sqliteTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: stamp("expires_at").notNull(),
    createdAt: stamp("created_at").notNull(),
    updatedAt: stamp("updated_at").notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

/** In D1 because Workers don't share memory. */
export const rateLimits = sqliteTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: integer("last_request").notNull(),
});

/**
 * One row per friendship, stored with `userA` < `userB`, so the primary key blocks duplicates.
 * `requestedBy` gives the direction: incoming or outgoing while pending.
 */
export const friendships = sqliteTable(
  "friendship",
  {
    userA: text("user_a")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    userB: text("user_b")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: text("status", { enum: FRIEND_STATUSES }).notNull().default("pending"),
    requestedBy: text("requested_by")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: text("created_at").notNull().default(now),
    /** Null while pending. */
    respondedAt: text("responded_at"),
  },
  (table) => [
    primaryKey({ columns: [table.userA, table.userB] }),
    check("friendship_ordered_pair", sql`${table.userA} < ${table.userB}`),
    // The primary key covers userA; userB needs its own index.
    index("friendship_user_b_idx").on(table.userB),
  ],
);

// User data. Can't be regenerated.
export const items = sqliteTable(
  "item",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tmdbKey: text("tmdb_key"),
    type: text("type", { enum: ITEM_TYPES }).notNull(),
    title: text("title").notNull(),
    year: integer("year"),
    status: text("status", { enum: STATUSES }).notNull().default("watched"),
    liked: integer("liked", { mode: "boolean" }),
    score: integer("score"),
    note: text("note"),
    addedAt: text("added_at").notNull().default(now),
    updatedAt: text("updated_at").notNull().default(now),
  },
  (table) => [
    // Per user, so two people can archive the same film.
    unique("item_user_tmdb_key_unq").on(table.userId, table.tmdbKey),
    index("item_user_added_idx").on(table.userId, table.addedAt),
  ],
);

export const itemTags = sqliteTable(
  "item_tag",
  {
    itemId: integer("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    tag: text("tag").notNull(),
  },
  (table) => [primaryKey({ columns: [table.itemId, table.tag] })],
);

export const watches = sqliteTable(
  "watch",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    itemId: integer("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    season: integer("season"),
    episode: integer("episode"),
    watchedOn: text("watched_on"),
    note: text("note"),
    createdAt: text("created_at").notNull().default(now),
  },
  (table) => [index("watch_item_season_episode_idx").on(table.itemId, table.season, table.episode)],
);

// TMDB data. Safe to drop and refetch.
export const meta = sqliteTable("meta", {
  tmdbKey: text("tmdb_key").primaryKey(),
  title: text("title").notNull(),
  originalTitle: text("original_title"),
  overview: text("overview"),
  releaseDate: text("release_date"),
  posterPath: text("poster_path"),
  runtime: integer("runtime"),
  seasons: integer("seasons"),
  episodes: integer("episodes"),
  language: text("language"),
  voteAverage: real("vote_average"),
  director: text("director"),
  imdbId: text("imdb_id"),
  tmdbStatus: text("tmdb_status"),
  /** The latest aired episode. "Caught up" means you've seen it. */
  lastAiredSeason: integer("last_aired_season"),
  lastAiredEpisode: integer("last_aired_episode"),
  /** Kept fresh by the cron in index.ts. */
  nextAirDate: text("next_air_date"),
  nextAirSeason: integer("next_air_season"),
  nextAirEpisode: integer("next_air_episode"),
  refreshedAt: text("refreshed_at").notNull().default(now),
});

export const metaGenres = sqliteTable(
  "meta_genre",
  {
    tmdbKey: text("tmdb_key")
      .notNull()
      .references(() => meta.tmdbKey, { onDelete: "cascade" }),
    genre: text("genre").notNull(),
  },
  (table) => [primaryKey({ columns: [table.tmdbKey, table.genre] })],
);

export const metaKeywords = sqliteTable(
  "meta_keyword",
  {
    tmdbKey: text("tmdb_key")
      .notNull()
      .references(() => meta.tmdbKey, { onDelete: "cascade" }),
    keyword: text("keyword").notNull(),
  },
  (table) => [primaryKey({ columns: [table.tmdbKey, table.keyword] })],
);

export const metaSeasons = sqliteTable(
  "meta_season",
  {
    tmdbKey: text("tmdb_key")
      .notNull()
      .references(() => meta.tmdbKey, { onDelete: "cascade" }),
    season: integer("season").notNull(),
    episodes: integer("episodes").notNull(),
    minutes: integer("minutes"),
  },
  (table) => [primaryKey({ columns: [table.tmdbKey, table.season] })],
);

/**
 * A hand-made list. `open` lets accepted friends add to it; that's the whole collaboration model.
 */
export const lists = sqliteTable(
  "list",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    note: text("note"),
    /** `friends`: every accepted friend can read it. */
    visibility: text("visibility", { enum: LIST_VISIBILITIES }).notNull().default("private"),
    /** Friends may add titles. Only the owner can rename or delete. */
    open: integer("open", { mode: "boolean" }).notNull().default(false),
    createdAt: text("created_at").notNull().default(now),
    updatedAt: text("updated_at").notNull().default(now),
  },
  (table) => [index("list_user_idx").on(table.userId)],
);

/**
 * Entries point at `tmdb_key`, not an item: item ids are per user, and lists are shared.
 * `addedBy` lets a friend remove only their own additions.
 */
export const listEntries = sqliteTable(
  "list_entry",
  {
    listId: integer("list_id")
      .notNull()
      .references(() => lists.id, { onDelete: "cascade" }),
    tmdbKey: text("tmdb_key").notNull(),
    addedBy: text("added_by")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    addedAt: text("added_at").notNull().default(now),
  },
  // Keyed on the pair, so a title can't be added twice.
  (table) => [primaryKey({ columns: [table.listId, table.tmdbKey] })],
);

const IMPORT_PHASES = ["rows", "art", "done", "failed", "cancelled"] as const;

/**
 * A server-side import, one per account. `tick` in lib/import.ts works through it in batches.
 * `hash` (sha-256 of the file) lets the same upload resume from `cursor`.
 * `leaseUntil` stops two drivers (a tab and the cron) running the same batch.
 */
export const importJobs = sqliteTable("import_job", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  hash: text("hash").notNull(),
  phase: text("phase", { enum: IMPORT_PHASES }).notNull().default("rows"),
  total: integer("total").notNull(),
  /** Rows already written. */
  cursor: integer("cursor").notNull().default(0),
  created: integer("created").notNull().default(0),
  updated: integer("updated").notNull().default(0),
  watches: integer("watches").notNull().default(0),
  skipped: text("skipped").notNull().default("[]"),
  artQueue: text("art_queue").notNull().default("[]"),
  artTotal: integer("art_total").notNull().default(0),
  artDone: integer("art_done").notNull().default(0),
  artFailed: integer("art_failed").notNull().default(0),
  /** Ticks in a row that threw. The job stops at five. */
  failures: integer("failures").notNull().default(0),
  error: text("error"),
  leaseUntil: integer("lease_until").notNull().default(0),
  /** Set when an import stops early: it can be resumed until then, and the cron deletes it after. */
  expiresAt: integer("expires_at"),
  createdAt: text("created_at").notNull().default(now),
  updatedAt: text("updated_at").notNull().default(now),
});

/** One row: how much of this second's TMDB allowance imports have used. See lib/tmdb-budget.ts. */
export const tmdbBudget = sqliteTable("tmdb_budget", {
  id: integer("id").primaryKey(),
  second: integer("second").notNull(),
  used: integer("used").notNull(),
  pausedUntil: integer("paused_until").notNull().default(0),
});

/** The uploaded file in slices of `IMPORT_SLICE` rows. Deleted once written. */
export const importChunks = sqliteTable(
  "import_chunk",
  {
    jobId: integer("job_id")
      .notNull()
      .references(() => importJobs.id, { onDelete: "cascade" }),
    n: integer("n").notNull(),
    data: text("data").notNull(),
  },
  (table) => [primaryKey({ columns: [table.jobId, table.n] })],
);
