# API

The Hono API for Reelm, running on Cloudflare Workers.

## Development

From the repository root, run:

```sh
pnpm dev
```

The Worker starts on [http://localhost:8787](http://localhost:8787). The web app proxies local
`/api/*` requests to it.

## Deploy

```sh
pnpm --filter @reelm/api deploy
```

Worker configuration lives in `wrangler.jsonc`.
