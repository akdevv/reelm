import { and, eq, ne, sql } from "drizzle-orm";
import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { User } from "@reelm/shared";

import type { DB } from "@/db";
import type { App } from "@/lib/session";
import { passwords, users } from "@/schema";

/**
 * What every way of signing in has in common: making a handle, finding where to send
 * the browser afterwards, and the rules for when a new sign-in may join an old account.
 */

const NO_GITHUB = "none:";

/** See `users.githubId` for why the column cannot simply be null. */
export const noGithub = () => `${NO_GITHUB}${crypto.randomUUID()}`;
export const hasGithub = (user: Pick<User, "githubId">) => !user.githubId.startsWith(NO_GITHUB);

/** Relative, so dev bounces back through the Vite proxy rather than to :8787. */
export const fail = (reason: string) => `/login?error=${reason}`;

/**
 * The address the browser is at. A provider's callback has to be named exactly, and in
 * dev the Worker hears :8787 while the browser, and its cookies, are on :5173.
 */
export const publicOrigin = (c: Context<App>) =>
  c.env.PUBLIC_ORIGIN?.replace(/\/$/, "") || new URL(c.req.url).origin;

const isHttps = (c: Context<App>) => new URL(c.req.url).protocol === "https:";

/** Long enough to read a provider's consent screen, short enough not to linger. */
const FLOW_MAX_AGE = 600;

/** A cookie that only has to survive one round trip to a provider and back. */
export const putFlowCookie = (c: Context<App>, name: string, value: string) =>
  setCookie(c, name, value, {
    httpOnly: true,
    secure: isHttps(c),
    sameSite: "Lax",
    path: "/",
    maxAge: FLOW_MAX_AGE,
  });

/** Read once and gone, so a callback can never be replayed against the same value. */
export function takeFlowCookie(c: Context<App>, name: string) {
  const value = getCookie(c, name);
  deleteCookie(c, name, { path: "/" });
  return value;
}

/** Set when somebody already signed in asks to add a provider, rather than to sign in. */
export const LINK_COOKIE = "auth_link";

/** Where an MCP consent request is parked while somebody signs in. */
export const RETURN_COOKIE = "mcp_return";

/**
 * Where to go once signed in. An MCP client may have sent them here mid-consent, and
 * that is resumed rather than dropped. Only ever a path on this origin, so it cannot be
 * turned into an open redirect.
 */
export function landing(c: Context<App>) {
  const back = takeFlowCookie(c, RETURN_COOKIE);
  return back?.startsWith("/oauth/authorize") ? back : "/";
}

/**
 * A handle is ours once issued — it is in URLs and friend requests — so a provider's
 * login or an email's local part is only where it starts.
 */
export async function uniqueHandle(database: DB, seed: string) {
  const base =
    seed
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "")
      .slice(0, 30) || "user";

  for (let n = 0; n < 100; n++) {
    const handle = n === 0 ? base : `${base}-${n}`;
    const [taken] = await database
      .select({ id: users.id })
      .from(users)
      .where(eq(users.handle, handle));
    if (!taken) return handle;
  }
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

/**
 * The account that has proved it owns this address, if any. The oldest wins: two
 * GitHub accounts can share a public email, and the first one is the one that has
 * been using it longest.
 */
export async function verifiedOwner(database: DB, email: string) {
  const [owner] = await database
    .select()
    .from(users)
    .where(and(eq(sql`lower(${users.email})`, email), eq(users.emailVerified, true)))
    .orderBy(users.id)
    .limit(1);
  return owner ?? null;
}

/**
 * Whether a new password login on this address would collide with somebody. Either
 * another password already uses it, or an account has proved it owns it — in which
 * case the right move is for that person to sign in and add a password from Settings.
 */
export async function emailTaken(database: DB, email: string, exceptUserId?: number) {
  const [password] = await database
    .select({ userId: passwords.userId })
    .from(passwords)
    .where(
      exceptUserId === undefined
        ? eq(passwords.email, email)
        : and(eq(passwords.email, email), ne(passwords.userId, exceptUserId)),
    );
  if (password) return true;

  const owner = await verifiedOwner(database, email);
  return !!owner && owner.id !== exceptUserId;
}

/** How many ways back in an account has. Removing the last one would lock it for good. */
export async function methodCount(database: DB, user: User) {
  const [password] = await database
    .select({ userId: passwords.userId })
    .from(passwords)
    .where(eq(passwords.userId, user.id));
  return Number(hasGithub(user)) + Number(!!user.googleId) + Number(!!password);
}
