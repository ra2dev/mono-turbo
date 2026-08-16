import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react-swc'
import { defineConfig } from 'vite'

const here = path.dirname(fileURLToPath(import.meta.url))

/**
 * Base Vite config shared by every Vite-powered app.
 *
 * `@repo/ui` is aliased to the library *source* so dev and HMR work without
 * building the library first. Production builds of consumers still go through
 * the same alias; the published `exports` map is what external consumers use.
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@repo/ui/styles.css': path.resolve(here, '../../libs/ui/src/styles.css'),
      '@repo/ui': path.resolve(here, '../../libs/ui/src'),
    },
  },
})
