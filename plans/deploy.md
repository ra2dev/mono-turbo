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

## Decided

AWS (2026-12-24). Which service is still open.

## Needed on any AWS setup

- Postgres (RDS), with TLS set in `DATABASE_URL`.
- `db:migrate` run on each deploy, before the new server takes traffic.
- `BETTER_AUTH_SECRET` from a secrets store.
- Better Auth told which proxies to trust (`advanced.ipAddress`), or the sign-in
  rate limit may put all visitors in one bucket.

## Blocked on this decision

- A container image, if the host runs containers.
- A deploy job in CI.
- A run behind a real proxy or CDN, which is what tests HSTS and the
  forwarded-header behaviour (open in *Not done or not verified* of
  `spa-ssr.md`).
