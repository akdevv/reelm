import { env } from "cloudflare:test";
import { describe, expect, it, vi } from "vitest";

import { addUser, anon, api, json, reset } from "./helpers";

const ROW = (sql: string, ...binds: unknown[]) =>
  env.DB.prepare(sql)
    .bind(...binds)
    .first<Record<string, any>>();
const COUNT = async (sql: string, ...binds: unknown[]) =>
  Number((await ROW(sql, ...binds))?.n ?? 0);

const sendJson = (path: string, method: string, body: unknown, signedIn = false) =>
  (signedIn ? api : anon)(path, {
    method,
    headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7" },
    body: JSON.stringify(body),
  });

/** The session cookie a response set, ready to send back. */
const sid = (res: Response) => /sid=([^;]+)/.exec(res.headers.get("set-cookie") ?? "")?.[1];

/** A Google ID token. Unsigned is fine: the callback trusts the TLS hop, not a signature. */
function idToken(claims: Record<string, unknown>) {
  const part = (o: unknown) =>
    btoa(JSON.stringify(o)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${part({ alg: "RS256" })}.${part({
    iss: "https://accounts.google.com",
    aud: "google-client",
    exp: Math.floor(Date.now() / 1000) + 600,
    ...claims,
  })}.sig`;
}

function stubGoogle(claims: Record<string, unknown>) {
  const calls: { url: string; body: string }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, body: String(init?.body ?? "") });
      if (url.startsWith("https://oauth2.googleapis.com/token"))
        return Response.json({ id_token: idToken(claims) });
      throw new Error(`unstubbed call: ${url}`);
    }),
  );
  return calls;
}

const googleCallback = (state = "g1", cookie = "") =>
  anon(`/api/auth/google/callback?code=abc&state=${state}`, {
    headers: { cookie: `google_state=${state}; google_verifier=v-${state}; ${cookie}` },
    redirect: "manual",
  });

describe("google", () => {
  it("starts with state and a PKCE challenge, and remembers the verifier", async () => {
    await reset();
    const res = await anon("/api/auth/google", { redirect: "manual" });
    expect(res.status).toBe(302);

    const url = new URL(res.headers.get("location") ?? "");
    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("redirect_uri")).toBe("http://test/api/auth/google/callback");

    const cookies = res.headers.get("set-cookie") ?? "";
    expect(cookies).toContain(`google_state=${url.searchParams.get("state")}`);
    expect(cookies).toContain("google_verifier=");
  });

  it("refuses a callback whose state doesn't match", async () => {
    await reset();
    const res = await anon("/api/auth/google/callback?code=abc&state=forged", {
      headers: { cookie: "google_state=real; google_verifier=v" },
      redirect: "manual",
    });
    expect(res.headers.get("location")).toBe("/login?error=state");
  });

  it("creates an account on a first sign-in, sending the PKCE verifier", async () => {
    await reset();
    const calls = stubGoogle({
      sub: "g-1",
      email: "Ana@Example.com",
      email_verified: true,
      name: "Ana",
    });

    const res = await googleCallback();
    expect(res.headers.get("location")).toBe("/");
    expect(sid(res)).toBeTruthy();
    expect(calls[0].body).toContain("code_verifier=v-g1");

    const user = await ROW("select * from user where google_id = 'g-1'");
    expect(user?.handle).toBe("ana");
    expect(user?.email_verified).toBe(1);
    expect(user?.github_id).toMatch(/^none:/);
  });

  it("joins an existing account that has verified the same email", async () => {
    await reset();
    const id = await addUser("octo", "octo-session");
    await env.DB.prepare(
      "update user set email = 'ana@example.com', email_verified = 1 where id = ?",
    )
      .bind(id)
      .run();
    stubGoogle({ sub: "g-1", email: "ana@example.com", email_verified: true });

    await googleCallback();

    expect(await COUNT("select count(*) as n from user where google_id = 'g-1'")).toBe(1);
    expect((await ROW("select id from user where google_id = 'g-1'"))?.id).toBe(id);
  });

  it("refuses to join an address that only an unproven password claims", async () => {
    await reset();
    await sendJson("/api/auth/signup", "POST", {
      email: "ana@example.com",
      password: "squatter-pass",
    });
    stubGoogle({ sub: "g-1", email: "ana@example.com", email_verified: true });

    const res = await googleCallback();
    expect(res.headers.get("location")).toBe("/login?error=email-password");
    expect(await COUNT("select count(*) as n from user where google_id = 'g-1'")).toBe(0);
  });

  it("does not join on an email Google has not verified", async () => {
    await reset();
    const id = await addUser("octo", "octo-session");
    await env.DB.prepare(
      "update user set email = 'ana@example.com', email_verified = 1 where id = ?",
    )
      .bind(id)
      .run();
    stubGoogle({ sub: "g-1", email: "ana@example.com", email_verified: false });

    await googleCallback();
    expect((await ROW("select id from user where google_id = 'g-1'"))?.id).not.toBe(id);
  });

  it("rejects an ID token minted for another app", async () => {
    await reset();
    stubGoogle({ sub: "g-1", aud: "someone-else" });
    const res = await googleCallback();
    expect(res.headers.get("location")).toBe("/login?error=google");
  });

  it("links to the signed-in account from Settings", async () => {
    await reset();
    stubGoogle({ sub: "g-9", email: "t@example.com", email_verified: true });

    const res = await api(`/api/auth/google/callback?code=abc&state=g1`, {
      headers: {
        cookie: "sid=test-session; google_state=g1; google_verifier=v; auth_link=google",
      },
      redirect: "manual",
    });
    expect(res.headers.get("location")).toBe("/settings");
    expect((await ROW("select handle from user where google_id = 'g-9'"))?.handle).toBe("tester");
  });

  it("won't link a Google account that already belongs to someone else", async () => {
    await reset();
    const other = await addUser("other", "other-session");
    await env.DB.prepare("update user set google_id = 'g-9' where id = ?").bind(other).run();
    stubGoogle({ sub: "g-9" });

    const res = await api(`/api/auth/google/callback?code=abc&state=g1`, {
      headers: {
        cookie: "sid=test-session; google_state=g1; google_verifier=v; auth_link=google",
      },
      redirect: "manual",
    });
    expect(res.headers.get("location")).toBe("/settings?error=google-taken");
  });

  it("resumes a parked MCP consent request after signing in", async () => {
    await reset();
    stubGoogle({ sub: "g-1" });
    const res = await googleCallback("g1", "mcp_return=%2Foauth%2Fauthorize%3Fclient_id%3Dx");
    expect(res.headers.get("location")).toBe("/oauth/authorize?client_id=x");
  });
});

describe("email and password", () => {
  it("signs up, stores only a hash, and signs you in", async () => {
    await reset();
    const res = await sendJson("/api/auth/signup", "POST", {
      email: " New@Example.com ",
      password: "correct horse",
      name: "Newcomer",
    });
    expect(res.status).toBe(201);
    expect(await json(res)).toEqual({ redirect: "/" });

    const me = await json(await anon("/api/auth/me", { headers: { cookie: `sid=${sid(res)}` } }));
    expect(me.handle).toBe("new");
    expect(me.name).toBe("Newcomer");

    const row = await ROW("select email, hash from password");
    expect(row?.email).toBe("new@example.com");
    expect(row?.hash).toMatch(/^pbkdf2-sha256\$100000\$/);
    expect(row?.hash).not.toContain("correct horse");
  });

  it("refuses a short password and a malformed email", async () => {
    await reset();
    expect(
      (await sendJson("/api/auth/signup", "POST", { email: "a@b.co", password: "short" })).status,
    ).toBe(400);
    expect(
      (await sendJson("/api/auth/signup", "POST", { email: "nope", password: "long enough" }))
        .status,
    ).toBe(400);
  });

  it("refuses a second sign-up on the same email", async () => {
    await reset();
    await sendJson("/api/auth/signup", "POST", { email: "a@b.co", password: "long enough" });
    const res = await sendJson("/api/auth/signup", "POST", {
      email: "A@B.co",
      password: "other password",
    });
    expect(res.status).toBe(409);
  });

  it("refuses a sign-up on an email a GitHub account has verified", async () => {
    await reset();
    await env.DB.prepare("update user set email = 'a@b.co', email_verified = 1").run();
    const res = await sendJson("/api/auth/signup", "POST", {
      email: "a@b.co",
      password: "long enough",
    });
    expect(res.status).toBe(409);
  });

  it("signs in with the right password and not the wrong one", async () => {
    await reset();
    await sendJson("/api/auth/signup", "POST", { email: "a@b.co", password: "long enough" });

    const wrong = await sendJson("/api/auth/login", "POST", { email: "a@b.co", password: "nope" });
    expect(wrong.status).toBe(401);
    expect(sid(wrong)).toBeUndefined();

    const right = await sendJson("/api/auth/login", "POST", {
      email: "A@b.co",
      password: "long enough",
    });
    expect(right.status).toBe(200);
    expect(sid(right)).toBeTruthy();
  });

  it("answers an unknown email exactly like a wrong password", async () => {
    await reset();
    const res = await sendJson("/api/auth/login", "POST", {
      email: "ghost@b.co",
      password: "whatever1",
    });
    expect(res.status).toBe(401);
    expect((await json(res)).error).toBe("That email and password don't match.");
  });

  it("slows down after ten failures on one address", async () => {
    await reset();
    await sendJson("/api/auth/signup", "POST", { email: "a@b.co", password: "long enough" });
    for (let i = 0; i < 10; i++)
      await sendJson("/api/auth/login", "POST", { email: "a@b.co", password: `wrong-${i}` });

    // Even the right password is turned away until the window passes.
    const res = await sendJson("/api/auth/login", "POST", {
      email: "a@b.co",
      password: "long enough",
    });
    expect(res.status).toBe(429);
  });

  it("only accepts JSON, so another site's form can't sign you in", async () => {
    await reset();
    const res = await anon("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: JSON.stringify({ email: "a@b.co", password: "long enough" }),
    });
    expect(res.status).toBe(415);
  });
});

describe("managing sign-in methods", () => {
  it("lists what the account can sign in with", async () => {
    await reset();
    const methods = await json(await api("/api/auth/methods"));
    expect(methods).toEqual({ github: true, google: false, password: null });
  });

  it("adds a password to a GitHub account, then needs it to change it", async () => {
    await reset();
    const set = await sendJson(
      "/api/auth/password",
      "PUT",
      { email: "t@example.com", password: "first password" },
      true,
    );
    expect(set.status).toBe(200);
    expect((await json(await api("/api/auth/methods"))).password).toEqual({
      email: "t@example.com",
      verified: false,
    });

    const without = await sendJson(
      "/api/auth/password",
      "PUT",
      { password: "second password" },
      true,
    );
    expect(without.status).toBe(403);

    const withIt = await sendJson(
      "/api/auth/password",
      "PUT",
      { current: "first password", password: "second password" },
      true,
    );
    expect(withIt.status).toBe(200);

    const login = await sendJson("/api/auth/login", "POST", {
      email: "t@example.com",
      password: "second password",
    });
    expect(login.status).toBe(200);
  });

  it("won't remove the last way in", async () => {
    await reset();
    const res = await api("/api/auth/github", { method: "DELETE" });
    expect(res.status).toBe(400);
    expect((await json(await api("/api/auth/methods"))).github).toBe(true);
  });

  it("disconnects GitHub once a password can take its place", async () => {
    await reset();
    await sendJson(
      "/api/auth/password",
      "PUT",
      { email: "t@example.com", password: "a password" },
      true,
    );
    expect((await api("/api/auth/github", { method: "DELETE" })).status).toBe(200);
    expect(await json(await api("/api/auth/methods"))).toEqual({
      github: false,
      google: false,
      password: { email: "t@example.com", verified: false },
    });
  });
});
