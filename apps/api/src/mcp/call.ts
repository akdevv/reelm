import app from "@/app";

/**
 * How a tool reaches the archive: back through the API's own routes, as the person who
 * authorised the client.
 *
 * Not a shortcut to the database. Every filter, ownership check and permission rule
 * lives in `src/routes`, and calling them is what keeps this file from growing a second,
 * quietly different copy of each one. The request never leaves the isolate — `app.fetch`
 * is a function call, not a network hop — so the cost is the routing, not a round trip.
 *
 * The cookie is the grant's own session, minted when the client was approved. That is
 * what makes the middleware treat a tool call exactly like a browser request: same
 * session lookup, same 401, same rolling renewal.
 */
export interface Call {
  get<T>(path: string): Promise<T>;
  send<T>(method: "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T>;
}

/** Drops the arguments a tool left out, so an absent filter is absent, not "undefined". */
export function qs(params: Record<string, unknown>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

export function callerFor(
  origin: string,
  sid: string,
  env: CloudflareBindings,
  ctx: ExecutionContext,
): Call {
  const run = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
    const res = await app.fetch(
      new Request(`${origin}${path}`, {
        method,
        headers: { "content-type": "application/json", cookie: `sid=${sid}` },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      env,
      ctx,
    );

    const payload: unknown = await res.json().catch(() => null);
    if (res.ok) return payload as T;

    // A 401 here means the grant's session is gone — revoked, or expired while the
    // client sat idle. Say that rather than "sign in required", which is advice a
    // machine cannot act on.
    const reason = (payload as { error?: string } | null)?.error ?? `HTTP ${res.status}`;
    throw new Error(
      res.status === 401
        ? "this connection is no longer authorised — reconnect reelm in your client"
        : reason,
    );
  };

  return {
    get: <T>(path: string) => run<T>("GET", path),
    send: <T>(method: "POST" | "PATCH" | "DELETE", path: string, body?: unknown) =>
      run<T>(method, path, body),
  };
}
