# Web

The React and Vite frontend for Reelm.

## Development

From the repository root, run:

```sh
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173). Requests to `/api/*` are proxied to the
local Worker during development.

## Build

```sh
pnpm build
```

The production files are written to `dist/`. The Worker serves them after deployment.
