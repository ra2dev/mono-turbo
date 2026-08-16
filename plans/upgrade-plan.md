# Modernize `ts-monorepo-starter` (Aug 2026)

## Context

This repo exists to *demonstrate* monorepo plumbing: one shared React component library consumed by apps on several toolchains. Today it fails at that job on two levels.

**It's outdated.** Everything is one to three majors behind: TypeScript 5.8 (latest stable is **7.0.2**, the native Go port), Next 15.3 (→ **16.3**), Vite 5 (→ **8.2**), Vitest 2 (→ **4.1**), Storybook 8 (→ **10.5**), ESLint 8 with legacy `.eslintrc` (flat config has been mandatory since ESLint 9), pnpm 8 declared against a v9 lockfile — that pair alone breaks a clean `pnpm install`. An in-progress upgrade sits uncommitted in the working tree and left loose ends (`engines: >=20` while CI still defaults to Node 18; React 19.1 runtime with `@types/react@^18`).

**It's also hollow.** The audit found the demo doesn't actually demonstrate anything:
- `app-vite` declares `@repo/ui` as a dependency and **never imports it**. `app-webpack` and `app-next` don't depend on it at all. Only Storybook consumes the library — so "shared component library across apps" is not exercised.
- The three "tests" are: one Vitest test running in a `node` environment because `libs/ui` has no Vitest config at all; one Jest test whose assertion is `expect(getByText('Hello World')).toEqual({})`, which passes vacuously; one real Playwright spec. CI runs none of them.
- `libs/ui` has no `exports` map and `main` points at TypeScript source, so the built `dist` is unreachable by any real consumer — including the `dist/index.css` it emits.
- The CSS-modules hash derives from the **absolute file path**, so class names differ per machine. The checked-in `dist` has `/Users/romanromanouski/...` baked into it.
- Dead config everywhere: `@repo/vite-config` ships `files: ["vite.config.ts"]` for a file named `.mjs`; Storybook's `viteFinal` aliases `'ui'` while stories import `@repo/ui`; `app-webpack`'s `main` points at a nonexistent `.tsx`; README documents four directories that don't exist.

**Outcome:** a starter that installs clean on current tooling, where every app really consumes the shared library, every package is linted and tested, and CI proves it.

## Decisions (confirmed)

| Area | Decision |
|---|---|
| Scope | Restructure, not just version bumps |
| Bundler demo | **Drop `app-webpack`**, add **Rsbuild** app in its place |
| Lint/format | **Biome 2.5** replaces ESLint + Prettier + `@vercel/style-guide` entirely |
| Testing | **Vitest 4 everywhere**; Jest/ts-jest/@swc/jest removed |
| Package manager | **pnpm 11** with the `catalog:` protocol |
| Release | **Changesets**, plus CI that actually runs build + lint + test + e2e |
| React | **19 everywhere**, unified `@types` |

## Target versions

Pin these at implementation time (verify with `npm view <pkg> version`; these were current on 2026-08-16):

`typescript@7.0.2` · `turbo@2.10` · `react/react-dom@19.2` + `@types/react@19.2` · `next@16.3` · `vite@8.2` · `vitest@4.1` · `storybook@10.5` · `@biomejs/biome@2.5` · `@rsbuild/core@2.1` + `@rsbuild/plugin-react@2.1` · `playwright@1.62` · `@changesets/cli@3.0` · pnpm 11 · Node 24 LTS.

> **TypeScript 7 caveat.** 7.0 is the native compiler rewrite; it's stable but drops some legacy behaviour and a few ecosystem type-plugins lag it. Do the TS 7 bump as its **own commit** (Phase 1) so it can be reverted to 5.9 independently if Next/Storybook type-checking misbehaves. Everything else in this plan works on either.

---

## Phase 0 — Baseline

1. Commit or discard the uncommitted upgrade in `package.json`, `apps/app-next/package.json`, `pnpm-lock.yaml` so the modernization starts from a clean tree.
2. Delete stale build artifacts on disk: `libs/ui/dist`, `apps/*/dist`, `apps/app-next/.next`, `apps/app-webpack/webpack-stats.json`.
3. Untrack `.idea/` (`git rm -r --cached .idea`) — it is committed *and* gitignored.

