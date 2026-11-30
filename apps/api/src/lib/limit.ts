import type { Context, MiddlewareHandler } from "hono";

import type { App } from "@/lib/session";

/**
 * Rate limits, on Cloudflare's built-in limiter (the `ratelimits` bindings in
 * wrangler.jsonc). Counted at the edge location that served the request, which is
 * looser than a global count and fine for what these are for: keeping one runaway
 * client or script from spending the TMDB quota or hammering sign-up.
 *
 * Missing binding means no limit, never an error — a self-hosted copy without the
 * binding, or a test run, keeps working.
 */
type Limiter = "SEARCH_LIMIT" | "AUTH_LIMIT" | "REPORT_LIMIT";

/** Who is asking: the account when there is one, otherwise the address. */
export const requester = (c: Context<App>) => {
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
    // A limiter that fails is not a reason to fail the request it was guarding.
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
