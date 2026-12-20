# API

The Hono API for Reelm, running on Cloudflare Workers.

## Development

From the repository root, run:

```sh
pnpm dev
```

The Worker starts on [http://localhost:8787](http://localhost:8787). The web app proxies local
`/api/*` requests to it.

## Tests

```sh
pnpm --filter @reelm/api test   # API tests, on Cloudflare's own runtime
pnpm test:e2e                   # from the root: the whole app in a real browser
```

## Deploy

From the repository root, so the web app is built first and migrations run:

```sh
pnpm run deploy
```

Worker configuration lives in `wrangler.jsonc` at the repository root.
