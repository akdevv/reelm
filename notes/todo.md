# Todo

Live at `reelm.akdevv.workers.dev`. [deploy.md](./deploy.md) is the runbook.

Everything shipped has been dropped from this file; the git history is the record.

## Now

1. **Navbar overflow.** Every page scrolls sideways on a 390px phone — `scrollWidth` 433
   against a 390 viewport. Five links plus the logo, theme toggle and avatar do not fit and
   nothing collapses. First, because polish is judged against it.
2. **UI and UX pass.** The archive grid, title page, stats and home shelves have not had
   one. Settings, the consent screen, the import dialog and the profile have.
3. **README.** One line long, on a repo meant to be public and self-hostable. Needs what
   reelm is, setup from a clone, and a screenshot — last, so it can show finished screens.

## Later

- **Watched dates.** `watch.watched_on` exists and the API accepts it, but nothing in the
  web sets it, so every row has a null date. A date you never recorded cannot be backfilled.
- **Shows in progress.** A page of its own rather than the home shelf, and air dates so
  "nothing left to watch yet" reads differently from "you stopped". `next` and `lastAt`
  already come back from `GET /api/items/watching`.
- **Notifications.** A friend request only reaches you when you open the app.
- **Import reporting.** A show whose episode history cannot be rebuilt is counted as
  `skipped` in `routes/data.ts` even though the item was created.
- **Letterboxd and Trakt import.** Column mapping onto the import route that exists. Only
  worth it if there is history to bring across.
- **CI/CD.** Typecheck, lint and the 273 tests on every push, and a deploy on merge to
  `main`. Deliberately last: deploying by hand is still a person choosing to, and that is
  worth keeping until the pace demands otherwise.
