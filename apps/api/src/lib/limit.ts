import type { Context, MiddlewareHandler } from "hono";

import type { App } from "@/lib/session";

/**
 * Rate limits on Cloudflare's built-in limiter, counted per edge location.
 * No binding means no limit (self-hosted copies, tests).
 */
type Limiter = "SEARCH_LIMIT" | "AUTH_LIMIT" | "REPORT_LIMIT";

/** Per account when signed in, otherwise per IP. */
const requester = (c: Context<App>) => {
  const user = c.get("user");
  return user ? `user:${user.id}` : `ip:${c.req.header("cf-connecting-ip") ?? "local"}`;
};

export async function overLimit(c: Context<App>, limiter: Limiter, key = requester(c)) {
  const binding = c.env[limiter];
  if (!binding) return false;
  try {
    const { success } = await binding.limit({ key });
    return !success;
  } catch {
    // Don't fail the request because the limiter failed.
    return false;
  }
}

export const rateLimit =
  (limiter: Limiter): MiddlewareHandler<App> =>
  async (c, next) => {
    if (await overLimit(c, limiter)) {
      c.header("retry-after", "60");
      return c.json({ error: "Too many requests. Give it a minute." }, 429);
    }
    await next();
  };
