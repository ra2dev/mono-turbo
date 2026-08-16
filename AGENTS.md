# AGENTS.md

Guidance for AI coding agents working in this repository. `CLAUDE.md` imports
this file, so Claude Code picks it up too.

## Overview

`ts-monorepo-starter` — a Turborepo + pnpm workspace template demonstrating one
shared React component library (`libs/ui`) consumed by three apps built with
three different toolchains (Vite, Rsbuild, Next.js) plus a Storybook. The point
of the repo is the plumbing (shared configs, a reproducible CSS-modules library
build, catalog-pinned versions, CI that runs everything), not the app features.

## Commands

Requires Node >= 24 and pnpm 11 (`packageManager` is pinned; `corepack enable`
picks it up).

Root scripts fan out through Turbo — except `lint` and `format`, which Biome
runs over the whole repo in a single pass rather than per package.

```bash
pnpm build / dev / test / test:e2e / check-types / clean   # turbo
pnpm lint          # biome check .
pnpm format        # biome check --write .
```

Scoping to one workspace:

```bash
pnpm --filter @repo/app-vite dev
turbo build --filter=@repo/ui           # respects ^build deps
```

Workspace names: `@repo/app-vite`, `@repo/app-rsbuild`, `@repo/app-next`,
`@repo/docs-storybook`, `@repo/ui`, plus `@repo/typescript-config`,
`@repo/vite-config`, `@repo/vitest-config`, `@repo/playwright-config`.

### Tests

**Vitest everywhere.** `libs/ui`, `app-vite`, `app-rsbuild` and `app-next` each
run `vitest run` against jsdom.

```bash
pnpm test                                    # all packages, via turbo
pnpm --filter @repo/ui test
pnpm --filter @repo/ui exec vitest run src/components/Button/button.spec.tsx
pnpm --filter @repo/ui exec vitest run -t 'defaults to type'
```

E2E is Playwright, owned by `app-vite` (`e2e/**/*.e2e.{ts,tsx}`, Desktop Chrome
+ Pixel 5). Playwright starts `pnpm dev` itself via `webServer`. `pnpm test:e2e`
works from the root.

`@repo/docs-storybook` has no tests; its stories are the check.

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
  `verbatimModuleSyntax`, `noUncheckedIndexedAccess`), plus `react-library.json`,
  `react-app.json` (adds `noEmit`) and `nextjs.json`.
- `@repo/vite-config` — a `defineConfig` object apps merge into their own. Aliases
  `@repo/ui` → `libs/ui/src`.
- `@repo/vitest-config` — jsdom + React SWC + the same `@repo/ui` source alias,
  and `setup.ts`, which registers jest-dom matchers *and* an explicit Testing
  Library `cleanup()`. The cleanup is required because Vitest runs with
  `globals: false`, so RTL does not auto-register it; without it renders leak
  between tests.
- `@repo/playwright-config` — a factory `({ basePath, port }) => config`.

Separate from `vite-config` because `app-next` and `app-rsbuild` run Vitest
without using Vite to build.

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

`src/global.d.ts` supplies the `*.module.css` type declaration. Consumers reach
the library two ways: Vite/Vitest packages alias to `libs/ui/src` (no build step
during dev), while `app-rsbuild`, `app-next` and Storybook go through the real
`exports` map and therefore need `^build`.

Because `@repo/ui/styles.css` has no TypeScript declaration of its own, each
consumer needs an ambient `*.css` module declaration — `vite/client`,
`@rsbuild/core/types` or `next-env.d.ts` supplies it. Packages that run Vitest
also carry a one-line `test/matchers.d.ts` importing
`@testing-library/jest-dom/vitest`, because the runtime setup file lives outside
their tsconfig program.

### Turbo pipeline

`build`, `check-types`, `test` and `test:e2e` all `dependsOn: ["^build"]`.
`build.outputs` covers `dist/**` and `.next/**` (minus `.next/cache`). `dev` is
`cache: false` + `persistent`. `lint`/`format` are deliberately *not* turbo
tasks.

### Lint and format

Biome (`biome.json`) replaces ESLint and Prettier entirely. Style: no
semicolons, single quotes, 2-space indent, `es5` trailing commas, 80 columns —
applied uniformly across the repo. `apps/app-vite/src/css/normalize.css` is
excluded as vendored third-party code.

Biome has no type-aware rules; `check-types` (`tsc --noEmit` per package) covers
that ground.

### Releases

Changesets. `@repo/ui` is the only versioned package; the four apps are listed
under `ignore` in `.changeset/config.json`.

## CI

`.github/workflows/build.yml` runs on PRs with two jobs: `verify` (build,
check-types, lint, test) and `e2e` (Playwright, with a browser cache keyed on
the Playwright version). Node 24, pnpm from `packageManager`,
`pnpm install --frozen-lockfile`.

`release.yml` runs `build.yml` then `changesets/action@v1` to open a version PR
or publish. `renovate.json` keeps dependencies current.
