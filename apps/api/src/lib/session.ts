import type { Context, MiddlewareHandler } from "hono";
import type { PublicUser, User } from "@reelm/shared";

import { createAuth, type Auth } from "@/lib/auth";

/** `user` is null when signed out. `owner` is whose archive the request reads. */
export type App = {
  Bindings: CloudflareBindings;
  Variables: { user: User | null; owner?: string; auth: Auth };
};

/** The browser's origin. In dev the browser is on :5173 while the Worker hears :8787. */
const publicOrigin = (c: Context<App>) =>
  c.env.PUBLIC_ORIGIN?.replace(/\/$/, "") || new URL(c.req.url).origin;

export function authFor(c: Context<App>) {
  let auth = c.get("auth");
  if (!auth) {
    auth = createAuth(c.env, publicOrigin(c), executionCtx(c));
    c.set("auth", auth);
  }
  return auth;
}

/** Hono throws when there's no execution context, as in a bare `app.request()`. */
function executionCtx(c: Context<App>) {
  try {
    return c.executionCtx;
  } catch {
    return undefined;
  }
}

/**
 * Works out who is asking, and never rejects; `requireUser` does that.
 * Reads the cookie, or a bearer token for MCP calls, and passes refreshed cookies on.
 */
export const session: MiddlewareHandler<App> = async (c, next) => {
  const { headers, response } = await authFor(c).api.getSession({
    headers: c.req.raw.headers,
    returnHeaders: true,
  });
  c.set("user", (response?.user as User | undefined) ?? null);

  await next();

  for (const cookie of headers.getSetCookie()) c.header("set-cookie", cookie, { append: true });
};

export const requireUser: MiddlewareHandler<App> = async (c, next) =>
  c.get("user") ? next() : c.json({ error: "sign in required" }, 401);

/** Keeps the email out of API responses. */
export const publicUser = (u: User): PublicUser => ({
  id: u.id,
  handle: u.handle,
  // Sign-up without a name stores "", which should read as no name.
  name: u.name || null,
  avatarUrl: u.image,
  createdAt: new Date(u.createdAt).toISOString(),
});
