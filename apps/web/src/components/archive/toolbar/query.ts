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

/** Only accept values the filter offers: URLs are user input. */
const oneOf = <T extends string>(allowed: readonly T[], value: string | null): T | "" =>
  value && (allowed as readonly string[]).includes(value) ? (value as T) : "";

/** Archive state from the URL, so links can point at one shelf. */
export const queryFromParams = (params: URLSearchParams): ArchiveQuery => ({
  q: params.get("q") ?? "",
  status: oneOf(STATUSES, params.get("status")),
  type: oneOf(ITEM_TYPES, params.get("type")),
  liked: oneOf(LIKED_FILTERS, params.get("liked")),
  genre: params.get("genre") ?? "",
  tag: params.get("tag") ?? "",
  sort: oneOf(SORTS, params.get("sort")) || "added",
});

/** Back to URL params, skipping defaults. */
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
