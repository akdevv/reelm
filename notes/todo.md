# Todo

Live at `reelm.akdevv.workers.dev`. [deploy.md](./deploy.md) is the runbook.

Everything shipped has been dropped from this file; the git history is the record.

## Now

1. **Launch.** Google sign-in secrets, then the rest of the checklist in
   [launch.md](launch.md) §0. Password reset waits on email (needs a domain
   for Resend). Steps in deploy.md.

## Later

- **Notifications.** A friend request only reaches you when you open the app. Email now
  exists, so a digest is a template and a cron away.
- **Import reporting.** A show whose episode history cannot be rebuilt is counted as
  `skipped` in `routes/data.ts` even though the item was created.
- **Letterboxd and Trakt import.** Column mapping onto the import route that exists. Only
  worth it if there is history to bring across.
- **Episode dates in bulk.** Ticking a whole season leaves every episode undated; the
  season endpoint accepts a day, but nothing in the web offers one yet.
