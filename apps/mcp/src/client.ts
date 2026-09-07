/**
 * The whole transport. Every tool is a call to the REST API the web app already uses,
 * so nothing here re-implements a filter, a permission check or an ownership rule —
 * those live once, in `apps/api/src/routes`, and stay right by being called rather than
 * copied.
 */

const BASE = (process.env.REELM_URL ?? "http://localhost:8787").replace(/\/+$/, "");

/**
 * The `sid` cookie value, taken from a browser already signed in.
 *
 * ponytail: a pasted session, not a token flow. The API has no personal access tokens
 * and inventing one is a schema change, an issue screen and a revoke story. When reelm
 * is deployed and this needs to survive a 30-day expiry, that is the upgrade.
 */
const SESSION = process.env.REELM_SESSION ?? "";

/** Drops the arguments a tool left out, so an absent filter is absent rather than "undefined". */
export function qs(params: Record<string, unknown>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      cookie: `sid=${SESSION}`,
      ...init?.headers,
    },
  });

  const body: unknown = await res.json().catch(() => null);
  if (res.ok) return body as T;

  // The API answers a stale or missing cookie with a bare "sign in required", which is
  // true and unhelpful from in here — the fix is an env var, so say so.
  const reason = (body as { error?: string } | null)?.error ?? `HTTP ${res.status}`;
  throw new Error(
    res.status === 401
      ? `${reason} — set REELM_SESSION to the sid cookie of a signed-in browser`
      : reason,
  );
}

export const get = <T>(path: string) => api<T>(path);

export const send = <T>(method: "POST" | "PATCH" | "DELETE", path: string, body?: unknown) =>
  api<T>(path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
