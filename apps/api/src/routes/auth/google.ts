import { Hono } from "hono";

import { db } from "@/db";
import {
  LINK_COOKIE,
  fail,
  landing,
  publicOrigin,
  putFlowCookie,
  takeFlowCookie,
} from "@/lib/login";
import { startSession, type App } from "@/lib/session";
import { linkTo, signInWith } from "@/routes/auth/identity";

/**
 * Sign in with Google: OpenID Connect's authorization-code flow, with PKCE.
 *
 * No library. The whole exchange is two redirects and one POST, and the ID token is
 * read without checking its signature — which the spec allows when the token came
 * straight from Google's token endpoint over TLS, as it does here, rather than through
 * the browser. `aud`, `iss` and `exp` are still checked, because they are cheap.
 */
const app = new Hono<App>();

const AUTHORIZE = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = "https://oauth2.googleapis.com/token";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

const STATE = "google_state";
const VERIFIER = "google_verifier";

interface GoogleClaims {
  iss: string;
  aud: string;
  exp: number;
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

const callbackUrl = (origin: string) => `${origin}/api/auth/google/callback`;

/** The middle of a JWT, as an object. Null for anything that is not one. */
function claims(idToken: string) {
  const payload = idToken.split(".")[1];
  if (!payload) return null;
  try {
    const padded = payload.replace(/-/g, "+").replace(/_/g, "/");
    const text = new TextDecoder().decode(Uint8Array.from(atob(padded), (ch) => ch.charCodeAt(0)));
    return JSON.parse(text) as GoogleClaims;
  } catch {
    return null;
  }
}

/** `?link=1` from Settings adds Google to the signed-in account instead of signing in. */
app.get("/google", async (c) => {
  if (!c.env.GOOGLE_CLIENT_ID || !c.env.GOOGLE_CLIENT_SECRET) return c.redirect(fail("google-off"));

  const state = crypto.randomUUID();
  // PKCE: the code is useless to anyone who intercepts it without this.
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = base64url(
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))),
  );

  putFlowCookie(c, STATE, state);
  putFlowCookie(c, VERIFIER, verifier);
  if (c.req.query("link") && c.get("user")) putFlowCookie(c, LINK_COOKIE, "google");

  const url = new URL(AUTHORIZE);
  url.searchParams.set("client_id", c.env.GOOGLE_CLIENT_ID);
  url.searchParams.set("redirect_uri", callbackUrl(publicOrigin(c)));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  // Otherwise a browser signed into one Google account is never asked which one.
  url.searchParams.set("prompt", "select_account");
  return c.redirect(url.toString());
});

app.get("/google/callback", async (c) => {
  const { code, state, error } = c.req.query();
  const expected = takeFlowCookie(c, STATE);
  const verifier = takeFlowCookie(c, VERIFIER);
  const linking = takeFlowCookie(c, LINK_COOKIE) === "google" ? c.get("user") : null;

  if (error) {
    if (linking) return c.redirect("/settings");
    return c.redirect(fail(error === "access_denied" ? "denied" : "google"));
  }
  if (!code || !state || !expected || state !== expected || !verifier)
    return c.redirect(fail("state"));
  if (!c.env.GOOGLE_CLIENT_ID || !c.env.GOOGLE_CLIENT_SECRET) return c.redirect(fail("google-off"));

  const tokenRes = await fetch(TOKEN, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams({
      code,
      client_id: c.env.GOOGLE_CLIENT_ID,
      client_secret: c.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: callbackUrl(publicOrigin(c)),
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
  }).catch(() => null);

  const token = tokenRes?.ok
    ? ((await tokenRes.json().catch(() => null)) as { id_token?: string } | null)
    : null;
  const profile = token?.id_token ? claims(token.id_token) : null;

  if (
    !profile?.sub ||
    profile.aud !== c.env.GOOGLE_CLIENT_ID ||
    !ISSUERS.includes(profile.iss) ||
    profile.exp * 1000 < Date.now()
  )
    return c.redirect(fail("google"));

  const database = db(c.env.DB);
  const identity = {
    provider: "google" as const,
    id: profile.sub,
    email: profile.email ?? null,
    emailVerified: profile.email_verified === true,
    name: profile.name ?? null,
    avatarUrl: profile.picture ?? null,
    handleSeed: (profile.email ?? "").split("@")[0] || profile.name || "user",
  };

  if (linking) {
    const outcome = await linkTo(database, linking, identity);
    return c.redirect(outcome === "taken" ? "/settings?error=google-taken" : "/settings");
  }

  const result = await signInWith(database, identity);
  if ("error" in result) return c.redirect(fail(result.error));

  await startSession(c, database, result.user.id);
  return c.redirect(landing(c));
});

export default app;
