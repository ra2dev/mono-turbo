# Plan: SSR micro-frontends with Module Federation and React Router

> **Status: Phase 1 done. Phase 2 spike run; waiting for the go / no-go
> decision (see [Phase 2 results](#phase-2-results)).**
> Decision markers (`ADOPT`, `OPEN`, …) mean the same as in
> [react-booletproof.md](./react-booletproof.md).

## 1. Goal

A server-rendered host app that loads route sections from remotes, where each
remote **deploys without rebuilding or restarting the host**.

**Requirements** (all `ADOPT`)

1. Module Federation 2.0.
2. React Router, in framework mode because SSR is required.
3. Independent deployments.
4. Remove `app-rsbuild` and `app-next` for now. Vite is the only app toolchain.
5. Sample app with four modules: chat, translate, video editor, settings.

**Non-goals**

- Remotes running different React or React Router majors. MF Bridge is what
  enables that, and it does not support SSR.
- Remotes built with other bundlers.
- React Server Components.
- Real backends. Chat replies, translations and video exports are mocked, so
  `pnpm dev` needs no external service.

## 2. Target design

| Workspace | Role | Deploys as |
| --- | --- | --- |
| `apps/mf-host` (`@repo/mf-host`) | Shell, navigation, only router, SSR server, user preferences | Node server + static assets |
| `apps/mf-chat` (`@repo/mf-chat`) | Remote: `/chat/*` | Static files only |
| `apps/mf-translate` (`@repo/mf-translate`) | Remote: `/translate/*` | Static files only |
| `apps/mf-video-editor` (`@repo/mf-video-editor`) | Remote: `/video-editor/*` | Static files only |
| `apps/mf-settings` (`@repo/mf-settings`) | Remote: `/settings/*` | Static files only |
| `libs/ui` | Bundled into each app, not shared at runtime | Unchanged |

### Modules

Each module exercises a different part of the architecture.

| Module | Sample scope | What it demonstrates |
| --- | --- | --- |
| Chat | Conversation list, `/chat/:conversationId`, send a message, mocked reply | Nested remote routes, server-loaded data, live updates after hydration |
| Translate | Text in, language pair, mocked result, shareable URL | State in search params, so a shared link renders its result on the server |
| Video editor | Pick a local file, preview, trim, mocked export | A heavy, browser-only module: the server renders a frame, the editor loads in the browser |
| Settings | Theme and language | State that affects every other module |

**Preferences.** Theme and language belong to the host, not to the settings
remote: the other modules must keep working when settings is down. The host
stores them in a cookie, so the server renders the right theme first time, and
passes them to every remote as props. The settings remote is only the form; it
submits to a host action.

**Isolation.** Remotes never import from each other. Anything they share goes
through the host's props or the URL.

### How it fits together

A remote needs no server: its build emits a browser entry
(`remoteEntry.js`), a server entry (`remoteEntry.ssr.js`) and
`mf-manifest.json`. The host's Node server fetches and runs the server entry.

**Routing.** The host declares one wildcard route per remote. The remote exposes
`./App`, which renders `<Routes>` relative to that prefix. A new page under
`/chat` is a remote deploy; a new top-level prefix is a host deploy.

**Data.** Routes inside `<Routes>` cannot have loaders. The host's `chat/*`
loader calls a `./loader` function exposed by the remote, passing the request,
and hands the result to `./App`. `./loader` is optional: the video editor and
settings do not need one.

**Contract.** `./App` and `./loader` are a public API. Host and remote versions
will mix, so changes must be backwards-compatible.

**Shared singletons.** `react`, `react-dom`, `react-router`. Nothing else.

**Security.** The server entry sits beside the browser files and is publicly
downloadable, so **neither `./App` nor `./loader` may contain secrets**. The host
executes remote code on its server: remote URLs come from host configuration,
never from user input, and write access to a remote's files must be guarded like
write access to the host.

### Reference

[`module-federation-vite-examples/react-router`](https://github.com/gioboa/module-federation-vite-examples/tree/main/react-router)
is the closest upstream example (React Router 8, SSR, Vite 8). Read, not run.

- It does **not** use the federation plugin on the host. The host creates
  federation instances at runtime, one for the server and one for the browser.
- The host reads `mf-manifest.json` to put remote CSS `<link>`s in the
  server-rendered `<head>`. In dev, remote CSS arrives from JS only.
- It exposes one plain component and shares only React. It does **not** cover
  a shared `react-router`, remote routes or remote loaders. Phase 2 has to prove
  those.

## 3. Phase 1 — Remove Rsbuild and Next.js

One self-contained PR. Both apps stay recoverable from git history.

- [x] Delete `apps/app-rsbuild` and `apps/app-next`.
- [x] `configs/typescript-config`: delete `nextjs.json` and its `files` and
      `exports` entries.
- [x] `turbo.json`: drop the `.next` outputs and `NEXT_PUBLIC_*`.
- [x] `biome.json`, `.gitignore`: drop the `.next` and `next-env.d.ts` entries.
- [x] `.changeset/config.json`: drop both apps from `ignore`.
- [x] `configs/vitest-config/vitest.config.ts`: fix the comment that justifies
      the package by naming the removed apps.
- [x] `README.md`, `AGENTS.md`: remove both apps, the Rsbuild `paths`
      duplication and the "three toolchains" framing. `README.md` already has
      uncommitted edits to the app URL table; settle those first.
- [x] `react-booletproof.md`: mark D5 `ADOPT` (React Router), and revisit D1,
      constraint 4 and the Next-specific sections, which assume three toolchains.
- [x] `pnpm install` to refresh the lockfile.

**Done when** `pnpm build`, `check-types`, `lint`, `test` and `test:e2e` pass,
and no unintended Rsbuild or Next references remain.

## 4. Phase 2 — Spike (go / no-go)

Build the host and **chat only**: it is the one module that needs nested routes
and server data together. Answer the questions below. Test against
**production builds**: dev takes a different loading path for both modules and
CSS. `app-vite` stays untouched.

Setup:

- [x] Add the React Router and Module Federation packages to the catalog.
- [x] Host: do not merge `@repo/vite-config` as is. It adds the React plugin,
      and React Router's Vite plugin brings its own handling. Use
      `vite-tsconfig-paths` directly.
- [x] Host: `check-types` runs `react-router typegen` before `tsc`.
- [x] `turbo.json`: add React Router's `build/**` to outputs. Ignore `build` and
      `.react-router` in git and Biome.
- [x] Add both apps to the changeset `ignore` list.

Checks, riskiest first:

| # | Must be true | Why it might fail |
| --- | --- | --- |
| 1 | Remote `<Routes>` and `<Link>` work in SSR and the browser | Needs exactly one `react-router` instance per side. On the server, host and remote must resolve to the same file, or router context is missing |
| 2 | The remote's `./loader` supplies server-rendered data | Not covered upstream |
| 3 | `/chat/:conversationId` hydrates without warnings | Lazy loading on either side can mismatch |
| 4 | Remote CSS is in the server HTML | Host must add it from the manifest |
| 5 | A redeployed remote appears without a host restart | Needs `maxAgeMs` or `revalidate()`, and a module reference the host already holds (such as `React.lazy`) stays on the old build |
| 6 | During a redeploy, server and browser use the same remote version | The server may still hold the old build while the browser fetches the new one |
| 7 | With the remote down or slow, the host still serves its own pages and `/chat` shows a fallback | Needs a fetch timeout and an error boundary |
| 8 | Two versions of `@repo/ui` on one page do not clash | CSS class names may collide |

**Performance.** Compare with the same page built without federation (remote
imported as a workspace package): JS size, server response time cold and warm,
LCP and INP on a throttled mobile profile. Proposed limit: LCP no more than 10%
worse.

**Gate.** All eight checks and the performance limit pass → phase 3. If not,
choose between:

- **2 fails:** keep loaders in the host, and accept host deploys for data changes.
- **1, 3, 5 or 6 fails:** try Modern.js 3 (streaming SSR only, React Router 7).
- **Performance fails:** separate SSR apps behind a path-based proxy, with full
  page loads between sections.

### Phase 2 results

Run on 2026-12-20 against **production builds**, host and chat as separate
servers (host `react-router-serve` on :4173, chat's static files on :4174).
Versions: React Router 8.5.5, `@module-federation/vite` 1.26.1,
`@module-federation/runtime` 2.9.7, Vite 8.2.1, React 19.2.8, Node 24.22.2.

Everything is reproducible: `pnpm --filter @repo/mf-host test:e2e` runs checks
1–8 (36 tests: 18 on Desktop Chrome, 18 on Pixel 5), and
`pnpm --filter @repo/mf-host perf` runs the comparison.

| # | Result | Evidence |
| --- | --- | --- |
| 1 | **Pass** | `router-instance.e2e.ts`. The server HTML contains the remote's `NavLink`s (`aria-current="page"` on the active one), which only render inside a router. In the browser a click on a remote link navigates without a reload, with no console errors, and the remote's own fallback copy of `react-router` is never fetched. |
| 2 | **Pass** | `chat.e2e.ts`, JavaScript disabled: the conversation list and messages from `./loader` are in the server HTML for `/chat`, `/chat/lisbon`, `/chat/pasta`, and an unknown id renders "not found". |
| 3 | **Pass** | `chat.e2e.ts`. Hydrating `/chat`, `/chat/welcome`, `/chat/pasta`, `/chat/lisbon` and `/chat/nope` produces no console warning or error (production React reports a mismatch as error #418, which is what check 6 triggers). Sending a message then shows the mocked reply. |
| 4 | **Pass** | The server HTML has `<link rel="stylesheet" href="http://localhost:4174/assets/App-….css">` in `<head>`. With JavaScript off the page is styled: the `@repo/ui` button is green and the chat layout is a grid. |
| 5 | **Pass** | `redeploy.e2e.ts`. A rebuilt chat (title gains " (v2)") appears in the server HTML 418 ms after the build, with the same host process and no restart, and the browser then loads it with no console output. Used `MF_MANIFEST_MAX_AGE_MS=1000`; the default is 60 000 (M5) and was not waited out. |
| 6 | **Fail** | `redeploy.e2e.ts` (marked `test.fail`, so the suite stays green and turns red once this is fixed). With the host holding v1 and the remote already at v2, the server renders v1 and the browser loads v2 from the manifest it reads itself: React logs `Minified React error #418` (hydration mismatch) and the page ends on v2. |
| 7 | **Pass** | `outage.e2e.ts`, five cases. Chat down when the host starts: `/` is 200, `/chat` is 503 with "Chat is unavailable" in the host shell in 0.4 s, and Home still works. Chat slower than the 2 s fetch timeout: `/` stays under 1 s and `/chat` answers 503 in about 2.3 s. Chat at 0.4 s per request: renders. Chat stopped after the host loaded it: the host keeps serving its last known build, and the browser falls back to the error boundary once the remote's code cannot load. Chat 1.5 s per request after load: server HTML shows at once. |
| 8 | **Pass** | `ui-versions.e2e.ts`. Chat built against a copy of `@repo/ui` whose primary button is blue, next to the host's green one on the same page: each keeps its own colour. Vite derives CSS-module class names from the file's content, so a diverging copy gets different class names. |

**What a pass does not cover**

- Check 1, server half: leaving `react-router` out of the remote's `shared`
  still renders on the server, most likely because the plugin also resolves
  the packages named in the remote's manifest from the host's directory, and
  the generated files sit under the host's `node_modules` (inferred from the
  plugin's source, not verified). In the browser the same omission
  breaks hydration, and the test catches it. I could not make the *server*
  half fail, so the explicit mapping in `server-instance.ts` is unproven as
  the thing that matters.
- Check 8 depends on Vite's content-based class names. The published
  `@repo/ui` build (`tsdown`) hashes the *path*, so two builds with different
  CSS at the same path would collide. Not tested. `@repo/ui` has no global CSS
  today.
- Check 5 relies on a version-keyed module cache in the host
  (`app/mf/remote-module.ts`) plus `revalidate()` from the plugin. A plain
  `React.lazy` was not tried.
- An unknown conversation id renders "not found" with HTTP 200: a remote has
  no way to set the response status.

**Findings along the way**

- A stylesheet `<link precedence>` rendered *inside* a Suspense boundary makes
  React stream the boundary instead of inlining it, so clients without
  JavaScript got only the fallback. The host renders the links outside the
  boundary.
- Chat is not interactive until the remote's code has loaded. Typing and
  pressing Send before then does a native form submit, which reloads the page.
  The e2e tests wait for hydration for this reason.
- A failed remote load must stay cached in the browser. Dropping it made React
  retry in a tight loop: thousands of manifest requests within seconds against
  a dead remote.
- The chat layout overlapped the Send button on a phone-width screen; fixed in
  the remote's CSS.

**Performance** (`/chat/lisbon`, Chromium with Pixel 5 emulation, 4× CPU
slowdown, 1.6 Mbps, 150 ms RTT; browser numbers are the median of 9 runs, server
numbers 5 cold starts and 60 warm requests. The remote is served gzipped, like
the host.)

| | Federated | Same page, no federation | Difference |
| --- | --- | --- | --- |
| JS transferred, gzip | 189 KiB (19 requests) | 107 KiB (6 requests) | +77% |
| JS, uncompressed | 595 KiB | 333 KiB | +79% |
| LCP | 392 ms (380–552) | 380 ms (376–400) | **+3%** |
| Time until hydrated | 2 328 ms | 993 ms | +134% |
| INP | 32 ms | 32 ms | 0 |
| Server response, cold (first request) | 62 ms | 7 ms | +55 ms |
| Server response, warm, median / p95 | 1.7 / 2.8 ms | 1.6 / 2.5 ms | none |

The LCP limit (no more than 10% worse) holds, because LCP is set by the server
HTML and the remote's CSS link, not by JavaScript. The cost shows up elsewhere:
the page is inert more than twice as long, from a waterfall of manifest →
`remoteEntry.js` → shared-module chunks → the exposed code, plus what looks like the federation
runtime shipped in both host and remote, and a 121 KiB host chunk that probably
holds all of `react-router`, pulled in by the `import * as` that shares it
(the file breakdown is in the script's output; the attribution is my reading). Over plain HTTP on
localhost; production TLS and CDN latency would add to the waterfall.

**Gate**

By the rules in section 4, check 6 failing sends this to the Modern.js branch.
I did not switch frameworks, and I did not work around the failure.

Recommendation: **no-go for phase 3 as the plan stands**, but a bounded
experiment before choosing Modern.js. Seven of eight checks pass, the LCP limit
holds, and check 6 fails for a reason in the host's design, not in React Router
or the plugin: the server renders from the build it holds while the browser
asks the remote what is current. The untested idea is to have the loader hand
the browser the version it rendered and have the browser load exactly that
version, which needs the remote to keep old assets reachable under versioned
URLs (phase 4 plans this anyway). If a day's work cannot make
`test.fail` in `redeploy.e2e.ts` pass, take the Modern.js branch. Separately,
decide whether a 2.3× longer time to hydrate is acceptable; the plan's own
performance limit does not measure it.

**How to run**

```bash
pnpm --filter @repo/mf-chat build && pnpm --filter @repo/mf-chat start   # :4174
pnpm --filter @repo/mf-host build && pnpm --filter @repo/mf-host start   # :4173
```

Then open http://localhost:4173/chat. `pnpm build` at the root builds both.

## 5. Phase 3 — Remaining modules, then make it solid

Add the modules in this order:

- [ ] **Settings**, with host-owned preferences. Extending the props contract is
      cheapest while there is only one other remote.
- [ ] Extract the remote Vite config into `configs/` now that two remotes need
      it.
- [ ] **Translate.**
- [ ] **Video editor**, last. Load the editor in the browser only. Avoid
      `ffmpeg.wasm` with threads: it needs cross-origin isolation headers on the
      host's page, which would constrain how every other remote is served.

Then, across all of them:

- [ ] Remote URLs from environment configuration, per environment.
- [ ] Typed contract for `./App` and `./loader`, checked by `check-types` on
      both sides.
- [ ] Load remotes at host startup; preload the current route's remote.
- [ ] Error boundary and logging per remote, naming the remote and its version.
- [ ] Standalone dev entry, so a remote runs without the host.
- [ ] Vitest for both apps.
- [ ] Playwright: `@repo/playwright-config` starts one `pnpm dev` today. Allow
      several servers and production builds. Cover deep links, navigation between
      sections, and a remote outage. Upload the new report in `build.yml`.

## 6. Phase 4 — Independent deployment

- [ ] One pipeline per app, triggered only when it or its dependencies change.
      A `libs/ui` change therefore redeploys every app that bundles it.
- [ ] Remote files: content-hashed assets cached long-term, entries and manifest
      short-lived. Keep old assets for tabs that are still open.
- [ ] Rollback by restoring a previous manifest and its entries.
- [ ] Before a remote is released, run E2E for it against the **production** host
      version; before a host release, against production remotes.
- [ ] Document the upgrade procedure for the shared singletons.
- [ ] Update `AGENTS.md` and `README.md` with the final architecture.

## 7. Open decisions

| # | Question | Recommendation |
| --- | --- | --- |
| M1 | Where do apps deploy? | Blocks phase 4 only. Any Node host plus static storage/CDN works |
| M2 | What happens to `app-vite`? | Keep through the spike, then retire it if `mf-host` replaces it |
| M3 | Is chat between people, or with an AI assistant? | AI assistant with mocked replies: one user, no presence or accounts |
| M4 | React Router 8 or 7? | 8. Use 7 only if falling back to Modern.js |
| M5 | How quickly must a remote deploy go live? | Within 60 seconds (`maxAgeMs: 60_000`) |

## 8. Changelog of this document

| Date | Change |
| --- | --- |
| 2026-12-20 | Initial draft. |
| 2026-12-20 | Sample app set to chat, translate, video editor and settings. |
| 2026-12-20 | Phase 2 spike run; results and recommendation added. |
