# Plan: one SSR app with client-side navigation

> **Status: IMPLEMENTED** (steps 1-3; see *Results* at the end). Decision markers (`ADOPT`, `OPEN`, …) mean the same as in
> [react-booletproof.md](./react-booletproof.md).

> **Since changed:** `modules/*` and `libs/shell` moved into `apps/app-shell/app`, and
> the editor into `libs/feature-video-editor`. This document keeps the original
> paths; see [docs/architecture.md](../docs/architecture.md) for the current ones.

## 1. Goal

One React Router app, `apps/app-shell`, that renders the first page on the
server for every request and then navigates in the browser. Features live in
workspace packages under `modules/`, built and deployed together with the app.

**Requirements** (all `ADOPT`)

1. React Router framework mode with `ssr: true`.
2. Each module declares its own route config; the app imports and mounts it.
3. One app and one deployment. **No Module Federation.**
4. Vite is the only app toolchain; Rsbuild and Next.js stay removed.
5. Sample features: chat, translate, video editor, settings.

**Non-goals**

- Independent deployment of modules.
- React Server Components.
- Real backends. Chat replies, translations and video exports are mocked, so
  `pnpm dev` needs no external service.

### History

`plans/module-federation.md` (deleted; read it with
`git show 364647c:plans/module-federation.md`, spike code in `369ec57`) planned
remotes deployed independently. Its spike passed seven of eight checks and
failed one: during a remote redeploy, server and browser rendered different
versions and hydration failed. The direction then changed to one app. Commit
`73f8f7d` moved chat into `modules/chat` and created `app-shell`, but as a
**static SPA** (`ssr: false`). This plan turns that into SSR.

Findings from the spike that still apply:

- Render stylesheet `<link>`s outside Suspense boundaries, or clients without
  JavaScript get only the fallback.
- Before hydration, a form submit is a native POST that reloads the page.
  Either give forms a real `action` or accept that they need JavaScript.

## 2. Where things stand

| Workspace | Today | Change needed |
| --- | --- | --- |
| `apps/app-shell` | `ssr: false`, served by `vite preview` | `ssr: true`, served by a Node server |
| `libs/shell` | Document, navigation, home page | Root loader for preferences; remove remote/host wording |
| `modules/chat` | `{ App, loader }` behind one `chat/*` route, `<Routes>` inside, loader runs in the browser | Route config and route modules; loaders run on the server |
| `apps/app-vite` | Plain Vite SPA showing `@repo/ui` | Decision M2 |

Leftovers from federation, to remove: `modules/chat/src/contract.ts` still says
"host and remote deploy independently", and `libs/shell/src/Home.tsx` talks
about remotes being down.

## 3. Design

### Packages

| Package | Owns |
| --- | --- |
| `apps/app-shell` | `routes.ts` (which modules, under which URL prefix), server entry |
| `libs/shell` | Document, navigation, error pages, user preferences |
| `modules/<name>` (`@repo/mod-<name>`) | A feature's route config and route modules: UI, loaders, actions, error boundaries |
| `libs/ui` | Presentational components |

**Isolation.** Modules never import from each other or from `apps/`. What they
share comes from `libs/` or the URL.

### Routing

`ADOPT` · **Modules export route config; the app imports it.**

Each module declares its routes with React Router's `relative()` helper, so file
paths resolve against the module's own folder. The app decides the URL prefix:

```ts
// modules/chat/src/routes.ts
import { relative } from '@react-router/dev/routes'

const { index, layout, route } = relative(import.meta.dirname)

export const chatRoutes = [
  layout('routes/layout.tsx', [
    index('routes/index.tsx'),
    route(':conversationId', 'routes/conversation.tsx'),
  ]),
]

// apps/app-shell/app/routes.ts
import { chatRoutes } from '@repo/mod-chat/routes'

export default [
  index('routes/home.tsx'),
  ...prefix('chat', chatRoutes),
] satisfies RouteConfig
```

The route files are ordinary route modules with `loader`, `action`,
`ErrorBoundary` and a default component. This gives each page its own data,
HTTP status, error handling and code-split chunk. Modules link relative to their
own routes, so the `basePath` prop goes away, as do `<Routes>` and the
`App`/`loader` contract in `modules/chat`.

Rules:

- A module never chooses its own URL prefix.
- Route ids are file paths, so modules cannot collide.
- `routes.ts` runs in Node at build time. Module route config must not import
  React components or browser code.

**Verified in step 1, before reshaping chat** (outcomes in *Results*):

1. **Type generation.** Reading `@react-router/dev` 8.5.5 suggests a route file
   outside `app/` gets its `+types` written under `apps/app-shell`, where the
   module's own `tsc` cannot see them. If so, choose between: the module's
   `tsconfig` adding the app's generated types to `rootDirs`, or module route
   files using `react-router`'s generic types instead of `+types`.
2. **Resolution.** Whether `routes.ts` can import `@repo/mod-chat/routes`
   through `tsconfig` `paths`, or the module needs a package `exports` entry.
