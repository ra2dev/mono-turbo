# Plan: adopt bulletproof-react architecture in `ts-monorepo-starter`

> **Status: IN PROGRESS.** Structure (T1) and import boundaries (T3) are done.
> The other topics are open; most are partly covered by the code that exists.
>
> Every topic is a separate, independently droppable unit. Its `Decision:` line
> is one of:
>
> | Marker | Meaning |
> | --- | --- |
> | `ADOPT` | Build it as described. |
> | `ADOPT (modified)` | Take bulletproof-react's idea, adapted to this repo as described. |
> | `DEFER` | Good idea, not this pass. Leave the section in the doc. |
> | `DROP` | Not wanted in this repo. Leave the section, with the reason. |
> | `OPEN` | Not yet decided. |
>
> Keep `DROP`ped sections: the reason a starter *doesn't* do something is
> documentation too.

---

## 1. Goal and scope

[bulletproof-react](https://github.com/alan2207/bulletproof-react) is an
opinionated guide to structuring a **single React application**. This repo is a
**monorepo template**. The goal is to apply the guide's ideas where they fit and
to say why where they don't.

The reference app is **`apps/app-shell`**, a server-rendered React Router app.
bulletproof-react's terms map onto it like this:

| bulletproof-react | Here |
| --- | --- |
| feature folder | a workspace package, `modules/<name>` |
| `app/` (composition root) | `apps/app-shell/app` |
| shared app code | `libs/shell` |
| shared components | `libs/ui` |
| API layer | route `loader`s and `action`s calling `*.server.ts` |

`AGENTS.md` describes the architecture in full.
[spa-ssr.md](./spa-ssr.md) covers the design of `app-shell`.

### Constraints

1. **No external services.** Everything runs from `pnpm dev`; data is mocked in
   the modules' `*.server.ts` files.
2. **Biome stays** the only linter and formatter. Import rules, which it does
   not cover, are dependency-cruiser's job.
3. **The catalog is the version source of truth.** Every new shared dependency
   goes into the `catalog:` block of `pnpm-workspace.yaml`.
4. **Nothing gets slower.** `pnpm build`, `check-types` and `test` stay green
   and the Turbo graph stays correct.

### Non-goals

- Building a real product. Features exist to demonstrate structure.
- Adopting a hosted service (auth provider, error tracker, analytics). Show the
  seam where one would plug in.
- Turning `libs/ui` into a design system.
- Replacing Turbo, pnpm catalogs, Changesets or the `libs/ui` CSS-modules
  build. In particular, `generateScopedName` in `libs/ui/tsdown.config.ts` is
  path-relative on purpose, for reproducible builds.

---

## 2. Decisions

### Settled

| # | Question | Decision | Choice and reason |
| --- | --- | --- | --- |
| D1 | Reference app | `ADOPT (modified)` | `app-shell`. It has the routes, server and modules that the topics need. |
| D2 | Demo domain | `ADOPT (modified)` | The four existing modules: chat, translate, settings, video-editor. Together they cover server data, URL state, forms and browser-only code. |
| D3 | Shared code | `ADOPT (modified)` | A feature is a workspace package. App code that every module uses goes in `libs/shell`. |
| D4 | Boundary tool | `ADOPT` | `dependency-cruiser`. It checks resolved paths, so a relative import into another package is caught too. |
| D5 | Router | `ADOPT (modified)` | React Router framework mode with `ssr: true`. |

### D6 — Does `libs/ui` stay presentational-only?

`OPEN` · **Recommendation: yes.** `libs/ui` is the only published package, so
app concerns would make it unpublishable. It is already true in practice:
routing, preferences and the root error boundary are in `libs/shell`, and
`lint:boundaries` stops `libs/ui` from importing other libs.

### D7 — What happens to `app-vite`?

`OPEN`. `app-vite` is a single `App.tsx` with no router, and its Playwright
suite checks a static page. `app-shell` demonstrates everything architectural.

- **Keep it minimal:** a plain client-only consumer of `@repo/ui`, showing that
  the library works outside React Router. This is how it stands today (M2 in
  `spa-ssr.md`).
- **Remove it:** one app, less CI. The e2e config, `AGENTS.md` and the setup
  script (objective 18) all get simpler.

---

## 3. Topics

### T1 — Project structure

`Decision: ADOPT (modified)` · **Done** · Ref: [project-structure.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md)

**Current state.** Each feature is a package with `src/routes.ts`,
`src/routes/*.tsx` and, where it has data, `*.server.ts`. `app-shell` mounts
the modules and chooses their URL prefixes. Two rules carry most of the value:

1. **No imports between modules.** Composition happens in the app. Enforced by
   [T3](#t3--import-boundaries).
2. **No feature-level barrel.** A module exposes only its `./routes` entry.
   `libs/ui/src/index.ts` is a barrel on purpose: a published package's entry
   point is a public API.

**Remaining work.** None.

---

### T2 — Project standards

`Decision: OPEN` · Ref: [project-standards.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-standards.md)

**Current state.** TypeScript is strict, and Biome covers lint and format.
`apps/app-shell/app/env.server.ts` validates the server's environment at
startup and reports every problem at once, without a schema library. There are
no client env vars to validate. Nothing runs before a commit, and commit
messages are unconstrained.

**Remaining work.**
- `husky` + `lint-staged`, running `biome check --write` on staged files.
- `commitlint` with `@commitlint/config-conventional`.

**Open questions.**
- Are pre-commit hooks wanted at all? They add friction, and CI already catches
  lint and format problems.
- Are conventional commits worth it when Changesets already drives releases?

---

### T3 — Import boundaries

`Decision: ADOPT (modified)` · **Done** · Ref: [project-structure.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md#unidirectional-codebase)

**Current state.** `.dependency-cruiser.cjs` lists what each layer may import
and rejects any other workspace import. It also limits what a module's
`routes.ts` may import and which files may import `*.server.ts`.
`pnpm lint:boundaries` runs in CI. The full table is under *Import boundaries*
in `AGENTS.md`.

**Known limit.** The `*.server.ts` check is per file, so it cannot tell a loader
from a component in the same route file.

**Remaining work.** None. A new top-level folder needs its own rule and an entry
in the script.

---

### T4 — API layer

`Decision: OPEN` · Ref: [api-layer.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/api-layer.md)

**Current state.** Loaders and actions call data functions in `*.server.ts`, and
the server renders the result. Components never fetch directly. Mock data lives
in the same files, so neither `pnpm dev` nor the tests need a backend.

**Recommendation: `DROP` TanStack Query and MSW.** React Router already loads
data, revalidates it after an action and handles pending states, and there are
no browser requests to an API for MSW to intercept. Revisit if a module needs
polling or optimistic caching beyond what `useFetcher` offers.

**Remaining work.** None if the recommendation is accepted.

**Open questions.**
- When a module gets a real backend, should its responses be validated with a
  schema library at the `*.server.ts` boundary?

---

### T5 — State management

`Decision: OPEN` · Ref: [state-management.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/state-management.md)

**Current state.** Each kind of state has a home, without a state library:

| Kind | Where it lives | Example |
| --- | --- | --- |
| Component | `useState` | the video editor |
| Server data | loaders and actions | chat |
| URL | search params | translate |
| Form | `<form>` + action, works without JavaScript | settings |
| Preferences | cookie, read by the root loader | theme and language |

The lesson to keep visible: most state that people put in a global store is
server data and belongs in a loader.

**Recommendation: `DROP` Zustand and React Hook Form.** Nothing here needs a
global client store, and a native form posting to an action is the idiom.

**Remaining work.** None if the recommendation is accepted.

---

### T6 — Error handling

`Decision: OPEN` · Ref: [error-handling.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/error-handling.md)

**Current state.**
- `libs/shell` has the root `ErrorBoundary`. Chat, settings and translate have
  their own. Settings' boundary shows its "could not be saved" message for any
  error, including unexpected ones. The video editor has none, so a failed load
  of its chunk reaches the root boundary.
- Missing or invalid input throws `data(message, { status })`. The e2e suite
  checks the 404 and 400 statuses. Chat returns an empty-message error to its
  form, which shows it inline.
- `handleError` in `apps/app-shell/app/entry.server.tsx` logs server errors and
  skips 4xx responses and cancelled requests.

**Remaining work.**
- **A client-side reporting seam.** One `reportError` function that logs to the
  console and marks where an error tracker would go. Browser errors are not
  reported anywhere today.
- **A boundary around independently failing widgets**, starting with the lazy
  video editor, so a failed chunk degrades one panel instead of the page. It
  needs a reset that actually retries.
- **Make settings' boundary rethrow** what it does not handle, as `AGENTS.md`
  requires of modules.
- **An `ErrorFallback` component in `libs/ui`**, taking `error` and `onReset`
  props and knowing nothing about routing (D6).
- **Specs** that render a throwing child and assert on the fallback.

React boundaries only catch errors thrown while rendering, not in event handlers
or timers. The reporting seam has to cover those separately.

**Open questions.**
- Is a notification (toast) component needed for errors that should not replace
  the page? If so, build a minimal one in `libs/ui` or use a library?
- Should the root boundary offer a full reload or try a soft reset?

---

### T7 — Security: authentication and authorization

`Decision: OPEN` · Ref: [security.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/security.md)

**Current state.** `apps/app-shell/app/security.server.ts` sets a nonce-based
Content-Security-Policy in production, plus `X-Content-Type-Options`,
`Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` and
`Strict-Transport-Security`. No code uses `dangerouslySetInnerHTML`. There is no
user, session, role or protected route.

**Remaining work.**

**(a) Session.** Login and logout as actions, with mocked users. The session is
a signed cookie that is `httpOnly`, `Secure` and `SameSite`: JavaScript cannot
read it, so injected script cannot steal it. Never keep the token in
`localStorage`, which any injected script can read. State-changing requests also
need CSRF protection.

**(b) Current user.** Read from the session in a loader, so the user is server
data with one source of truth and not a copy in a client store.

**(c) Route protection.** The loader redirects to
`/login?redirectTo=<current path>` when there is no session. Accept only
same-origin paths in `redirectTo`. Every loader and action that needs a user
checks for one itself: a check in a parent route does not protect its children.

**(d) Authorization**, at two levels:
- **Role-based (RBAC):** `ADMIN` and `USER`.
- **Policy-based (PBAC):** rules about a specific entity, written as
  `(user, resource) => boolean`. The demo case is deleting a chat message, which
  its author or an admin may do. Messages have no owner today, so this needs an
  author on each message.

Hiding a button from someone who may not use it is **UX, not security**. The
action must run the same check. State this in the authorization code and in the
README.

**(e) Dependency audit.** `pnpm audit` in CI, alongside Renovate.

If a module ever renders user-supplied HTML or markdown, sanitize it first.

**Open questions.**
- Does auth live in `libs/shell` or its own `libs/auth`?
- What severity should make `pnpm audit` fail the build?
- `Secure` requires HTTPS, and the preferences cookie leaves it off because the
  server may sit behind a plain-HTTP proxy. How should the session cookie be
  configured for local production runs?

---

### T8 — Performance

`Decision: OPEN` · Ref: [performance.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/performance.md)

**Current state.**
- Framework mode splits code per route.
- The video editor is behind `lazy()` and loads after hydration;
  `build-output.e2e.ts` asserts that it gets its own chunk.
- `performance.e2e.ts` enforces a budget against the production server:
  LCP < 1.5 s, INP < 200 ms and < 150 kB of gzip script per route.
- `libs/ui` declares CSS as its only side effect, tree-shakes, and never bundles
  React.

**Remaining work.**
- **Bundle analysis.** Add `rollup-plugin-visualizer` behind `ANALYZE=1` and an
  `analyze` script. `turbo.json` already declares `ANALYZE`, but nothing reads
  it. If this is not adopted, remove the declaration.
- **A size budget for the library.** `size-limit` over `libs/ui/dist` in CI, so
  tree-shaking is tested rather than assumed.
- **Per-component CSS in `libs/ui`.** The build has a single entry, so all CSS
  lands in one `dist/style.css` and a consumer of `Button` ships every
  component's styles. Fixing that means multiple entries and a larger `exports`
  map.
- **React Compiler.** Decide whether to enable it, since it changes the
  memoization advice. Until then: measure first, then memoize.

**Open questions.**
- Is a library size budget wanted, or is it noise for a template?
- Is per-component CSS worth the larger public API while there are only three
  components?
- React Compiler: adopt, or document as a deliberate not-yet?

---

### T9 — Testing

`Decision: OPEN` · Ref: [testing.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/testing.md)

**Current state.**
- Module routes are integration-tested with `createRoutesStub`, and their
  loaders and actions by calling them directly.
- Playwright covers each module's main flow, server HTML with JavaScript
  disabled, hydration, and the production server's behavior.
- Storybook is the visual check for `libs/ui`.
- `app-vite` has a `test:coverage` script and `libs/ui` a coverage config, but
  no package sets a threshold and CI does not measure coverage.

**Remaining work.**
- Coverage: collect it in every package that has tests, set thresholds and run
  it in CI.
- Login and permission flows in the e2e suite, if [T7](#t7--security-authentication-and-authorization)
  is adopted.

**Open questions.**
- One threshold for the whole repo, or one per package?

---

### T10 — Components and styling

`Decision: OPEN` · Ref: [components-and-styling.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/components-and-styling.md)

**Current state.** `libs/ui` has `Button`, `Card` and `Input`. Each is a folder
with its component, CSS module and spec, re-exported from `src/index.ts`. Their
stories are in `apps/docs-storybook/stories`, with `@storybook/addon-a11y`
installed.

**Remaining work.**
- Add components only when another topic needs them: `ErrorFallback`
  ([T6](#t6--error-handling)) first. Candidates after that are `Spinner`,
  `Dialog`, `Notification`, `FormField`, `Table` and `Link`.
- Document the convention: where a component's styles, spec and story live.
- Add a changeset with each new component.

**Open questions.**
- `Dialog`: headless primitives (Radix, React Aria) or hand-rolled? An
  accessible dialog is a lot of code; a dependency weighs on a minimal starter.
- Should accessibility violations in stories fail CI?

---

### T11 — Deployment, CI and docs

`Decision: OPEN` · Ref: [deployment.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/deployment.md)

**Current state.** `build.yml` runs build, type checks, lint, import boundaries,
unit tests and e2e. `release.yml` handles Changesets. The README and `AGENTS.md`
describe the architecture and how to build and run the production server. There
is no deploy step; [deploy.md](./deploy.md) tracks the choice of host.

**Remaining work.**
- CI steps for the topics that are adopted: `pnpm audit`
  ([T7](#t7--security-authentication-and-authorization)), library size budget
  ([T8](#t8--performance)), coverage ([T9](#t9--testing)).
- `docs/architecture.md`: a short map from each convention here to its
  bulletproof-react chapter, including what was dropped and why.
- Keep the README and `AGENTS.md` current as each topic lands.

**Open questions.**
- Preview deployments per PR (objective 10) depend on the host chosen in
  `deploy.md`.

---

## 4. Order of work

| Step | Work | Why here |
| --- | --- | --- |
| **1** | Decide D6, D7, and the `DROP` recommendations in [T4](#t4--api-layer) and [T5](#t5--state-management) | No code needed, and they settle what the later steps cover. |
| **2** | [T2](#t2--project-standards) hooks and commit rules; `pnpm audit` from [T7](#t7--security-authentication-and-authorization) | Small and independent. |
| **3** | [T6](#t6--error-handling) errors, with `ErrorFallback` from [T10](#t10--components-and-styling) | Auth adds new ways to fail, so the fallbacks come first. |
| **4** | [T7](#t7--security-authentication-and-authorization) session, route protection, authorization | The largest piece. |
| **5** | [T8](#t8--performance) analysis and size budget; [T9](#t9--testing) coverage | Set limits once the code they measure has settled. |
| **6** | [T11](#t11--deployment-ci-and-docs) `docs/architecture.md` | Last, so it describes what was built. |

Steps 2 to 5 can each ship on their own. Step 1 does not block step 2.

---

## 5. References

All chapters are in `alan2207/bulletproof-react` on `master`. Each topic links
its own; the overview is
[application-overview.md](https://github.com/alan2207/bulletproof-react/blob/master/docs/application-overview.md).
