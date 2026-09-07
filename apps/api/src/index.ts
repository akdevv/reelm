import OAuthProvider from "@cloudflare/workers-oauth-provider";

import app from "@/app";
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
export default new OAuthProvider({
  apiRoute: "/mcp",
  apiHandler: mcp,
  defaultHandler: app,
  authorizeEndpoint: "/oauth/authorize",
  tokenEndpoint: "/oauth/token",
  clientRegistrationEndpoint: "/oauth/register",
});
