import { and, eq, gt, lt } from "drizzle-orm";
import type { Context, MiddlewareHandler } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { PublicUser, User } from "@reelm/shared";

import { db, type DB } from "@/db";
import { sessions, users } from "@/schema";

/**
 * Every route runs behind `session`, so `user` is always set — null when signed out.
 * `owner` is whose archive the request reads, resolved by `archiveOwner`.
 */
export type App = {
  Bindings: CloudflareBindings;
  Variables: { user: User | null; owner?: number };
};

const COOKIE = "sid";
const DAYS = 30;
/** Renew inside the last week, so a session in daily use never expires under you. */
const RENEW_WITHIN_DAYS = 7;

const hex = (bytes: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");

/** 32 bytes of entropy. Opaque — the row is the truth, so logout can revoke it. */
const token = () => hex(crypto.getRandomValues(new Uint8Array(32)));

/**
 * The cookie holds the token; the table holds its hash.
 *
 * A dump of `session` is otherwise a set of live, replayable cookies — the same reason
 * passwords are never stored as given. Lookup is by exact hash, so there is no salt and
 * no cost: this is not a password, it is 32 random bytes.
 */
const key = async (id: string) =>
  hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id)));

const expiry = (days = DAYS) => new Date(Date.now() + days * 86_400_000).toISOString();

/** Localhost is served over http in dev, and Safari drops `Secure` cookies there. */
const isHttps = (c: Context<App>) => new URL(c.req.url).protocol === "https:";

const put = (c: Context<App>, id: string, expiresAt: string) =>
  setCookie(c, COOKIE, id, {
    httpOnly: true,
    secure: isHttps(c),
    sameSite: "Lax",
    path: "/",
    expires: new Date(expiresAt),
  });

/**
 * A session row, and the token that opens it. No cookie, no request.
 *
 * Approving an MCP client is the other caller: an OAuth grant is a long-lived session by
 * another name, so it gets a real one rather than a second kind of credential. The token
 * is handed to the grant instead of to a browser, and the rolling renewal below keeps it
 * alive for as long as the client keeps using it.
 */
export async function issueSession(database: DB, userId: number) {
  const id = token();
  const expiresAt = expiry();

  await database.insert(sessions).values({ id: await key(id), userId, expiresAt });
  // Issuing one is the natural moment to sweep: a row per login otherwise accumulates
  // for the life of the account, and nothing else ever runs.
  await database
    .delete(sessions)
    .where(and(eq(sessions.userId, userId), lt(sessions.expiresAt, new Date().toISOString())));

  return { id, expiresAt };
}

/** Drops a session, by the token rather than by the hash the table holds. */
export const dropSession = async (database: DB, id: string) =>
  database.delete(sessions).where(eq(sessions.id, await key(id)));

export async function startSession(c: Context<App>, database: DB, userId: number) {
  const { id, expiresAt } = await issueSession(database, userId);
  put(c, id, expiresAt);
}

export async function endSession(c: Context<App>, database: DB) {
  const id = getCookie(c, COOKIE);
  if (id) await database.delete(sessions).where(eq(sessions.id, await key(id)));
  deleteCookie(c, COOKIE, { path: "/" });
}

/** Never rejects — it only answers "who is this". `requireUser` does the rejecting. */
export const session: MiddlewareHandler<App> = async (c, next) => {
  const id = getCookie(c, COOKIE);
  if (!id) {
    c.set("user", null);
    return next();
  }

  const database = db(c.env.DB);
  const hashed = await key(id);
  const now = new Date().toISOString();

  const [row] = await database
    .select({ user: users, expiresAt: sessions.expiresAt })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.id, hashed), gt(sessions.expiresAt, now)));

  c.set("user", row?.user ?? null);

  // Rolling expiry, but only near the end: extending on every request would be a write
  // per page view to move a date by a few seconds.
  if (row && Date.parse(row.expiresAt) - Date.now() < RENEW_WITHIN_DAYS * 86_400_000) {
    const expiresAt = expiry();
    await database.update(sessions).set({ expiresAt }).where(eq(sessions.id, hashed));
    put(c, id, expiresAt);
  }

  await next();
};

export const requireUser: MiddlewareHandler<App> = async (c, next) =>
  c.get("user") ? next() : c.json({ error: "sign in required" }, 401);

/** The only shape a user leaves the API in. Keeps githubId and email off the wire. */
export const publicUser = (u: User): PublicUser => ({
  id: u.id,
  handle: u.handle,
  name: u.name,
  avatarUrl: u.avatarUrl,
  createdAt: u.createdAt,
});
