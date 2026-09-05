import { eq } from "drizzle-orm";
import type { Context, MiddlewareHandler } from "hono";

import { db } from "@/db";
import { canRead } from "@/lib/friends";
import type { App } from "@/lib/session";
import { users } from "@/schema";

/** `requireUser` runs ahead of every route that calls these, so the user is there. */
export const viewer = (c: Context<App>) => c.get("user")!;

/**
 * Resolves whose archive this request reads, once, before any route runs.
 *
 * `?user=<handle>` asks for someone else's. It opens only on an accepted friendship —
 * a pending request grants nothing — and a refusal is a 404 rather than a 403, the same
 * answer a stranger gets for a row that isn't theirs. A 403 would confirm the archive is
 * there, which is the one thing a stranger should not learn.
 *
 * Writes never consult this, so `?user=` on a POST or a PATCH is not an error, it is
 * simply not read: the row still lands on the account that sent it.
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

/**
 * Whose archive a read is for. The middleware above has already decided and checked it.
 *
 * Writes deliberately don't come through here: they are always the viewer's own rows,
 * and sharing the call would imply they might not be.
 */
export const ownerId = (c: Context<App>) => c.get("owner") ?? viewer(c).id;
