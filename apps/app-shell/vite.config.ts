import { existsSync } from 'node:fs'
import { reactRouter } from '@react-router/dev/vite'
import { defineConfig } from 'vite'
import tsconfigPaths from 'vite-tsconfig-paths'

// Vite does not put `.env` into `process.env`, where the server reads its
// configuration in `pnpm dev`. Production gets real environment variables.
const envFile = new URL('.env', import.meta.url)
if (existsSync(envFile)) process.loadEnvFile(envFile)

export default defineConfig({
  plugins: [reactRouter(), tsconfigPaths()],
  build: { target: 'chrome89' },
})
