import react from '@vitejs/plugin-react-swc'
import { defineConfig } from 'vite'
import tsconfigPaths from 'vite-tsconfig-paths'

/**
 * Base Vite config shared by every Vite-powered app.
 *
 * Workspace aliases are not declared here. `tsconfigPaths` reads the consuming
 * package's `tsconfig.json`, whose `paths` are inherited from
 * `@repo/typescript-config/base.json` — so `tsc` and the bundler resolve
 * `@repo/ui` through exactly one map, pointing at the library *source* so dev
 * and HMR work without building the library first. The published `exports` map
 * is what external consumers use.
 */
export default defineConfig({
  plugins: [react(), tsconfigPaths()],
})
