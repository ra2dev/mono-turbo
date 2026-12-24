const { defineConfig, devices } = require('@playwright/test')

/**
 * @param {{
 *   basePath?: string,
 *   port: number,
 *   webServer?: import('@playwright/test').PlaywrightTestConfig['webServer'],
 * }} options `webServer` replaces the default `pnpm dev` server, for apps that
 * are tested against a production build.
 */
module.exports = ({ basePath, port, webServer }) => {
  const baseURL = `http://localhost:${port}${basePath || '/'}`

  /** @type {import('@playwright/test').PlaywrightTestConfig} */
  const config = {
    testMatch: '**/*.e2e.{ts,tsx}',
    testDir: 'e2e',
    outputDir: 'e2e-results',
    // Retrying locally hides flakes from the person who introduced them.
    retries: process.env.CI ? 2 : 0,
    forbidOnly: !!process.env.CI,

    reporter: [
      ['list'],
      ['html', { open: 'never', outputFolder: 'e2e-report' }],
    ],

    use: {
      baseURL,
      screenshot: 'only-on-failure',
      video: 'on-first-retry',
      trace: 'on-first-retry',
    },

    webServer: webServer ?? {
      command: 'pnpm dev',
      url: baseURL,
      reuseExistingServer: !process.env.CI,
    },

    projects: [
      { name: 'Desktop Chrome', use: devices['Desktop Chrome'] },
      { name: 'Mobile Chrome', use: devices['Pixel 5'] },
    ],
  }

  return defineConfig(config)
}
