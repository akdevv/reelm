import type {
  ApiError,
  Item,
  ItemDetail,
  ItemInput,
  ItemRow,
  ItemType,
  ImportResult,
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
import type { TmdbFilm, TmdbSeason, TmdbTitle } from "@/lib/tmdb";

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
};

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
    remove: (query: { itemId: number; season?: number; episode?: number }) =>
      request<{ deleted: number }>("/watch", { method: "DELETE", query }),
    season: (input: WatchInput) =>
      request<{ marked: number } | { deleted: number }>("/watch/season", {
        method: "POST",
        body: input,
      }),
  },

  // The route understands "all" as well as a single status, and defaults to "watched".
  stats: (status?: Status | "all" | "", signal?: AbortSignal) =>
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

  data: {
    import: (text: string, format: DataFormat) =>
      request<ImportResult>("/import", {
        method: "POST",
        body: text,
        headers: { "content-type": format === "csv" ? "text/csv" : "application/json" },
      }),
    exportUrl: (format: DataFormat) => `/api/export?format=${format}`,
  },

  tmdb: {
    search: (q: string, page = 1, signal?: AbortSignal) =>
      request<SearchResult[]>("/tmdb/search", { query: { q, page }, signal }),
    film: (id: string, signal?: AbortSignal) => request<TmdbFilm>(`/tmdb/movie/${id}`, { signal }),
    show: (id: string, signal?: AbortSignal) => request<TmdbTitle>(`/tmdb/tv/${id}`, { signal }),
    season: (id: string, season: number, signal?: AbortSignal) =>
      request<TmdbSeason>(`/tmdb/tv/${id}/season/${season}`, { signal }),
  },
};

export const posterUrl = (path: string | null, size: PosterSize = "w342") =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
