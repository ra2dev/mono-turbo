## Typescript Monorepo Starter

[![License](http://img.shields.io/:license-MIT-blue.svg)](https://raw.githubusercontent.com/Bessonov/monorepo-starter/master/LICENSE)

A Turborepo + pnpm workspace template: one shared React component library consumed by
four apps built with four different toolchains (Vite, Webpack, Next.js, Storybook).
The point of the repo is the plumbing — shared configs, a CSS-modules-in-a-library
build, per-app test runners — not the app features.

### Structure

```text
/apps
  /app-vite - Vite web app with Jest unit tests and Playwright e2e tests
  /app-webpack - Webpack app
  /docs-storybook - Storybook app
  /app-next - Next.js app
/libs
  /ui - reusable components
/configs
  /eslint-config - Eslint configs
  /typescript-config - Typescript configs
  /vite-config - Shared Vite/Vitest config
  /playwright-config - Playwright config
```

Workspace names: `@repo/app-vite`, `@repo/app-webpack`, `@repo/next-app`,
`@repo/docs-storybook`, `@repo/ui`, `@repo/eslint-config`, `@repo/typescript-config`,
`@repo/vite-config`, `@repo/playwright-config`.

### Requirements

Node >= 20 and pnpm 8 (`packageManager` is pinned to `pnpm@8.15.6`).

### Commands

All root scripts fan out through Turbo:

```bash
pnpm install
pnpm dev      # run every app's dev server
pnpm build
pnpm lint
pnpm test
pnpm clean
```

Scoping to a single workspace:

```bash
pnpm --filter @repo/app-vite dev    # run a single workspace script
turbo build --filter=@repo/ui       # run through turbo (respects ^build deps)
```

### Tests

There is no single test runner — each package picks its own:

- `libs/ui` → Vitest: `pnpm --filter @repo/ui test`
- `apps/app-vite` unit → Jest (SWC transform, jsdom): `pnpm --filter @repo/app-vite test`
- `apps/app-vite` e2e → Playwright: `pnpm --filter @repo/app-vite test:e2e`
  (Playwright starts the dev server itself)

`@repo/app-webpack` and `@repo/next-app` currently have no tests.

Other examples:

- Typescript monorepo - https://github.com/NiGhTTraX/ts-monorepo
- Example: https://github.com/aiherrera/turborepo-template
- example https://github.com/Markkos89/turbo-monorepo-template
