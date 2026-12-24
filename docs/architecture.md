# Architecture

The structure is inspired by [feature-sliced design](https://feature-sliced.design)
(FSD). It borrows the layers, the slices and the one-way imports, and changes what
does not suit a monorepo or React Router: see
[Where this differs from FSD](#where-this-differs-from-fsd).

`pnpm lint:boundaries` enforces every rule marked **lint**, and CI runs it.

## The ideas

- **Layer:** how much a piece of code knows about the product. A page knows a lot, a
  button knows nothing. Imports go one way, from more specific to more general, so a
  change to a page cannot break a button.
- **Slice:** one topic inside a layer, such as `pages/chat`. Slices in a layer do not
  know each other, so one can be changed or deleted without reading the rest.
- **Segment:** a folder inside a slice, named for what its code does: `ui`, `model`,
  `api`.
- **Public file:** the only file other code may import from a slice. Everything else
  in the slice can change freely.

## The main parts

| Part | What it does |
| --- | --- |
| `apps/app-shell` | A server-rendered React Router app. The server renders the first page, then the browser navigates by itself |
| `apps/app-vite` | A small client-only app. It shows that the libs work without a router or a server |
| `apps/docs-storybook` | The one Storybook. It collects the stories of every app and lib, and has no layers |
| `libs/ui` | `Button`, `Card` and `Input`: presentation only, and the one published package |
| `configs/*` | Shared TypeScript, Vite and Playwright settings |

Inside `apps/app-shell/app`:

| Part | What it does |
| --- | --- |
| `root.tsx` | The HTML document, the navigation, the fallback error page, the sign-in requirement, and the loader that reads the preferences |
| `routes.ts`, `navigation.ts` | Which pages exist and at which URLs |
| `entry.server.tsx`, `security.server.ts` | Rendering on the server and response headers |
| `pages/home` | A server-rendered page with a counter that works after hydration |
| `pages/chat` | Nested routes, data from the server, a form that sends a message |
| `pages/translate` | Keeps its state in the URL, so a link can be shared |
| `pages/settings` | A form that works without JavaScript |
| `pages/video-editor` | A video trimmer, loaded in the browser after hydration |
| `pages/auth` | Sign in and sign out |
| `entities/user` | The session and who is signed in |
| `shared/db`, `shared/env.server.ts` | The Drizzle schema and client, and checking the configuration at startup |
| `shared/sentry` | What Sentry collects, and which browser errors it gets |
| `entities/preferences` | Theme and language: their types, the cookie, and the `usePreferences` hook |

## Example: opening a conversation

1. `routes.ts` mounts the chat page at `/chat`, and `pages/chat/routes.ts` maps
   `:conversationId` to `ui/conversation.route.tsx`.
2. The `loader` in that file runs on the server and calls `api/chat.server.ts`, which
   returns the conversation or throws a 404.
3. The component in the same file renders it with `Input` and `Button` from
   `libs/ui`.
4. `root.tsx` wraps the page in the document, with the theme and language from
   `entities/preferences`.

Each step imports only from its own slice or from a lower layer.

## Layers

From highest to lowest. Code imports only from its own slice and from lower
layers. **lint**

| Layer | What it holds | In an app | Shared between apps |
| --- | --- | --- | --- |
| app | Entry points, document, routing, server setup | the root of `app/` (`app-shell`), `src/app/` (`app-vite`) | never |
| pages | One slice per page or group of nested routes | `pages/<name>/` | never |
| features | Something a user does, used by several pages | `features/<name>/` | `libs/feature-<name>` |
| entities | A business concept, used by several slices | `entities/<name>/` | `libs/entity-<name>` |
| shared | Code that knows nothing about the product | `shared/` | `libs/ui` |

A layer exists only once something needs it. Today no app has `features/`,
and there is no `libs/feature-*` or `libs/entity-*`.

```
apps/app-shell/app/
  root.tsx  routes.ts  navigation.ts  entry.server.tsx  ...
  pages/      auth/  chat/  home/  settings/  translate/  video-editor/
  entities/   preferences/  user/
  shared/     db/  env.server.ts
apps/app-vite/src/
  app/        main.tsx
  pages/      home/
libs/
  ui/         shared layer, published
```

## Slices

- Slices in one layer never import each other. Compose them in a higher layer, or
  move the common part down. **lint**
- Files go in a segment named for their purpose: `ui`, `model` (types, state,
  rules), `api` (data access), `lib` or `config`. **lint**
- Specs go in a `__tests__/` folder next to the code they test. **lint**
- Stories (`*.stories.tsx`) go next to the component they show, and never import a
  `*.route.tsx` file, because a route can import server code. **lint**
- Other code imports a slice only through its public files: `index.ts`, and
  `index.server.ts` for server code, so that it stays out of the browser bundle.
  **lint**
- A page in `app-shell` exposes `routes.ts` instead. `app/routes.ts` mounts it
  and chooses its URL prefix.

`app-shell` names route modules `*.route.tsx`. Only they, `root.tsx`, specs,
`scripts/` and other server files may import `*.server.ts`. **lint**

## Where new code goes

1. **Start in the page** that needs it.
2. **A second page needs it:** move it to `features/` or `entities/` in the app.
3. **A second app needs it:** move it to `libs/feature-<name>` or
   `libs/entity-<name>`.

Code in `libs/` cannot use React Router or `*.server.ts` files, because not every
app has a router or a server. It takes data and callbacks as props, and each app
connects its own loader or fetch. **lint**

A new lib needs a `package.json` and a `tsconfig.json`. A `feature-*` name is resolved by the `paths` in
`configs/typescript-config/base.json`; the first `entity-*` lib needs the same
line there.

## Where this differs from FSD

- **Several apps.** FSD describes one app. Sharing slices as packages is our
  addition, and the package name says which layer a lib is in.
- **The app layer of `app-shell`** is the root of `app/`, not `app/app/`, because
  React Router expects `root.tsx` and `routes.ts` there.
- **`routes.ts`** is a page's public file. React Router loads route modules by
  file path, so an `index.ts` would have nothing to export.
- **No `widgets` layer.** Add it to `.dependency-cruiser.cjs` if one is needed.

## bulletproof-react

How each chapter of
[bulletproof-react](https://github.com/alan2207/bulletproof-react/tree/master/docs)
applies here. [The plan](../plans/react-booletproof.md) has the details.

| Chapter | Here |
| --- | --- |
| Project structure | The layers above, instead of one `src/features` folder |
| Project standards | Strict TypeScript, Biome, validated server environment. No commit hooks: CI catches the same problems |
| API layer | Loaders and actions call `api/*.server.ts`. No TanStack Query or MSW: the browser requests no API |
| State management | Component state, loaders, URL, forms and one cookie. No Zustand or React Hook Form: nothing needs them |
| Error handling | An `ErrorBoundary` in the root and in most pages. Client-side reporting is deferred |
| Security | CSP, security headers, `pnpm audit`, sign-in with Better Auth. Roles and policies are deferred |
| Performance | A code split per route and a budget in the e2e suite. More analysis is deferred |
| Testing | Vitest with an 85% coverage threshold, stories as browser and visual tests, and Playwright against the production server |
| Components and styling | CSS modules in `libs/ui`, documented in Storybook next to each component |
| Deployment | A Node server, with no host chosen yet: see [deploy.md](../plans/deploy.md) |

## Further reading

- [Last words on UI architecture before an AI takes over](https://oleg008.medium.com/last-words-on-ui-architecture-before-an-ai-takes-over-468c78f18f0d)
