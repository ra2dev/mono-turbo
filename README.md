# ts-monorepo-starter

A TypeScript monorepo template: a shared React component library, a Vite app and
a server-rendered React Router app. The point is the plumbing; the app features
are deliberately trivial. [MIT](./LICENSE).

## Features

- **Monorepo:** Turborepo, pnpm workspaces and one version catalog
- **Apps:** client-only Vite, and React Router with SSR
- **Backend:** Postgres with Drizzle, sign-in with Better Auth
- **UI library:** `@repo/ui` with CSS Modules, published through Changesets
- **Architecture:** layers and slices inspired by feature-sliced design, with
  import boundaries enforced by lint
- **Testing:** Vitest, Playwright, one Storybook with story and visual tests,
  coverage and performance budgets
- **Quality:** Biome, type checks, unused dependency checks
- **Security:** Content Security Policy and security headers
- **CI:** GitHub Actions for checks, audit and releases, Renovate for updates

## What's inside

| Workspace | What it is | Dev URL |
|---|---|---|
| `libs/ui` | `@repo/ui`, the only published package | |
| `apps/app-vite` | Client-only Vite app | http://localhost:5173 |
| `apps/app-shell` | React Router app with SSR | http://localhost:4200 |
| `apps/docs-storybook` | Storybook for all apps and libs | http://localhost:6006 |
| `configs/*` | Shared TypeScript, Vite and Playwright config | |

See [Architecture](./docs/architecture.md) for where code goes, and
[AGENTS.md](./AGENTS.md) for conventions.

## Installation

Needs Node >= 24, pnpm 11 and Postgres, from Docker or installed on your machine.

```bash
corepack enable
pnpm install
pnpm build
cp apps/app-shell/.env.example apps/app-shell/.env   # then set BETTER_AUTH_SECRET
# set up a database, see below
pnpm --filter @repo/app-shell db:migrate
pnpm --filter @repo/app-shell user:create you@example.com "Your Name"
pnpm dev
```

`app-shell` requires sign-in. There is no public sign-up: `user:create` prints a
generated password, or takes one from `USER_PASSWORD`.

After changing `apps/app-shell/app/shared/db/schema.ts`, run
`pnpm --filter @repo/app-shell db:generate --name <change>`, commit the SQL it
writes to `apps/app-shell/drizzle/`, and run `db:migrate`.

### Database

Either one works; `DATABASE_URL` in `apps/app-shell/.env` says which.

**Docker.** `.env.example` already points at it:

```bash
docker compose up -d --wait   # Postgres on port 5433
```

**Installed Postgres.** Create a role and a database, once:

```bash
psql -d postgres \
  -c "create role mono_turbo login createdb password 'mono_turbo'" \
  -c "create database mono_turbo owner mono_turbo"
```

Then set `DATABASE_URL=postgres://mono_turbo:mono_turbo@localhost:5432/mono_turbo`.

`pnpm test:e2e` uses a database of its own, `app_e2e`, which it creates. It
expects the Docker one; with an installed Postgres, set
`E2E_DATABASE_URL=postgres://mono_turbo:mono_turbo@localhost:5432/mono_turbo_e2e`.

### Commands

```bash
pnpm test            # unit tests (--project libs/ui for one workspace)
pnpm test:coverage   # what CI runs; fails below 85%
pnpm test:storybook  # every story as a test, needs Playwright Chromium
pnpm test:visual     # plus screenshots, needs Docker; -u updates baselines
pnpm test:e2e        # Playwright; app-shell is tested as a production build
pnpm check-types
pnpm lint            # Biome; `pnpm format` fixes
pnpm lint:boundaries # import rules between layers
pnpm lint:deps       # unused and undeclared dependencies
```

To install Chromium:

```bash
pnpm --filter @repo/docs-storybook exec playwright install chromium
```

### Production server

```bash
pnpm build
pnpm --filter @repo/app-shell db:migrate
PORT=3000 pnpm --filter @repo/app-shell start
```

The server also needs the three variables below without a default.

| Variable | Meaning |
|---|---|
| `PORT` | Required in production |
| `DATABASE_URL` | Postgres connection string, required |
| `BETTER_AUTH_SECRET` | Signs the session cookie, at least 32 characters, required |
| `BETTER_AUTH_URL` | The URL visitors use, required. Over https the cookie is `Secure` |
| `HOST` | Interface to listen on, optional |
| `NODE_ENV` | `production` (default), `development` or `test` |
| `CSP_REPORT_URI` | URL for Content Security Policy reports, optional |
| `SENTRY_DSN` | Turns Sentry on, optional |
| `SENTRY_ENVIRONMENT` | Name shown in Sentry, defaults to `NODE_ENV` |
| `SENTRY_TRACES_SAMPLE_RATE` | Share of requests and page loads traced, 0 to 1, default `0.1` |

`GET /healthz` is the liveness probe.

### Errors and performance

With `SENTRY_DSN` set, the server and the browser report errors and traces to
[Sentry](https://sentry.io): page loads, navigations, web vitals, loaders,
actions and database queries. Request bodies, cookies, headers, query strings
and user details are not collected.

For readable stack traces, build with `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` and
`SENTRY_PROJECT` set, which uploads the source maps.

### Releasing

Run `pnpm changeset` to describe a change to `@repo/ui`. On `master`, CI opens a
"Version Packages" PR; merging it publishes.
