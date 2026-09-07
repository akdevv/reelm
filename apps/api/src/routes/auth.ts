import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";

import { db, type DB } from "@/db";
import { publicUser, endSession, startSession, type App } from "@/lib/session";
import { RETURN_COOKIE } from "@/routes/oauth";
import { users } from "@/schema";

const app = new Hono<App>();

const AUTHORIZE = "https://github.com/login/oauth/authorize";
const TOKEN = "https://github.com/login/oauth/access_token";
const PROFILE = "https://api.github.com/user";

const STATE = "gh_state";
/** Long enough to read GitHub's consent screen, short enough not to linger. */
const STATE_MAX_AGE = 600;

/** Relative, so dev bounces back through the Vite proxy rather than to :8787. */
const fail = (reason: string) => `/login?error=${reason}`;

interface GithubUser {
  id: number;
  login: string;
  name: string | null;
  email: string | null;
  avatar_url: string | null;
}

/**
 * A GitHub login can be renamed or reused, so the handle is only a starting point —
 * `github_id` is what identifies an account for good.
 */
async function uniqueHandle(database: DB, login: string) {
  const base =
    login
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

app.get("/github", (c) => {
  const state = crypto.randomUUID();
  setCookie(c, STATE, state, {
    httpOnly: true,
    secure: new URL(c.req.url).protocol === "https:",
    sameSite: "Lax",
    path: "/",
    maxAge: STATE_MAX_AGE,
  });

  const url = new URL(AUTHORIZE);
  url.searchParams.set("client_id", c.env.GITHUB_CLIENT_ID);
  url.searchParams.set("state", state);
  url.searchParams.set("scope", "read:user");
  return c.redirect(url.toString());
});

app.get("/callback", async (c) => {
  const { code, state, error } = c.req.query();
  const expected = getCookie(c, STATE);
  deleteCookie(c, STATE, { path: "/" });

  // "You cancelled" is not an error worth a stack trace.
  if (error) return c.redirect(fail(error === "access_denied" ? "denied" : "github"));
  // Without this check anyone could hand you a code and log you into their account.
  if (!code || !state || !expected || state !== expected) return c.redirect(fail("state"));

  const tokenRes = await fetch(TOKEN, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      client_id: c.env.GITHUB_CLIENT_ID,
      client_secret: c.env.GITHUB_CLIENT_SECRET,
      code,
    }),
  }).catch(() => null);

  const token = tokenRes?.ok
    ? ((await tokenRes.json().catch(() => null)) as { access_token?: string } | null)
    : null;
  if (!token?.access_token) return c.redirect(fail("github"));

  // GitHub rejects requests without a User-Agent.
  const profileRes = await fetch(PROFILE, {
    headers: {
      authorization: `Bearer ${token.access_token}`,
      accept: "application/vnd.github+json",
      "user-agent": "reelm",
    },
  }).catch(() => null);

  const profile = profileRes?.ok ? ((await profileRes.json()) as GithubUser) : null;
  if (!profile) return c.redirect(fail("github"));

  const database = db(c.env.DB);
  const githubId = String(profile.id);
  const [existing] = await database.select().from(users).where(eq(users.githubId, githubId));

  // Name and avatar follow GitHub; the handle is ours once it's issued, because it's
  // in URLs and, later, in friend requests.
  const user =
    existing ??
    (
      await database
        .insert(users)
        .values({
          githubId,
          handle: await uniqueHandle(database, profile.login),
          name: profile.name,
          email: profile.email,
          avatarUrl: profile.avatar_url,
        })
        .returning()
    )[0];

  if (existing) {
    await database
      .update(users)
      .set({ name: profile.name, avatarUrl: profile.avatar_url })
      .where(eq(users.id, existing.id));
  }

  await startSession(c, database, user.id);

  // An MCP client sent them to the consent screen and they were signed out. Resume it
  // rather than dropping them on the home page with nothing explaining the detour.
  // Only ever a path on this origin, so it cannot be turned into an open redirect.
  const back = getCookie(c, RETURN_COOKIE);
  deleteCookie(c, RETURN_COOKIE, { path: "/" });
  return c.redirect(back?.startsWith("/oauth/authorize") ? back : "/");
});

app.get("/me", (c) => {
  const user = c.get("user");
  return c.json(user ? publicUser(user) : null);
});

app.post("/logout", async (c) => {
  await endSession(c, db(c.env.DB));
  return c.json({ ok: true });
});

export default app;
