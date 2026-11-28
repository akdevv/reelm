import type {
  ApiError,
  Connection,
  FeedEntry,
  FriendLists,
  FriendState,
  PublicUser,
  Item,
  ItemDetail,
  ItemInput,
  ItemRow,
  ItemType,
  List,
  ListDetail,
  ListInput,
  ListRow,
  ImportResult,
  LikedFilter,
  Meta,
  MetaSeason,
  Page,
  ReccRow,
  SearchResult,
  SignInMethods,
  Sort,
  Stats,
  Status,
  UserCard,
  UserProfile,
  Watch,
  WatchInput,
  WatchingRow,
} from "@reelm/shared";
import type { TmdbSeason, TmdbTitle } from "@/lib/tmdb";

/** Fired when the server says the session is gone. `SessionProvider` listens. */
export const SESSION_LOST = "reelm:session-lost";

export class ApiRequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

type QueryParams = Record<string, string | number | boolean | null | undefined>;
type RequestOptions = Omit<RequestInit, "body"> & { query?: QueryParams; body?: unknown };
type DataFormat = "json" | "csv";
type PosterSize = "w185" | "w342" | "w500";
export type Provider = "github" | "google";

const queryString = (query: QueryParams = {}) => {
  const params = new URLSearchParams(
    Object.entries(query)
      .filter(([, value]) => value !== undefined && value !== null && value !== "")
      .map(([key, value]) => [key, String(value)]),
  );
  const value = params.toString();
  return value ? `?${value}` : "";
};

