const createConfig = require('@repo/playwright-config/playwright.config')

// Tests restart servers and rebuild the remote, so they cannot run in parallel.
module.exports = {
  ...createConfig({
    port: 4173,
    webServer: {
      command: 'pnpm start',
      url: 'http://localhost:4173',
      reuseExistingServer: !process.env.CI,
    },
  }),
  fullyParallel: false,
  workers: 1,
}
