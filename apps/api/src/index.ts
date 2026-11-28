import OAuthProvider from "@cloudflare/workers-oauth-provider";

import app from "@/app";
import { db } from "@/db";
import { report } from "@/lib/errors";
import { refreshAiring } from "@/lib/refresh";
import mcp from "@/mcp/handler";

/**
 * The Worker. Three things behind one origin, and the split is by path.
 *
 * `/mcp` is an OAuth-protected resource: the provider checks the bearer token, decrypts
 * the grant, and hands the handler `ctx.props`. `/oauth/token` and `/oauth/register` it
 * answers itself, along with both discovery documents, which is what lets a client the
 * archive has never seen register and connect without anybody issuing a key by hand.
 *
 * Everything else — the site, the API, and the one consent screen at `/oauth/authorize`
 * that the provider deliberately does not own — falls through to the Hono app.
 *
 * Writing this by hand was the alternative. OAuth is not the place to save a dependency.
 */
const provider = new OAuthProvider({
  apiRoute: "/mcp",
  apiHandler: mcp,
  defaultHandler: app,
  authorizeEndpoint: "/oauth/authorize",
  tokenEndpoint: "/oauth/token",
  clientRegistrationEndpoint: "/oauth/register",
});

export default {
  fetch: (request, env, ctx) => provider.fetch(request, env, ctx),

  /** The cron in wrangler.jsonc: keeps air dates fresh for shows in progress. */
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(
      refreshAiring(db(env.DB), env.TMDB_API_KEY)
        .then((keys) => console.log(`refreshed ${keys.length} airing shows`))
        .catch((error) => report("cron", error, { where: "refreshAiring" })),
    );
  },
} satisfies ExportedHandler<CloudflareBindings>;
