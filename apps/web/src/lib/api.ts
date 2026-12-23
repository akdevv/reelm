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
  FriendRecc,
  ImportJob,
  ReccSearch,
  LikedFilter,
  Meta,
  MetaSeason,
  Page,
  ReccRow,
  SearchResult,
  Sort,
  Stats,
  Status,
  UserCard,
  UserProfile,
  Watch,
  WatchInput,
  WatchingRow,
} from "@reelm/shared";
import { createAuthClient } from "better-auth/client";
import { lastLoginMethodClient } from "better-auth/client/plugins";

import type { TmdbSeason, TmdbTitle } from "@/lib/tmdb";

/** Fired when the server says the session is gone. `SessionProvider` listens. */
export const SESSION_LOST = "reelm:session-lost";

export class ApiRequestError extends Error {
  readonly status: number;
  /** Better Auth's error code, when it sends one. */
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = code;
  }
}

type QueryParams = Record<string, string | number | boolean | null | undefined>;
type RequestOptions = Omit<RequestInit, "body"> & { query?: QueryParams; body?: unknown };
type DataFormat = "json" | "csv";
type PosterSize = "w92" | "w185" | "w342" | "w500";
export type Provider = "google";

/**
 * Sign-in methods for Settings. `password` carries the login email and whether it's
 * confirmed.
 */
export interface SignInMethods {
  google: boolean;
  password: { email: string; verified: boolean } | null;
}

/** Better Auth's client. Same origin, so no base URL; the Vite proxy covers dev. */
const authClient = createAuthClient({
  basePath: "/api/auth",
  plugins: [lastLoginMethodClient()],
});

/**
 * Better Auth returns `{ data, error }`; turn errors into throws like every other call.
 */
async function unwrap<T>(
  call: Promise<{
    data: T | null;
    error: { message?: string; status: number; code?: string } | null;
  }>,
) {
  let result;
  try {
    result = await call;
  } catch {
    throw new ApiRequestError("cannot reach the server", 0);
  }
  if (result.error)
    throw new ApiRequestError(
      result.error.message || `request failed (${result.error.status})`,
      result.error.status,
      result.error.code,
    );
  return result.data as T;
}

/** The session user, in the app's own shape. */
async function sessionUser() {
  const session = await unwrap(authClient.getSession());
  return session?.user ?? null;
}

/** Unlink a sign-in method. Better Auth wants its own row id, not the provider name. */
async function unlink(providerId: string) {
  const accounts = await unwrap(authClient.listAccounts());
  const account = accounts?.find((a) => a.providerId === providerId);
  if (!account) throw new ApiRequestError("That isn't connected.", 400);
  return unwrap(authClient.unlinkAccount({ accountId: account.id }));
}

/**
 * Where to go after sign-in. Resumes an MCP consent if one was in progress. Always a path
 * on this origin.
 */
export const landing = (next: string | null) => (next?.startsWith("/oauth/authorize") ? next : "/");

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
    // A session can expire under any call, so one event tells the app.
    if (response.status === 401) {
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
  /** Whose archive to read: yours when absent, or a friend's handle. */
  user?: string;
};

