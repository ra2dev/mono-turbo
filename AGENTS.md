# AGENTS.md

Guidance for AI coding agents working in this repository. `CLAUDE.md` imports
this file, so Claude Code picks it up too.

## Overview

`ts-monorepo-starter` — a Turborepo + pnpm workspace template demonstrating one
shared React component library (`libs/ui`) consumed by a Vite app, a
server-rendered shell app that composes feature modules, and a Storybook. The
point of the repo is the plumbing (shared configs, a reproducible CSS-modules
library build, catalog-pinned versions, CI that runs everything), not the app
features. Vite is the only app toolchain.

## Commands

Requires Node >= 24 and pnpm 11 (`packageManager` is pinned; `corepack enable`
picks it up).

Root scripts fan out through Turbo — except `test`, `lint`, `format`,
`lint:boundaries` and `lint:deps`, which run over the whole repo in a single
pass rather than per package.

```bash
pnpm build / dev / test:e2e / check-types / clean   # turbo
pnpm test          # vitest run, every workspace
pnpm lint          # biome check .
pnpm lint:boundaries   # dependency-cruiser, import rules between layers
pnpm lint:deps         # knip, unused and undeclared dependencies
pnpm format        # biome check --write .
```

Scoping to one workspace:

```bash
pnpm --filter @repo/app-vite dev
turbo build --filter=@repo/ui           # respects ^build deps
```

Workspace names: `@repo/app-vite`, `@repo/docs-storybook`, `@repo/ui`,
`@repo/shell`, `@repo/mod-chat`, `@repo/mod-settings`, `@repo/mod-translate`,
`@repo/mod-video-editor` and `@repo/app-shell` (see *Shell and modules*
below), plus `@repo/typescript-config`, `@repo/vite-config`,
`@repo/vitest-config`, `@repo/playwright-config`.

### Tests

**Vitest everywhere**, against jsdom, from one root `vitest.config.mts`. It makes
a Vitest project of every workspace in `apps/`, `libs/` and `modules/`, named by
its directory, so a new workspace needs no test config or `test` script. Module route modules
are tested with `createRoutesStub`, and their loaders and actions by calling
them directly.

```bash
pnpm test                                    # all workspaces
pnpm test:coverage                           # one report for all of them
pnpm test --project libs/ui
pnpm test libs/ui/src/components/Button/button.spec.tsx
pnpm test --project libs/ui -t 'defaults to type'
```

E2E is Playwright, owned by `app-vite` (`e2e/**/*.e2e.{ts,tsx}`, Desktop Chrome
+ Pixel 5). Playwright starts `pnpm dev` itself via `webServer`. `pnpm test:e2e`
works from the root.

`@repo/docs-storybook` has no tests; its stories are the check.

`@repo/app-shell` also has Playwright e2e, against its **production server**
(`pnpm start`, i.e. `react-router-serve`) on :4210, never against `pnpm dev`.
Its port differs from dev's (:4200) so a running dev server is never mistaken
for it, and `reuseExistingServer` is off so a stale server never tests an old
build. `turbo`'s `test:e2e` therefore depends on the app's own `build`. The
suite covers each module's main flow, server HTML with JavaScript disabled,
hydration without console errors or warnings, client-side navigation without
document loads, 404/400 statuses, the build output (no server code, mock data
or machine paths in `build/client`, and the editor in its own chunk), security
headers, caching, the health check, startup validation, graceful shutdown and
the performance budget.

## Architecture

### Version management

`pnpm-workspace.yaml` holds a `catalog:` block that is the single source of
truth for every shared version (React, TypeScript, Vite, Vitest, Playwright,
Testing Library, types). Workspaces declare `"react": "catalog:"`. **When adding
a shared dependency, add it to the catalog and reference `catalog:`** rather
than pinning a range in the package.

### Shared configs (`configs/*`)

Consumed as workspace packages rather than copied per app:

- `@repo/typescript-config` — `base.json` (strict, `Bundler` resolution,
  `verbatimModuleSyntax`, `noUncheckedIndexedAccess`), plus `react-library.json`
  and `react-app.json` (adds `noEmit`). `base.json` also holds the
  **workspace `paths`** — see *Module resolution* below.
- `@repo/vite-config` — a `defineConfig` object apps merge into their own. No
  aliases of its own; `vite-tsconfig-paths` reads the consumer's tsconfig.
- `@repo/vitest-config` — jsdom + React SWC + `vite-tsconfig-paths`, extended by
  the root `vitest.config.mts` for every workspace,
  and `setup.ts`, which registers jest-dom matchers *and* an explicit Testing
  Library `cleanup()`. The cleanup is required because Vitest runs with
  `globals: false`, so RTL does not auto-register it; without it renders leak
  between tests.
- `@repo/playwright-config` — a factory `({ basePath, port }) => config`.

### `libs/ui`

The only publishable package. Everything is re-exported from `src/index.ts` —
add new components there.

