import { env } from "cloudflare:test";
import { expect, it, describe, vi } from "vitest";

import { addUser, anon, api, json, reset, sessionKey } from "./helpers";

describe("sessions", () => {
  it("answers null for a signed-out visitor rather than refusing", async () => {
    await reset();
    const res = await anon("/api/auth/me");
    expect(res.status).toBe(200);
    expect(await json(res)).toBeNull();
  });

  it("names the signed-in user, without leaking githubId or email", async () => {
    await reset();
    const me = await json(await api("/api/auth/me"));
    expect(me.handle).toBe("tester");
    expect(Object.keys(me).sort()).toEqual(["avatarUrl", "createdAt", "handle", "id", "name"]);
  });

  it("logout revokes the session row, not just the cookie", async () => {
    await reset();
    expect((await api("/api/auth/logout", { method: "POST" })).status).toBe(200);

    const { results } = await env.DB.prepare("select count(*) as n from session").all<{
      n: number;
    }>();
    expect(results[0].n).toBe(0);
    expect((await api("/api/items")).status).toBe(401);
  });

  it("refuses an expired session", async () => {
    await reset();
    await env.DB.prepare("update session set expires_at = '2020-01-01T00:00:00.000Z'").run();
    expect((await api("/api/items")).status).toBe(401);
  });

  it("signs out only the session used, leaving other devices alone", async () => {
    await reset();
    await addUser("second-device", "other-session");
    await api("/api/auth/logout", { method: "POST" });

    const { results } = await env.DB.prepare("select id from session").all<{ id: string }>();
    expect(results.map((r) => r.id)).toEqual([await sessionKey("other-session")]);
  });
});

it("stores the session hashed, never the cookie itself", async () => {
  await reset();
  const { results } = await env.DB.prepare("select id from session").all<{ id: string }>();
  expect(results[0].id).not.toBe("test-session");
  expect(results[0].id).toBe(await sessionKey("test-session"));
});

it("extends a session that is close to expiring", async () => {
  await reset();
  const soon = new Date(Date.now() + 2 * 86_400_000).toISOString();
  await env.DB.prepare("update session set expires_at = ?").bind(soon).run();

  expect((await api("/api/items")).status).toBe(200);

  const { results } = await env.DB.prepare("select expires_at from session").all<{
    expires_at: string;
  }>();
  // Rolled forward to a fresh 30 days rather than left to run out under daily use.
  expect(Date.parse(results[0].expires_at)).toBeGreaterThan(Date.parse(soon));
});

describe("github callback", () => {
  /** Without the state check, anyone could hand you a code and log you into theirs. */
  it("rejects a callback whose state doesn't match the cookie", async () => {
    await reset();
    const res = await anon("/api/auth/callback?code=abc&state=forged", { redirect: "manual" });
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/login?error=state");

    const { results } = await env.DB.prepare("select count(*) as n from user").all<{ n: number }>();
    expect(results[0].n).toBe(1); // still just the seeded one — no account minted
  });

  it("sends a cancelled login back to the login page", async () => {
    await reset();
    const res = await anon("/api/auth/callback?error=access_denied", { redirect: "manual" });
    expect(res.headers.get("location")).toBe("/login?error=denied");
  });

  it("hands the browser to github with a state cookie it can check later", async () => {
    await reset();
    const res = await anon("/api/auth/github", { redirect: "manual" });
    expect(res.status).toBe(302);

    const location = res.headers.get("location") ?? "";
    expect(location.startsWith("https://github.com/login/oauth/authorize")).toBe(true);

    const state = new URL(location).searchParams.get("state");
    expect(res.headers.get("set-cookie")).toContain(`gh_state=${state}`);
    expect(res.headers.get("set-cookie")).toContain("HttpOnly");
  });
});

/** Everything GitHub answers during a sign-in, so the whole callback can be exercised. */
function stubGithub(profile: Record<string, unknown>) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("login/oauth/access_token")) return Response.json({ access_token: "tok" });
      if (url.includes("api.github.com/user")) return Response.json(profile);
      throw new Error(`unstubbed call: ${url}`);
    }),
  );
}

describe("signing in", () => {
  const callback = (state: string) =>
    anon(`/api/auth/callback?code=abc&state=${state}`, {
      headers: { cookie: `gh_state=${state}` },
      redirect: "manual",
    });

  it("creates the account, the handle and the session on a first sign-in", async () => {
    await reset();
    stubGithub({ id: 99, login: "Newcomer", name: "New Comer", email: null, avatar_url: "a.png" });

    const res = await callback("s1");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/");
    expect(res.headers.get("set-cookie")).toContain("HttpOnly");

    const { results } = await env.DB.prepare(
      "select github_id, handle, name from user where github_id = '99'",
    ).all<{ github_id: string; handle: string; name: string }>();
    // Lowercased from the GitHub login, which is what a profile URL reads.
    expect(results[0].handle).toBe("newcomer");
    expect(results[0].name).toBe("New Comer");
  });

  it("reuses the account on the next sign-in rather than minting a second", async () => {
    await reset();
    stubGithub({ id: 99, login: "Newcomer", name: "New Comer", email: null, avatar_url: "a.png" });
    await callback("s1");
    await callback("s2");

    const { results } = await env.DB.prepare(
      "select count(*) as n from user where github_id = '99'",
    ).all<{ n: number }>();
    expect(results[0].n).toBe(1);
  });

  it("sweeps that user's expired sessions as they sign in", async () => {
    await reset();
    stubGithub({ id: 99, login: "newcomer", name: null, email: null, avatar_url: null });
    await callback("s1");

    const { results: user } = await env.DB.prepare(
      "select id from user where github_id = '99'",
    ).all<{ id: number }>();
    await env.DB.prepare(
      "insert into session (id, user_id, expires_at) values ('stale', ?, '2020-01-01T00:00:00.000Z')",
    )
      .bind(user[0].id)
      .run();

    await callback("s2");

    const { results } = await env.DB.prepare(
      "select count(*) as n from session where id = 'stale'",
    ).all<{ n: number }>();
    expect(results[0].n).toBe(0);
  });

  it("keeps a handle unique when GitHub logins collide", async () => {
    await reset();
    stubGithub({ id: 99, login: "tester", name: null, email: null, avatar_url: null });
    await callback("s1");

    // `tester` is already taken by the seeded user, so the new account is suffixed.
    const { results } = await env.DB.prepare("select handle from user where github_id = '99'").all<{
      handle: string;
    }>();
    expect(results[0].handle).toBe("tester-1");
  });
});
