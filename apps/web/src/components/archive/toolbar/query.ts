import {
  ITEM_TYPES,
  LIKED_FILTERS,
  SORTS,
  STATUSES,
  type ItemType,
  type LikedFilter,
  type Sort,
  type Status,
} from "@reelm/shared";

export interface Filters {
  status: Status | "";
  type: ItemType | "";
  liked: LikedFilter | "";
  genre: string;
  tag: string;
  sort: Sort;
}

export const EMPTY_FILTERS: Filters = {
  status: "",
  type: "",
  liked: "",
  genre: "",
  tag: "",
  sort: "added",
};

export type ArchiveQuery = Filters & { q: string };

export const EMPTY_QUERY: ArchiveQuery = { ...EMPTY_FILTERS, q: "" };

export const isNarrowed = ({ q, status, type, liked, genre, tag }: ArchiveQuery) =>
  Boolean(q || status || type || liked || genre || tag);

/** Only accept a value the filter actually offers — a URL is user input like any other. */
const oneOf = <T extends string>(allowed: readonly T[], value: string | null): T | "" =>
  value && (allowed as readonly string[]).includes(value) ? (value as T) : "";

/**
 * The archive's state, read off the address bar, so a link can point at one shelf of it
 * — "/archive?status=watching" from the front page, or anything you bookmark yourself.
 */
export const queryFromParams = (params: URLSearchParams): ArchiveQuery => ({
  q: params.get("q") ?? "",
  status: oneOf(STATUSES, params.get("status")),
  type: oneOf(ITEM_TYPES, params.get("type")),
  liked: oneOf(LIKED_FILTERS, params.get("liked")),
  genre: params.get("genre") ?? "",
  tag: params.get("tag") ?? "",
  sort: oneOf(SORTS, params.get("sort")) || "added",
});

/** The inverse, minus everything sitting at its default — short URLs read better. */
export const paramsFromQuery = (query: ArchiveQuery) => {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value && !(name === "sort" && value === "added")) params.set(name, String(value));
  }
  return params;
};

export type View = "expanded" | "compact";

const VIEW_KEY = "reelm-view";

export const readView = (): View => {
  try {
    return localStorage.getItem(VIEW_KEY) === "compact" ? "compact" : "expanded";
  } catch {
    return "expanded";
  }
};

export const writeView = (view: View) => {
  try {
    localStorage.setItem(VIEW_KEY, view);
  } catch {
    // Storage may be unavailable.
  }
};
