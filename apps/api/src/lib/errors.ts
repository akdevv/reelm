import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";

import type { App } from "@/lib/session";

/**
 * Errors go to Workers Logs as one JSON line each, with `event: "error"`.
 * Search and alert on them in the dashboard. To use Sentry instead, replace `report`.
 */
type ErrorSource = "api" | "browser" | "cron";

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

/** Logs the error with its request and answers with a plain 500. */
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
