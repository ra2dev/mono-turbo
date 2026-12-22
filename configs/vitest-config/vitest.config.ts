import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react-swc'
import tsconfigPaths from 'vite-tsconfig-paths'
import { defineConfig } from 'vitest/config'

const here = path.dirname(fileURLToPath(import.meta.url))

/**
 * Vitest config of every workspace. The root `vitest.config.mts` extends it once
 * per workspace, with that workspace as `root`.
 *
 * Test config only; build config lives in `@repo/vite-config`.
 *
 * `tsconfigPaths` resolves `@repo/ui` from the workspace's own
 * `tsconfig.json`, so tests and `check-types` agree on which files they load.
 */
export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  test: {
    environment: 'jsdom',
    include: ['{src,app}/**/*.spec.{ts,tsx}'],
    setupFiles: [path.join(here, 'setup.ts')],
    restoreMocks: true,
  },
})