## Phase 1 — Foundation: pnpm 11, catalogs, Node, TypeScript 7

**`package.json` (root)** — move all tooling out of `dependencies` into `devDependencies` (currently `turbo`, `typescript`, `prettier`, `playwright` are runtime deps), set `packageManager: "pnpm@11.x"`, `engines.node: ">=24"`, delete the inline `prettier` block. New scripts: `format`, `lint`, `check-types`, `test`, `test:e2e`, `changeset`, `release`.

**`pnpm-workspace.yaml`** — add a `catalog:` block as the single source of truth for shared versions:

```yaml
packages: ['apps/*', 'libs/*', 'configs/*']
catalog:
  react: ^19.2.0
  react-dom: ^19.2.0
  '@types/react': ^19.2.0
  '@types/react-dom': ^19.2.0
  typescript: ^7.0.2
  vite: ^8.2.0
  vitest: ^4.1.0
  '@vitejs/plugin-react-swc': ^4.0.0
  '@testing-library/react': ^16.3.0
  '@playwright/test': ^1.62.0
onlyBuiltDependencies: ['esbuild', 'sharp', '@biomejs/biome']
```

Every workspace then declares `"react": "catalog:"`. This kills the current drift (three React versions, two Vite majors, two Playwright versions in one lockfile).

Add `.nvmrc` / `.node-version` (24) and a root `.npmrc` with `strict-peer-dependencies=false`, `auto-install-peers=true` — note `.npmrc` is currently in `.gitignore` and must be un-ignored.

Delete `pnpm-lock.yaml` and regenerate with pnpm 11.

**`configs/typescript-config`** — split into `base.json`, `react-library.json`, `nextjs.json` as today, but: switch `module`/`moduleResolution` from `NodeNext` to **`Bundler` + `ESNext`** in the React/app presets (NodeNext is wrong for bundled apps and forces extension-ful imports), add `noEmit` to app presets, add `verbatimModuleSyntax`, keep `strict` + `noUncheckedIndexedAccess`. Add `files`/`exports` to its `package.json` so it's actually resolvable when published.

## Phase 2 — Biome replaces ESLint + Prettier

**Delete:** `configs/eslint-config/` entirely (all three presets, one of which — `library.js` — nothing uses), `apps/app-vite/.eslintrc.js`, `libs/ui/.eslintrc.js`, `apps/app-next/.eslintrc.json`, and every `eslint*` / `prettier` / `@vercel/style-guide` / `@typescript-eslint/*` / `eslint-plugin-*` dependency across all workspaces.

**Add** root `biome.json`: `formatter` matching today's style (`semicolons: "asNeeded"`, `quoteStyle: "single"`, `indentWidth: 2`, `trailingCommas: "es5"`), and `linter.rules` with `recommended: true` plus the `correctness/useExhaustiveDependencies` and `correctness/useHookAtTopLevel` React rules and the `a11y` group. Add `biome.json` overrides per workspace only where genuinely needed.

Because Biome has no type-aware rules, add a separate **`check-types`** turbo task running `tsc --noEmit` per package — this is what actually catches the class of bug ESLint's `parserOptions.project` was there for. Every package gets a `check-types` script.

**Run `biome format --write` across the repo once.** This resolves the current split-brain formatting (root Prettier says no-semis/single-quotes; `libs/ui`, all of `configs/`, and `app-next/app/page.tsx` are written with semicolons and double quotes). Do this as its own commit so the real changes stay reviewable.

Note: `next lint` is removed in Next 16 anyway, so dropping ESLint costs nothing there.

## Phase 3 — `libs/ui` becomes a real library

This is the most valuable part of the repo and currently the most broken.

**`libs/ui/package.json`** — add a proper `exports` map, which is the whole point:

