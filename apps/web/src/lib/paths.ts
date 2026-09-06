import type { ItemRow, ItemType } from "@reelm/shared";

/**
 * A title lives inside the archive, because that is what it is a record in — the URL
 * says so, and the navbar can keep Archive lit while you are reading one.
 *
 * One place decides this, so cards, rows, stats links and the film/show redirects can
 * never disagree.
 */
export const titlePath = (type: ItemType | string, id: number, user?: string) =>
  `/archive/${type === "show" ? "show" : "film"}/${id}${user ? `?user=${user}` : ""}`;

export const itemPath = (item: Pick<ItemRow, "id" | "type">, user?: string) =>
  titlePath(item.type, item.id, user);

/**
 * A title nobody has archived — a recc, most of the time. Keyed by TMDB's id rather than
 * an item id, because there is no item: `/archive/...` is where your rows live, and this
 * is explicitly not one of them.
 */
export const discoverPath = (type: ItemType | string, tmdbId: string | number) =>
  `/discover/${type === "show" ? "show" : "film"}/${tmdbId}`;

/** A person's page. One place decides it, so the navbar and a profile link agree. */
export const profilePath = (handle: string) => `/u/${handle}`;

/**
 * Someone else's archive is your archive page reading a different owner, not a second
 * page — one grid, one toolbar, one set of filters, whoever it belongs to.
 */
export const archivePath = (user?: string) => (user ? `/archive?user=${user}` : "/archive");

export const statsPath = (user?: string) => (user ? `/stats?user=${user}` : "/stats");

export const FRIENDS_PATH = "/friends";

/**
 * Lists are their own place, not a fold of the archive: one can hold titles nobody has
 * archived, and a friend's list is read at the same address as your own.
 */
export const listsPath = (user?: string) => (user ? `/lists?user=${user}` : "/lists");

export const listPath = (id: number) => `/lists/${id}`;
