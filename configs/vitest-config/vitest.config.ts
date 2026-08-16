import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react-swc'
import { defineConfig } from 'vitest/config'

const here = path.dirname(fileURLToPath(import.meta.url))
const uiSrc = path.resolve(here, '../../libs/ui/src')

/**
 * Base Vitest config for React packages.
 *
 * Kept separate from `@repo/vite-config` because packages that are not built
 * with Vite (`app-next`, `app-rsbuild`) still run their tests on Vitest.
 * Consumers merge this and may add their own `setupFiles`.
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@repo/ui/styles.css': path.join(uiSrc, 'styles.css'),
      '@repo/ui': uiSrc,
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.spec.{ts,tsx}', 'app/**/*.spec.{ts,tsx}'],
    setupFiles: [path.join(here, 'setup.ts')],
    restoreMocks: true,
  },
})
