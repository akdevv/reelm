/** cf-typegen can't see secrets on a fresh clone, so declare them by merging. */
interface CloudflareBindings {
  TMDB_API_KEY: string;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  /**
   * Injected at runtime by the OAuth provider wrapping the app, not by wrangler, so
   * cf-typegen never sees it. The import is inline on purpose: a top-level one would
   * make this a module and the interface would stop merging with the generated types.
   */
  OAUTH_PROVIDER: import("@cloudflare/workers-oauth-provider").OAuthHelpers;
}
