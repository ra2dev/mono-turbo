const createConfig = require('@repo/playwright-config/playwright.config')

// Tested against the production server, the way it is deployed. The port is
// not the dev server's (4200), so a running `pnpm dev` is never mistaken for
// it, and a stale server is never reused: a rebuild must be what gets tested.
module.exports = createConfig({
  port: 4210,
  webServer: {
    command: 'pnpm start',
    env: { PORT: '4210' },
    url: 'http://localhost:4210',
    reuseExistingServer: false,
  },
})
