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

// Accounts. Personal data hangs off these.
export const users = sqliteTable("user", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  githubId: text("github_id").notNull().unique(),
  /** Seeded from the GitHub login. What a profile URL and, later, a friend search reads. */
  handle: text("handle").notNull().unique(),
  name: text("name"),
  /** GitHub hides it by default, so this is often null. Nothing depends on it. */
  email: text("email"),
  avatarUrl: text("avatar_url"),
  createdAt: text("created_at").notNull().default(now),
});

/** Opaque id in the cookie, the row is the truth — so a logout can revoke it. */
export const sessions = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: text("expires_at").notNull(),
    createdAt: text("created_at").notNull().default(now),
  },
  (table) => [index("session_user_idx").on(table.userId)],
);

/**
 * One row per pair, not one per direction: a friendship is a single fact, and two rows
 * can disagree — D1 has no transaction to keep them honest. The pair is stored ordered,
 * `userA` always the lower id, so (3,7) and (7,3) are the same row and the primary key
 * rejects a duplicate or a crossing request on its own.
 *
 * `requestedBy` is the whole direction: pending + you sent it is outgoing, pending +
 * they sent it is incoming.
 */
export const friendships = sqliteTable(
  "friendship",
  {
    userA: integer("user_a")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    userB: integer("user_b")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: text("status", { enum: FRIEND_STATUSES }).notNull().default("pending"),
    requestedBy: integer("requested_by")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: text("created_at").notNull().default(now),
    /** When it was accepted or declined. Null while it is still pending. */
    respondedAt: text("responded_at"),
  },
  (table) => [
    primaryKey({ columns: [table.userA, table.userB] }),
    // The ordering is what makes the pair unique. Enforced here so a bad insert can't
    // quietly create the mirror row.
    check("friendship_ordered_pair", sql`${table.userA} < ${table.userB}`),
    // The primary key already covers userA; the other side needs its own.
    index("friendship_user_b_idx").on(table.userB),
  ],
);

// Personal data. Never regenerable.
export const items = sqliteTable(
  "item",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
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
    // Per user, not global: two people must be able to archive the same film.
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
 * A list somebody makes by hand. Personal half — nothing here is refetchable.
 *
 * `open` is the whole collaboration model: it lets your accepted friends add to the
 * list, and nothing else. A per-list crew would need its own membership table and a
 * second invite flow, which is the friends feature again for a smaller prize.
 */
export const lists = sqliteTable(
  "list",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    note: text("note"),
    /** `friends` means every accepted friend can read it. There is no public yet. */
    visibility: text("visibility", { enum: LIST_VISIBILITIES }).notNull().default("private"),
    /** Friends may add titles. Only the owner can ever rename or delete. */
    open: integer("open", { mode: "boolean" }).notNull().default(false),
    createdAt: text("created_at").notNull().default(now),
    updatedAt: text("updated_at").notNull().default(now),
  },
  (table) => [index("list_user_idx").on(table.userId)],
);

/**
 * A list points at `tmdb_key`, not at an `item`: a list is read by more than one account
 * and item ids are per-user, so a friend's entry has to resolve on your side too. It also
 * means a list can hold a title nobody has archived yet.
 *
 * `addedBy` is what lets a collaborator take back their own addition without being able
 * to touch anybody else's.
 */
export const listEntries = sqliteTable(
  "list_entry",
  {
    listId: integer("list_id")
      .notNull()
      .references(() => lists.id, { onDelete: "cascade" }),
    tmdbKey: text("tmdb_key").notNull(),
    addedBy: integer("added_by")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    addedAt: text("added_at").notNull().default(now),
  },
  // The key is the pair, so adding a title twice is not two rows.
  (table) => [primaryKey({ columns: [table.listId, table.tmdbKey] })],
);
