/** cf-typegen can't see secrets on a fresh clone, so declare them by merging. */
interface CloudflareBindings {
  TMDB_API_KEY: string;
  /** Optional: without them the GitHub button is hidden. Email always works. */
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  /** Optional: without them the Google button explains that it is switched off. */
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  /**
   * Where the browser actually is, when that is not where the Worker hears it. Only dev
   * needs it: Vite on :5173 proxies to wrangler on :8787, and Google must be told the
   * :5173 callback because that is the one the cookies belong to.
   */
  PUBLIC_ORIGIN?: string;
  /** Optional: Resend, for password resets and email confirmation. See lib/mail.ts. */
  RESEND_API_KEY?: string;
  /** The sender, e.g. `Reelm <hello@your-domain.com>`, on a domain Resend has verified. */
  MAIL_FROM?: string;
  /** Rate limiters, see lib/limit.ts. Optional so a copy without them still runs. */
  SEARCH_LIMIT?: RateLimit;
  AUTH_LIMIT?: RateLimit;
  REPORT_LIMIT?: RateLimit;
  /**
   * Injected at runtime by the OAuth provider wrapping the app, not by wrangler, so
   * cf-typegen never sees it. The import is inline on purpose: a top-level one would
   * make this a module and the interface would stop merging with the generated types.
   */
  OAUTH_PROVIDER: import("@cloudflare/workers-oauth-provider").OAuthHelpers;
}
