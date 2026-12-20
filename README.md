# ts-monorepo-starter

A Turborepo + pnpm workspace template: **one shared React component library
consumed by a Vite app**, plus a Storybook that documents it.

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
| `@repo/mf-host` | `apps/mf-host` | Phase 2 spike: React Router framework-mode SSR host that loads chat as a Module Federation remote. See [plans/module-federation.md](plans/module-federation.md). |
| `@repo/mf-chat` | `apps/mf-chat` | Phase 2 spike: the chat remote (static files only). |
| `@repo/typescript-config` | `configs/typescript-config` | `base` / `react-library` / `react-app` tsconfig presets. |
| `@repo/vite-config` | `configs/vite-config` | Shared Vite config. |
| `@repo/vitest-config` | `configs/vitest-config` | Shared Vitest config + Testing Library setup. |
| `@repo/playwright-config` | `configs/playwright-config` | Playwright config factory. |

## Module Federation spike

`mf-host` and `mf-chat` are separate servers, so run both from production
builds:

```bash
pnpm --filter @repo/mf-chat build && pnpm --filter @repo/mf-chat start   # :4174
pnpm --filter @repo/mf-host build && pnpm --filter @repo/mf-host start   # :4173
```

Open http://localhost:4173/chat. `pnpm --filter @repo/mf-host test:e2e` runs the
eight spike checks, and `pnpm --filter @repo/mf-host perf` the federated vs
non-federated comparison. Results: [plans/module-federation.md](plans/module-federation.md).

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
