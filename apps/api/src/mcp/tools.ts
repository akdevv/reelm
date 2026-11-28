import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  ITEM_TYPES,
  LIKED_FILTERS,
  LIST_VISIBILITIES,
  SORTS,
  STATUSES,
  type FriendLists,
  type Item,
  type List,
  type ItemDetail,
  type ListDetail,
  type ListRow,
  type Page,
  type ItemRow,
  type ReccRow,
  type SearchResult,
  type Stats,
  type Watch,
  type WatchingRow,
} from "@reelm/shared";
import { z } from "zod";

import { qs, type Call } from "@/mcp/call";

/** Tools answer with JSON text: an archive row has no prose form worth inventing. */
const json = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
});

const READ = { readOnlyHint: true } as const;
const WRITE = { readOnlyHint: false, destructiveHint: false } as const;
/**
 * What makes the client ask before running it. reelm has no undo — a deleted item takes
 * its tags and its whole watch history with it — so the confirmation is the annotation,
 * not a confirm-token handshake of our own.
 */
const DESTRUCTIVE = { readOnlyHint: false, destructiveHint: true, idempotentHint: false } as const;

/**
 * Reads may name a friend's archive; writes never can — they always land on the account
 * whose session this is. Mirrors `archiveOwner` on the API side.
 */
const user = z
  .string()
  .optional()
  .describe("A friend's handle, to read their archive instead of your own.");

const tmdbKey = z.string().describe('TMDB key, "movie:603" or "tv:1396". From search_tmdb.');

