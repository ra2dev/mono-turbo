import { existsSync } from 'node:fs'
import { reactRouter } from '@react-router/dev/vite'
import { sentryReactRouter } from '@sentry/react-router/vite'
import { defineConfig } from 'vite'
import tsconfigPaths from 'vite-tsconfig-paths'

// Vite does not put `.env` into `process.env`, where the server reads its
// configuration in `pnpm dev`. Production gets real environment variables.
const envFile = new URL('.env', import.meta.url)
if (existsSync(envFile)) process.loadEnvFile(envFile)

export default defineConfig((config) => ({
  plugins: [
    reactRouter(),
    tsconfigPaths(),
    // Uploads source maps, so that stack traces in Sentry show our code.
    process.env.SENTRY_AUTH_TOKEN
      ? sentryReactRouter(
          {
            org: process.env.SENTRY_ORG,
            project: process.env.SENTRY_PROJECT,
            authToken: process.env.SENTRY_AUTH_TOKEN,
          },
          config
        )
      : null,
  ],
  build: { target: 'chrome89' },
  // Drops the SDK's own debug logging from the bundle.
  define: { __SENTRY_DEBUG__: false },
}))