```json
"exports": {
  ".": { "types": "./dist/index.d.ts", "import": "./dist/index.mjs", "require": "./dist/index.js" },
  "./styles.css": "./dist/index.css"
},
"main": "./dist/index.js",
"module": "./dist/index.mjs",
"types": "./dist/index.d.ts",
"sideEffects": ["**/*.css"],
"publishConfig": { "exports": { ... } }
```

Move `react`/`react-dom` from `dependencies` to **`peerDependencies`** (+ `devDependencies` for local dev) — as runtime deps they double-bundle React for consumers. Move `postcss`, `postcss-modules`, `hash-css-selector` to `devDependencies` (build-time only).

**Replace `tsup.config.ts` with `tsdown`** (the Rolldown-based successor; tsup is in maintenance). tsdown has **first-class CSS-modules support**, which deletes the ~60-line hand-written esbuild plugin outright — and with it the `loader: {'.css':'local-css'}` contradiction, the no-op `getJSON`, and the `any`-typed capture hack. Critically it also fixes the **absolute-path hashing bug**: configure scoped names from the *repo-relative* path so class names are reproducible across machines and CI.
> If tsdown's CSS-modules output doesn't match what the Vite consumers expect, fall back to keeping tsup and fixing only the hash function to use `path.relative(repoRoot, filename)`. Verify by diffing generated class names between two checkouts.

**Add `libs/ui/vitest.config.ts`** — there is currently **no Vitest config at all**, so the one test runs in a `node` environment without the React plugin. Set `environment: 'jsdom'`, the React SWC plugin, and a setup file importing `@testing-library/jest-dom`.

**Grow the component surface** so the demo is worth demonstrating: keep `Button`, add `Card` and `Input` (each with `*.module.css`, a `*.spec.tsx`, and a story). Export all from `src/index.ts`. Delete the dead `postcss.config.js` (empty plugin array).

## Phase 4 — Apps

### `apps/app-webpack` → **delete**; add `apps/app-rsbuild` (`@repo/app-rsbuild`)

The webpack app is a stub: JS-only, no tsconfig, no lint, no tests, `main` pointing at a nonexistent `.tsx`, an absolute-rooted `entry: '/src/index.js'`, `mode: 'development'` hardcoded against a `--mode production` build script, and unused `lodash` + `@statoscope/webpack-plugin` deps.

Replace with a minimal Rsbuild app: `rsbuild.config.ts` with `pluginReact()`, TypeScript `src/main.tsx` + `src/App.tsx` that **imports `Button` and `Card` from `@repo/ui`**, a `tsconfig.json` extending the react preset, a Vitest unit test, and `dev` / `build` / `check-types` scripts. Keeps the "several bundlers, one library" story with a bundler people actually reach for in 2026.

### `apps/app-vite` (`@repo/app-vite`)

