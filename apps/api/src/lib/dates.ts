import { and, desc, eq, isNull } from "drizzle-orm";

import type { DB } from "@/db";
import { watches } from "@/schema";

/**
 * A watch date as `YYYY-MM-DD`: a calendar day, so time zones can't shift it.
 * Tomorrow is allowed, because somewhere it already is.
 */
function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== value) return false;
  return time >= Date.parse("1900-01-01") && time <= Date.now() + 36 * 3_600_000;
}

/** Undefined when left out, the day or null when valid, false when invalid. */
export function readDay(value: unknown): string | null | undefined | false {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  return isDay(value) ? value : false;
}

/**
 * A film has one watch row; a new date replaces the old one. Null keeps the row but clears the day.
 */
export async function setFilmDay(database: DB, itemId: number, day: string | null) {
  const [row] = await database
    .select({ id: watches.id })
    .from(watches)
    .where(and(eq(watches.itemId, itemId), isNull(watches.season), isNull(watches.episode)))
    .orderBy(desc(watches.createdAt))
    .limit(1);

  if (row) await database.update(watches).set({ watchedOn: day }).where(eq(watches.id, row.id));
  else if (day) await database.insert(watches).values({ itemId, watchedOn: day });
}
