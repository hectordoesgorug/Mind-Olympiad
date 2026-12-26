# Development

## Requirements

Use Node.js 22.12 or later and npm. The initial environment used Node.js 26.13.0 and npm 11.20.0.

## Setup

```sh
npm ci
npm run dev
```

The development server is available at `http://localhost:3000`.

## Quality commands

```sh
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
npm run check:docs
git diff --check
```

`npm run build` runs the production build and writes the static export to `out/`. Playwright uses Chromium; install its browser with `npx playwright install chromium` when it is not already available. The end-to-end suite starts a local development server.

## Dependency policy

Direct dependencies are exact-pinned in `package.json`; `package-lock.json` records the complete npm dependency graph. Use `npm ci` for reproducible installs. Review and update the lockfile with intentional dependency changes.

