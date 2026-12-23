import { SELF, env } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";

import { addUser, anon, api, get, reset, seed, SESSION } from "./helpers";

beforeEach(reset);

/** The wiring, not the tools: the OAuth provider must guard /mcp and nothing else. */
describe("mcp endpoint", () => {
  it("refuses an unauthenticated call, and says where to authenticate", async () => {
    const res = await anon("/mcp", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
    });

    expect(res.status).toBe(401);
    // Clients need this header to find how to authorize.
    expect(res.headers.get("www-authenticate")).toContain("resource_metadata=");
  });

  it("publishes both discovery documents", async () => {
    const resource = await anon("/.well-known/oauth-protected-resource");
    expect(resource.status).toBe(200);
    expect(
      (await resource.json<{ authorization_servers: string[] }>()).authorization_servers,
    ).toHaveLength(1);

    const server = await anon("/.well-known/oauth-authorization-server");
    const body = await server.json<{ registration_endpoint: string; token_endpoint: string }>();
    expect(body.registration_endpoint).toContain("/oauth/register");
    expect(body.token_endpoint).toContain("/oauth/token");
  });

  it("sends an unauthenticated consent request to sign in first", async () => {
    // Manual, so we see this route's redirect and not where it ends.
    const res = await anon(
      "/oauth/authorize?response_type=code&client_id=x&redirect_uri=https%3A%2F%2Fexample.com",
      { redirect: "manual" },
    );
    expect(res.status).toBe(302);
    // The request is kept in `next` through the sign-in detour.
    const location = new URL(res.headers.get("location")!, "http://test");
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("next")).toMatch(/^\/oauth\/authorize\?response_type=code/);
  });

  /** Regression: the consent screen once saw everyone as signed out and looped through login. */
  it("shows the consent screen to somebody already signed in", async () => {
    await seed([{ tmdbKey: "movie:550", type: "film", title: "Fight Club" }]);

    const client = await SELF.fetch("http://test/oauth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        client_name: "Test Client",
        redirect_uris: ["https://example.com/callback"],
        token_endpoint_auth_method: "none",
        grant_types: ["authorization_code"],
        response_types: ["code"],
      }),
    });
    const { client_id } = await client.json<{ client_id: string }>();

    const res = await api(
      `/oauth/authorize?response_type=code&client_id=${client_id}` +
        "&redirect_uri=https%3A%2F%2Fexample.com%2Fcallback" +
        "&code_challenge=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa&code_challenge_method=S256",
      { redirect: "manual" },
    );

    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("Test Client");
    expect(html).toContain("Allow");
  });

  it("draws the logo of an AI app it knows, and an initial for one it doesn't", async () => {
    await seed([]);
    const consent = async (client_name: string) => {
      const client = await SELF.fetch("http://test/oauth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          client_name,
          redirect_uris: ["https://example.com/callback"],
          token_endpoint_auth_method: "none",
        }),
      });
      const { client_id } = await client.json<{ client_id: string }>();
      const res = await api(
        `/oauth/authorize?response_type=code&client_id=${client_id}` +
          "&redirect_uri=https%3A%2F%2Fexample.com%2Fcallback" +
          "&code_challenge=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa&code_challenge_method=S256",
        { redirect: "manual" },
      );
      return /<span class="tile">(.*?)<\/span>/s.exec(await res.text())?.[1];
    };
    for (const name of ["ChatGPT", "Claude", "Gemini", "Grok", "Mistral", "DeepSeek"])
      expect(await consent(name), name).toMatch(/^<svg/);
    expect(await consent("Zebra")).toBe("Z");
  });

  it("still hands everything else to the app", async () => {
    expect((await SELF.fetch("http://test/health")).status).toBe(200);
  });
});

/** Grants live in KV, so these run a real authorization instead of using fixtures. */
describe("connections", () => {
  const approve = async (name: string) => {
    const reg = await SELF.fetch("http://test/oauth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        client_name: name,
        redirect_uris: ["https://example.com/cb"],
        token_endpoint_auth_method: "none",
        grant_types: ["authorization_code"],
        response_types: ["code"],
      }),
    });
    const { client_id } = await reg.json<{ client_id: string }>();

    const consent = await api(
      `/oauth/authorize?response_type=code&client_id=${client_id}` +
        "&redirect_uri=https%3A%2F%2Fexample.com%2Fcb" +
        "&code_challenge=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa&code_challenge_method=S256",
      { redirect: "manual" },
    );
    const state = /name="state" value="([^"]+)"/.exec(await consent.text())?.[1];

    const form = new FormData();
    form.set("state", state!);
    form.set("decision", "allow");
    await api("/oauth/authorize", { method: "POST", body: form, redirect: "manual" });
  };

  beforeEach(async () => {
    await seed([{ tmdbKey: "movie:550", type: "film", title: "Fight Club" }]);
  });

  it("lists what you approved, and forgets it when you disconnect", async () => {
    expect(await get("/api/connections")).toEqual([]);

    await approve("Claude");
    const rows = await get("/api/connections");
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe("Claude");

    await api(`/api/connections/${rows[0].id}`, { method: "DELETE" });
    expect(await get("/api/connections")).toEqual([]);
  });

  it("deleting the account revokes every grant, not just the session behind it", async () => {
    await approve("Claude");
    await approve("Cursor");
    const { id } = (await env.DB.prepare("select id from user where handle = 'tester'").first<{
      id: string;
    }>())!;
    const grants = async () => (await env.OAUTH_KV.list({ prefix: `grant:${id}:` })).keys.length;
    expect(await grants()).toBe(2);

    const res = await api("/api/auth/delete-user", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "http://test" },
      body: "{}",
    });
    expect(res.status).toBe(200);
    expect(await env.DB.prepare("select id from user where id = ?").bind(id).first()).toBeNull();
    expect(await grants()).toBe(0);
  });

  it("names a client that registered without one, rather than showing its id", async () => {
    await approve("");
    const rows = await get("/api/connections");
    expect(rows[0].name).toBe("Unnamed app");
  });

  it("refuses a signed-out reader", async () => {
    expect((await anon("/api/connections")).status).toBe(401);
  });

  /** Connections are private, even between friends, and `?user=` doesn't change that. */
  it("never shows one account another's connections", async () => {
    const ada = await addUser("ada", "ada-session");
    await approve("Claude");

    // Friends both ways: the most open case.
    const { results } = await env.DB.prepare("select id from user where handle = 'tester'").all<{
      id: string;
    }>();
    const me = results[0].id;
    await env.DB.prepare(
      "insert into friendship (user_a, user_b, status, requested_by) values (?, ?, 'accepted', ?)",
    )
      .bind(...[me, ada].sort(), me)
      .run();

    const hers = await SELF.fetch("http://test/api/connections", {
      headers: { authorization: "Bearer ada-session" },
    });
    expect(await hers.json()).toEqual([]);

    const named = await SELF.fetch("http://test/api/connections?user=ada", {
      headers: { authorization: `Bearer ${SESSION}` },
    });
    const rows = await named.json<{ name: string }[]>();
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe("Claude");
  });
});
