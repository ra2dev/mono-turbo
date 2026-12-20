# ts-monorepo-starter

A Turborepo + pnpm workspace template: **one shared React component library
consumed by three apps built with three different toolchains**, plus a Storybook
that documents it.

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
pnpm build      # builds @repo/ui first, then every app
pnpm dev        # runs all apps at once
```

| App | URL                   |
|---|-----------------------|
| `@repo/app-vite` | http://localhost:5173 |
| `@repo/app-rsbuild` | http://localhost:5175 |
| `@repo/app-next` | http://localhost:3000 |
| `@repo/docs-storybook` | http://localhost:6006 |

Each one renders the same `Button`, `Card` and `Input` from `@repo/ui`.

## Workspaces

| Package | Path | What it is |
|---|---|---|
| `@repo/ui` | `libs/ui` | The shared component library. The only publishable package. |
| `@repo/app-vite` | `apps/app-vite` | Vite app. Owns the Playwright e2e suite. |
| `@repo/app-rsbuild` | `apps/app-rsbuild` | Rsbuild app. Consumes `@repo/ui` through its published `exports` map. |
| `@repo/app-next` | `apps/app-next` | Next.js App Router app. |
| `@repo/docs-storybook` | `apps/docs-storybook` | Storybook for `@repo/ui`. |
| `@repo/typescript-config` | `configs/typescript-config` | `base` / `react-library` / `react-app` / `nextjs` tsconfig presets. |
| `@repo/vite-config` | `configs/vite-config` | Shared Vite config. |
| `@repo/vitest-config` | `configs/vitest-config` | Shared Vitest config + Testing Library setup. |
| `@repo/playwright-config` | `configs/playwright-config` | Playwright config factory. |

## Commands

All root scripts fan out through Turbo, except `lint` / `format`, which Biome
runs across the whole repo in one pass.

```bash
pnpm build          # turbo build
pnpm dev            # turbo dev (persistent)
pnpm test           # turbo test — Vitest in every package
pnpm test:e2e       # turbo test:e2e — Playwright
pnpm check-types    # turbo check-types — tsc --noEmit per package
pnpm lint           # biome check .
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
pnpm --filter @repo/ui exec vitest run src/components/Button/button.spec.tsx
pnpm --filter @repo/ui exec vitest run -t 'defaults to type'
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
never double-bundle it. `app-rsbuild` and `app-next` consume it exactly the way
an external package would — which is what makes the `exports` map load-bearing
rather than decorative.

**The CSS-modules build is reproducible.** `libs/ui/tsdown.config.ts` hashes
scoped class names from each file's *package-relative* path. Hashing the
absolute path — the default in both Lightning CSS and the esbuild plugin this
replaced — makes class names differ between your machine and CI. You can verify
it: build the library, copy the repo somewhere else, build again, and diff
`dist/style.css`.

**Dev doesn't wait on builds.** `@repo/vite-config` and `@repo/vitest-config`
alias `@repo/ui` to `libs/ui/src`, so HMR and tests hit library source directly.
The built `dist` is what the non-Vite consumers and any published release use.

**One linter, one formatter.** Biome replaces ESLint + Prettier + their plugin
trees. Because Biome has no type-aware rules, a separate `check-types` task runs
`tsc --noEmit` per package — that is what catches the class of bug ESLint's
`parserOptions.project` was there for.

## License

[MIT](./LICENSE)
