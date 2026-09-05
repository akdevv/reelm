import type { ItemRow, ItemType } from "@reelm/shared";

/**
 * A title lives inside the archive, because that is what it is a record in — the URL
 * says so, and the navbar can keep Archive lit while you are reading one.
 *
 * One place decides this, so cards, rows, stats links and the film/show redirects can
 * never disagree.
 */
export const titlePath = (type: ItemType | string, id: number) =>
  `/archive/${type === "show" ? "show" : "film"}/${id}`;

export const itemPath = (item: Pick<ItemRow, "id" | "type">) => titlePath(item.type, item.id);

/** A person's page. One place decides it, so the navbar and a profile link agree. */
export const profilePath = (handle: string) => `/u/${handle}`;
