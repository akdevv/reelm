/** cf-typegen can't see secrets on a fresh clone, so declare them by merging. */
interface CloudflareBindings {
  TMDB_API_KEY: string;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
}