`tsdown.config.ts` builds ESM + CJS + `.d.ts` into `dist`. CSS modules are
handled by `@tsdown/css`, with a **custom `generateScopedName` that hashes the
package-relative path**. This matters: Lightning CSS (the default transformer)
only accepts string patterns, none of which are path-independent, so the config
switches to `transformer: 'postcss'` to pass a function. Do not remove this —
absolute-path hashing makes class names differ between machines and CI. Verify
with a build from a copy of the repo at another path.

`src/global.d.ts` supplies the `*.module.css` type declaration. Every consumer
resolves `@repo/ui` to the library *source* — see *Module resolution* below.

Because `@repo/ui/styles.css` has no TypeScript declaration of its own, each
consumer needs an ambient `*.css` module declaration — `vite/client` supplies
it. Packages that run Vitest
also carry a one-line `test/matchers.d.ts` importing
`@testing-library/jest-dom/vitest`, because the runtime setup file lives outside
their tsconfig program.

### Shell and modules

One React Router framework-mode app with `ssr: true`; every request is rendered
on the server, then the browser takes over and navigates by itself. No Module
Federation, no `<Routes>` inside modules.

- `libs/shell` (`@repo/shell`): the document, navigation, root `ErrorBoundary`,
  home page and the **preferences** (theme, language). It owns the preferences
  cookie (`preferences.server.ts`), the root loader (`root.server.ts`) and the
  shell's own translated strings.
- `modules/<name>` (`@repo/mod-<name>`): a feature as a plain package. Its
  `src/routes.ts` exports route config built with `relative(import.meta.dirname)`
  from `@react-router/dev/routes`, and `src/routes/*.tsx` are ordinary route
  modules (`loader`, `action`, `ErrorBoundary`, component). Data access lives in
  `*.server.ts` files only the loaders and actions import. Modules: `chat`
  (nested routes, server data, 404, an action), `translate` (state in search
  params), `settings` (a form that works without JavaScript) and
  `video-editor` (browser-only code, loaded after hydration).
- `apps/app-shell`: `app/routes.ts` imports each module's route config and
  mounts it with `prefix()`. The prefixes live in `app/navigation.ts`, which
  the navigation also reads, so a prefix is chosen in one place and never by a
  module. `app/root.tsx` re-exports the shell's `Layout`, `ErrorBoundary` and
  root `loader`.

Rules for modules:

- Never import from another module or from `apps/`; share through `libs/` or
  the URL. Never choose a URL prefix.
- `routes.ts` runs in Node when the app builds, so it imports no components or
  browser code.
- A module's root route uses the path `''`: `prefix()` only prefixes paths, so a
  pathless layout would sit at `/` and break relative links. Give every route
  an **explicit `id`** (`chat/layout`, …). The default id is the absolute file
  path, which differs per machine and ends up in the build output.
- Throw `data(message, { status })` for missing or invalid input and render it
  in an `ErrorBoundary`; rethrow what the boundary does not handle.
- Redirect after a form post with `redirect(url.pathname)`. Use the `url`
  argument, not `request.url`, which keeps React Router's `.data` suffix.
- Read preferences with `useRouteLoaderData<RootLoaderData>('root')`; only the
  shell reads the cookie. Settings writes it with `parsePreferencesForm` and
  `serializePreferences` from `@repo/shell/preferences.server`.
- Route files outside `app/` get **no `+types`** from React Router, so modules
  use `react-router`'s generic types (`LoaderFunctionArgs`,
  `useLoaderData<typeof loader>()`, `MetaFunction<typeof loader>`) instead.
- Anything browser-only goes in its own file behind `lazy(() => import(...))`,
  rendered only after hydration (see `modules/video-editor`).

### Module resolution

**`tsconfig` `paths` are the single source of truth** for the code a bundler or
`tsc` loads. `@repo/ui`, `@repo/ui/styles.css`, `@repo/shell` and
`@repo/shell/*` (for `preferences.server` and `root.server`) map to their `src`
in `configs/typescript-config/base.json`, so `tsc` and every bundler agree on
which files they load and no toolchain carries its own alias table. Relative
`paths` in an extended config resolve against the file that *declares* them —
i.e. `configs/typescript-config/` — which lands on the right place for every
workspace because `pnpm-workspace.yaml` only globs depth-2 directories
(`apps/*`, `libs/*`, `modules/*`, `configs/*`).

**One exception: `@repo/mod-*/routes`.** `routes.ts` is loaded by a bare Vite
runner with no plugins, so it never sees `paths`. Each module therefore has a
package `exports` entry (`"./routes": "./src/routes.ts"`), and `app-shell`
depends on the module with `workspace:*`. The route files themselves are
referenced by absolute file path from the module's `routes.ts`, so nothing
else of a module needs mapping.

How each toolchain reads them:

| toolchain | mechanism |
| --- | --- |
| `tsc` | native |
| Vite / Vitest / Storybook | `vite-tsconfig-paths` plugin |
| React Router's `routes.ts` loader | package `exports` |

To verify the wiring end to end, delete `libs/ui/dist` and run each app's
`build` directly (bypassing turbo, so `^build` cannot restore it) and `pnpm test`.
Everything must still pass; anything that fails was resolving through the
`exports` map instead.

