# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

`ts-monorepo-starter` — a Turborepo + pnpm workspace template demonstrating one shared React component library (`libs/ui`) consumed by four apps built with four different toolchains (Vite, Webpack, Next.js, Storybook). The point of the repo is the plumbing (shared configs, CSS-modules-in-a-library build, per-app test runners), not the app features.

## Commands

All root scripts fan out through Turbo (`pnpm build`, `pnpm dev`, `pnpm lint`, `pnpm test`, `pnpm clean`). Requires Node >= 20 and pnpm 8 (`packageManager` is pinned to `pnpm@8.15.6`).

Scoping to one workspace:

```bash
pnpm --filter @repo/app-vite dev        # run a single workspace script
turbo build --filter=@repo/ui           # run through turbo (respects ^build deps)
```

Workspace names: `@repo/app-vite`, `@repo/app-webpack`, `@repo/next-app`, `@repo/docs-storybook`, `@repo/ui`, plus the `@repo/*-config` packages.

### Tests

There is no single test runner — each package picks its own:

- `libs/ui` → **Vitest**: `pnpm --filter @repo/ui test`, single file: `pnpm --filter @repo/ui exec vitest run src/components/Button/button.spec.tsx`
- `apps/app-vite` unit → **Jest** (SWC transform, jsdom): `pnpm --filter @repo/app-vite test`, single file: `pnpm --filter @repo/app-vite exec jest src/main.test.tsx`, single case: add `-t "name"`
- `apps/app-vite` e2e → **Playwright**: `pnpm --filter @repo/app-vite test:e2e` (Playwright starts `pnpm dev` itself via `webServer`; matches `e2e/**/*.e2e.{ts,tsx}`, Pixel 5 project only)

Note: `turbo.json` declares an `e2e:test` task but the app script is named `test:e2e`, so e2e does not run via root `turbo`. Run it with `--filter` as above.

`@repo/app-webpack` and `@repo/next-app` have no tests; `@repo/app-webpack` also has no `lint` script.

## Architecture

### Shared configs (`configs/*`)

Configs are consumed as workspace packages rather than copied per app:

- `@repo/typescript-config` — `base.json` (strict, `NodeNext`, `noUncheckedIndexedAccess`), plus `react-library.json` and `nextjs.json` variants. Packages `extend` these from their own `tsconfig.json`.
- `@repo/eslint-config` — `library.js` / `react-internal.js` / `next.js` presets built on `@vercel/style-guide`. Each package has a flat `.eslintrc.js` extending one preset and pointing `parserOptions.project` at its own tsconfig.
- `@repo/vite-config` — exports a plain config object (`vite.config.mjs`) that apps wrap in `defineConfig`. It also defines the Vitest `test` block and the `@repo/ui` → `libs/ui/src` source alias, so Vite/Vitest consumers hit UI source directly, not `dist`.
- `@repo/playwright-config` — exports a **factory** `({ basePath, port }) => config`; apps call it from `playwright.config.cjs` with their dev-server port.

### `libs/ui` and the CSS modules build

`@repo/ui` is the only shared library. Its `main` points at `src/index.ts` (source), and everything is re-exported from that barrel — add new components there.

`tsup.config.ts` contains a hand-written esbuild plugin that processes `*.module.css` through PostCSS + `postcss-modules`, using `hash-css-selector` for deterministic scoped class names, and emits both the class-name map and the compiled CSS. This exists because tsup/esbuild has no first-class CSS-modules support; touch it carefully if class names or CSS output change. `src/global.d.ts` supplies the `*.module.css` type declaration.

Consumers reach the library two ways: Vite/Vitest apps alias to `libs/ui/src` (no build step needed during dev), while a real `tsup` build produces ESM + CJS + `.d.ts` in `dist`.

### Turbo pipeline

`build`, `lint`, `test`, and `clean` all use `dependsOn: ["^build"|"^lint"|...]` so upstream packages run first; `dev` is `cache: false` + `persistent`. Build outputs cached: `dist/**`, `public/**`.

### Formatting

Prettier config lives in the root `package.json`: no semicolons, single quotes, 2-space tabs, `es5` trailing commas. Note that `libs/ui` and `configs/*` files are currently written with double quotes/semicolons — match the file you are editing rather than reformatting wholesale.

## CI

`.github/workflows/build.yml` runs on PRs: `pnpm build` then `pnpm lint`. The shared setup action installs deps and Playwright browsers. CI still pins Node 18 by default even though `engines` requires >= 20.

## Known drift

`README.md` documents an older directory layout (`/apps/app`, `/apps/admin`, `/apps/docs`, `/apps/next-app`, `/configs/prettier-config`). The real directories are `apps/app-vite`, `apps/app-webpack`, `apps/docs-storybook`, `apps/app-next`, and there is no prettier-config package.
