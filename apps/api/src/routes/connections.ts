import { Hono } from "hono";
import type { Connection } from "@reelm/shared";

import { viewer } from "@/lib/owner";
import type { App } from "@/lib/session";

/** Apps connected over MCP. Grants live in the OAuth provider's KV, not D1. */
const app = new Hono<App>();

/** `createdAt` has no documented unit; treat small values as seconds. */
const stamp = (value: number | undefined) =>
  new Date((value ?? 0) < 1e12 ? (value ?? 0) * 1000 : (value ?? 0)).toISOString();

app.get("/", async (c) => {
  const me = viewer(c);
  const { items } = await c.env.OAUTH_PROVIDER.listUserGrants(String(me.id));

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

/** Disconnect an app. Revoking deletes the grant and the session token inside it. */
app.delete("/:id", async (c) => {
  const id = c.req.param("id");
  const me = viewer(c);

  // The provider scopes this to the caller, so other users' grant ids do nothing.
  await c.env.OAUTH_PROVIDER.revokeGrant(id, String(me.id));
  return c.json({ disconnected: id });
});

export default app;
