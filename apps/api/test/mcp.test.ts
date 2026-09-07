import { SELF } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";

import { api, anon, reset, seed } from "./helpers";

beforeEach(reset);

/**
 * The wiring, not the tools. What matters here is that the OAuth provider sits in front
 * of /mcp and behind everything else — a mistake either way is silent until a client
 * tries to connect, and then it fails as HTML where JSON belonged.
 */
describe("mcp endpoint", () => {
  it("refuses an unauthenticated call, and says where to authenticate", async () => {
    const res = await anon("/mcp", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
    });

    expect(res.status).toBe(401);
    // Without this header a client cannot discover how to authorise, so it just fails.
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
    // Dynamic registration is what lets a client connect without anybody issuing a key.
    expect(body.registration_endpoint).toContain("/oauth/register");
    expect(body.token_endpoint).toContain("/oauth/token");
  });

  it("sends an unauthenticated consent request to sign in first", async () => {
    // Manual, or the harness follows the redirect all the way to GitHub and the status
    // that comes back is the end of that chain rather than this route's answer.
    const res = await anon(
      "/oauth/authorize?response_type=code&client_id=x&redirect_uri=https%3A%2F%2Fexample.com",
      { redirect: "manual" },
    );
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/api/auth/github");
    // Parked so the client's request survives the detour through GitHub.
    expect(res.headers.get("set-cookie")).toContain("mcp_return=");
  });

  /**
   * The regression that shipped: the session middleware ran on /api/* only, so this
   * route read every visitor as signed out and bounced them to GitHub, which bounced
   * them back, until GitHub started refusing. The signed-out test above passes either
   * way — only a signed-in one can tell the difference.
   */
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

  it("still hands everything else to the app", async () => {
    expect((await SELF.fetch("http://test/health")).status).toBe(200);
  });
});
