/** cf-typegen can't see secrets on a fresh clone, so they're declared here. */
interface CloudflareBindings {
  TMDB_API_KEY: string;
  /** `openssl rand -base64 32` */
  BETTER_AUTH_SECRET: string;
  /** Optional: without them, Google sign-in is off. */
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  /**
   * The browser's origin, when the Worker hears a different one. Dev only: Vite on :5173 proxies to :8787.
   */
  PUBLIC_ORIGIN?: string;
  /** Optional: without it, no email is sent. See lib/mail.ts. */
  RESEND_API_KEY?: string;
  /** e.g. `Reelm <hello@your-domain.com>`, on a domain verified in Resend. */
  MAIL_FROM?: string;
  /** Test only: the end-to-end tests point these at a fake (tests/e2e/fake-upstream.mjs). */
  RESEND_URL?: string;
  TMDB_URL?: string;
  /** Optional, so a copy without them still runs. See lib/limit.ts. */
  SEARCH_LIMIT?: RateLimit;
  AUTH_LIMIT?: RateLimit;
  REPORT_LIMIT?: RateLimit;
  /**
   * Added at runtime by the OAuth provider, so cf-typegen can't see it.
   * The inline import keeps this file a global declaration that merges with the generated types.
   */
  OAUTH_PROVIDER: import("@cloudflare/workers-oauth-provider").OAuthHelpers;
}
