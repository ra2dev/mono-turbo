# Plan: adopt bulletproof-react architecture in `ts-monorepo-starter`

> **Status: DRAFT — nothing here is implemented yet.**
>
> **Update 2026-12-20:** `app-rsbuild` and `app-next` were removed
> ([module-federation.md](./module-federation.md), phase 1); Vite is the only
> app toolchain. Text below that mentions three toolchains, Rsbuild or Next is
> kept as written; the main places carry a *Note*, and the rest (`app-next` /
> `app-rsbuild` details in T2, T6–T9) should be read as historical. D5 is
> `ADOPT`.
>
> This document is a working surface. Every topic below is a separate,
> independently droppable unit. Before implementation we walk the list and set
> each topic's `Decision:` line to one of:
>
> | Marker | Meaning |
> | --- | --- |
> | `ADOPT` | Build it as described. |
> | `ADOPT (modified)` | Build it, with the amendments written under *Amendments*. |
> | `DEFER` | Good idea, not this pass. Leave the section in the doc. |
> | `DROP` | Not wanted in this repo. Leave the section, with the reason. |
> | `OPEN` | Default. Not yet decided. |
>
> Keep `DROP`ped sections in the file rather than deleting them — the reason a
> starter *doesn't* do something is documentation too.

---

## 1. Why this document exists

