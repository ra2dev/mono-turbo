# Plan: decide where to deploy `app-shell`

> **Status: OPEN.** Deferred from [spa-ssr.md](./spa-ssr.md) (decision M1).
> Decision markers mean the same as in
> [react-booletproof.md](./react-booletproof.md).

## Question

Where does the production server for `apps/app-shell` run?

The app is ready for any Node >= 24 host: `react-router-serve` serves
`build/`, configuration is validated at startup, and `/healthz`, security
headers, caching and graceful shutdown are in place (see the README's *Build
and run the server*). What is missing depends on the host chosen.

## Blocked on this decision

- A container image, if the host runs containers.
- A deploy job in CI.
- A run behind a real proxy or CDN, which is what tests HSTS and the
  forwarded-header behaviour (open in *Not done or not verified* of
  `spa-ssr.md`).
