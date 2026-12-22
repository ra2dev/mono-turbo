# ts-monorepo-starter

A Turborepo + pnpm workspace template: **one shared React component library
consumed by a Vite app and by a server-rendered shell app that composes feature
modules**, plus a Storybook that documents it.

The point of this repo is the plumbing — shared configs, a CSS-modules library
build that is reproducible across machines, catalog-pinned versions, and a CI
pipeline that actually runs everything. The app features are deliberately
trivial.

## Prerequisites

- **Node >= 24** (`.nvmrc` / `.node-version` pin 24)
- **pnpm 11** — `corepack enable` picks it up from `packageManager`

## Quickstart

```bash
corepack enable
pnpm install
pnpm build      # builds @repo/ui first, then the app and Storybook
pnpm dev        # runs the app and Storybook at once
```

| App | URL                   |
|---|-----------------------|
| `@repo/app-vite` | http://localhost:5173 |
| `@repo/docs-storybook` | http://localhost:6006 |

Both render `Button`, `Card` and `Input` from `@repo/ui`.

## Workspaces

| Package | Path | What it is |
|---|---|---|
| `@repo/ui` | `libs/ui` | The shared component library. The only publishable package. |
| `@repo/app-vite` | `apps/app-vite` | Vite app. Owns the Playwright e2e suite. |
| `@repo/docs-storybook` | `apps/docs-storybook` | Storybook for `@repo/ui`. |
| `@repo/shell` | `libs/shell` | Document, navigation, error pages and the theme/language preferences of the shell app. |
| `@repo/mod-chat` | `modules/chat` | Chat: nested routes, server data, 404s, a message action. |
| `@repo/mod-translate` | `modules/translate` | Translate: the state is in the URL, so a shared link renders its result on the server. |
| `@repo/mod-video-editor` | `modules/video-editor` | Video editor: the server renders a placeholder, the editor loads after hydration in its own chunk. |
| `@repo/mod-settings` | `modules/settings` | Settings: a form that works without JavaScript and restyles the whole document. |
| `@repo/app-shell` | `apps/app-shell` | The shell plus its modules as one server-rendered React Router app (`ssr: true`), served by a Node server. |
| `@repo/typescript-config` | `configs/typescript-config` | `base` / `react-library` / `react-app` tsconfig presets. |
| `@repo/vite-config` | `configs/vite-config` | Shared Vite config. |
| `@repo/vitest-config` | `configs/vitest-config` | Shared Vitest config + Testing Library setup. |
| `@repo/playwright-config` | `configs/playwright-config` | Playwright config factory. |

## Shell app

One React Router app renders the first page of every request on the server,
then navigates in the browser. Each module exports its own route config
(`modules/<name>/src/routes.ts`); `apps/app-shell/app/routes.ts` mounts it under
a URL prefix with `prefix()`. Modules never pick their own prefix, never import
each other, and keep data access in `*.server.ts` files that React Router keeps
out of the browser bundle. All data is mocked, so no external service is needed.

| Module | URL | What it shows |
|---|---|---|
| Chat | `/chat`, `/chat/:conversationId` | Nested routes, server data, 404 rendered by the module |
| Translate | `/translate?text=hello&from=en&to=de` | State in the URL: a shared link renders on the server |
| Video editor | `/video-editor` | Placeholder on the server; the editor loads after hydration |
| Settings | `/settings` | Theme and language in a cookie, applied on the first render |

```bash
pnpm --filter @repo/app-shell dev                 # :4200, hot reload
pnpm test:e2e                                    # from the root: builds, then tests the production server
```

### Build and run the server

```bash
pnpm --filter @repo/app-shell build               # build/client + build/server
PORT=3000 pnpm --filter @repo/app-shell start     # react-router-serve ./build/server/index.js
```

Deploy `apps/app-shell/build` and run `react-router-serve` (from
`@react-router/serve`) on any Node >= 24 host. In a container, run the binary or
`node` directly so it, not a package manager, receives `SIGTERM`; it then
finishes in-flight requests and exits. There is no container image in this repo
yet.

| Variable | Meaning |
|---|---|
| `PORT` | **Required in production.** An integer from 1 to 65535. |
| `HOST` | Interface to listen on. Optional. |
| `NODE_ENV` | `production` (the default), `development` or `test`. |
| `CSP_REPORT_URI` | http(s) URL that receives Content Security Policy reports. Optional. |

The server validates these when it starts and refuses to run, listing every
problem, if one is wrong. `GET /healthz` answers `{"status":"ok"}` for liveness
probes. Documents and route data are `private, no-cache`; hashed files under
`/assets` are cached for a year. Documents carry a Content-Security-Policy with
a per-response nonce, plus the usual security headers.

The Playwright suite runs against this server on :4210, and also enforces a
performance budget (LCP, INP and script size per route); see `AGENTS.md`.

## Commands

All root scripts fan out through Turbo, except `test`, `lint`, `format`,
`lint:boundaries` and `lint:deps`, which run across the whole repo in one pass.

```bash
pnpm build          # turbo build
pnpm dev            # turbo dev (persistent)
pnpm test           # vitest run — every workspace, from one root config
pnpm test:coverage  # the same with one coverage report
pnpm test:e2e       # turbo test:e2e — Playwright
pnpm check-types    # tsc --noEmit per package (turbo), then the root config
pnpm lint           # biome check .
pnpm lint:boundaries # dependency-cruiser — import rules between layers
pnpm lint:deps      # knip — unused and undeclared dependencies
pnpm format         # biome check --write .
pnpm clean          # turbo clean && rm -rf .turbo
```

Scoping to one workspace:

```bash
pnpm --filter @repo/app-vite dev
turbo build --filter=@repo/ui        # respects ^build dependencies
```

Single test file / single case:

```bash
pnpm test --project libs/ui          # one workspace, by its directory
pnpm test libs/ui/src/components/Button/button.spec.tsx
pnpm test --project libs/ui -t 'defaults to type'
```

## Releasing

`@repo/ui` is versioned with [Changesets](https://github.com/changesets/changesets);
every app is `private` and listed under `ignore`.

```bash
pnpm changeset        # describe your change
```

On `master`, CI opens a "Version Packages" PR. Merging it publishes.

## Why this structure

**Versions live in one place.** `pnpm-workspace.yaml` declares a `catalog:`, and
every workspace writes `"react": "catalog:"` instead of a range. It is not
possible for two packages to drift onto different majors of React, Vite or
Vitest.

**The library is a real package.** `@repo/ui` has an `exports` map with proper
`import` / `require` / `types` conditions, ships its stylesheet as
`@repo/ui/styles.css`, and lists React under `peerDependencies` so consumers
never double-bundle it.

**The CSS-modules build is reproducible.** `libs/ui/tsdown.config.ts` hashes
scoped class names from each file's *package-relative* path. Hashing the
absolute path — the default in both Lightning CSS and the esbuild plugin this
replaced — makes class names differ between your machine and CI. You can verify
it: build the library, copy the repo somewhere else, build again, and diff
`dist/style.css`.

**Dev doesn't wait on builds.** `@repo/ui` resolves to `libs/ui/src` through the
`paths` in `@repo/typescript-config`, so HMR and tests hit library source
directly. The built `dist` is what a published release ships.

**One linter, one formatter.** Biome replaces ESLint + Prettier + their plugin
trees. Because Biome has no type-aware rules, a separate `check-types` task runs
`tsc --noEmit` per package — that is what catches the class of bug ESLint's
`parserOptions.project` was there for.

## License

[MIT](./LICENSE)
