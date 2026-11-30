# Todo

Live at `reelm.akdevv.workers.dev`. [deploy.md](./deploy.md) is the runbook.

Everything shipped has been dropped from this file; the git history is the record.

## Now

1. **Deploy the auth and platform branches.** Two new migrations (0006, 0007), optional
   Google and Resend secrets. Steps in deploy.md.

## Later

- **Notifications.** A friend request only reaches you when you open the app. Email now
  exists, so a digest is a template and a cron away.
- **Import reporting.** A show whose episode history cannot be rebuilt is counted as
  `skipped` in `routes/data.ts` even though the item was created.
- **Letterboxd and Trakt import.** Column mapping onto the import route that exists. Only
  worth it if there is history to bring across.
- **Episode dates in bulk.** Ticking a whole season leaves every episode undated; the
  season endpoint accepts a day, but nothing in the web offers one yet.
