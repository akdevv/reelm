import type { Context } from "hono";

import type { App } from "@/lib/session";

/** `requireUser` runs ahead of every route that calls these, so the user is there. */
export const viewer = (c: Context<App>) => c.get("user")!;

/**
 * Whose archive a read is for. Today always the viewer.
 *
 * This is the seam the friends iteration widens — it grows a `?user=<handle>` lookup
 * and an "is that an accepted friend" check, and no route has to change. Writes
 * deliberately don't come through here: they are always the viewer's own rows, and
 * sharing the call would imply they might not be.
 */
export const ownerId = (c: Context<App>) => viewer(c).id;
