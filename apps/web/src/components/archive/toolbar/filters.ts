import type { ItemType, LikedFilter, Sort, Status } from "@reelm/shared";

/** What the archive is currently asking the API for, minus the search box and the page. */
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

/** The filters plus the search box — the whole of what the grid is asked for. */
export type ArchiveQuery = Filters & { q: string };

export const EMPTY_QUERY: ArchiveQuery = { ...EMPTY_FILTERS, q: "" };

/** Sort is left out on purpose: reordering the archive is not narrowing it. */
export const isNarrowed = ({ q, status, type, liked, genre, tag }: ArchiveQuery) =>
  Boolean(q || status || type || liked || genre || tag);

export type View = "expanded" | "compact";

const VIEW_KEY = "reelm-view";

export const readView = (): View =>
  localStorage.getItem(VIEW_KEY) === "compact" ? "compact" : "expanded";

export const writeView = (view: View) => {
  try {
    localStorage.setItem(VIEW_KEY, view);
  } catch {
    // Private mode blocks storage; the choice still holds for this page.
  }
};
