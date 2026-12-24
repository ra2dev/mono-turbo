const createConfig = require('@repo/playwright-config/playwright.config')

// Tested against the production server, the way it is deployed. The port is
// not the dev server's (4200), so a running `pnpm dev` is never mistaken for
// it, and a stale server is never reused: a rebuild must be what gets tested.
// The server and the specs that start their own inherit these. A database of
// its own, because the setup deletes the test user: never `DATABASE_URL`.
Object.assign(process.env, {
  DATABASE_URL:
    process.env.E2E_DATABASE_URL ?? 'postgres://app:app@localhost:5433/app_e2e',
  BETTER_AUTH_SECRET: 'e2e-secret-that-protects-nothing-at-all',
  BETTER_AUTH_URL: 'http://localhost:4210',
})

const config = createConfig({
  port: 4210,
  webServer: {
    command: 'pnpm start',
    env: { PORT: '4210' },
    url: 'http://localhost:4210',
    reuseExistingServer: false,
  },
})

// Every spec starts signed in. `auth.e2e.ts` opts out.
module.exports = {
  ...config,
  globalSetup: './e2e/global-setup.ts',
  use: { ...config.use, storageState: 'e2e/.auth/user.json' },
}
