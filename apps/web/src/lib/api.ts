import type {
  ApiError,
  Item,
  ItemDetail,
  ItemInput,
  ItemRow,
  ItemType,
  LikedFilter,
  Meta,
  MetaSeason,
  Page,
  SearchResult,
  Sort,
  Stats,
  Status,
  Watch,
  WatchInput,
} from "@reelm/shared";

/** Thrown by every failed call. Status is the HTTP code, or 0 when the network never answered. */
export class ApiRequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

type Query = Record<string, string | number | boolean | null | undefined>;
type Options = Omit<RequestInit, "body"> & { query?: Query; body?: unknown };

/** Empty string counts as unset, so a cleared filter control drops out of the URL. */
const qs = (query: Query = {}) => {
  const params = new URLSearchParams(
    Object.entries(query)
      .filter(([, value]) => value !== undefined && value !== null && value !== "")
      .map(([key, value]) => [key, String(value)]),
  );
  return params.toString() && `?${params}`;
};

async function request<T>(path: string, { query, body, headers, ...init }: Options = {}) {
  let res: Response;
  try {
    res = await fetch(`/api${path}${qs(query)}`, {
      ...init,
      headers: body === undefined ? headers : { "content-type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (cause) {
    // An abort is the caller unmounting, not a failure worth reporting.
    if (cause instanceof DOMException && cause.name === "AbortError") throw cause;
    throw new ApiRequestError("cannot reach the server", 0);
  }

  const payload = (await res.json().catch(() => null)) as unknown;
  if (!res.ok) {
    const { error } = (payload ?? {}) as ApiError;
    throw new ApiRequestError(error ?? `request failed (${res.status})`, res.status);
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
};

/** Reads take an optional `signal` so a stale render can cancel itself; writes never do. */
export const api = {
  items: {
    list: (query?: ItemQuery, signal?: AbortSignal) =>
      request<Page<ItemRow>>("/items", { query, signal }),
    get: (id: number, signal?: AbortSignal) => request<ItemDetail>(`/items/${id}`, { signal }),
    tags: (signal?: AbortSignal) =>
      request<{ itemId: number; tag: string }[]>("/items/tags", { signal }),
    create: (input: ItemInput) => request<Item>("/items", { method: "POST", body: input }),
    update: (id: number, input: ItemInput) =>
      request<Item>(`/items/${id}`, { method: "PATCH", body: input }),
    remove: (id: number) => request<{ deleted: number }>(`/items/${id}`, { method: "DELETE" }),
  },

  watch: {
    list: (signal?: AbortSignal) => request<Watch[]>("/watch", { signal }),
    add: (input: WatchInput) => request<Watch>("/watch", { method: "POST", body: input }),
    /** Omitting season or episode widens the delete — no season means the whole item. */
    remove: (query: { itemId: number; season?: number; episode?: number }) =>
      request<{ deleted: number }>("/watch", { method: "DELETE", query }),
    season: (input: WatchInput) =>
      request<{ marked: number } | { deleted: number }>("/watch/season", {
        method: "POST",
        body: input,
      }),
  },

  stats: (status?: Status | "", signal?: AbortSignal) =>
    request<Stats>("/stats", { query: { status }, signal }),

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

  tmdb: {
    search: (q: string, page = 1, signal?: AbortSignal) =>
      request<SearchResult[]>("/tmdb/search", { query: { q, page }, signal }),
  },
};

/** TMDB stores bare paths (`/abc.jpg`); only the CDN prefix makes them loadable. */
export const posterUrl = (path: string | null, size: "w185" | "w342" | "w500" = "w342") =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
