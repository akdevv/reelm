import { eq } from "drizzle-orm";
import type { Context, MiddlewareHandler } from "hono";

import { db } from "@/db";
import { canRead } from "@/lib/friends";
import type { App } from "@/lib/session";
import { users } from "@/schema";

/** Safe because `requireUser` runs before every route that calls this. */
export const viewer = (c: Context<App>) => c.get("user")!;

/**
 * Works out whose archive a read is for, from `?user=<handle>`.
 * Only accepted friends get in. Anyone else gets a 404, not a 403, so they can't tell the archive exists.
 * Writes ignore `?user=`: they always go to the signed-in account.
 */
export const archiveOwner: MiddlewareHandler<App> = async (c, next) => {
  const me = c.get("user");
  if (!me) return next();

  const handle = c.req.query("user")?.trim().toLowerCase();
  if (!handle || handle === me.handle) {
    c.set("owner", me.id);
    return next();
  }

  const database = db(c.env.DB);
  const [them] = await database
    .select({ id: users.id })
    .from(users)
    .where(eq(users.handle, handle));
  if (!them || !(await canRead(database, me.id, them.id)))
    return c.json({ error: "not found" }, 404);

  c.set("owner", them.id);
  await next();
};

/** Whose archive a read is for. Writes don't use this; they're always the viewer's own. */
export const ownerId = (c: Context<App>) => c.get("owner") ?? viewer(c).id;
