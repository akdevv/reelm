import { Hono } from "hono";
import type { Connection } from "@reelm/shared";

import { viewer } from "@/lib/owner";
import type { App } from "@/lib/session";

/**
 * Which apps you have connected over MCP, and how to cut one off.
 *
 * Grants live in the OAuth provider's KV store rather than in D1, so there is no table
 * behind this — a grant plus the client that holds it is the whole record. Names and
 * logos come from what the client registered, which is why an app that registered
 * nothing shows a stand-in rather than a raw id.
 */
const app = new Hono<App>();

/** `createdAt` is documented as a number without a unit; seconds are the smaller one. */
const stamp = (value: number | undefined) =>
  new Date((value ?? 0) < 1e12 ? (value ?? 0) * 1000 : (value ?? 0)).toISOString();

app.get("/", async (c) => {
  const me = viewer(c);
  const { items } = await c.env.OAUTH_PROVIDER.listUserGrants(String(me.id));

  // One lookup per grant. A person has a handful of these, not a page of them.
  const rows = await Promise.all(
    items.map(async (grant): Promise<Connection> => {
      const client = await c.env.OAUTH_PROVIDER.lookupClient(grant.clientId).catch(() => null);
      return {
        id: grant.id,
        clientId: grant.clientId,
        name: client?.clientName?.trim() || "Unnamed app",
        logoUri: client?.logoUri ?? null,
        clientUri: client?.clientUri ?? null,
        connectedAt: stamp(grant.createdAt),
      };
    }),
  );

  rows.sort((a, b) => b.connectedAt.localeCompare(a.connectedAt));
  return c.json(rows);
});

/**
 * Cut one off. Revoking destroys the grant and everything encrypted inside it, including
 * the session the client was acting through — the token was never handed to the client,
 * so once the grant is gone that session is unreachable by anyone. The row itself stays
 * until it expires, unused.
 */
app.delete("/:id", async (c) => {
  const id = c.req.param("id");
  const me = viewer(c);

  // Scoped to the caller by the provider, so somebody else's grant id revokes nothing.
  await c.env.OAUTH_PROVIDER.revokeGrant(id, String(me.id));
  return c.json({ disconnected: id });
});

export default app;
