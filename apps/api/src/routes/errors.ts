import { Hono } from "hono";

import { report } from "@/lib/errors";
import { overLimit } from "@/lib/limit";
import type { App } from "@/lib/session";

/**
 * Where the browser sends errors it caught: a render that threw, a promise nobody
 * handled. Open to signed-out visitors, because the landing page can break too, and
 * rate limited per address because it is open.
 */
const app = new Hono<App>();

const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.slice(0, max) : null;

app.post("/", async (c) => {
  if (await overLimit(c, "REPORT_LIMIT", `ip:${c.req.header("cf-connecting-ip") ?? "local"}`))
    return c.body(null, 204);

  const body = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
  const message = text(body?.message, 500);
  if (!message) return c.json({ error: "message required" }, 400);

  const error = new Error(message);
  error.name = text(body?.name, 80) ?? "Error";
  error.stack = text(body?.stack, 4000) ?? undefined;

  report("browser", error, {
    where: text(body?.kind, 40) ?? "unknown",
    page: text(body?.page, 300),
    release: text(body?.release, 40),
    user: c.get("user")?.id ?? null,
    agent: c.req.header("user-agent")?.slice(0, 200) ?? null,
  });
  return c.body(null, 204);
});

export default app;