[bulletproof-react](https://github.com/alan2207/bulletproof-react) is an
opinionated guide to structuring a **single React application**. This repo is a
**monorepo toolchain template**: three apps on three bundlers (Vite, Rsbuild,
Next — *now Vite only, see the note at the top*), one shared component library, shared configs, catalog-pinned versions,
CI. See `AGENTS.md` for the current architecture.

An audit against bulletproof-react found the split cleanly along one line:

- **Project standards & tooling** — largely already satisfied (strict TS,
  absolute imports, Biome, Vitest + RTL, Playwright, Storybook, CI).
- **Application architecture** — entirely absent, because the apps are ~20-line
  demos. No features, no API layer, no state management, no error handling, no
  auth, no code splitting.

This plan closes the second half without giving up what makes the repo useful:
that it demonstrates the *same* architecture surviving three different
toolchains.

### Reference index

All links point at `alan2207/bulletproof-react` on `master`.

| Chapter | Link |
| --- | --- |
| Project structure | [docs/project-structure.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md) |
| Project standards | [docs/project-standards.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-standards.md) |
| Components & styling | [docs/components-and-styling.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/components-and-styling.md) |
| API layer | [docs/api-layer.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/api-layer.md) |
| State management | [docs/state-management.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/state-management.md) |
| Testing | [docs/testing.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/testing.md) |
| Error handling | [docs/error-handling.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/error-handling.md) |
| Security | [docs/security.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/security.md) |
| Performance | [docs/performance.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/performance.md) |
| Deployment | [docs/deployment.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/deployment.md) |
| Application overview | [docs/application-overview.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/application-overview.md) |

---

## 2. Constraints and non-goals

**Constraints**

1. **No backend.** Everything must run from `pnpm dev` with no external service.
   The "API" is mocked (see [T4](#t4--api-layer)).
2. **Biome stays.** ESLint is not coming back for formatting/style. The one
   place ESLint is *considered* is import-boundary enforcement ([T3](#t3--import-boundaries)),
   and even there it's the fallback, not the first choice.
3. **The catalog is the version source of truth.** Every new shared dependency
   goes into `pnpm-workspace.yaml`'s `catalog:` block and is referenced as
   `"catalog:"`. No inline ranges.
4. **Three toolchains, one architecture.** Where Next's App Router forces a
   different idiom than Vite/Rsbuild (routing, error boundaries, middleware),
   that divergence is *content* — document it side by side rather than hiding it.
   *Note: no longer applies. `app-next` and `app-rsbuild` are removed, so there
   is only one toolchain and nothing to compare side by side.*
5. **Nothing gets slower.** `pnpm build`, `check-types`, `test` must stay green
   and the Turbo graph must stay correct.

**Non-goals**

- Building a real product. Features exist to demonstrate structure.
- Vendor lock-in to any SaaS (Sentry, Auth0, etc.). Placeholders only.
- Rewriting `libs/ui` into a design system.

---

## 3. Decisions to make before implementation

These block or reshape multiple topics. Resolve them first.

### D1 — Which app is the reference implementation?

*Note: moot. `app-vite` is the only app, so it is the reference; the
recommendation below is kept for the record.*

`OPEN` · **Recommendation: `app-vite` is the full reference; `app-next` gets a
parallel implementation of the parts that differ; `app-rsbuild` stays minimal.**

Doing all three fully triples the maintenance and teaches nothing new twice.
Doing only one hides exactly the toolchain differences the repo exists to show.
The middle path: `app-vite` carries the complete `features/` architecture;
`app-next` implements the same domain with App Router idioms (server components,
`error.tsx`, `middleware.ts`); `app-rsbuild` stays a thin consumer of `@repo/ui`
and proves the library build works.

Alternatives: (a) all three full, (b) `app-vite` only, (c) a fourth
`apps/app-reference` so existing demos stay untouched.

### D2 — What is the demo domain?

`OPEN` · **Recommendation: a small "discussions + comments" app**, matching
bulletproof-react's own sample so its docs map 1:1.

It gives us: list/detail routes, create/update/delete mutations, nested
resources, an ownership rule (comment author *or* admin can delete) that
exercises PBAC, and enough surface for meaningful tests.

Alternative: invent something smaller (a task list). Cheaper, but loses the
1:1 mapping to the reference docs.

### D3 — Shared code: new workspace libs, or per-app `src/lib`?

`OPEN` · **Recommendation: start per-app in `src/lib`, extract to `libs/*` only
when a second app actually consumes it.**

Candidates for eventual extraction: `libs/api-client`, `libs/auth`,
`libs/testing`. Extracting up front creates workspace packages with one consumer
and a `^build` edge in the Turbo graph for no benefit. But note this cuts
against D1 — if `app-next` implements the same domain, auth and the API client
*are* immediately shared. Resolve D1 first.

### D4 — Import-boundary enforcement tool

`OPEN` · **Recommendation: `dependency-cruiser`.**

bulletproof-react enforces unidirectional flow (`shared → features → app`) with
ESLint's `import/no-restricted-paths`. Options here:

| Option | Verdict |
| --- | --- |
| Biome `noRestrictedImports` | Already available, zero new tooling — but matches on import *specifier* patterns, not on "which file is importing", so it cannot express "a file under `features/a/` may not import from `features/b/`". Insufficient alone. |
| ESLint + `eslint-plugin-import` | Exactly bulletproof-react's setup — but reintroduces ESLint solely for this, plus its config, plus a second lint pass in CI. |
| **`dependency-cruiser`** | One root config, framework-agnostic, understands the whole monorepo including cross-workspace edges, emits a graph for docs. Runs as its own `pnpm lint:boundaries` script. |

Whichever we pick, it must be wired into CI or it will rot.

### D5 — Router for `app-vite`

`ADOPT` · **React Router (declarative, `createBrowserRouter`).**

*Note: [module-federation.md](./module-federation.md) requires React Router in
framework mode (SSR) for the host app. Whether `app-vite` itself gets a router
is that plan's open decision M2.*

There is currently *no router in any app* — `app-vite` renders a single
`App.tsx`. Routing is a hard prerequisite for route-level code splitting,
protected routes, and route-level error boundaries, so it can't be skipped.
React Router matches bulletproof-react's own choice. TanStack Router is the
credible alternative (better type safety, built-in loaders) at the cost of
diverging from the reference docs.

### D6 — How much of this lands in `libs/ui` vs. in apps?

`OPEN` · **Recommendation: `libs/ui` gains only presentational primitives**
(`Spinner`, `ErrorFallback`, `FormField`, `Dialog`). Anything that knows about
auth, routing, or data fetching stays in the app.

`libs/ui` is the only published package (Changesets, `libs/ui/package.json`);
polluting it with app concerns makes it unpublishable.

---

## 4. Topics

Each topic is self-contained. Order in §5.

---

### T1 — Feature-based project structure

`Decision: OPEN` · Ref: [project-structure.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md)

**Today.** `apps/app-vite/src/` is `App.tsx`, `main.tsx`, `App.spec.tsx`,
`vite-env.d.ts`, `css/normalize.css`. `apps/app-next/app/` is `layout.tsx`,
`page.tsx`, `name-form.tsx`. No layering of any kind.

**Proposed.** Adopt the standard tree, per app:

```
src/
  app/            # routes / app shell / providers — the composition root
    routes/
    provider.tsx  # all context providers, one place
    router.tsx
  components/     # shared, app-wide, feature-agnostic components
  config/         # env parsing + app constants
  features/       # the meat — one folder per domain slice
    discussions/
      api/        # one file per request + its query/mutation hook
      components/
      hooks/
      types/
      utils/
  hooks/          # shared hooks
  lib/            # preconfigured third-party clients (api-client, auth, …)
  stores/         # global state stores
  testing/        # test utils, MSW handlers, custom render
  types/          # shared types
  utils/          # shared utils
```

Two rules that carry most of the value:

1. **No cross-feature imports.** `features/a` never imports from `features/b`;
   composition happens in `app/`. Enforced by [T3](#t3--import-boundaries).
2. **No feature-level barrel `index.ts`.** Import from the exact path
   (`@/features/discussions/components/discussions-list`). Barrels defeat
   tree-shaking and create import cycles. *(Note: this is the opposite of what
   `libs/ui/src/index.ts` does — correctly so. A published package's entry point
   is a public API; a feature folder is not.)*

**For `app-next`:** `src/features/` and `src/lib/` are identical; `src/app/`
is replaced by Next's `app/` router directory, which stays thin — route files
import feature components and do nothing else. *Note: `app-next` is removed;
ignore.*

**Files touched.** New tree under `apps/app-vite/src/`; `apps/app-next/`
restructured to `src/` + `app/`; tsconfig `paths` gains `"@/*": ["./src/*"]`
in each app; `configs/vite-config` and `configs/vitest-config` gain the matching
alias so tests resolve it.

**Open questions.**
- `@/` alias in all apps, or a per-app prefix? (Recommend `@/` everywhere —
  bulletproof-react's convention, and it never collides with `@repo/*`.)
- Does `app-rsbuild` get the tree too, or stay minimal? (Depends on D1.)

---

### T2 — Project standards: pre-commit, commits, env validation

`Decision: OPEN` · Ref: [project-standards.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-standards.md)

**Today.** Biome covers lint + format. TS is strict. CI runs everything. What's
missing: nothing runs *before* a commit (no `.husky/`), commit messages are
unconstrained, and there is no runtime env-var validation.

**Proposed.**
- `husky` + `lint-staged` → `biome check --write` on staged files. Fast, since
  Biome is fast.
- `commitlint` with `@commitlint/config-conventional`. This has a second payoff:
  the repo already uses **Changesets**, and conventional commits make the
  changeset/release story coherent.
- `src/config/env.ts` per app: parse `import.meta.env` / `process.env` through
  a Zod schema at startup and fail loudly. Each bundler exposes env differently
  (`import.meta.env.VITE_*`, `process.env.PUBLIC_*`, `process.env.NEXT_PUBLIC_*`)
  — a genuinely useful thing for this repo to demonstrate.

**Open questions.**
- Are pre-commit hooks wanted at all? They're friction, and CI already catches
  everything. Some teams deliberately skip them.
- Zod adds a runtime dependency to every app. Acceptable? (Likely yes — it's
  also wanted for forms in [T5](#t5--state-management) and API validation.)

---

### T3 — Import boundaries

`Decision: OPEN` · Ref: [project-structure.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md#unidirectional-codebase)

**Today.** Nothing prevents any file from importing any other file. Biome has
no type-aware or path-aware rules.

**Proposed.** Encode the unidirectional rule (`shared → features → app`) in
whichever tool D4 selects, with these edges forbidden:

| From | May not import |
| --- | --- |
| `src/features/*` | `src/app/**` |
| `src/features/a/**` | `src/features/b/**` (any sibling) |
| `src/components`, `src/hooks`, `src/lib`, `src/utils` | `src/features/**`, `src/app/**` |
| `libs/ui` | anything in `apps/**` |

Plus a monorepo-level edge worth enforcing that bulletproof-react doesn't have:
**`configs/*` must not depend on `apps/*` or `libs/*`.**

**Files touched.** `.dependency-cruiser.cjs` (or equivalent) at root; a
`lint:boundaries` script; a step in `.github/workflows/build.yml`'s `verify` job.

**Risk.** The rule is worthless if it isn't in CI, and annoying if it's too
strict early. Land it *after* [T1](#t1--feature-based-project-structure) so it
codifies a structure that already exists.

---

### T4 — API layer

`Decision: OPEN` · Ref: [api-layer.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/api-layer.md)

**Today.** No data fetching anywhere. `useState` only.

**Proposed.**
- `src/lib/api-client.ts` — a single configured client instance. Interceptors
  attach auth headers, unwrap responses, and normalize errors into one
  `ApiError` shape. `fetch`-based wrapper preferred over axios (one less
  dependency, and it works unchanged in Next server components).
- **TanStack Query** for all server-cache state, with a shared `queryConfig`
  (`staleTime`, retry policy) in `src/lib/react-query.ts`.
- **One file per request**, colocated in the feature: the request function, its
  input/output types, and the `useX` hook that wraps it — e.g.
  `features/discussions/api/get-discussions.ts` exporting `getDiscussions` +
  `useDiscussions`. Components never call the client directly.
- **MSW** provides the backend, in the browser during `dev` and in Node during
  tests, from one shared set of handlers.

**Open questions.**
- Do we validate API responses with Zod at the boundary? (Correct, and a good
  demo; costs bundle size and boilerplate.)
- Where do the MSW handlers live so *all three apps* + Storybook share them —
  `libs/mocks`? This is the strongest candidate for an early D3 extraction.
- Does `app-next` demonstrate server-side fetching in RSCs *and* client-side
  TanStack Query, or pick one? (Both is more honest and more work.)

---

### T5 — State management

`Decision: OPEN` · Ref: [state-management.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/state-management.md)

**Today.** `useState` in `App.tsx`. That's the whole story.

**Proposed.** Demonstrate the five kinds bulletproof-react distinguishes,
because the *taxonomy* is the lesson:

| Kind | Tool | Demo |
| --- | --- | --- |
| Component state | `useState` / `useReducer` | already present |
| Application state | **Zustand** | notifications store, UI prefs |
| Server cache state | **TanStack Query** | [T4](#t4--api-layer) |
| Form state | **React Hook Form + Zod** | create/edit discussion form |
| URL state | router search params | list filters + pagination |

The point to make loudly: **most state people put in a global store is server
cache state and belongs in TanStack Query.** Zustand's store here is
deliberately tiny — notifications and nothing else.

**Open questions.**
- Zustand vs. Jotai vs. plain Context? (Context is free but re-renders badly;
  Zustand is bulletproof-react's pick.)
- Is a form library justified in a starter, or is a native `<form>` + Zod
  `safeParse` enough to show the seam?

---

### T6 — Error handling

`Decision: OPEN` · Ref: [error-handling.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/error-handling.md)

*This is one of the three chapters flagged as having no counterpart here.
Expanded accordingly.*

**Today.** Zero error handling of any kind. A throw anywhere in
`apps/app-vite/src/App.tsx` unmounts the entire React tree and leaves a blank
white page with a console stack trace. Same in `app-rsbuild`. `app-next` gets a
generic Next error page only because the framework ships one — nothing in this
repo configures it.

**Why it matters for a starter.** Error handling is the difference between "one
widget failed" and "the product is down". It's also the single thing most
commonly bolted on far too late, because it needs to be threaded through
routing, data fetching, and the provider tree — all of which are being built in
this plan anyway. Doing it now is nearly free; doing it later is a refactor.

**Proposed — four distinct layers.**

**(a) Component-level error boundaries.** React error boundaries only catch
errors thrown during *render*, in lifecycle, and in constructors of components
*below* them — not in event handlers, not in `setTimeout`, not in async code.
That constraint dictates placement. Use `react-error-boundary` (hooks-friendly,
gives `resetErrorBoundary`) at three granularities:

- **Root**, inside `app/provider.tsx`, wrapping everything — the last line of
  defense, renders a full-page "something went wrong / reload" fallback.
- **Per route**, so a broken detail page keeps the app shell, nav, and back
  button alive.
- **Around independently-failable widgets** — a sidebar, a chart, a comments
  list. A failure there degrades one panel instead of the page.

Each boundary pairs a fallback with a reset. With TanStack Query, wire
`QueryErrorResetBoundary` so "Try again" actually refetches instead of
re-rendering the same failed cache entry.

**(b) API error handling, centrally.** The `api-client` interceptor from
[T4](#t4--api-layer) is the one place network failures are interpreted:
normalize every failure into an `ApiError { status, message, code }`, push a
notification onto the Zustand store, and special-case `401` → clear auth state
and redirect to login. Individual call sites then never write error-toast code.

Distinguish *expected* errors (422 validation → render inline on the form) from
*unexpected* ones (500 → notification + report). Only the latter are boundary
material.

**(c) Async/suspense errors.** TanStack Query's `throwOnError` (or
`useSuspenseQuery`) routes query failures into the nearest error boundary
instead of leaving every component to render its own `if (error)` branch.
Decide per-query which behavior is wanted — this is a real design choice worth
demonstrating both sides of.

**(d) Error reporting.** A `src/lib/report-error.ts` seam that currently just
`console.error`s, with a comment showing where `Sentry.captureException` would
go. No vendor SDK — the point is the seam, not the service.

**Next.js divergence — deliberately kept visible.** *Note: `app-next` is
removed, so there is no comparison to show; kept for reference.* App Router has file
conventions that replace explicit boundaries: `app/error.tsx` (per-segment,
client component, receives `reset()`), `app/global-error.tsx` (catches errors in
the root layout itself and must render its own `<html>`/`<body>`),
`app/not-found.tsx`, and `error.tsx` **does not** catch errors in server
components' data fetching the same way client errors are caught. Showing
`app-vite`'s explicit `<ErrorBoundary>` tree next to `app-next`'s file
conventions, doing the same job, is exactly the kind of comparison this repo is
for.

**Also needed.** A `libs/ui` `ErrorFallback` presentational component (D6 says
presentational-only, so it takes `error` + `onReset` props and knows nothing
about routing).

**Testing.** A spec that renders a deliberately-throwing child and asserts the
fallback appears — with `console.error` stubbed, since React logs caught
boundary errors loudly and will pollute the test output.

**Open questions.**
- Toast/notification UI: build a minimal one in `libs/ui`, or pull in a library?
- Does the root boundary offer "reload" or attempt a soft reset?

---

### T7 — Security: auth and authorization

`Decision: OPEN` · Ref: [security.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/security.md)

*Second of the three flagged chapters. Expanded accordingly.*

**Today.** No concept of a user. No login, no session, no protected anything,
no roles. Every route in every app is public because every app has one page.

**Why it matters for a starter.** Auth is the most-copied and most-miscopied
part of any React codebase. A template that shows the *shape* — where the token
lives, where the redirect happens, how a permission check is expressed — saves
more time than any amount of build config, and gets the security-relevant
defaults right by construction.

**Proposed — five pieces.**

**(a) Auth state and the session.** A `src/lib/auth.tsx` exposing
`useUser()`, `login()`, `logout()`, `register()` — backed by TanStack Query so
the current user is *server cache state*, not a duplicated global store. (This
is the same argument as [T5](#t5--state-management): the user object comes from
the server, so it belongs in the query cache with a single source of truth and
automatic invalidation on login/logout.)

**(b) Token storage — the decision that actually matters.** Options, ordered by
bulletproof-react's preference:

1. **`httpOnly`, `Secure`, `SameSite` cookie set by the server.** JS cannot read
   it, so XSS cannot exfiltrate it. Requires CSRF protection. This is the
   recommended default, and the one the mock backend should model.
2. **In-memory only.** Safe from persistent theft, lost on refresh, needs a
   silent-refresh flow.
3. **`localStorage`.** Convenient, and readable by any injected script. The
   template should demonstrate this only as a labeled anti-pattern, if at all.

Since our backend is MSW ([T4](#t4--api-layer)), the cookie is simulated — the
code shape is what's being taught.

**(c) Route protection.** `app-vite`: a `<ProtectedRoute>` wrapper that reads
`useUser()`, renders a loader while resolving, and redirects to
`/login?redirectTo=<current>` when absent — preserving the return path, which
is the detail everyone omits. `app-next`: the same job via `middleware.ts` on a
matcher, plus a server-side session check in the layout. Again, the divergence
is the content.

**(d) RBAC and PBAC.** Two levels, both needed:

- **Role-based** — a `ROLES` const (`ADMIN` / `USER`), and a
  `useAuthorization()` hook exposing `checkAccess({ allowedRoles })`.
- **Policy-based** — for rules that depend on the *specific entity*, not just
  the role. The canonical example: *a comment may be deleted by its author, or
  by an admin.* Expressed as a `POLICIES` map of
  `(user, resource) => boolean` predicates.

Both surface through one `<Authorization allowedRoles={…} policyCheck={…}>`
component that renders children or a fallback, so guarding a delete button is
one wrapper. This is exactly why D2 recommends the comments domain — without
per-entity ownership there's nothing to demonstrate PBAC *with*.

**(e) The honest caveat, stated in the code.** Client-side authorization is
**UX, not security**. Hiding a button prevents mistakes; it prevents nothing
else. Every check must exist on the server, which is the only authority. A
starter that omits this sentence teaches the wrong lesson, so it goes in a
comment at the top of the authorization module and in the README section.

**Also in scope from the security chapter.**
- **XSS**: never `dangerouslySetInnerHTML` without DOMPurify; show the
  sanitized-markdown case since discussions have bodies.
- **CSP headers**: `next.config.ts` `headers()` for `app-next`; a note that
  Vite/Rsbuild dev servers need the host to supply them in production.
- **Dependency auditing**: `pnpm audit` in CI, alongside the existing Renovate
  setup in `renovate.json`.

**Open questions.**
- Mock auth via MSW only, or wire a real provider as an optional branch?
- Does auth live in `libs/auth` from day one? (Immediately shared if D1 says
  `app-next` also implements it — see D3. *Note: `app-next` is removed.*)
- Do we demo refresh-token rotation, or is that past the point of usefulness for
  a template?

---

### T8 — Performance and code splitting

`Decision: OPEN` · Ref: [performance.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/performance.md)

*Third of the three flagged chapters. Expanded accordingly.*

**Today.** Nothing is split, measured, or budgeted. `app-vite` and
`app-rsbuild` each produce one bundle for one page — which is *correct* for one
page, and precisely why there's no pattern to copy. `app-next` gets per-route
splitting for free from the framework, which the repo neither uses nor
documents. No bundle analysis, no size budget, no lazy loading anywhere.

**Why it matters for a starter.** Code splitting is a structural property: it
follows the route boundaries and the provider tree. Retrofitting it into an app
whose imports all funnel through one `App.tsx` means restructuring. Since
[T1](#t1--feature-based-project-structure) and [D5](#d5--router-for-app-vite)
are creating those boundaries anyway, the split points come almost free — but
only if we set them up as we go.

**Proposed.**

**(a) Route-level splitting.** Depends on D5 (there is no router yet). Once
routing exists: `React.lazy()` + `<Suspense>` per route in `app-vite`/
`app-rsbuild`, each route lazily importing its feature. Pair every lazy boundary
with an error boundary from [T6](#t6--error-handling) — a chunk that fails to
load throws, and without a boundary that's the blank page again. `app-next`
splits per route automatically; its lesson is *what you still have to do
manually*, i.e. `next/dynamic`.

**(b) Component-level splitting.** For genuinely heavy, conditionally-rendered
things — a chart library, a rich-text editor, a modal's contents. Demonstrate
one real case (e.g. a markdown editor in the discussion form) rather than
sprinkling `lazy()` decoratively; splitting something small makes things
*slower* by adding a request.

**(c) Measurement, per toolchain** — the highest-value item, because it's the
part that is genuinely repo-specific. *Note: only the `app-vite` row applies
now.*

| App | Tool |
| --- | --- |
| `app-vite` | `rollup-plugin-visualizer` |
| `app-rsbuild` | `@rsdoctor/rspack-plugin` |
| `app-next` | `@next/bundle-analyzer` |

Wire these behind a shared `ANALYZE=1` env var — `turbo.json` already declares
`ANALYZE` under `build.env`, so the hook exists and is currently unused. Add an
`analyze` script per app.

**(d) A size budget in CI.** `size-limit` (or dependency-cruiser's metrics) over
`libs/ui/dist`, failing the build on regression beyond a threshold. This makes
the library's tree-shakability a *tested* property rather than an aspiration.

**(e) `libs/ui` bundle hygiene.** Partly already right, and worth verifying
rather than assuming:
- `"sideEffects": ["**/*.css"]` — already correct in `libs/ui/package.json`.
- `treeshake: true` and `deps.neverBundle` for React — already set in
  `libs/ui/tsdown.config.ts`.
- **Open item:** the build emits a *single* `src/index.ts` entry, so all CSS
  modules land in one `dist/style.css`. A consumer importing only `Button` still
  ships every component's CSS. Whether to move to multi-entry / preserved
  modules is a real question with a real cost (a more complex `exports` map and
  a bigger public surface) — flagged, not assumed.

**(f) React-level performance.** Memoization guidance (measure first), list
virtualization if a list gets long enough to warrant it, image and font handling
(`next/image`; the Geist `.woff` files already in `apps/app-next/app/fonts/`).
Also worth a decision: **React Compiler** — React 19 is already on the catalog,
and enabling it changes the memoization advice substantially.

**Open questions.**
- Is a CI size budget wanted, or is it noise for a template?
- Does the `libs/ui` multi-entry question get resolved here or split into its
  own plan?
- React Compiler: adopt, or document as a deliberate not-yet?

---

### T9 — Testing

`Decision: OPEN` · Ref: [testing.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/testing.md)

**Today.** Genuinely good already: Vitest + jsdom everywhere, RTL with an
explicit `cleanup()` in `configs/vitest-config/setup.ts` (required because
`globals: false`), Playwright E2E in `app-vite`, Storybook as the visual check.

**Proposed — the gaps only.**
- **MSW** for API mocking, sharing one handler set with dev and Storybook
  ([T4](#t4--api-layer)).
- **`src/testing/`**: a custom `render` that wraps in all app providers (query
  client, router, auth), data generators/factories, and `waitFor` helpers — so
  tests don't each rebuild the provider tree.
- **Integration tests over unit tests** for features: render a feature at its
  entry point against MSW and assert on user-visible behavior. Currently every
  spec is a single-component unit test.
- **E2E covering the real flows** once they exist: login → create discussion →
  comment → delete. The existing `e2e/main.e2e.ts` asserts on a static page.
- Coverage thresholds — `@vitest/coverage-v8` is already a dependency in
  `libs/ui` but no threshold is configured.

**Open questions.**
- Does the custom `render` live in `configs/vitest-config` (shared, but couples
  the config package to app providers) or per-app `src/testing/`? Probably the
  latter — see D3.
- Storybook + MSW via `msw-storybook-addon`, so stories of data-driven
  components work?

---

### T10 — Components and styling

`Decision: OPEN` · Ref: [components-and-styling.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/components-and-styling.md)

**Today.** `libs/ui` has `Button`, `Card`, `Input`, each a folder with
`index.tsx` + `*.module.css` + `*.spec.tsx`, all re-exported from
`src/index.ts`. CSS modules with a reproducible-hash build (see `AGENTS.md` —
that `generateScopedName` is load-bearing, do not touch it). Storybook covers
all three.

**Proposed.**
- More primitives, driven by what the other topics need: `Spinner`,
  `ErrorFallback` ([T6](#t6--error-handling)), `Dialog`, `Notification`,
  `FormField`, `Table`, `Link`.
- Document the colocation convention explicitly: a component lives with its
  styles, its test, and its story.
- **Keep the barrel** in `libs/ui/src/index.ts` — a published package's entry
  point is a public API contract, unlike a feature folder ([T1](#t1--feature-based-project-structure)).
  Worth an explicit note so the two rules don't look contradictory.
- Add a changeset for the new components; `@repo/ui` is the only versioned
  package.

**Open questions.**
- Headless primitives (Radix / React Aria) for `Dialog`, or hand-rolled? A dialog
  done accessibly by hand is a lot of code; a dependency conflicts with the
  "minimal starter" framing.
- Do stories become the accessibility check via `@storybook/addon-a11y`?

---

### T11 — Deployment, CI, and docs

`Decision: OPEN` · Ref: [deployment.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/deployment.md)

**Today.** `.github/workflows/build.yml` runs `verify` (build, check-types,
lint, test) and `e2e`. `release.yml` runs Changesets. No deploy step, no
preview environments.

**Proposed.**
- CI gains: `lint:boundaries` ([T3](#t3--import-boundaries)), `pnpm audit`
  ([T7](#t7--security-auth-and-authorization)), size budget
  ([T8](#t8--performance-and-code-splitting)) — each only if its topic is adopted.
- A documented (not necessarily wired) deploy path per app, since all three
  differ: static output for Vite/Rsbuild, Node/serverless for Next. *Note: only
  the Vite path remains.*
- **`README.md` and `AGENTS.md` both need updating** — `AGENTS.md` currently
  describes a repo with no application architecture, and will be actively
  misleading the moment [T1](#t1--feature-based-project-structure) lands.
- A short `docs/architecture.md` mapping each convention here back to its
  bulletproof-react chapter, so the lineage is explicit.

**Open questions.**
- Preview deployments per PR — in scope, or vendor lock-in we said we'd avoid?

---

## 5. Suggested sequencing

Dependencies are real here; several topics are blocked on others.

| Phase | Topics | Rationale |
| --- | --- | --- |
| **0** | Resolve D1–D6 | Everything downstream reshapes based on these. |
| **1** | [T1](#t1--feature-based-project-structure) structure, [T2](#t2--project-standards-pre-commit-commits-env-validation) standards | Folders and aliases first; cheap, and everything else lands inside them. |
| **2** | D5 router, [T4](#t4--api-layer) API + MSW, [T5](#t5--state-management) state | The functional core. Router before splitting; MSW before integration tests. |
| **3** | [T6](#t6--error-handling) errors, [T7](#t7--security-auth-and-authorization) auth/RBAC | Both thread through the provider tree and routing from phase 2. |
| **4** | [T8](#t8--performance-and-code-splitting) splitting + analysis | Needs routes and features to exist before there's anything to split. |
| **5** | [T3](#t3--import-boundaries) boundaries, [T9](#t9--testing) testing, [T10](#t10--components-and-styling) components | Boundaries codify a settled structure; tests cover finished behavior. |
| **6** | [T11](#t11--deployment-ci-and-docs) CI + docs | Last, so the docs describe what actually shipped. |

Phases 1–2 are one coherent chunk of work and probably one PR each per app.
Phases 3–5 are independently shippable.

---

## 6. What this plan explicitly does not do

- Turn the repo into a product. Features are demonstrations.
- Adopt any hosted service (auth provider, error tracker, analytics).
- Replace Biome, Turbo, pnpm catalogs, Changesets, or the `libs/ui` CSS-modules
  build — the existing toolchain story is the repo's strongest asset and stays
  exactly as documented in `AGENTS.md`.
- Change `libs/ui`'s `generateScopedName` hashing (`libs/ui/tsdown.config.ts`),
  which is deliberately path-relative for reproducible builds.

---

## 7. Changelog of this document

| Date | Change |
| --- | --- |
| 2026-08-16 | Initial draft. All topics `OPEN`. |