async function request<T>(path: string, { query, body, headers, ...init }: RequestOptions = {}) {
  const isRawBody = typeof body === "string";

  let response: Response;
  try {
    response = await fetch(`/api${path}${queryString(query)}`, {
      ...init,
      headers: body === undefined ? headers : { "content-type": "application/json", ...headers },
      body: body === undefined ? undefined : isRawBody ? body : JSON.stringify(body),
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === "AbortError") throw cause;
    throw new ApiRequestError("cannot reach the server", 0);
  }

  const payload = (await response.json().catch(() => null)) as unknown;
  if (!response.ok) {
    // A session can die under any call, so one signal tells the app rather than each
    // caller guessing. /auth/* is exempt: it answers "signed out" as data, not a 401.
    if (response.status === 401 && !path.startsWith("/auth/")) {
      window.dispatchEvent(new Event(SESSION_LOST));
    }
    const { error } = (payload ?? {}) as ApiError;
    throw new ApiRequestError(error ?? `request failed (${response.status})`, response.status);
  }
  return payload as T;
}

export type ItemQuery = {
  page?: number;
  limit?: number;
  status?: Status | "";
  type?: ItemType | "";
  liked?: LikedFilter | "";
  tag?: string;
  genre?: string;
  q?: string;
  sort?: Sort;
  /** Whose archive to read. Yours when absent; a friend's handle opens theirs. */
  user?: string;
};

export const api = {
  auth: {
    /** Null rather than an error when signed out — "nobody" is a valid answer. */
    me: (signal?: AbortSignal) => request<PublicUser | null>("/auth/me", { signal }),
    logout: () => request<{ ok: true }>("/auth/logout", { method: "POST" }),
    /** Full page loads, not fetch: the browser has to follow the provider's redirects. */
    githubUrl: "/api/auth/github",
    googleUrl: "/api/auth/google",
    /** The same flows, run from Settings to add a provider rather than to sign in. */
    linkUrl: (provider: Provider) => `/api/auth/${provider}?link=1`,
    /** Both answer with where to go next — usually home, sometimes a parked MCP consent. */
    signup: (input: { email: string; password: string; name?: string }) =>
      request<{ redirect: string }>("/auth/signup", { method: "POST", body: input }),
    login: (input: { email: string; password: string }) =>
      request<{ redirect: string }>("/auth/login", { method: "POST", body: input }),
    methods: (signal?: AbortSignal) => request<SignInMethods>("/auth/methods", { signal }),
    /** Which optional pieces this server has switched on. */
    config: (signal?: AbortSignal) =>
      request<{ github: boolean; google: boolean; mail: boolean }>("/auth/config", { signal }),
    forgot: (email: string) =>
      request<{ ok: true }>("/auth/forgot", { method: "POST", body: { email } }),
    resetPassword: (token: string, password: string) =>
      request<{ redirect: string }>("/auth/reset", { method: "POST", body: { token, password } }),
    sendVerify: () => request<{ ok: true }>("/auth/verify/send", { method: "POST" }),
    setPassword: (input: { password: string; current?: string; email?: string }) =>
      request<Pick<SignInMethods, "password">>("/auth/password", { method: "PUT", body: input }),
    removePassword: () =>
      request<Pick<SignInMethods, "password">>("/auth/password", { method: "DELETE" }),
    unlink: (provider: Provider) =>
      request<{ ok: true }>(`/auth/${provider}`, { method: "DELETE" }),
  },

  items: {
    list: (query?: ItemQuery, signal?: AbortSignal) =>
      request<Page<ItemRow>>("/items", { query, signal }),
    get: (id: number, signal?: AbortSignal, user?: string) =>
      request<ItemDetail>(`/items/${id}`, { query: { user }, signal }),
    /** `tmdbKey -> item id` for the ones you already have. Asked per page of results. */
    have: (keys: string[], signal?: AbortSignal) =>
      keys.length
        ? request<Record<string, number>>("/items/have", {
            query: { keys: keys.join(",") },
            signal,
          })
        : Promise.resolve({} as Record<string, number>),
    /** What you are part-way through, with where you are in it. */
    watching: (limit?: number, signal?: AbortSignal) =>
      request<WatchingRow[]>("/items/watching", { query: { limit }, signal }),
    tags: (signal?: AbortSignal, user?: string) =>
      request<{ itemId: number; tag: string }[]>("/items/tags", { query: { user }, signal }),
    create: (input: ItemInput) => request<Item>("/items", { method: "POST", body: input }),
    update: (id: number, input: ItemInput) =>
      request<Item>(`/items/${id}`, { method: "PATCH", body: input }),
    remove: (id: number) => request<{ deleted: number }>(`/items/${id}`, { method: "DELETE" }),
  },

  watch: {
    list: (signal?: AbortSignal) => request<Watch[]>("/watch", { signal }),
    add: (input: WatchInput) => request<Watch>("/watch", { method: "POST", body: input }),
    remove: (query: { itemId: number; season?: number; episode?: number }) =>
      request<{ deleted: number }>("/watch", { method: "DELETE", query }),
    /** Date one watch after the fact, or clear it with null. */
    date: (id: number, watchedOn: string | null) =>
      request<Watch>(`/watch/${id}`, { method: "PATCH", body: { watchedOn } }),
    season: (input: WatchInput) =>
      request<{ marked: number } | { deleted: number }>("/watch/season", {
        method: "POST",
        body: input,
      }),
  },

  users: {
    get: (handle: string, signal?: AbortSignal) =>
      request<UserProfile>(`/users/${encodeURIComponent(handle)}`, { signal }),
    /** Handles, by substring. Empty query, empty list — the server doesn't guess. */
    search: (q: string, signal?: AbortSignal) =>
      request<UserCard[]>("/users", { query: { q }, signal }),
  },

  friends: {
    list: (signal?: AbortSignal) => request<FriendLists>("/friends", { signal }),
    /** What your friends have filed lately. Empty until somebody accepts. */
    feed: (limit?: number, signal?: AbortSignal) =>
      request<FeedEntry[]>("/friends/feed", { query: { limit }, signal }),
    add: (handle: string) =>
      request<{ state: FriendState }>(`/friends/${encodeURIComponent(handle)}`, { method: "POST" }),
    respond: (handle: string, status: "accepted" | "declined") =>
      request<{ state: FriendState }>(`/friends/${encodeURIComponent(handle)}`, {
        method: "PATCH",
        body: { status },
      }),
    /** Unfriend, or take back a request you sent. */
    remove: (handle: string) =>
      request<{ state: FriendState }>(`/friends/${encodeURIComponent(handle)}`, {
        method: "DELETE",
      }),
  },

  lists: {
    /** Yours, or a friend's when `user` is their handle. Private ones never travel. */
    all: (user?: string, signal?: AbortSignal) =>
      request<ListRow[]>("/lists", { query: { user }, signal }),
    get: (id: number, signal?: AbortSignal) => request<ListDetail>(`/lists/${id}`, { signal }),
    create: (input: ListInput) => request<List>("/lists", { method: "POST", body: input }),
    update: (id: number, input: ListInput) =>
      request<List>(`/lists/${id}`, { method: "PATCH", body: input }),
    remove: (id: number) => request<{ deleted: number }>(`/lists/${id}`, { method: "DELETE" }),
    /** A title, not an item: a list holds tmdbKeys so it reads on anybody's account. */
    add: (id: number, tmdbKey: string) =>
      request<{ listId: number; tmdbKey: string }>(`/lists/${id}/entries`, {
        method: "POST",
        body: { tmdbKey },
      }),
    removeTitle: (id: number, tmdbKey: string) =>
      request<{ deleted: string }>(`/lists/${id}/entries/${encodeURIComponent(tmdbKey)}`, {
        method: "DELETE",
      }),
  },

  /** Shelves of titles you don't have, one per loved title of yours they came from. */
  reccs: (rows?: number, signal?: AbortSignal) =>
    request<ReccRow[]>("/reccs", { query: { rows }, signal }),

  // The route understands "all" as well as a single status, and defaults to "watched".
  stats: (status?: Status | "all" | "", signal?: AbortSignal, user?: string) =>
    request<Stats>("/stats", { query: { status, user }, signal }),

  meta: {
    list: (signal?: AbortSignal) => request<Meta[]>("/meta", { signal }),
    /** Which titles already have metadata. The import backfill diffs against this. */
    keys: (signal?: AbortSignal) => request<string[]>("/meta/keys", { signal }),
    genres: (signal?: AbortSignal) =>
      request<{ tmdbKey: string; genre: string }[]>("/meta/genres", { signal }),
    keywords: (signal?: AbortSignal) =>
      request<{ tmdbKey: string; keyword: string }[]>("/meta/keywords", { signal }),
    seasons: (signal?: AbortSignal) => request<MetaSeason[]>("/meta/seasons", { signal }),
    refresh: (tmdbKey: string) =>
      request<Meta>(`/meta/${encodeURIComponent(tmdbKey)}/refresh`, { method: "POST" }),
  },

  connections: {
    list: (signal?: AbortSignal) => request<Connection[]>("/connections", { signal }),
    disconnect: (id: string) =>
      request<{ disconnected: string }>(`/connections/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  },

  data: {
    /**
     * One batch of an import, never a whole file. D1 allows 1000 queries per request and
     * the route spends about four per title, so a large file has to arrive in pieces or
     * the Worker is killed part-way through with its earlier writes already committed.
     *
     * CSV is parsed in the browser and sent as JSON for the same reason: splitting a file
     * means understanding it first.
     */
    importChunk: (items: unknown[]) =>
      request<ImportResult>("/import", { method: "POST", body: items }),
    exportUrl: (format: DataFormat) => `/api/export?format=${format}`,
  },

  tmdb: {
    search: (q: string, page = 1, signal?: AbortSignal) =>
      request<SearchResult[]>("/tmdb/search", { query: { q, page }, signal }),
    film: (id: string, signal?: AbortSignal) => request<TmdbTitle>(`/tmdb/movie/${id}`, { signal }),
    show: (id: string, signal?: AbortSignal) => request<TmdbTitle>(`/tmdb/tv/${id}`, { signal }),
    season: (id: string, season: number, signal?: AbortSignal) =>
      request<TmdbSeason>(`/tmdb/tv/${id}/season/${season}`, { signal }),
  },
};

export const posterUrl = (path: string | null, size: PosterSize = "w342") =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
