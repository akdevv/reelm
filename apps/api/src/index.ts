import OAuthProvider from "@cloudflare/workers-oauth-provider";

import app from "@/app";
import { db } from "@/db";
import { report } from "@/lib/errors";
import { advanceImports } from "@/lib/import";
import { refreshAiring } from "@/lib/refresh";
import mcp from "@/mcp/handler";

/**
 * The Worker, split by path.
 * `/mcp` is OAuth-protected: the provider checks the token and passes the grant as `ctx.props`.
 * The provider also serves `/oauth/token`, `/oauth/register` and discovery.
 * Everything else (site, API, `/oauth/authorize`) goes to the Hono app.
 */
/** Must match the first cron in wrangler.jsonc. */
const IMPORT_CRON = "* * * * *";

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

  /**
   * Crons from wrangler.jsonc: every minute moves imports along; every 3 hours refreshes air dates.
   */
  async scheduled(controller, env, ctx) {
    if (controller.cron === IMPORT_CRON) {
      ctx.waitUntil(
        advanceImports(db(env.DB), env.TMDB_API_KEY).catch((error) =>
          report("cron", error, { where: "advanceImports" }),
        ),
      );
      return;
    }
    ctx.waitUntil(
      refreshAiring(db(env.DB), env.TMDB_API_KEY)
        .then((keys) => console.log(`refreshed ${keys.length} airing shows`))
        .catch((error) => report("cron", error, { where: "refreshAiring" })),
    );
  },
} satisfies ExportedHandler<CloudflareBindings>;
