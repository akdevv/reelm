import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";

import type { App } from "@/lib/session";

/**
 * Error tracking on what the Worker already has: Workers Logs.
 *
 * Every error is one JSON line with a fixed `event` field, so the dashboard's log search
 * (`event = "error"`) is the error tracker — grouped by `message`, filterable by `where`
 * and `user`, with the stack on each row — and an alert can be set on its count. No SDK,
 * no account elsewhere, nothing to break when a vendor changes its API.
 *
 * Swap in Sentry later by replacing `report` and nothing else.
 */
export type ErrorSource = "api" | "browser" | "cron";

export function report(source: ErrorSource, error: unknown, context: Record<string, unknown> = {}) {
  const err = error instanceof Error ? error : new Error(String(error));
  console.error(
    JSON.stringify({
      event: "error",
      source,
      message: err.message.slice(0, 500),
      name: err.name,
      stack: err.stack?.split("\n").slice(0, 12).join("\n"),
      ...context,
    }),
  );
}

/** Hono's last stop: log it with the request it came from, answer with a plain 500. */
export function onError(error: Error, c: Context<App>) {
  if (error instanceof HTTPException) return error.getResponse();
  report("api", error, {
    where: `${c.req.method} ${c.req.routePath ?? c.req.path}`,
    path: c.req.path,
    user: c.get("user")?.id ?? null,
    ray: c.req.header("cf-ray") ?? null,
  });
  return c.json({ error: "Something went wrong on our side." }, 500);
}