export function registerTools(server: McpServer, call: Call) {
  // Reads.

  server.registerTool(
    "search_archive",
    {
      title: "Search the archive",
      description:
        "The archive, filtered. Every shelf the web app has is a filter here: the " +
        'watchlist is status "watchlist", all films is type "film", what you gave up on ' +
        'is status "dropped". Paginated — check `hasMore` before assuming you saw it all.',
      inputSchema: {
        q: z.string().optional().describe("Substring of the title."),
        status: z.enum(STATUSES).optional(),
        type: z.enum(ITEM_TYPES).optional(),
        liked: z.enum(LIKED_FILTERS).optional().describe('"none" means unrated by thumb.'),
        tag: z.string().optional(),
        genre: z.string().optional().describe("TMDB genre; manual items never match one."),
        sort: z.enum(SORTS).optional().describe('Default "added".'),
        page: z.number().int().min(1).optional(),
        limit: z.number().int().min(1).max(100).optional().describe("Default 24, max 100."),
        user,
      },
      annotations: READ,
    },
    async (args) => json(await call.get<Page<ItemRow>>(`/api/items${qs(args)}`)),
  );

  server.registerTool(
    "get_title",
    {
      title: "Get one title",
      description:
        "One archived title in full: your score, note and tags, the TMDB metadata, the " +
        "season lengths, every logged watch, and the minutes they add up to.",
      inputSchema: { id: z.number().int().describe("Archive item id, not a TMDB id."), user },
      annotations: READ,
    },
    async ({ id, user }) => json(await call.get<ItemDetail>(`/api/items/${id}${qs({ user })}`)),
  );

  server.registerTool(
    "list_watching",
    {
      title: "What is in progress",
      description:
        "Shows and films part-way through, each with the next episode that has nothing " +
        "logged against it and when an episode was last logged. Most recently touched first.",
      inputSchema: { limit: z.number().int().min(1).max(100).optional(), user },
      annotations: READ,
    },
    async (args) => json(await call.get<WatchingRow[]>(`/api/items/watching${qs(args)}`)),
  );

  server.registerTool(
    "get_stats",
    {
      title: "Archive statistics",
      description:
        "Counts, watched minutes, score spread, genres by time, decades, and the top " +
        'titles by score and by minutes. Defaults to watched titles only; "all" includes ' +
        "the watchlist.",
      inputSchema: { status: z.enum([...STATUSES, "all"]).optional(), user },
      annotations: READ,
    },
    async (args) => json(await call.get<Stats>(`/api/stats${qs(args)}`)),
  );

  server.registerTool(
    "list_tags",
    {
      title: "Tags in use",
      description:
        "Every tag on the archive, as item/tag pairs — the vocabulary for search_archive's " +
        "`tag` filter. Genres are TMDB's and come back on each title instead.",
      inputSchema: { user },
      annotations: READ,
    },
    async (args) =>
      json(await call.get<{ itemId: number; tag: string }[]>(`/api/items/tags${qs(args)}`)),
  );

  server.registerTool(
    "list_lists",
    {
      title: "Custom lists",
      description:
        "Hand-made lists, with their owner and how many titles are in each. A friend's " +
        "private lists are never included, friendship or not.",
      inputSchema: { user },
      annotations: READ,
    },
    async (args) => json(await call.get<ListRow[]>(`/api/lists${qs(args)}`)),
  );

  server.registerTool(
    "get_list",
    {
      title: "Get one list",
      description:
        "A list and every title in it, each resolved against your own archive — `itemId` " +
        "is set when you already have it, null when you don't.",
      inputSchema: { id: z.number().int() },
      annotations: READ,
    },
    async ({ id }) => json(await call.get<ListDetail>(`/api/lists/${id}`)),
  );

  server.registerTool(
    "get_reccs",
    {
      title: "Recommendations",
      description:
        "Shelves of titles not in the archive, each headed by the title of yours it came " +
        "from. A `seed` of null means the shelf is what is popular this week, not taste — " +
        "say so rather than passing it off as personal.",
      inputSchema: { rows: z.number().int().min(1).max(5).optional(), user },
      annotations: READ,
    },
    async (args) => json(await call.get<ReccRow[]>(`/api/reccs${qs(args)}`)),
  );

  server.registerTool(
    "search_tmdb",
    {
      title: "Search TMDB",
      description:
        "Find a film or show on TMDB. This is where a `tmdbKey` comes from — run it " +
        "before add_title or add_to_list so the title arrives with its metadata attached.",
      inputSchema: {
        q: z.string().min(1).max(200),
        page: z.number().int().min(1).optional(),
      },
      annotations: READ,
    },
    async (args) => json(await call.get<SearchResult[]>(`/api/tmdb/search${qs(args)}`)),
  );

  server.registerTool(
    "list_friends",
    {
      title: "Friends",
      description:
        "Accepted friends, plus requests in and out. Their handles are what the `user` " +
        "argument on every read tool takes.",
      inputSchema: {},
      annotations: READ,
    },
    async () => json(await call.get<FriendLists>("/api/friends")),
  );

  // Writes. These always land on your own account — `user` is deliberately absent.

  server.registerTool(
    "add_title",
    {
      title: "Add a title",
      description:
        "File a title. With a `tmdbKey` the metadata, poster and runtime are fetched for " +
        "you and only `status` is worth setting; without one, `type` and `title` are " +
        "required and it stays a bare manual row. Adding a title you already have returns " +
        "the row you have rather than a duplicate.",
      inputSchema: {
        tmdbKey: tmdbKey.optional(),
        type: z.enum(ITEM_TYPES).optional().describe("Required when there is no tmdbKey."),
        title: z.string().optional().describe("Required when there is no tmdbKey."),
        year: z.number().int().nullable().optional(),
        status: z.enum(STATUSES).optional().describe('Default "watched".'),
        score: z.number().int().min(1).max(10).nullable().optional(),
        liked: z.boolean().nullable().optional(),
        note: z.string().nullable().optional(),
        tags: z.array(z.string()).optional(),
        watchedOn: z
          .string()
          .nullable()
          .optional()
          .describe("A film's viewing day, YYYY-MM-DD. Optional; null clears it."),
      },
      annotations: WRITE,
    },
    async (args) => json(await call.send<Item>("POST", "/api/items", args)),
  );

  server.registerTool(
    "update_title",
    {
      title: "Update a title",
      description:
        "Change what you said about a title — status, score, thumb, note, tags, the day " +
        "you watched a film, or the " +
        "title and year themselves. Omitted fields are left alone; `tags` is a full " +
        "replacement, so send the whole set, not the additions.",
      inputSchema: {
        id: z.number().int(),
        status: z.enum(STATUSES).optional(),
        score: z.number().int().min(1).max(10).nullable().optional(),
        liked: z.boolean().nullable().optional(),
        note: z.string().nullable().optional(),
        title: z.string().optional(),
        year: z.number().int().nullable().optional(),
        tags: z.array(z.string()).optional().describe("Replaces every tag on the item."),
        watchedOn: z
          .string()
          .nullable()
          .optional()
          .describe("A film's viewing day, YYYY-MM-DD. Optional; null clears it."),
      },
      annotations: WRITE,
    },
    async ({ id, ...patch }) => json(await call.send<Item>("PATCH", `/api/items/${id}`, patch)),
  );

  server.registerTool(
    "log_watch",
    {
      title: "Log a watch",
      description:
        "Record watching a film, or one episode. Season and episode are for shows and " +
        "left out for a film. Logging the same episode twice is a rewatch, not an error. " +
        "A show whose every season is complete is promoted to watched on its own.",
      inputSchema: {
        itemId: z.number().int(),
        season: z.number().int().nullable().optional(),
        episode: z.number().int().nullable().optional(),
        watchedOn: z.string().nullable().optional().describe("ISO date. Today is not assumed."),
        note: z.string().nullable().optional(),
      },
      annotations: WRITE,
    },
    async (args) => json(await call.send<Watch>("POST", "/api/watch", args)),
  );

  server.registerTool(
    "log_season",
    {
      title: "Log a whole season",
      description:
        "Mark every episode of a season watched, skipping the ones already logged. The " +
        "episode count comes from TMDB, so this needs a title that has metadata.",
      inputSchema: {
        itemId: z.number().int(),
        season: z.number().int(),
        watchedOn: z
          .string()
          .nullable()
          .optional()
          .describe("YYYY-MM-DD, stamped on every episode it marks. Optional."),
      },
      annotations: WRITE,
    },
    async (args) => json(await call.send<{ marked: number }>("POST", "/api/watch/season", args)),
  );

  server.registerTool(
    "create_list",
    {
      title: "Create a list",
      description:
        "A hand-made list. `private` is yours alone; `friends` lets accepted friends read " +
        "it, and `open` on top of that lets them add to it. Renaming and deleting stay " +
        "with you whatever `open` says.",
      inputSchema: {
        name: z.string().min(1).max(80),
        note: z.string().max(400).nullable().optional(),
        visibility: z.enum(LIST_VISIBILITIES).optional().describe('Default "private".'),
        open: z.boolean().optional().describe("Let friends add titles. Default false."),
      },
      annotations: WRITE,
    },
    async (args) => json(await call.send<List>("POST", "/api/lists", args)),
  );

  server.registerTool(
    "add_to_list",
    {
      title: "Add a title to a list",
      description:
        "Lists hold TMDB keys, not archive rows, so a list can hold a title nobody has " +
        "filed yet. Adding one twice is not a second entry.",
      inputSchema: { listId: z.number().int(), tmdbKey },
      annotations: WRITE,
    },
    async ({ listId, tmdbKey }) =>
      json(await call.send<unknown>("POST", `/api/lists/${listId}/entries`, { tmdbKey })),
  );

  // Destructive. Nothing here can be undone; the client asks first.

  server.registerTool(
    "delete_title",
    {
      title: "Delete a title",
      description:
        "Remove a title from the archive. Its tags and its entire watch history go with " +
        "it, and none of it is recoverable. Confirm with the user before calling this.",
      inputSchema: { id: z.number().int() },
      annotations: DESTRUCTIVE,
    },
    async ({ id }) => json(await call.send<{ deleted: number }>("DELETE", `/api/items/${id}`)),
  );

  server.registerTool(
    "unlog_watch",
    {
      title: "Remove watch history",
      description:
        "Drop logged watches for a title. Season and episode narrow it; leaving both out " +
        "erases the title's whole history, rewatches included. The status is recomputed " +
        "afterwards. Confirm with the user before calling this.",
      inputSchema: {
        itemId: z.number().int(),
        season: z.number().int().optional(),
        episode: z.number().int().optional(),
      },
      annotations: DESTRUCTIVE,
    },
    async (args) => json(await call.send<{ deleted: number }>("DELETE", `/api/watch${qs(args)}`)),
  );

  server.registerTool(
    "remove_from_list",
    {
      title: "Remove a title from a list",
      description:
        "Take a title out of a list. The archive is untouched. On someone else's open " +
        "list you can only remove what you added yourself.",
      inputSchema: { listId: z.number().int(), tmdbKey },
      annotations: DESTRUCTIVE,
    },
    async ({ listId, tmdbKey }) =>
      json(
        await call.send<{ deleted: string }>(
          "DELETE",
          `/api/lists/${listId}/entries/${encodeURIComponent(tmdbKey)}`,
        ),
      ),
  );

  server.registerTool(
    "delete_list",
    {
      title: "Delete a list",
      description:
        "Delete a list and every entry in it. Owner only, and no archive row is touched. " +
        "Confirm with the user before calling this.",
      inputSchema: { id: z.number().int() },
      annotations: DESTRUCTIVE,
    },
    async ({ id }) => json(await call.send<{ deleted: number }>("DELETE", `/api/lists/${id}`)),
  );
}
