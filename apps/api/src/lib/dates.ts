import { and, desc, eq, isNull } from "drizzle-orm";

import type { DB } from "@/db";
import { watches } from "@/schema";

/**
 * The day something was watched, as `YYYY-MM-DD`. A calendar day rather than an
 * instant: "I saw it on the 12th" is what a person knows, and a timestamp would invent
 * an hour and then show it shifted by a time zone.
 *
 * Tomorrow is allowed, because somewhere it already is. Further out is a typo.
 */
export function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== value) return false;
  return time >= Date.parse("1900-01-01") && time <= Date.now() + 36 * 3_600_000;
}

/** Undefined when the field was left out, the day or null when it is fine, false when not. */
export function readDay(value: unknown): string | null | undefined | false {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  return isDay(value) ? value : false;
}

/**
 * Records when a film was seen, on its one watch row. A film is seen once as far as the
 * app is concerned, so a second date moves the first rather than logging a rewatch.
 * Null keeps the row and forgets the day.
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