3. **Server code.** That loaders and actions in module route files are removed
   from `build/client`, as they are for files under `app/`.
4. **HMR** for module route files in `pnpm dev`.

### Data and server code

- Loaders and actions run on the server, and again on the server when the browser
  navigates (React Router fetches their data).
- A module's data access lives in its own `*.server.ts` files, imported only by
  its loaders and actions. React Router fails the build if browser code imports
  them, so secrets cannot reach the browser bundle.
- Not-found and other errors are thrown from loaders with the right status, and
  rendered by an `ErrorBoundary`.

### Preferences

Theme and language are a cookie owned by `libs/shell`. The root loader reads it,
so the server renders `<html lang data-theme>` correctly and there is no flash
of the wrong theme. The settings module renders the form; its action writes the
cookie through helpers from `libs/shell`. Other modules read preferences from the
root route's data (`useRouteLoaderData('root')`) and never read the cookie
themselves.

### Modules

| Module | Sample scope | What it demonstrates |
| --- | --- | --- |
| Chat | Conversation list, `/chat/:conversationId`, send a message, mocked reply | Nested routes, server data, 404 status, action |
| Translate | Text, language pair, mocked result in the URL | Search params: a shared link renders its result on the server |
| Video editor | Pick a local file, preview, trim, mocked export | Browser-only code: the server renders a placeholder, the editor loads after hydration in its own chunk |
| Settings | Theme and language | A form that works without JavaScript and changes the whole document |

Video editor: avoid multithreaded `ffmpeg.wasm`. It needs cross-origin
isolation headers on the page, which restrict every other route.

## 4. Steps

Each step is one PR and leaves `pnpm build`, `check-types`, `lint`, `test` and
`test:e2e` passing.

### Step 1 — SSR with chat

- [x] Prove the four unverified points under *Routing* with one module route,
      before reshaping the rest of chat. Stop and report if one cannot be made
      to work cleanly.
- [x] Reshape chat into route config and route modules: list, conversation and
      layout. Delete `App`, `<Routes>`, `basePath` and the `contract.ts` types
      that only existed for the host.
- [x] `ssr: true`. Add `@react-router/serve` back to the catalog; `start` serves
      the built server.
- [x] Chat's loaders run on the server. Unknown conversation → 404, rendered by
      chat's own `ErrorBoundary`.
- [x] Root `ErrorBoundary` in `libs/shell`.
- [x] Remove the federation leftovers listed in section 2.
- [x] E2E against the production server:
  - with JavaScript disabled, `/chat/lisbon` contains its messages and is styled;
  - hydration logs no errors or warnings;
  - in-app navigation fetches data without a full page load;
  - `/chat/nope` returns 404;
  - no chat mock data or other server code is in `build/client`.
- [x] CI uploads `apps/app-shell/e2e-report` too.
- [x] Update `AGENTS.md` and `README.md`: they describe `app-shell` as static.

### Step 2 — Settings, translate, video editor

In this order, each working in a production build before the next:

- [x] **Settings** and the preferences cookie. Theme and language apply on the
      first server render, and the form works with JavaScript disabled.
- [x] **Translate.** A URL with text and languages renders its result on the
      server.
- [x] **Video editor.** Placeholder on the server; the editor's code is not
      in any other route's chunks.
- [x] Vitest for each module; E2E for each module's main flow.

### Step 3 — Production readiness

- [x] Server configuration from environment variables, validated at startup.
- [x] Security headers, including a Content Security Policy.
- [x] Caching: hashed assets cached long-term, HTML not cached.
- [x] Health check endpoint and graceful shutdown.
- [x] Performance budget (LCP, INP, JS per route) measured in CI.
- [x] Document how to build and run the server. Container image: skipped, see [deploy.md](./deploy.md).

## 5. Open decisions

| # | Question | Recommendation |
| --- | --- | --- |
| M1 | Where does the server run? | Moved to [deploy.md](./deploy.md) |
| M2 | What happens to `app-vite`? | Keep: it is the plain Vite SPA example and owns `@repo/ui`'s E2E |

## 6. Changelog of this document

| Date | Change |
| --- | --- |
| 2026-12-21 | Initial draft, replacing the Module Federation plan. |
| 2026-12-21 | Routing decided: modules export route config, the app imports it. |
| 2026-12-21 | Steps 1-3 implemented. Added *Results*. |
| 2026-12-22 | M1 (where the server runs) moved to its own plan, `deploy.md`. |

## 7. Results

What was built, and where it differs from the plan above.

### The routing proof (step 1, before reshaping chat)

Done with one route file in `modules/chat`, against `@react-router/dev` 8.5.5.

1. **Type generation: works only with the second option.** React Router writes
   no `+types` for a route file outside `app/` (`generateRoutes` filters on
   `isInAppDirectory`, and `RouteModules` types such files `unknown`). Adding
   `rootDirs` could not help, because there is nothing to point at. **Chosen:
   `react-router`'s generic types** (`LoaderFunctionArgs`, `ActionFunctionArgs`,
   `useLoaderData<typeof loader>()`, `MetaFunction<typeof loader>`). The cost:
   `params` are `string | undefined` and there is no `Route.ComponentProps`.