- **Actually import `@repo/ui`** in `App.tsx` — this is the single biggest gap in the repo.
- **Delete the Jest stack**: `jest.config.js`, `test/jestSetup.ts`, and the `jest` / `ts-jest` / `@swc/jest` / `@types/jest` / `jest-environment-jsdom` / `jest-transform-stub` / `eslint-plugin-jest` deps. The config was self-contradictory anyway (`preset: 'ts-jest'` overridden by an `@swc/jest` transform; inert `extensionsToTreatAsEsm`; a `compilerOptions` import that's read and discarded).
- **Rewrite `src/main.test.tsx`** as a Vitest test. The current assertion `expect(getByText('Hello World')).toEqual({})` passes only because a DOM element has no own enumerable properties — it asserts nothing.
- Move all test/tooling deps from `dependencies` → `devDependencies`. Drop unused `@storybook/testing-library@0.2.0` (deprecated) and `@tsconfig/strictest` (installed, never extended).
- Fix `playwright.config.cjs` to pass `basePath` (currently omitted). Extend `e2e/main.e2e.ts` to assert on a rendered `@repo/ui` component, so e2e proves the library works through a real build.

### `apps/app-next` — rename directory-vs-package mismatch

Package is `@repo/next-app` in directory `app-next`; rename the package to **`@repo/app-next`** for consistency with its siblings.

- Upgrade to **Next 16**. Replace the create-next-app boilerplate `app/page.tsx` with a page that imports `@repo/ui` — including `import '@repo/ui/styles.css'` in `app/layout.tsx`, which exercises the new `exports` map and is the real test of Phase 3.
- Fix `@types/react` `^18` → `catalog:` (19). Drop unused `lodash`, `@types/lodash`, `swr`.
- Fix `tsconfig.json`: it `include`s `next.config.mjs` (the file is `next.config.ts`) and re-declares the `next` plugin already provided by the preset.
- Add a `test` script + one Vitest component test — it currently has none.

### `apps/docs-storybook` — Storybook 8 → 10

- Rewrite `.storybook/main.js` as **`main.ts`**. The current file calls `require.resolve` and uses `__dirname` inside an ESM (`"type": "module"`) package — latent breakage that survives only via Storybook's own loader.
- Delete the `viteFinal` block: its `'ui'` alias never matched the `@repo/ui` import (dead), and it **replaces** `resolve` wholesale, discarding Storybook's defaults. Workspace resolution already handles it.
- Add the missing **`.storybook/preview.ts`** with global parameters and `import '@repo/ui/styles.css'` — there is currently no preview file, so stories render unstyled in the built docs.
- Register `@storybook/addon-actions` (installed but not in `addons`). Storybook 10 folds most of `addon-essentials` into core — reduce the addon list accordingly.
- Delete the dead root `vite.config.ts`. Fix `tsconfig.json`, which includes `.next/types/**` (copy-pasted from a Next app). Swap `@vitejs/plugin-react` → `plugin-react-swc` to match the rest of the repo. Add stories for the new `Card` and `Input`.

## Phase 5 — Shared configs

- **`configs/vite-config`** — rename `vite.config.mjs` → `vite.config.ts`, export via `defineConfig`, fix the broken `files: ["vite.config.ts"]` / `exports: "./vite.config.mjs"` mismatch, bump its own `vite` devDep from `^4.3.2` to catalog (`^8`). Split the Vitest block into a separate `vitest-config` export or a `configs/vitest-config` package, since Vitest is now used by packages that don't use Vite.
- **`configs/playwright-config`** — add its own `@playwright/test` dependency (it currently relies on root hoisting), make `retries` CI-conditional (`process.env.CI ? 2 : 0` — it's unconditionally 2 today, which masks flakes locally), add `forbidOnly: !!process.env.CI`, and add a desktop Chromium project alongside the Pixel 5 one.
- **`configs/eslint-config`** — deleted in Phase 2.

## Phase 6 — Turbo pipeline

Rewrite `turbo.json`:

- Rename the `e2e:test` task to **`test:e2e`** — it currently doesn't match any package script, so **root-level e2e has never run**.
- `build.outputs` must include **`.next/**`** (missing today, so Next builds are entirely uncached) and `!.next/cache/**`.
- Add `check-types` and `format` tasks; give `test` `dependsOn: ["^build"]`.
- Drop the `dependsOn: ["^lint"]` / `["^test"]` / `["^clean"]` chains — they serialize independent work for no benefit; Biome and Vitest don't need upstream packages built.
- Add `globalDependencies: ["**/.env.*local", "biome.json", "tsconfig.json"]` and declare `env`/`globalEnv` (both absent today).

## Phase 7 — Changesets + CI

- `pnpm changeset init`; add `.changeset/config.json` with `"access": "public"`, `"baseBranch": "master"`, and `ignore` for the private apps (only `@repo/ui` is publishable).
- **`.github/actions/setup`** — bump Node default `18` → **24** (it currently contradicts `engines`), `pnpm/action-setup@v2` → v4, `actions/setup-node@v3` → v5, `actions/checkout@v3` → v5. Add `--frozen-lockfile` to `pnpm install`. Cache the Playwright browser download (installed unconditionally on every run today).
- **`build.yml`** — add the missing `pnpm check-types`, `pnpm test`, and `pnpm test:e2e` steps (CI currently runs only `build` + `lint`, so **no test has ever run in CI**), plus Turbo remote-cache env wiring.
- **`release.yml`** — replace the current no-op (it sets `RELATIVE_CI_KEY`, never uses it, and only runs `pnpm build`) with `changesets/action@v1` doing version-PR / publish.
- Add `renovate.json` or `dependabot.yml` so the repo doesn't rot again — arguably the highest-leverage single file here.

## Phase 8 — Docs

- **Rewrite `README.md`.** Every path in it is wrong (`/apps/app`, `/apps/admin`, `/apps/docs`, `/apps/next-app`), it documents a `configs/prettier-config` that has never existed, omits `configs/vite-config`, and the license badge points at an unrelated repo (`Bessonov/monorepo-starter`). There are no install or run instructions. New README: prerequisites, quickstart, workspace table, per-task commands, a short "why this structure" section.
- **Update `CLAUDE.md`** to match the new reality: Biome instead of ESLint/Prettier, Vitest everywhere, Rsbuild replacing Webpack, catalogs, and delete the now-resolved "Known drift" section.

---

## Suggested commit sequence

Each step should leave the repo green, so bisecting stays useful:

1. Baseline cleanup + tree hygiene (Phase 0)
2. pnpm 11 + catalogs + Node 24 + lockfile regen (Phase 1, minus TS)
3. TypeScript 7 + tsconfig presets — **isolated, revertible** (Phase 1)
4. Biome in, ESLint/Prettier out (Phase 2, code changes)
5. Repo-wide `biome format --write` (Phase 2, formatting only)
6. `libs/ui`: exports map, peer deps, tsdown, Vitest config, new components (Phase 3)
7. Delete `app-webpack`, add `app-rsbuild` (Phase 4)
8. `app-vite`: Jest → Vitest, consume `@repo/ui` (Phase 4)
9. `app-next`: Next 16, consume `@repo/ui`, rename package (Phase 4)
10. `docs-storybook`: Storybook 10 (Phase 4)
11. Shared configs + turbo.json (Phases 5–6)
12. Changesets + CI (Phase 7)
13. Docs (Phase 8)

## Verification

Full gate, from a clean checkout:

```bash
rm -rf node_modules **/node_modules && pnpm install --frozen-lockfile
pnpm build && pnpm check-types && pnpm lint && pnpm test
pnpm --filter @repo/app-vite test:e2e
```

Targeted checks for the specific bugs this plan fixes:

1. **Library exports actually work** — `pnpm --filter @repo/ui build`, then confirm `libs/ui/dist/` has `index.js` / `index.mjs` / `index.d.ts` / `index.css`, and that `pnpm --filter @repo/app-next build` succeeds with `import '@repo/ui/styles.css'` in the layout. This is the check that proves Phase 3; it is impossible today.
2. **CSS class names are machine-independent** — build `libs/ui`, note the hashed class in `dist/index.css`, then build again from a copy of the repo at a different filesystem path and diff. The hashes must match, and no absolute path may appear in the output. Today `.m_62094e2d` and a `/Users/romanromanouski/...` comment are both baked in.
3. **Every app renders the shared library** — `pnpm dev` and load each app: Vite (5173), Rsbuild, Next (3000), Storybook (6006). Each must show a styled `Button` from `@repo/ui`. Use the Chrome MCP tools to screenshot all four; visually confirm the CSS-module styles applied (green background), not just that the element exists.
4. **Tests are real** — `pnpm test` must show >1 passing test per package, and each `libs/ui` test must run in jsdom. Sanity-check by breaking a component and confirming the suite goes red; the current `toEqual({})` assertion would not.
5. **e2e runs from the root** — `pnpm test:e2e` must now discover and run the Playwright spec via Turbo (the `e2e:test` / `test:e2e` name mismatch means this has never worked).
6. **Changesets** — `pnpm changeset` → select `@repo/ui` → `pnpm changeset version` and confirm only `@repo/ui` is versioned and the apps are ignored. Revert the generated changes.
7. **CI** — open a PR and confirm the workflow runs build, check-types, lint, test, and e2e on Node 24.
