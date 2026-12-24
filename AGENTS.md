# AGENTS.md

A Turborepo + pnpm template: `libs/ui` (the only published package), used by
`apps/app-vite` (client only) and `apps/app-shell` (React Router, `ssr: true`),
with one Storybook. The point is the plumbing, not the app features.

- [README.md](README.md): workspaces, commands, running the production server.
- [docs/architecture.md](docs/architecture.md): layers and slices. **Read it before
  adding or moving a file.**

## Commands

Node >= 24, pnpm 11.

```bash
pnpm build / dev / check-types / test:e2e   # through turbo
pnpm test            # vitest, all workspaces (--project libs/ui for one)
pnpm test:coverage   # what CI runs; fails below 85% for the whole repo
pnpm test:storybook  # stories and play functions, in the browser
pnpm test:visual     # plus snapshots, needs Docker; -u updates baselines
pnpm lint            # biome; `pnpm format` fixes
pnpm lint:boundaries # import rules between layers
pnpm lint:deps       # unused and undeclared dependencies, catalog entries
```

## Rules

- Shared dependency versions go in the `catalog:` block of `pnpm-workspace.yaml`;
  packages declare `"catalog:"`.
- Fix a lint, dependency or audit failure; do not ignore it. Add specs rather
  than lowering the coverage threshold.

### Tests and stories

- Specs are `*.spec.ts(x)` in `__tests__/` next to the code. The root
  `vitest.config.mts` picks up every workspace in `apps/` and `libs/`, so none
  needs its own config.
- Test routes with `createRoutesStub`, and loaders and actions by calling them.
- Write `*.stories.tsx` next to the component. The workspace needs
  `@storybook/react-vite` in `devDependencies` (and `storybook` if it imports
  `storybook/test`). Restart Storybook after a workspace's first story.
- A story never imports a `*.route.tsx` file. Keep app global CSS out of
  `preview.ts`, which all stories share.
- Every story is also a test; test interactions with `play`. Visual baselines
  are committed, made on arm64, and need updating after a Playwright upgrade.
  Tag a story that never renders the same twice `['!snapshot']`.
- `app-shell` e2e needs Postgres (Docker or installed, see the README) and uses
  a database of its own. Specs start signed in; `auth.e2e.ts` opts out.
- `app-shell` e2e runs against the built production server on :4210, never
  `pnpm dev`. It enforces a performance budget; raise a limit only on purpose.

### `app-shell` pages

- `routes.ts` runs in Node without Vite plugins: import only `@react-router/dev`,
  and use relative paths.
- Route modules are `ui/*.route.tsx`, data access is `api/*.server.ts`. Use
  `react-router`'s generic types, not the generated `+types`.
- A page's root route has the path `''`. Every route needs an explicit `id`: the
  default is an absolute file path, which ends up in the build.
- URL prefixes live only in `app/navigation.ts`.
- Every route requires a signed-in user, through the middleware in `root.tsx`.
  A public one is listed there in `publicPaths`.
- Change tables in `app/shared/db/schema.ts`, then `db:generate`; do not edit an
  applied migration.
- Throw `data(message, { status })` for bad input; an `ErrorBoundary` rethrows
  what it does not handle.
- After a form post, `redirect(url.pathname)`, not `request.url`, which keeps
  the `.data` suffix.
- Read preferences with `usePreferences()`. Only the root loader reads the cookie
  and only settings writes it.
- Load browser-only code with `lazy()` and render it after hydration.

### Module resolution

`paths` in `configs/typescript-config/base.json` map `@repo/ui` and
`@repo/feature-*` to their **source**. Do not add bundler aliases. Inside an app,
imports are relative.

### `libs/ui`

- Export new components from `src/index.ts`, and add a changeset.
- Keep `generateScopedName` and `transformer: 'postcss'` in `tsdown.config.ts`:
  they keep CSS class names identical across machines.

### Import boundaries

`.dependency-cruiser.cjs` enforces the architecture doc, and also that:

- apps do not import apps, and libs do not import apps, React Router or
  `*.server.ts`
- `libs/ui` and `configs` stay self-contained

A new top-level folder must be added to the config and the script. After changing
a rule, plant a violation and check that it is reported.
