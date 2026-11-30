import { Hono } from "hono";

import { db } from "@/db";
import { LINK_COOKIE, fail, landing, putFlowCookie, takeFlowCookie } from "@/lib/login";
import { startSession, type App } from "@/lib/session";
import { linkTo, signInWith } from "@/routes/auth/identity";

const app = new Hono<App>();

const AUTHORIZE = "https://github.com/login/oauth/authorize";
const TOKEN = "https://github.com/login/oauth/access_token";
const PROFILE = "https://api.github.com/user";

const STATE = "gh_state";

interface GithubUser {
  id: number;
  login: string;
  name: string | null;
  email: string | null;
  avatar_url: string | null;
}

/** `?link=1` from Settings adds GitHub to the signed-in account instead of signing in. */
app.get("/github", (c) => {
  if (!c.env.GITHUB_CLIENT_ID || !c.env.GITHUB_CLIENT_SECRET) return c.redirect(fail("github-off"));
  const state = crypto.randomUUID();
  putFlowCookie(c, STATE, state);
  if (c.req.query("link") && c.get("user")) putFlowCookie(c, LINK_COOKIE, "github");

  const url = new URL(AUTHORIZE);
  url.searchParams.set("client_id", c.env.GITHUB_CLIENT_ID);
  url.searchParams.set("state", state);
  url.searchParams.set("scope", "read:user");
  return c.redirect(url.toString());
});

/**
 * At `/callback` rather than `/github/callback`: it is the address registered on the
 * GitHub OAuth app, and a GitHub app holds exactly one.
 */
app.get("/callback", async (c) => {
  const { code, state, error } = c.req.query();
  const expected = takeFlowCookie(c, STATE);
  const linking = takeFlowCookie(c, LINK_COOKIE) === "github" ? c.get("user") : null;

  // "You cancelled" is not an error worth a stack trace.
  if (error) {
    if (linking) return c.redirect("/settings");
    return c.redirect(fail(error === "access_denied" ? "denied" : "github"));
  }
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
  const identity = {
    provider: "github" as const,
    id: String(profile.id),
    email: profile.email,
    // The only address GitHub puts on a profile is one it has already verified.
    emailVerified: !!profile.email,
    name: profile.name,
    avatarUrl: profile.avatar_url,
    handleSeed: profile.login,
  };

  if (linking) {
    const outcome = await linkTo(database, linking, identity);
    return c.redirect(outcome === "taken" ? "/settings?error=github-taken" : "/settings");
  }

  const result = await signInWith(database, identity);
  if ("error" in result) return c.redirect(fail(result.error));

  await startSession(c, database, result.user.id);
  return c.redirect(landing(c));
});

export default app;
