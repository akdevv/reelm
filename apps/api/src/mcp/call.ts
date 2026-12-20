import app from "@/app";

/**
 * Tools call the API's own routes (in-process, no network) as the user who approved the client.
 * So all filters and permission checks live in one place: src/routes.
 */
export interface Call {
  get<T>(path: string): Promise<T>;
  send<T>(method: "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T>;
}

/** Drops missing arguments, so they don't become "undefined". */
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
  token: string,
  env: CloudflareBindings,
  ctx: ExecutionContext,
): Call {
  const run = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
    const res = await app.fetch(
      new Request(`${origin}${path}`, {
        method,
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      env,
      ctx,
    );

    const payload: unknown = await res.json().catch(() => null);
    if (res.ok) return payload as T;

    // A 401 means the grant's session was revoked or expired. Say that, not "sign in required".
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
