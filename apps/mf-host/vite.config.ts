import { reactRouter } from '@react-router/dev/vite'
import { defineConfig } from 'vite'
import tsconfigPaths from 'vite-tsconfig-paths'

// No federation plugin and no `@repo/vite-config`: the host registers remotes
// at runtime (see app/mf/), and React Router's plugin brings its own React
// handling.
export default defineConfig({
  plugins: [reactRouter(), tsconfigPaths()],
  build: { target: 'chrome89' },
})
