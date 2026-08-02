import type { ItemRow } from "@reelm/shared";

/** One place decides where a title lives, so cards, rows and redirects can never disagree. */
export const itemPath = (item: Pick<ItemRow, "id" | "type">) =>
  `/${item.type === "show" ? "show" : "film"}/${item.id}`;