### Production server

`pnpm --filter @repo/app-shell build && PORT=3000 pnpm --filter @repo/app-shell start`
runs `react-router-serve ./build/server/index.js`.

- **Configuration** is read and validated when the server build loads
  (`app/env.server.ts`), so a bad value stops startup with every problem
  listed: `PORT` (required in production, 1–65535), `HOST` (optional),
  `NODE_ENV` and `CSP_REPORT_URI` (optional http(s) URL). `react-router-serve`
  alone would ignore an unparsable `PORT` and listen on a random one.
- **Headers** (`app/security.server.ts`, applied in `app/entry.server.tsx`):
  every document and data response gets `X-Content-Type-Options`,
  `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` and
  `Strict-Transport-Security`. Documents also get a
  Content-Security-Policy with a per-response nonce (no `unsafe-inline`), in
  production only, because Vite injects inline scripts in dev. Static files
  under `/assets` carry only the server's cache headers; add the rest at the
  proxy or CDN if they matter there.
- **Caching:** `/assets/*` is hashed and served `immutable` for a year. HTML and
  route data are `private, no-cache` with `Vary: Cookie`, because the
  preferences cookie changes them.
- **Health:** `GET /healthz` returns `{"status":"ok"}`, `no-store`. It is a
  liveness check; there is no dependency to probe.
- **Shutdown:** `react-router-serve` closes the server on `SIGTERM`/`SIGINT`,
  finishing in-flight requests and dropping idle connections. Run the binary
  (or `node`) directly in a container so it, not a package manager, gets the
  signal.
- **Errors:** `handleError` logs server errors only; 4xx responses and
  cancelled requests are not logged.
- **Performance budget** (`e2e/performance.e2e.ts`, run in the CI e2e job):
  LCP < 1.5 s, INP < 200 ms and < 150 kB of gzip script per route, measured
  against the production server. The numbers are attached to the Playwright
  report. Raise a limit only on purpose.

### Turbo pipeline

`build` and `check-types` `dependsOn: ["^build"]`; the root `check-types` script
then runs `tsc` on the root `tsconfig.json`, which covers `vitest.config.mts`; `test:e2e` also
depends on the app's own `build`, because `app-shell` is tested as built. No
consumer needs `libs/ui/dist` to resolve any more, but the dependency stays so
the publishable artifact is built and exercised on every run.
`build.outputs` covers `dist/**`. `dev` is `cache: false` + `persistent`. `test`, `lint`, `format`,
`lint:boundaries` and `lint:deps` are deliberately *not* turbo tasks.

### Lint and format

Biome (`biome.json`) replaces ESLint and Prettier entirely. Style: no
semicolons, single quotes, 2-space indent, `es5` trailing commas, 80 columns —
applied uniformly across the repo. `apps/app-vite/src/css/normalize.css` is
excluded as vendored third-party code.

Biome has no type-aware rules; `check-types` (`tsc --noEmit` per package) covers
that ground. The one suppression in the repo is `useMediaCaption` on the video
editor's `<video>`: a file picked from the visitor's disk has no captions.

### Import boundaries

`pnpm lint:boundaries` (dependency-cruiser, `.dependency-cruiser.cjs`) fails on
any workspace import that is not listed here, type-only imports included:

| Layer | May import |
| --- | --- |
| `apps/x` | itself, `modules`, `libs`, `configs` |
| `modules/x` | itself, `libs`, `configs` |
| `libs/x` | `libs`, `configs` |
| `libs/ui` | itself, `configs` (it is published) |
| `configs/x` | `configs` |

Also, a module's `routes.ts` may import only `@react-router/dev`, and
`*.server.ts` files may be imported only by route files, `app/root.tsx`, specs
and other server files. That check is per file: it cannot tell a loader from a
component in the same route file. A new top-level folder is not covered until
it is added to the config and the script.

### Dependencies

`pnpm lint:deps` (Knip, `--dependencies`) fails on a dependency that its
workspace does not use, an undeclared import or binary, and an unused `catalog:`
entry. Remove or declare the dependency rather than ignoring it. An import that
only the root `package.json` declares passes. Unused files and exports are not
checked.

CI also runs `pnpm audit --audit-level high`, development dependencies included.
A new advisory can fail it without a code change; update the package rather than
ignoring the advisory.

### Releases

Changesets. `@repo/ui` is the only versioned package; the apps are listed under
`ignore` in `.changeset/config.json`.

## CI

`.github/workflows/build.yml` runs on PRs with two jobs: `verify` (build,
check-types, lint, import boundaries, dependencies, audit, test) and `e2e` (Playwright, with a browser cache keyed on
the Playwright version; it uploads both `apps/app-vite/e2e-report` and
`apps/app-shell/e2e-report`). Node 24, pnpm from `packageManager`,
`pnpm install --frozen-lockfile`.

`release.yml` runs `build.yml` then `changesets/action@v1` to open a version PR
or publish. `renovate.json` keeps dependencies current.
