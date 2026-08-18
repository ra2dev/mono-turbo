import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react-swc'
import tsconfigPaths from 'vite-tsconfig-paths'
import { defineConfig } from 'vitest/config'

const here = path.dirname(fileURLToPath(import.meta.url))

/**
 * Base Vitest config for React packages.
 *
 * Kept separate from `@repo/vite-config` because packages that are not built
 * with Vite (`app-next`, `app-rsbuild`) still run their tests on Vitest.
 * Consumers merge this and may add their own `setupFiles`.
 *
 * `tsconfigPaths` resolves `@repo/ui` from the consuming package's own
 * `tsconfig.json`, so tests and `check-types` agree on which files they load.
 */
export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.spec.{ts,tsx}', 'app/**/*.spec.{ts,tsx}'],
    setupFiles: [path.join(here, 'setup.ts')],
    restoreMocks: true,
  },
})
