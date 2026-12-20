import type { ItemRow, ItemType } from "@reelm/shared";

/**
 * Titles live under /archive. The one place that builds these URLs, so links never
 * disagree.
 */
export const titlePath = (type: ItemType | string, id: number, user?: string) =>
  `/archive/${type === "show" ? "show" : "film"}/${id}${user ? `?user=${user}` : ""}`;

export const itemPath = (item: Pick<ItemRow, "id" | "type">, user?: string) =>
  titlePath(item.type, item.id, user);

/** A title nobody has archived (usually a recc), keyed by TMDB's id. */
export const discoverPath = (type: ItemType | string, tmdbId: string | number) =>
  `/discover/${type === "show" ? "show" : "film"}/${tmdbId}`;

/** A person's page. */
export const profilePath = (handle: string) => `/u/${handle}`;

/** Someone else's archive: the same archive page with a different owner. */
export const archivePath = (user?: string) => (user ? `/archive?user=${user}` : "/archive");

export const statsPath = (user?: string) => (user ? `/stats?user=${user}` : "/stats");

export const FRIENDS_PATH = "/friends";

/** Lists have their own URLs: they can hold titles nobody has archived. */
export const listsPath = (user?: string) => (user ? `/lists?user=${user}` : "/lists");

export const listPath = (id: number) => `/lists/${id}`;
