import { eq } from "drizzle-orm";
import { Hono } from "hono";

import { db } from "@/db";
import { viewer } from "@/lib/owner";
import { publicUser, type App } from "@/lib/session";
import { users } from "@/schema";

const app = new Hono<App>();

/**
 * Who a handle belongs to. Identity only — the numbers on a profile come from
 * /api/stats, which already folds them and would only be a second implementation here.
 *
 * Today you can look up nobody but yourself. The friends iteration relaxes exactly this
 * guard: a handle is visible when the friendship is accepted.
 */
app.get("/:handle", async (c) => {
  const handle = c.req.param("handle").toLowerCase();
  if (handle !== viewer(c).handle) return c.json({ error: "not found" }, 404);

  const [user] = await db(c.env.DB).select().from(users).where(eq(users.handle, handle));
  return user ? c.json(publicUser(user)) : c.json({ error: "not found" }, 404);
});

export default app;
