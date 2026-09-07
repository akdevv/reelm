# @reelm/mcp

An MCP server over the reelm archive. Twenty tools: read the archive, the lists, the
stats and the reccs; file and update titles; log watches; delete things behind a
confirmation.

Nothing here re-implements the API. Every tool is one call to `apps/api`, so filters,
permissions and ownership rules are checked in exactly one place and this package cannot
drift from them.

## Status

Runs. `initialize` and `tools/list` answer, all twenty tools are advertised, and a call
reaches the deployed API at `https://reelm.akdevv.workers.dev`. The session story below
is still a stopgap.

## Running it

It talks stdio, so it is started by the MCP client rather than by hand. There is
deliberately no `dev` script: the root `pnpm dev` runs every workspace's, and a stdio
server in that pane is noise.

Two environment variables:

- `REELM_URL` — the API origin. Defaults to `http://localhost:8787`, which is
  `pnpm --filter @reelm/api dev`.
- `REELM_SESSION` — the value of the `sid` cookie from a browser signed in to reelm
  (DevTools → Application → Cookies). It expires after 30 days.

`.mcp.json` in the repo root already declares it for Claude Code. It reads the cookie
from your environment rather than holding it, so nothing secret is committed:

```bash
export REELM_SESSION="paste-the-sid-cookie"
```

For Claude Desktop, whose working directory is not this repo, name the package directory
outright in `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "reelm": {
      "command": "pnpm",
      "args": ["--silent", "--dir", "/absolute/path/to/reelm/apps/mcp", "start"],
      "env": {
        "REELM_URL": "https://reelm.akdevv.workers.dev",
        "REELM_SESSION": "paste-the-sid-cookie"
      }
    }
  }
}
```

`--silent` is not optional. Without it pnpm writes two banner lines to stdout before the
server starts, and stdout is the JSON-RPC channel — the client sees `> tsx src/index.ts`
where it expected a message and the connection never opens.

## Deleting

`delete_title`, `delete_list`, `unlog_watch` and `remove_from_list` carry MCP's
`destructiveHint`, which is what makes a client ask before running them. The server does
not hold its own confirmation step — a second round trip that the client already does
better, and one the model could just as easily answer itself.

## Still open

- **Sessions.** A pasted cookie is a stopgap: it expires, it is the same credential the
  browser holds, and there is no way to revoke this one alone. Personal access tokens on
  the API are the fix, and they are a table, an issue screen and a revoke story.
- **Remote.** This is stdio and local. Once the Worker is deployed, the same tools over
  Streamable HTTP at `/mcp` would drop the process and the cookie paste both — the tools
  would dispatch straight into the Hono routes.
- **Size.** `search_archive` hands back whole rows. Fine at a page of 24; if a model starts
  pulling the entire archive to answer one question, the fix is a compact projection.