2. **Resolution: needs a package `exports` entry, not `paths`.** `routes.ts` is
   loaded by a Vite runner created with `configFile: false` and `plugins: []`,
   so `vite-tsconfig-paths` never runs. With only a `paths` entry the build
   fails with "Cannot find module '@repo/mod-chat/routes'". Each module has
   `"exports": { "./routes": "./src/routes.ts" }` and the app depends on it with
   `workspace:*`. The `@repo/mod-chat` path was removed, since nothing imports
   a module's source any more.
3. **Server code is removed from `build/client`.** Checked with a marker string
   in a `.server.ts` file; it is only in `build/server`. The e2e suite keeps
   checking this with the real mock data.
4. **HMR works.** Editing a module route file updated the open page in place
   (the same page instance survived), and editing its `.server.ts` file showed
   on the next server render.

### Differences from the plan

- **Route ids are explicit.** The default id is the absolute file path, which
  put `/Users/...` into the route manifest and made its hash differ per machine.
  Every module route passes `{ id: 'chat/layout' }` and so on. Collisions are
  avoided by the `<module>/` prefix instead of by file paths. An e2e test checks
  that no asset names the build machine.
- **A module's root route has the path `''`.** `prefix()` only changes paths, so
  a pathless `layout()` would sit at `/` and relative links inside the module
  would resolve there. `route('', 'routes/layout.tsx', ...)` gets the prefix as
  its path, and `<NavLink to={id}>` resolves under it.
- **`request.url` keeps the `.data` suffix** in actions, so `redirect(request.url)`
  sent the browser to `/chat/welcome.data`. Actions use the `url` argument.
- **Prefixes live in `apps/app-shell/app/navigation.ts`**, read by both
  `routes.ts` and the navigation, so each prefix is written once.
- **Preferences:** `libs/shell` has a second entry, `@repo/shell/*` in `paths`,
  for `preferences.server` and `root.server`, so server helpers stay out of the
  barrel that client code imports. Language changes `<html lang>` and the
  shell's own text (navigation, home, error pages) only; module text is English.
  Only `light`/`dark`/`system` themes exist, and `libs/ui` components keep their
  fixed colours, so cards stay light in dark mode. The cookie is not `Secure`
  (no secret in it; the server may sit behind plain-HTTP proxies).
- **Chat state is in memory** and resets when the server restarts. Messages sent
  with and without JavaScript go through the same action and a redirect.
- **Video editor:** the export is a mock that returns a summary and a JSON record
  of the trim, with no delay. There is no ffmpeg of any kind. The preview needs
  `media-src blob:` in the CSP.
- **Step 3 builds on `react-router-serve`** instead of a custom server, which
  already caches hashed assets for a year, compresses, hides `x-powered-by` and
  closes the server on `SIGTERM`/`SIGINT`. The rest is in the app: config
  validation (`env.server.ts`), headers and CSP (`security.server.ts`,
  `entry.server.tsx`), `/healthz`, and quieter error logging.
  - The CSP is sent in production only; Vite's dev scripts are inline.
  - Security headers cover documents and route data. `/healthz` sets only
    `Cache-Control: no-store`, and files under `/assets` carry only the
    server's cache headers.
  - `PORT` is required in production, because `react-router-serve` otherwise
    ignores an unparsable value and listens on a random port.
  - No container image (see [deploy.md](./deploy.md)); how to build and run is
    in the README.
- **Performance budget is measured in Playwright**, not Lighthouse: LCP from the
  `largest-contentful-paint` entry, INP from Event Timing on synthetic clicks,
  and script size from gzip bytes on the wire. Limits: LCP 1.5 s, INP 200 ms,
  150 kB of script per route (measured today: 60-130 ms, 24 ms, about 109 kB).
  They run on localhost, so they guard what the app ships, not network speed.
- **Ports and Turbo:** the production e2e server uses :4210 (dev stays :4200)
  and does not reuse an existing server. `test:e2e` now depends on the app's own
  `build`, because it tests the built server.
- **Dependencies:** `@react-router/serve` is in the catalog again;
  `@react-router/node` and `isbot` moved to `dependencies` of `app-shell`
  because the server needs them at run time. Vitest was added to `libs/shell`
  (cookie and preference logic) and `apps/app-shell` (config and header
  helpers), beyond the module tests the plan asked for.
- **One lint suppression:** `useMediaCaption` on the editor's `<video>`, with a
  reason in the code. A local file has no captions, and an empty `<track>` would
  only fake them.

### Not done or not verified

- The GitHub Actions workflow was edited (the second report upload) but not run.
- No container image, and no run behind a real proxy or CDN, so HSTS and the
  forwarded-header behaviour are untested.
- `app-vite` is unchanged (M2: keep).
- Reproducibility was checked by asserting no machine path is in the output, not
  by building from a copy of the repo at another path.