export const api = {
  auth: {
    /** Null, not an error, when signed out. */
    me: async (): Promise<PublicUser | null> => {
      const user = await sessionUser();
      return user
        ? {
            id: user.id,
            handle: (user as { handle?: string }).handle ?? "",
            name: user.name || null,
            avatarUrl: user.image ?? null,
            createdAt: new Date(user.createdAt).toISOString(),
          }
        : null;
    },
    logout: () => unwrap(authClient.signOut()),
    /** How they last signed in on this browser. Survives logout. */
    lastMethod: (): "google" | "email" | null => {
      const method = authClient.getLastUsedLoginMethod();
      return method === "google" || method === "email" ? method : null;
    },
    /** Sign in with Google, then return to `next`. */
    google: (next: string) =>
      unwrap(
        authClient.signIn.social({
          provider: "google",
          callbackURL: next,
          errorCallbackURL: "/login",
        }),
      ),
    /** Link Google to the signed-in account, from Settings. */
    linkGoogle: () =>
      unwrap(
        authClient.linkSocial({
          provider: "google",
          callbackURL: "/settings",
          errorCallbackURL: "/settings",
        }),
      ),
    /**
     * `signedIn` is false when the email must be confirmed first; the confirm link then
     * signs them in at `next`.
     */
    signup: async (input: { email: string; password: string; name?: string; next: string }) => {
      const data = await unwrap(
        authClient.signUp.email({
          email: input.email,
          password: input.password,
          name: input.name ?? "",
          callbackURL: input.next,
        }),
      );
      return { signedIn: !!data?.token };
    },
    /** `next` is where a fresh confirm link lands, if the email isn't confirmed yet. */
    login: (input: { email: string; password: string; next: string }) =>
      unwrap(
        authClient.signIn.email({
          email: input.email,
          password: input.password,
          callbackURL: input.next,
        }),
      ),
    methods: async (): Promise<SignInMethods> => {
      const [user, accounts] = await Promise.all([
        sessionUser(),
        unwrap(authClient.listAccounts()),
      ]);
      const has = (id: string) => !!accounts?.some((a) => a.providerId === id);
      return {
        google: has("google"),
        password:
          has("credential") && user ? { email: user.email, verified: user.emailVerified } : null,
      };
    },
    /** Which optional features this server has on. */
    config: (signal?: AbortSignal) =>
      request<{ google: boolean; mail: boolean }>("/config", { signal }),
    forgot: (email: string) =>
      unwrap(authClient.requestPasswordReset({ email, redirectTo: "/reset" })),
    resetPassword: (token: string, newPassword: string) =>
      unwrap(authClient.resetPassword({ token, newPassword })),
    sendVerify: async () => {
      const user = await sessionUser();
      if (!user) throw new ApiRequestError("sign in required", 401);
      return unwrap(
        authClient.sendVerificationEmail({
          email: user.email,
          callbackURL: "/settings?verified=1",
        }),
      );
    },
    /** First password on a Google-only account. */
    addPassword: (password: string) =>
      request<{ ok: true }>("/account/password", { method: "POST", body: { password } }),
    /** Needs the current password, and signs out every other device. */
    changePassword: (currentPassword: string, newPassword: string) =>
      unwrap(
        authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true }),
      ),
    removePassword: () => unlink("credential"),
    /** Deletes everything: archive, lists, friendships and sessions. */
    deleteAccount: () => unwrap(authClient.deleteUser()),
    unlink: (provider: Provider) => unlink(provider),
  },

  items: {
    list: (query?: ItemQuery, signal?: AbortSignal) =>
      request<Page<ItemRow>>("/items", { query, signal }),
    get: (id: number, signal?: AbortSignal, user?: string) =>
      request<ItemDetail>(`/items/${id}`, { query: { user }, signal }),
    /** `tmdbKey -> item id` for titles you already have. */
    have: (keys: string[], signal?: AbortSignal) =>
      keys.length
        ? request<Record<string, number>>("/items/have", {
            query: { keys: keys.join(",") },
            signal,
          })
        : Promise.resolve({} as Record<string, number>),
    /** Titles in progress, with where you are in each. */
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
    /** Set or clear (null) the date of one watch. */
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
    /** Handles by substring. An empty query returns nothing. */
    search: (q: string, signal?: AbortSignal) =>
      request<UserCard[]>("/users", { query: { q }, signal }),
  },

  friends: {
    list: (signal?: AbortSignal) => request<FriendLists>("/friends", { signal }),
    /** What friends filed lately. */
    feed: (limit?: number, signal?: AbortSignal) =>
      request<FeedEntry[]>("/friends/feed", { query: { limit }, signal }),
    add: (handle: string) =>
      request<{ state: FriendState }>(`/friends/${encodeURIComponent(handle)}`, { method: "POST" }),
    respond: (handle: string, status: "accepted" | "declined") =>
      request<{ state: FriendState }>(`/friends/${encodeURIComponent(handle)}`, {
        method: "PATCH",
        body: { status },
      }),
    /** Unfriend, or cancel a request you sent. */
    remove: (handle: string) =>
      request<{ state: FriendState }>(`/friends/${encodeURIComponent(handle)}`, {
        method: "DELETE",
      }),
  },

  lists: {
    /**
     * Yours, or a friend's when `user` is their handle. Private lists are never shared.
     */
    all: (user?: string, signal?: AbortSignal) =>
      request<ListRow[]>("/lists", { query: { user }, signal }),
    get: (id: number, signal?: AbortSignal) => request<ListDetail>(`/lists/${id}`, { signal }),
    create: (input: ListInput) => request<List>("/lists", { method: "POST", body: input }),
    update: (id: number, input: ListInput) =>
      request<List>(`/lists/${id}`, { method: "PATCH", body: input }),
    remove: (id: number) => request<{ deleted: number }>(`/lists/${id}`, { method: "DELETE" }),
    /** Takes a tmdbKey, not an item id: lists hold titles, not archive rows. */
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

  /** Shelves of titles you don't have, one per title you loved. */
  reccs: (rows?: number, signal?: AbortSignal) =>
    request<ReccRow[]>("/reccs", { query: { rows }, signal }),

  reccsFor: {
    /** What friends loved that you don't have, most-loved first. */
    friends: (signal?: AbortSignal) => request<FriendRecc[]>("/reccs/friends", { signal }),
    /** A mood ("crime thriller") or a title ("something like Up"). */
    search: (q: string, signal?: AbortSignal) =>
      request<ReccSearch>("/reccs/search", { query: { q }, signal }),
  },

  // Accepts "all" or one status; defaults to "watched".
  stats: (status?: Status | "all" | "", signal?: AbortSignal, user?: string) =>
    request<Stats>("/stats", { query: { status, user }, signal }),

  meta: {
    list: (signal?: AbortSignal) => request<Meta[]>("/meta", { signal }),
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
    exportUrl: (format: DataFormat) => `/api/export?format=${format}`,
  },

  /**
   * Imports run on the server: upload once, then `tick` moves it on a batch at a time.
   * Uploading the same file again resumes it. A cancelled or failed one can be resumed for a while.
   */
  imports: {
    start: (file: File) =>
      file.text().then((text) =>
        request<ImportJob>("/imports", {
          method: "POST",
          body: text,
          headers: {
            "content-type": file.name.toLowerCase().endsWith(".csv")
              ? "text/csv"
              : "application/json",
          },
        }),
      ),
    current: (signal?: AbortSignal) => request<ImportJob | null>("/imports/current", { signal }),
    tick: () => request<ImportJob | null>("/imports/current/tick", { method: "POST" }),
    cancel: () => request<ImportJob | null>("/imports/current/cancel", { method: "POST" }),
    resume: () => request<ImportJob | null>("/imports/current/resume", { method: "POST" }),
    dismiss: () => request<null>("/imports/current", { method: "DELETE" }),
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
