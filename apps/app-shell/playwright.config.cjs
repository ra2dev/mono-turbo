const createConfig = require('@repo/playwright-config/playwright.config')

// Tested against the production build, the way it is deployed.
module.exports = createConfig({
  port: 4200,
  webServer: {
    command: 'pnpm start',
    url: 'http://localhost:4200',
    reuseExistingServer: !process.env.CI,
  },
})
